import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { countUsersByIp, createUser, MAX_ACCOUNTS_PER_IP } from '@/lib/db';
import { hashPassword, setSessionCookie, publicUser, validateRegisterInput } from '@/lib/auth';
import { verifyCaptcha, CAPTCHA_COOKIE } from '@/lib/captcha';
import { getClientIp } from '@/lib/ip';
import { rateLimit, LIMITS } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const ip = getClientIp(request);
  const limited = rateLimit(ip, 'register', LIMITS.register);
  if (!limited.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: `Bạn tạo tài khoản quá nhiều lần. Vui lòng đợi ${Math.ceil(limited.retryAfterSec / 60)} phút rồi thử lại.`,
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

  if (!body.agreed) {
    return NextResponse.json(
      { ok: false, error: 'Bạn cần đọc và đồng ý quy định trước khi đăng ký.' },
      { status: 400 }
    );
  }

  const checked = validateRegisterInput({
    email: body.email,
    username: body.username,
    password: body.password,
    confirm: body.confirm ?? body.confirmPassword,
  });
  if (!checked.ok) {
    return NextResponse.json(
      { ok: false, error: checked.errors[0], errors: checked.errors },
      { status: 400 }
    );
  }

  const captchaToken =
    body.captchaToken || (await cookies()).get(CAPTCHA_COOKIE)?.value;
  const captchaOk = await verifyCaptcha(captchaToken, body.captcha);
  if (!captchaOk) {
    return NextResponse.json(
      { ok: false, error: 'Mã xác nhận không đúng hoặc đã hết hạn. Hãy lấy mã mới.' },
      { status: 400 }
    );
  }

  const existing = countUsersByIp(ip);
  if (existing >= MAX_ACCOUNTS_PER_IP) {
    return NextResponse.json(
      {
        ok: false,
        error: `Mỗi địa chỉ IP chỉ được tạo tối đa ${MAX_ACCOUNTS_PER_IP} tài khoản.`,
        code: 'IP_LIMIT',
      },
      { status: 403 }
    );
  }

  const passwordHash = await hashPassword(checked.password);

  let user;
  try {
    user = createUser({
      email: checked.email,
      username: checked.username,
      passwordHash,
      ip,
    });
  } catch (err) {
    const message = String(err && err.message ? err.message : err);
    if (message.includes('UNIQUE') || err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return NextResponse.json(
        { ok: false, error: 'Email hoặc tên đăng nhập đã được sử dụng.' },
        { status: 409 }
      );
    }
    console.error('register error', err);
    return NextResponse.json(
      { ok: false, error: 'Không tạo được tài khoản. Thử lại sau.' },
      { status: 500 }
    );
  }

  const res = NextResponse.json({ ok: true, user: publicUser(user) });
  await setSessionCookie(res, user);
  res.cookies.set(CAPTCHA_COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}
