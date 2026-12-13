import { createHash, randomBytes, randomInt, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

const CODE_TTL_MINUTES = 10;
const SESSION_TTL_DAYS = 30;
const scryptAsync = promisify(scrypt);

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const normalizeDigits = (value: string) => value.replace(/\D/g, '');
export const normalizeCpf = (value: string) => normalizeDigits(value);
export const normalizePhone = (value: string) => normalizeDigits(value);
export const hashValue = (value: string) => createHash('sha256').update(value).digest('hex');
export const newCode = () => randomInt(100000, 1000000).toString();

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await scryptAsync(password, salt, 64) as Buffer;
  return `${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string | null) {
  if (!storedHash) return false;
  const [salt, expected] = storedHash.split(':');
  if (!salt || !expected) return false;
  const derivedKey = await scryptAsync(password, salt, 64) as Buffer;
  return derivedKey.toString('hex') === expected;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { userId, tokenHash: hashValue(token), expiresAt } });
  cookies().set('consultagleego_session', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', expires: expiresAt, path: '/' });
}

export async function getCurrentUser() {
  const token = cookies().get('consultagleego_session')?.value;
  if (!token) return null;
  const session = await prisma.session.findFirst({ where: { tokenHash: hashValue(token), expiresAt: { gt: new Date() } }, include: { user: true } });
  return session?.user ?? null;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERADMIN')) return null;
  return user;
}

export async function requireSuperadmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'SUPERADMIN') return null;
  return user;
}

export type AdminArea = 'OPERATIONAL' | 'ADMINISTRATIVE';
export function hasAdminAccess(user: { role: string; adminAccessLevel?: string | null }, area: AdminArea) {
  if (user.role === 'SUPERADMIN') return true;
  if (user.role !== 'ADMIN') return false;
  return user.adminAccessLevel === area;
}
export async function requireAdminAccess(area: AdminArea) {
  const user = await getCurrentUser();
  return user && hasAdminAccess(user, area) ? user : null;
}