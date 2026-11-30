'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'nro-selected-server';
const REFRESH_MS = 12000;

export default function ServerList({ initialServers = [] }) {
  const [servers, setServers] = useState(initialServers);
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState('');
  const [updatedAt, setUpdatedAt] = useState(new Date());
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) setSelectedId(Number(raw));
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function refresh() {
      try {
        const res = await fetch('/api/servers', { cache: 'no-store' });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setError(data.error || 'Không làm mới được danh sách máy chủ.');
          return;
        }
        setServers(data.servers);
        setUpdatedAt(new Date());
        setError('');
      } catch {
        if (!cancelled) setError('Mất kết nối khi làm mới máy chủ.');
      }
    }
    const id = setInterval(refresh, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  function selectServer(server) {
    if (server.status !== 'online') {
      setNotice('Máy chủ này đang ngoại tuyến, hãy chọn máy khác.');
      return;
    }
    setSelectedId(server.id);
    setNotice('');
    try {
      sessionStorage.setItem(STORAGE_KEY, String(server.id));
    } catch {
      /* ignore */
    }
  }

  function enterGame() {
    const current = servers.find((s) => s.id === selectedId);
    if (!current) return;
    setNotice(
      `Đã ghi nhận lựa chọn «${current.name}». Nút Vào game hiện là giữ chỗ — client game sẽ được mở ở phiên bản sau.`
    );
  }

  const selected = servers.find((s) => s.id === selectedId) || null;

  return (
    <div>
      <div className="server-head">
        <div>
          <p className="kicker">Bước tiếp theo</p>
          <h1>Chọn máy chủ</h1>
          <p className="lead" style={{ marginBottom: 0 }}>
            Trạng thái và số người chơi được làm mới tự động khoảng 12 giây một lần.
          </p>
        </div>
        <div className="meta">
          Cập nhật lúc{' '}
          {updatedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </div>
      </div>

      {error ? <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div> : null}

      <div className="server-grid">
        {servers.map((server) => {
          const online = server.status === 'online';
          const active = selectedId === server.id;
          return (
            <button
              key={server.id}
              type="button"
              className={`server-card${active ? ' is-selected' : ''}${online ? '' : ' is-offline'}`}
              onClick={() => selectServer(server)}
            >
              <p className="server-name">{server.name}</p>
              <span className={`badge ${online ? 'badge-online' : 'badge-offline'}`}>
                {online ? <span className="pulse" /> : null}
                {online ? 'Online' : 'Offline'}
              </span>
              <div className="player-count">
                <strong>{online ? server.player_count : 0}</strong> người chơi
              </div>
            </button>
          );
        })}
      </div>

      {selected ? (
        <div className="confirm">
          <div>
            <p>Bạn đã chọn: <strong>{selected.name}</strong></p>
            <p className="sub">
              {selected.status === 'online' ? 'Online' : 'Offline'} · {selected.player_count} người chơi
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={enterGame} disabled={selected.status !== 'online'}>
            Vào game
          </button>
        </div>
      ) : (
        <p className="meta" style={{ marginTop: 18 }}>Hãy chọn một máy chủ đang online để tiếp tục.</p>
      )}

      {notice ? <div className="alert alert-ok toast" role="status">{notice}</div> : null}
    </div>
  );
}
