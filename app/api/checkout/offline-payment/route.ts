import { NextResponse } from 'next/server';
import { PROVIDER_FAILURE_STATUS } from '@/lib/http-status';
import { getCurrentUser, normalizeDigits } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createOfflinePayment, getPaymentConfiguration } from '@/lib/payment-provider';
import { sendPaymentChargeEmail } from '@/lib/email';
import { logger, logRequest } from '@/lib/logger';
import { recordOrderEvent } from '@/lib/order-audit';

export const dynamic = 'force-dynamic';

export const POST = logRequest('checkout.offline-payment', async (request: Request) => {
  void logger.info('payment.offline.received', { hasAuth: Boolean(request.headers.get('cookie')) });
  let auditOrderId = '';
  let auditMethod = '';
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CUSTOMER') return NextResponse.json({ error: 'Faça login para continuar.' }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (typeof body?.orderId !== 'string' || !body.orderId) return NextResponse.json({ error: 'orderId obrigatório.' }, { status: 400 });
    const method = body?.method === 'pix' ? 'pix' : body?.method === 'boleto' ? 'bolbradesco' : '';
    if (!method) return NextResponse.json({ error: 'Método de pagamento inválido.' }, { status: 400 });
    void logger.info('payment.offline.validating', { method });
    const config = await getPaymentConfiguration();
    const enabled = method === 'pix' ? config.mercadopago.methods.pix : config.mercadopago.methods.boleto;
    if (!enabled) return NextResponse.json({ error: 'Este método de pagamento não está disponível.' }, { status: 400 });
    const order = await prisma.order.findFirst({ where: { id: body.orderId, customer: { userId: user.id } }, select: { id: true, plate: true, totalCents: true, amountCents: true, subtotalCents: true, discountCents: true, coupon: { select: { code: true } }, product: { select: { name: true } } } });
    if (!order) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
    auditOrderId = order.id;
    auditMethod = method === 'pix' ? 'Pix' : 'Boleto';
    await recordOrderEvent(order.id, { source: 'checkout', type: 'payment.offline.requested', message: `Cliente pediu para gerar ${auditMethod}.`, actor: 'cliente' });
    const payerIdentification = body.payerIdentification;
    if (!payerIdentification || typeof payerIdentification.type !== 'string' || typeof payerIdentification.number !== 'string') return NextResponse.json({ error: 'Identificação do pagador obrigatória.' }, { status: 400 });
    // O e-mail identifica o pagador junto ao provedor: sem ele a cobrança é
    // recusada. A tela manda o e-mail do perfil; a conta é a reserva.
    const payerEmail = (typeof body.payerEmail === 'string' && body.payerEmail.trim() ? body.payerEmail.trim() : (user.email || '').trim());
    if (!payerEmail) return NextResponse.json({ error: 'Não foi possível identificar seu e-mail. Recarregue a página e entre novamente com sua conta.' }, { status: 400 });
    const nameParts = (user.name || 'Cliente').trim().split(/\s+/);
    void logger.info('payment.offline.calling_provider', { orderId: order.id, method });
    const result = await createOfflinePayment(order.id, {
      paymentMethodId: method,
      payerEmail,
      payerFirstName: nameParts[0] || 'Cliente',
      payerLastName: nameParts.slice(1).join(' ') || 'Consulta Gleego',
      payerIdentification: { type: payerIdentification.type, number: normalizeDigits(payerIdentification.number) },
      notificationUrl: `${new URL(request.url).origin}/api/webhooks/mercadopago`,
    });
    void logger.info('payment.offline.success', { orderId: order.id, method, status: result.status });
    // Nem todo retorno de createOfflinePayment traz `warning` (ex.: QR Code ausente).
    const offlineWarning = 'warning' in result && typeof result.warning === 'string' ? result.warning : '';
    await recordOrderEvent(order.id, {
      source: 'payment',
      type: 'payment.offline.created',
      level: offlineWarning ? 'warn' : 'info',
      message: offlineWarning ? `${auditMethod} criado no Mercado Pago com alerta: ${offlineWarning}` : `${auditMethod} gerado no Mercado Pago. Aguardando o cliente pagar.`,
      data: { paymentId: result.payment.id, externalId: result.payment.externalId, providerOrderId: result.payment.providerOrderId, status: result.status, hasQrCode: Boolean(result.qrCode || result.qrCodeBase64), hasTicket: Boolean(result.ticketUrl) },
    });
    // A cobrança vai por e-mail para o mesmo endereço enviado ao provedor, para
    // o cliente confirmar qual identidade está sendo cobrada. Falha no e-mail
    // não invalida a cobrança: o QR Code continua disponível na tela.
    if (payerEmail) {
      try {
        await sendPaymentChargeEmail(payerEmail, {
          orderId: order.id,
          plate: order.plate,
          productName: order.product?.name || 'Consulta veicular',
          amountCents: order.totalCents ?? order.amountCents ?? 0,
          subtotalCents: order.subtotalCents ?? undefined,
          discountCents: order.discountCents || undefined,
          couponCode: order.coupon?.code,
          method: method === 'pix' ? 'pix' : 'boleto',
          qrCode: result.qrCode,
          qrCodeBase64: result.qrCodeBase64,
          ticketUrl: result.ticketUrl,
        });
        void logger.info('payment.offline.email_sent', { orderId: order.id, method });
      } catch (emailError) {
        void logger.error('payment.offline.email_failed', { orderId: order.id, method, message: emailError instanceof Error ? emailError.message : 'erro' });
        await recordOrderEvent(order.id, { source: 'system', type: 'payment.offline.email_failed', level: 'warn', message: `Não foi possível enviar o e-mail com o ${auditMethod}.`, data: { message: emailError instanceof Error ? emailError.message : 'erro' } });
      }
    }
    return NextResponse.json({ data: { paymentId: result.payment.id, status: result.status, qrCode: result.qrCode, qrCodeBase64: result.qrCodeBase64, ticketUrl: result.ticketUrl, payerEmail } });
  }
  catch (error) {
    const code = error instanceof Error ? error.message : '';
    const stack = error instanceof Error ? (error.stack || '').slice(0, 300) : '';
    void logger.error('payment.offline.route_failed', { code, stack });
    await recordOrderEvent(auditOrderId, { source: 'payment', type: 'payment.offline.failed', level: 'error', message: `Falha ao gerar ${auditMethod || 'a cobrança'}: ${code.startsWith('MP_ERROR: ') ? `Mercado Pago recusou (${code.slice(10)})` : code || 'erro desconhecido'}.`, data: { code } });
    if (code.startsWith('MP_ERROR: ')) return NextResponse.json({ error: `O Mercado Pago recusou a cobrança: ${code.slice(9)}` }, { status: PROVIDER_FAILURE_STATUS });
    if (code === 'MP_PIX_KEY_MISSING') return NextResponse.json({ error: 'O Mercado Pago aceitou a cobrança, mas não devolveu o QR Code do Pix. Tente novamente em instantes; se persistir, verifique a chave Pix da conta recebedora no painel do Mercado Pago.' }, { status: PROVIDER_FAILURE_STATUS });
    if (code === 'MP_TIMEOUT') return NextResponse.json({ error: 'O Mercado Pago demorou demais para responder. Tente novamente.' }, { status: PROVIDER_FAILURE_STATUS });
    if (code === 'MP_UNREACHABLE') return NextResponse.json({ error: 'Não foi possível conectar ao Mercado Pago. Verifique a rede do servidor.' }, { status: PROVIDER_FAILURE_STATUS });
    const status = code === 'PAYMENT_PROVIDER_NOT_CONFIGURED' ? 503 : code === 'ORDER_NOT_PAYABLE' ? 409 : code === 'ORDER_INVALID_AMOUNT' ? 409 : code === 'PAYER_EMAIL_REQUIRED' ? 400 : PROVIDER_FAILURE_STATUS;
    return NextResponse.json({ error: status === 503 ? 'Pagamento ainda não configurado.' : status === 409 ? 'Este pedido não pode ser pago.' : status === 400 ? 'Não foi possível identificar o pagador. Entre novamente com sua conta.' : 'Não foi possível gerar a cobrança.' }, { status });
  }
});

