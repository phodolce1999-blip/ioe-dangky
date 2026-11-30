import { NextResponse } from 'next/server';
import { createCaptcha, captchaCookieOptions, CAPTCHA_COOKIE } from '@/lib/captcha';
import { getClientIp } from '@/lib/ip';
import { rateLimit, LIMITS } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const ip = getClientIp(request);
  const limited = rateLimit(ip, 'captcha', LIMITS.captcha);
  if (!limited.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: `Bạn yêu cầu mã xác nhận quá nhiều. Thử lại sau ${limited.retryAfterSec} giây.`,
      },
      { status: 429 }
    );
  }

  try {
    const captcha = await createCaptcha();
    const body = { ok: true, svg: captcha.svg, token: captcha.token };
    if (captcha.debugAnswer) body.debugAnswer = captcha.debugAnswer;
    const res = NextResponse.json(body);
    res.cookies.set(CAPTCHA_COOKIE, captcha.token, captchaCookieOptions());
    return res;
  } catch (err) {
    console.error('captcha error', err);
    return NextResponse.json(
      { ok: false, error: 'Không tạo được mã xác nhận. Thử lại sau.' },
      { status: 500 }
    );
  }
}
