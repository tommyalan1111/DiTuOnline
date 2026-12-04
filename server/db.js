import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { DATA_DIR } from './config.js';

const db = new DatabaseSync(path.join(DATA_DIR, 'ditu.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL COLLATE NOCASE UNIQUE,
    email         TEXT NOT NULL COLLATE NOCASE UNIQUE,
    pass_hash     TEXT NOT NULL,
    pass_salt     TEXT NOT NULL,
    gender        TEXT CHECK (gender IN ('male','female')),
    temple_id     INTEGER,
    merit         INTEGER NOT NULL DEFAULT 0,
    created_at    INTEGER NOT NULL,
    last_login_at INTEGER
  );

  CREATE TABLE IF NOT EXISTS reset_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    used_at    INTEGER,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    temple_id  INTEGER NOT NULL,
    user_id    INTEGER NOT NULL,
    username   TEXT NOT NULL,
    gender     TEXT,
    text       TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS chat_violations (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL,
    username   TEXT NOT NULL,
    text       TEXT NOT NULL,
    reason     TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_blocks (
    user_id    INTEGER NOT NULL,
    blocked_id INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, blocked_id)
  );

  CREATE TABLE IF NOT EXISTS reports (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_id INTEGER NOT NULL,
    target_id   INTEGER,
    message_id  INTEGER,
    reason      TEXT NOT NULL,
    note        TEXT,
    created_at  INTEGER NOT NULL,
    status      TEXT NOT NULL DEFAULT 'open'
  );

  CREATE TABLE IF NOT EXISTS deletion_requests (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER,
    identifier TEXT NOT NULL,
    reason     TEXT,
    created_at INTEGER NOT NULL,
    status     TEXT NOT NULL DEFAULT 'pending'
  );

  CREATE INDEX IF NOT EXISTS idx_chat_temple ON chat_messages (temple_id, id DESC);
  CREATE INDEX IF NOT EXISTS idx_report_status ON reports (status, id DESC);
  CREATE INDEX IF NOT EXISTS idx_violation_user ON chat_violations (user_id, id DESC);
  CREATE INDEX IF NOT EXISTS idx_reset_user ON reset_tokens (user_id);
`);

const userCols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userCols.includes('mini_day')) db.exec('ALTER TABLE users ADD COLUMN mini_day TEXT');
if (!userCols.includes('mini_earned')) db.exec('ALTER TABLE users ADD COLUMN mini_earned INTEGER NOT NULL DEFAULT 0');
if (!userCols.includes('action_day')) db.exec('ALTER TABLE users ADD COLUMN action_day TEXT');
if (!userCols.includes('action_earned')) db.exec('ALTER TABLE users ADD COLUMN action_earned INTEGER NOT NULL DEFAULT 0');

export default db;
