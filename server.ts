import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'focus.db');
const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    intention TEXT NOT NULL DEFAULT '',
    planned_minutes INTEGER NOT NULL,
    actual_minutes REAL NOT NULL,
    overtime_seconds INTEGER NOT NULL DEFAULT 0,
    mode TEXT NOT NULL DEFAULT 'start-small',
    status TEXT NOT NULL CHECK (status IN ('completed', 'partial')),
    used_start_small INTEGER NOT NULL DEFAULT 0,
    vessel_type TEXT NOT NULL DEFAULT 'cylinder',
    started_at TEXT NOT NULL,
    ended_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS pause_events (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    minute_offset REAL NOT NULL,
    reason TEXT NOT NULL,
    phase TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS timeline_events (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    minute_offset REAL NOT NULL,
    label TEXT NOT NULL,
    phase TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
  );
`);

// Safe idempotent migrations for pre-existing focus.db files
for (const alterSql of [
  "ALTER TABLE sessions ADD COLUMN overtime_seconds INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE sessions ADD COLUMN mode TEXT NOT NULL DEFAULT 'start-small'",
]) {
  try {
    db.exec(alterSql);
  } catch {
    // Column already exists
  }
}

interface PauseEventRow {
  id: string;
  session_id: string;
  minute_offset: number;
  reason: string;
  phase: string;
  created_at: string;
}

interface TimelineEventRow {
  id: string;
  session_id: string;
  event_type: 'checkpoint' | 'pause';
  minute_offset: number;
  label: string;
  phase: string;
  created_at: string;
}

interface SessionRow {
  id: string;
  intention: string;
  planned_minutes: number;
  actual_minutes: number;
  overtime_seconds: number;
  mode: 'start-small' | 'focus-block' | 'calm-reset';
  status: 'completed' | 'partial';
  used_start_small: number;
  vessel_type: 'cylinder' | 'hourglass' | 'chronometer';
  started_at: string;
  ended_at: string;
  updated_at: string;
}

interface IncomingPauseEvent {
  id: string;
  minuteOffset: number;
  reason: string;
  phase: string;
  createdAt: string;
}

interface IncomingTimelineEvent {
  id: string;
  type: 'checkpoint' | 'pause';
  minuteOffset: number;
  label: string;
  phase: string;
  createdAt: string;
}

interface IncomingSession {
  id: string;
  intention: string;
  plannedMinutes: number;
  actualMinutes: number;
  overtimeSeconds?: number;
  mode?: 'start-small' | 'focus-block' | 'calm-reset';
  status: 'completed' | 'partial';
  usedStartSmall: boolean;
  vesselType: 'cylinder' | 'hourglass' | 'chronometer';
  startedAt: string;
  endedAt: string;
  updatedAt: string;
  pauseEvents: IncomingPauseEvent[];
  timelineEvents?: IncomingTimelineEvent[];
}

interface SyncOperation {
  operationId: string;
  type: 'upsert_session' | 'delete_session' | 'clear_sessions';
  session?: IncomingSession;
  sessionId?: string;
}

function readAllSessions() {
  const sessionRows = db
    .prepare('SELECT * FROM sessions ORDER BY ended_at DESC LIMIT 200')
    .all() as unknown as SessionRow[];
  const pauseRows = db
    .prepare('SELECT * FROM pause_events ORDER BY created_at ASC')
    .all() as unknown as PauseEventRow[];
  const timelineRows = db
    .prepare('SELECT * FROM timeline_events ORDER BY created_at ASC')
    .all() as unknown as TimelineEventRow[];

  const pausesBySession = new Map<string, IncomingPauseEvent[]>();
  for (const row of pauseRows) {
    const existing = pausesBySession.get(row.session_id) ?? [];
    existing.push({
      id: row.id,
      minuteOffset: row.minute_offset,
      reason: row.reason,
      phase: row.phase,
      createdAt: row.created_at,
    });
    pausesBySession.set(row.session_id, existing);
  }

  const timelineBySession = new Map<string, IncomingTimelineEvent[]>();
  for (const row of timelineRows) {
    const existing = timelineBySession.get(row.session_id) ?? [];
    existing.push({
      id: row.id,
      type: row.event_type === 'pause' ? 'pause' : 'checkpoint',
      minuteOffset: row.minute_offset,
      label: row.label,
      phase: row.phase,
      createdAt: row.created_at,
    });
    timelineBySession.set(row.session_id, existing);
  }

  return sessionRows.map((row) => ({
    id: row.id,
    intention: row.intention,
    plannedMinutes: row.planned_minutes,
    actualMinutes: row.actual_minutes,
    overtimeSeconds: row.overtime_seconds ?? 0,
    mode: row.mode ?? (row.used_start_small ? 'start-small' : 'focus-block'),
    status: row.status,
    usedStartSmall: Boolean(row.used_start_small),
    vesselType:
      row.vessel_type === 'hourglass' || row.vessel_type === 'chronometer'
        ? row.vessel_type
        : 'cylinder',
    startedAt: row.started_at,
    endedAt: row.ended_at,
    updatedAt: row.updated_at,
    pauseEvents: pausesBySession.get(row.id) ?? [],
    timelineEvents: timelineBySession.get(row.id) ?? [],
  }));
}

const upsertSessionStmt = db.prepare(`
  INSERT INTO sessions (
    id, intention, planned_minutes, actual_minutes, overtime_seconds, mode, status,
    used_start_small, vessel_type, started_at, ended_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    intention = excluded.intention,
    planned_minutes = excluded.planned_minutes,
    actual_minutes = excluded.actual_minutes,
    overtime_seconds = excluded.overtime_seconds,
    mode = excluded.mode,
    status = excluded.status,
    used_start_small = excluded.used_start_small,
    vessel_type = excluded.vessel_type,
    started_at = excluded.started_at,
    ended_at = excluded.ended_at,
    updated_at = excluded.updated_at
  WHERE excluded.updated_at >= sessions.updated_at
`);

const upsertPauseStmt = db.prepare(`
  INSERT INTO pause_events (id, session_id, minute_offset, reason, phase, created_at)
  VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    minute_offset = excluded.minute_offset,
    reason = excluded.reason,
    phase = excluded.phase,
    created_at = excluded.created_at
`);

const upsertTimelineStmt = db.prepare(`
  INSERT INTO timeline_events (id, session_id, event_type, minute_offset, label, phase, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    event_type = excluded.event_type,
    minute_offset = excluded.minute_offset,
    label = excluded.label,
    phase = excluded.phase,
    created_at = excluded.created_at
`);

const deleteSessionStmt = db.prepare('DELETE FROM sessions WHERE id = ?');
const deleteSessionPausesStmt = db.prepare('DELETE FROM pause_events WHERE session_id = ?');
const deleteSessionTimelineStmt = db.prepare('DELETE FROM timeline_events WHERE session_id = ?');

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storage: 'sqlite' });
  });

  app.get('/api/sessions', (_req, res) => {
    try {
      res.json({ sessions: readAllSessions() });
    } catch (err) {
      console.error('Failed to read sessions:', err);
      res.status(500).json({ error: 'Failed to read sessions' });
    }
  });

  app.post('/api/sessions/sync', (req, res) => {
    const body = req.body as { operations?: SyncOperation[] } | undefined;
    const operations = Array.isArray(body?.operations) ? body.operations : [];
    const syncedOperationIds: string[] = [];

    try {
      db.exec('BEGIN');
      for (const op of operations) {
        if (!op || typeof op.operationId !== 'string') continue;

        if (op.type === 'upsert_session' && op.session && typeof op.session.id === 'string') {
          const s = op.session;
          const vesselType =
            s.vesselType === 'hourglass' || s.vesselType === 'chronometer'
              ? s.vesselType
              : 'cylinder';
          const mode =
            s.mode === 'focus-block' || s.mode === 'calm-reset'
              ? s.mode
              : s.usedStartSmall
              ? 'start-small'
              : 'focus-block';

          upsertSessionStmt.run(
            s.id,
            String(s.intention ?? '').slice(0, 200),
            Math.max(1, Math.round(Number(s.plannedMinutes) || 1)),
            Math.max(0, Number(s.actualMinutes) || 0),
            Math.max(0, Math.round(Number(s.overtimeSeconds) || 0)),
            mode,
            s.status === 'partial' ? 'partial' : 'completed',
            s.usedStartSmall ? 1 : 0,
            vesselType,
            String(s.startedAt || new Date().toISOString()),
            String(s.endedAt || new Date().toISOString()),
            String(s.updatedAt || new Date().toISOString())
          );

          if (Array.isArray(s.pauseEvents)) {
            for (const p of s.pauseEvents) {
              if (!p || typeof p.id !== 'string') continue;
              upsertPauseStmt.run(
                p.id,
                s.id,
                Math.max(0, Number(p.minuteOffset) || 0),
                String(p.reason || 'Needed a breath').slice(0, 60),
                String(p.phase || 'active').slice(0, 20),
                String(p.createdAt || new Date().toISOString())
              );
            }
          }

          if (Array.isArray(s.timelineEvents)) {
            for (const t of s.timelineEvents) {
              if (!t || typeof t.id !== 'string') continue;
              upsertTimelineStmt.run(
                t.id,
                s.id,
                t.type === 'pause' ? 'pause' : 'checkpoint',
                Math.max(0, Number(t.minuteOffset) || 0),
                String(t.label || 'Milestone').slice(0, 80),
                String(t.phase || 'active').slice(0, 20),
                String(t.createdAt || new Date().toISOString())
              );
            }
          }

          syncedOperationIds.push(op.operationId);
        } else if (op.type === 'delete_session' && typeof op.sessionId === 'string') {
          deleteSessionTimelineStmt.run(op.sessionId);
          deleteSessionPausesStmt.run(op.sessionId);
          deleteSessionStmt.run(op.sessionId);
          syncedOperationIds.push(op.operationId);
        } else if (op.type === 'clear_sessions') {
          db.exec('DELETE FROM timeline_events; DELETE FROM pause_events; DELETE FROM sessions;');
          syncedOperationIds.push(op.operationId);
        }
      }
      db.exec('COMMIT');

      res.json({
        syncedOperationIds,
        sessions: readAllSessions(),
      });
    } catch (err) {
      db.exec('ROLLBACK');
      console.error('Sync failed:', err);
      res.status(500).json({ error: 'Sync failed' });
    }
  });

  app.delete('/api/sessions', (_req, res) => {
    try {
      db.exec('BEGIN');
      db.exec('DELETE FROM timeline_events; DELETE FROM pause_events; DELETE FROM sessions;');
      db.exec('COMMIT');
      res.json({ cleared: true });
    } catch (err) {
      db.exec('ROLLBACK');
      console.error('Clear failed:', err);
      res.status(500).json({ error: 'Clear failed' });
    }
  });

  app.delete('/api/sessions/:id', (req, res) => {
    try {
      const id = req.params.id;
      db.exec('BEGIN');
      deleteSessionTimelineStmt.run(id);
      deleteSessionPausesStmt.run(id);
      deleteSessionStmt.run(id);
      db.exec('COMMIT');
      res.json({ deleted: id });
    } catch (err) {
      db.exec('ROLLBACK');
      console.error('Delete failed:', err);
      res.status(500).json({ error: 'Delete failed' });
    }
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Visual Time Anchor server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
