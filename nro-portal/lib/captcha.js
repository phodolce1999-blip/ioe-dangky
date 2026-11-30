import crypto from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';

const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TTL_SEC = 8 * 60;
const COOKIE = 'nro_captcha';
const store = new Map();

function secretKey() {
  const secret = process.env.CAPTCHA_SECRET || process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Thiếu SESSION_SECRET để ký captcha.');
  }
  return new TextEncoder().encode(
    'nro-portal-dev-only-secret-do-not-use-in-prod-32+'
  );
}

function randomInt(min, max) {
  return min + crypto.randomInt(max - min + 1);
}

function generateText(length = 5) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += CHARSET[bytes[i] % CHARSET.length];
  }
  return out;
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSvg(text) {
  const width = 180;
  const height = 56;
  const colors = ['#e0b84e', '#f3d27a', '#c8e8d0', '#9ad7ff', '#ffd0a8'];
  const chars = [...text]
    .map((ch, i) => {
      const x = 20 + i * 32;
      const y = 36 + randomInt(-5, 5);
      const rot = randomInt(-28, 28);
      const color = colors[randomInt(0, colors.length - 1)];
      const size = randomInt(22, 28);
      return `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-family="ui-monospace, monospace" font-weight="700" transform="rotate(${rot} ${x} ${y})">${escapeXml(ch)}</text>`;
    })
    .join('');

  let noise = '';
  for (let i = 0; i < 6; i += 1) {
    const x1 = randomInt(0, width);
    const y1 = randomInt(0, height);
    const x2 = randomInt(0, width);
    const y2 = randomInt(0, height);
    const opacity = (randomInt(20, 45) / 100).toFixed(2);
    noise += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#e0b84e" stroke-opacity="${opacity}" stroke-width="1"/>`;
  }
  for (let i = 0; i < 18; i += 1) {
    const cx = randomInt(0, width);
    const cy = randomInt(0, height);
    noise += `<circle cx="${cx}" cy="${cy}" r="1" fill="#8b93a7" fill-opacity="0.55"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Mã xác nhận"><rect width="100%" height="100%" rx="8" fill="#10141c"/>${noise}${chars}</svg>`;
}

function cleanup(now = Date.now()) {
  for (const [id, entry] of store) {
    if (now > entry.exp) store.delete(id);
  }
}

export function captchaCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: TTL_SEC,
  };
}

export const CAPTCHA_COOKIE = COOKIE;

export async function createCaptcha() {
  cleanup();
  const answer = generateText(5);
  const id = crypto.randomUUID();
  store.set(id, { answer, exp: Date.now() + TTL_SEC * 1000 });

  const token = await new SignJWT({ typ: 'captcha' })
    .setProtectedHeader({ alg: 'HS256' })
    .setJti(id)
    .setIssuedAt()
    .setExpirationTime(`${TTL_SEC}s`)
    .sign(secretKey());

  return {
    token,
    svg: renderSvg(answer),
    debugAnswer: process.env.CAPTCHA_DEBUG === '1' ? answer : undefined,
  };
}

export async function verifyCaptcha(token, answer) {
  cleanup();
  if (!token || !answer) return false;
  try {
    const { payload } = await jwtVerify(String(token), secretKey());
    const id = payload.jti;
    if (!id) return false;
    const entry = store.get(id);
    if (entry) store.delete(id);
    if (!entry || Date.now() > entry.exp) return false;
    const given = String(answer).trim().toUpperCase();
    return given.length > 0 && given === entry.answer;
  } catch {
    return false;
  }
}
