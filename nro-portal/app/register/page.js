import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import RegisterForm from '@/components/RegisterForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Đăng ký · NRO Portal' };

export default async function RegisterPage({ searchParams }) {
  const session = await getSession();
  if (session) redirect('/servers');
  const params = await searchParams;
  const startAtForm = params.agreed === '1';
  return (
    <section className={`card ${startAtForm ? 'auth-wrap' : 'rules-wrap'}`}>
      <RegisterForm startAtForm={startAtForm} />
    </section>
  );
}
