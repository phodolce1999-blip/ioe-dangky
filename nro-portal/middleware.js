import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const SESSION_COOKIE = 'nro_session';

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  return new TextEncoder().encode(
    'nro-portal-dev-only-secret-do-not-use-in-prod-32+'
  );
}

export async function middleware(request) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith('/api/');
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const key = getSecretKey();

  let valid = false;
  if (token && key) {
    try {
      await jwtVerify(token, key);
      valid = true;
    } catch {
      valid = false;
    }
  }

  if (!valid) {
    if (isApi) {
      return NextResponse.json(
        { ok: false, error: 'Bạn cần đăng nhập để tiếp tục.' },
        { status: 401 }
      );
    }
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.search = '';
    url.searchParams.set('next', pathname);
    const res = NextResponse.redirect(url);
    if (token) {
      res.cookies.set(SESSION_COOKIE, '', {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 0,
      });
    }
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/servers/:path*', '/api/servers/:path*'],
};
