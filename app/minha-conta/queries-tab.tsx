'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowDownToLine, ArrowRight, Check, ChevronDown, Clock3, CreditCard, Eye, FileText, LoaderCircle, Receipt, RefreshCw, Trash2 } from 'lucide-react';
import type { AccountQuery } from './portal';

export const ANALYSIS_THRESHOLD_MS = 15 * 60 * 1000;

function isInAnalysis(item: AccountQuery) {
  if (item.query?.companyStatus === 'IN_ANALYSIS') return true;
  if (item.query?.companyStatus !== 'PROCESSING' && item.query?.companyStatus !== 'SUBMITTED') return false;
  const sentAt = item.query?.requestSentAt ? new Date(item.query.requestSentAt).getTime() : NaN;
  if (Number.isNaN(sentAt)) return false;
  return Date.now() - sentAt >= ANALYSIS_THRESHOLD_MS;
}

function statusLabel(item: AccountQuery) {
  if (item.status === 'PENDING') return 'Aguardando pagamento';
  if (item.query?.companyStatus === 'FAILED' || ['NOT_FOUND', 'AUTH_ERROR', 'INVALID_INPUT', 'NO_CREDITS', 'FORBIDDEN', 'EXPIRED'].includes(item.query?.companyStatus || '')) return 'Erro — contate o suporte';
  if (item.query?.companyStatus === 'COMPLETED' && item.query.reportPdfGeneratedAt) return 'Disponível';
  if (item.query?.companyStatus === 'COMPLETED' || ['PAID', 'SUBMITTED', 'PROCESSING', 'IN_ANALYSIS'].includes(item.status) || ['SUBMITTED', 'PROCESSING', 'IN_ANALYSIS'].includes(item.query?.companyStatus || '')) return 'Preparando consulta';
  const status = item.query?.companyStatus || item.status;
  const map: Record<string, string> = {
    PAID: 'Pagamento confirmado',
    SUBMITTED: 'Processando sua consulta',
    PROCESSING: 'Processando sua consulta',
    COMPLETED: 'Preparando consulta',
    FAILED: 'Erro — contate o suporte',
    CANCELLED: 'Cancelado',
    EXPIRED: 'Expirado',
  };
  return map[status] || status;
}

function statusHint(item: AccountQuery) {
  if (item.status === 'PENDING') return 'Pagamento pendente. Continue para concluir o pedido.';
  if (item.query?.companyStatus === 'FAILED' || ['NOT_FOUND', 'AUTH_ERROR', 'INVALID_INPUT', 'NO_CREDITS', 'FORBIDDEN', 'EXPIRED'].includes(item.query?.companyStatus || '')) return 'Ocorreu um erro ao processar esta consulta. Entre em contato com o suporte e informe o código da consulta.';
  if (item.query?.companyStatus === 'COMPLETED' && item.query.reportPdfGeneratedAt) return 'Consulta concluída. Seu relatório já está disponível.';
  if (isInAnalysis(item)) return 'Sua consulta está com a equipe técnica. Avisaremos você por e-mail quando estiver disponível.';
  if (item.query?.companyStatus === 'COMPLETED' || ['PAID', 'SUBMITTED', 'PROCESSING', 'IN_ANALYSIS'].includes(item.status) || ['SUBMITTED', 'PROCESSING', 'IN_ANALYSIS'].includes(item.query?.companyStatus || '')) return 'Sua consulta está sendo preparada. Avisaremos você por e-mail quando estiver disponível.';
  if (item.query?.companyStatus === 'COMPLETED') return 'Resultado recebido pela plataforma.';
  if (item.query?.requestSentAt) return 'Consulta enviada e aguardando atualização.';
  if (item.status === 'PENDING') return 'Pedido criado, mas o pagamento ainda não foi concluído. Continue de onde parou ou exclua para recomeçar.';
  return 'Aguardando envio da consulta.';
}

export default function QueriesTab({ queries, loading, onReload, onNewQuery }: { queries: AccountQuery[]; loading: boolean; onReload: () => void; onNewQuery: () => void }) {
  const [deletingId, setDeletingId] = useState('');
  const [refreshingId, setRefreshingId] = useState('');
  const [viewingId, setViewingId] = useState('');
  const [detailsId, setDetailsId] = useState('');
  const [error, setError] = useState('');
  // Pedidos pendentes primeiro: são os que precisam de ação.
  const sorted = [...queries].sort((a, b) => {
    const rank = (s: string) => (s === 'PENDING' ? 0 : 1);
    if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
  const pendingCount = queries.filter((q) => q.status === 'PENDING').length;

  async function refreshStatus(id: string) {
    setRefreshingId(id); setError('');
    try {
      const response = await fetch(`/api/account/queries/${encodeURIComponent(id)}/refresh`, { method: 'POST' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Não foi possível atualizar o status.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível atualizar o status.'); }
    finally { setRefreshingId(''); onReload(); }
  }

  async function removeOrder(id: string) {
    if (!window.confirm('Excluir este pedido pendente? Você poderá criar outro em seguida.')) return;
    setDeletingId(id); setError('');
    try {
      const response = await fetch(`/api/account/orders/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'Não foi possível excluir o pedido.');
      onReload();
    } catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível excluir o pedido.'); }
    finally { setDeletingId(''); }
  }

  return (
    <section className="customer-tab-content">
      <span className="customer-eyebrow">ACOMPANHAMENTO</span>
      <h1>Minhas consultas</h1>
      <p>
        {pendingCount > 0
          ? `Você tem ${pendingCount} pedido(s) aguardando pagamento. Continue de onde parou ou exclua para recomeçar.`
          : 'Acompanhe seus pedidos, continue pagamentos pendentes e baixe seus relatórios.'}
      </p>
      <p className="customer-query-guidance"><Check size={16} /> Escolha uma consulta para continuar.</p>

      {loading ? (
        <div className="customer-empty-card"><Clock3 size={22} /> Carregando seu histórico…</div>
      ) : sorted.length === 0 ? (
        <div className="customer-empty-card">
          <span className="customer-empty-icon"><FileText size={24} /></span>
          <div><h3>Nenhuma consulta ainda</h3><p>Quando você iniciar uma consulta, ela aparecerá aqui com o status atualizado.</p></div>
          <button onClick={onNewQuery}>Iniciar consulta <ArrowRight size={16} /></button>
        </div>
      ) : (
        <div className="customer-query-list">
          {sorted.map((item) => {
            const pending = item.status === 'PENDING';
            // O botão de download só aparece quando o PDF existe de fato —
            // concluída sem PDF ainda significa "processando o laudo".
            const hasPdf = Boolean(item.query?.reportPdfGeneratedAt);
            const completed = item.query?.companyStatus === 'COMPLETED' && hasPdf;
            const awaitingPdf = item.query?.companyStatus === 'COMPLETED' && !hasPdf;
            const failed = item.query?.companyStatus === 'FAILED' || ['NOT_FOUND', 'AUTH_ERROR', 'INVALID_INPUT', 'NO_CREDITS', 'FORBIDDEN', 'EXPIRED'].includes(item.query?.companyStatus || '');
            const ready = completed;
            const statusClass = pending ? 'pending' : failed ? 'failed' : ready ? 'completed' : item.query?.companyStatus === 'CANCELLED' || item.status === 'CANCELLED' ? 'cancelled' : 'processing';
            const processing = !pending && !failed && !completed && item.status !== 'CANCELLED' && item.query?.companyStatus !== 'CANCELLED';
            const refreshing = refreshingId === item.id;
            const expanded = detailsId === item.id;
            const queryCode = item.query?.codigoConsulta || item.id;
            return (
              <article className={`customer-query-card${pending ? ' is-pending' : ''}`} key={item.id}>
                <div className="customer-query-row">
                  <span className={`customer-query-status ${statusClass}`}>{statusLabel(item)}</span>
                  <strong className="customer-query-plate">{item.plate}</strong>
                  <time className="customer-query-date" dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time>
                  <span className="customer-query-code" title={`Código da consulta: ${queryCode}`}>Cód. {queryCode}</span>
                  {completed ? (
                    <div className="customer-query-report-actions">
                      <button className="customer-query-icon-action" type="button" aria-label={`Visualizar relatório da consulta ${queryCode}`} title="Visualizar consulta" onClick={() => setViewingId(item.id)}>
                        <Eye size={17} />
                      </button>
                      <a className="customer-query-icon-action" aria-label={`Baixar PDF da consulta ${queryCode}`} title="Baixar PDF" href={`/api/account/queries/${encodeURIComponent(item.id)}/pdf`}>
                        <ArrowDownToLine size={17} />
                      </a>
                    </div>
                  ) : pending ? (
                    <div className="customer-query-row-actions">
                      <Link
                        className="customer-query-pay-now"
                        href={`/minha-conta?checkout=1&produto=${encodeURIComponent(item.product.slug)}&placa=${encodeURIComponent(item.plate)}`}
                      >
                        <CreditCard size={14} /> Pagar agora
                      </Link>
                      <button className="customer-query-details-toggle" type="button" aria-expanded={expanded} onClick={() => setDetailsId(expanded ? '' : item.id)}>
                        {expanded ? 'Ocultar detalhes' : 'Ver detalhes'} <ChevronDown size={15} className={expanded ? 'is-expanded' : ''} />
                      </button>
                    </div>
                  ) : (
                    <button className="customer-query-details-toggle" type="button" aria-expanded={expanded} onClick={() => setDetailsId(expanded ? '' : item.id)}>
                      {expanded ? 'Ocultar detalhes' : 'Ver detalhes'} <ChevronDown size={15} className={expanded ? 'is-expanded' : ''} />
                    </button>
                  )}
                </div>
                {(processing || pending) && <div className={`customer-query-processing-notice${pending ? ' is-pending' : ''}`}><Clock3 size={18}/><div><strong>{pending ? 'Pedido aguardando pagamento' : 'Sua consulta está sendo preparada'}</strong><span>{pending ? 'Assim que o pagamento for confirmado, iniciaremos o processamento. Avisaremos você por e-mail quando o relatório estiver disponível.' : 'Não precisa ficar nesta página. Avisaremos você por e-mail assim que o relatório estiver disponível.'}</span></div></div>}
                {expanded && <div className="customer-query-details">
                <p>{statusHint(item)}</p>
                <div className="customer-query-meta"><span><small>Consulta</small><strong>{item.product.name}</strong></span><span><small>Código da consulta</small><strong>{queryCode}</strong></span></div>
                {completed && (
                  <div className="customer-query-result">
                    <strong>Relatório disponível</strong>
                    <span>{item.query?.report?.agregados?.marca ? `${item.query.report.agregados.marca} ${item.query.report.agregados.modelo || ''}` : 'Resultado recebido pela plataforma.'}</span>
                    <button className="customer-query-download" onClick={() => setViewingId(item.id)}><ArrowDownToLine size={15} /> Ver relatório</button>
                  </div>
                )}
                {awaitingPdf && (
                  <div className="customer-query-result">
                    <strong>Gerando o laudo…</strong>
                    <span>A consulta foi concluída e o PDF está sendo preparado. Volte em instantes e use o botão Atualizar status.</span>
                  </div>
                )}
                {pending && item.ticketUrl && (
                  <div className="customer-query-result">
                    <strong>Pagamento em aberto</strong>
                    <span>A cobrança deste pedido já foi gerada. Você pode abri-la novamente.</span>
                    <a className="customer-query-download" href={item.ticketUrl} target="_blank" rel="noopener noreferrer"><Receipt size={15} /> Abrir cobrança</a>
                  </div>
                )}
                {pending && (
                  <div className="customer-query-actions">
                    <Link
                      className="customer-primary-button"
                      href={`/minha-conta?checkout=1&produto=${encodeURIComponent(item.product.slug)}&placa=${encodeURIComponent(item.plate)}`}
                    >
                      Continuar pagamento <ArrowRight size={15} />
                    </Link>
                    <button
                      className="customer-danger-button"
                      onClick={() => removeOrder(item.id)}
                      disabled={deletingId === item.id}
                    >
                      {deletingId === item.id ? <LoaderCircle size={15} className="spin" /> : <Trash2 size={15} />}
                      {deletingId === item.id ? ' Excluindo…' : ' Excluir'}
                    </button>
                  </div>
                )}
                {failed && (
                  <div className="customer-query-actions">
                    <Link className="customer-secondary-button" href="/contato">Chamar suporte <ArrowRight size={15} /></Link>
                  </div>
                )}
                {!pending && !completed && !failed && item.status !== 'CANCELLED' && (
                  <div className="customer-query-actions">
                    <button className="customer-secondary-button" onClick={() => refreshStatus(item.id)} disabled={refreshing}>{refreshing ? <LoaderCircle size={15} className="spin" /> : <RefreshCw size={15} />} {refreshing ? 'Atualizando…' : 'Atualizar status'}</button>
                  </div>
                )}
                </div>}
              </article>
            );
          })}
        </div>
      )}
      {error && <p className="customer-inline-error">{error}</p>}

      {viewingId && (
        <div className="customer-report-modal" onClick={() => setViewingId('')}>
          <div className="customer-report-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="customer-report-modal-head">
              <strong>Relatório da consulta</strong>
              <div className="customer-report-modal-actions">
                <button
                  type="button"
                  className="customer-secondary-button"
                  onClick={() => {
                    const frame = document.getElementById('customer-report-frame') as HTMLIFrameElement | null;
                    if (frame?.contentWindow) { frame.contentWindow.focus(); frame.contentWindow.print(); }
                  }}
                >
                  Imprimir
                </button>
                <a
                  className="customer-secondary-button"
                  href={`/api/account/queries/${encodeURIComponent(viewingId)}/pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Baixar PDF
                </a>
                <button type="button" onClick={() => setViewingId('')}>Fechar</button>
              </div>
            </div>
            <iframe id="customer-report-frame" src={`/api/account/queries/${encodeURIComponent(viewingId)}/report`} className="customer-report-modal-frame" title="Relatório" />
          </div>
        </div>
      )}
    </section>
  );
}
