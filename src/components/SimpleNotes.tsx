import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  FilePlus2,
  Pin,
  PinOff,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { playTactileClick } from '../lib/audio';
import {
  createSimpleNote,
  loadSimpleNotes,
  saveSimpleNotes,
  SimpleNote,
} from '../lib/notesStore';

interface SimpleNotesProps {
  accentGradient: string;
  cardBg: string;
  borderColor: string;
}

function formatNoteDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });
}

function notePreview(note: SimpleNote): string {
  const firstLine = note.body.trim().split(/\r?\n/)[0] ?? '';
  return firstLine || 'No additional text';
}

export const SimpleNotes: React.FC<SimpleNotesProps> = ({
  accentGradient,
  cardBg,
  borderColor,
}) => {
  const [notes, setNotes] = useState<SimpleNote[]>(() => loadSimpleNotes());
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const initial = loadSimpleNotes();
    return initial.length > 0 ? initial[0].id : null;
  });
  const [query, setQuery] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);
  const [storageError, setStorageError] = useState(false);

  const sortedNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((note) => {
        if (!q) return true;
        return (
          note.title.toLowerCase().includes(q) ||
          note.body.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return (
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
  }, [notes, query]);

  const selectedNote =
    notes.find((note) => note.id === selectedId) ?? null;

  useEffect(() => {
    if (
      selectedId &&
      !notes.some((note) => note.id === selectedId)
    ) {
      setSelectedId(sortedNotes[0]?.id ?? null);
    }
  }, [notes, selectedId, sortedNotes]);

  useEffect(() => {
    const ok = saveSimpleNotes(notes);
    setStorageError(!ok);
    if (!ok) return;
    setSavedFlash(true);
    const timeout = window.setTimeout(() => setSavedFlash(false), 1200);
    return () => window.clearTimeout(timeout);
  }, [notes]);

  const handleCreate = () => {
    playTactileClick();
    const note = createSimpleNote();
    setNotes((prev) => [note, ...prev]);
    setSelectedId(note.id);
    setQuery('');
  };

  const handleUpdate = (patch: Partial<Pick<SimpleNote, 'title' | 'body'>>) => {
    if (!selectedNote) return;
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((note) =>
        note.id === selectedNote.id
          ? { ...note, ...patch, updatedAt: now }
          : note
      )
    );
  };

  const handleTogglePin = (id: string) => {
    playTactileClick();
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id
          ? { ...note, pinned: !note.pinned, updatedAt: new Date().toISOString() }
          : note
      )
    );
  };

  const handleDelete = (id: string) => {
    playTactileClick();
    setNotes((prev) => prev.filter((note) => note.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
    }
  };

  return (
    <section
      id="simple-notes-section"
      className="w-full space-y-4"
      aria-label="Simple Notes"
    >
      <div
        style={{ backgroundColor: cardBg, borderColor }}
        className="w-full rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <span
            style={{ background: accentGradient }}
            className="w-9 h-9 rounded-xl text-white flex items-center justify-center shadow-xs shrink-0"
          >
            <StickyNote className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Simple Notes
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Quick thoughts saved locally — {notes.length}{' '}
              {notes.length === 1 ? 'note' : 'notes'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-medium flex items-center gap-1 transition-opacity ${
              storageError
                ? 'text-rose-600 dark:text-rose-400'
                : savedFlash
                ? 'text-emerald-600 dark:text-emerald-400 opacity-100'
                : 'text-stone-400 dark:text-stone-500 opacity-70'
            }`}
            role="status"
          >
            {storageError ? (
              'Storage unavailable'
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                Saved locally
              </>
            )}
          </span>
          <button
            id="new-note-btn"
            type="button"
            onClick={handleCreate}
            style={{ background: accentGradient }}
            className="min-h-[40px] px-3.5 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 hover:brightness-105 active:brightness-95 shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="w-4 h-4" />
            New note
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Notes list */}
        <div
          style={{ backgroundColor: cardBg, borderColor }}
          className="lg:col-span-5 rounded-2xl border p-3 space-y-3"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="notes-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          {sortedNotes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-200 dark:border-stone-700 px-4 py-8 text-center space-y-1.5">
              <StickyNote className="w-6 h-6 mx-auto text-stone-300 dark:text-stone-600" />
              <p className="text-sm font-semibold text-stone-700 dark:text-stone-200">
                {query.trim() ? 'No matching notes' : 'No notes yet'}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {query.trim()
                  ? 'Try a different search.'
                  : 'Tap “New note” to jot something down.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {sortedNotes.map((note) => {
                const isSelected = note.id === selectedId;
                return (
                  <li key={note.id}>
                    <div
                      className={`group rounded-xl border transition-colors ${
                        isSelected
                          ? 'border-transparent shadow-xs'
                          : 'border-stone-200 dark:border-stone-700 hover:border-stone-300 dark:hover:border-stone-600'
                      }`}
                      style={
                        isSelected
                          ? {
                              background: `${accentGradient}`,
                            }
                          : undefined
                      }
                    >
                      {isSelected ? (
                        <div className="rounded-xl bg-white/90 dark:bg-stone-900/85 m-[1px] p-2.5">
                          <NoteListItem
                            note={note}
                            onSelect={() => setSelectedId(note.id)}
                            onTogglePin={() => handleTogglePin(note.id)}
                            onDelete={() => handleDelete(note.id)}
                          />
                        </div>
                      ) : (
                        <div className="p-2.5">
                          <NoteListItem
                            note={note}
                            onSelect={() => setSelectedId(note.id)}
                            onTogglePin={() => handleTogglePin(note.id)}
                            onDelete={() => handleDelete(note.id)}
                          />
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Note editor */}
        <div
          style={{ backgroundColor: cardBg, borderColor }}
          className="lg:col-span-7 rounded-2xl border p-4 min-h-[380px] flex flex-col"
        >
          {selectedNote ? (
            <div className="flex-1 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-400 dark:text-stone-500">
                  {selectedNote.pinned ? 'Pinned note' : 'Note'} · Updated{' '}
                  {formatNoteDate(selectedNote.updatedAt)}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePin(selectedNote.id)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:border-stone-400 flex items-center gap-1.5 cursor-pointer"
                    title={selectedNote.pinned ? 'Unpin note' : 'Pin note'}
                  >
                    {selectedNote.pinned ? (
                      <PinOff className="w-3.5 h-3.5" />
                    ) : (
                      <Pin className="w-3.5 h-3.5" />
                    )}
                    {selectedNote.pinned ? 'Unpin' : 'Pin'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(selectedNote.id)}
                    className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:border-rose-300 flex items-center gap-1.5 cursor-pointer"
                    title="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <input
                id="note-title-input"
                type="text"
                value={selectedNote.title}
                onChange={(e) => handleUpdate({ title: e.target.value })}
                placeholder="Note title"
                maxLength={120}
                className="w-full bg-transparent text-lg font-bold text-stone-900 dark:text-stone-100 placeholder:text-stone-300 dark:placeholder:text-stone-600 focus:outline-none"
              />

              <textarea
                id="note-body-input"
                value={selectedNote.body}
                onChange={(e) => handleUpdate({ body: e.target.value })}
                placeholder="Write anything..."
                className="flex-1 min-h-[260px] w-full resize-y rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/60 p-3 text-sm leading-relaxed text-stone-800 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />

              <div className="flex items-center justify-between text-[11px] text-stone-400 dark:text-stone-500">
                <span>Plain text · autosaved on this device</span>
                <span className="tabular-nums">
                  {selectedNote.body.trim().length} characters
                </span>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-12">
              <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-stone-800 flex items-center justify-center">
                <StickyNote className="w-6 h-6 text-stone-400 dark:text-stone-500" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-800 dark:text-stone-100">
                  {notes.length > 0
                    ? 'Select a note to edit'
                    : 'Capture a quick thought'}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 max-w-xs">
                  Simple notes are stored locally on this device and never touch
                  your timer session.
                </p>
              </div>
              {notes.length === 0 && (
                <button
                  type="button"
                  onClick={handleCreate}
                  style={{ background: accentGradient }}
                  className="min-h-[40px] px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 hover:brightness-105 cursor-pointer"
                >
                  <FilePlus2 className="w-4 h-4" />
                  Create first note
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

interface NoteListItemProps {
  note: SimpleNote;
  onSelect: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
}

const NoteListItem: React.FC<NoteListItemProps> = ({
  note,
  onSelect,
  onTogglePin,
  onDelete,
}) => {
  return (
    <div className="flex items-start gap-2">
      <button
        type="button"
        onClick={onSelect}
        className="flex-1 min-w-0 text-left cursor-pointer"
      >
        <div className="flex items-center gap-1.5">
          {note.pinned && (
            <Pin className="w-3 h-3 text-amber-500 shrink-0 fill-current" />
          )}
          <span
            className={`text-sm font-semibold truncate ${
              note.title.trim()
                ? 'text-stone-900 dark:text-stone-100'
                : 'text-stone-400 dark:text-stone-500 italic'
            }`}
          >
            {note.title.trim() || 'Untitled note'}
          </span>
        </div>
        <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
          {notePreview(note)}
        </p>
        <span className="text-[10px] text-stone-400 dark:text-stone-500 mt-1 block">
          {formatNoteDate(note.updatedAt)}
        </span>
      </button>

      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onTogglePin}
          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
          title={note.pinned ? 'Unpin note' : 'Pin note'}
          className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
        >
          {note.pinned ? (
            <Pin className="w-3.5 h-3.5 fill-current text-amber-500" />
          ) : (
            <Pin className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete note"
          title="Delete note"
          className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export default SimpleNotes;
