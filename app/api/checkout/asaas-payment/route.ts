import { NextResponse } from 'next/server';
import { PROVIDER_FAILURE_STATUS } from '@/lib/http-status';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createAsaasPayment } from '@/lib/payment-provider';
import { sendPaymentChargeEmail } from '@/lib/email';
import { logger, logRequest } from '@/lib/logger';
import { recordOrderEvent } from '@/lib/order-audit';

export const dynamic = 'force-dynamic';

const methodLabel: Record<string, string> = { pix: 'Pix', boleto: 'boleto', card: 'cartão' };

/**
 * Cobrança direta no Asaas: Pix (QR Code), boleto (link/linha digitável) ou
 * cartão. O cliente não sai da tela do site.
 */
export const POST = logRequest('checkout.asaas-payment', async (request: Request) => {
  let auditOrderId = '';
  let auditMethod = '';
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CUSTOMER') return NextResponse.json({ error: 'Faça login para continuar.' }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (typeof body?.orderId !== 'string' || !body.orderId) return NextResponse.json({ error: 'orderId obrigatório.' }, { status: 400 });
    const method = body?.method === 'pix' ? 'pix' : body?.method === 'boleto' ? 'boleto' : body?.method === 'card' ? 'card' : '';
    if (!method) return NextResponse.json({ error: 'Método de pagamento inválido.' }, { status: 400 });
    auditMethod = methodLabel[method];
    const order = await prisma.order.findFirst({ where: { id: body.orderId, customer: { userId: user.id } }, select: { id: true, plate: true, totalCents: true, amountCents: true, subtotalCents: true, discountCents: true, coupon: { select: { code: true } }, product: { select: { name: true } } } });
    if (!order) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
    auditOrderId = order.id;
    await recordOrderEvent(order.id, { source: 'checkout', type: 'payment.asaas.requested', message: `Cliente pediu para gerar ${auditMethod} no Asaas.`, actor: 'cliente' });

    let card: { holderName: string; number: string; expiryMonth: string; expiryYear: string; ccv: string } | undefined;
    let installments: number | undefined;
    if (method === 'card') {
      const raw = body?.card;
      const holderName = typeof raw?.holderName === 'string' ? raw.holderName.trim() : '';
      const number = typeof raw?.number === 'string' ? raw.number.replace(/\D/g, '') : '';
      const expiryMonth = typeof raw?.expiryMonth === 'string' ? raw.expiryMonth.replace(/\D/g, '').slice(0, 2) : '';
      const expiryYear = typeof raw?.expiryYear === 'string' ? raw.expiryYear.replace(/\D/g, '') : '';
      const ccv = typeof raw?.ccv === 'string' ? raw.ccv.replace(/\D/g, '') : '';
      if (!holderName || number.length < 13 || !expiryMonth || expiryYear.length < 2 || !ccv) return NextResponse.json({ error: 'Confira os dados do cartão.' }, { status: 400 });
      card = { holderName, number, expiryMonth, expiryYear: expiryYear.length === 2 ? `20${expiryYear}` : expiryYear, ccv };
      installments = typeof body?.installments === 'number' && Number.isInteger(body.installments) && body.installments > 0 ? body.installments : 1;
    }
    const remoteIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || undefined;

    const payment = await createAsaasPayment(order.id, {
      billingType: method === 'pix' ? 'PIX' : method === 'boleto' ? 'BOLETO' : 'CREDIT_CARD',
      card,
      installments,
      remoteIp,
    });
    const cached = (payment.rawResponse || {}) as any;
    void logger.info('payment.asaas.route_success', { orderId: order.id, method, status: payment.status });

    // Cobrança emitida: o cliente recebe também por e-mail o QR Code/boleto/link.
    const payerEmail = (user.email || '').trim();
    if (payerEmail && method !== 'card') {
      void sendPaymentChargeEmail(payerEmail, {
        orderId: order.id,
        plate: order.plate,
        productName: order.product?.name || 'Consulta veicular',
        amountCents: order.totalCents ?? order.amountCents ?? 0,
        subtotalCents: order.subtotalCents ?? undefined,
        discountCents: order.discountCents || undefined,
        couponCode: order.coupon?.code,
        method,
        qrCode: method === 'pix' ? cached?.pixQr?.payload : undefined,
        qrCodeBase64: method === 'pix' ? cached?.pixQr?.qrCodeBase64 : undefined,
        ticketUrl: method === 'boleto' ? cached?.boletoUrl : undefined,
      }).catch(() => undefined);
    }

    return NextResponse.json({
      data: {
        paymentId: payment.id,
        status: payment.status,
        pix: method === 'pix' ? { qrCodeBase64: cached?.pixQr?.qrCodeBase64 || '', payload: cached?.pixQr?.payload || '' } : undefined,
        boleto: method === 'boleto' ? { invoiceUrl: cached?.invoiceUrl || '', bankSlipUrl: cached?.boletoUrl || '', nossoNumero: cached?.nossoNumero || '' } : undefined,
        card: method === 'card' ? { status: payment.status, invoiceUrl: cached?.invoiceUrl || '' } : undefined,
      },
    });
  }
  catch (error) {
    const code = error instanceof Error ? error.message : '';
    const stack = error instanceof Error ? (error.stack || '').slice(0, 300) : '';
    void logger.error('payment.asaas.route_failed', { code, stack });
    await recordOrderEvent(auditOrderId, { source: 'payment', type: 'payment.asaas.failed', level: 'error', message: `Falha ao gerar ${auditMethod || 'a cobrança'} no Asaas: ${code || 'erro desconhecido'}.`, data: { code } });
    if (code.startsWith('ASAAS_ERROR: ')) return NextResponse.json({ error: `O Asaas recusou a cobrança: ${code.slice(13)}` }, { status: PROVIDER_FAILURE_STATUS });
    if (code === 'ASAAS_TIMEOUT') return NextResponse.json({ error: 'O Asaas demorou demais para responder. Tente novamente.' }, { status: PROVIDER_FAILURE_STATUS });
    if (code === 'ASAAS_UNREACHABLE') return NextResponse.json({ error: 'Não foi possível conectar ao Asaas. Verifique a rede do servidor.' }, { status: PROVIDER_FAILURE_STATUS });
    if (code === 'ASAAS_PIX_QR_MISSING') return NextResponse.json({ error: 'O Asaas aceitou a cobrança, mas não devolveu o QR Code do Pix. Tente novamente em instantes.' }, { status: PROVIDER_FAILURE_STATUS });
    if (code === 'CUSTOMER_DOCUMENT_REQUIRED') return NextResponse.json({ error: 'Informe seu CPF no perfil para pagar.' }, { status: 400 });
    const status = code === 'PAYMENT_PROVIDER_NOT_CONFIGURED' ? 503 : code === 'ORDER_NOT_PAYABLE' ? 409 : code === 'ORDER_INVALID_AMOUNT' ? 409 : code === 'PAYMENT_METHOD_DISABLED' ? 400 : PROVIDER_FAILURE_STATUS;
    const message = status === 503 ? 'Pagamento ainda não configurado.' : status === 409 ? 'Este pedido não pode ser pago.' : status === 400 ? 'Este método de pagamento não está disponível.' : 'Não foi possível gerar a cobrança.';
    return NextResponse.json({ error: message }, { status });
  }
});
