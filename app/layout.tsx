import type { Metadata } from 'next';
import './globals.css';
import { SiteChrome } from '@/components/site-chrome';
import TrackingScripts from '@/components/tracking-scripts';
import CookieConsent from '@/components/cookie-consent';
import { SITE_URL } from '@/lib/site-url';
import SiteFooter from '@/components/site-footer';
import { getPublicFooterConfig } from '@/lib/site-footer-config';

export const metadata: Metadata = { metadataBase: new URL(SITE_URL), icons: { icon: '/icon.png', apple: '/icon.png' }, title: { default: 'GleegoCar | Histórico do veículo pela placa', template: '%s | GleegoCar' }, description: 'Leilão, sinistro, restrições e roubo e furto em um só relatório. Consulte a placa antes de comprar um carro usado.', alternates: { canonical: '/' }, openGraph: { type: 'website', locale: 'pt_BR', siteName: 'GleegoCar', title: 'GleegoCar | Histórico do veículo pela placa', description: 'Leilão, sinistro, restrições e roubo e furto em um só relatório. Consulte a placa antes de comprar um carro usado.' } };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const footerConfig = await getPublicFooterConfig();
  const footer = <SiteFooter config={footerConfig} />;
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'GleegoCar',
    url: SITE_URL,
    logo: `${SITE_URL}/logo-consulta-gleego.png`,
    ...(footerConfig.phone || footerConfig.email ? {
      contactPoint: [{
        '@type': 'ContactPoint',
        ...(footerConfig.phone ? { telephone: footerConfig.phone } : {}),
        ...(footerConfig.email ? { email: footerConfig.email } : {}),
        contactType: 'customer service',
        availableLanguage: 'Portuguese',
      }],
    } : {}),
    ...(footerConfig.address ? { address: { '@type': 'PostalAddress', streetAddress: footerConfig.address } } : {}),
    sameAs: [...Object.values(footerConfig.social).filter(Boolean), footerConfig.floatingWhatsapp].filter(Boolean),
  };
  const organizationJsonLd = JSON.stringify(organizationSchema).replace(/</g, '\\u003c');
  return <html lang="pt-BR"><body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJsonLd }}/><SiteChrome footer={footer}>{children}</SiteChrome><TrackingScripts/><CookieConsent/></body></html>;
}