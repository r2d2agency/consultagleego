import { NextResponse } from 'next/server';
import { sendContactMessage } from '@/lib/email';
import { logger, logRequest } from '@/lib/logger';
import { isRateLimited, requestIp } from '@/lib/rate-limit';
import { getPublicFooterConfig } from '@/lib/site-footer-config';
import { getSmtpConfiguration } from '@/lib/smtp-settings';

export const dynamic = 'force-dynamic';

const SUBJECTS = ['Sobre uma consulta', 'Suporte', 'Reembolso', 'Privacidade e dados pessoais', 'Parcerias'];
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;
const line = (value: unknown, max: number) => (typeof value === 'string' ? value.replace(/[\r\n]+/g, ' ').trim().slice(0, max) : '');

/** Envia a mensagem para o e-mail de contato do rodapé, ou para o remetente do SMTP. */
export const POST = logRequest('contact', async (request: Request) => {
  if (isRateLimited(`contact:${requestIp(request)}`, 5, 10 * 60_000)) return NextResponse.json({ error: 'Muitas mensagens em pouco tempo. Aguarde alguns minutos.' }, { status: 429 });
  const body = await request.json().catch(() => null);
  // Campo invisível para pessoas: só robôs preenchem.
  if (line(body?.website, 200)) return NextResponse.json({ data: { sent: true } });
  const name = line(body?.name, 100);
  const email = line(body?.email, 160);
  const phone = line(body?.phone, 40);
  const subject = SUBJECTS.includes(body?.subject) ? body.subject as string : '';
  const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 4000) : '';
  if (name.length < 2) return NextResponse.json({ error: 'Informe seu nome.' }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ error: 'Informe um e-mail válido.' }, { status: 400 });
  if (!subject) return NextResponse.json({ error: 'Selecione um assunto.' }, { status: 400 });
  if (message.length < 10) return NextResponse.json({ error: 'Escreva sua mensagem com um pouco mais de detalhe.' }, { status: 400 });
  try {
    const [footer, smtp] = await Promise.all([getPublicFooterConfig(), getSmtpConfiguration()]);
    const sender = smtp?.from.match(/<([^>]+)>/)?.[1] || smtp?.from || '';
    const to = [footer.email.trim(), sender.trim()].find(address => EMAIL.test(address));
    if (!smtp || !to) throw new Error('CONTACT_NOT_CONFIGURED');
    await sendContactMessage(to, { name, email, phone, subject, message });
    return NextResponse.json({ data: { sent: true } });
  } catch (error) {
    void logger.error('contact.send_failed', { message: error instanceof Error ? error.message : 'erro' });
    return NextResponse.json({ error: 'Não foi possível enviar sua mensagem agora. Tente de novo em alguns minutos ou use outro canal de contato.' }, { status: 503 });
  }
});
