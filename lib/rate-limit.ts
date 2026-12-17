const buckets = new Map<string, { count: number; resetAt: number }>();

export function requestIp(request: Request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}

/** Limite simples em memória, por processo. Retorna `true` quando passou do limite. */
export function isRateLimited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  if (buckets.size > 5000) for (const [id, entry] of buckets) if (entry.resetAt <= now) buckets.delete(id);
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) { buckets.set(key, { count: 1, resetAt: now + windowMs }); return false; }
  entry.count += 1;
  return entry.count > max;
}
