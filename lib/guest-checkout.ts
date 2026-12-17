import { cookies } from 'next/headers';
import { getCurrentUser, hashValue } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const COOKIE = 'consultagleego_guest';

/** Só pedidos antigos, de quando dava para comprar sem login. Hash do token de compra sem login deste navegador, ou `null` se não houver. */
export function guestTokenHash() {
  const token = cookies().get(COOKIE)?.value;
  return token ? hashValue(token) : null;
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
