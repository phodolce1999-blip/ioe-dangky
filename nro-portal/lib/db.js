import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const DEFAULT_RELATIVE = path.join('data', 'nro.db');

const SEED_SERVERS = [
  { name: 'Máy chủ 1 · Tinh Vân', status: 'online', player_count: 214 },
  { name: 'Máy chủ 2 · Cực Quang', status: 'online', player_count: 167 },
  { name: 'Máy chủ 3 · Hoàng Hôn', status: 'online', player_count: 89 },
  { name: 'Máy chủ 4 · Huyền Vũ', status: 'offline', player_count: 0 },
];

let instance = null;

function resolveDbPath() {
  const fromEnv = process.env.DATABASE_PATH;
  if (fromEnv && fromEnv.trim()) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.join(process.cwd(), fromEnv);
  }
  return path.join(process.cwd(), DEFAULT_RELATIVE);
}

function applySchema(db) {
  const schemaPath = path.join(process.cwd(), 'db', 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(sql);

  const count = db.prepare('SELECT COUNT(*) AS n FROM servers').get().n;
  if (count === 0) {
    const insert = db.prepare(
      'INSERT INTO servers (name, status, player_count) VALUES (@name, @status, @player_count)'
    );
    const tx = db.transaction((rows) => {
      for (const row of rows) insert.run(row);
    });
    tx(SEED_SERVERS);
  }
}

export function getDb() {
  if (instance) return instance;
  const dbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  applySchema(db);
  instance = db;
  return instance;
}

export function countUsersByIp(ip) {
  const row = getDb()
    .prepare('SELECT COUNT(*) AS n FROM users WHERE ip = ?')
    .get(ip);
  return row?.n ?? 0;
}

export const MAX_ACCOUNTS_PER_IP = 2;

export function findUserByLogin(identifier) {
  const value = String(identifier || '').trim();
  if (!value) return null;
  return getDb()
    .prepare(
      'SELECT id, email, username, password_hash, ip, created_at FROM users WHERE email = ? OR username = ?'
    )
    .get(value, value);
}

export function createUser({ email, username, passwordHash, ip }) {
  const result = getDb()
    .prepare(
      'INSERT INTO users (email, username, password_hash, ip) VALUES (?, ?, ?, ?)'
    )
    .run(email, username, passwordHash, ip);
  return getDb()
    .prepare(
      'SELECT id, email, username, ip, created_at FROM users WHERE id = ?'
    )
    .get(result.lastInsertRowid);
}

export function listServers() {
  return getDb()
    .prepare(
      'SELECT id, name, status, player_count FROM servers ORDER BY id ASC'
    )
    .all();
}

let lastNudge = 0;

export function nudgeOnlinePlayerCounts() {
  const now = Date.now();
  if (now - lastNudge < 8000) return listServers();
  lastNudge = now;
  const db = getDb();
  const online = db
    .prepare("SELECT id, player_count FROM servers WHERE status = 'online'")
    .all();
  const update = db.prepare('UPDATE servers SET player_count = ? WHERE id = ?');
  const tx = db.transaction(() => {
    for (const row of online) {
      const delta = Math.floor(Math.random() * 9) - 3;
      const next = Math.max(12, row.player_count + delta);
      update.run(next, row.id);
    }
  });
  tx();
  return listServers();
}
