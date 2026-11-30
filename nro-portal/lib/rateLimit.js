const buckets = new Map();
const CLEAN_EVERY_MS = 5 * 60 * 1000;
let lastClean = Date.now();

function cleanup(now) {
  if (now - lastClean < CLEAN_EVERY_MS) return;
  lastClean = now;
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
  }
}

export function rateLimit(ip, action, { limit, windowMs }) {
  const now = Date.now();
  cleanup(now);
  const key = `${action}:${ip || 'unknown'}`;
  let bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  return { ok: true, remaining: limit - bucket.count };
}

export const LIMITS = {
  login: { limit: 8, windowMs: 15 * 60 * 1000 },
  register: { limit: 6, windowMs: 15 * 60 * 1000 },
  captcha: { limit: 40, windowMs: 15 * 60 * 1000 },
};
