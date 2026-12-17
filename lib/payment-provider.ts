import { prisma } from '@/lib/prisma';
import { decryptSmtpPassword, encryptSmtpPassword } from '@/lib/smtp-settings';
import { logger } from '@/lib/logger';
import { normalizeDigits } from '@/lib/auth';

export type PaymentProvider = 'mercadopago' | 'asaas' | 'none';
export type PaymentEnvironment = 'sandbox' | 'production';
export type NormalizedPaymentStatus = 'PENDING' | 'APPROVED' | 'AUTHORIZED' | 'IN_PROCESS' | 'REJECTED' | 'CANCELLED' | 'REFUNDED' | 'CHARGEBACK' | 'EXPIRED';
export type PaymentMethodId = 'card' | 'pix' | 'boleto';

const KEY = 'payment.providers';

/**
 * A API do Mercado Pago é única para produção e homologação: em sandbox o acesso usa
 * a mesma base, mas com credenciais e dados de teste. Trocar de host quebraria a
 * Orders API, que não é servida em `sandbox.mercadopago.com`. A diferença de ambiente
 * aparece apenas nos pontos de checkout retornados (`init_point` vs `sandbox_init_point`).
 */
const MP_API_HOST = 'https://api.mercadopago.com';

function mpHost(_environment: PaymentEnvironment) {
  return MP_API_HOST;
}

/** Base da API do Asaas: sandbox e produção usam hosts diferentes. */
export function asaasHost(environment: PaymentEnvironment) {
  return environment === 'sandbox' ? 'https://api-sandbox.asaas.com' : 'https://api.asaas.com';
}

function decryptSecret(value: unknown) {
  if (typeof value !== 'string' || !value) return '';
  try {
    return decryptSmtpPassword(value);
  } catch (error) {
    void logger.error('payment.secret.decrypt_failed', { message: error instanceof Error ? error.message : 'erro' });
    return '';
  }
}

/** Sem `SMTP_ENCRYPTION_KEY` não dá para cifrar; nesse caso o segredo fica legível no banco. */
function encryptSecret(value: string) {
  if (!value) return '';
  try {
    return encryptSmtpPassword(value);
  } catch (error) {
    void logger.error('payment.secret.encrypt_failed', { message: error instanceof Error ? error.message : 'erro' });
    return value;
  }
}

export async function getPaymentConfiguration() {
  const row = await prisma.setting.findUnique({ where: { key: KEY } });
  const value = row?.value as Record<string, any> | undefined;
  return {
    activeProvider: (value?.activeProvider || 'none') as PaymentProvider,
    environment: (value?.environment || 'sandbox') as PaymentEnvironment,
    mercadopago: {
      accessToken: decryptSecret(value?.mercadopago?.accessToken),
      publicKey: value?.mercadopago?.publicKey || '',
      webhookSecret: decryptSecret(value?.mercadopago?.webhookSecret),
      methods: {
        // Cartão só na página hospedada do Asaas: o site não coleta dados de cartão.
        card: false,
        pix: value?.mercadopago?.methods?.pix !== false,
        boleto: value?.mercadopago?.methods?.boleto !== false,
      },
    },
    asaas: {
      apiKey: decryptSecret(value?.asaas?.apiKey),
      webhookToken: decryptSecret(value?.asaas?.webhookToken),
      methods: {
        card: value?.asaas?.methods?.card !== false,
        pix: value?.asaas?.methods?.pix !== false,
        boleto: value?.asaas?.methods?.boleto !== false,
      },
    },
    lastTestedAt: value?.lastTestedAt || null,
  };
}

export async function savePaymentConfiguration(input: any) {
  const current = await getPaymentConfiguration();
  const value = {
    activeProvider: input.activeProvider,
    environment: input.environment,
    mercadopago: {
      accessToken: input.mercadopago?.accessToken ? encryptSecret(input.mercadopago.accessToken) : current.mercadopago.accessToken ? encryptSecret(current.mercadopago.accessToken) : '',
      publicKey: input.mercadopago?.publicKey || current.mercadopago.publicKey,
      webhookSecret: input.mercadopago?.webhookSecret ? encryptSecret(input.mercadopago.webhookSecret) : current.mercadopago.webhookSecret ? encryptSecret(current.mercadopago.webhookSecret) : '',
      methods: input.mercadopago?.methods || current.mercadopago.methods,
    },
    asaas: {
      apiKey: input.asaas?.apiKey ? encryptSecret(input.asaas.apiKey) : current.asaas.apiKey ? encryptSecret(current.asaas.apiKey) : '',
      webhookToken: input.asaas?.webhookToken ? encryptSecret(input.asaas.webhookToken) : current.asaas.webhookToken ? encryptSecret(current.asaas.webhookToken) : '',
      methods: input.asaas?.methods || current.asaas.methods,
    },
    lastTestedAt: current.lastTestedAt,
  };
  await prisma.setting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
}

/** Persiste o instante do último teste bem-sucedido de conexão. */
export async function savePaymentLastTestedAt(testedAt: string) {
  const row = await prisma.setting.findUnique({ where: { key: KEY } });
  const value = (row?.value as Record<string, any> | undefined) || {};
  await prisma.setting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: { ...value, lastTestedAt: testedAt } },
    update: { value: { ...value, lastTestedAt: testedAt } },
  });
}

export async function getPublicPaymentConfiguration() {
  const config = await getPaymentConfiguration();
  return {
    activeProvider: config.activeProvider,
    environment: config.environment,
    mercadopago: {
      configured: Boolean(config.mercadopago.accessToken),
      publicKey: config.mercadopago.publicKey,
      webhookConfigured: Boolean(config.mercadopago.webhookSecret),
      methods: config.mercadopago.methods,
    },
    asaas: {
      configured: Boolean(config.asaas.apiKey),
      webhookConfigured: Boolean(config.asaas.webhookToken),
      methods: config.asaas.methods,
    },
    lastTestedAt: config.lastTestedAt,
  };
}

export async function getMercadoPagoPublicKey() {
  const config = await getPaymentConfiguration();
  if (config.activeProvider !== 'mercadopago') throw new Error('PAYMENT_PROVIDER_NOT_CONFIGURED');
  if (!config.mercadopago.publicKey) throw new Error('PAYMENT_PROVIDER_NOT_CONFIGURED');
  return config.mercadopago.publicKey;
}

/** Verifica se o método está habilitado na configuração ativa do provedor. */
export async function isPaymentMethodEnabled(method: PaymentMethodId) {
  const config = await getPaymentConfiguration();
  if (config.activeProvider === 'mercadopago') return config.mercadopago.methods[method] === true;
  if (config.activeProvider === 'asaas') return config.asaas.methods[method] === true;
  return false;
}

function extractProviderCause(rawResponse: any) {
  // Asaas devolve `errors: [{ code, description }]`.
  if (Array.isArray(rawResponse?.errors)) { const text = (rawResponse.errors as any[]).map(item => item?.description || item?.code).filter(Boolean).join('; '); if (text) return text; }
  if (Array.isArray(rawResponse?.cause)) return (rawResponse.cause as any[]).map(item => item?.description || item?.code).filter(Boolean).join('; ');
  if (typeof rawResponse?.cause === 'string' && rawResponse.cause) return rawResponse.cause;
  if (typeof rawResponse?.error === 'string' && rawResponse.error) return rawResponse.error;
  return rawResponse?.message || '';
}

/**
 * Lê o corpo da resposta do provedor preservando o texto bruto.
 *
 * O `response.json()` engolia o corpo quando a resposta não era JSON (proxy,
 * WAF, página de erro), e o motivo da recusa se perdia — o log dizia apenas
 * "sem detalhe". Guardar o texto permite mostrar a resposta real do Mercado Pago.
 */
async function readProviderBody(response: Response) {
  const text = await response.text().catch(() => '');
  if (!text) return { raw: {} as any, text };
  try {
    return { raw: JSON.parse(text), text };
  } catch {
    return { raw: { message: text.slice(0, 300) }, text };
  }
}

/**
 * O Mercado Pago devolve os dados do Pix e do boleto em `point_of_interaction.transaction_data`.
 * Na Orders API (`/v1/orders`) esse bloco fica dentro de `transactions.payments[]`, cada
 * pagamento com o seu próprio `payment_method`. No Checkout Pro e na API clássica de
 * pagamentos (`/v1/payments`) a estrutura vem na raiz, então as duas formas são aceitas.
 */
function extractQrCode(rawResponse: any) {
  const payments: any[] = Array.isArray(rawResponse?.transactions?.payments) ? rawResponse.transactions.payments : [];
  const candidates = [
    ...payments.flatMap((payment: any) => [
      payment?.payment_method?.point_of_interaction?.transaction_data,
      payment?.payment_method?.transaction_data,
      payment?.point_of_interaction?.transaction_data,
      payment?.transaction_details,
      payment,
    ]),
    rawResponse?.point_of_interaction?.transaction_data,
    rawResponse?.payment_method?.point_of_interaction?.transaction_data,
    rawResponse?.payment_method?.transaction_data,
    rawResponse?.transaction_details,
    rawResponse?.transaction_details?.external_resource_url ? { ticket_url: rawResponse.transaction_details.external_resource_url } : null,
    rawResponse?.ticket_url ? { ticket_url: rawResponse.ticket_url } : null,
  ].filter(Boolean) as any[];
  for (const candidate of candidates) {
    const qrCode = candidate.qr_code || candidate.qrCode || '';
    const qrCodeBase64 = candidate.qr_code_base64 || candidate.qrCodeBase64 || '';
    const ticketUrl = candidate.ticket_url || candidate.ticketUrl || candidate.external_resource_url || '';
    if (qrCode || qrCodeBase64 || ticketUrl) return { qrCode, qrCodeBase64, ticketUrl };
  }
  // Busca recursiva: o link do boleto pode vir em caminhos diferentes conforme a conta.
  const found = findDeepPaymentLink(rawResponse);
  if (found) return found;
  return { qrCode: '', qrCodeBase64: '', ticketUrl: '' };
}

/** Busca em qualquer profundidade por qr_code / ticket_url / external_resource_url. */
function findDeepPaymentLink(value: unknown, depth = 0): { qrCode: string; qrCodeBase64: string; ticketUrl: string } | null {
  if (depth > 8 || value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    for (const item of value) { const f = findDeepPaymentLink(item, depth + 1); if (f) return f; }
    return null;
  }
  if (typeof value !== 'object') return null;
  const rec = value as Record<string, unknown>;
  const qrCode = String(rec.qr_code || rec.qrCode || '');
  const qrCodeBase64 = String(rec.qr_code_base64 || rec.qrCodeBase64 || '');
  const ticketUrl = String(rec.ticket_url || rec.ticketUrl || rec.external_resource_url || '');
  if (qrCode || qrCodeBase64 || ticketUrl) return { qrCode, qrCodeBase64, ticketUrl };
  for (const v of Object.values(rec)) { const f = findDeepPaymentLink(v, depth + 1); if (f) return f; }
  return null;
}

/** O id do pagamento é o identificador que o webhook do Mercado Pago notifica (`data.id`). */
function extractProviderPaymentId(rawResponse: any, orderExternalId: string) {
  const transactions = rawResponse?.transactions?.payments;
  if (Array.isArray(transactions) && transactions.length > 0 && typeof transactions[0]?.id === 'string' && transactions[0].id) {
    return transactions[0].id;
  }
  if (typeof rawResponse?.payment?.id === 'string' && rawResponse.payment.id) return rawResponse.payment.id;
  if (typeof rawResponse?.id === 'string' && rawResponse.id) return rawResponse.id;
  return orderExternalId;
}

/**
 * Normaliza o status do provedor. Centralizado aqui para que criação de pagamento e
 * processamento de webhook nunca voltem a divergir.
 */
export function normalizeProviderStatus(raw: any): NormalizedPaymentStatus {
  const status = String(raw?.status || '').toLowerCase();
  if (status === 'processed' || status === 'accredited' || status === 'approved' || status === 'confirmed') return 'APPROVED';
  if (status === 'authorized') return 'AUTHORIZED';
  if (status === 'in_process' || status === 'pending' || status === 'authorized_pending') return 'IN_PROCESS';
  if (status === 'rejected' || status === 'failed' || status === 'error') return 'REJECTED';
  if (status === 'cancelled') return 'CANCELLED';
  if (status === 'refunded' || status === 'refund_requested' || status === 'charged_back_refunded') return 'REFUNDED';
  if (status === 'charged_back') return 'CHARGEBACK';
  if (status === 'expired') return 'EXPIRED';
  return 'PENDING';
}

/**
 * Status de uma cobrança do Asaas. `RECEIVED` é dinheiro disponível na conta e é
 * o único status final de um Pix pago (ele não passa por `CONFIRMED`); boleto e
 * cartão passam por `CONFIRMED` antes. Os dois significam pedido pago.
 */
export function asaasPaymentStatus(raw: any): NormalizedPaymentStatus {
  if (raw?.deleted === true) return 'CANCELLED';
  const status = String(raw?.status || '').toUpperCase();
  if (['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH'].includes(status)) return 'APPROVED';
  if (['REFUNDED', 'REFUND_REQUESTED'].includes(status)) return 'REFUNDED';
  if (['OVERDUE', 'DELETED'].includes(status)) return 'CANCELLED';
  return 'PENDING';
}

export type OfflinePaymentInput = {
  paymentMethodId: 'pix' | 'bolbradesco';
  payerEmail: string;
  payerFirstName: string;
  payerLastName: string;
  payerIdentification: { type: string; number: string };
  notificationUrl?: string;
};

export async function createOfflinePayment(orderId: string, input: OfflinePaymentInput) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { product: true, customer: true } });
  if (!order) { void logger.error('payment.offline.order_not_found', { orderId }); throw new Error('ORDER_NOT_FOUND'); }
  if (order.status !== 'PENDING' || order.isBonus) { void logger.error('payment.offline.order_not_payable', { orderId, status: order.status, isBonus: order.isBonus }); throw new Error('ORDER_NOT_PAYABLE'); }
  const config = await getPaymentConfiguration();
  if (config.activeProvider !== 'mercadopago' || !config.mercadopago.accessToken) { void logger.error('payment.offline.provider_not_configured', { orderId, activeProvider: config.activeProvider, hasAccessToken: Boolean(config.mercadopago.accessToken) }); throw new Error('PAYMENT_PROVIDER_NOT_CONFIGURED'); }
  const enabled = input.paymentMethodId === 'pix' ? config.mercadopago.methods.pix : config.mercadopago.methods.boleto;
  if (!enabled) { void logger.error('payment.offline.method_disabled', { orderId, method: input.paymentMethodId }); throw new Error('PAYMENT_METHOD_DISABLED'); }
  // Igual ao cartão: a chave carrega o método para que Pix e boleto gerem
  // transações distintas do mesmo pedido.
  const idempotencyKey = `order:${order.id}:${input.paymentMethodId}`;
  const amount = order.totalCents ?? order.amountCents;
  if (!Number.isFinite(amount) || amount <= 0) { void logger.error('payment.offline.invalid_amount', { orderId, amount }); throw new Error('ORDER_INVALID_AMOUNT'); }
  const absoluteAmount = (amount / 100).toFixed(2);
  // O Mercado Pago exige o e-mail do pagador; sem ele a cobrança é recusada.
  const payerEmail = (input.payerEmail || order.customer?.email || '').trim();
  if (!payerEmail) { void logger.error('payment.offline.missing_payer_email', { orderId }); throw new Error('PAYER_EMAIL_REQUIRED'); }
  const isPix = input.paymentMethodId === 'pix';
  let response: Response;
  try {
    response = await fetch(`${mpHost(config.environment)}/v1/orders`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.mercadopago.accessToken}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': idempotencyKey },
      body: JSON.stringify({
        type: 'online',
        processing_mode: 'automatic',
        total_amount: absoluteAmount,
        external_reference: order.id,
        transactions: {
          payments: [{
            amount: absoluteAmount,
            payment_method: {
              id: input.paymentMethodId,
              type: isPix ? 'bank_transfer' : 'ticket',
            },
          }],
        },
        payer: { email: payerEmail, first_name: input.payerFirstName, last_name: input.payerLastName, identification: input.payerIdentification, address: { zip_code: (order.customer?.postalCode || "").replace(/\D/g,""), street_name: order.customer?.street || "", street_number: order.customer?.number || "", neighborhood: order.customer?.neighborhood || "", city: order.customer?.city || "", state: order.customer?.state || "" } },
        // A Orders API não aceita notification_url no topo do payload; o campo correto é config.online.callback_url.
        ...(input.notificationUrl ? { config: { online: { callback_url: input.notificationUrl } } } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
  } catch (fetchError) {
    const name = fetchError instanceof Error ? fetchError.name : '';
    const message = fetchError instanceof Error ? fetchError.message : '';
    if (name === 'TimeoutError' || /timeout|abort/i.test(message)) {
      void logger.error('payment.offline.timeout', { orderId, method: input.paymentMethodId });
      throw new Error('MP_TIMEOUT');
    }
    void logger.error('payment.offline.network_error', { name, message: message.slice(0, 200), method: input.paymentMethodId, orderId });
    throw new Error('MP_UNREACHABLE');
  }
  const { raw: rawResponse, text: rawText } = await readProviderBody(response);
  if (!response.ok) {
    const cause = extractProviderCause(rawResponse);
    void logger.error('payment.offline.provider_rejected', { httpStatus: response.status, method: input.paymentMethodId, orderId, cause: cause || 'sem detalhe', body: rawText.slice(0, 400) });
    // A Orders API recusa com 402 em algumas contas/regiões na criação de Pix e
    // boleto. A API clássica de pagamentos é estável para esses dois métodos,
    // então tentamos por ela antes de desistir.
    if (response.status === 402) {
      const fallback = await createOfflinePaymentViaPaymentsApi(config, order, input, absoluteAmount, orderId, payerEmail);
      if (fallback) return fallback;
    }
    throw new Error(cause ? `MP_ERROR: ${cause}` : 'PAYMENT_PROVIDER_ERROR');
  }
  const orderExternalId = String((rawResponse as any).id || '');
  if (!orderExternalId) { void logger.error('payment.offline.missing_external_id', { orderId, method: input.paymentMethodId, httpStatus: response.status }); throw new Error('PAYMENT_PROVIDER_INVALID_RESPONSE'); }
  const paymentRaw = (rawResponse as any).transactions?.payments?.[0];
  const status = normalizeProviderStatus(paymentRaw);
  const externalId = extractProviderPaymentId(rawResponse, orderExternalId);
  const payment = await prisma.payment.upsert({ where: { idempotencyKey }, create: { orderId, provider: 'mercadopago', externalId, providerOrderId: orderExternalId, method: input.paymentMethodId, status, amountCents: amount, idempotencyKey, rawResponse }, update: { externalId, providerOrderId: orderExternalId, method: input.paymentMethodId, status, rawResponse } });
  void logger.info('payment.offline.created', { orderId, method: input.paymentMethodId, providerOrderId: orderExternalId, providerPaymentId: externalId, status, sendWebhook: Boolean(input.notificationUrl) });
  // A Orders API nem sempre devolve o QR Code do Pix ou o link do boleto no corpo da order.
  // Quando falta, o dado vem no recurso de pagamento correspondente.
  let offlineDetails = extractQrCode(rawResponse);
  if (!offlineDetails.qrCode && !offlineDetails.qrCodeBase64 && !offlineDetails.ticketUrl) {
    offlineDetails = await fetchOfflinePaymentDetails(config.environment, config.mercadopago.accessToken, externalId, orderExternalId);
  }
  if (!offlineDetails.qrCode && !offlineDetails.qrCodeBase64 && !offlineDetails.ticketUrl) {
    // A cobrança existe no Mercado Pago mesmo sem o link no corpo da resposta.
    // Em vez de estourar (o que fez o navegador mostrar "Falha de rede" e deixou
    // um boleto órfão), devolvemos os IDs para o admin localizar no painel MP.
    void logger.warn('payment.offline.details_empty', { orderId, method: input.paymentMethodId, providerOrderId: orderExternalId, externalId, status });
    return { payment, status, ...offlineDetails, providerOrderId: orderExternalId, externalId, warning: isPix ? 'QR Code não retornado pelo Mercado Pago. Verifique a chave Pix.' : 'Link do boleto não retornado. Localize o pagamento pelo ID no painel do Mercado Pago.' };
  }
  return { payment, status, ...offlineDetails, providerOrderId: orderExternalId, externalId };
}

/**
 * Plano B para Pix e boleto: a API clássica de pagamentos (`/v1/payments`).
 *
 * A Orders API recusa a criação da order com HTTP 402 em algumas contas. A API
 * clássica é a rota estável para esses dois métodos e devolve o QR Code do Pix
 * e o link do boleto direto na resposta. Se também falhar, o erro original da
 * Orders API é que vale — é ele que descreve o motivo da recusa.
 */
async function createOfflinePaymentViaPaymentsApi(
  config: { environment: PaymentEnvironment; mercadopago: { accessToken: string } },
  order: { id: string; customer?: { postalCode?: string | null; street?: string | null; number?: string | null; neighborhood?: string | null; city?: string | null; state?: string | null } | null },
  input: OfflinePaymentInput,
  absoluteAmount: string,
  orderId: string,
  payerEmail: string,
) {
  const idempotencyKey = `order:${order.id}:${input.paymentMethodId}:payments-api`;
  const isPix = input.paymentMethodId === 'pix';
  const body = isPix
    ? {
      payment_method_id: 'pix',
      transaction_amount: Number(absoluteAmount),
      description: `Pedido ${order.id.slice(-8).toUpperCase()}`,
      external_reference: order.id,
      payer: { email: payerEmail, first_name: input.payerFirstName, last_name: input.payerLastName, identification: input.payerIdentification, address: { zip_code: (order.customer?.postalCode || "").replace(/\D/g,""), street_name: order.customer?.street || "", street_number: order.customer?.number || "", neighborhood: order.customer?.neighborhood || "", city: order.customer?.city || "", state: order.customer?.state || "" } },
      ...(input.notificationUrl ? { notification_url: input.notificationUrl } : {}),
    }
    : {
      payment_method_id: 'bolbradesco',
      transaction_amount: Number(absoluteAmount),
      description: `Pedido ${order.id.slice(-8).toUpperCase()}`,
      external_reference: order.id,
      payer: { email: payerEmail, first_name: input.payerFirstName, last_name: input.payerLastName, identification: input.payerIdentification, address: { zip_code: (order.customer?.postalCode || "").replace(/\D/g,""), street_name: order.customer?.street || "", street_number: order.customer?.number || "", neighborhood: order.customer?.neighborhood || "", city: order.customer?.city || "", state: order.customer?.state || "" } },
      ...(input.notificationUrl ? { notification_url: input.notificationUrl } : {}),
    };
  let response: Response;
  try {
    response = await fetch(`${mpHost(config.environment)}/v1/payments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.mercadopago.accessToken}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': idempotencyKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
  } catch (fetchError) {
    void logger.warn('payment.offline.fallback_network_error', { orderId, method: input.paymentMethodId, message: fetchError instanceof Error ? fetchError.message : 'erro' });
    return null;
  }
  const { raw, text } = await readProviderBody(response);
  if (!response.ok) {
    void logger.error('payment.offline.fallback_rejected', { httpStatus: response.status, method: input.paymentMethodId, orderId, body: text.slice(0, 400) });
    // Pix sem chave cadastrada na conta recebedora (cause 13253): nenhuma
    // repetição vai gerar QR, então o erro precisa dizer isso em vez de 402.
    if (isPix && /13253|without key enabled for QR/i.test(text)) {
      void logger.error('payment.offline.pix_key_missing', { orderId });
      throw new Error('MP_PIX_KEY_MISSING');
    }
    return null;
  }
  const externalId = String(raw?.id || '');
  if (!externalId) { void logger.error('payment.offline.fallback_missing_id', { orderId, method: input.paymentMethodId }); return null; }
  const status = normalizeProviderStatus(raw);
  const details = extractQrCode(raw);
  if (isPix && !details.qrCode && !details.qrCodeBase64) {
    void logger.error('payment.offline.fallback_pix_empty', { orderId, providerPaymentId: externalId });
    throw new Error('MP_PIX_KEY_MISSING');
  }
  const payment = await prisma.payment.upsert({
    where: { idempotencyKey },
    create: { orderId, provider: 'mercadopago', externalId, providerOrderId: null, method: input.paymentMethodId, status, amountCents: Math.round(Number(absoluteAmount) * 100), idempotencyKey, rawResponse: raw },
    update: { externalId, method: input.paymentMethodId, status, rawResponse: raw },
  });
  void logger.info('payment.offline.fallback_created', { orderId, method: input.paymentMethodId, providerPaymentId: externalId, status, hasQrCode: Boolean(details.qrCode || details.qrCodeBase64), hasTicket: Boolean(details.ticketUrl) });
  return { payment, status, ...details };
}

const OFFLINE_DETAILS_ATTEMPTS = 4;
const OFFLINE_DETAILS_DELAY_MS = 1200;
// Orçamento total da busca: com o QR assíncrono o Pix costuma aparecer em 2-3s,
// mas a rota não pode ficar pendurada esperando por isso.
const OFFLINE_DETAILS_BUDGET_MS = 4500;

/**
 * Busca o QR Code do Pix / o link do boleto no recurso de pagamento do Mercado Pago.
 *
 * O Pix é gerado de forma assíncrona: a order é aceita e o QR Code só aparece
 * alguns segundos depois no recurso de pagamento. Por isso a busca é repetida
 * algumas vezes antes de concluir que o dado realmente não existe.
 */
async function fetchOfflinePaymentDetails(environment: PaymentEnvironment, accessToken: string, paymentId: string, providerOrderId: string) {
  const headers = { Authorization: `Bearer ${accessToken}` };
  const deadline = Date.now() + OFFLINE_DETAILS_BUDGET_MS;
  const remaining = () => deadline - Date.now();
  const timeout = () => AbortSignal.timeout(Math.max(1000, Math.min(4000, remaining())));
  for (let attempt = 0; attempt < OFFLINE_DETAILS_ATTEMPTS; attempt++) {
    if (attempt > 0) {
      if (remaining() <= OFFLINE_DETAILS_DELAY_MS) break;
      await new Promise(resolve => setTimeout(resolve, OFFLINE_DETAILS_DELAY_MS));
    }
    if (remaining() <= 0) break;
    try {
      const paymentResponse = await fetch(`${mpHost(environment)}/v1/payments/${encodeURIComponent(paymentId)}`, { headers, signal: timeout() });
      if (paymentResponse.ok) {
        const details = extractQrCode(await paymentResponse.json());
        if (details.qrCode || details.qrCodeBase64 || details.ticketUrl) return details;
      }
    } catch (error) {
      void logger.warn('payment.offline.details_fetch_failed', { paymentId, attempt, message: error instanceof Error ? error.message : 'erro' });
    }
    if (remaining() <= 0) break;
    try {
      const orderResponse = await fetch(`${mpHost(environment)}/v1/orders/${encodeURIComponent(providerOrderId)}`, { headers, signal: timeout() });
      if (orderResponse.ok) {
        const details = extractQrCode(await orderResponse.json());
        if (details.qrCode || details.qrCodeBase64 || details.ticketUrl) return details;
      }
    } catch (error) {
      void logger.warn('payment.offline.order_details_fetch_failed', { providerOrderId, attempt, message: error instanceof Error ? error.message : 'erro' });
    }
  }
  void logger.warn('payment.offline.no_qr_or_ticket', { paymentId, providerOrderId });
  return { qrCode: '', qrCodeBase64: '', ticketUrl: '' };
}

function asaasHeaders(apiKey: string) {
  return { access_token: apiKey, 'Content-Type': 'application/json' };
}

async function asaasRequest(host: string, apiKey: string, path: string, init: { method?: string; body?: unknown } = {}) {
  let response: Response;
  try {
    response = await fetch(`${host}${path}`, {
      method: init.method || 'GET',
      headers: asaasHeaders(apiKey),
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(15000),
    });
  } catch (fetchError) {
    const name = fetchError instanceof Error ? fetchError.name : '';
    const message = fetchError instanceof Error ? fetchError.message : '';
    void logger.error('asaas.network_error', { path, name, message: message.slice(0, 200) });
    throw new Error(name === 'TimeoutError' || /timeout|abort/i.test(message) ? 'ASAAS_TIMEOUT' : 'ASAAS_UNREACHABLE');
  }
  const text = await response.text().catch(() => '');
  let raw: any = {};
  try { raw = text ? JSON.parse(text) : {}; } catch { raw = {}; }
  if (!response.ok) {
    const cause = extractProviderCause(raw);
    void logger.error('asaas.request_rejected', { path, httpStatus: response.status, cause: cause || 'sem detalhe', body: text.slice(0, 300) });
    const codes = Array.isArray(raw?.errors) ? raw.errors.map((item: any) => String(item?.code || '')) : [];
    throw Object.assign(new Error(cause ? `ASAAS_ERROR: ${cause}` : 'PAYMENT_PROVIDER_ERROR'), { codes });
  }
  return raw;
}

/** Reutiliza o cliente no Asaas (`cus_…`) salvando o id no Customer local. */
async function ensureAsaasCustomer(host: string, apiKey: string, customer: { id: string; name: string | null; email: string; cpf: string | null; phone: string | null; postalCode: string | null; street: string | null; number: string | null; complement: string | null; neighborhood: string | null; city: string | null; state: string | null; providerCustomerId: string | null }) {
  if (customer.providerCustomerId) return customer.providerCustomerId;
  const cpf = normalizeDigits(customer.cpf || '');
  if (!cpf) throw new Error('CUSTOMER_DOCUMENT_REQUIRED');
  const nameParts = (customer.name || customer.email.split('@')[0] || 'Cliente').trim().split(/\s+/);
  const raw = await asaasRequest(host, apiKey, '/v3/customers', {
    method: 'POST',
    body: {
      name: customer.name || nameParts.join(' ') || 'Cliente',
      cpfCnpj: cpf,
      email: customer.email,
      phone: normalizeDigits(customer.phone || '') || undefined,
      postalCode: normalizeDigits(customer.postalCode || '') || undefined,
      address: customer.street || undefined,
      addressNumber: customer.number || undefined,
      complement: customer.complement || undefined,
      province: customer.neighborhood || undefined,
      externalReference: customer.id,
    },
  });
  const providerCustomerId = String(raw?.id || '');
  if (!providerCustomerId) throw new Error('PAYMENT_PROVIDER_INVALID_RESPONSE');
  await prisma.customer.update({ where: { id: customer.id }, data: { providerCustomerId } });
  return providerCustomerId;
}

function asaasDueDate() {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 3);
  return date.toISOString().slice(0, 10);
}

const ASAAS_BILLING_TYPE = { pix: 'PIX', boleto: 'BOLETO', card: 'CREDIT_CARD' } as const;

/** Chave única por pedido: trocar de método atualiza a mesma cobrança. */
export const asaasHostedKey = (orderId: string) => `order:${orderId}:asaas:hosted`;

/** Só redireciona o cliente para páginas do próprio Asaas, por HTTPS. */
export function isAsaasUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && (url.hostname === 'asaas.com' || url.hostname.endsWith('.asaas.com'));
  } catch { return false; }
}

/**
 * O Asaas devolve bandeira e últimos dígitos do cartão junto com a cobrança.
 * Nada disso é guardado no nosso banco.
 */
export function withoutCardData(raw: any) {
  if (!raw || typeof raw !== 'object') return raw;
  const { creditCard: _creditCard, creditCardToken: _token, creditCardHolderInfo: _holder, ...rest } = raw;
  return rest;
}

/**
 * Cria (ou reaproveita) a cobrança do pedido no Asaas e devolve a fatura
 * hospedada, onde o cliente paga. O site nunca recebe dados de cartão.
 *
 * Há uma cobrança por pedido. Se o cliente volta e escolhe outra forma de
 * pagamento, a mesma cobrança é atualizada, para ele não pagar duas vezes.
 */
export async function createAsaasHostedCharge(orderId: string, method: PaymentMethodId, successUrl: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { product: true, customer: true } });
  if (!order) throw new Error('ORDER_NOT_FOUND');
  if (order.status === 'PAID' || order.status === 'COMPLETED') throw new Error('ORDER_ALREADY_PAID');
  if (order.status !== 'PENDING' || order.isBonus || !order.customer) { void logger.error('payment.asaas.order_not_payable', { orderId, status: order.status, isBonus: order.isBonus }); throw new Error('ORDER_NOT_PAYABLE'); }
  const config = await getPaymentConfiguration();
  if (config.activeProvider !== 'asaas' || !config.asaas.apiKey) { void logger.error('payment.asaas.provider_not_configured', { orderId, activeProvider: config.activeProvider }); throw new Error('PAYMENT_PROVIDER_NOT_CONFIGURED'); }
  if (!config.asaas.methods[method]) { void logger.error('payment.asaas.method_disabled', { orderId, method }); throw new Error('PAYMENT_METHOD_DISABLED'); }
  const amount = order.totalCents ?? order.amountCents;
  if (!Number.isFinite(amount) || amount <= 0) { void logger.error('payment.asaas.invalid_amount', { orderId, amount }); throw new Error('ORDER_INVALID_AMOUNT'); }

  const host = asaasHost(config.environment);
  const apiKey = config.asaas.apiKey;
  const customer = order.customer;
  let providerCustomerId = await ensureAsaasCustomer(host, apiKey, customer);
  const idempotencyKey = asaasHostedKey(order.id);
  const existing = await prisma.payment.findUnique({ where: { idempotencyKey } });
  const previous = (existing?.rawResponse || {}) as any;
  const today = new Date().toISOString().slice(0, 10);
  const open = Boolean(existing?.externalId && existing.checkoutUrl && existing.status === 'PENDING' && previous.customer === providerCustomerId);

  if (open && existing && existing.method === method && existing.amountCents === amount && String(previous.dueDate || '') >= today) {
    void logger.info('payment.asaas.reused', { orderId, paymentId: existing.id, method });
    return { payment: existing, created: false, callbackRejected: '' };
  }

  const body: Record<string, unknown> = {
    billingType: ASAAS_BILLING_TYPE[method],
    value: Number((amount / 100).toFixed(2)),
    dueDate: asaasDueDate(),
    description: `${order.product.name} - ${order.plate} (pedido ${order.id.slice(-8).toUpperCase()})`,
    externalReference: order.id,
    callback: { successUrl, autoRedirect: true },
  };
  let callbackRejected = '';
  // O Asaas só aceita successUrl do domínio cadastrado na conta. Se recusar, a
  // venda segue sem a volta automática e o motivo fica no histórico do pedido.
  const send = async (path: string, httpMethod: 'POST' | 'PUT', payload: Record<string, unknown>) => {
    try {
      return await asaasRequest(host, apiKey, path, { method: httpMethod, body: payload });
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const codes: string[] = (error as any)?.codes || [];
      if (!message.startsWith('ASAAS_ERROR: ') || !/callback|successurl|redirec|dom[ií]nio/i.test(`${message} ${codes.join(' ')}`)) throw error;
      callbackRejected = message.slice(13);
      void logger.warn('payment.asaas.callback_rejected', { orderId, cause: callbackRejected });
      const { callback: _callback, ...withoutCallback } = payload;
      return asaasRequest(host, apiKey, path, { method: httpMethod, body: withoutCallback });
    }
  };

  let raw: any = null;
  if (open && existing?.externalId) {
    const path = `/v3/payments/${encodeURIComponent(existing.externalId)}`;
    try {
      raw = await send(path, 'PUT', body);
    } catch (error) {
      // A cobrança pode ter sido paga ou removida enquanto o cliente voltava.
      const current = await asaasRequest(host, apiKey, path).catch(() => null);
      const status = current ? asaasPaymentStatus(current) : 'PENDING';
      if (status === 'APPROVED') throw new Error('ORDER_ALREADY_PAID');
      if (!current || status === 'PENDING') throw error;
    }
  }
  const replaced = raw ? '' : existing?.externalId || '';
  if (!raw) {
    try {
      raw = await send('/v3/payments', 'POST', { ...body, customer: providerCustomerId });
    } catch (error) {
      // O id salvo pode ser de outra conta ou ambiente (sandbox -> produção):
      // recria o cliente e tenta uma única vez. Nada foi cobrado na recusa.
      if (!customer.providerCustomerId || !(error as any)?.codes?.includes('invalid_customer')) throw error;
      void logger.warn('payment.asaas.customer_recreated', { orderId });
      providerCustomerId = await ensureAsaasCustomer(host, apiKey, { ...customer, providerCustomerId: null });
      raw = await send('/v3/payments', 'POST', { ...body, customer: providerCustomerId });
    }
  }
  const externalId = String(raw?.id || '');
  const checkoutUrl = String(raw?.invoiceUrl || '');
  if (!externalId || !isAsaasUrl(checkoutUrl)) { void logger.error('payment.asaas.invalid_response', { orderId, hasId: Boolean(externalId), hasUrl: Boolean(checkoutUrl) }); throw new Error('PAYMENT_PROVIDER_INVALID_RESPONSE'); }

  // O status fica sempre PENDING aqui: quem confirma o pagamento é o webhook.
  const data = { externalId, method, status: 'PENDING' as const, amountCents: amount, checkoutUrl, rawResponse: withoutCardData(raw) };
  const payment = await prisma.payment.upsert({ where: { idempotencyKey }, create: { orderId, provider: 'asaas', idempotencyKey, ...data }, update: data });
  if (replaced && replaced !== externalId && existing?.status === 'PENDING') {
    // Remove a cobrança antiga só depois de salvar a nova (ver findPayment).
    await asaasRequest(host, apiKey, `/v3/payments/${encodeURIComponent(replaced)}`, { method: 'DELETE' }).catch(() => undefined);
  }
  void logger.info('payment.asaas.created', { orderId, method, amountCents: amount, paymentId: payment.id, updated: !replaced && Boolean(existing) });
  return { payment, created: !existing, callbackRejected };
}
