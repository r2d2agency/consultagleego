'use client';
import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle, RefreshCw } from 'lucide-react';
import OrderTimeline from '../pedidos/order-timeline';

type PaymentEvent = { id: string; externalEventId: string; eventType: string | null; status: string; error: string | null; createdAt: string; processedAt: string | null };
type Payment = {
  id: string;
  orderId: string;
  plate: string;
  chassi: string | null;
  orderStatus: string;
  productName: string;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  queryStatus: string | null;
  orderPaymentAttempts: number;
  statusDetail: string | null;
  provider: string;
  method: string | null;
  installments: number | null;
  status: string;
  amountCents: number;
  externalId: string | null;
  checkoutUrl: string | null;
  attempts: number;
  lastSyncedAt: string | null;
  refundedAt: string | null;
  createdAt: string;
  events: PaymentEvent[];
};
type Total = { status: string; count: number; amountCents: number };

const currency = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateTime = (value: string | null) => (value ? new Date(value).toLocaleString('pt-BR') : '—');

const statusLabels: Record<string, string> = {
  PENDING: 'Pendente', IN_PROCESS: 'Em análise', AUTHORIZED: 'Autorizado', APPROVED: 'Aprovado',
  REJECTED: 'Recusado', CANCELLED: 'Cancelado', EXPIRED: 'Expirado', REFUNDED: 'Estornado', CHARGEBACK: 'Débito contestado',
};
const orderStatusLabels: Record<string, string> = { PENDING: 'Pendente', PAID: 'Pago', COMPLETED: 'Concluído', CANCELLED: 'Cancelado' };
const queryStatusLabels: Record<string, string> = {
  SUBMITTED: 'Enviada à Company', PROCESSING: 'Em processamento', IN_ANALYSIS: 'Mesa de análise', COMPLETED: 'Laudo entregue',
  NOT_FOUND: 'Veículo não encontrado', AUTH_ERROR: 'Erro de autenticação', INVALID_INPUT: 'Entrada inválida', NO_CREDITS: 'Sem créditos',
  FORBIDDEN: 'Acesso negado', EXPIRED: 'Expirada', FAILED: 'Falhou',
};
const cardBrands: Record<string, string> = { visa: 'Visa', master: 'Mastercard', amex: 'Amex', elo: 'Elo', hipercard: 'Hipercard', debvisa: 'Visa débito', debmaster: 'Master débito' };

function methodLabel(provider: string, method: string | null, installments: number | null) {
  if (provider === 'free') return 'Cupom 100% (sem cobrança)';
  if (!method) return provider === 'asaas' ? 'Link de pagamento' : '—';
  if (method === 'pix') return 'Pix';
  if (method === 'bolbradesco' || method === 'boleto') return 'Boleto';
  if (method === 'card') return 'Cartão';
  return `Cartão ${cardBrands[method] || method}${installments ? ` · ${installments}x` : ''}`;
}

function eventLabel(event: PaymentEvent) {
  const origin = event.eventType === 'status_check' ? 'Consulta pela tela do cliente'
    : event.eventType === 'reconciliation' ? 'Conciliação automática'
    : `Webhook${event.eventType ? ` (${event.eventType})` : ''}`;
  // Notificações que só confirmam o mesmo status eram gravadas como "regressão".
  const unchanged = !event.error || /regressão: (\w+) -> \1$/.test(event.error);
  const outcome = event.status === 'PROCESSED' ? 'atualizou o pagamento'
    : event.status === 'IGNORED' && unchanged ? 'sem mudança'
    : event.status === 'IGNORED' ? `ignorado — ${event.error}`
    : event.error ? `${event.status} — ${event.error}` : event.status;
  return `${dateTime(event.createdAt)} · ${origin}: ${outcome}`;
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [totals, setTotals] = useState<Total[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [reconciling, setReconciling] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [auditOrderId, setAuditOrderId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/payments?status=${encodeURIComponent(filter)}`, { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Não foi possível carregar os pagamentos.');
      setPayments(body.data.payments);
      setTotals(body.data.totals);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar os pagamentos.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => { void load(); }, [load]);

  async function reconcile() {
    setReconciling(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/admin/payments/reconcile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Não foi possível reconciliar.');
      setMessage(`Reconciliação concluída: ${body.data.checked} verificados, ${body.data.updated} atualizados, ${body.data.failed} falhas.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível reconciliar os pagamentos.');
    } finally {
      setReconciling(false);
    }
  }

  const approvedTotal = totals.filter(t => t.status === 'APPROVED').reduce((sum, t) => sum + t.amountCents, 0);
  const pendingTotal = totals.filter(t => ['PENDING', 'IN_PROCESS', 'AUTHORIZED'].includes(t.status)).reduce((sum, t) => sum + t.amountCents, 0);
  const refundedTotal = totals.filter(t => ['REFUNDED', 'CHARGEBACK'].includes(t.status)).reduce((sum, t) => sum + t.amountCents, 0);

  return (
    <main className="admin-cms">
      <header className="admin-cms-header">
        <div>
          <span className="admin-cms-kicker">VENDAS / FINANCEIRO</span>
          <h1>Pagamentos</h1>
          <p>Transações, tentativas e eventos de webhook registrados pelo provedor.</p>
        </div>
        <div className="admin-cms-actions">
          <button className="admin-secondary-button" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> Atualizar
          </button>
          <button className="admin-cms-primary" onClick={() => void reconcile()} disabled={reconciling}>
            {reconciling ? <LoaderCircle size={14} className="spin" /> : <RefreshCw size={14} />}
            {reconciling ? 'Reconciliando…' : 'Reconciliar pendentes'}
          </button>
        </div>
      </header>

      {error && <div className="admin-cms-message error">{error}</div>}
      {message && <div className="admin-cms-message">{message}</div>}

      <section className="admin-order-summary">
        <span>Aprovado: <strong>{currency(approvedTotal)}</strong></span>
        <span>Em aberto: <strong>{currency(pendingTotal)}</strong></span>
        <span>Estornado/contestado: <strong>{currency(refundedTotal)}</strong></span>
        <span>Transações: <strong>{totals.reduce((sum, t) => sum + t.count, 0)}</strong></span>
      </section>

      <section className="admin-cms-card admin-payment-filters">
        <label>Status do pagamento
          <select value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="ALL">Todos</option>
            {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </section>

      <div className="admin-order-table">
        <table>
          <thead>
            <tr><th>Pedido</th><th>Cliente</th><th>Consulta</th><th>Pagamento</th><th>Valor</th><th>Status</th><th>Eventos</th></tr>
          </thead>
          <tbody>
            {payments.map(payment => (
              <tr key={payment.id}>
                <td>
                  <strong>{payment.orderId.slice(-8).toUpperCase()}</strong>
                  <small>{dateTime(payment.createdAt)}</small>
                  <small>Pedido: {orderStatusLabels[payment.orderStatus] || payment.orderStatus}</small>
                  <button type="button" className="admin-audit-open" onClick={() => setAuditOrderId(payment.orderId)}>Ver histórico</button>
                </td>
                <td>
                  {payment.customerName || 'Cliente sem nome'}
                  <small>{payment.customerEmail || '—'}</small>
                  {payment.customerPhone && <small>{payment.customerPhone}</small>}
                </td>
                <td>
                  {payment.productName}
                  <small>Placa {payment.plate}{payment.chassi ? ` · Chassi ${payment.chassi}` : ''}</small>
                  <small>{payment.queryStatus ? queryStatusLabels[payment.queryStatus] || payment.queryStatus : 'Consulta não enviada'}</small>
                </td>
                <td>
                  <strong>{methodLabel(payment.provider, payment.method, payment.installments)}</strong>
                  <small>{payment.provider}{payment.orderPaymentAttempts > 1 ? ` · ${payment.orderPaymentAttempts} tentativas no pedido` : ''}</small>
                  {payment.externalId && <small className="admin-audit-mono">{payment.externalId}</small>}
                </td>
                <td><strong>{currency(payment.amountCents)}</strong><small>Sincronizações: {payment.attempts}</small></td>
                <td>
                  <span className={`admin-order-status ${payment.status.toLowerCase()}`}>{statusLabels[payment.status] || payment.status}</span>
                  {payment.statusDetail && <small>Motivo: {payment.statusDetail}</small>}
                  <small>Sincronizado: {dateTime(payment.lastSyncedAt)}</small>
                </td>
                <td>
                  {payment.events.length === 0 && <small>Nenhum evento</small>}
                  {payment.events.map(event => <small key={event.id}>{eventLabel(event)}</small>)}
                </td>
              </tr>
            ))}
            {!payments.length && !loading && <tr><td colSpan={7}>Nenhuma transação encontrada.</td></tr>}
            {loading && <tr><td colSpan={7}>Carregando transações…</td></tr>}
          </tbody>
        </table>
      </div>
      {auditOrderId && <OrderTimeline orderId={auditOrderId} onClose={() => setAuditOrderId('')} />}
    </main>
  );
}
