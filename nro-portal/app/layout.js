import { Be_Vietnam_Pro, Orbitron } from 'next/font/google';
import { getSession } from '@/lib/auth';
import SiteHeader from '@/components/SiteHeader';
import './globals.css';
import '../styles/portal.css';

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'latin-ext', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-orbitron',
  display: 'swap',
});

export const metadata = {
  title: 'NRO Portal',
  description: 'Cổng đăng nhập và chọn máy chủ game cộng đồng NRO Portal.',
  icons: { icon: '/favicon.svg' },
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }) {
  const session = await getSession();
  return (
    <html lang="vi">
      <body className={`${beVietnam.variable} ${orbitron.variable}`}>
        <div className="shell">
          <SiteHeader user={session} />
          <main>{children}</main>
          <footer className="footer">
            NRO Portal là cổng game cộng đồng độc lập, không sử dụng hình ảnh hay thương hiệu của bên thứ ba.
          </footer>
        </div>
      </body>
    </html>
  );
}
