import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { hashValue, normalizeEmail } from '@/lib/auth';
import { sendPasswordReset } from '@/lib/email';

const genericResponse = { message: 'Se houver uma conta com esse e-mail, enviaremos instruções para redefinir a senha.' };

function getPublicOrigin(request: Request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (process.env.NODE_ENV !== 'production') return new URL(request.url).origin;
  throw new Error('URL pública do aplicativo não configurada.');
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? normalizeEmail(body.email) : '';
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Informe um e-mail válido.' }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true } });
  // Conta criada após a compra ainda não tem senha: o link serve para criá-la.
  if (!user?.email) return NextResponse.json(genericResponse);
  const recent = await prisma.authCode.count({ where: { userId: user.id, codeHash: { startsWith: 'reset:' }, createdAt: { gt: new Date(Date.now() - 15 * 60 * 1000) } } });
  if (recent >= 3) return NextResponse.json(genericResponse);
  const token = randomBytes(32).toString('hex');
  await prisma.authCode.deleteMany({ where: { userId: user.id, consumedAt: null } });
  const resetCode = await prisma.authCode.create({ data: { userId: user.id, codeHash: `reset:${hashValue(token)}`, expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
  try {
    await sendPasswordReset(user.email, `${getPublicOrigin(request)}/redefinir-senha?token=${token}`);
  } catch (error) {
    console.error('[auth/forgot-password] falha ao enviar e-mail de redefinição:', error instanceof Error ? error.message : error);
    await prisma.authCode.delete({ where: { id: resetCode.id } }).catch((cleanupError) => {
      console.error('[auth/forgot-password] falha ao invalidar token não enviado:', cleanupError instanceof Error ? cleanupError.message : cleanupError);
    });
    return NextResponse.json(genericResponse);
  }
  return NextResponse.json(genericResponse);
}
