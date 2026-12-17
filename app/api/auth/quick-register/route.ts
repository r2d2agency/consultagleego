import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createSession, hashPassword, normalizeCpf, normalizeEmail, normalizePhone } from '@/lib/auth';

function validPhone(phone: string) { return /^\d{10,13}$/.test(phone); }

export async function POST(request: Request) {
  try {
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 100) : '';
  const email = typeof body?.email === 'string' ? normalizeEmail(body.email) : '';
  const phone = typeof body?.phone === 'string' ? normalizePhone(body.phone) : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (name.length < 2) return NextResponse.json({ error: 'Informe seu nome completo.' }, { status: 400 });
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Informe um e-mail válido.' }, { status: 400 });
  if (!validPhone(phone)) return NextResponse.json({ error: 'Informe um WhatsApp válido com DDD.' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'A senha deve ter pelo menos 8 caracteres.' }, { status: 400 });
  const [existingUser, existingCustomer] = await Promise.all([prisma.user.findUnique({ where: { email }, select: { id: true } }), prisma.customer.findUnique({ where: { email }, select: { id: true, userId: true, orders: { where: { status: { in: ['PAID', 'COMPLETED'] } }, select: { id: true }, take: 1 } } })]);
  // Um carrinho aberto sem login cria o Customer antes da conta: isso não impede o cadastro.
  if (existingUser || existingCustomer?.userId || existingCustomer?.orders.length) return NextResponse.json({ error: 'Este e-mail já está cadastrado. Escolha “Já tenho cadastro”.' }, { status: 409 });
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({ data: { name, email, passwordHash: await hashPassword(password), role: 'CUSTOMER' } });
    await tx.customer.upsert({ where: { email }, update: { userId: created.id, name, phone }, create: { userId: created.id, name, email, phone, cpf: null } });
    return created;
  });
  await createSession(user.id);
  return NextResponse.json({ data: { id: user.id, name: user.name, email: user.email, role: user.role } }, { status: 201 });
  } catch (error) {
    console.error('[quick-register] falha:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Não foi possível criar sua conta agora. Tente novamente.' }, { status: 500 });
  }
}
