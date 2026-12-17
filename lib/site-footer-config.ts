import { unstable_noStore as noStore } from 'next/cache';
import { cache } from 'react';
import { prisma } from '@/lib/prisma';
import { companyInfo } from '@/lib/company-info';

export type SocialLinks = { instagram: string; facebook: string; youtube: string; linkedin: string; whatsapp: string };
export type FooterConfig = {
  description: string;
  copyright: string;
  social: SocialLinks;
  phone: string;
  email: string;
  address: string;
  floatingWhatsapp: string;
  columns: { title: string; links: { label: string; href: string }[] }[];
};

export const defaultFooter = {
  description: 'A GleegoCar é um serviço privado de consulta veicular da R2D2 Agency Ltda. (CNPJ 54.609.030/0001-29). Não somos órgão público e não temos ligação com DETRAN, Senatran ou outras empresas de consulta veicular. Os relatórios reúnem dados de fornecedores especializados, a partir de bases públicas e privadas, de acordo com a consulta contratada. Os pagamentos são processados pelo Asaas; a GleegoCar não coleta dados de cartão.',
  copyright: '© 2026 GleegoCar',
  social: { instagram: '', facebook: '', youtube: '', linkedin: '', whatsapp: '' } as SocialLinks,
  phone: '',
  email: '',
  address: companyInfo.address,
  floatingWhatsapp: '',
  columns: [
    { title: 'Consultas', links: [{ label: 'Consulta Premium', href: '/consultas/consulta-premium' }, { label: 'Consulta Essencial', href: '/consultas/consulta-essencial' }, { label: 'Comparar consultas', href: '/comparar-consultas' }] },
    { title: 'Institucional', links: [{ label: 'Como funciona', href: '/como-funciona' }, { label: 'Sobre', href: '/sobre' }, { label: 'FAQ', href: '/faq' }, { label: 'Contato', href: '/contato' }] },
    { title: 'Conteúdos', links: [{ label: 'Blog', href: '/blog' }, { label: 'Exemplo de relatório', href: '/exemplo-relatorio' }, { label: 'Termos de uso', href: '/termos-de-uso' }, { label: 'Privacidade', href: '/politica-de-privacidade' }, { label: 'Cookies', href: '/politica-de-cookies' }, { label: 'Reembolso', href: '/politica-de-reembolso' }] },
  ],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function safeUrl(value: unknown, allowPath = false) {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  if (allowPath && url.startsWith('/') && !url.startsWith('//')) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? url : '';
  } catch {
    return '';
  }
}

function normalizeColumns(value: unknown): FooterConfig['columns'] {
  if (!Array.isArray(value)) return defaultFooter.columns;
  return value.flatMap(candidate => {
    if (!isRecord(candidate)) return [];
    const title = typeof candidate.title === 'string' ? candidate.title.slice(0, 100) : '';
    const links = Array.isArray(candidate.links)
      ? candidate.links.flatMap(linkCandidate => {
          if (!isRecord(linkCandidate)) return [];
          const label = typeof linkCandidate.label === 'string' ? linkCandidate.label.slice(0, 100) : '';
          const href = safeUrl(linkCandidate.href, true);
          return label && href ? [{ label, href }] : [];
        })
      : [];
    return title && links.length ? [{ title, links }] : [];
  });
}

export const getPublicFooterConfig = cache(async (): Promise<FooterConfig> => {
  noStore();
  try {
    const row = await prisma.setting.findUnique({ where: { key: 'site.footer' }, select: { value: true } });
    const stored = isRecord(row?.value) ? row.value : {};
    const storedSocial = isRecord(stored.social) ? stored.social : {};
    return {
      ...defaultFooter,
      description: typeof stored.description === 'string' ? stored.description : defaultFooter.description,
      copyright: typeof stored.copyright === 'string' ? stored.copyright : defaultFooter.copyright,
      phone: typeof stored.phone === 'string' ? stored.phone.slice(0, 80) : defaultFooter.phone,
      email: typeof stored.email === 'string' ? stored.email.slice(0, 160) : defaultFooter.email,
      address: typeof stored.address === 'string' && stored.address.trim() ? stored.address.slice(0, 300) : defaultFooter.address,
      floatingWhatsapp: safeUrl(stored.floatingWhatsapp),
      social: {
        instagram: safeUrl(storedSocial.instagram),
        facebook: safeUrl(storedSocial.facebook),
        youtube: safeUrl(storedSocial.youtube),
        linkedin: safeUrl(storedSocial.linkedin),
        whatsapp: safeUrl(storedSocial.whatsapp),
      },
      columns: normalizeColumns(stored.columns),
    };
  } catch (error) {
    console.error('[site-footer] não foi possível carregar as configurações públicas:', error);
    return defaultFooter;
  }
});
