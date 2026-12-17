import { prisma } from '@/lib/prisma';
import { getStoredFeatures } from '@/lib/product-features';

export type CatalogProduct = {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  price: string;
  /** Preço efetivo em centavos (promoção aplicada quando vigente). */
  priceCents: number;
  oldPrice?: string | null;
  accent: string;
  features: string[];
  useCase: string;
  ctaText?: string;
  featured?: boolean;
  /** Quando true, o checkout exige o chassi (ex.: Gravame). */
  requiresChassi?: boolean;
};

const formatBRL = (cents: number) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const fallbackProducts: CatalogProduct[] = [
  { slug: 'consulta-premium', name: 'Consulta Premium', shortName: 'Premium', description: 'O relatório mais completo, para quem vai comprar e não quer deixar nada de fora.', price: 'R$ 39,90', priceCents: 3990, oldPrice: null, accent: 'Destaque', features: ['Dados cadastrais', 'Leilão e sinistro', 'Roubo e furto', 'Restrições disponíveis'], useCase: 'Indicada para quem já escolheu o carro e vai pagar o sinal: reúne histórico, restrições, leilão, sinistro e mercado.', ctaText: 'Ver consulta', featured: true },
  { slug: 'consulta-essencial', name: 'Consulta Essencial', shortName: 'Essencial', description: 'Os pontos principais para começar a avaliar o carro.', price: 'R$ 19,90', priceCents: 1990, oldPrice: null, accent: '', features: ['Dados cadastrais', 'Roubo e furto', 'Identificação do veículo'], useCase: 'Indicada para quem ainda compara anúncios e quer descartar logo os carros com problema.', ctaText: 'Ver consulta', featured: false },
  { slug: 'roubo-furto', name: 'Dados Cadastrais + Roubo e Furto', shortName: 'Roubo e furto', description: 'Dados do veículo e registros de roubo ou furto que constarem nas bases.', price: 'R$ 14,90', priceCents: 1490, oldPrice: null, accent: '', features: ['Dados cadastrais', 'Roubo e furto', 'Status demonstrativo'], useCase: 'Indicada para confirmar se há registro de roubo ou furto antes de ir ver o carro.', ctaText: 'Ver consulta', featured: false },
  { slug: 'dados-veiculo', name: 'Dados Atuais do Veículo', shortName: 'Dados do veículo', description: 'Informações cadastrais atuais e situação do veículo.', price: 'R$ 12,90', priceCents: 1290, oldPrice: null, accent: '', features: ['Marca e modelo', 'Ano e combustível', 'Localidade'], useCase: 'Indicada para conferir se o que está no anúncio bate com o cadastro do carro.', ctaText: 'Ver consulta', featured: false },
  { slug: 'financiamento', name: 'Consulta de Financiamento', shortName: 'Financiamento', description: 'Veja se há financiamento ou gravame registrado no veículo.', price: 'R$ 16,90', priceCents: 1690, oldPrice: null, accent: '', features: ['Indícios disponíveis', 'Consulta por placa', 'Resultado demonstrativo'], useCase: 'Indicada para saber se o carro ainda está preso a um banco ou financeira.', ctaText: 'Ver consulta', featured: false }
];

export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  try {
    const products = await prisma.product.findMany({ where: { status: 'ACTIVE' }, orderBy: [{ sortOrder: 'asc' }, { priceCents: 'desc' }] });
    if (!products.length) return fallbackProducts;
    const now = Date.now();
    const stored = await getStoredFeatures();
    return products.map((product) => {
      const inWindow = (!product.promotionStart || product.promotionStart.getTime() <= now) && (!product.promotionEnd || product.promotionEnd.getTime() >= now);
      const promo = inWindow && product.promotionalPriceCents != null ? product.promotionalPriceCents : null;
      // Features editadas no admin têm prioridade sobre o campo do produto.
      const features = stored?.[product.slug]?.length ? stored[product.slug] : (Array.isArray(product.features) ? (product.features as string[]) : []);
      return { slug: product.slug, name: product.name, shortName: product.shortName, description: product.description, price: formatBRL(promo ?? product.priceCents), priceCents: promo ?? product.priceCents, oldPrice: promo != null ? formatBRL(product.priceCents) : null, accent: product.accent ?? '', features, useCase: product.useCase, ctaText: product.ctaText || 'Ver consulta', featured: product.featured === 'FEATURED', requiresChassi: product.providerProduct === 'conferi-gravame' || product.providerInputType === 'chassi' };
    });
  } catch { return fallbackProducts; }
}

export async function getCatalogProduct(slug: string) {
  const products = await getCatalogProducts();
  return products.find((product) => product.slug === slug) ?? null;
}
