import { getCurrentUser } from '@/lib/auth';
import { getPaymentConfiguration } from '@/lib/payment-provider';

/** O que a tela do checkout precisa saber, sem expor credenciais. */
export async function getCheckoutConfig() {
  const [user, config] = await Promise.all([getCurrentUser(), getPaymentConfiguration()]);
  const provider = config.activeProvider;
  const methods = provider === 'none' ? { card: false, pix: false, boleto: false } : config[provider].methods;
  return { provider, methods, loggedIn: user?.role === 'CUSTOMER' };
}
export type CheckoutConfig = Awaited<ReturnType<typeof getCheckoutConfig>>;
