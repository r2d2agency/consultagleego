import type { Metadata } from 'next';
import OrderStatus from './order-status';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Seu pedido', robots: { index: false } };

export default function ThankYouPage({ searchParams }: { searchParams: { pedido?: string } }) {
  return <section className="thank-you-page"><OrderStatus orderId={typeof searchParams.pedido === 'string' ? searchParams.pedido : ''} /></section>;
}
