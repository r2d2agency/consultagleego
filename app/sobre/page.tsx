import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Sobre a Consulta Gleego', alternates: { canonical: '/sobre' } };
import { getInstitutionalPages } from '@/lib/institutional-pages';
import { GenericContent } from '@/components/page-blocks';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const pages = await getInstitutionalPages();
  return <GenericContent eyebrow="Sobre a Consulta Gleego" title={pages.sobre.title} description="Informação para ajudar você a comprar melhor.">
    <div className="legal-copy" dangerouslySetInnerHTML={{ __html: pages.sobre.content }} />
  </GenericContent>;
}
