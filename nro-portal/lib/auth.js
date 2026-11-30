import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

export const SESSION_COOKIE = 'nro_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

const BCRYPT_ROUNDS = 10;
let dummyHashCache = null;

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Thiếu SESSION_SECRET (cần ít nhất 32 ký tự) trên môi trường production.'
    );
  }
  console.warn(
    '[nro-portal] SESSION_SECRET chưa được đặt hoặc quá ngắn — dùng khóa tạm cho môi trường dev.'
  );
  return new TextEncoder().encode(
    'nro-portal-dev-only-secret-do-not-use-in-prod-32+'
  );
}

export function cookieOptions(maxAge = SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}

export async function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(plain, hash) {
  if (!hash) {
    if (!dummyHashCache) {
      dummyHashCache = bcrypt.hashSync('dummy-password-not-used', BCRYPT_ROUNDS);
    }
    await bcrypt.compare(plain, dummyHashCache);
    return false;
  }
  return bcrypt.compare(plain, hash);
}

export async function signSession(payload) {
  return new SignJWT({
    username: payload.username,
    email: payload.email,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(payload.id))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const id = Number(payload.sub);
    if (!Number.isFinite(id) || id <= 0) return null;
    return {
      id,
      username: String(payload.username || ''),
      email: String(payload.email || ''),
    };
  } catch {
    return null;
  }
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export async function setSessionCookie(response, user) {
  const token = await signSession(user);
  response.cookies.set(SESSION_COOKIE, token, cookieOptions());
  return token;
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE, '', { ...cookieOptions(0), maxAge: 0 });
}

export function validateRegisterInput({ email, username, password, confirm }) {
  const errors = [];
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanUsername = String(username || '').trim();
  const pass = String(password || '');
  const conf = String(confirm || '');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
    errors.push('Email không hợp lệ.');
  }
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(cleanUsername)) {
    errors.push('Tên đăng nhập phải từ 3–16 ký tự, chỉ gồm chữ, số và dấu gạch dưới.');
  }
  if (pass.length < 8 || pass.length > 72) {
    errors.push('Mật khẩu phải từ 8 đến 72 ký tự.');
  }
  if (pass !== conf) {
    errors.push('Xác nhận mật khẩu không khớp.');
  }

  return { ok: errors.length === 0, errors, email: cleanEmail, username: cleanUsername, password: pass };
}

export function publicUser(user) {
  if (!user) return null;
  return { id: user.id, email: user.email, username: user.username };
}
