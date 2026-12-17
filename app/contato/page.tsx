import type { Metadata } from 'next';
import { CompanyContact } from '@/components/company-contact';
import { GenericContent } from '@/components/page-blocks';
import { getPublicFooterConfig } from '@/lib/site-footer-config';
import ContactForm from './contact-form';

export const metadata: Metadata = { title: 'Contato', alternates: { canonical: '/contato' } };
export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const footer = await getPublicFooterConfig();
  return <GenericContent eyebrow="Atendimento" title="Fale com a GleegoCar." description="Escreva sua dúvida ou conte o que aconteceu com o pedido. A resposta vai para o seu e-mail.">
    <ContactForm />
    <div className="legal-copy"><h2>Outros dados de contato</h2><CompanyContact footer={footer} /></div>
  </GenericContent>;
}
