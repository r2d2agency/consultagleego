import { prisma } from '@/lib/prisma';

export const defaultBrand = { name: 'Consulta Gleego', tagline: 'Sua tranquilidade é nosso foco.', logoLight: '/logo-consulta-gleego.png', logoDark: '/logo-consulta-gleego.png', primary: '#333335', accent: '#ff6200' };
export async function getBrandConfig() {
  try { const row = await prisma.setting.findUnique({ where: { key: 'brand' } }); const value = row?.value && typeof row.value === 'object' ? row.value as Record<string, unknown> : {}; return { ...defaultBrand, ...Object.fromEntries(Object.entries(value).filter(([, item]) => typeof item === 'string')) }; } catch { return defaultBrand; }
}
