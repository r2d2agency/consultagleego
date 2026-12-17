import { cache } from 'react';
import { unstable_noStore as noStore } from 'next/cache';
import { prisma } from '@/lib/prisma';

export type PaymentSeal = { name: string; src: string; alt: string };

const SEALS: Record<string, PaymentSeal> = {
  asaas: { name: 'Asaas', src: '/selo-asaas-compra-segura.png', alt: 'Compra segura — Asaas' },
  mercadopago: { name: 'Mercado Pago', src: '/selo-mercadopago-compra-segura.png', alt: 'Compra segura — Mercado Pago' },
};

/**
 * Selo "compra segura" do provedor ativo em Admin → Integrações. Sem provedor
 * ativo (ou sem banco) não há selo: não anunciar um meio de pagamento errado.
 */
export const getPaymentSeal = cache(async (): Promise<PaymentSeal | null> => {
  noStore();
  try {
    const row = await prisma.setting.findUnique({ where: { key: 'payment.providers' }, select: { value: true } });
    const provider = (row?.value as { activeProvider?: unknown } | null | undefined)?.activeProvider;
    return typeof provider === 'string' ? SEALS[provider] ?? null : null;
  } catch (error) {
    console.error('[payment-seal] não foi possível carregar o provedor ativo:', error instanceof Error ? error.message : error);
    return null;
  }
});
