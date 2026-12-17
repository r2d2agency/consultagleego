import { NextResponse } from 'next/server';
import { findAuthorizedOrder } from '@/lib/guest-checkout';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * Status do pedido para a página /obrigado. Só lê o que o webhook já gravou:
 * abrir ou recarregar a página nunca confirma pagamento nem libera relatório.
 */
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const id = new URL(request.url).searchParams.get('pedido') || '';
    const order = id ? await findAuthorizedOrder(id) : null;
    if (!order) return NextResponse.json({ error: 'Pedido não encontrado neste navegador.' }, { status: 404, headers });
    const [payments, query] = await Promise.all([
      prisma.payment.findMany({ where: { orderId: order.id }, orderBy: { updatedAt: 'desc' }, select: { provider: true, method: true, status: true, amountCents: true, checkoutUrl: true } }),
      prisma.vehicleQuery.findUnique({ where: { orderId: order.id }, select: { companyStatus: true } }),
    ]);
    const confirmed = order.status === 'PAID' || order.status === 'COMPLETED';
    const approved = payments.find(payment => payment.status === 'APPROVED');
    const pending = payments.find(payment => payment.status === 'PENDING');
    return NextResponse.json({ data: {
      orderId: order.id,
      status: confirmed ? 'confirmed' : order.status === 'CANCELLED' ? 'cancelled' : 'pending',
      reportReady: confirmed && query?.companyStatus === 'COMPLETED',
      productName: order.product.name,
      productSlug: order.product.slug,
      plate: order.plate,
      email: order.customer?.email || '',
      hasAccount: Boolean(order.customer?.userId),
      method: pending?.method || null,
      payUrl: !confirmed && pending?.provider === 'asaas' ? pending.checkoutUrl : null,
      // Conversão só existe com dinheiro recebido; cupom de 100% não conta.
      conversion: confirmed && approved && approved.amountCents > 0 ? { value: approved.amountCents / 100, transactionId: order.id } : null,
    } }, { headers });
  } catch {
    return NextResponse.json({ error: 'Não foi possível consultar o pedido.' }, { status: 500, headers });
  }
}
