import Link from 'next/link';
import { ArrowRight, Check, ChevronRight } from 'lucide-react';
import { FAQ, PlateInput, ProductCard, ReportPreview } from '@/components/site';
import { CatalogProduct } from '@/lib/catalog';

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) { return <section className="page-hero"><div className="page-hero-inner"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div></section>; }

export function ProductDetail({ product }: { product: CatalogProduct }) { return <><PageHero eyebrow={`Consultas / ${product.shortName}`} title={product.name} description={product.description}/><section className="detail-intro"><div><span className="eyebrow">Comece pela placa</span><h2>Mais clareza para a sua próxima decisão.</h2><p>{product.useCase}</p><PlateInput productSlug={product.slug}/></div><div className="detail-price"><span>Por consulta</span><strong>{product.price}</strong><Link className="button" href="/consultas">Escolher esta consulta <ArrowRight size={16}/></Link></div></section><section className="section detail-section"><div className="section-heading"><div><span className="eyebrow">O que esta consulta verifica</span><h2>Informação organizada para você avaliar.</h2></div></div><div className="detail-features">{product.features.map((feature, index) => <div key={feature}><span>0{index + 1}</span><Check size={18}/><h3>{feature}</h3><p>Informação demonstrativa apresentada de forma clara no relatório.</p></div>)}</div></section><section className="section detail-report"><div><span className="eyebrow">Prévia do resultado</span><h2>Veja o tipo de informação que você recebe.</h2><p>Este é um exemplo visual. Os dados exibidos são fictícios e servem apenas para demonstrar a experiência.</p></div><ReportPreview/></section><section className="section detail-compare"><span className="eyebrow">Ainda em dúvida?</span><h2>Compare com outras consultas.</h2><p>Encontre o nível de informação mais adequado para o momento da sua compra.</p><Link className="text-link" href="/comparar-consultas">Comparar consultas <ArrowRight size={16}/></Link></section><section className="final-cta"><div><span className="eyebrow eyebrow-light">Consulte antes de comprar</span><h2>Pronto para começar?</h2><p>Informe a placa do veículo que você está avaliando.</p></div><PlateInput dark productSlug={product.slug}/></section></>; }

export function ProductCatalog({ products }: { products: CatalogProduct[] }) { return <><PageHero eyebrow="Consultas veiculares" title="Consultas para diferentes momentos da sua decisão." description="Escolha a consulta que oferece as informações que você precisa para avaliar um veículo."/><section className="section catalog-section"><div className="product-grid">{products.map((product) => <ProductCard key={product.slug} product={product} featured={product.featured}/>)}</div></section><section className="section simple-band"><span className="eyebrow">Uma escolha mais consciente</span><h2>Compare as opções antes de consultar.</h2><Link className="button" href="/comparar-consultas">Comparar consultas <ArrowRight size={16}/></Link></section></>; }

export function GenericContent({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: React.ReactNode }) { return <><PageHero eyebrow={eyebrow} title={title} description={description}/><section className="section generic-content">{children}</section></>; }

export const comparisonRows = [
  'Dados originais de fabricação', 'Queixa ativa de roubo e furto', 'Histórico de roubo e furto',
  'Dados atuais do veículo', 'Restrições e bloqueios', 'Impeditivos de transferência',
  'Comunicação de venda', 'Financiamento e gravame', 'Certificado de Segurança Veicular (CSV)',
  'Recall do veículo', 'Indícios de sinistros e avarias', 'Sinistro de indenização integral (PT)',
  'Parecer técnico de aceitação seguritária', 'Histórico de leilões',
  'Comercialização por bancos', 'Comercialização por seguradoras', 'Precificador veicular',
  'Desvalorização de mercado', 'Detalhamento do financiamento', 'Informações do documento CRLV',
];
/** Quais produtos incluem cada linha (por slug). Ajustável no admin pela edição das características. */
const comparisonMatrix: Record<string, string[]> = {
  'Dados originais de fabricação': ['consulta-premium', 'consulta-essencial', 'roubo-furto'],
  'Queixa ativa de roubo e furto': ['consulta-premium', 'consulta-essencial', 'roubo-furto'],
  'Histórico de roubo e furto': ['consulta-premium', 'consulta-essencial', 'roubo-furto'],
  'Dados atuais do veículo': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'Restrições e bloqueios': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'Impeditivos de transferência': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'Comunicação de venda': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'Financiamento e gravame': ['consulta-premium', 'consulta-essencial', 'financiamento'],
  'Certificado de Segurança Veicular (CSV)': ['consulta-premium', 'consulta-essencial'],
  'Recall do veículo': ['consulta-premium', 'consulta-essencial'],
  'Indícios de sinistros e avarias': ['consulta-premium', 'consulta-essencial'],
  'Sinistro de indenização integral (PT)': ['consulta-premium', 'consulta-essencial'],
  'Parecer técnico de aceitação seguritária': ['consulta-premium', 'consulta-essencial'],
  'Histórico de leilões': ['consulta-premium', 'consulta-essencial'],
  'Comercialização por bancos': ['consulta-premium'],
  'Comercialização por seguradoras': ['consulta-premium'],
  'Precificador veicular': ['consulta-premium'],
  'Desvalorização de mercado': ['consulta-premium'],
  'Detalhamento do financiamento': ['financiamento'],
  'Informações do documento CRLV': ['crlv'],
};
export function Comparison({ products }: { products: CatalogProduct[] }) {
  const rows = comparisonRows;
  const cols = `minmax(170px,1.4fr) repeat(${products.length},minmax(0,1fr))`;
  return <><PageHero eyebrow="Escolha com contexto" title="Encontre a consulta ideal para o que você precisa verificar." description="Compare as opções da Consulta Gleego e escolha o nível de informação que faz sentido para sua decisão."/>
    <section className="section comparison-section"><div className="comparison-table">
      <div className="comparison-head" style={{ gridTemplateColumns: cols }}><span>O que você verifica</span>{products.map((product) => <strong key={product.slug} className={product.featured ? 'featured' : ''}>{product.shortName}<small>{product.price}</small></strong>)}</div>
      {rows.map((row) => <div className="comparison-row" key={row} style={{ gridTemplateColumns: cols }}><span>{row}</span>{products.map((product) => {
        const has = (comparisonMatrix[row] || []).includes(product.slug);
        return <span key={product.slug} className={has ? 'yes' : ''}>{has ? <span className="comparison-check"><Check size={14}/></span> : '—'}</span>;
      })}</div>)}
      <div className="comparison-row comparison-row-price" style={{ gridTemplateColumns: cols }}><span>Valor da consulta</span>{products.map((product) => <span key={product.slug}><strong>{product.price}</strong></span>)}</div>
    </div></section>
    <section className="simple-band"><span className="eyebrow">A opção mais completa</span><h2>Veja tudo o que a Consulta Premium reúne.</h2><Link className="button" href="/consultas/consulta-premium">Conhecer a Premium <ArrowRight size={16}/></Link></section>
  </>;
}