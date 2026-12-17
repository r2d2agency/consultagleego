import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CarFront, ChartNoAxesCombined, Check, FileText, Gavel, LockKeyhole, ShieldAlert, ShieldCheck, Siren, Wrench } from 'lucide-react';
import { FAQ, PlateInput, ProductCard, ReportPreview } from '@/components/site';
import HomeAccountButton from '@/components/home-account-button';
import HomeMobileNav from '@/components/home-mobile-nav';
import TestimonialsSection from '@/components/testimonials-section';
import SiteFooter from '@/components/site-footer';
import { getCatalogProducts } from '@/lib/catalog';
import { getPublishedFaqs } from '@/lib/faq';
import { getPaymentSeal } from '@/lib/payment-seal';
import { getPublicFooterConfig } from '@/lib/site-footer-config';
import './home.css';

type Check = { name: string; detail?: string };

const checkGroups: { icon: typeof CarFront; title: string; items: Check[] }[] = [
  { icon: CarFront, title: 'Identificação do veículo', items: [
    { name: 'Dados cadastrais atuais', detail: 'identificação e situação cadastral do veículo.' },
    { name: 'Dados de fábrica', detail: 'origem e informações de fabricação.' },
    { name: 'Ficha técnica', detail: 'características e especificações do modelo.' },
  ] },
  { icon: ShieldAlert, title: 'Roubo e furto', items: [
    { name: 'Alerta ativo de roubo ou furto' },
    { name: 'Histórico de ocorrências e recuperação' },
  ] },
  { icon: LockKeyhole, title: 'Restrições', items: [
    { name: 'Administrativas' },
    { name: 'Judiciais' },
    { name: 'Financeiras' },
    { name: 'Tributárias' },
    { name: 'Bloqueios registrados' },
    { name: 'Pontos que podem impedir a transferência' },
  ] },
  { icon: FileText, title: 'Registros', items: [
    { name: 'Comunicação de venda' },
    { name: 'Financiamento e gravame' },
  ] },
  { icon: Wrench, title: 'Segurança', items: [
    { name: 'Certificado de Segurança Veicular (CSV)' },
    { name: 'Recall e campanhas de segurança' },
  ] },
  { icon: Siren, title: 'Sinistro', items: [
    { name: 'Sinais de sinistro ou avaria' },
    { name: 'Indenização integral (perda total)' },
  ] },
  { icon: Gavel, title: 'Leilão', items: [
    { name: 'Passagem por leilão' },
    { name: 'Origem e classificação do leilão' },
  ] },
  { icon: ChartNoAxesCombined, title: 'Mercado', items: [
    { name: 'Comercialização por bancos e financeiras' },
    { name: 'Comercialização por seguradoras' },
    { name: 'Aceitação no mercado de seguros' },
    { name: 'Referência de preço' },
    { name: 'Estimativa de desvalorização' },
  ] },
];

/** Necessidade → consulta indicada. Só vira link quando o produto está à venda. */
const needs = [
  { need: 'Vou comprar um usado e quero tudo', query: 'Premium', slug: 'consulta-premium' },
  { need: 'Quero saber de onde o carro veio e o histórico dele', query: 'Essencial', slug: 'consulta-essencial' },
  { need: 'Quero confirmar os dados de fábrica e se há roubo ou furto', query: 'Fabricação + Roubo e Furto', slug: 'roubo-furto' },
  { need: 'Quero saber se algo impede a transferência', query: 'Dados Atuais', slug: 'dados-veiculo' },
  { need: 'Quero saber se o carro está financiado', query: 'Financiamento', slug: 'financiamento' },
  { need: 'Quero conferir os dados do documento', query: 'Documento CLV', slug: 'crlv' },
];

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [products, publishedFaqs, footerConfig, seal] = await Promise.all([
    getCatalogProducts(),
    getPublishedFaqs(),
    getPublicFooterConfig(),
    getPaymentSeal(),
  ]);
  const homeFaqs = publishedFaqs.slice(0, 8);
  const steps = [
    { n: '1', title: 'Informe a placa', text: 'Digite a placa do carro que você está avaliando e veja os dados básicos dele.' },
    { n: '2', title: 'Escolha e pague', text: `Selecione a consulta e pague por Pix ou cartão ${seal?.name === 'Asaas' ? 'na página segura do Asaas' : 'em ambiente seguro'}. O valor aparece antes de você confirmar.` },
    { n: '3', title: 'Leia o resultado', text: 'Em poucos minutos, o relatório aparece na tela e chega ao seu e-mail.' },
  ];
  return (
    <div className="home-shell">
      <div className="topbar">Consulte pela placa <span aria-hidden="true">•</span> Relatório na tela e no seu e-mail</div>
      <header className="home-header">
        <div className="container headrow">
          <Link href="/" aria-label="GleegoCar — página inicial">
            <Image className="logo" src="/logo-consulta-gleego.png" alt="GleegoCar" width={1304} height={872} priority />
          </Link>
          <nav className="menu" aria-label="Navegação principal">
            <a href="#o-que-consultamos">O que consultar</a>
            <a href="#como-funciona">Como funciona</a>
            <a href="#planos">Consultas</a>
            <a href="#duvidas">Dúvidas</a>
          </nav>
          <HomeAccountButton />
          <Link className="button header-cta" href="#consultar">Consultar placa <ArrowRight size={16} /></Link>
          <HomeMobileNav />
        </div>
      </header>

      <main>
        <section className="hero" id="consultar">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">Antes de fechar negócio</span>
              <h1>Saiba o que a placa revela <span>antes de pagar pelo carro.</span></h1>
              <p className="hero-sub">Leilão, sinistro, restrições, roubo e furto: a GleegoCar reúne em um só relatório o que o anúncio não mostra. Você digita a placa e decide com mais segurança.</p>
              <div className="search-card"><PlateInput /></div>
              <div className="hero-trust">
                <span><LockKeyhole size={15} /> {seal ? `Pagamento pelo ${seal.name}` : 'Pagamento seguro'}</span>
                <span><Check size={15} /> Pronto em poucos minutos</span>
                <span><ShieldCheck size={15} /> Seus dados protegidos pela LGPD</span>
              </div>
            </div>
            <div className="visual">
              <img className="car-photo" src="/hero-consulta-gleegocar.webp" width={900} height={1200} alt="Mulher mostra no celular uma consulta demonstrativa com sinistro, leilão, restrições e roubo e furto"/>
            </div>
          </div>
        </section>

        <section className="section steps-section" id="como-funciona">
          <div className="container">
            <div className="section-heading centered">
              <span className="eyebrow">Simples assim</span>
              <h2>Da placa ao relatório em três etapas.</h2>
              <p className="lead">Sem cadastro complicado e sem precisar ir a lugar nenhum.</p>
            </div>
            <div className="steps-grid">
              {steps.map((step) => (
                <article className="step" key={step.n}>
                  <span className="step-number">{step.n}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section products-section" id="planos">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Nossas consultas</span>
                <h2>Escolha o nível de detalhe que você precisa.</h2>
              </div>
              <Link className="text-link" href="/comparar-consultas">Comparar consultas <ArrowRight size={16} /></Link>
            </div>
            <div className="product-grid">
              {products.map((product, index) => (
                <ProductCard key={product.slug} product={product} featured={index === 0} />
              ))}
            </div>
          </div>
        </section>

        <section className="section checks-section" id="o-que-consultamos">
          <div className="container">
            <div className="section-heading">
              <span className="eyebrow">Relatório Premium</span>
              <h2>24 verificações organizadas em 8 categorias.</h2>
              <p className="lead">Os itens retornados dependem da consulta escolhida e do que existe nas bases para aquele veículo.</p>
            </div>
            <div className="check-groups">
              {checkGroups.map(({ icon: Icon, title, items }) => (
                <article className="check-group" key={title}>
                  <h3><Icon size={19} aria-hidden="true" /> {title}</h3>
                  <ul>
                    {items.map((item) => <li key={item.name}><Check size={14} aria-hidden="true" /><span>{item.detail ? <><strong>{item.name}:</strong> {item.detail}</> : item.name}</span></li>)}
                  </ul>
                </article>
              ))}
            </div>
            <div className="check-groups-cta"><Link className="button" href="/consultas/consulta-premium">Ver a Consulta Premium completa <ArrowRight size={16} /></Link></div>
          </div>
        </section>

        <section className="section soft proof">
          <div className="container proof-grid">
            <div className="proof-copy">
              <span className="eyebrow">O anúncio não conta tudo</span>
              <h2>Foto bonita não mostra leilão nem sinistro.</h2>
              <p className="lead">Pintura nova e um bom test-drive não revelam o passado do carro. Com o relatório em mãos, você sabe o que perguntar ao vendedor e negocia com argumentos.</p>
              <ul className="proof-list">
                <li><Check size={17} /> Argumentos para negociar o preço</li>
                <li><Check size={17} /> Mais clareza sobre o estado do carro</li>
                <li><Check size={17} /> Menos risco de surpresa depois da compra</li>
              </ul>
              <Link className="button" href="#consultar">Consultar uma placa <ArrowRight size={16} /></Link>
            </div>
            <div className="proof-photo" role="img" aria-label="Sedã cinza estacionado em frente a uma loja de carros" />
          </div>
        </section>

        <section className="report-section">
          <div className="container report-layout">
            <div className="report-aside">
              <span className="eyebrow">Veja como fica</span>
              <h2>Cada ponto com um status fácil de entender.</h2>
              <p className="lead">O relatório separa o que está em ordem do que merece atenção, para você ir direto ao que importa.</p>
              <Link className="button button-outline" href="/exemplo-relatorio">Ver relatório de exemplo <ArrowRight size={16} /></Link>
            </div>
            <ReportPreview />
          </div>
        </section>

        <section className="section needs-section" id="qual-consulta">
          <div className="container">
            <div className="section-heading centered">
              <span className="eyebrow">Na dúvida?</span>
              <h2>Diga o que você quer saber e indicamos a consulta.</h2>
            </div>
            <div className="need-list">
              {needs.map(({ need, query, slug }) => {
                const content = <><span>{need}</span><strong>{query}</strong></>;
                return products.some((product) => product.slug === slug)
                  ? <Link className="need-item" href={`/consultas/${slug}`} key={slug}>{content}<ArrowRight size={16} aria-hidden="true" /></Link>
                  : <div className="need-item" key={slug}>{content}</div>;
              })}
            </div>
          </div>
        </section>

        <TestimonialsSection />
        <section className="section faq-section" id="duvidas">
          <div className="container">
            <div className="section-heading centered">
              <span className="eyebrow">Dúvidas</span>
              <h2>Respostas rápidas antes de você consultar.</h2>
            </div>
            {homeFaqs.length ? <FAQ items={homeFaqs} /> : <p className="home-faq-empty">As perguntas frequentes serão publicadas em breve.</p>}
            {publishedFaqs.length > homeFaqs.length && <div className="home-faq-more"><Link href="/faq">Ver todas as dúvidas <ArrowRight size={16} /></Link></div>}
          </div>
        </section>

        <section className="final">
          <div className="container">
            <h2>Vai fechar negócio? Consulte a placa primeiro.</h2>
            <p>Alguns minutos de consulta podem evitar um prejuízo de anos. Saiba o histórico antes de pagar o sinal.</p>
            <Link className="button" href="#consultar">Consultar agora <ArrowRight size={16} /></Link>
          </div>
        </section>
      </main>

      <SiteFooter config={footerConfig} />

    </div>
  );
}
