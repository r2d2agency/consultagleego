import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

type Tone = 'info' | 'success' | 'warn' | 'error';
type TimelineItem = { at: string; source: string; level: Tone; title: string; detail?: string; actor?: string | null; data?: unknown };

const PAYMENT_LABEL: Record<string, string> = {
  PENDING: 'pendente', IN_PROCESS: 'em processamento', AUTHORIZED: 'autorizado', APPROVED: 'aprovado', REJECTED: 'recusado',
  CANCELLED: 'cancelado', EXPIRED: 'expirado', REFUNDED: 'estornado', CHARGEBACK: 'chargeback',
};
const METHOD_LABEL: Record<string, string> = { card: 'Cartão', pix: 'Pix', bolbradesco: 'Boleto', boleto: 'Boleto' };
const COMPANY_FAILURES = ['NOT_FOUND', 'AUTH_ERROR', 'INVALID_INPUT', 'NO_CREDITS', 'FORBIDDEN', 'EXPIRED', 'FAILED'];

function methodLabel(method?: string | null, provider?: string) {
  if (provider === 'free') return 'Cupom 100%';
  if (!method) return provider === 'asaas' ? 'Link Asaas' : 'Pagamento';
  return METHOD_LABEL[method] || `Cartão (${method})`;
}

function statusDetailOf(raw: unknown): string | undefined {
  const r = raw as Record<string, any> | null;
  return r?.transactions?.payments?.[0]?.status_detail || r?.status_detail || undefined;
}

function toneForAudit(level: string): Tone { return level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'info'; }

/**
 * Linha do tempo de um pedido para o admin. Junta a trilha de auditoria
 * (OrderAuditEvent) com o que já existe em Payment, PaymentEvent e
 * VehicleQuery, para que pedidos anteriores à auditoria também tenham histórico.
 */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const user = await requireAdmin();
  if (!user) return NextResponse.json({ error: 'Acesso não autorizado.' }, { status: 403 });
  try {
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        product: { select: { name: true, providerProduct: true } },
        customer: { select: { name: true, email: true, phone: true } },
        coupon: { select: { code: true } },
        payments: { orderBy: { createdAt: 'asc' }, include: { events: { orderBy: { createdAt: 'asc' } } } },
        query: { select: { id: true, companyStatus: true, providerMessage: true, providerStatusText: true, codigoConsulta: true, requestSentAt: true, responseReceivedAt: true, attempts: true, lastError: true, queriedAt: true, reportPdfGeneratedAt: true, environment: true, providerProduct: true } },
        auditEvents: { orderBy: { createdAt: 'asc' }, take: 500 },
      },
    });
    if (!order) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });

    const items: TimelineItem[] = [];
    const audit = order.auditEvents;
    const hasAudit = (type: string) => audit.some(event => event.type === type);

    items.push({ at: order.createdAt.toISOString(), source: 'checkout', level: 'info', title: 'Pedido criado', detail: `${order.product.name} · placa ${order.plate}${order.chassi ? ` · chassi ${order.chassi}` : ''}${order.coupon ? ` · cupom ${order.coupon.code}` : ''}${order.isBonus ? ` · bonificado${order.bonusReason ? ` (${order.bonusReason})` : ''}` : ''}` });
    if (order.legalConsentAt) items.push({ at: order.legalConsentAt.toISOString(), source: 'checkout', level: 'info', title: 'Cliente aceitou os termos', detail: `Versão ${order.legalConsentVersion || '—'}${order.legalConsentIp ? ` · IP ${order.legalConsentIp}` : ''}` });

    for (const payment of order.payments) {
      const label = methodLabel(payment.method, payment.provider);
      // Pedidos antigos não têm o evento de auditoria "criado"; derivamos do registro.
      if (!audit.some(event => (event.data as any)?.paymentId === payment.id && /created|result|confirmed/.test(event.type))) {
        items.push({ at: payment.createdAt.toISOString(), source: 'payment', level: 'info', title: `${label} gerado (${payment.provider})`, detail: `Status inicial registrado: ${PAYMENT_LABEL[payment.status] || payment.status}` });
      }
      for (const event of payment.events) {
        // Mudanças de status já aparecem pela auditoria; aqui ficam as notificações cruas.
        const failed = event.status === 'FAILED' || Boolean(event.error);
        const kind = event.eventType === 'status_check' ? 'Consulta de status pela tela do cliente' : event.eventType === 'reconciliation' ? 'Conciliação automática' : `Webhook ${event.provider}${event.eventType ? ` (${event.eventType})` : ''}`;
        items.push({ at: event.createdAt.toISOString(), source: event.eventType === 'status_check' || event.eventType === 'reconciliation' ? 'payment' : 'webhook', level: failed ? 'warn' : 'info', title: kind, detail: `${event.status === 'PROCESSED' ? 'Processado' : event.status === 'IGNORED' ? 'Sem mudança no pedido' : event.status}${event.error ? ` — ${event.error}` : ''}` });
      }
    }

    if (order.query && !hasAudit('company.dispatch_sent')) {
      const q = order.query;
      if (q.requestSentAt) items.push({ at: q.requestSentAt.toISOString(), source: 'company', level: 'info', title: 'Consulta enviada à Company', detail: `${q.providerProduct || ''} · ${q.environment || ''}`.trim() });
      if (q.responseReceivedAt) items.push({ at: q.responseReceivedAt.toISOString(), source: 'company', level: COMPANY_FAILURES.includes(q.companyStatus || '') ? 'error' : q.companyStatus === 'COMPLETED' ? 'success' : 'info', title: `Resposta da Company: ${q.companyStatus || '—'}`, detail: q.providerMessage || undefined });
    }

    for (const event of audit) {
      const success = /status_changed/.test(event.type) && (event.data as any)?.to === 'APPROVED' || (/company\.(response|refresh)/.test(event.type) && (event.data as any)?.status === 'COMPLETED');
      items.push({ at: event.createdAt.toISOString(), source: event.source, level: success ? 'success' : toneForAudit(event.level), title: event.message, actor: event.actor, data: event.data });
    }

    items.sort((a, b) => a.at.localeCompare(b.at));

    const diagnosis = diagnose(order);
    const payments = order.payments.map(payment => ({
      id: payment.id,
      provider: payment.provider,
      method: methodLabel(payment.method, payment.provider),
      status: payment.status,
      statusLabel: PAYMENT_LABEL[payment.status] || payment.status,
      statusDetail: statusDetailOf(payment.rawResponse),
      externalId: payment.externalId,
      providerOrderId: payment.providerOrderId,
      amountCents: payment.amountCents,
      attempts: payment.attempts,
      createdAt: payment.createdAt,
      lastSyncedAt: payment.lastSyncedAt,
    }));

    return NextResponse.json({ data: {
      order: { id: order.id, status: order.status, plate: order.plate, chassi: order.chassi, createdAt: order.createdAt, totalCents: order.totalCents ?? order.amountCents, product: order.product.name, providerProduct: order.product.providerProduct, isBonus: order.isBonus, customer: order.customer, coupon: order.coupon?.code || null },
      diagnosis,
      payments,
      query: order.query,
      timeline: items,
    } });
  } catch (error) {
    console.error('Admin order timeline failed', error);
    return NextResponse.json({ error: 'Não foi possível carregar o histórico do pedido.' }, { status: 500 });
  }
}

type OrderForDiagnosis = {
  status: string;
  isBonus: boolean;
  product: { providerProduct: string | null };
  payments: Array<{ status: string; method: string | null; provider: string; createdAt: Date; rawResponse: unknown }>;
  query: { companyStatus: string | null; lastError: string | null; providerMessage: string | null; attempts: number } | null;
  auditEvents: Array<{ type: string; level: string; message: string; createdAt: Date }>;
};

/** Resumo em uma frase de onde o pedido está parado e de quem é a ação. */
function diagnose(order: OrderForDiagnosis): { tone: Tone; title: string; detail: string } {
  const lastAuditError = [...order.auditEvents].reverse().find(event => event.level === 'error');
  const lastPayment = order.payments[order.payments.length - 1];
  const q = order.query;

  if (order.status === 'CANCELLED') return { tone: 'warn', title: 'Pedido cancelado', detail: lastPayment ? `Último pagamento: ${methodLabel(lastPayment.method, lastPayment.provider)} ${PAYMENT_LABEL[lastPayment.status] || lastPayment.status}.` : 'Nenhum pagamento foi gerado.' };

  if (order.status === 'PENDING') {
    if (!order.payments.length) {
      const creationError = [...order.auditEvents].reverse().find(event => /payment\..*failed|checkout\.failed/.test(event.type));
      if (creationError) return { tone: 'error', title: 'Erro ao gerar a cobrança', detail: creationError.message };
      if (order.auditEvents.some(event => event.type === 'checkout.payment_step_opened')) return { tone: 'warn', title: 'Cliente chegou ao pagamento, mas não gerou cobrança', detail: 'Não escolheu Pix, boleto ou cartão, ou desistiu antes de gerar a cobrança.' };
      return { tone: 'warn', title: 'Cliente não iniciou o pagamento', detail: 'O pedido foi criado, mas nenhuma cobrança foi gerada.' };
    }
    const detail = statusDetailOf(lastPayment.rawResponse);
    if (['REJECTED', 'CANCELLED', 'EXPIRED'].includes(lastPayment.status)) return { tone: 'error', title: `Pagamento ${PAYMENT_LABEL[lastPayment.status]}`, detail: `${methodLabel(lastPayment.method, lastPayment.provider)}${detail ? ` — motivo informado pelo provedor: ${detail}` : ''}. O cliente pode tentar de novo.` };
    const lookupError = [...order.auditEvents].reverse().find(event => event.type === 'payment.status_lookup.failed' || /^webhook\.(mercadopago|asaas)\.failed$/.test(event.type));
    if (lookupError && lookupError.createdAt > lastPayment.createdAt) return { tone: 'error', title: 'Falha ao confirmar o pagamento com o provedor', detail: `${lookupError.message} Se o cliente já pagou, confira no painel do ${lastPayment.provider === 'asaas' ? 'Asaas' : 'Mercado Pago'}.` };
    return { tone: 'info', title: 'Cobrança gerada, aguardando pagamento', detail: `${methodLabel(lastPayment.method, lastPayment.provider)} gerado em ${lastPayment.createdAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}. O provedor ainda não confirmou o pagamento.` };
  }

  // PAID ou COMPLETED
  if (!q) {
    if (!order.product.providerProduct) return { tone: 'error', title: 'Pago, mas o produto não tem consulta Company vinculada', detail: 'Vincule o produto a uma consulta Company e use "Enviar p/ Company".' };
    const blocked = [...order.auditEvents].reverse().find(event => event.type === 'company.dispatch_blocked');
    if (order.status === 'COMPLETED') return { tone: 'warn', title: 'Concluído sem consulta na Company', detail: blocked ? blocked.message : 'O pedido foi concluído sem nenhuma consulta registrada. Use "Enviar p/ Company" se o laudo ainda não foi entregue.' };
    return { tone: 'error', title: 'Pago, mas a consulta não foi enviada à Company', detail: blocked ? blocked.message : 'Use "Enviar p/ Company" para disparar a consulta.' };
  }
  if (q.companyStatus === 'COMPLETED') return { tone: 'success', title: 'Consulta concluída', detail: 'A Company respondeu e o laudo está disponível para o cliente.' };
  if (COMPANY_FAILURES.includes(q.companyStatus || '')) return { tone: 'error', title: `Erro na Company: ${q.companyStatus}`, detail: q.lastError || q.providerMessage || lastAuditError?.message || 'Sem detalhes retornados.' };
  if (q.companyStatus === 'IN_ANALYSIS') return { tone: 'warn', title: 'Na mesa de análise técnica', detail: 'A Company não deu resposta final no prazo. Acompanhe ou reenvie.' };
  return { tone: 'info', title: 'Aguardando resposta da Company', detail: `${q.companyStatus || 'SUBMITTED'} · ${q.attempts} tentativa(s)${q.lastError ? ` · último erro: ${q.lastError}` : ''}` };
}
