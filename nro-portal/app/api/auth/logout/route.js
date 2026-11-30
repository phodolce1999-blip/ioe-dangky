import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}

export async function GET(request) {
  const url = new URL('/login', request.url);
  const res = NextResponse.redirect(url);
  clearSessionCookie(res);
  return res;
}
