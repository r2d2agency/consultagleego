'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { CreditCard, LoaderCircle, LockKeyhole, QrCode, Receipt } from 'lucide-react';
import PaymentSuccess from './payment-success';

type Method = 'card' | 'pix' | 'boleto';

type Props = {
  orderId: string;
  amountCents: number;
  methods: { card: boolean; pix: boolean; boleto: boolean };
  preferredMethod?: Method | null;
  onSuccess: () => void;
  onError: (message: string) => void;
};

const FAILED_STATUSES = ['REJECTED', 'CANCELLED', 'EXPIRED', 'REFUNDED', 'CHARGEBACK'];

const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

type CardFields = { holderName: string; number: string; expiry: string; ccv: string };

export default function AsaasPaymentMethods({ orderId, amountCents, methods, preferredMethod, onSuccess, onError }: Props) {
  const [selected, setSelected] = useState<Method | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pix, setPix] = useState<{ qrCodeBase64: string; payload: string } | null>(null);
  const [boleto, setBoleto] = useState<{ invoiceUrl: string; bankSlipUrl: string; nossoNumero: string } | null>(null);
  const [cardResult, setCardResult] = useState<{ approved: boolean; invoiceUrl: string } | null>(null);
  const [card, setCard] = useState<CardFields>({ holderName: '', number: '', expiry: '', ccv: '' });
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const autoStarted = useRef(false);

  const available: Array<{ id: Method; label: string; icon: React.ReactNode }> = [];
  if (methods.card) available.push({ id: 'card', label: 'Cartão de crédito', icon: <CreditCard size={18} /> });
  if (methods.pix) available.push({ id: 'pix', label: 'Pix', icon: <QrCode size={18} /> });
  if (methods.boleto) available.push({ id: 'boleto', label: 'Boleto', icon: <Receipt size={18} /> });

  async function generate(method: Method, cardPayload?: CardFields) {
    setSelected(method);
    if (method !== 'card') setLoading(true);
    setError('');
    try {
      const body: Record<string, unknown> = { orderId, method };
      if (method === 'card' && cardPayload) {
        const digits = cardPayload.expiry.replace(/\D/g, '');
        body.card = { holderName: cardPayload.holderName, number: cardPayload.number, expiryMonth: digits.slice(0, 2), expiryYear: digits.slice(2), ccv: cardPayload.ccv };
      }
      const response = await fetch('/api/checkout/asaas-payment', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const raw = await response.text();
      let parsed: any = {};
      try { parsed = raw ? JSON.parse(raw) : {}; } catch {
        // HTML vem do proxy (container reiniciou ou estourou o tempo), não da
        // rota: o conteúdo não diz nada ao cliente.
        throw new Error(`O servidor não respondeu como esperado (HTTP ${response.status}). Tente novamente em instantes.`);
      }
      if (!response.ok) throw new Error(parsed.error || `HTTP ${response.status} — não foi possível gerar a cobrança.`);
      if (method === 'pix') {
        if (!parsed.data?.pix?.qrCodeBase64 && !parsed.data?.pix?.payload) throw new Error('O Asaas não devolveu o QR Code do Pix. Tente novamente.');
        setPix(parsed.data.pix);
      } else if (method === 'boleto') {
        if (!parsed.data?.boleto?.invoiceUrl && !parsed.data?.boleto?.bankSlipUrl) throw new Error('O Asaas não devolveu o link do boleto. Tente novamente.');
        setBoleto(parsed.data.boleto);
      } else {
        const approved = parsed.data?.status === 'APPROVED' || parsed.data?.status === 'CONFIRMED';
        setCardResult({ approved, invoiceUrl: parsed.data?.card?.invoiceUrl || '' });
        if (approved) onSuccess();
        else throw new Error('O pagamento está em análise. Não pague de novo: a consulta é liberada assim que ele for aprovado.');
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Não foi possível gerar a cobrança.';
      setError(message);
      onError(message);
    } finally {
      setLoading(false);
    }
  }

  // Método escolhido no modal: gera a cobrança automaticamente uma única vez.
  useEffect(() => {
    if (autoStarted.current || !preferredMethod) return;
    autoStarted.current = true;
    if (preferredMethod === 'card') { setSelected('card'); return; }
    void generate(preferredMethod);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferredMethod]);

  async function fetchPaymentStatus() {
    const response = await fetch(`/api/checkout/payment-status?orderId=${encodeURIComponent(orderId)}`, { cache: 'no-store' });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body) throw new Error(body?.error || 'Não foi possível consultar o status do pagamento. Tente novamente.');
    return String(body.data?.status || '');
  }

  // Pix é confirmado em segundos: enquanto o QR Code estiver na tela, consulta o
  // status a cada 5s e avança sozinho. Falhas pontuais são ignoradas; o botão
  // "Já paguei" continua como alternativa.
  useEffect(() => {
    if (!pix || confirmed) return;
    const startedAt = Date.now();
    const MAX_POLLING_MS = 30 * 60 * 1000;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const status = await fetchPaymentStatus();
          if (stopped) return;
          if (status === 'APPROVED') { setError(''); setConfirmed(true); return; }
          if (FAILED_STATUSES.includes(status)) { setError('O pagamento não foi aprovado. Gere uma nova cobrança ou escolha outro método.'); return; }
        } catch { /* tenta de novo no próximo ciclo */ }
      }
      if (!stopped && Date.now() - startedAt < MAX_POLLING_MS) timer = setTimeout(tick, 5000);
    };
    timer = setTimeout(tick, 5000);
    return () => { stopped = true; if (timer) clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pix, confirmed, orderId]);

  /** "Já paguei": consulta o status real no Asaas antes de liberar o cliente. */
  async function confirmPayment() {
    setChecking(true); setError('');
    try {
      const status = await fetchPaymentStatus();
      if (status === 'APPROVED') { setConfirmed(true); return; }
      setError(FAILED_STATUSES.includes(status)
        ? 'O pagamento não foi aprovado. Gere uma nova cobrança ou escolha outro método.'
        : 'Pagamento ainda não confirmado pelo banco. Aguarde um pouco e clique em "Já paguei" novamente.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível consultar o status do pagamento.');
    } finally { setChecking(false); }
  }

  async function copyPixCode() {
    if (!pix?.payload) return;
    try { await navigator.clipboard.writeText(pix.payload); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard bloqueado */ }
  }

  async function submitCard(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    await generate('card', card);
  }

  if (confirmed) return <PaymentSuccess method={pix ? 'pix' : 'card'} onFinish={onSuccess} />;

  if (cardResult?.approved) {
    return <div className="checkout-offline-result">
      <div className="checkout-offline-header"><LockKeyhole size={20} /><span>Pagamento aprovado</span></div>
      <p className="checkout-hint">Seu cartão foi aprovado. A consulta já está sendo preparada.</p>
    </div>;
  }

  if (pix) {
    return <div className="checkout-offline-result">
      <div className="checkout-offline-header"><QrCode size={20} /><span>Pague com Pix</span></div>
      {pix.qrCodeBase64 && <img src={`data:image/png;base64,${pix.qrCodeBase64}`} alt="QR Code Pix" className="checkout-pix-qr" />}
      {pix.payload && <textarea readOnly value={pix.payload} className="checkout-pix-code" rows={4} />}
      {pix.payload && <button type="button" className="button secondary" onClick={copyPixCode}>{copied ? 'Código copiado' : 'Copiar código Pix'}</button>}
      <p className="checkout-hint">Escaneie o QR Code ou cole o código no app do seu banco. A confirmação é automática.</p>
      {!error && <div className="checkout-aggregate-status" role="status"><LoaderCircle size={16} className="spin" /> Aguardando a confirmação do pagamento…</div>}
      {error && <p className="form-error">{error}</p>}
      <button type="button" className="button" onClick={confirmPayment} disabled={checking}>
        {checking ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />}
        {checking ? 'Verificando…' : 'Já paguei'}
      </button>
    </div>;
  }

  if (boleto) {
    const url = boleto.bankSlipUrl || boleto.invoiceUrl;
    return <div className="checkout-offline-result">
      <div className="checkout-offline-header"><Receipt size={20} /><span>Boleto gerado</span></div>
      <p className="checkout-hint">Abra o boleto para pagar. A compensação pode levar até 2 dias úteis.</p>
      {boleto.nossoNumero && <p className="checkout-hint">Nosso número: <strong>{boleto.nossoNumero}</strong></p>}
      {url && <a className="button" href={url} target="_blank" rel="noopener noreferrer">Abrir boleto</a>}
      {error && <p className="form-error">{error}</p>}
      <button type="button" className="button secondary" onClick={confirmPayment} disabled={checking}>
        {checking ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />}
        {checking ? 'Verificando…' : 'Já paguei'}
      </button>
    </div>;
  }

  if (selected === 'card') {
    return <form className="checkout-card-form" onSubmit={submitCard}>
      <label>Nome impresso no cartão<input value={card.holderName} onChange={e => setCard({ ...card, holderName: e.target.value })} autoComplete="cc-name" required /></label>
      <label>Número do cartão<input value={card.number} onChange={e => setCard({ ...card, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })} inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" required /></label>
      <div className="checkout-card-form-row">
        <label>Validade<input value={card.expiry} onChange={e => { const d = e.target.value.replace(/\D/g, '').slice(0, 4); setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d }); }} placeholder="MM/AA" inputMode="numeric" autoComplete="cc-exp" required /></label>
        <label>CVV<input value={card.ccv} onChange={e => setCard({ ...card, ccv: e.target.value.replace(/\D/g, '').slice(0, 4) })} inputMode="numeric" autoComplete="cc-csc" required /></label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <button className="button" type="submit" disabled={loading}>
        {loading ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />}
        {loading ? 'Processando…' : `Pagar ${brl(amountCents)}`}
      </button>
      <button type="button" className="button secondary" onClick={() => { setSelected(null); setError(''); }} disabled={loading}>Escolher outro método</button>
    </form>;
  }

  return <div className="checkout-method-selector">
    <div className="checkout-method-grid">
      {available.map(method => <button key={method.id} type="button" className="checkout-method-option" onClick={() => { if (method.id === 'card') { setSelected('card'); return; } void generate(method.id); }}>
        {method.icon}
        <span>{method.label}</span>
      </button>)}
    </div>
    {loading && <div className="checkout-aggregate-status"><LoaderCircle size={16} className="spin" /> Gerando cobrança…</div>}
    {error && <p className="form-error">{error}</p>}
  </div>;
}
