import { FocusSession } from '../types';

const DB_NAME = 'visual_time_anchor_db';
const DB_VERSION = 1;
const SESSIONS_STORE = 'sessions';
const QUEUE_STORE = 'sync_queue';
const LAST_INTENTION_KEY = 'vta_last_intention';
const RECENT_INTENTIONS_KEY = 'vta_recent_intentions';

export interface SyncOperation {
  operationId: string;
  type: 'upsert_session' | 'delete_session' | 'clear_sessions';
  session?: FocusSession;
  sessionId?: string;
  createdAt: string;
}

export interface SyncResult {
  sessions: FocusSession[];
  pendingCount: number;
  syncedOk: boolean;
}

function normalizeSession(s: FocusSession): FocusSession {
  return {
    ...s,
    overtimeSeconds: s.overtimeSeconds ?? 0,
    mode: s.mode ?? (s.usedStartSmall ? 'start-small' : 'focus-block'),
    pauseEvents: Array.isArray(s.pauseEvents) ? s.pauseEvents : [],
    timelineEvents: Array.isArray(s.timelineEvents) ? s.timelineEvents : [],
  };
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SESSIONS_STORE)) {
        db.createObjectStore(SESSIONS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'operationId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return await new Promise<T[]>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as T[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(`vta_fallback_${storeName}`);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  }
}

async function idbPut<T>(storeName: string, item: T): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await idbGetAll<Record<string, unknown>>(storeName);
    const key = storeName === SESSIONS_STORE ? 'id' : 'operationId';
    const itemRec = item as unknown as Record<string, unknown>;
    const filtered = existing.filter((x) => x[key] !== itemRec[key]);
    filtered.push(itemRec);
    localStorage.setItem(`vta_fallback_${storeName}`, JSON.stringify(filtered));
  }
}

async function idbDelete(storeName: string, keyValue: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(keyValue);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await idbGetAll<Record<string, unknown>>(storeName);
    const key = storeName === SESSIONS_STORE ? 'id' : 'operationId';
    const filtered = existing.filter((x) => x[key] !== keyValue);
    localStorage.setItem(`vta_fallback_${storeName}`, JSON.stringify(filtered));
  }
}

async function idbReplaceSessions(sessions: FocusSession[]): Promise<void> {
  const normalized = sessions.map(normalizeSession);
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SESSIONS_STORE, 'readwrite');
      const store = tx.objectStore(SESSIONS_STORE);
      store.clear();
      for (const s of normalized) {
        store.put(s);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(`vta_fallback_${SESSIONS_STORE}`, JSON.stringify(normalized));
  }
}

function sortSessionsNewest(sessions: FocusSession[]): FocusSession[] {
  return [...sessions]
    .map(normalizeSession)
    .sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime());
}

export function getLastIntention(): string {
  try {
    return localStorage.getItem(LAST_INTENTION_KEY) ?? '';
  } catch {
    return '';
  }
}

export function getRecentIntentions(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_INTENTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, 3);
      }
    }
    const single = getLastIntention();
    return single ? [single] : [];
  } catch {
    return [];
  }
}

export function saveLastIntention(intention: string): string[] {
  const trimmed = intention.trim();
  if (!trimmed) return getRecentIntentions();
  try {
    localStorage.setItem(LAST_INTENTION_KEY, trimmed);
    const existing = getRecentIntentions().filter(
      (item) => item.toLowerCase() !== trimmed.toLowerCase()
    );
    const next = [trimmed, ...existing].slice(0, 3);
    localStorage.setItem(RECENT_INTENTIONS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [trimmed];
  }
}

export async function loadLocalSessions(): Promise<{
  sessions: FocusSession[];
  pendingCount: number;
}> {
  const [sessions, queue] = await Promise.all([
    idbGetAll<FocusSession>(SESSIONS_STORE),
    idbGetAll<SyncOperation>(QUEUE_STORE),
  ]);
  return {
    sessions: sortSessionsNewest(sessions),
    pendingCount: queue.length,
  };
}

export async function enqueueSessionSave(session: FocusSession): Promise<SyncResult> {
  const normalized = normalizeSession(session);
  if (normalized.intention.trim()) {
    saveLastIntention(normalized.intention);
  }

  await idbPut(SESSIONS_STORE, normalized);

  const op: SyncOperation = {
    operationId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: 'upsert_session',
    session: normalized,
    createdAt: new Date().toISOString(),
  };
  await idbPut(QUEUE_STORE, op);

  return flushSyncQueue();
}

export async function enqueueSessionDelete(sessionId: string): Promise<SyncResult> {
  await idbDelete(SESSIONS_STORE, sessionId);

  const op: SyncOperation = {
    operationId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: 'delete_session',
    sessionId,
    createdAt: new Date().toISOString(),
  };
  await idbPut(QUEUE_STORE, op);

  return flushSyncQueue();
}

export async function enqueueSessionsClear(): Promise<SyncResult> {
  await idbReplaceSessions([]);

  const op: SyncOperation = {
    operationId: `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: 'clear_sessions',
    createdAt: new Date().toISOString(),
  };
  await idbPut(QUEUE_STORE, op);

  return flushSyncQueue();
}

export async function flushSyncQueue(): Promise<SyncResult> {
  const localSessions = await idbGetAll<FocusSession>(SESSIONS_STORE);
  const queue = (await idbGetAll<SyncOperation>(QUEUE_STORE)).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      sessions: sortSessionsNewest(localSessions),
      pendingCount: queue.length,
      syncedOk: false,
    };
  }

  try {
    if (queue.length > 0) {
      const resp = await fetch('/api/sessions/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operations: queue }),
      });
      if (!resp.ok) throw new Error(`Sync HTTP ${resp.status}`);
      const data = (await resp.json()) as {
        syncedOperationIds?: string[];
        sessions?: FocusSession[];
      };

      const syncedSet = new Set(data.syncedOperationIds ?? []);
      for (const op of queue) {
        if (syncedSet.has(op.operationId)) {
          await idbDelete(QUEUE_STORE, op.operationId);
        }
      }

      if (Array.isArray(data.sessions)) {
        await idbReplaceSessions(data.sessions);
        const remainingQueue = await idbGetAll<SyncOperation>(QUEUE_STORE);
        return {
          sessions: sortSessionsNewest(data.sessions),
          pendingCount: remainingQueue.length,
          syncedOk: true,
        };
      }
    } else {
      const resp = await fetch('/api/sessions');
      if (!resp.ok) throw new Error(`Fetch HTTP ${resp.status}`);
      const data = (await resp.json()) as { sessions?: FocusSession[] };
      if (Array.isArray(data.sessions)) {
        const serverIds = new Set(data.sessions.map((s) => s.id));
        const merged = [...data.sessions];
        for (const loc of localSessions) {
          if (!serverIds.has(loc.id)) {
            merged.push(loc);
          }
        }
        await idbReplaceSessions(merged);
        return {
          sessions: sortSessionsNewest(merged),
          pendingCount: 0,
          syncedOk: true,
        };
      }
    }
  } catch {
    // Offline or server temporarily unreachable — keep queue intact
  }

  const remainingQueue = await idbGetAll<SyncOperation>(QUEUE_STORE);
  return {
    sessions: sortSessionsNewest(localSessions),
    pendingCount: remainingQueue.length,
    syncedOk: false,
  };
}
