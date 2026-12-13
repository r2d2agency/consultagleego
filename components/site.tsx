'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown, Home, Menu, Minus, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { useId, useEffect, useRef, useState } from 'react';
import { CatalogProduct } from '@/lib/catalog';
import { captureAttribution, trackEvent } from '@/lib/tracking';
import { readJson } from '@/lib/client-response';
import AuthModal from '@/components/auth-modal';

export function Header() {
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  async function goAccount() {
    try {
      const r = await fetch('/api/auth/session', { cache: 'no-store' });
      const data = await readJson(r);
      if (data.authenticated) { window.location.href = '/minha-conta'; return; }
      setAuthOpen(true);
    } catch { setAuthOpen(true); }
  }
  return <header className="site-header"><div className="header-inner">
    <Link href="/" className="brand" aria-label="Consulta Gleego"><Image src="/logo-consulta-gleego.png" alt="Consulta Gleego — Sua tranquilidade é nosso foco" width={1304} height={872} priority/></Link>
    <nav className="desktop-nav"><Link href="/" className="nav-home"><Home size={14}/> Início</Link><details className="nav-dropdown"><summary>Consultas <ChevronDown size={14}/></summary><div className="nav-dropdown-menu">{['consulta-premium','consulta-essencial','roubo-furto','dados-veiculo','financiamento'].map((slug) => <Link key={slug} href={`/consultas/${slug}`}>{slug === 'roubo-furto' ? 'Roubo e furto' : slug === 'dados-veiculo' ? 'Dados do veículo' : slug === 'consulta-premium' ? 'Consulta Premium' : slug === 'consulta-essencial' ? 'Consulta Essencial' : 'Financiamento'}</Link>)}<Link href="/consultas">Ver todas as consultas <ArrowRight size={14}/></Link></div></details><Link href="/como-funciona">Como funciona</Link><Link href="/exemplo-relatorio">Relatório</Link><Link href="/precos">Preços</Link><Link href="/sobre">Sobre</Link><Link href="/blog">Conteúdos</Link></nav>
    <div className="header-actions"><button className="login-link" type="button" onClick={() => void goAccount()}>Minha conta</button><Link className="button button-small" href="/consultas">Consultar placa <ArrowRight size={15}/></Link><button className="menu-button" aria-label="Abrir menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button></div>
  </div>{open && <nav className="mobile-nav"><Link href="/"><Home size={15}/> Início</Link><Link href="/consultas">Consultas</Link><Link href="/como-funciona">Como funciona</Link><Link href="/exemplo-relatorio">Exemplo de relatório</Link><Link href="/precos">Preços</Link><Link href="/sobre">Sobre</Link><Link href="/blog">Conteúdos</Link><button type="button" onClick={() => void goAccount()}>Minha conta</button></nav>}<AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onSuccess={() => { window.location.href = '/minha-conta'; }} /></header>;
}

export function Footer() { return <footer className="footer"><div className="footer-top"><div><Link href="/" className="brand brand-light"><img src="/logo-consulta-gleego.png" alt="Consulta Gleego" style={{height:34,width:"auto"}}/></Link><p>Informação para você decidir melhor<br/>antes de comprar um veículo.</p></div><div className="footer-links"><div><strong>Consultas</strong><Link href="/consultas/consulta-premium">Consulta Premium</Link><Link href="/consultas/consulta-essencial">Consulta Essencial</Link><Link href="/comparar-consultas">Comparar consultas</Link></div><div><strong>Institucional</strong><Link href="/como-funciona">Como funciona</Link><Link href="/sobre">Sobre</Link><Link href="/faq">FAQ</Link><Link href="/contato">Contato</Link></div><div><strong>Conteúdos</strong><Link href="/blog">Blog</Link><Link href="/exemplo-relatorio">Exemplo de relatório</Link><Link href="/termos-de-uso">Termos de uso</Link><Link href="/politica-de-privacidade">Privacidade</Link></div></div></div><div className="footer-bottom"><span>© 2026 Consulta Gleego · R2D2 Agency Ltda · CNPJ 54.609.030/0001-29</span><span>Consulte antes de comprar.</span></div></footer>; }

export function PlateInput({ dark = false }: { dark?: boolean }) {
  const [plate, setPlate] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [recaptchaSiteKey, setRecaptchaSiteKey] = useState('');
  const [aggregate, setAggregate] = useState<Record<string, unknown> | null>(null);
  const [aggregateError, setAggregateError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const normalized = plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

  useEffect(() => {
    fetch('/api/public/turnstile').then((r) => r.json()).then((b) => setTurnstileSiteKey(b.siteKey || '')).catch(() => {});
    fetch('/api/public/recaptcha').then((r) => r.json()).then((b) => setRecaptchaSiteKey(b.siteKey || '')).catch(() => {});
  }, []);

  useEffect(() => {
    if (!turnstileSiteKey) return;
    const render = () => {
      if (turnstileRef.current && (window as any).turnstile) {
        (window as any).turnstile.render(turnstileRef.current, { sitekey: turnstileSiteKey, callback: (t: string) => setTurnstileToken(t) });
      }
    };
    if ((window as any).turnstile) render();
    else {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      s.async = true; s.defer = true; s.onload = render;
      document.head.appendChild(s);
    }
  }, [turnstileSiteKey]);

  function loadRecaptcha(): Promise<any> {
    return new Promise((resolve) => {
      if ((window as any).grecaptcha?.execute) return resolve((window as any).grecaptcha);
      const existing = document.querySelector('script[data-recaptcha]') as HTMLScriptElement | null;
      const done = () => {
        const g = (window as any).grecaptcha;
        if (g?.ready) g.ready(() => resolve(g));
        else if (g?.execute) resolve(g);
        else setTimeout(() => resolve(g || null), 1500);
      };
      if (existing) { existing.addEventListener('load', done, { once: true }); setTimeout(done, 3000); return; }
      const s = document.createElement('script');
      s.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(recaptchaSiteKey);
      s.async = true; s.defer = true; s.dataset.recaptcha = '1';
      s.onload = done; s.onerror = () => resolve(null);
      document.head.appendChild(s);
      setTimeout(done, 6000);
    });
  }

  async function getRecaptchaToken(): Promise<string> {
    if (!recaptchaSiteKey) return '';
    const g = await loadRecaptcha();
    if (!g?.execute) return '';
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const token = await g.execute(recaptchaSiteKey, { action: 'plate_search' });
        if (token) return token;
      } catch { /* tenta novamente */ }
      await new Promise((r) => setTimeout(r, 250));
    }
    return '';
  }

  function accountUrl() {
    return `/minha-conta?placa=${encodeURIComponent(normalized)}&selecionar=1`;
  }

  async function openConsultationFlow() {
    try {
      const r = await fetch('/api/auth/session', { cache: 'no-store' });
      const data = await readJson(r);
      if (data.authenticated) { window.location.href = accountUrl(); return; }
    } catch { /* cai para auth modal */ }
    setAuthModalOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (normalized.length !== 7) { setError('Digite uma placa com 7 caracteres.'); return; }
    setError('');
    setAggregate(null);
    setAggregateError('');
    setHasSearched(false);
    captureAttribution();
    trackEvent('plate_submitted', { plate: normalized });
    try { localStorage.setItem('consultagleego_plate', normalized); } catch {}
    setLoading(true);
    try {
      const recaptchaToken = await getRecaptchaToken();
      const response = await fetch('/api/vehicle/aggregates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate: normalized, turnstileToken, recaptchaToken }),
      });
      const result = await readJson(response);
      if (!response.ok) { setError(result.error || 'Não foi possível consultar.'); return; }
      const nextAggregate: Record<string, unknown> | null = result.data?.aggregates ?? null;
      setAggregate(nextAggregate);
      if (!nextAggregate) {
        setAggregateError(result.data?.request?.mensagem || 'Não encontramos dados agregados para esta placa. Você ainda pode continuar com a consulta.');
      }
      setHasSearched(true);
    } catch {
      setError('Falha de rede ao consultar.');
      return;
    } finally {
      setLoading(false);
    }
  }

  return <>
    <form className={`plate-form ${dark ? 'plate-form-dark' : ''}`} onSubmit={submit}>
      <label htmlFor={id}>Digite a placa</label>
      <div className="plate-row">
        <div className="plate-input">
          <span>BR</span>
          <input
            id={id}
            value={plate}
            onChange={(event) => { setError(''); setPlate(event.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 7).toUpperCase()); }}
            placeholder="ABC1D23"
            maxLength={7}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
          />
        </div>
        {turnstileSiteKey && <div ref={turnstileRef} style={{ marginTop: 8 }}></div>}
        <button type="submit" className="button" disabled={loading}>{loading ? 'Consultando…' : 'Consultar veículo'} <ArrowRight size={17} /></button>
      </div>
      {error
        ? <div className="plate-error" id={`${id}-error`} role="alert">{error}</div>
        : <div className="plate-note"><ShieldCheck size={14} /> Dados básicos do veículo antes de escolher uma consulta</div>}
    </form>
    {hasSearched && <div className="plate-journey">
      <section className="plate-journey-card">
        <strong>Placa {normalized}</strong>
        <h3>{aggregate ? 'Veículo encontrado' : 'Não encontramos os dados do veículo'}</h3>
        {aggregate ? <>
          <div className="journey-aggregate-grid">
            {[['Marca', 'marca'], ['Modelo', 'modelo'], ['Ano modelo', 'anoModelo'], ['Ano fabricação', 'anoFabricacao'], ['Cor', 'cor'], ['Combustível', 'combustivel'], ['Situação', 'situacao'], ['UF', 'Uf'], ['Município', 'municipio']].map(([label, key]) => {
              const value = aggregate[key];
              return value ? <div key={key}><small>{label}</small><b>{String(value)}</b></div> : null;
            })}
          </div>
          {aggregateError && <p>{aggregateError}</p>}
        </> : <p>{aggregateError}</p>}
        <p>Para realizar a consulta completa, entre na sua conta ou crie seu cadastro.</p>
        <div className="journey-actions">
          <button className="button" type="button" onClick={() => { void openConsultationFlow(); }}>
            Realizar consulta <ArrowRight size={15} />
          </button>
        </div>
      </section>
    </div>}
    <AuthModal
      open={authModalOpen}
      onClose={() => setAuthModalOpen(false)}
      onSuccess={() => { window.location.href = accountUrl(); }}
      plate={normalized}
    />
  </>;

}

export function ProductCard({ product, featured = false }: { product: CatalogProduct; featured?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const features = product.features || [];
  return <article className={`product-card ${featured ? 'featured' : ''}`}>
    {featured && <div className="featured-label">Mais completa</div>}
    <div className="product-card-top"><span className="eyebrow"><ShieldCheck size={14}/> CONSULTA GLEEGO</span></div>
    <h3>{product.shortName || product.name}</h3>
    <p>{product.description}</p>
    <Link className="product-card-request" href={`/consultas/${product.slug}`}>CONSULTAR AGORA</Link>
    <button type="button" className="product-card-expand" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? <Minus size={15}/> : <Plus size={15}/>} {expanded ? 'Menos detalhes' : 'Ver informações contempladas'}</button>
    {expanded && <div className="product-card-details"><div className="product-card-details-head"><strong>O que está contemplado</strong></div><ul className="product-card-features expanded">{features.map((feature, i) => <li key={`${feature}-${i}`}><Check size={14}/>{feature}</li>)}</ul></div>}
    <div className="product-card-price"><small>A partir de</small><strong>{product.price}</strong></div>
  </article>;
}

export function FAQ({ items }: { items: { q: string; a: string }[] }) {
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }).replace(/</g, '\\u003c');
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }}/>
    <div className="faq-list">{items.map((item) => <details className="faq-item" key={item.q}><summary><span>{item.q}</span><ChevronDown size={18}/></summary><p>{item.a}</p></details>)}</div>
  </>;
}

export function ReportPreview() { return <div className="report-shell"><div className="report-top"><span className="report-brand">consulta<span>gleego</span></span><span className="report-status"><span/> Consulta encontrada</span></div><div className="report-vehicle"><div><span className="eyebrow">Veículo consultado</span><h3>ABC1D23</h3><p>SUV demonstrativo · 2021/2022</p></div><span className="report-chip">DADOS DEMONSTRATIVOS</span></div><div className="report-grid">{[['Dados cadastrais','OK','ok'],['Roubo e furto','OK','ok'],['Leilão','Nenhum apontamento','ok'],['Restrições','Atenção','warn'],['Financiamento','Ver detalhes','neutral'],['Sinistro','Não informado','neutral']].map(([name, status, tone]) => <div className="report-row" key={name}><span>{name}</span><strong className={tone}>{status}</strong></div>)}</div></div>; }

export function SearchBar() { return <div className="search-bar"><Search size={18}/><input placeholder="Busque uma dúvida ou assunto"/><span>⌘ K</span></div>; }