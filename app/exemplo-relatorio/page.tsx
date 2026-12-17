import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Exemplo de relatório', alternates: { canonical: '/exemplo-relatorio' } };
import { PageHero } from '@/components/page-blocks';
import { ReportPreview } from '@/components/site';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function ReportPage() {
  const row = await prisma.setting.findUnique({ where: { key: 'site.exampleReport' } }).catch(() => null);
  const value = row?.value as { dataUrl?: string } | undefined;
  const pdfUrl = value?.dataUrl?.startsWith('data:application/pdf;base64,') ? '/api/public/example-report' : '';
  return <>
    <PageHero eyebrow="Relatório de exemplo" title="Assim é o relatório que você recebe." description="Este modelo usa dados fictícios. Serve para você ver a organização e os status antes de comprar."/>
    <section className="section full-report">
      {pdfUrl ? <div className="example-pdf-viewer"><iframe src={pdfUrl} title="Exemplo de relatório em PDF"/><Link className="button" href={pdfUrl} target="_blank" rel="noopener">Abrir PDF em nova aba <ArrowRight size={16}/></Link></div> : <>
        <div className="report-label">DADOS DEMONSTRATIVOS · ABC1D23</div><ReportPreview/>
      </>}
      <div className="report-detail-grid"><div><span className="eyebrow">Como ler</span><h2>Comece pelo que está marcado com atenção.</h2></div><div><p>Cada item mostra se foi encontrado algum registro. O que aparece depende da consulta escolhida e do que existe nas bases para aquela placa.</p><Link className="button" href="/consultas">Escolher uma consulta <ArrowRight size={16}/></Link></div></div>
    </section>
  </>;
}