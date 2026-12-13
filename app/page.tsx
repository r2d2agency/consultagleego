import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CarFront, Check, FileSearch, Gavel, LockKeyhole, ShieldCheck, Siren, Wrench } from 'lucide-react';
import { FAQ, PlateInput, ProductCard, ReportPreview } from '@/components/site';
import HomeAccountButton from '@/components/home-account-button';
import HomeMobileNav from '@/components/home-mobile-nav';
import TestimonialsSection from '@/components/testimonials-section';
import SiteFooter from '@/components/site-footer';
import { getCatalogProducts } from '@/lib/catalog';
import { getPublishedFaqs } from '@/lib/faq';
import { getPublicFooterConfig } from '@/lib/site-footer-config';
import './home.css';

const checks = [
  { icon: CarFront, category: 'Dados do veículo', title: 'Dados cadastrais atuais do veículo', text: 'Consulte os principais dados de identificação e a situação cadastral disponível.' },
  { icon: FileSearch, category: 'Dados do veículo', title: 'Dados originais de fabricação', text: 'Confira as informações de origem e fabricação retornadas pelas bases consultadas.' },
  { icon: Wrench, category: 'Dados do veículo', title: 'Características técnicas do veículo', text: 'Veja características e especificações técnicas disponíveis para o veículo.' },
  { icon: ShieldCheck, category: 'Roubo e furto', title: 'Queixa ativa de roubo e furto', text: 'Verifique se há registro ativo de roubo ou furto nas bases consultadas.' },
  { icon: ShieldCheck, category: 'Roubo e furto', title: 'Histórico de roubo, furto e recuperação', text: 'Consulte registros históricos de ocorrência e recuperação, quando disponíveis.' },
  { icon: FileSearch, category: 'Segurança', title: 'Certificado de Segurança Veicular (CSV)', text: 'Confira a existência de registro de CSV nas informações retornadas.' },
  { icon: LockKeyhole, category: 'Restrições', title: 'Restrições administrativas', text: 'Identifique anotações administrativas que possam exigir atenção.' },
  { icon: LockKeyhole, category: 'Restrições', title: 'Restrições judiciais', text: 'Verifique registros judiciais ou restrições associadas ao veículo.' },
  { icon: LockKeyhole, category: 'Restrições', title: 'Restrições financeiras', text: 'Confira apontamentos financeiros vinculados ao veículo, quando informados.' },
  { icon: LockKeyhole, category: 'Restrições', title: 'Restrições tributárias', text: 'Consulte registros tributários disponíveis para a identificação do veículo.' },
  { icon: LockKeyhole, category: 'Restrições', title: 'Bloqueios veiculares', text: 'Veja se há bloqueios registrados que mereçam verificação.' },
  { icon: LockKeyhole, category: 'Restrições', title: 'Impedimentos de transferência', text: 'Confira apontamentos que podem interferir na transferência do veículo.' },
  { icon: FileSearch, category: 'Registros', title: 'Comunicação de venda', text: 'Verifique se há comunicação de venda registrada nas bases consultadas.' },
  { icon: Wrench, category: 'Segurança', title: 'Recall e campanhas de segurança', text: 'Consulte registros de recall ou campanhas de segurança disponíveis.' },
  { icon: LockKeyhole, category: 'Registros', title: 'Registro de financiamento e gravame', text: 'Confira registros de financiamento ou gravame associados ao veículo.' },
  { icon: Siren, category: 'Sinistros', title: 'Indícios de sinistros e avarias', text: 'Veja apontamentos de sinistro ou avaria que possam constar nas bases.' },
  { icon: Siren, category: 'Sinistros', title: 'Sinistro de indenização integral (perda total)', text: 'Verifique registros de indenização integral ou perda total, quando informados.' },
  { icon: FileSearch, category: 'Mercado', title: 'Parecer técnico de média de aceitação no mercado securitário', text: 'Consulte informações disponíveis relacionadas à aceitação no mercado securitário.' },
  { icon: Gavel, category: 'Leilão', title: 'Histórico de passagem por leilão', text: 'Confira se há registro de passagem do veículo por leilão.' },
  { icon: Gavel, category: 'Leilão', title: 'Origem e classificação dos registros de leilão', text: 'Veja a origem e a classificação dos registros de leilão retornados.' },
  { icon: FileSearch, category: 'Comercialização', title: 'Histórico de comercialização por bancos e instituições financeiras', text: 'Consulte registros de comercialização associados a instituições financeiras.' },
  { icon: FileSearch, category: 'Comercialização', title: 'Histórico de comercialização por seguradoras', text: 'Confira registros de comercialização vinculados a seguradoras, quando disponíveis.' },
  { icon: FileSearch, category: 'Mercado', title: 'Precificador veicular', text: 'Consulte referências de preço disponíveis para o veículo.' },
  { icon: FileSearch, category: 'Mercado', title: 'Estimativa de desvalorização de mercado', text: 'Veja uma estimativa de desvalorização conforme os dados disponíveis.' }
];

const steps = [
  { n: '01', title: 'Digite a placa', text: 'Informe a placa do veículo que você está avaliando.' },
  { n: '02', title: 'Pague com segurança', text: 'Pix ou cartão, em ambiente protegido. Você vê o valor antes de confirmar.' },
  { n: '03', title: 'Receba o relatório', text: 'O relatório fica pronto em poucos minutos, na tela e no seu e-mail.' }
];

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [products, publishedFaqs, footerConfig] = await Promise.all([
    getCatalogProducts(),
    getPublishedFaqs(),
    getPublicFooterConfig(),
  ]);
  const homeFaqs = publishedFaqs.slice(0, 8);
  return (
    <div className="home-shell">
      <div className="topbar">CONSULTA VEICULAR ONLINE <span aria-hidden="true">•</span> SUA TRANQUILIDADE É NOSSO FOCO</div>
      <header className="home-header">
        <div className="container headrow">
          <Link href="/" aria-label="Consulta Gleego — página inicial">
            <Image className="logo" src="/logo-consulta-gleego.png" alt="Consulta Gleego" width={1304} height={872} priority />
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
              <span className="eyebrow">Vai comprar um carro usado?</span>
              <h1>O carro parece perfeito. <span>E o histórico dele?</span></h1>
              <p className="hero-sub">Descubra informações importantes sobre o veículo antes de fechar negócio. Consulte pela placa e compre com mais confiança.</p>
              <div className="search-card"><PlateInput /></div>
              <div className="hero-trust">
                <span><LockKeyhole size={15} /> Pagamento seguro</span>
                <span><Check size={15} /> Relatório em minutos</span>
                <span><ShieldCheck size={15} /> Dados protegidos (LGPD)</span>
              </div>
            </div>
            <div className="visual">
              <img className="car-photo" src="/hero-consulta-demonstrativa.png" alt="Consulta demonstrativa: histórico, leilão, restrições e roubo/furto"/>
            </div>
          </div>
        </section>

        <div className="strip" aria-label="Informações que você pode consultar">
          <div className="container striprow">
            <span><Check size={15} /> Leilão</span>
            <span><Check size={15} /> Sinistro</span>
            <span><Check size={15} /> Roubo e furto</span>
            <span><Check size={15} /> Restrições</span>
            <span><Check size={15} /> Recall</span>
          </div>
        </div>

        <section className="section soft checks-section" id="o-que-consultamos">
          <div className="container">
            <div className="checks-heading">
              <div className="section-heading">
                <span className="eyebrow">O que entra na Consulta Premium</span>
                <h2>24 pontos para conhecer melhor o histórico do veículo.</h2>
                <p className="lead">Veja os tipos de informação que podem compor o relatório. A disponibilidade de cada item varia conforme o plano e as bases consultadas.</p>
              </div>
              <div className="checks-count" aria-label="24 itens informativos">
                <strong>24</strong>
                <span>itens de<br />consulta</span>
              </div>
            </div>
            <div className="checks-grid">
              {checks.map(({ icon: Icon, category, title, text }, index) => (
                <article className="check" key={title}>
                  <div className="check-top">
                    <span className="check-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="icon"><Icon size={19} aria-hidden="true" /></span>
                  </div>
                  <span className="check-category">{category}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
            <div className="checks-footer">
              <p>Consulte os detalhes, valores e informações do plano completo.</p>
              <Link className="button" href="/consultas/consulta-premium">Conhecer a Consulta Premium <ArrowRight size={16} /></Link>
            </div>
          </div>
        </section>

        <section className="section proof">
          <div className="container proof-grid">
            <div className="proof-photo" role="img" aria-label="Carro estacionado visto de lado" />
            <div className="proof-copy">
              <span className="eyebrow">A aparência não mostra tudo</span>
              <h2>Gostou do carro? Conheça a história antes de se apaixonar.</h2>
              <p className="lead">Uma pintura bonita e um bom test-drive não contam tudo sobre um veículo. A consulta ajuda a observar pontos que merecem atenção antes de assinar o contrato.</p>
              <ul className="proof-list">
                <li><Check size={17} /> Mais informação para negociar</li>
                <li><Check size={17} /> Dados para avaliar o veículo</li>
                <li><Check size={17} /> Menos surpresas depois da compra</li>
              </ul>
              <Link className="button" href="#consultar">Quero consultar agora <ArrowRight size={16} /></Link>
            </div>
          </div>
        </section>

        <section className="report-section">
          <div className="container report-layout">
            <div className="report-aside">
              <span className="eyebrow">Resultado claro</span>
              <h2>Um relatório que ajuda você a decidir.</h2>
              <p className="lead">As informações ficam organizadas para você identificar rapidamente o que merece atenção.</p>
              <Link className="button button-outline" href="/exemplo-relatorio">Ver exemplo de relatório <ArrowRight size={16} /></Link>
            </div>
            <ReportPreview />
          </div>
        </section>

        <section className="section steps-section" id="como-funciona">
          <div className="container">
            <div className="section-heading centered">
              <span className="eyebrow">Fácil, rápido e online</span>
              <h2>Consulte em 3 passos.</h2>
              <p className="lead">Sem complicação. Da placa ao relatório, um processo simples.</p>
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
                <span className="eyebrow">Tecnologia • Informação • Segurança</span>
                <h2>Análise digital veicular</h2>
                <p className="lead"><strong>Conheça nossas soluções em inteligência veicular.</strong><br/>Informações estratégicas para conhecer a procedência, o histórico e a situação do veículo. Mais segurança para comprar, vender e negociar.</p>
              </div>
              <Link className="text-link" href="/comparar-consultas">Comparar consultas <ArrowRight size={16} /></Link>
            </div>
            <div className="need-callout">
              <span className="need-callout-title">Não sabe qual consulta escolher?</span>
              <p>Veja qual opção combina com o que você precisa:</p>
              <div className="need-rows">
                {[
                  ['Vou comprar um veículo usado e quero a análise mais completa possível', 'Premium'],
                  ['Quero conhecer o histórico e a procedência do veículo', 'Essencial'],
                  ['Quero conferir as características originais do veículo', 'Fabricação + Roubo e Furto'],
                  ['Quero saber se existem impedimentos de transferência', 'Dados Atuais'],
                  ['Quero verificar se o veículo possui financiamento', 'Financiamento'],
                  ['Quero conferir as informações do documento veicular', 'Documento CLV'],
                ].map(([need, query]) => <div className="need-row" key={need}><span>{need}</span><strong>{query}</strong></div>)}
              </div>
            </div>
            <div className="product-grid">
              {products.map((product, index) => (
                <ProductCard key={product.slug} product={product} featured={index === 0} />
              ))}
            </div>
          </div>
        </section>

        <TestimonialsSection />
        <section className="section faq-section" id="duvidas">
          <div className="container">
            <div className="section-heading centered">
              <span className="eyebrow">Dúvidas frequentes</span>
              <h2>Perguntas que todo mundo faz.</h2>
            </div>
            {homeFaqs.length ? <FAQ items={homeFaqs} /> : <p className="home-faq-empty">As perguntas frequentes serão publicadas em breve.</p>}
            {publishedFaqs.length > homeFaqs.length && <div className="home-faq-more"><Link href="/faq">Ver todas as perguntas <ArrowRight size={16} /></Link></div>}
          </div>
        </section>

        <section className="final">
          <div className="container">
            <h2>Antes de comprar, faça uma Consulta Gleego.</h2>
            <p>Uma decisão importante merece mais do que boas fotos. Consulte a história do veículo e negocie com mais informação.</p>
            <Link className="button" href="#consultar">Consultar placa agora <ArrowRight size={16} /></Link>
          </div>
        </section>
      </main>

      <SiteFooter config={footerConfig} />

    </div>
  );
}