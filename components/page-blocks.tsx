import Link from 'next/link';
import { ArrowRight, Check, ChevronRight } from 'lucide-react';
import { FAQ, PlateInput, ProductCard, ReportPreview } from '@/components/site';
import { CatalogProduct } from '@/lib/catalog';

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) { return <section className="page-hero"><div className="page-hero-inner"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div></section>; }

export function ProductDetail({ product }: { product: CatalogProduct }) { return <><PageHero eyebrow={`Consultas / ${product.shortName}`} title={product.name} description={product.description}/><section className="detail-intro"><div><span className="eyebrow">Quando usar</span><h2>Veja se esta consulta é a certa para você.</h2><p>{product.useCase}</p><PlateInput productSlug={product.slug}/></div><div className="detail-price"><span>Valor por placa</span><strong>{product.price}</strong><Link className="button" href="/consultas">Ver outras consultas <ArrowRight size={16}/></Link></div></section><section className="section detail-section"><div className="section-heading"><div><span className="eyebrow">Itens incluídos</span><h2>O que vem neste relatório.</h2></div></div><div className="detail-features">{product.features.map((feature, index) => <div key={feature}><span>0{index + 1}</span><Check size={18}/><h3>{feature}</h3></div>)}</div></section><section className="section detail-report"><div><span className="eyebrow">Veja como fica</span><h2>Cada item chega com um status.</h2><p>Modelo com dados fictícios. No seu relatório, aparecem os registros encontrados para a placa consultada.</p></div><ReportPreview/></section><section className="section detail-compare"><span className="eyebrow">Não é bem isso?</span><h2>Veja as consultas lado a lado.</h2><p>A tabela mostra o que entra em cada uma e quanto custa.</p><Link className="text-link" href="/comparar-consultas">Comparar consultas <ArrowRight size={16}/></Link></section><section className="final-cta"><div><span className="eyebrow eyebrow-light">Tudo certo?</span><h2>Digite a placa e siga para o pedido.</h2><p>Você confere os dados básicos do carro e o valor antes de pagar.</p></div><PlateInput dark productSlug={product.slug}/></section></>; }

export function ProductCatalog({ products }: { products: CatalogProduct[] }) { return <><PageHero eyebrow="Consultas e preços" title="Pague só pelo que precisa saber do carro." description="Cada consulta traz um conjunto de informações sobre a placa. O preço é por consulta."/><section className="section catalog-section"><div className="product-grid">{products.map((product) => <ProductCard key={product.slug} product={product} featured={product.featured}/>)}</div></section><section className="section simple-band"><span className="eyebrow">Lado a lado</span><h2>Quer ver o que muda de uma consulta para outra?</h2><Link className="button" href="/comparar-consultas">Comparar consultas <ArrowRight size={16}/></Link></section></>; }

export function GenericContent({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: React.ReactNode }) { return <><PageHero eyebrow={eyebrow} title={title} description={description}/><section className="section generic-content">{children}</section></>; }

export const comparisonRows = [
  'Dados de fábrica', 'Alerta ativo de roubo ou furto', 'Ocorrências anteriores e recuperação',
  'Cadastro atual do veículo', 'Bloqueios e restrições registrados', 'O que pode impedir a transferência',
  'Venda comunicada', 'Financiamento ou gravame ativo', 'Certificado CSV',
  'Recall e campanhas de segurança', 'Sinais de sinistro ou avaria', 'Indenização integral (perda total)',
  'Aceitação no mercado de seguros', 'Passagem por leilão',
  'Venda por bancos e financeiras', 'Venda por seguradoras', 'Referência de preço',
  'Estimativa de desvalorização', 'Detalhes do financiamento', 'Dados do documento (CRLV)',
];
/** Quais produtos incluem cada linha (por slug). Ajustável no admin pela edição das características. */
const comparisonMatrix: Record<string, string[]> = {
  'Dados de fábrica': ['consulta-premium', 'consulta-essencial', 'roubo-furto'],
  'Alerta ativo de roubo ou furto': ['consulta-premium', 'consulta-essencial', 'roubo-furto'],
  'Ocorrências anteriores e recuperação': ['consulta-premium', 'consulta-essencial', 'roubo-furto'],
  'Cadastro atual do veículo': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'Bloqueios e restrições registrados': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'O que pode impedir a transferência': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'Venda comunicada': ['consulta-premium', 'consulta-essencial', 'dados-veiculo'],
  'Financiamento ou gravame ativo': ['consulta-premium', 'consulta-essencial', 'financiamento'],
  'Certificado CSV': ['consulta-premium', 'consulta-essencial'],
  'Recall e campanhas de segurança': ['consulta-premium', 'consulta-essencial'],
  'Sinais de sinistro ou avaria': ['consulta-premium', 'consulta-essencial'],
  'Indenização integral (perda total)': ['consulta-premium', 'consulta-essencial'],
  'Aceitação no mercado de seguros': ['consulta-premium', 'consulta-essencial'],
  'Passagem por leilão': ['consulta-premium', 'consulta-essencial'],
  'Venda por bancos e financeiras': ['consulta-premium'],
  'Venda por seguradoras': ['consulta-premium'],
  'Referência de preço': ['consulta-premium'],
  'Estimativa de desvalorização': ['consulta-premium'],
  'Detalhes do financiamento': ['financiamento'],
  'Dados do documento (CRLV)': ['crlv'],
};
export function Comparison({ products }: { products: CatalogProduct[] }) {
  const rows = comparisonRows;
  const cols = `minmax(170px,1.4fr) repeat(${products.length},minmax(0,1fr))`;
  return <><PageHero eyebrow="Comparação" title="O que entra em cada consulta." description="Confira item por item o que cada consulta da GleegoCar verifica e quanto custa."/>
    <section className="section comparison-section"><div className="comparison-table">
      <div className="comparison-head" style={{ gridTemplateColumns: cols }}><span>Item verificado</span>{products.map((product) => <strong key={product.slug} className={product.featured ? 'featured' : ''}>{product.shortName}<small>{product.price}</small></strong>)}</div>
      {rows.map((row) => <div className="comparison-row" key={row} style={{ gridTemplateColumns: cols }}><span>{row}</span>{products.map((product) => {
        const has = (comparisonMatrix[row] || []).includes(product.slug);
        return <span key={product.slug} className={has ? 'yes' : ''}>{has ? <span className="comparison-check"><Check size={14}/></span> : '—'}</span>;
      })}</div>)}
      <div className="comparison-row comparison-row-price" style={{ gridTemplateColumns: cols }}><span>Preço</span>{products.map((product) => <span key={product.slug}><strong>{product.price}</strong></span>)}</div>
    </div></section>
    <section className="simple-band"><span className="eyebrow">Quer o pacote inteiro?</span><h2>A Premium é a consulta mais completa.</h2><Link className="button" href="/consultas/consulta-premium">Ver a Consulta Premium <ArrowRight size={16}/></Link></section>
  </>;
}