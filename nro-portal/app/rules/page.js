import Link from 'next/link';
import RulesContent from '@/components/RulesContent';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Quy định · NRO Portal' };

export default async function RulesPage() {
  const session = await getSession();
  return (
    <section className="card rules-wrap">
      <RulesContent />
      <div className="actions" style={{ marginTop: 20 }}>
        {session ? (
          <Link href="/servers" className="btn btn-primary">Về chọn máy chủ</Link>
        ) : (
          <>
            <Link href="/register?agreed=1" className="btn btn-primary">Đồng ý và đi đăng ký</Link>
            <Link href="/login" className="btn btn-ghost">Đã có tài khoản</Link>
          </>
        )}
      </div>
    </section>
  );
}
