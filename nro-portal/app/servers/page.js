import { listServers } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import ServerList from '@/components/ServerList';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Chọn máy chủ · NRO Portal' };

export default async function ServersPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/servers');
  const servers = listServers();
  return (
    <section className="card">
      <ServerList initialServers={servers} />
    </section>
  );
}
