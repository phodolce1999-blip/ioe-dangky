'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 36 36" aria-hidden="true">
      <polygon points="18,2 34,11 34,25 18,34 2,25 2,11" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <polygon points="18,9 27,14 27,22 18,27 9,22 9,14" fill="rgba(224,184,78,0.12)" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="18" cy="18" r="3.2" fill="currentColor" />
    </svg>
  );
}

export default function SiteHeader({ user }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/login');
      router.refresh();
    }
  }

  return (
    <header className="header">
      <Link href={user ? '/servers' : '/'} className="brand">
        <Mark />
        <span className="brand-name">
          NRO PORTAL
          <span>Cổng máy chủ cộng đồng</span>
        </span>
      </Link>
      <nav className="nav">
        <Link href="/rules">Quy định</Link>
        {user ? (
          <>
            <Link href="/servers">Máy chủ</Link>
            <span className="user-chip">{user.username}</span>
            <button type="button" className="btn btn-danger" onClick={logout} disabled={busy}>
              {busy ? 'Đang thoát…' : 'Đăng xuất'}
            </button>
          </>
        ) : (
          <>
            <Link href="/login">Đăng nhập</Link>
            <Link href="/register">Đăng ký</Link>
          </>
        )}
      </nav>
    </header>
  );
}
