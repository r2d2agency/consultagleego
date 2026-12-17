import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const products = [
  { slug: 'consulta-premium', name: 'Consulta Premium', shortName: 'Premium', description: 'O relatório mais completo, para quem vai comprar e não quer deixar nada de fora.', priceCents: 3990, accent: 'Destaque', features: ['Dados cadastrais', 'Leilão e sinistro', 'Roubo e furto', 'Restrições disponíveis'], useCase: 'Indicada para quem já escolheu o carro e vai pagar o sinal: reúne histórico, restrições, leilão, sinistro e mercado.' },
  { slug: 'consulta-essencial', name: 'Consulta Essencial', shortName: 'Essencial', description: 'Os pontos principais para começar a avaliar o carro.', priceCents: 1990, accent: null, features: ['Dados cadastrais', 'Roubo e furto', 'Identificação do veículo'], useCase: 'Indicada para quem ainda compara anúncios e quer descartar logo os carros com problema.' },
  { slug: 'roubo-furto', name: 'Dados Cadastrais + Roubo e Furto', shortName: 'Roubo e furto', description: 'Dados do veículo e registros de roubo ou furto que constarem nas bases.', priceCents: 1490, accent: null, features: ['Dados cadastrais', 'Roubo e furto', 'Status demonstrativo'], useCase: 'Indicada para confirmar se há registro de roubo ou furto antes de ir ver o carro.' },
  { slug: 'dados-veiculo', name: 'Dados Atuais do Veículo', shortName: 'Dados do veículo', description: 'Informações cadastrais atuais e situação do veículo.', priceCents: 1290, accent: null, features: ['Marca e modelo', 'Ano e combustível', 'Localidade'], useCase: 'Indicada para conferir se o que está no anúncio bate com o cadastro do carro.' },
  { slug: 'financiamento', name: 'Consulta de Financiamento', shortName: 'Financiamento', description: 'Veja se há financiamento ou gravame registrado no veículo.', priceCents: 1690, accent: null, features: ['Indícios disponíveis', 'Consulta por placa', 'Resultado demonstrativo'], useCase: 'Indicada para saber se o carro ainda está preso a um banco ou financeira.' }
];

/**
 * Textos herdados do site antigo que ficaram gravados no banco. Só são trocados
 * quando ainda estão iguais ao original: o que foi editado no admin não muda.
 */
const legacyProductCopy: Record<string, { description: string; useCase: string }> = {
  'consulta-premium': { description: 'Uma visão mais completa do histórico do veículo antes da compra.', useCase: 'Para quem está prestes a fechar negócio e quer reunir mais contexto sobre o veículo.' },
  'consulta-essencial': { description: 'As principais informações para começar sua análise.', useCase: 'Para uma primeira triagem antes de avançar na negociação.' },
  'roubo-furto': { description: 'Consulte dados cadastrais e informações disponíveis relacionadas a roubo ou furto.', useCase: 'Para checar rapidamente sinais de alerta associados ao veículo.' },
  'dados-veiculo': { description: 'Confira informações atuais e dados disponíveis relacionados ao veículo.', useCase: 'Para confirmar se os dados apresentados pelo vendedor fazem sentido.' },
  'financiamento': { description: 'Consulte informações disponíveis relacionadas a financiamento do veículo.', useCase: 'Para investigar informações financeiras disponíveis antes de negociar.' },
};
const footerDescription = 'A GleegoCar é um serviço privado de consulta veicular da R2D2 Agency Ltda. (CNPJ 54.609.030/0001-29). Não somos órgão público e não temos ligação com DETRAN, Senatran ou outras empresas de consulta veicular. Os relatórios reúnem dados de fornecedores especializados, a partir de bases públicas e privadas, de acordo com a consulta contratada. Os pagamentos são processados pelo Asaas; a GleegoCar não coleta dados de cartão.';
const legacyFooterDescriptions = ['Informação para você decidir melhor antes de comprar um veículo.', 'A Gleego Car – Consultas Veiculares é uma plataforma de tecnologia operada pela R2D2 Agency Ltda.'];

async function refreshLegacyCopy() {
  for (const product of products) {
    const old = legacyProductCopy[product.slug];
    if (!old) continue;
    await prisma.product.updateMany({ where: { slug: product.slug, description: old.description }, data: { description: product.description } });
    await prisma.product.updateMany({ where: { slug: product.slug, useCase: old.useCase }, data: { useCase: product.useCase } });
  }
  const footer = await prisma.setting.findUnique({ where: { key: 'site.footer' } });
  const value = footer?.value;
  if (value && typeof value === 'object' && !Array.isArray(value) && typeof value.description === 'string') {
    const current = value.description.replace(/\s+/g, ' ').trim();
    if (legacyFooterDescriptions.some((text) => current.startsWith(text))) {
      await prisma.setting.update({ where: { key: 'site.footer' }, data: { value: { ...value, description: footerDescription } } });
    }
  }
}

async function main() {
  for (const [index, product] of products.entries()) {
    // Não-destrutivo: cria o produto se não existir, mas nunca sobrescreve
    // dados editados no admin (features, descrição, preço, ordem, etc.).
    await prisma.product.upsert({ where: { slug: product.slug }, update: {}, create: { ...product, sortOrder: index, featured: index === 0 ? 'FEATURED' : 'NONE', ctaText: 'Ver consulta' } });
  }
  await refreshLegacyCopy();
  const sections = [
    { type: 'hero', name: 'Hero principal', sortOrder: 0, settings: { status: 'active' } },
    { type: 'benefits', name: 'Benefícios', sortOrder: 1, settings: { status: 'active' } },
    { type: 'premium', name: 'Consulta Premium', sortOrder: 2, settings: { status: 'active', productSlug: 'consulta-premium' } },
    { type: 'report', name: 'Preview de relatório', sortOrder: 3, settings: { status: 'active' } },
    { type: 'steps', name: 'Como funciona', sortOrder: 4, settings: { status: 'active' } },
    { type: 'products', name: 'Consultas disponíveis', sortOrder: 5, settings: { status: 'active' } },
    { type: 'blog', name: 'Blog', sortOrder: 6, settings: { status: 'active' } },
    { type: 'faq', name: 'FAQ', sortOrder: 7, settings: { status: 'active' } },
    { type: 'cta', name: 'CTA final', sortOrder: 8, settings: { status: 'active' } }
  ];
  for (const section of sections) await prisma.homeSection.upsert({ where: { id: `home-${section.type}` }, update: section, create: { ...section, id: `home-${section.type}` } });
}

main().finally(() => prisma.$disconnect());