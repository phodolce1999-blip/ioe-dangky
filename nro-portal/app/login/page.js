import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import LoginForm from '@/components/LoginForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Đăng nhập · NRO Portal' };

export default async function LoginPage({ searchParams }) {
  const session = await getSession();
  if (session) redirect('/servers');
  const params = await searchParams;
  const nextPath = typeof params.next === 'string' && params.next.startsWith('/') ? params.next : '/servers';
  const registered = params.registered === '1';
  return (
    <section className="auth-wrap card">
      <p className="kicker">Cổng vào game</p>
      <h1>Đăng nhập</h1>
      <p className="lead">Nhập email hoặc tên đăng nhập, mật khẩu và mã xác nhận để vào danh sách máy chủ.</p>
      <LoginForm nextPath={nextPath} registered={registered} />
    </section>
  );
}
