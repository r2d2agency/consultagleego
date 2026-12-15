'use client';

import type { PaymentSeal } from '@/lib/payment-seal';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Bell, CarFront, Check, ChevronRight, CircleHelp, Clock3, CreditCard, FileText, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { CatalogProduct } from '@/lib/catalog';
import { readJson } from '@/lib/client-response';
import AccountOverview from './account-overview';
import ConsultationSelectModal from '@/components/consultation-select-modal';
import FloatingWhatsApp from '@/components/floating-whatsapp';
import PaymentsTab from './payments-tab';
import VehiclesTab from './vehicles-tab';
import QueriesTab from './queries-tab';

type Tab = 'inicio' | 'veiculos' | 'consultas' | 'pagamentos' | 'perfil';
type Profile = { name: string; email: string; phone: string; cpf: string; postalCode: string; street: string; number: string; complement: string; neighborhood: string; city: string; state: string };
const emptyProfile: Profile = { name: '', email: '', phone: '', cpf: '', postalCode: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' };
export type AccountQuery = { id: string; plate: string; status: string; createdAt: string; totalCents: number | null; product: { name: string; slug: string }; payments?: { provider: string; status: string; checkoutUrl: string | null; method?: string | null }[]; ticketUrl?: string | null; query: { normalizedPlate: string; report: Record<string, any> | null; companyStatus: string | null; providerMessage: string | null; providerStatusText: string | null; codigoConsulta: string | null; hashPesquisa: string | null; requestSentAt: string | null; responseReceivedAt: string | null; reportPdfGeneratedAt: string | null; attempts: number } | null };

export default function CustomerPortal({ name, email, products, initialPlate, source, initialCheckoutProduct, paymentSeal }: { paymentSeal: PaymentSeal | null; name: string; email: string; products: CatalogProduct[]; initialPlate: string; source: string; initialCheckoutProduct: string }) {
  const [tab, setTab] = useState<Tab>('inicio'); const [queries, setQueries] = useState<AccountQuery[]>([]); const [queriesLoading, setQueriesLoading] = useState(true); const [profile, setProfile] = useState<Profile>(emptyProfile); const [profileMessage, setProfileMessage] = useState(''); const [profileError, setProfileError] = useState(''); const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' }); const [passwordMessage, setPasswordMessage] = useState(''); const [passwordError, setPasswordError] = useState('');
  const [paymentConfirmationNotice, setPaymentConfirmationNotice] = useState(false);
  const [plate, setPlate] = useState(initialPlate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7));
  const [plateError, setPlateError] = useState('');
  const [plateSearchComplete, setPlateSearchComplete] = useState(false);
  const [aggregate, setAggregate] = useState<Record<string, unknown> | null>(null); const [aggregateLoading, setAggregateLoading] = useState(Boolean(initialPlate)); const [aggregateError, setAggregateError] = useState('');
  const [consultationModalOpen, setConsultationModalOpen] = useState(false);
  const [checkoutProductSlug, setCheckoutProductSlug] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const aggregateRequestId = useRef(0);
  const firstName = name.trim().split(/\s+/)[0] || 'Cliente';
  function updatePlateDraft(value: string) {
    aggregateRequestId.current += 1;
    setPlate(value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7));
    setPlateError('');
    setPlateSearchComplete(false);
    setAggregate(null);
    setAggregateError('');
    setAggregateLoading(false);
  }
  useEffect(() => { fetch('/api/account/profile').then(readJson).then(body => { if (body.data) setProfile(body.data); }).catch(() => undefined); }, [email]);
  async function saveProfile(event: React.FormEvent) { event.preventDefault(); setProfileError(''); setProfileMessage(''); const response = await fetch('/api/account/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profile) }); const body = await readJson(response); if (!response.ok) setProfileError(body.error || 'Não foi possível salvar.'); else { setProfile(body.data); setProfileMessage('Dados atualizados.'); } }
  async function changePassword(event: React.FormEvent) { event.preventDefault(); setPasswordError(''); setPasswordMessage(''); const response = await fetch('/api/account/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(passwords) }); const body = await readJson(response); if (!response.ok) setPasswordError(body.error || 'Não foi possível alterar a senha.'); else { setPasswordMessage(body.data.message); setPasswords({ currentPassword: '', newPassword: '' }); } }
  async function logout() { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }
  const reloadQueries = useCallback(async () => { setQueriesLoading(true); try { const response = await fetch('/api/account/queries'); const body = await readJson(response); setQueries(body.data || []); } catch { setQueries([]); } finally { setQueriesLoading(false); } }, []);
  function showPaymentConfirmation() {
    setConsultationModalOpen(false);
    setCheckoutProductSlug('');
    setTab('consultas');
    setPaymentConfirmationNotice(true);
    void reloadQueries();
  }
  const closeConsultationModal = useCallback(() => {
    setConsultationModalOpen(false);
    setCheckoutProductSlug('');
    void reloadQueries();
  }, [reloadQueries]);
  // Volta do checkout com pedido confirmado: recarrega e abre "Minhas consultas" para o cliente ver o status.
  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('pedido') === 'confirmado') {
      setTab('consultas');
      setPaymentConfirmationNotice(true);
      void reloadQueries();
      window.history.replaceState(null, '', '/minha-conta');
    }
  }, [reloadQueries]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    const shouldSelect = url.searchParams.get('selecionar') === '1';
    const shouldCheckout = Boolean(initialCheckoutProduct);
    if (!shouldSelect && !shouldCheckout) return;
    if (shouldSelect && initialPlate) setPlateSearchComplete(true);
    if (shouldCheckout) {
      setCheckoutProductSlug(initialCheckoutProduct);
      setTab('inicio');
    }
    setConsultationModalOpen(true);
    url.searchParams.delete('selecionar');
    url.searchParams.delete('checkout');
    url.searchParams.delete('produto');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [initialPlate, initialCheckoutProduct]);
  useEffect(() => { void reloadQueries(); }, [email, reloadQueries]);
  const vehicleCount = new Set(queries.map((query) => query.plate)).size;
  async function loadAggregates(normalized: string) {
    const requestId = ++aggregateRequestId.current;
    setAggregate(null);
    setAggregateError('');
    setAggregateLoading(true);
    try {
      const response = await fetch('/api/account/aggregates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate: normalized }),
      });
      const body = await readJson(response);
      if (requestId !== aggregateRequestId.current) return false;
      if (!response.ok) throw new Error(body.error || 'Não foi possível consultar o veículo.');
      if (body.data.status === 'AUTH_ERROR' || body.data.status === 'INVALID_INPUT' || body.data.status === 'FAILED') {
        throw new Error(body.data.request?.mensagem || 'A Company não conseguiu concluir a consulta.');
      }
      if (body.data.status === 'PROCESSING') {
        setAggregateError('A Company recebeu a consulta e está processando os dados.');
      } else {
        setAggregate(body.data.aggregates || null);
      }
      return true;
    } catch (error) {
      if (requestId !== aggregateRequestId.current) return false;
      setAggregateError(error instanceof Error ? error.message : 'Não foi possível consultar o veículo.');
      return false;
    } finally {
      if (requestId === aggregateRequestId.current) setAggregateLoading(false);
    }
  }
  useEffect(() => {
    if (!initialPlate) return;
    void loadAggregates(initialPlate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()).then((loaded) => {
      if (loaded) setPlateSearchComplete(true);
    });
  }, [initialPlate]);

  function startNewQuery() {
    aggregateRequestId.current += 1;
    setPlate('');
    setPlateError('');
    setPlateSearchComplete(false);
    setAggregate(null);
    setAggregateError('');
    setAggregateLoading(false);
    window.history.replaceState(null, '', '/minha-conta');
  }

  async function submitPlate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (normalized.length !== 7) { setPlateError('Informe uma placa com 7 caracteres.'); return; }
    setPlateError('');
    window.history.replaceState(null, '', `/minha-conta?placa=${normalized}${source ? `&origem=${encodeURIComponent(source)}` : ''}`);
    if (await loadAggregates(normalized)) setPlateSearchComplete(true);
  }

  return <main className="customer-portal">
    <div className="customer-layout">
      <aside className="customer-sidebar">
        <Link href="/" className="customer-brand"><img src="/logo-consulta-gleego.png" alt="Consulta Gleego" style={{height:64,width:"auto",objectFit:"contain"}}/></Link>
        <button type="button" className="customer-mobile-menu-button" aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}
        </button>
        <div className="customer-profile"><span className="customer-avatar">{firstName.slice(0, 1).toUpperCase()}</span><div><strong>{firstName}</strong><small>Área do cliente</small></div></div>
        <nav aria-label="Menu da área do cliente" className={`customer-nav${mobileMenuOpen ? ' is-open' : ''}`}>
          <button className={tab === 'inicio' ? 'active' : ''} onClick={() => { setTab('inicio'); setMobileMenuOpen(false); }}><Sparkles size={17}/> Visão geral</button>
          <button className={tab === 'veiculos' ? 'active' : ''} onClick={() => { setTab('veiculos'); setMobileMenuOpen(false); }}><CarFront size={17}/> Meus veículos</button>
          <button className={tab === 'consultas' ? 'active' : ''} onClick={() => { setTab('consultas'); setMobileMenuOpen(false); }}><FileText size={17}/> Minhas consultas</button><button className={tab === 'pagamentos' ? 'active' : ''} onClick={() => { setTab('pagamentos'); setMobileMenuOpen(false); }}><CreditCard size={17}/> Pagamentos</button><button className={tab === 'perfil' ? 'active' : ''} onClick={() => { setTab('perfil'); setMobileMenuOpen(false); }}><ShieldCheck size={17}/> Meu cadastro</button>
        </nav>
        <div className="customer-sidebar-bottom"><button className="customer-logout-button" onClick={logout}>Sair da conta</button><div className="customer-help"><CircleHelp size={18}/><strong>Precisa de ajuda?</strong><p>Estamos aqui para ajudar você.</p><Link href="/contato">Fale com a gente <ArrowRight size={14}/></Link></div><Link href="/" className="customer-back">Voltar ao site <ChevronRight size={15}/></Link></div>
      </aside>

      <section className="customer-main">
        <header className="customer-topbar"><div className="customer-breadcrumb">Minha conta <ChevronRight size={14}/> <span>{tab === 'inicio' ? 'Visão geral' : tab === 'veiculos' ? 'Meus veículos' : tab === 'pagamentos' ? 'Pagamentos' : 'Minhas consultas'}</span></div><div className="customer-top-actions"><span className="customer-protected"><ShieldCheck size={15}/> Área segura</span><button aria-label="Notificações" className="customer-icon-button" title="Notificações"><Bell size={18}/></button></div></header>

        {tab === 'inicio' && <>
          <section className="customer-welcome"><div><span className="customer-eyebrow">SEU ESPAÇO, SUAS DECISÕES</span><h1>Olá, {firstName}<span>.</span></h1><p>Escolha uma placa e a consulta certa para decidir com mais segurança.</p></div><div className="customer-welcome-art"><div className="customer-orbit orbit-one"/><div className="customer-orbit orbit-two"/><CarFront size={48}/><span>OD</span></div></section>
          <div className="customer-status-strip"><div className="customer-status-icon"><Clock3 size={19}/></div><div><strong>{queries.length ? `${queries.length} consulta(s) no seu histórico` : 'Seu histórico começa aqui'}</strong><p>{queries.length ? `${vehicleCount} veículo(s) acompanhado(s) na sua conta.` : 'Assim que você fizer uma consulta, o andamento e o relatório aparecerão nesta área.'}</p></div><span className="customer-status-pill">Tudo em dia</span></div>
          <section className="customer-step-card customer-start-card step-current"><div className="customer-step-badge">1</div><div className="customer-step-heading"><span className="customer-eyebrow">ETAPA 1 · VEÍCULO</span><h2>Qual carro você está avaliando?</h2><p>Informe a placa para carregar os dados básicos do veículo.</p></div>{plate && (aggregateLoading || aggregateError || aggregate || plateSearchComplete) && <div className="customer-aggregate-banner">{aggregateLoading ? <><Clock3 size={18}/> Buscando os dados básicos da placa {plate}…</> : aggregateError ? <><CircleHelp size={18}/> {aggregateError}</> : aggregate ? <><CarFront size={18}/><div><strong>Veículo encontrado</strong><strong>{String(aggregate.marca || 'Marca não informada')} {String(aggregate.modelo || '')}</strong><div className="customer-aggregate-details">{[['Placa', 'placa'], ['Ano modelo', 'anoModelo'], ['Ano fabricação', 'anoFabricacao'], ['Cor', 'cor'], ['Combustível', 'combustivel'], ['Situação', 'situacao'], ['UF', 'Uf'], ['Município', 'municipio'], ['Chassi', 'chassi']].map(([label, key]) => <span key={key}><small>{label}</small><b>{String(aggregate[key] || 'Não informado')}</b></span>)}</div></div><Check size={18}/></> : <><Clock3 size={18}/> Não encontramos dados agregados para esta placa.</>}</div>}
            <form className="customer-plate-form" onSubmit={submitPlate}><label htmlFor="customer-plate">Placa do veículo</label><div className="customer-plate-row"><div className="customer-plate-input"><span>BR</span><input id="customer-plate" value={plate} onChange={(event) => updatePlateDraft(event.target.value)} placeholder="ABC1D23" maxLength={7} autoComplete="off" disabled={plateSearchComplete || aggregateLoading} aria-invalid={Boolean(plateError)} aria-describedby={plateError ? 'customer-plate-error' : undefined}/></div>{plateSearchComplete ? <><button className="customer-primary-button" type="button" onClick={() => setConsultationModalOpen(true)}>Selecionar tipo de consulta <ArrowRight size={17}/></button><button className="customer-secondary-button customer-new-query-button" type="button" onClick={startNewQuery}>Nova consulta</button></> : <button className="customer-primary-button" type="submit" disabled={aggregateLoading}>Consultar <ArrowRight size={17}/></button>}</div>{plateError && <p id="customer-plate-error" className="customer-inline-error" role="alert">{plateError}</p>}</form>
          </section>
        </>}

        {tab === 'veiculos' && <VehiclesTab queries={queries} onNewQuery={() => setTab('inicio')} />}

        {tab === 'perfil' && <section className="customer-tab-content"><span className="customer-eyebrow">MINHA CONTA</span><h1>Meu cadastro</h1><p>Atualize seus dados para agilizar suas próximas compras.</p><div className="customer-account-grid"><form className="customer-account-card" onSubmit={saveProfile}><h2>Dados pessoais</h2><label>Nome<input required value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })}/></label><label>E-mail<input value={profile.email} disabled/></label><label>WhatsApp<input required value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })}/></label><label>CPF<input value={profile.cpf} disabled/></label><h2>Endereço</h2><div className="customer-account-fields">{[['postalCode','CEP'],['street','Rua'],['number','Número'],['complement','Complemento'],['neighborhood','Bairro'],['city','Cidade'],['state','UF']].map(([key,label]) => <label key={key}>{label}<input value={profile[key as keyof Profile]} onChange={e => setProfile({ ...profile, [key]: e.target.value })}/></label>)}</div>{profileError && <p className="customer-inline-error">{profileError}</p>}{profileMessage && <p className="customer-success-message">{profileMessage}</p>}<button className="customer-primary-button">Salvar dados</button></form><div className="customer-account-card"><form onSubmit={changePassword}><h2>Segurança</h2><label>Senha atual<input required type="password" value={passwords.currentPassword} onChange={e => setPasswords({ ...passwords, currentPassword: e.target.value })}/></label><label>Nova senha<input required minLength={8} type="password" value={passwords.newPassword} onChange={e => setPasswords({ ...passwords, newPassword: e.target.value })}/></label>{passwordError && <p className="customer-inline-error">{passwordError}</p>}{passwordMessage && <p className="customer-success-message">{passwordMessage}</p>}<button className="customer-primary-button">Alterar senha</button></form></div></div></section>}{tab === 'consultas' && <>{paymentConfirmationNotice && <div className="customer-payment-confirmation"><Check size={18}/><div><strong>Pagamento confirmado. Sua consulta está sendo preparada.</strong><p>Não é necessário aguardar nesta tela. Avisaremos você por e-mail quando o relatório estiver disponível.</p></div><button type="button" aria-label="Fechar aviso" onClick={() => setPaymentConfirmationNotice(false)}>×</button></div>}<QueriesTab queries={queries} loading={queriesLoading} onReload={reloadQueries} onNewQuery={() => setTab('inicio')} /></>}{tab === 'pagamentos' && <PaymentsTab />}
      </section>
    </div>
    <footer className="customer-footer"><div><img src="/logo-consulta-gleego.png" alt="Consulta Gleego"/><span>Informação para você decidir melhor antes de comprar um veículo.</span></div>{paymentSeal && <div><img src={paymentSeal.src} alt={paymentSeal.alt}/></div>}<small>R2D2 Agency Ltda · CNPJ 54.609.030/0001-29</small></footer>
    <FloatingWhatsApp />
    <ConsultationSelectModal
      open={consultationModalOpen}
      plate={plate}
      products={products}
      aggregate={aggregate}
      initialProductSlug={checkoutProductSlug}
      onClose={closeConsultationModal}
      onComplete={showPaymentConfirmation}
    />
  </main>;
}
