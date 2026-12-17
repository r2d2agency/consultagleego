import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getCatalogProducts } from '@/lib/catalog';
import { getCheckoutConfig } from '@/lib/checkout-config';
import AccountGate from './account-gate';
import CheckoutForm from './form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Resumo do pedido', robots: { index: false } };

/** Ordem do pedido: placa, conta, escolha da consulta e só então o pagamento. */
export default async function CheckoutPage({ searchParams }: { searchParams: { produto?: string; placa?: string } }) {
  const plate = String(searchParams.placa || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 7);
  const products = await getCatalogProducts();
  const product = products.find(item => item.slug === searchParams.produto) || null;
  if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate)) redirect(product ? `/consultas/${product.slug}` : '/consultas');
  const user = await getCurrentUser().catch(() => null);
  if (user?.role !== 'CUSTOMER') return <AccountGate plate={plate} isAdmin={Boolean(user)} />;
  // Se a configuração falhar aqui, o formulário tenta de novo pela API.
  if (product) return <CheckoutForm product={product} plate={plate} initialConfig={await getCheckoutConfig().catch(() => null)} />;

  return <section className="checkout-page">
    <div className="checkout-choose">
      <span className="eyebrow">PLACA {plate}</span>
      <h1>Qual consulta você quer fazer?</h1>
      <p>Escolha uma opção para ver o resumo e seguir para o pagamento.</p>
      <div className="checkout-choose-grid">
        {products.map(item => <article key={item.slug} className={item.featured ? 'featured' : ''}>
          <h2>{item.shortName || item.name}</h2>
          <p>{item.description}</p>
          <ul>{item.features.slice(0, 6).map((feature, index) => <li key={`${feature}-${index}`}><Check size={14}/> {feature}</li>)}</ul>
          <div><span>{item.oldPrice && <s>{item.oldPrice}</s>}<strong>{item.price}</strong></span>
            <Link className="button" href={`/checkout?placa=${plate}&produto=${encodeURIComponent(item.slug)}`}>Escolher <ArrowRight size={15}/></Link></div>
        </article>)}
      </div>
    </div>
  </section>;
}
