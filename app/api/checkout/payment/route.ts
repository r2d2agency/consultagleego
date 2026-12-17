import { NextResponse } from 'next/server';
import { ensureCustomerAccount } from '@/lib/customer-account';
import { findAuthorizedOrder } from '@/lib/guest-checkout';
import { logger } from '@/lib/logger';
import { submitOrderToCompany } from '@/lib/company-query';
import { recordOrderEvent } from '@/lib/order-audit';
import { prisma } from '@/lib/prisma';

/** Confirma pedidos de valor zero (cupom de 100%), que não passam pelo provedor. */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (typeof body?.orderId !== 'string' || !body.orderId) return NextResponse.json({ error: 'orderId obrigatório.' }, { status: 400 });
    const order = await findAuthorizedOrder(body.orderId);
    if (!order) return NextResponse.json({ error: 'Pedido não encontrado.' }, { status: 404 });
    if ((order.totalCents ?? order.amountCents) > 0) return NextResponse.json({ error: 'Este pedido precisa ser pago.' }, { status: 409 });
    const released = await prisma.order.updateMany({ where: { id: order.id, status: 'PENDING' }, data: { status: 'PAID' } });
    if (released.count) {
      await prisma.payment.create({ data: { orderId: order.id, provider: 'free', status: 'APPROVED', amountCents: 0, idempotencyKey: `free-${order.id}` } });
      await recordOrderEvent(order.id, { source: 'payment', type: 'payment.free_confirmed', message: 'Pedido com valor zero (cupom 100%) confirmado sem cobrança.' });
      void ensureCustomerAccount(order.id);
      void submitOrderToCompany(order.id).catch(() => undefined);
    }
    return NextResponse.json({ data: { provider: 'free', orderId: order.id } });
  } catch (error) {
    void logger.error('payment.free.route_failed', { message: error instanceof Error ? error.message : 'erro' });
    return NextResponse.json({ error: 'Não foi possível confirmar o pedido.' }, { status: 500 });
  }
}
