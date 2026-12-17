import { companyInfo } from '@/lib/company-info';
import type { FooterConfig } from '@/lib/site-footer-config';

/** Identificação da empresa e canais de contato configurados no rodapé. */
export function CompanyContact({ footer }: { footer: FooterConfig }) {
  const whatsapp = footer.floatingWhatsapp || footer.social.whatsapp;
  return <ul>
    <li><strong>Razão social:</strong> {companyInfo.legalName}</li>
    <li><strong>CNPJ:</strong> {companyInfo.cnpj}</li>
    <li><strong>Endereço:</strong> {footer.address || companyInfo.address}</li>
    {footer.email && <li><strong>E-mail:</strong> <a href={`mailto:${footer.email}`}>{footer.email}</a></li>}
    {footer.phone && <li><strong>Telefone:</strong> <a href={`tel:${footer.phone.replace(/[^\d+]/g, '')}`}>{footer.phone}</a></li>}
    {whatsapp && <li><strong>WhatsApp:</strong> <a href={whatsapp} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a></li>}
  </ul>;
}
