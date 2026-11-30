/**
 * Get client IP.
 * On Render (behind Cloudflare): prefer cf-connecting-ip / true-client-ip
 * because X-Forwarded-For is appended and the first entry can be spoofed.
 * Local/dev: first x-forwarded-for entry, then fallback headers.
 * @param {Request} request
 * @returns {string}
 */
const PRIVATE_RE = /^(?:127\.|10\.|192\.168\.|169\.254\.|::1$|fc|fd|fe80:)/i;

function firstHeader(request, names) {
  for (const name of names) {
    const value = request.headers.get(name);
    if (value && value.trim()) return value.trim();
  }
  return '';
}

function parseForwarded(value) {
  return String(value || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function isPrivateIp(ip) {
  return !ip || PRIVATE_RE.test(ip);
}

export function getClientIp(request) {
  const onRender = Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID);

  if (onRender) {
    const fromCf = firstHeader(request, ['cf-connecting-ip', 'true-client-ip']);
    if (fromCf) return fromCf;

    const chain = parseForwarded(request.headers.get('x-forwarded-for'));
    for (let i = chain.length - 1; i >= 0; i -= 1) {
      if (!isPrivateIp(chain[i])) return chain[i];
    }
    if (chain.length) return chain[chain.length - 1];
  }

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = parseForwarded(forwarded)[0];
    if (first) return first;
  }

  const fallback = firstHeader(request, [
    'x-real-ip',
    'cf-connecting-ip',
    'true-client-ip',
    'x-client-ip',
  ]);
  return fallback || '127.0.0.1';
}
