export type BlogPost = { slug: string; title: string; category: string; date: string; excerpt: string; sections: Array<{ heading: string; body: string }> };

export const posts: BlogPost[] = [
  {
    slug: 'como-saber-se-veiculo-passou-por-leilao', title: 'Carro de leilão: como descobrir antes de comprar', category: 'Histórico veicular', date: '18 de setembro de 2026',
    excerpt: 'Nem todo vendedor conta que o carro veio de leilão. Veja onde procurar e o que perguntar.',
    sections: [
      { heading: 'Por que isso importa', body: 'Um carro que passou por leilão costuma valer menos na revenda e pode ser recusado por algumas seguradoras. Isso não quer dizer que todo carro de leilão seja ruim. O problema é pagar preço de carro comum sem saber.' },
      { heading: 'Onde procurar', body: 'Uma consulta pela placa pode mostrar registros de leilão, a origem e a classificação, quando esses dados constam nas bases. Não encontrar registro reduz a dúvida, mas não é garantia.' },
      { heading: 'O que perguntar ao vendedor', body: 'Pergunte direto se o carro já foi a leilão e peça a resposta por escrito. Se o preço estiver muito abaixo do mercado, peça o motivo e desconfie de respostas vagas.' },
    ],
  },
  {
    slug: 'o-que-significa-gravame', title: 'Gravame: o que é e por que pode travar a transferência', category: 'Financiamento', date: '12 de setembro de 2026',
    excerpt: 'Se o carro foi financiado, ele pode estar ligado ao banco. Entenda o que fazer.',
    sections: [
      { heading: 'O que é gravame', body: 'É o registro de que o veículo serve de garantia para uma dívida, como um financiamento. Enquanto ele estiver ativo, o carro continua vinculado ao banco ou à financeira.' },
      { heading: 'O risco para quem compra', body: 'Com gravame ativo, a transferência pode ser impedida. Se você pagar ao vendedor e ele não quitar a dívida, o problema pode ficar com você.' },
      { heading: 'Como se proteger', body: 'Consulte a placa antes de pagar o sinal. Se houver financiamento, confirme a quitação com o banco e só conclua o negócio depois da baixa do gravame.' },
    ],
  },
  {
    slug: 'o-que-verificar-carro-usado', title: 'Comprando um usado? Confira estes pontos primeiro', category: 'Compra de veículos', date: '05 de setembro de 2026',
    excerpt: 'Uma ordem simples para checar documentos, histórico e mecânica antes de pagar.',
    sections: [
      { heading: 'Antes de visitar o carro', body: 'Peça a placa e compare marca, modelo, ano e cor com o anúncio. Aproveite para consultar o histórico: leilão, sinistro, restrições, roubo e furto.' },
      { heading: 'Na visita', body: 'Veja o carro de dia, com a lataria seca. Compare o número do chassi com o documento e observe diferenças de cor entre as peças, desgaste dos pneus e luzes acesas no painel.' },
      { heading: 'Antes de pagar', body: 'Leve a um mecânico de confiança ou a uma vistoria. Confirme que o vendedor é o dono ou tem autorização, e não pague sinal sem recibo.' },
    ],
  },
];

export const getPost = (slug: string) => posts.find((post) => post.slug === slug);
