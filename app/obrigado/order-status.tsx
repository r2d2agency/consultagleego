'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CircleHelp, Clock3, Download, FileText, LoaderCircle } from 'lucide-react';
import { sendAdsConversion, trackEvent } from '@/lib/tracking';
import { readJson } from '@/lib/client-response';

type Order = {
  orderId: string; status: 'confirmed' | 'pending' | 'cancelled'; reportReady: boolean;
  productName: string; productSlug: string; plate: string; email: string; hasAccount: boolean;
  method: string | null; payUrl: string | null; conversion: { value: number; transactionId: string } | null;
};

const POLL_MS = 5000;
const MAX_POLL_MS = 30 * 60 * 1000;

export default function OrderStatus({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [missing, setMissing] = useState(!orderId);
  const [error, setError] = useState('');
  const sending = useRef(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/checkout/order-status?pedido=${encodeURIComponent(orderId)}`, { cache: 'no-store' });
    if (response.status === 404) { setMissing(true); return null; }
    const body = await readJson(response);
    if (!response.ok) throw new Error(body.error || 'Não foi possível consultar o pedido.');
    setError(''); setOrder(body.data);
    return body.data as Order;
  }, [orderId]);

  // Só acompanha: quem confirma o pagamento é o aviso do Asaas ao servidor.
  useEffect(() => {
    if (!orderId) return;
    const startedAt = Date.now();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      let finished = false;
      if (document.visibilityState === 'visible') {
        try { const data = await load(); finished = !data || data.reportReady || data.status === 'cancelled'; }
        catch (e) { if (!stopped) setError(e instanceof Error ? e.message : 'Não foi possível consultar o pedido.'); }
      }
      if (!stopped && !finished && Date.now() - startedAt < MAX_POLL_MS) timer = setTimeout(tick, POLL_MS);
    };
    void tick();
    return () => { stopped = true; if (timer) clearTimeout(timer); };
  }, [orderId, load]);

  // Conversão de compra: só com o pagamento confirmado e uma vez por pedido. O
  // transaction_id ainda protege se o navegador não guardar a marca local.
  const transactionId = order?.conversion?.transactionId;
  const value = order?.conversion?.value;
  const productName = order?.productName;
  useEffect(() => {
    if (!transactionId || value === undefined) return;
    const key = `consultagleego_purchase_${transactionId}`;
    const send = async () => {
      if (sending.current) return;
      try { if (localStorage.getItem(key)) return; } catch { /* segue com o transaction_id */ }
      sending.current = true;
      const sent = await sendAdsConversion('purchase', { value, currency: 'BRL', transaction_id: transactionId });
      if (!sent) { sending.current = false; return; }
      trackEvent('purchase', { value, currency: 'BRL', transaction_id: transactionId, item_name: productName });
      try { localStorage.setItem(key, '1'); } catch { /* armazenamento bloqueado */ }
    };
    void send();
    // Quem aceita os cookies já nesta página também é contado.
    const onConsent = () => { void send(); };
    window.addEventListener('consultagleego-consent', onConsent);
    return () => window.removeEventListener('consultagleego-consent', onConsent);
  }, [transactionId, value, productName]);

  if (missing) return <div className="thank-you-card">
    <span className="thank-you-icon is-neutral"><CircleHelp size={34}/></span>
    <h1>Não encontramos este pedido neste navegador</h1>
    <p>Se você já pagou, fique tranquilo: avisamos por e-mail assim que o relatório estiver pronto. Você também pode entrar na sua conta para acompanhar.</p>
    <div className="thank-you-actions"><Link className="button" href="/minha-conta">Entrar na minha conta</Link></div>
  </div>;

  if (!order) return <div className="thank-you-card" role="status">
    {error ? <><h1>Não foi possível carregar o pedido</h1><p>{error} Vamos tentar de novo em instantes.</p></> : <><LoaderCircle className="spin" size={30}/><p>Carregando seu pedido…</p></>}
  </div>;

  const summary = <dl className="thank-you-summary">
    <div><dt>Pedido</dt><dd>{order.orderId.slice(-8).toUpperCase()}</dd></div>
    <div><dt>Consulta</dt><dd>{order.productName}</dd></div>
    <div><dt>Placa</dt><dd>{order.plate}</dd></div>
  </dl>;

  if (order.status === 'cancelled') return <div className="thank-you-card">
    <span className="thank-you-icon is-neutral"><CircleHelp size={34}/></span>
    <h1>Este pedido foi cancelado</h1>
    <p>O pagamento não foi concluído. Você pode refazer o pedido quando quiser.</p>
    {summary}
    <div className="thank-you-actions"><Link className="button" href={`/checkout?placa=${order.plate}&produto=${encodeURIComponent(order.productSlug)}`}>Refazer pedido</Link></div>
  </div>;

  if (order.status === 'pending') return <div className="thank-you-card" role="status" aria-live="polite">
    <span className="thank-you-icon is-pending"><Clock3 size={34}/></span>
    <h1>Aguardando confirmação do pagamento</h1>
    <p>{order.method === 'boleto' ? 'O boleto pode levar até 3 dias úteis para ser compensado.' : 'A confirmação costuma chegar em poucos instantes.'} Esta página atualiza sozinha e avisaremos em <strong>{order.email}</strong> quando o relatório estiver pronto.</p>
    {summary}
    {order.payUrl && <div className="thank-you-actions"><a className="button button-outline" href={order.payUrl}>Ainda não paguei: abrir pagamento no Asaas</a><Link className="button button-outline" href={`/checkout?placa=${order.plate}&produto=${encodeURIComponent(order.productSlug)}`}>Trocar forma de pagamento</Link></div>}
  </div>;

  return <div className="thank-you-card" role="status" aria-live="polite">
    <span className="thank-you-icon is-confirmed"><CheckCircle2 size={36}/></span>
    <h1>{order.reportReady ? 'Pagamento confirmado, relatório disponível' : 'Pagamento confirmado'}</h1>
    <p>{order.reportReady ? 'Sua consulta foi concluída. Baixe o relatório agora ou acesse depois pela sua conta.' : <>Estamos preparando seu relatório. Isso costuma levar até 15 minutos, e avisaremos em <strong>{order.email}</strong>.</>}</p>
    {summary}
    <div className="thank-you-actions">
      {order.reportReady && <a className="button" href={`/api/account/queries/${encodeURIComponent(order.orderId)}/pdf`}><Download size={17}/> Baixar relatório</a>}
      <Link className={`button${order.reportReady ? ' button-outline' : ''}`} href="/minha-conta"><FileText size={17}/> Ir para minha conta</Link>
    </div>
    {order.hasAccount && <small>Comprou sem cadastro? Enviamos para {order.email} um link para você criar sua senha.</small>}
  </div>;
}
