import { NextResponse } from 'next/server';
import { nudgeOnlinePlayerCounts } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Bạn cần đăng nhập để tiếp tục.' },
      { status: 401 }
    );
  }

  try {
    const servers = nudgeOnlinePlayerCounts();
    return NextResponse.json({ ok: true, servers });
  } catch (err) {
    console.error('servers error', err);
    return NextResponse.json(
      { ok: false, error: 'Không tải được danh sách máy chủ.' },
      { status: 500 }
    );
  }
}
