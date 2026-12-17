'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CarFront, Check, CreditCard, ExternalLink, LoaderCircle, LockKeyhole, MapPin, QrCode, Receipt, Scale, ShieldCheck, Tag, User } from 'lucide-react';
import type { CatalogProduct } from '@/lib/catalog';
import AuthModal from '@/components/auth-modal';
import type { CheckoutConfig } from '@/lib/checkout-config';
import { postRepeatable, readJson } from '@/lib/client-response';
import { companyInfo } from '@/lib/company-info';
import { captureAttribution, sendAdsConversion, trackEvent } from '@/lib/tracking';
import PaymentMethodSelector from './payment-method-selector';

type Address = { postalCode: string; street: string; number: string; complement: string; neighborhood: string; city: string; state: string };
type Method = 'pix' | 'card' | 'boleto';
type Vehicle = Record<string, unknown>;

const emptyAddress: Address = { postalCode: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' };
const METHODS: Array<{ id: Method; label: string; hint: string; icon: React.ReactNode }> = [
  { id: 'pix', label: 'Pix', hint: 'Confirmação em instantes', icon: <QrCode size={20}/> },
  { id: 'card', label: 'Cartão de crédito', hint: 'Digitado só na página do Asaas', icon: <CreditCard size={20}/> },
  { id: 'boleto', label: 'Boleto', hint: 'Até 3 dias úteis', icon: <Receipt size={20}/> },
];
const VEHICLE_FIELDS: Array<[string, string]> = [['Marca', 'marca'], ['Modelo', 'modelo'], ['Ano', 'anoModelo'], ['Cor', 'cor']];
const VISIBLE_FEATURES = 8;

const brl = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const postJson = (url: string, body: unknown) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

type CheckoutFormProps = { product: CatalogProduct; plate: string; embedded?: boolean; onBack?: () => void; initialConfig?: CheckoutConfig | null };

const firstMethod = (config: CheckoutConfig | null) => METHODS.find(item => config?.methods[item.id])?.id || null;

/**
 * Resumo do pedido e dados do comprador. O pagamento acontece na página do
 * provedor: este formulário não tem, e não deve ter, campos de cartão.
 */
export default function CheckoutForm({ product, plate, embedded = false, onBack, initialConfig = null }: CheckoutFormProps) {
  const [config, setConfig] = useState<CheckoutConfig | null>(initialConfig);
  const [configError, setConfigError] = useState('');
  const [method, setMethod] = useState<Method | null>(firstMethod(initialConfig));
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [chassi, setChassi] = useState('');
  const [address, setAddress] = useState<Address>(emptyAddress);
  const [cepLoading, setCepLoading] = useState(false);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; discountCents: number; subtotalCents: number; totalCents: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginOpen, setLoginOpen] = useState(false);
  const [offlineOrderId, setOfflineOrderId] = useState('');

  const loggedIn = Boolean(config?.loggedIn);
  const isMercadoPago = config?.provider === 'mercadopago';
  const providerName = config?.provider === 'asaas' ? 'Asaas' : isMercadoPago ? 'Mercado Pago' : '';
  const available = METHODS.filter(item => config?.methods[item.id]);
  const totalCents = coupon ? coupon.totalCents : product.priceCents;
  const isFree = totalCents <= 0;

  const loadConfig = useCallback(async () => {
    setConfigError('');
    try {
      const response = await fetch('/api/checkout/config', { cache: 'no-store' });
      const body = await readJson(response);
      if (!response.ok || !body.data) throw new Error(body.error || 'Não foi possível carregar as formas de pagamento.');
      const data = body.data as CheckoutConfig;
      setConfig(data);
      setMethod(current => (current && data.methods[current] ? current : firstMethod(data)));
    } catch (e) { setConfigError(e instanceof Error ? e.message : 'Não foi possível carregar as formas de pagamento.'); }
  }, []);

  const hasInitialConfig = Boolean(initialConfig);
  useEffect(() => { captureAttribution(); if (!hasInitialConfig) void loadConfig(); }, [loadConfig, hasInitialConfig]);

  // Quem volta da página do Asaas pelo botão do navegador pode encontrar esta
  // tela congelada como estava ao sair: leva para a página do pedido.
  const orderPage = useRef('');
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => { if (!event.persisted) return; if (orderPage.current) window.location.replace(orderPage.current); else setLoading(false); };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  // Cliente logado: aproveita o cadastro e registra o pedido pendente na conta.
  useEffect(() => {
    if (!loggedIn) return;
    let active = true;
    fetch('/api/account/profile').then(readJson).then(body => {
      const data = body?.data;
      if (!active || !data) return;
      setName(data.name || ''); setEmail(data.email || ''); setCpf(data.cpf || ''); setPhone(data.phone || '');
      setAddress({ postalCode: data.postalCode || '', street: data.street || '', number: data.number || '', complement: data.complement || '', neighborhood: data.neighborhood || '', city: data.city || '', state: data.state || '' });
    }).catch(() => undefined);
    postJson('/api/checkout/start', { productSlug: product.slug, plate }).catch(() => undefined);
    postJson('/api/account/aggregates', { plate }).then(readJson).then(body => {
      if (!active || !body?.data) return;
      const data = (body.data.aggregates || null) as Vehicle | null;
      setVehicle(data);
      const found = data ? data.chassi ?? data.Chassi ?? data.CHASSI ?? data.numeroChassi ?? data.NumeroChassi : null;
      const raw = typeof found === 'string' && found.trim() ? found : body.data.knownChassi;
      if (typeof raw === 'string') setChassi(current => current || raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17));
    }).catch(() => undefined);
    return () => { active = false; };
  }, [loggedIn, product.slug, plate]);

  async function applyCoupon() {
    const code = couponCode.trim();
    if (!code) { setCouponError('Informe o código do cupom.'); return; }
    setCouponLoading(true); setCouponError('');
    try {
      const response = await postJson('/api/checkout/coupon', { code, productSlug: product.slug, email, cpf });
      const body = await readJson(response);
      if (!response.ok || !body.data) throw new Error(body.error || 'Não foi possível aplicar o cupom.');
      setCoupon(body.data); setCouponCode(body.data.code);
    } catch (e) { setCoupon(null); setCouponError(e instanceof Error ? e.message : 'Não foi possível aplicar o cupom.'); }
    finally { setCouponLoading(false); }
  }

  async function lookupCep() {
    const digits = address.postalCode.replace(/\D/g, '');
    if (digits.length !== 8) return;
    setCepLoading(true);
    try {
      const response = await fetch(`/api/checkout/cep?cep=${digits}`);
      const body = await readJson(response);
      if (response.ok && body.data) setAddress(current => ({ ...current, street: body.data.street, neighborhood: body.data.neighborhood, city: body.data.city, state: body.data.state }));
    } catch { /* o cliente preenche à mão */ }
    finally { setCepLoading(false); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!consent) { setError('Aceite os termos e políticas para continuar.'); return; }
    if (!isFree && !method) { setError('Escolha a forma de pagamento.'); return; }
    setLoading(true); setError('');
    let leaving = false;
    try {
      const response = await postRepeatable('/api/checkout/prepare', { productSlug: product.slug, plate, chassi: chassi || undefined, name, email, cpf, phone, address, couponCode: coupon?.code || '', legalConsentAccepted: consent });
      const body = await readJson(response);
      if (body.code === 'LOGIN_REQUIRED') { setError(body.error); setLoginOpen(true); return; }
      if (!response.ok || !body.data) throw new Error(body.error || 'Não foi possível preparar o pedido.');
      const orderId = body.data.orderId as string;
      const total = body.data.totalCents as number;
      const thankYou = `/obrigado?pedido=${encodeURIComponent(orderId)}`;

      if (total <= 0) {
        const free = await postRepeatable('/api/checkout/payment', { orderId });
        const freeBody = await readJson(free);
        if (!free.ok) throw new Error(freeBody.error || 'Não foi possível confirmar o pedido.');
        leaving = true; window.location.assign(thankYou);
        return;
      }

      const item = { value: total / 100, currency: 'BRL' };
      if (isMercadoPago) {
        trackEvent('begin_checkout', { ...item, item_id: product.slug });
        void sendAdsConversion('begin_checkout', item);
        setOfflineOrderId(orderId);
        return;
      }
      const charge = await postRepeatable('/api/checkout/asaas-payment', { orderId, method });
      const chargeBody = await readJson(charge);
      if (!charge.ok || !chargeBody.data?.redirectUrl) throw new Error(chargeBody.error || 'Não foi possível abrir a página de pagamento.');
      trackEvent('begin_checkout', { ...item, item_id: product.slug });
      // Segura a saída por no máximo 800 ms, só para a conversão ser enviada.
      await sendAdsConversion('begin_checkout', item, 800);
      // O "voltar" do navegador cai na página do pedido, mesmo se o Asaas não
      // trouxer o cliente de volta sozinho.
      orderPage.current = thankYou;
      window.history.replaceState(null, '', thankYou);
      leaving = true; window.location.assign(chargeBody.data.redirectUrl);
    } catch (e) { setError(e instanceof Error && e.message ? e.message : 'Não foi possível continuar. Tente novamente.'); }
    finally { if (!leaving) setLoading(false); }
  }

  const pageClass = `checkout-page${embedded ? ' checkout-page-embedded' : ''}`;
  const back = embedded && onBack && <button className="checkout-modal-back" type="button" onClick={onBack}><ArrowLeft size={15}/> Voltar às consultas</button>;

  if (offlineOrderId && (method === 'pix' || method === 'boleto')) return <section className={pageClass}><div className="checkout-shell checkout-shell-single">
    <section className="checkout-card">
      <button className="checkout-modal-back" type="button" onClick={() => setOfflineOrderId('')}><ArrowLeft size={15}/> Voltar ao resumo</button>
      <h1>Finalize o pagamento</h1>
      <p>Pedido <strong>{offlineOrderId.slice(-8).toUpperCase()}</strong> · {product.name} · placa <strong>{plate}</strong> · {brl(totalCents)}</p>
      <PaymentMethodSelector orderId={offlineOrderId} payerEmail={email} payerCpf={cpf} methods={config!.methods} preferredMethod={method} onSuccess={() => window.location.assign(`/obrigado?pedido=${encodeURIComponent(offlineOrderId)}`)} onError={() => undefined}/>
    </section>
  </div></section>;

  const vehicleRows = VEHICLE_FIELDS.map(([label, key]) => [label, vehicle?.[key] ?? vehicle?.[key.charAt(0).toUpperCase() + key.slice(1)]] as const).filter(([, value]) => value);

  return <section className={pageClass}>
    <AuthModal open={loginOpen} plate={plate} onClose={() => setLoginOpen(false)} onSuccess={() => { setLoginOpen(false); setError(''); void loadConfig(); }}/>
    {back}
    <div className="checkout-shell">
      <aside className="checkout-summary" aria-labelledby="checkout-summary-title">
        <span className="eyebrow">RESUMO DO PEDIDO</span>
        {embedded ? <h2 id="checkout-summary-title">{product.name}</h2> : <h1 id="checkout-summary-title">{product.name}</h1>}
        <div className="checkout-vehicle-card">
          <div className="checkout-vehicle-icon"><CarFront size={22}/></div>
          <div><small>PLACA CONSULTADA</small><strong>{plate}</strong></div>
        </div>
        {vehicleRows.length > 0 && <div className="checkout-aggregate-grid">{vehicleRows.map(([label, value]) => <div key={label}><small>{label}</small><strong>{String(value)}</strong></div>)}</div>}
        {product.features.length > 0 && <div className="checkout-includes">
          <h3>O que vem no relatório</h3>
          <ul>{product.features.slice(0, VISIBLE_FEATURES).map((feature, index) => <li key={`${feature}-${index}`}><Check size={14}/> {feature}</li>)}</ul>
          {product.features.length > VISIBLE_FEATURES && <details><summary>Ver todos os {product.features.length} itens</summary><ul>{product.features.slice(VISIBLE_FEATURES).map((feature, index) => <li key={`${feature}-${index}`}><Check size={14}/> {feature}</li>)}</ul></details>}
        </div>}
        {coupon && coupon.discountCents > 0 && <>
          <div className="checkout-price-row"><span>Subtotal</span><strong>{brl(coupon.subtotalCents)}</strong></div>
          <div className="checkout-price-row checkout-price-discount"><span>Desconto ({coupon.code})</span><strong>-{brl(coupon.discountCents)}</strong></div>
        </>}
        <div className="checkout-price-row"><span>Total</span><strong className="checkout-price">{brl(totalCents)}</strong></div>
        <div className="checkout-seller">
          <p><strong>{companyInfo.legalName}</strong><br/>CNPJ {companyInfo.cnpj}</p>
          {providerName && <p className="checkout-secure"><ShieldCheck size={15}/> Pagamento processado pelo {providerName}</p>}
          <p className="checkout-seller-links"><Link href="/termos-de-uso" target="_blank">Termos de Uso</Link><Link href="/politica-de-privacidade" target="_blank">Privacidade</Link><Link href="/politica-de-reembolso" target="_blank">Reembolso</Link></p>
        </div>
      </aside>

      <section className="checkout-card">
        <h2 className="checkout-card-title">Seus dados</h2>
        {loggedIn ? <p>Comprando como <strong>{email || 'cliente cadastrado'}</strong>.</p>
          : <p>Você não precisa de cadastro: criamos sua conta depois do pagamento. <button type="button" className="checkout-login-link" onClick={() => setLoginOpen(true)}>Já tenho conta</button></p>}

        <form onSubmit={submit}>
          <div className="checkout-section">
            <h3><User size={16}/> Comprador</h3>
            <div className="checkout-grid">
              {!loggedIn && <>
                <label>Nome completo<input required minLength={3} maxLength={100} autoComplete="name" value={name} onChange={e => setName(e.target.value)} placeholder="Seu nome"/></label>
                <label>E-mail<input required type="email" maxLength={160} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@email.com"/><small className="checkout-hint">Avisamos aqui quando o relatório ficar pronto.</small></label>
              </>}
              <label>CPF ou CNPJ<input required inputMode="numeric" value={cpf} onChange={e => setCpf(e.target.value)} placeholder="000.000.000-00"/><small className="checkout-hint">Exigido para emitir a cobrança.</small></label>
              <label>WhatsApp{!isMercadoPago && ' (opcional)'}<input required={isMercadoPago} type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(00) 00000-0000"/></label>
              {product.requiresChassi && <label>Chassi<input required value={chassi} onChange={e => setChassi(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17))} placeholder="17 caracteres" minLength={7} maxLength={17}/><small className="checkout-hint">O Gravame exige o chassi do veículo.</small></label>}
            </div>
          </div>

          {isMercadoPago && <div className="checkout-section">
            <h3><MapPin size={16}/> Endereço</h3>
            <div className="checkout-grid">
              <label>CEP<input required value={address.postalCode} onChange={e => setAddress({ ...address, postalCode: e.target.value })} placeholder="00000-000" onBlur={lookupCep}/>{cepLoading && <small className="checkout-hint">Buscando…</small>}</label>
              <label>Rua<input required value={address.street} onChange={e => setAddress({ ...address, street: e.target.value })} placeholder="Nome da rua"/></label>
              <label>Número<input required value={address.number} onChange={e => setAddress({ ...address, number: e.target.value })} placeholder="123"/></label>
              <label>Complemento<input value={address.complement} onChange={e => setAddress({ ...address, complement: e.target.value })} placeholder="Apto, bloco (opcional)"/></label>
              <label>Bairro<input required value={address.neighborhood} onChange={e => setAddress({ ...address, neighborhood: e.target.value })} placeholder="Bairro"/></label>
              <label>Cidade<input required value={address.city} onChange={e => setAddress({ ...address, city: e.target.value })} placeholder="Cidade"/></label>
              <label>UF<input required value={address.state} onChange={e => setAddress({ ...address, state: e.target.value.toUpperCase() })} placeholder="UF" maxLength={2}/></label>
            </div>
          </div>}

          <div className="checkout-section">
            <h3><Tag size={16}/> Cupom de desconto <small className="checkout-hint">(opcional)</small></h3>
            {coupon ? <div className="checkout-coupon-applied">
              <div><strong>{coupon.code}</strong><small>Desconto de {brl(coupon.discountCents)} aplicado</small></div>
              <button type="button" className="checkout-edit-btn" onClick={() => { setCoupon(null); setCouponCode(''); setCouponError(''); }}>Remover</button>
            </div> : <div className="checkout-coupon-form">
              <input value={couponCode} onChange={e => setCouponCode(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void applyCoupon(); } }} placeholder="Código do cupom" aria-label="Código do cupom" maxLength={32}/>
              <button type="button" className="button secondary" onClick={applyCoupon} disabled={couponLoading}>{couponLoading && <LoaderCircle className="spin" size={15}/>} {couponLoading ? 'Validando…' : 'Aplicar'}</button>
            </div>}
            {couponError && <p className="form-error">{couponError}</p>}
          </div>

          {!isFree && <div className="checkout-section">
            <h3><CreditCard size={16}/> Forma de pagamento</h3>
            {configError ? <p className="form-error" role="alert">{configError} <button type="button" className="checkout-login-link" onClick={() => { void loadConfig(); }}>Tentar novamente</button></p>
              : !config ? <p className="checkout-hint"><LoaderCircle className="spin" size={14}/> Carregando…</p>
              : !available.length ? <p className="form-error" role="alert">O pagamento está indisponível no momento. Tente novamente mais tarde.</p>
              : <div className="checkout-pay-options" role="radiogroup" aria-label="Forma de pagamento">
                {available.map(item => <label key={item.id} className={`checkout-pay-option${method === item.id ? ' is-selected' : ''}`}>
                  <input type="radio" name="payment-method" value={item.id} checked={method === item.id} onChange={() => setMethod(item.id)}/>
                  {item.icon}<span><strong>{item.label}</strong><small>{item.hint}</small></span>
                </label>)}
              </div>}
          </div>}

          <section className="checkout-legal-consent" aria-labelledby="checkout-legal-consent-title">
            <h3 id="checkout-legal-consent-title"><Scale size={17}/> Finalizar contratação</h3>
            <label>
              <input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)}/>
              <span>Li e concordo com os <a href="/termos-de-uso" target="_blank" rel="noopener noreferrer">Termos de Uso</a> e a <a href="/politica-de-reembolso" target="_blank" rel="noopener noreferrer">Política de Reembolso</a> e declaro estar ciente da <a href="/politica-de-privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a> da Consulta Gleego.</span>
            </label>
            <p>Seu aceite será registrado com a data, o pedido e os dados necessários para comprovação.</p>
          </section>

          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button checkout-submit" disabled={loading || (!isFree && !available.length)}>
            {loading ? <LoaderCircle className="spin" size={17}/> : config?.provider === 'asaas' && !isFree ? <ExternalLink size={17}/> : <LockKeyhole size={17}/>}
            {loading ? ' Aguarde…' : isFree ? ' Confirmar pedido' : config?.provider === 'asaas' ? ` Pagar ${brl(totalCents)} no Asaas` : ` Continuar para pagamento`}
          </button>
          {config?.provider === 'asaas' && !isFree && <p className="checkout-redirect-note">Você será levado à página de pagamento do Asaas (asaas.com) e voltará para cá depois de pagar. Se não voltar sozinho, use o botão voltar do navegador. Não pedimos nem guardamos dados de cartão neste site.</p>}
        </form>
      </section>
    </div>
  </section>;
}
