'use client';

import { useCallback, useEffect, useState } from 'react';

export default function CaptchaField({ resetKey = 0 }) {
  const [svg, setSvg] = useState('');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/captcha', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Không tải được mã xác nhận.');
      }
      setSvg(data.svg);
      setToken(data.token);
    } catch (err) {
      setError(err.message || 'Không tải được mã xác nhận.');
      setSvg('');
      setToken('');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, resetKey]);

  return (
    <div className="form" style={{ gap: 8 }}>
      <input type="hidden" name="captchaToken" value={token} />
      <span style={{ fontSize: 13, fontWeight: 600, color: '#d8deea' }}>Mã xác nhận</span>
      <div className="captcha-box">
        <div className="captcha-art" aria-hidden="true">
          {svg ? (
            <span dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <span style={{ color: '#9aa3b5', fontSize: 12 }}>
              {loading ? 'Đang tải…' : '—'}
            </span>
          )}
        </div>
        <div className="captcha-tools">
          <input
            type="text"
            name="captcha"
            autoComplete="off"
            inputMode="text"
            spellCheck={false}
            required
            maxLength={8}
            placeholder="Nhập 5 ký tự trên ảnh"
            aria-label="Nhập mã xác nhận"
          />
          <button type="button" className="btn btn-ghost" onClick={load} disabled={loading}>
            {loading ? 'Đang lấy mã…' : 'Đổi mã khác'}
          </button>
        </div>
      </div>
      {error ? <div className="alert alert-error">{error}</div> : null}
    </div>
  );
}
