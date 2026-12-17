import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { getCurrentUser, hashValue } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const COOKIE = 'consultagleego_guest';
const COOKIE_DAYS = 30;

/** Hash do token de compra sem login deste navegador, ou `null` se não houver. */
export function guestTokenHash() {
  const token = cookies().get(COOKIE)?.value;
  return token ? hashValue(token) : null;
}

/**
 * Token que liga o navegador aos pedidos feitos sem login. Só o hash vai para o
 * banco; o cookie é `lax` para continuar valendo na volta da página do Asaas.
 */
export function ensureGuestTokenHash() {
  const existing = guestTokenHash();
  if (existing) return existing;
  const token = randomBytes(32).toString('hex');
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: COOKIE_DAYS * 86400, path: '/' });
  return hashValue(token);
}

/**
 * Autoriza o acesso a um pedido: pelo dono logado ou pelo navegador que fez a
 * compra sem login. O id do pedido na URL sozinho nunca basta.
 */
export async function findAuthorizedOrder(orderId: string) {
  const user = await getCurrentUser();
  const guest = guestTokenHash();
  const owners = [
    ...(user?.role === 'CUSTOMER' ? [{ customer: { userId: user.id } }] : []),
    ...(guest ? [{ guestTokenHash: guest }] : []),
  ];
  if (!owners.length) return null;
  return prisma.order.findFirst({
    where: { id: orderId, OR: owners },
    select: {
      id: true, status: true, plate: true, totalCents: true, amountCents: true, subtotalCents: true, discountCents: true,
      coupon: { select: { code: true } }, product: { select: { name: true, slug: true } }, customer: { select: { name: true, email: true, userId: true } },
    },
  });
}
