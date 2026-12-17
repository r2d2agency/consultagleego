import type { Metadata } from 'next';
import { CompanyContact } from '@/components/company-contact';
import { GenericContent } from '@/components/page-blocks';
import { getPublicFooterConfig } from '@/lib/site-footer-config';
import ContactForm from './contact-form';

export const metadata: Metadata = { title: 'Contato', alternates: { canonical: '/contato' } };
export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const footer = await getPublicFooterConfig();
  return <GenericContent eyebrow="Fale com a gente" title="Como podemos ajudar?" description="Envie sua mensagem e responderemos por e-mail.">
    <ContactForm />
    <div className="legal-copy"><h2>Outros dados de contato</h2><CompanyContact footer={footer} /></div>
  </GenericContent>;
}
