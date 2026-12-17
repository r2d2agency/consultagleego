export type Product = {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  price: string;
  priceCents: number;
  accent: string;
  features: string[];
  useCase: string;
};

export const products: Product[] = [
  {
    slug: 'consulta-premium',
    name: 'Consulta Premium',
    shortName: 'Premium',
    description: 'O relatório mais completo, para quem vai comprar e não quer deixar nada de fora.',
    price: 'R$ 39,90',
    priceCents: 3990,
    accent: 'Destaque',
    features: ['Dados cadastrais', 'Leilão e sinistro', 'Roubo e furto', 'Restrições disponíveis'],
    useCase: 'Indicada para quem já escolheu o carro e vai pagar o sinal: reúne histórico, restrições, leilão, sinistro e mercado.'
  },
  {
    slug: 'consulta-essencial',
    name: 'Consulta Essencial',
    shortName: 'Essencial',
    description: 'Os pontos principais para começar a avaliar o carro.',
    price: 'R$ 19,90',
    priceCents: 1990,
    accent: '',
    features: ['Dados cadastrais', 'Roubo e furto', 'Identificação do veículo'],
    useCase: 'Indicada para quem ainda compara anúncios e quer descartar logo os carros com problema.'
  },
  {
    slug: 'roubo-furto',
    name: 'Dados Cadastrais + Roubo e Furto',
    shortName: 'Roubo e furto',
    description: 'Dados do veículo e registros de roubo ou furto que constarem nas bases.',
    price: 'R$ 14,90',
    priceCents: 1490,
    accent: '',
    features: ['Dados cadastrais', 'Roubo e furto', 'Status demonstrativo'],
    useCase: 'Indicada para confirmar se há registro de roubo ou furto antes de ir ver o carro.'
  },
  {
    slug: 'dados-veiculo',
    name: 'Dados Atuais do Veículo',
    shortName: 'Dados do veículo',
    description: 'Informações cadastrais atuais e situação do veículo.',
    price: 'R$ 12,90',
    priceCents: 1290,
    accent: '',
    features: ['Marca e modelo', 'Ano e combustível', 'Localidade'],
    useCase: 'Indicada para conferir se o que está no anúncio bate com o cadastro do carro.'
  },
  {
    slug: 'financiamento',
    name: 'Consulta de Financiamento',
    shortName: 'Financiamento',
    description: 'Veja se há financiamento ou gravame registrado no veículo.',
    price: 'R$ 16,90',
    priceCents: 1690,
    accent: '',
    features: ['Indícios disponíveis', 'Consulta por placa', 'Resultado demonstrativo'],
    useCase: 'Indicada para saber se o carro ainda está preso a um banco ou financeira.'
  }
];

export const getProduct = (slug: string) => products.find((product) => product.slug === slug);