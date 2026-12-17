import { NextResponse } from 'next/server';
import { isIP } from 'node:net';
import { getCurrentUser, normalizeDigits, normalizeEmail } from '@/lib/auth';
import { ensureGuestTokenHash } from '@/lib/guest-checkout';
import { getPaymentConfiguration } from '@/lib/payment-provider';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { prisma } from '@/lib/prisma';
import { CouponError, normalizeCouponCode, releaseStaleRedemptions, resolveCoupon, syncRedemptionCount } from '@/lib/coupons';
import { activePriceCents } from '@/lib/pricing';
import { logger, logRequest } from '@/lib/logger';

const LEGAL_CONSENT_VERSION = 'checkout-legal-v1';

function getClientIp(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const candidates = [request.headers.get('cf-connecting-ip')?.trim(), request.headers.get('x-real-ip')?.trim(), forwarded];
  return candidates.find((candidate): candidate is string => Boolean(candidate && isIP(candidate))) || null;
}

function validCpfCnpj(value: string) {
  const digits = normalizeDigits(value);
  if (digits.length === 11) {
    if (/^(\d)\1{10}$/.test(digits)) return false;
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
    let d1 = (sum * 10) % 11 % 10;
    sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
    let d2 = (sum * 10) % 11 % 10;
    return Number(digits[9]) === d1 && Number(digits[10]) === d2;
  }
  if (digits.length === 14) {
    if (/^(\d)\1{13}$/.test(digits)) return false;
    const calc = (length: number) => { const weights = length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; let sum = 0; for (let i = 0; i < length; i++) sum += Number(digits[i]) * weights[i]; const remainder = sum % 11; return remainder < 2 ? 0 : 11 - remainder; };
    return Number(digits[12]) === calc(12) && Number(digits[13]) === calc(13);
  }
  return false;
}

const needsLogin = (error: string) => NextResponse.json({ error, code: 'LOGIN_REQUIRED' }, { status: 409 });

export const POST = logRequest('checkout.prepare', async (request: Request) => {
  try {
    if (isRateLimited(`prepare:${requestIp(request)}`, 30, 10 * 60_000)) return NextResponse.json({ error: 'Muitas tentativas. Aguarde alguns minutos.' }, { status: 429 });
    const sessionUser = await getCurrentUser();
    const user = sessionUser?.role === 'CUSTOMER' && sessionUser.email ? sessionUser : null;
    const body = await request.json().catch(() => null);
    const email = user?.email || normalizeEmail(typeof body?.email === 'string' ? body.email : '');
    // O nome vai para e-mails em HTML: sem caracteres de marcação.
    const name = user?.name || (typeof body?.name === 'string' ? body.name.replace(/[<>"&]/g, '').trim().slice(0, 100) : '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return NextResponse.json({ error: 'Informe um e-mail válido.' }, { status: 400 });
    if (!user && name.length < 3) return NextResponse.json({ error: 'Informe seu nome completo.' }, { status: 400 });
    if (body?.legalConsentAccepted !== true) return NextResponse.json({ error: 'Aceite os termos e políticas para continuar.' }, { status: 400 });
    const productSlug = typeof body?.productSlug === 'string' ? body.productSlug : '';
    const plate = typeof body?.plate === 'string' ? body.plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() : '';
    const chassi = typeof body?.chassi === 'string' ? body.chassi.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() : '';
    const address = body?.address;
    const cpf = typeof body?.cpf === 'string' ? normalizeDigits(body.cpf) : '';
    const phone = typeof body?.phone === 'string' ? normalizeDigits(body.phone) : '';
    const couponCode = normalizeCouponCode(typeof body?.couponCode === 'string' ? body.couponCode : '');
    if (!validCpfCnpj(cpf)) return NextResponse.json({ error: 'Informe um CPF ou CNPJ válido.' }, { status: 400 });
    // WhatsApp e endereço só são obrigatórios no Mercado Pago (boleto). No Asaas o
    // que faltar é pedido na própria página de pagamento.
    const { activeProvider } = await getPaymentConfiguration();
    const needsAddress = activeProvider === 'mercadopago';
    if ((needsAddress || phone) && !/^\d{10,13}$/.test(phone)) return NextResponse.json({ error: 'Informe um WhatsApp válido.' }, { status: 400 });
    if (!/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(plate) && !/^[A-Z]{3}[0-9]{4}$/.test(plate)) return NextResponse.json({ error: 'Placa inválida.' }, { status: 400 });
    if (needsAddress && (!address || typeof address !== 'object' || !String(address.postalCode || '').replace(/\D/g, '').match(/^\d{8}$/) || !String(address.street || '').trim() || !String(address.number || '').trim() || !String(address.neighborhood || '').trim() || !String(address.city || '').trim() || !/^[A-Z]{2}$/.test(String(address.state || '').toUpperCase()))) return NextResponse.json({ error: 'Preencha o endereço completo.' }, { status: 400 });
    const product = await prisma.product.findUnique({ where: { slug: productSlug, status: 'ACTIVE' } });
    if (!product) return NextResponse.json({ error: 'Produto indisponível.' }, { status: 404 });
    const requiresChassi = product.providerProduct === 'conferi-gravame' || product.providerInputType === 'chassi';
    if (requiresChassi && (chassi.length < 7 || chassi.length > 17)) return NextResponse.json({ error: 'Informe o chassi do veículo (Gravame exige chassi).' }, { status: 400 });

    let guestHash: string | null = null;
    if (!user) {
      // E-mail que já tem conta exige login: ninguém altera o cadastro de outra
      // pessoa nem manda pedidos para a conta dela.
      const account = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      const linked = await prisma.customer.findUnique({ where: { email }, select: { userId: true } });
      if (account || linked?.userId) return needsLogin('Este e-mail já tem cadastro. Entre na sua conta para continuar.');
      guestHash = ensureGuestTokenHash();
    }
    const current = await prisma.customer.findUnique({ where: { email }, select: { cpf: true } });
    if (current?.cpf !== cpf) {
      const holder = await prisma.customer.findUnique({ where: { cpf }, select: { id: true, email: true, userId: true, orders: { where: { status: { in: ['PAID', 'COMPLETED'] } }, select: { id: true }, take: 1 } } });
      if (holder && holder.email !== email) {
        if (holder.userId || holder.orders.length) return user ? NextResponse.json({ error: 'Este CPF já está associado a outro cadastro. Use outro CPF ou entre em contato.' }, { status: 409 }) : needsLogin('Este CPF já tem cadastro com outro e-mail. Entre na sua conta para continuar.');
        // Sobra de uma tentativa sem login (ex.: e-mail digitado errado): libera o CPF.
        await prisma.customer.update({ where: { id: holder.id }, data: { cpf: null } });
      }
    }
    const addressData = needsAddress ? { postalCode: String(address.postalCode).replace(/\D/g, ''), street: String(address.street).trim(), number: String(address.number).trim(), complement: String(address.complement || '').trim() || null, neighborhood: String(address.neighborhood).trim(), city: String(address.city).trim(), state: String(address.state).toUpperCase() } : {};
    // O cliente no Asaas é ligado ao CPF: se ele mudou, um novo é criado lá.
    const customerData = { name: name || undefined, cpf, ...(phone ? { phone } : {}), ...(user ? { userId: user.id } : {}), ...(current && current.cpf !== cpf ? { providerCustomerId: null } : {}), ...addressData };
    const customer = await prisma.customer.upsert({ where: { email }, update: customerData, create: { email, ...customerData } });

    // O subtotal vem do preço do produto no servidor; o cupom só pode
    // reduzir esse valor, nunca aumentá-lo.
    const subtotalCents = activePriceCents(product);
    let discountCents = 0;
    let couponId: string | null = null;
    let appliedCode = '';
    if (couponCode) {
      try {
        const resolution = await resolveCoupon({ code: couponCode, subtotalCents, productId: product.id, customerId: customer.id, email, cpf });
        discountCents = resolution.discountCents;
        couponId = resolution.couponId;
        appliedCode = resolution.code;
      } catch (error) {
        if (error instanceof CouponError) {
          void logger.warn('checkout.prepare.coupon_rejected', { code: couponCode, message: error.message });
          return NextResponse.json({ error: error.message }, { status: error.status });
        }
        throw error;
      }
    }
    const totalCents = subtotalCents - discountCents;
    const legalConsentAt = new Date();
    const legalConsentIp = getClientIp(request);

    // Resgates de pedidos que ninguém retomou não devem segurar o cupom.
    const released = await releaseStaleRedemptions().catch(() => 0);
    if (released) void logger.info('checkout.prepare.stale_redemptions_released', { count: released });

    // O pedido pendente é sempre reaproveitado (sem janela de tempo): cada nova
    // tentativa de pagamento do mesmo cliente/placa/produto retoma o pedido em
    // aberto em vez de empilhar outro PENDING em "Minhas consultas".
    const existing = await prisma.order.findFirst({ where: { customerId: customer.id, plate, productId: product.id, status: 'PENDING', ...(user ? {} : { guestTokenHash: guestHash }) }, orderBy: { createdAt: 'desc' } });
    const guestData = guestHash ? { guestTokenHash: guestHash } : {};
    const order = await prisma.$transaction(async (tx) => {
      // O pedido pendente é reaproveitado; se o cupom mudou, os valores são
      // recalculados e o resgate anterior é estornado.
      const saved = existing || await tx.order.create({ data: { plate, chassi: chassi || null, productId: product.id, customerId: customer.id, amountCents: totalCents, subtotalCents, discountCents, totalCents, couponId, legalConsentAt, legalConsentVersion: LEGAL_CONSENT_VERSION, legalConsentIp, ...guestData, status: 'PENDING' } });
      if (existing) await tx.order.update({ where: { id: existing.id }, data: { amountCents: totalCents, subtotalCents, discountCents, totalCents, couponId, legalConsentAt, legalConsentVersion: LEGAL_CONSENT_VERSION, legalConsentIp, ...(chassi ? { chassi } : {}) } });
      // Há um resgate por pedido (orderId é único): ele é reaproveitado e
      // reativado quando o cliente troca o cupom.
      const redemption = await tx.couponRedemption.findUnique({ where: { orderId: saved.id } });
      const previousCouponId = redemption && redemption.couponId !== couponId ? redemption.couponId : null;
      if (couponId) {
        if (redemption) {
          await tx.couponRedemption.update({ where: { id: redemption.id }, data: { couponId, code: appliedCode, discountCents, customerId: customer.id, reversedAt: null } });
        } else {
          await tx.couponRedemption.create({ data: { couponId, orderId: saved.id, customerId: customer.id, code: appliedCode, discountCents } });
        }
      } else if (redemption && !redemption.reversedAt) {
        // O cliente removeu o cupom: o resgate é estornado.
        await tx.couponRedemption.update({ where: { id: redemption.id }, data: { reversedAt: new Date() } });
        await syncRedemptionCount(tx, redemption.couponId);
      }
      if (previousCouponId) await syncRedemptionCount(tx, previousCouponId);
      if (couponId) await syncRedemptionCount(tx, couponId);
      return saved;
    });
    void logger.info('checkout.prepare.success', { orderId: order.id, productId: product.id, subtotalCents, discountCents, totalCents, couponCode: appliedCode || null, reused: Boolean(existing) });
    return NextResponse.json({ data: { orderId: order.id, status: order.status, product: product.name, subtotalCents, discountCents, totalCents, couponCode: appliedCode || null } }, { status: existing ? 200 : 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    void logger.error('checkout.prepare.failed', { message, stack: error instanceof Error ? (error.stack || '').slice(0, 300) : '' });
    if (message === 'COUPON_REJECTED') return NextResponse.json({ error: 'Cupom inválido para este pedido.' }, { status: 400 });
    if (/Unique constraint failed.*cpf/i.test(message)) return NextResponse.json({ error: 'Este CPF já está associado a outro cadastro. Use outro CPF ou entre em contato.' }, { status: 409 });
    return NextResponse.json({ error: 'Não foi possível preparar o checkout.' }, { status: 500 });
  }
});
