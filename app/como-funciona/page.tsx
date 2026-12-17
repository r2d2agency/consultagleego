import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Como funciona', alternates: { canonical: '/como-funciona' } };
import { GenericContent } from '@/components/page-blocks';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const steps = [
  ['1', 'Digite a placa', 'Na página inicial, informe a placa do carro. Mostramos os dados básicos para você conferir se é o veículo certo.'],
  ['2', 'Escolha a consulta', 'Cada consulta traz um conjunto de informações. O preço e os itens incluídos aparecem antes do pagamento.'],
  ['3', 'Pague por Pix ou cartão', 'Assim que o pagamento é confirmado, a busca pelos registros do veículo começa.'],
  ['4', 'Receba o relatório', 'Ele costuma ficar pronto em poucos minutos. Você lê na tela, recebe por e-mail e encontra depois em Minha conta.'],
];

export default function HowPage() {
  return <GenericContent eyebrow="Passo a passo" title="Como a consulta acontece, do início ao fim." description="Você só precisa da placa. O resto é feito pela internet.">
    <div className="large-steps">{steps.map(([n, title, text]) => <div key={n}><span>{n}</span><h3>{title}</h3><p>{text}</p></div>)}</div>
    <div className="content-callout"><h2>O relatório ajuda, mas não substitui a vistoria.</h2><p>A GleegoCar mostra os registros encontrados para a placa. Antes de fechar, leve também o carro a um mecânico ou a uma vistoria e confira os documentos.</p><Link className="button" href="/consultas">Ver consultas e preços <ArrowRight size={16}/></Link></div>
  </GenericContent>;
}
