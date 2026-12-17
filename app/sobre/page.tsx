import type { Metadata } from 'next';
import Link from 'next/link';
import { GenericContent } from '@/components/page-blocks';
import { companyInfo } from '@/lib/company-info';
import { getInstitutionalPages } from '@/lib/institutional-pages';
import { getPublicFooterConfig } from '@/lib/site-footer-config';

export const metadata: Metadata = { title: 'Sobre a Consulta Gleego', alternates: { canonical: '/sobre' } };
export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const [pages, footer] = await Promise.all([getInstitutionalPages(), getPublicFooterConfig()]);
  const whatsapp = footer.floatingWhatsapp || footer.social.whatsapp;
  // O texto do admin vem primeiro; as seções abaixo são fixas para que a
  // identificação da empresa nunca suma da página.
  return <GenericContent eyebrow="Sobre a Consulta Gleego" title={pages.sobre.title} description="Quem somos, de onde vêm os dados e como falar com a gente.">
    <div className="legal-copy" dangerouslySetInnerHTML={{ __html: pages.sobre.content }} />
    <div className="legal-copy">
      <h2>Quem somos</h2>
      <p>A Consulta Gleego é um serviço privado de consulta veicular, operado pela {companyInfo.legalName}, CNPJ {companyInfo.cnpj}.</p>
      <h2>De onde vêm os dados</h2>
      <p>Os relatórios reúnem informações de bases públicas e privadas, obtidas por meio de fornecedores especializados em dados veiculares. O conteúdo depende da consulta escolhida e do que está disponível nas bases no momento da pesquisa. As informações são um apoio à sua decisão e não substituem a verificação nos órgãos oficiais nem uma vistoria.</p>
      <h2>Sem vínculo com órgãos públicos</h2>
      <p>Não somos um site do governo e não temos vínculo com DETRAN, Senatran ou qualquer órgão público. Não emitimos documentos oficiais e não recebemos pagamento de multas, IPVA ou licenciamento.</p>
      <h2>Pagamento</h2>
      <p>O pagamento é feito por uma empresa de pagamentos especializada. Não pedimos nem guardamos dados de cartão neste site. Veja também nossos <Link href="/termos-de-uso">Termos de Uso</Link>, a <Link href="/politica-de-privacidade">Política de Privacidade</Link> e a <Link href="/politica-de-reembolso">Política de Reembolso</Link>.</p>
      <h2>Contato</h2>
      <ul>
        <li><strong>Razão social:</strong> {companyInfo.legalName}</li>
        <li><strong>CNPJ:</strong> {companyInfo.cnpj}</li>
        <li><strong>Endereço:</strong> {footer.address || companyInfo.address}</li>
        {footer.email && <li><strong>E-mail:</strong> <a href={`mailto:${footer.email}`}>{footer.email}</a></li>}
        {footer.phone && <li><strong>Telefone:</strong> <a href={`tel:${footer.phone.replace(/[^\d+]/g, '')}`}>{footer.phone}</a></li>}
        {whatsapp && <li><strong>WhatsApp:</strong> <a href={whatsapp} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a></li>}
      </ul>
    </div>
  </GenericContent>;
}
