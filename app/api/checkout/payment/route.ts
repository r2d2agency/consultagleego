import { NextResponse } from 'next/server';
import { PROVIDER_FAILURE_STATUS } from '@/lib/http-status';
import { getCurrentUser } from '@/lib/auth';
import { getMercadoPagoPublicKey, getPaymentConfiguration } from '@/lib/payment-provider';
import { logger } from '@/lib/logger';
import { submitOrderToCompany } from '@/lib/company-query';
import { recordOrderEvent } from '@/lib/order-audit';

/**
 * Prepara a etapa de pagamento sem cobrar nada: informa qual provedor está ativo,
 * quais métodos exibir e os dados que a tela precisa (chave pública do Mercado
 * Pago ou métodos do Asaas). A cobrança é criada depois, pela rota do método.
 */
export async function POST(request: Request) {
  let auditOrderId = '';
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CUSTOMER') return NextResponse.json({ error: 'Faça login para continuar.' }, { status: 401 });
    const body = await request.json().catch(() => null);
    if (typeof body?.orderId !== 'string' || !body.orderId) return NextResponse.json({ error: 'orderId obrigatório.' }, { status: 400 });
    const prisma = (await import('@/lib/prisma')).prisma;
    const order = await prisma.order.findFirst({ where: { id: body.orderId, customer: { userId: user.id } }, select: { id: true } });
    if (!order) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
    auditOrderId = order.id;
    // Deduplicado: o cliente pode voltar à etapa várias vezes.
    await recordOrderEvent(order.id, { source: 'checkout', type: 'checkout.payment_step_opened', message: 'Cliente chegou à etapa de pagamento.', actor: 'cliente', dedupeMs: 10 * 60 * 1000 });
    const fullOrder = await prisma.order.findUnique({ where: { id: order.id }, select: { totalCents: true, amountCents: true, status: true } });
    // Cupom de 100%: não há o que cobrar. O pedido é confirmado e enviado
    // direto para a Company, como se tivesse sido pago.
    if ((fullOrder?.totalCents ?? fullOrder?.amountCents ?? 0) <= 0) {
      if (fullOrder?.status === 'PENDING') {
        await prisma.order.update({ where: { id: order.id }, data: { status: 'PAID' } });
        await prisma.payment.create({ data: { orderId: order.id, provider: 'free', status: 'APPROVED', amountCents: 0, idempotencyKey: 'free-' + order.id } });
      }
      try { await submitOrderToCompany(order.id); } catch { /* pode ser reprocessado pelo admin */ }
      void logger.info('payment.free_order_confirmed', { orderId: order.id });
      await recordOrderEvent(order.id, { source: 'payment', type: 'payment.free_confirmed', message: 'Pedido com valor zero (cupom 100%) confirmado sem cobrança.', dedupeMs: 10 * 60 * 1000 });
      return NextResponse.json({ data: { provider: 'free', orderId: order.id } });
    }
    const config = await getPaymentConfiguration();
    void logger.info('payment.checkout.received', { orderId: order.id, activeProvider: config.activeProvider });
    if (config.activeProvider === 'mercadopago') {
      const publicKey = await getMercadoPagoPublicKey();
      return NextResponse.json({ data: { provider: 'mercadopago', publicKey, methods: config.mercadopago.methods } });
    }
    if (config.activeProvider === 'asaas') {
      // Cobrança in-page: o checkout do site mostra QR Code do Pix, boleto ou
      // formulário de cartão; nada de redirecionar para o link hospedado.
      return NextResponse.json({ data: { provider: 'asaas', methods: config.asaas.methods, payerEmail: user.email || '' } });
    }
    throw new Error('PAYMENT_PROVIDER_NOT_CONFIGURED');
  }
  catch (error) {
    const code = error instanceof Error ? error.message : '';
    const stack = error instanceof Error ? (error.stack || '').slice(0, 300) : '';
    void logger.error('payment.checkout.route_failed', { code, stack });
    await recordOrderEvent(auditOrderId, { source: 'payment', type: 'payment.checkout.failed', level: 'error', message: `Falha ao preparar o pagamento: ${code || 'erro desconhecido'}.`, data: { code } });
    if (code.startsWith('MP_ERROR: ')) return NextResponse.json({ error: code.slice(9) }, { status: PROVIDER_FAILURE_STATUS });
    const status = code === 'PAYMENT_PROVIDER_NOT_CONFIGURED' ? 503 : code === 'ORDER_NOT_PAYABLE' ? 409 : code === 'ORDER_INVALID_AMOUNT' ? 409 : PROVIDER_FAILURE_STATUS;
    return NextResponse.json({ error: status === 503 ? 'Pagamento ainda não configurado.' : status === 409 ? 'Este pedido não pode ser pago.' : 'Não foi possível criar o pagamento.' }, { status });
  }
}
