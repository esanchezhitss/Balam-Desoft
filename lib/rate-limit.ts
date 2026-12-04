type Entry = { count: number; resetAt: number };

const buckets = new Map<string, Entry>();

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}

function current(key: string, windowMs: number) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (entry && entry.resetAt > now) return entry;

  if (buckets.size > 10000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
  const fresh = { count: 0, resetAt: now + windowMs };
  buckets.set(key, fresh);
  return fresh;
}

/** Devuelve los segundos de espera si se superó el límite; null si aún hay intentos. */
export function blockedFor(key: string, limit: number, windowMs: number) {
  const entry = current(key, windowMs);
  return entry.count >= limit ? Math.ceil((entry.resetAt - Date.now()) / 1000) : null;
}

export function recordAttempt(key: string, windowMs: number) {
  current(key, windowMs).count += 1;
}

export function clearAttempts(key: string) {
  buckets.delete(key);
}
