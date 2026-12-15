'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { CreditCard, LoaderCircle, LockKeyhole, QrCode, Receipt } from 'lucide-react';

type Method = 'card' | 'pix' | 'boleto';

type Props = {
  orderId: string;
  amountCents: number;
  methods: { card: boolean; pix: boolean; boleto: boolean };
  preferredMethod?: Method | null;
  onSuccess: () => void;
  onError: (message: string) => void;
};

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
        // 502/504 em HTML vêm do proxy (container reiniciou ou estourou o tempo),
        // não da rota: mostre o status e o trecho para diagnóstico.
        throw new Error(`HTTP ${response.status}${raw ? `: ${raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}` : ' (corpo vazio)'}`);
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
        else throw new Error('O cartão foi recusado pelo banco emissor. Confira os dados ou tente outro cartão.');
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

  async function copyPixCode() {
    if (!pix?.payload) return;
    try { await navigator.clipboard.writeText(pix.payload); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard bloqueado */ }
  }

  async function submitCard(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    await generate('card', card);
  }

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
    </div>;
  }

  if (boleto) {
    const url = boleto.bankSlipUrl || boleto.invoiceUrl;
    return <div className="checkout-offline-result">
      <div className="checkout-offline-header"><Receipt size={20} /><span>Boleto gerado</span></div>
      <p className="checkout-hint">Abra o boleto para pagar. A compensação pode levar até 2 dias úteis.</p>
      {boleto.nossoNumero && <p className="checkout-hint">Nosso número: <strong>{boleto.nossoNumero}</strong></p>}
      {url && <a className="button" href={url} target="_blank" rel="noopener noreferrer">Abrir boleto</a>}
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
