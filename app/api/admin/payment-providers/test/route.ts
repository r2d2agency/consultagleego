import { NextResponse } from 'next/server';
import { PROVIDER_FAILURE_STATUS } from '@/lib/http-status';
import { requireSuperadmin } from '@/lib/auth';
import { asaasHost, getPaymentConfiguration, savePaymentLastTestedAt } from '@/lib/payment-provider';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

/**
 * Testa o provedor. Sem `method`, só valida a conexão/credencial. Com
 * `method` (Asaas: pix | boleto | card), cria uma cobrança real de R$ 5 para
 * provar que aquele método funciona de ponta a ponta.
 */
export async function POST(request: Request) {
  const user = await requireSuperadmin();
  if (!user) return NextResponse.json({ error: 'Não autorizado.' }, { status: 403 });
  const body = await request.json().catch(() => null);
  const requested = typeof body?.provider === 'string' ? body.provider : '';
  const config = await getPaymentConfiguration();
  const provider = requested === 'mercadopago' || requested === 'asaas' ? requested : config.activeProvider;
  if (provider !== 'mercadopago' && provider !== 'asaas') return NextResponse.json({ error: 'Selecione um provedor ativo.' }, { status: 400 });
  const isMercadoPago = provider === 'mercadopago';
  const token = isMercadoPago ? config.mercadopago.accessToken : config.asaas.apiKey;
  if (!token) return NextResponse.json({ error: `Credencial do ${isMercadoPago ? 'Mercado Pago' : 'Asaas'} não configurada. Salve as credenciais antes de testar.` }, { status: 400 });
  const host = isMercadoPago ? 'https://api.mercadopago.com' : asaasHost(config.environment);
  const method = provider === 'asaas' && ['pix', 'boleto', 'card'].includes(body?.method) ? body.method as 'pix' | 'boleto' | 'card' : '';

  try {
    if (!method) {
      const url = isMercadoPago ? `${host}/users/me` : `${host}/v3/myAccount`;
      const response = await fetch(url, { headers: isMercadoPago ? { Authorization: `Bearer ${token}` } : { access_token: token }, signal: AbortSignal.timeout(10000) });
      if (!response.ok) return NextResponse.json({ error: `O provedor respondeu HTTP ${response.status}.` }, { status: PROVIDER_FAILURE_STATUS });
      const testedAt = new Date().toISOString();
      await savePaymentLastTestedAt(testedAt);
      return NextResponse.json({ data: { provider, environment: config.environment, connected: true, testedAt } });
    }

    // Cobrança real de teste no Asaas. O cliente de teste é identificado pelo
    // CPF de exemplo da documentação do próprio Asaas.
    const headers = { access_token: token, 'Content-Type': 'application/json' };
    const customerResponse = await fetch(`${host}/v3/customers`, { method: 'POST', headers, body: JSON.stringify({ name: 'Teste Integração', email: user.email || 'teste@exemplo.com', cpfCnpj: '24971563792' }), signal: AbortSignal.timeout(15000) });
    const customerRaw: any = await customerResponse.json().catch(() => ({}));
    if (!customerResponse.ok) {
      const cause = Array.isArray(customerRaw?.errors) ? customerRaw.errors.map((e: any) => e?.description).filter(Boolean).join('; ') : customerRaw?.message || '';
      return NextResponse.json({ error: `Asaas recusou o cliente de teste: ${cause || `HTTP ${customerResponse.status}`}.` }, { status: PROVIDER_FAILURE_STATUS });
    }
    const dueDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const paymentBody: Record<string, unknown> = {
      customer: customerRaw.id,
      billingType: method === 'pix' ? 'PIX' : method === 'boleto' ? 'BOLETO' : 'CREDIT_CARD',
      value: 5,
      dueDate,
      description: 'Teste de integração (R$ 5)',
    };
    if (method === 'card') {
      // Cartão de teste oficial do Asaas (sandbox): aprovado.
      paymentBody.creditCard = { holderName: 'Teste Integração', number: '5162306219378829', expiryMonth: '05', expiryYear: '2028', ccv: '318' };
      paymentBody.creditCardHolderInfo = { name: 'Teste Integração', email: user.email || 'teste@exemplo.com', cpfCnpj: '24971563792', postalCode: '89223005', addressNumber: '277', phone: '4738010919' };
      paymentBody.remoteIp = '127.0.0.1';
    }
    const paymentResponse = await fetch(`${host}/v3/payments`, { method: 'POST', headers, body: JSON.stringify(paymentBody), signal: AbortSignal.timeout(method === 'card' ? 60000 : 15000) });
    const paymentRaw: any = await paymentResponse.json().catch(() => ({}));
    if (!paymentResponse.ok) {
      const cause = Array.isArray(paymentRaw?.errors) ? paymentRaw.errors.map((e: any) => e?.description).filter(Boolean).join('; ') : paymentRaw?.message || '';
      void logger.warn('admin.payment_test.rejected', { provider, method, status: paymentResponse.status, cause });
      return NextResponse.json({ error: `Asaas recusou a cobrança de teste (${method}): ${cause || `HTTP ${paymentResponse.status}`}.` }, { status: PROVIDER_FAILURE_STATUS });
    }
    let pix: { qrCodeBase64: string; payload: string } | null = null;
    if (method === 'pix' && paymentRaw?.id) {
      const qrResponse = await fetch(`${host}/v3/payments/${paymentRaw.id}/pixQrCode`, { headers: { access_token: token }, signal: AbortSignal.timeout(15000) });
      const qr: any = await qrResponse.json().catch(() => ({}));
      if (qrResponse.ok) pix = { qrCodeBase64: String(qr?.encodedImage || ''), payload: String(qr?.payload || '') };
    }
    void logger.info('admin.payment_test.created', { provider, method, paymentId: paymentRaw?.id, status: paymentRaw?.status });
    return NextResponse.json({ data: {
      provider, environment: config.environment, method,
      paymentId: paymentRaw?.id || '', status: paymentRaw?.status || '',
      invoiceUrl: paymentRaw?.invoiceUrl || '', bankSlipUrl: paymentRaw?.bankSlipUrl || '',
      pix,
    } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Falha de conexão com o provedor.' }, { status: PROVIDER_FAILURE_STATUS });
  }
}
