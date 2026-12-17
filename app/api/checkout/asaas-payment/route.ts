import { NextResponse } from 'next/server';
import { sendPaymentChargeEmail } from '@/lib/email';
import { findAuthorizedOrder } from '@/lib/guest-checkout';
import { PROVIDER_FAILURE_STATUS } from '@/lib/http-status';
import { logger, logRequest } from '@/lib/logger';
import { recordOrderEvent } from '@/lib/order-audit';
import { createAsaasHostedCharge, type PaymentMethodId } from '@/lib/payment-provider';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { SITE_URL } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

const methodLabel: Record<PaymentMethodId, string> = { pix: 'Pix', boleto: 'boleto', card: 'cartão' };

/**
 * Gera a cobrança e devolve o endereço da página de pagamento do Asaas. Recebe
 * só o pedido e a forma de pagamento: dados de cartão nunca passam pelo site.
 */
export const POST = logRequest('checkout.asaas-payment', async (request: Request) => {
  if (isRateLimited(`asaas-payment:${requestIp(request)}`, 20, 10 * 60_000)) return NextResponse.json({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 });
  let orderId = '';
  let label = 'a cobrança';
  try {
    const body = await request.json().catch(() => null);
    if (typeof body?.orderId !== 'string' || !body.orderId) return NextResponse.json({ error: 'orderId obrigatório.' }, { status: 400 });
    if (!['pix', 'card', 'boleto'].includes(body?.method)) return NextResponse.json({ error: 'Escolha a forma de pagamento.' }, { status: 400 });
    const method = body.method as PaymentMethodId;
    const order = await findAuthorizedOrder(body.orderId);
    if (!order) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
    orderId = order.id;
    label = methodLabel[method];

    const { payment, created, callbackRejected } = await createAsaasHostedCharge(order.id, method, `${SITE_URL}/obrigado?pedido=${order.id}`);
    await recordOrderEvent(order.id, { source: 'checkout', type: 'payment.asaas.redirected', message: `Cliente enviado para a página de pagamento do Asaas (${label}).`, actor: 'cliente', data: { paymentId: payment.id, externalId: payment.externalId } });
    if (callbackRejected) {
      await recordOrderEvent(order.id, { source: 'payment', type: 'payment.asaas.callback_rejected', level: 'warn', message: `O Asaas recusou a volta automática para o site: ${callbackRejected} Cadastre o domínio do site nos dados comerciais da conta Asaas.` });
    }
    if (created && order.customer?.email) {
      void sendPaymentChargeEmail(order.customer.email, {
        orderId: order.id,
        plate: order.plate,
        productName: order.product.name,
        amountCents: payment.amountCents,
        subtotalCents: order.subtotalCents ?? undefined,
        discountCents: order.discountCents || undefined,
        couponCode: order.coupon?.code,
        method: 'link',
        ticketUrl: payment.checkoutUrl || undefined,
      }).catch(() => undefined);
    }
    return NextResponse.json({ data: { redirectUrl: payment.checkoutUrl } });
  } catch (error) {
    const code = error instanceof Error ? error.message : '';
    if (code === 'ORDER_ALREADY_PAID') return NextResponse.json({ data: { redirectUrl: `/obrigado?pedido=${orderId}` } });
    void logger.error('payment.asaas.route_failed', { orderId, code });
    await recordOrderEvent(orderId, { source: 'payment', type: 'payment.asaas.failed', level: 'error', message: `Falha ao gerar ${label} no Asaas: ${code || 'erro desconhecido'}.`, data: { code } });
    if (code.startsWith('ASAAS_ERROR: ')) return NextResponse.json({ error: `O Asaas recusou a cobrança: ${code.slice(13)}` }, { status: PROVIDER_FAILURE_STATUS });
    const known: Record<string, [string, number]> = {
      ASAAS_TIMEOUT: ['O Asaas demorou demais para responder. Tente novamente.', PROVIDER_FAILURE_STATUS],
      ASAAS_UNREACHABLE: ['Não foi possível conectar ao Asaas. Tente novamente.', PROVIDER_FAILURE_STATUS],
      CUSTOMER_DOCUMENT_REQUIRED: ['Informe seu CPF ou CNPJ para pagar.', 400],
      PAYMENT_METHOD_DISABLED: ['Esta forma de pagamento não está disponível.', 400],
      PAYMENT_PROVIDER_NOT_CONFIGURED: ['Pagamento ainda não configurado.', 503],
      ORDER_NOT_PAYABLE: ['Este pedido não pode ser pago.', 409],
      ORDER_INVALID_AMOUNT: ['Este pedido não pode ser pago.', 409],
    };
    const [message, status] = known[code] || ['Não foi possível gerar a cobrança.', PROVIDER_FAILURE_STATUS];
    return NextResponse.json({ error: message }, { status });
  }
});
