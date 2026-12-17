'use client';

import { useEffect, useRef, useState } from 'react';
import { LoaderCircle, LockKeyhole, QrCode, Receipt } from 'lucide-react';
import PaymentSuccess from './payment-success';

type Props = {
  orderId: string;
  payerEmail: string;
  payerCpf: string;
  methods: { pix: boolean; boleto: boolean };
  preferredMethod?: 'pix' | 'boleto' | null;
  onSuccess: () => void;
  onError: (message: string) => void;
};

export default function PaymentMethodSelector({ orderId, payerEmail, payerCpf, methods, preferredMethod, onSuccess, onError }: Props) {
  const [selected, setSelected] = useState<'pix' | 'boleto' | null>(preferredMethod || null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [pixData, setPixData] = useState<{ qrCode: string; qrCodeBase64: string } | null>(null);
  const [boletoData, setBoletoData] = useState<{ ticketUrl: string } | null>(null);
  const [successMethod, setSuccessMethod] = useState<'pix' | null>(null);
  const autoStarted = useRef(false);

  const available: Array<{ id: 'pix' | 'boleto'; label: string; icon: React.ReactNode }> = [];
  if (methods.pix) available.push({ id: 'pix', label: 'Pix', icon: <QrCode size={18} /> });
  if (methods.boleto) available.push({ id: 'boleto', label: 'Boleto', icon: <Receipt size={18} /> });

  // Método escolhido no modal: gera a cobrança automaticamente uma única vez na montagem.
  useEffect(() => {
    if (autoStarted.current || !preferredMethod) return;
    autoStarted.current = true;
    setSelected(preferredMethod);
    void generateOffline(preferredMethod);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferredMethod]);

  async function generateOffline(method: 'pix' | 'boleto') {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/checkout/offline-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, method, payerEmail, payerIdentification: { type: 'CPF', number: payerCpf.replace(/\D/g, '') } }),
      });
      const raw = await response.text();
      let body: any = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { throw new Error(`HTTP ${response.status} — resposta não-JSON do servidor: ${raw.slice(0, 200) || '(corpo vazio)'}.`); }
      if (!response.ok) throw new Error(body.error || `HTTP ${response.status} — não foi possível gerar a cobrança.`);
      if (method === 'pix') {
        if (!body.data?.qrCode && !body.data?.qrCodeBase64) throw new Error(body.error || 'O Mercado Pago não devolveu o QR Code do Pix. Tente novamente em instantes.');
        setPixData({ qrCode: body.data.qrCode, qrCodeBase64: body.data.qrCodeBase64 });
      } else {
        if (!body.data?.ticketUrl) throw new Error(body.error || 'O Mercado Pago não devolveu o link do boleto. Tente novamente em instantes.');
        setBoletoData({ ticketUrl: body.data.ticketUrl });
      }
    } catch (e) { const message = e instanceof Error ? e.message : 'Não foi possível gerar a cobrança.'; setError(message); onError(message); }
    finally { setLoading(false); }
  }

  async function fetchPaymentStatus() {
    const response = await fetch(`/api/checkout/payment-status?orderId=${encodeURIComponent(orderId)}`, { cache: 'no-store' });
    const raw = await response.text();
    let body: any = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { throw new Error(`HTTP ${response.status} — resposta não-JSON do servidor: ${raw.slice(0, 200) || '(corpo vazio)'}.`); }
    if (!response.ok) throw new Error(body.error || 'Não foi possível consultar o status do pagamento.');
    return body.data?.status as string | undefined;
  }

  // Pix é confirmado em segundos: enquanto o QR Code estiver na tela, consulta o
  // status em segundo plano e avança sozinho quando o pagamento for aprovado.
  // Falhas pontuais são ignoradas; o botão "Já paguei" continua como alternativa.
  useEffect(() => {
    if (selected !== 'pix' || !pixData || successMethod) return;
    const startedAt = Date.now();
    const MAX_POLLING_MS = 30 * 60 * 1000;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === 'visible') {
        try {
          const status = await fetchPaymentStatus();
          if (stopped) return;
          if (status === 'APPROVED') { setSuccessMethod('pix'); return; }
          if (['REJECTED', 'CANCELLED', 'EXPIRED', 'REFUNDED', 'CHARGEBACK'].includes(status || '')) {
            setError('O pagamento não foi aprovado. Confira os dados ou tente outro método de pagamento.');
            return;
          }
        } catch { /* tenta de novo no próximo ciclo */ }
      }
      if (Date.now() - startedAt < MAX_POLLING_MS) timer = setTimeout(tick, 5000);
    };
    timer = setTimeout(tick, 5000);
    return () => { stopped = true; if (timer) clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, pixData, successMethod, orderId]);

  /** "Já paguei" consulta o status real no provedor antes de liberar o cliente. */
  async function confirmOfflinePayment() {
    setChecking(true); setError('');
    try {
      const status = await fetchPaymentStatus();
      if (status === 'APPROVED') { setSuccessMethod('pix'); return; }
      if (['REJECTED', 'CANCELLED', 'EXPIRED', 'REFUNDED', 'CHARGEBACK'].includes(status || '')) {
        throw new Error('O pagamento não foi aprovado. Confira os dados ou tente outro método de pagamento.');
      }
      throw new Error('Pagamento ainda não confirmado pelo banco. Aguarde alguns minutos e clique em "Já paguei" novamente.');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Não foi possível consultar o status do pagamento.';
      setError(message); onError(message);
    } finally { setChecking(false); }
  }

  if (successMethod) return <PaymentSuccess onFinish={onSuccess} />;

  if (selected === 'pix' && pixData) {
    return (
      <div className="checkout-offline-result">
        <div className="checkout-offline-header"><QrCode size={20} /><span>Pague com Pix</span></div>
        {pixData.qrCodeBase64 && <img src={`data:image/png;base64,${pixData.qrCodeBase64}`} alt="QR Code Pix" className="checkout-pix-qr" />}
        {pixData.qrCode && <textarea readOnly value={pixData.qrCode} className="checkout-pix-code" rows={4} />}
        <p className="checkout-hint">Escaneie o QR Code com o app do seu banco para pagar. A confirmação é automática.</p>
        {!error && <div className="checkout-aggregate-status" role="status"><LoaderCircle size={16} className="spin" /> Aguardando a confirmação do pagamento…</div>}
        {error && <p className="form-error">{error}</p>}
        <button className="button" onClick={confirmOfflinePayment} disabled={checking}>
          {checking ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />}
          {checking ? 'Verificando…' : 'Já paguei'}
        </button>
      </div>
    );
  }

  if (selected === 'boleto' && boletoData) {
    return (
      <div className="checkout-offline-result">
        <div className="checkout-offline-header"><Receipt size={20} /><span>Boleto gerado</span></div>
        <p className="checkout-hint">Clique abaixo para abrir o boleto. A confirmação pode levar até 2 dias úteis.</p>
        {error && <p className="form-error">{error}</p>}
        <a className="button" href={boletoData.ticketUrl} target="_blank" rel="noopener noreferrer"><LockKeyhole size={17} /> Abrir boleto</a>
        <button className="button secondary" onClick={confirmOfflinePayment} disabled={checking}>
          {checking ? <LoaderCircle className="spin" size={17} /> : <LockKeyhole size={17} />}
          {checking ? 'Verificando…' : 'Já paguei'}
        </button>
      </div>
    );
  }

  return (
    <div className="checkout-method-selector">
      <div className="checkout-method-grid">
        {available.map(method => (
          <button key={method.id} type="button" className="checkout-method-option" onClick={() => { setSelected(method.id); if (method.id === 'pix' || method.id === 'boleto') generateOffline(method.id); }}>
            {method.icon}
            <span>{method.label}</span>
          </button>
        ))}
      </div>
      {loading && <div className="checkout-aggregate-status"><LoaderCircle size={16} className="spin" /> Gerando cobrança…</div>}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
