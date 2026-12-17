import { prisma } from '@/lib/prisma';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { asaasHost, asaasHostedKey, asaasPaymentStatus, getPaymentConfiguration, normalizeProviderStatus, withoutCardData, type NormalizedPaymentStatus } from '@/lib/payment-provider';
import { submitOrderToCompany } from '@/lib/company-query';
import { ensureCustomerAccount } from '@/lib/customer-account';
import { logger } from '@/lib/logger';
import { recordOrderEvent } from '@/lib/order-audit';

const paymentStatusLabel: Record<string, string> = {
  PENDING: 'pendente', IN_PROCESS: 'em processamento', AUTHORIZED: 'autorizado', APPROVED: 'aprovado',
  REJECTED: 'recusado', CANCELLED: 'cancelado', EXPIRED: 'expirado', REFUNDED: 'estornado', CHARGEBACK: 'contestado (chargeback)',
};

function eventSourceLabel(eventType?: string) {
  if (eventType === 'status_check') return 'consulta pela tela do cliente';
  if (eventType === 'reconciliation') return 'conciliação automática';
  return eventType ? `webhook ${eventType}` : 'webhook';
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left); const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function validMercadoPagoSignature(request: Request, dataId: string) {
  const config = await getPaymentConfiguration();
  const secret = process.env.MERCADO_PAGO_WEBHOOK_SECRET || config.mercadopago.webhookSecret;
  if (!secret) { void logger.error('webhook.mercadopago.no_secret', { dataId }); return false; }
  const xSignature = request.headers.get('x-signature') || '';
  const xRequestId = request.headers.get('x-request-id') || '';
  const ts = xSignature.match(/ts=([^,]+)/)?.[1];
  const v1 = xSignature.match(/v1=([^,]+)/)?.[1];
  if (!ts || !v1) { void logger.error('webhook.mercadopago.malformed_signature', { dataId, hasTs: Boolean(ts), hasV1: Boolean(v1) }); return false; }
  // Tolerância de tempo: evita reuso de uma assinatura antiga (replay).
  const timestampMs = Number(ts) * 1000;
  if (!Number.isFinite(timestampMs) || Math.abs(Date.now() - timestampMs) > 5 * 60 * 1000) {
    void logger.error('webhook.mercadopago.stale_signature', { dataId, ts });
    return false;
  }
  // O manifest do Mercado Pago usa o id do recurso em minúsculas, mesmo quando o
  // payload traz o id em maiúsculas (é o caso das orders, que começam com "ORD").
  // Validamos as duas grafias para não depender desse detalhe do provedor.
  const candidates = Array.from(new Set([dataId.toLowerCase(), dataId]));
  for (const id of candidates) {
    const expected = createHmac('sha256', secret).update(`id:${id};request-id:${xRequestId};ts:${ts};`).digest('hex');
    if (safeEqual(expected, v1)) return true;
  }
  void logger.error('webhook.mercadopago.invalid_signature', { dataId, ts, hasRequestId: Boolean(xRequestId), triedIds: candidates.join(',') });
  return false;
}

/**
 * O Mercado Pago notifica o webhook com `data.id` do recurso notificado. Dependendo do tipo
 * de evento isso pode ser o id da order (payment_created) ou o id do payment (payment_approved).
 * A base local guarda os dois, então a busca cobre ambos antes de desistir.
 *
 * O Asaas, por sua vez, notifica com o id do *pagamento* gerado a partir do payment link,
 * que é diferente do id do link salvo localmente. Por isso a busca também considera a
 * `externalReference` (o id do pedido) e a chave de idempotência `order:<id>`.
 */
async function findPayment(provider: string, externalIds: string[]) {
  const candidates = Array.from(new Set(externalIds.filter(Boolean)));
  for (const externalId of candidates) {
    const byExternal = await prisma.payment.findFirst({ where: { provider, externalId } });
    if (byExternal) return byExternal;
    const byProviderOrder = await prisma.payment.findFirst({ where: { provider, providerOrderId: externalId } });
    if (byProviderOrder) return byProviderOrder;
    // As chaves de idempotência carregam o método (cartão, Pix, boleto, checkout),
    // então tentamos os sufixos conhecidos. A forma antiga, sem sufixo, continua
    // válida para registros criados antes da separação.
    const byIdempotency = await prisma.payment.findFirst({
      where: { provider, idempotencyKey: { in: [`order:${externalId}`, `order:${externalId}:card`, `order:${externalId}:checkout`, `order:${externalId}:pix`, `order:${externalId}:bolbradesco`, asaasHostedKey(externalId)] } },
      orderBy: { createdAt: 'desc' },
    });
    if (byIdempotency) return byIdempotency;
  }
  return null;
}

/**
 * Ordem canônica dos status. Um pagamento não pode regredir de um estado terminal
 * (aprovado, estornado, diobado) para um estado pendente; apenas permite o desfecho
 * de um estado aprovado para estorno/diabo.
 */
const STATUS_RANK: Record<string, number> = {
  PENDING: 0,
  IN_PROCESS: 1,
  AUTHORIZED: 2,
  APPROVED: 3,
  REJECTED: 3,
  CANCELLED: 3,
  EXPIRED: 3,
  REFUNDED: 4,
  CHARGEBACK: 5,
};

function canApplyStatus(current: string, next: NormalizedPaymentStatus) {
  const currentRank = STATUS_RANK[current] ?? 0;
  const nextRank = STATUS_RANK[next] ?? 0;
  if (nextRank > currentRank) return true;
  if (nextRank === currentRank) return next !== 'PENDING';
  // Só é permitido regredir de APPROVED para CANCELLED/REJECTED explicitamente.
  if (current === 'APPROVED' && ['CANCELLED', 'REJECTED'].includes(next)) return true;
  return false;
}

/**
 * Status do pedido derivado do status do pagamento.
 *
 * Estorno e diabo (`REFUNDED`/`CHARGEBACK`) têm tratamento próprio: o pedido já
 * estava pago, então precisa ser revertido mesmo que não esteja mais pendente.
 */
export function orderStatusForPayment(status: NormalizedPaymentStatus): 'PAID' | 'CANCELLED' | 'REFUNDED' | undefined {
  if (status === 'APPROVED') return 'PAID';
  if (status === 'REFUNDED' || status === 'CHARGEBACK') return 'REFUNDED';
  if (['REJECTED', 'CANCELLED', 'EXPIRED'].includes(status)) return 'CANCELLED';
  return undefined;
}

export async function processPaymentEvent(provider: string, externalEventId: string, externalPaymentIds: string | string[], normalizedStatus: NormalizedPaymentStatus, payload: unknown, eventType?: string) {
  const existingEvent = await prisma.paymentEvent.findUnique({ where: { provider_externalEventId: { provider, externalEventId } } });
  if (existingEvent?.status === 'PROCESSED' || existingEvent?.status === 'IGNORED') return { duplicate: true };
  const ids = Array.isArray(externalPaymentIds) ? externalPaymentIds : [externalPaymentIds];
  const payment = await findPayment(provider, ids);
  if (!payment) { void logger.warn('webhook.payment.not_found', { provider, externalPaymentIds: ids, externalEventId }); return { missing: true }; }
  // Evento de uma cobrança antiga do mesmo pedido (substituída por outra): só
  // interessa se foi paga. A remoção dela não pode cancelar a cobrança atual.
  if (provider === 'asaas' && payment.idempotencyKey === asaasHostedKey(payment.orderId) && payment.externalId && !ids.includes(payment.externalId) && normalizedStatus !== 'APPROVED') {
    return { superseded: true };
  }
  let event = existingEvent;
  if (!event) {
    try {
      event = await prisma.paymentEvent.create({ data: { provider, externalEventId, paymentId: payment.id, status: 'RECEIVED', payload: payload as object, eventType } });
    } catch (error: any) {
      // Corrida entre duas entregas do mesmo evento: a outra já criou o registro.
      if (error?.code === 'P2002') {
        event = await prisma.paymentEvent.findUnique({ where: { provider_externalEventId: { provider, externalEventId } } });
        if (!event) throw error;
        if (event.status === 'PROCESSED' || event.status === 'IGNORED') return { duplicate: true };
      } else {
        throw error;
      }
    }
  }
  const orderStatus = orderStatusForPayment(normalizedStatus);
  if (payment.status === normalizedStatus && normalizedStatus === 'PENDING') {
    // Notificação que só confirma que continua pendente: não é regressão.
    await prisma.$transaction([
      prisma.payment.update({ where: { id: payment.id }, data: { lastSyncedAt: new Date() } }),
      prisma.paymentEvent.update({ where: { id: event.id }, data: { status: 'IGNORED', processedAt: new Date(), error: null } }),
    ]);
    return { unchanged: true };
  }
  const applied = canApplyStatus(payment.status, normalizedStatus);
  if (!applied) {
    void logger.warn('webhook.payment.status_regression_ignored', { provider, externalPaymentIds: ids, current: payment.status, incoming: normalizedStatus, eventType });
    await prisma.paymentEvent.update({ where: { id: event.id }, data: { status: 'IGNORED', processedAt: new Date(), error: `regressão: ${payment.status} -> ${normalizedStatus}` } });
    await recordOrderEvent(payment.orderId, { source: 'webhook', type: 'payment.status_regression_ignored', level: 'warn', message: `Notificação ignorada: tentaria voltar o pagamento de ${paymentStatusLabel[payment.status] || payment.status} para ${paymentStatusLabel[normalizedStatus] || normalizedStatus} (${eventSourceLabel(eventType)}).`, data: { from: payment.status, to: normalizedStatus, eventType }, dedupeMs: 60 * 60 * 1000 });
    return { ignored: true };
  }
  const released = await prisma.$transaction(async tx => {
    let releasedNow = false;
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: normalizedStatus,
        rawResponse: payload as object,
        attempts: { increment: 1 },
        lastSyncedAt: new Date(),
        ...(normalizedStatus === 'REFUNDED' ? { refundedAt: new Date() } : {}),
      },
    });
    if (orderStatus === 'REFUNDED') {
      // Estorno/diabo reverte o pedido mesmo já pago: o valor devolvido invalida
      // a entrega, então o pedido volta para cancelado.
      await tx.order.updateMany({ where: { id: payment.orderId, status: { in: ['PENDING', 'PAID'] } }, data: { status: 'CANCELLED' } });
    } else if (orderStatus) {
      // Só mexe no pedido enquanto ele estiver pendente; pedidos já pagos/encerrados não são rebaixados.
      if (orderStatus === 'PAID') {
        // Uma fatura vencida ainda pode ser paga no provedor: o pedido cancelado
        // pelo vencimento volta a valer quando o dinheiro entra.
        const payable: Array<'PENDING' | 'CANCELLED'> = ['CANCELLED', 'EXPIRED'].includes(payment.status) ? ['PENDING', 'CANCELLED'] : ['PENDING'];
        const updated = await tx.order.updateMany({ where: { id: payment.orderId, status: { in: payable } }, data: { status: 'PAID' } });
        releasedNow = updated.count > 0;
      } else {
        await tx.order.updateMany({ where: { id: payment.orderId, status: 'PENDING' }, data: { status: 'CANCELLED' } });
      }
    }
    await tx.paymentEvent.update({ where: { id: event.id }, data: { status: orderStatus ? 'PROCESSED' : 'IGNORED', processedAt: new Date(), error: null } });
    return releasedNow;
  });
  if (payment.status !== normalizedStatus) {
    const origin = eventSourceLabel(eventType);
    await recordOrderEvent(payment.orderId, {
      source: eventType === 'status_check' || eventType === 'reconciliation' ? 'payment' : 'webhook',
      type: 'payment.status_changed',
      level: ['REJECTED', 'CANCELLED', 'EXPIRED', 'REFUNDED', 'CHARGEBACK'].includes(normalizedStatus) ? 'warn' : 'info',
      message: `Pagamento ${paymentStatusLabel[payment.status] || payment.status} → ${paymentStatusLabel[normalizedStatus] || normalizedStatus} (${origin}).${orderStatus === 'PAID' ? ' Pedido marcado como pago.' : orderStatus ? ` Pedido: ${orderStatus}.` : ''}`,
      data: { paymentId: payment.id, externalIds: ids, from: payment.status, to: normalizedStatus, eventType },
    });
  }
  // `released` é verdadeiro uma única vez por pedido: o Asaas manda CONFIRMED e
  // depois RECEIVED, e a segunda notificação não pode reenviar a consulta.
  if (released) {
    void ensureCustomerAccount(payment.orderId);
    // Não aguarda a Company: chamada pelo webhook, uma chamada lenta travaria a resposta HTTP e o proxy retornaria 502 HTML.
    // O envio é idempotente e pode ser reprocessado pelo admin.
    void submitOrderToCompany(payment.orderId).catch(() => undefined);
  }
  return { processed: true, orderStatus };
}

export async function providerPaymentStatus(provider: string, externalId: string) {
  const config = await getPaymentConfiguration();
  if (provider === 'mercadopago') {
    if (!config.mercadopago.accessToken) throw new Error('PROVIDER_STATUS_ERROR');
    const headers = { Authorization: `Bearer ${config.mercadopago.accessToken}` };
    const timeout = () => AbortSignal.timeout(5000);
    // IDs de pagamento da Orders API (PAY...) não existem em /v1/payments, que só
    // aceita ids numéricos da API clássica: a consulta sempre volta 404. O status
    // desse pagamento só é exposto dentro da order, então buscamos a order dona
    // dele (providerOrderId salvo localmente) e lemos o pagamento correspondente.
    const isPaymentId = /^PAY/i.test(externalId);
    if (isPaymentId) {
      const local = await prisma.payment.findFirst({
        where: { provider, OR: [{ externalId }, { providerOrderId: externalId }] },
        select: { providerOrderId: true },
      });
      const orderId = local?.providerOrderId && local.providerOrderId !== externalId ? local.providerOrderId : '';
      if (!orderId) {
        void logger.error('webhook.mercadopago.status_lookup_failed', { externalId, reason: 'missing_provider_order_id' });
        throw new Error('PROVIDER_STATUS_ERROR');
      }
      const orderRes = await fetch(`https://api.mercadopago.com/v1/orders/${encodeURIComponent(orderId)}`, { headers, signal: timeout() });
      if (!orderRes.ok) {
        void logger.error('webhook.mercadopago.status_lookup_failed', { externalId, providerOrderId: orderId, ordersStatus: orderRes.status });
        throw new Error('PROVIDER_STATUS_ERROR');
      }
      const data = await orderRes.json();
      const payments: any[] = Array.isArray(data.transactions?.payments) ? data.transactions.payments : [];
      const paymentData = payments.find(item => item?.id === externalId) || payments[0];
      void logger.info('webhook.mercadopago.status_from_order', { externalId, providerOrderId: orderId, orderStatus: data.status, providerStatus: paymentData?.status, statusDetail: paymentData?.status_detail });
      return { status: normalizeProviderStatus(paymentData), data };
    }
    let response = await fetch(`https://api.mercadopago.com/v1/orders/${encodeURIComponent(externalId)}`, { headers, signal: timeout() });
    if (response.ok) {
      const data = await response.json();
      const paymentStatus = data.transactions?.payments?.[0];
      return { status: normalizeProviderStatus(paymentStatus), data };
    }
    const fallback = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(externalId)}`, { headers, signal: timeout() });
    if (!fallback.ok) {
      void logger.error('webhook.mercadopago.status_lookup_failed', { externalId, ordersStatus: response.status, paymentsStatus: fallback.status });
      throw new Error('PROVIDER_STATUS_ERROR');
    }
    const paymentData = await fallback.json();
    void logger.info('webhook.mercadopago.status_from_payment', { externalId, providerStatus: paymentData.status });
    return { status: normalizeProviderStatus(paymentData), data: paymentData };
  }
  const host = asaasHost(config.environment);
  const headers = { access_token: config.asaas.apiKey };
  let response = await fetch(`${host}/v3/payments/${encodeURIComponent(externalId)}`, { headers, signal: AbortSignal.timeout(10000) });
  if (!response.ok) {
    // O id salvo localmente é o do payment link; o Asaas responde 404 ao consultar
    // /v3/payments com esse id. Buscamos o link para descobrir o pagamento gerado.
    const link = await fetch(`${host}/v3/paymentLinks/${encodeURIComponent(externalId)}`, { headers, signal: AbortSignal.timeout(10000) });
    if (!link.ok) throw new Error('PROVIDER_STATUS_ERROR');
    const linkData = await link.json().catch(() => ({}));
    const paymentId = typeof linkData?.paymentId === 'string' ? linkData.paymentId : '';
    if (!paymentId) throw new Error('PROVIDER_STATUS_ERROR');
    response = await fetch(`${host}/v3/payments/${encodeURIComponent(paymentId)}`, { headers, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('PROVIDER_STATUS_ERROR');
  }
  const data = await response.json();
  return { status: asaasPaymentStatus(data), data: withoutCardData(data) };
}
