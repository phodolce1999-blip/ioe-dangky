'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import CaptchaField from './CaptchaField';
import RulesContent from './RulesContent';

export default function RegisterForm({ startAtForm = false }) {
  const router = useRouter();
  const [step, setStep] = useState(startAtForm ? 'form' : 'rules');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [captchaKey, setCaptchaKey] = useState(0);

  async function onSubmit(event) {
    event.preventDefault();
    setError('');
    const form = new FormData(event.currentTarget);
    if (!form.get('agreed')) {
      setError('Bạn cần đánh dấu đã đọc và đồng ý quy định.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          username: form.get('username'),
          password: form.get('password'),
          confirm: form.get('confirm'),
          captcha: form.get('captcha'),
          captchaToken: form.get('captchaToken'),
          agreed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || 'Đăng ký thất bại.');
        setCaptchaKey((k) => k + 1);
        return;
      }
      router.push('/servers');
      router.refresh();
    } catch {
      setError('Không kết nối được máy chủ. Thử lại sau.');
      setCaptchaKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  }

  if (step === 'rules') {
    return (
      <div>
        <RulesContent />
        <div className="actions" style={{ marginTop: 20 }}>
          <button type="button" className="btn btn-primary" onClick={() => setStep('form')}>
            Tôi đã đọc và đồng ý — tiếp tục đăng ký
          </button>
          <Link href="/login" className="btn btn-ghost">Đã có tài khoản</Link>
        </div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <p className="kicker">Bước 2</p>
      <h1>Tạo tài khoản</h1>
      <p className="lead">Điền thông tin bên dưới. Mỗi IP chỉ được tạo tối đa 2 tài khoản.</p>
      {error ? <div className="alert alert-error">{error}</div> : null}

      <label>
        Email
        <input name="email" type="email" autoComplete="email" required maxLength={120} placeholder="ban@email.com" />
      </label>

      <label>
        Tên đăng nhập
        <input
          name="username"
          type="text"
          autoComplete="username"
          required
          minLength={3}
          maxLength={16}
          pattern="[A-Za-z0-9_]+"
          title="3–16 ký tự: chữ, số, gạch dưới"
          placeholder="vd: rin_01"
        />
      </label>

      <label>
        Mật khẩu
        <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} placeholder="Ít nhất 8 ký tự" />
      </label>

      <label>
        Xác nhận mật khẩu
        <input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={72} />
      </label>

      <CaptchaField resetKey={captchaKey} />

      <label className="row-check">
        <input type="checkbox" name="agreed" value="1" required />
        <span>
          Tôi đã đọc và đồng ý{' '}
          <Link href="/rules" target="_blank">quy định</Link>.
        </span>
      </label>

      <div className="actions">
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Đang tạo tài khoản…' : 'Đăng ký'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setStep('rules')}>
          Xem lại quy định
        </button>
      </div>
    </form>
  );
}
