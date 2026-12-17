import { GenericContent } from '@/components/page-blocks';

export function LegalPage({ title, eyebrow, html }: { title: string; eyebrow: string; html?: string }) {
  return <GenericContent eyebrow={eyebrow} title={title} description="As regras do site em linguagem simples. Se algo não ficar claro, fale com a gente.">
    {html
      ? <div className="legal-copy" dangerouslySetInnerHTML={{ __html: html }} />
      : <div className="legal-copy"><p>Documento preparado para receber o conteúdo jurídico oficial da GleegoCar.</p></div>}
  </GenericContent>;
}
