import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getCatalogProducts } from '@/lib/catalog';
import { getPaymentSeal } from '@/lib/payment-seal';
import CustomerPortal from './portal';

export const dynamic = 'force-dynamic';

export default async function MinhaContaPage({ searchParams }: { searchParams: { placa?: string; origem?: string; checkout?: string; produto?: string } }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CUSTOMER') {
    const params = new URLSearchParams();
    if (searchParams.placa) params.set('placa', searchParams.placa);
    if (searchParams.origem) params.set('origem', searchParams.origem);
    if (searchParams.checkout) params.set('checkout', searchParams.checkout);
    if (searchParams.produto) params.set('produto', searchParams.produto);
    const query = params.toString();
    const destination = `/minha-conta${query ? `?${query}` : ''}`;
    redirect(`/login?next=${encodeURIComponent(destination)}`);
  }
  const [products, paymentSeal] = await Promise.all([getCatalogProducts(), getPaymentSeal()]);
  return <CustomerPortal paymentSeal={paymentSeal} name={user.name || user.email || 'Cliente'} email={user.email || ''} products={products} initialPlate={searchParams.placa || ''} source={searchParams.origem || ''} initialCheckoutProduct={searchParams.checkout === '1' ? searchParams.produto || '' : ''}/>;
}
