import { NextResponse } from 'next/server';
import { getCheckoutConfig } from '@/lib/checkout-config';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json({ data: await getCheckoutConfig() });
  } catch {
    return NextResponse.json({ error: 'Não foi possível carregar as formas de pagamento.' }, { status: 500 });
  }
}
