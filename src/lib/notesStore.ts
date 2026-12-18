export interface SimpleNote {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'vta_simple_notes_v1';

function normalizeNote(raw: Partial<SimpleNote>): SimpleNote | null {
  if (!raw || typeof raw.id !== 'string') return null;
  const now = new Date().toISOString();
  return {
    id: raw.id,
    title: typeof raw.title === 'string' ? raw.title : '',
    body: typeof raw.body === 'string' ? raw.body : '',
    pinned: Boolean(raw.pinned),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
  };
}

export function loadSimpleNotes(): SimpleNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeNote(item as Partial<SimpleNote>))
      .filter((note): note is SimpleNote => note !== null);
  } catch {
    return [];
  }
}

export function saveSimpleNotes(notes: SimpleNote[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    return true;
  } catch {
    return false;
  }
}

export function createSimpleNote(): SimpleNote {
  const now = new Date().toISOString();
  return {
    id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: '',
    body: '',
    pinned: false,
    createdAt: now,
    updatedAt: now,
  };
}
