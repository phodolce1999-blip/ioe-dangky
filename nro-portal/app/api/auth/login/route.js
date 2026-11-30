import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { findUserByLogin } from '@/lib/db';
import { verifyPassword, setSessionCookie, publicUser } from '@/lib/auth';
import { verifyCaptcha, CAPTCHA_COOKIE } from '@/lib/captcha';
import { getClientIp } from '@/lib/ip';
import { rateLimit, LIMITS } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const ip = getClientIp(request);
  const limited = rateLimit(ip, 'login', LIMITS.login);
  if (!limited.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: `Quá nhiều lần đăng nhập. Vui lòng đợi ${Math.ceil(limited.retryAfterSec / 60)} phút rồi thử lại.`,
      },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' },
      { status: 400 }
    );
  }

  const identifier = String(body.identifier || body.email || body.username || '').trim();
  const password = String(body.password || '');
  const captchaAnswer = body.captcha;
  const captchaToken =
    body.captchaToken || (await cookies()).get(CAPTCHA_COOKIE)?.value;

  if (!identifier || !password) {
    return NextResponse.json(
      { ok: false, error: 'Vui lòng nhập email/tên đăng nhập và mật khẩu.' },
      { status: 400 }
    );
  }

  const captchaOk = await verifyCaptcha(captchaToken, captchaAnswer);
  if (!captchaOk) {
    return NextResponse.json(
      { ok: false, error: 'Mã xác nhận không đúng hoặc đã hết hạn. Hãy lấy mã mới.' },
      { status: 400 }
    );
  }

  const user = findUserByLogin(identifier);
  const passwordOk = await verifyPassword(password, user?.password_hash);
  if (!user || !passwordOk) {
    return NextResponse.json(
      { ok: false, error: 'Email/tên đăng nhập hoặc mật khẩu không đúng.' },
      { status: 401 }
    );
  }

  const res = NextResponse.json({ ok: true, user: publicUser(user) });
  await setSessionCookie(res, user);
  res.cookies.set(CAPTCHA_COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}
