import type { Metadata } from 'next';
import { Comparison } from '@/components/page-blocks';
import { getCatalogProducts } from '@/lib/catalog';
export const metadata: Metadata = { title: 'Comparar consultas', alternates: { canonical: '/comparar-consultas' } };
export const dynamic = 'force-dynamic';
export default async function ComparisonPage() { return <Comparison products={await getCatalogProducts()}/>; }
