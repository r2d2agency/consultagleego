import { randomBytes } from 'node:crypto';
import { hashValue, normalizeEmail } from '@/lib/auth';
import { sendAccountCreated } from '@/lib/email';
import { logger } from '@/lib/logger';
import { recordOrderEvent } from '@/lib/order-audit';
import { prisma } from '@/lib/prisma';
import { SITE_URL } from '@/lib/site-url';

const PASSWORD_LINK_DAYS = 7;

/**
 * Cria a conta de quem comprou só com o e-mail, depois do pagamento confirmado.
 * A senha é definida pelo link enviado ao próprio e-mail, então quem digitou um
 * e-mail de outra pessoa não ganha acesso à conta. Nunca interrompe a entrega.
 */
export async function ensureCustomerAccount(orderId: string) {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { customer: { select: { id: true, name: true, email: true, userId: true } } } });
    const customer = order?.customer;
    if (!customer || customer.userId) return;
    const email = normalizeEmail(customer.email);
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      await prisma.customer.update({ where: { id: customer.id }, data: { userId: existing.id } });
      return;
    }
    const user = await prisma.$transaction(async tx => {
      const created = await tx.user.create({ data: { email, name: customer.name, role: 'CUSTOMER', passwordHash: null } });
      await tx.customer.update({ where: { id: customer.id }, data: { userId: created.id } });
      return created;
    });
    const token = randomBytes(32).toString('hex');
    await prisma.authCode.create({ data: { userId: user.id, codeHash: `reset:${hashValue(token)}`, expiresAt: new Date(Date.now() + PASSWORD_LINK_DAYS * 86400000) } });
    await recordOrderEvent(orderId, { source: 'system', type: 'account.created_after_payment', message: 'Conta do cliente criada depois do pagamento.' });
    await sendAccountCreated(email, customer.name || 'Cliente', `${SITE_URL}/redefinir-senha?token=${token}`, PASSWORD_LINK_DAYS);
  } catch (error) {
    void logger.error('account.create_after_payment_failed', { orderId, message: error instanceof Error ? error.message : 'erro' });
    await recordOrderEvent(orderId, { source: 'system', type: 'account.create_failed', level: 'warn', message: 'A conta do cliente ou o e-mail de acesso não foi concluído. O cliente pode usar "Esqueci minha senha".', dedupeMs: 60 * 60 * 1000 });
  }
}
