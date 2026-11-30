'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import CaptchaField from './CaptchaField';

export default function LoginForm({ nextPath = '/servers', registered = false }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0);

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: form.get('identifier'),
          password: form.get('password'),
          captcha: form.get('captcha'),
          captchaToken: form.get('captchaToken'),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Đăng nhập thất bại.');
        setCaptchaKey((k) => k + 1);
        return;
      }
      router.push(nextPath || '/servers');
      router.refresh();
    } catch {
      setError('Không kết nối được máy chủ. Thử lại sau.');
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {registered ? (
        <div className="alert alert-ok">Tạo tài khoản thành công. Mời bạn đăng nhập.</div>
      ) : null}
      {error ? <div className="alert alert-error">{error}</div> : null}

      <label>
        Email hoặc tên đăng nhập
        <input
          name="identifier"
          type="text"
          autoComplete="username"
          required
          maxLength={120}
          placeholder="vd: rin hoặc rin@email.com"
        />
      </label>

      <label>
        Mật khẩu
        <input name="password" type="password" autoComplete="current-password" required maxLength={72} />
      </label>

      <CaptchaField resetKey={captchaKey} />

      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
        <Link href="/register" className="btn btn-ghost">Đăng ký tài khoản</Link>
      </div>
    </form>
  );
}
