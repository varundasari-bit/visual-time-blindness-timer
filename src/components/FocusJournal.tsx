import React, { useMemo } from 'react';
import { RefreshCw, Trash2, Sparkles } from 'lucide-react';
import { FocusSession } from '../types';
import { generateCalmInsight, getTotalMinutesFocused } from '../lib/insights';
import { playTactileClick } from '../lib/audio';

interface FocusJournalProps {
  sessions: FocusSession[];
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  onSyncNow: () => void;
  onDeleteSession: (id: string) => void;
  onClearAllSessions: () => void;
  onReuseIntention: (intention: string) => void;
}

export const FocusJournal: React.FC<FocusJournalProps> = ({
  sessions,
  isOnline,
  pendingCount,
  isSyncing,
  onSyncNow,
  onDeleteSession,
  onClearAllSessions,
  onReuseIntention,
}) => {
  const insightLine = useMemo(() => generateCalmInsight(sessions), [sessions]);
  const totalMinutesFocused = useMemo(
    () => getTotalMinutesFocused(sessions),
    [sessions]
  );

  const formatTimestamp = (iso: string) => {
    try {
      const date = new Date(iso);
      return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <section
      id="focus-journal-panel"
      aria-label="Gentle Session Journal and Pattern Notes"
      className="w-full bg-white dark:bg-stone-900 rounded-3xl p-5 sm:p-6 border border-stone-200 dark:border-stone-800 shadow-xs space-y-5 text-stone-900 dark:text-stone-100"
    >
      {/* Header + Sync Status + Total Minutes Focused */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            Focus Journal
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
            {sessions.length === 0
              ? 'No sessions recorded yet'
              : `${totalMinutesFocused}m focused · ${sessions.length} ${
                  sessions.length === 1 ? 'entry' : 'entries'
                } · ${
                  isOnline
                    ? pendingCount > 0
                      ? `${pendingCount} waiting to sync`
                      : 'Synced to SQLite'
                    : `Offline · ${pendingCount} queued locally`
                }`}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            id="journal-sync-btn"
            type="button"
            onClick={() => {
              playTactileClick();
              onSyncNow();
            }}
            disabled={!isOnline || isSyncing}
            className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
            title="Reconcile local queue with SQLite database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing' : 'Sync'}</span>
          </button>

          {sessions.length > 0 && (
            <button
              id="journal-clear-btn"
              type="button"
              onClick={() => {
                playTactileClick();
                onClearAllSessions();
              }}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-500 dark:text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
              title="Clear saved session history"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Single Calm Pattern Note Banner */}
      <div
        id="journal-calm-insight"
        className="rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 px-4 py-3 flex items-start gap-2.5 text-stone-700 dark:text-stone-200"
      >
        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <p className="text-sm leading-relaxed">
          <span className="font-semibold">Pattern Note: </span>
          <span>{insightLine}</span>
        </p>
      </div>

      {/* Session List */}
      {sessions.length === 0 ? (
        <div className="py-8 text-center text-xs text-stone-400 dark:text-stone-500">
          Finish a focus block or tap Save Early to build your rhythm log.
        </div>
      ) : (
        <ul className="divide-y divide-stone-100 dark:divide-stone-800 max-h-[460px] overflow-y-auto pr-1">
          {sessions.map((session) => {
            const actualDisplay =
              session.actualMinutes < 1
                ? `${Math.max(1, Math.round(session.actualMinutes * 60))}s`
                : `${Math.round(session.actualMinutes)}m`;
            const checkpoints = (session.timelineEvents ?? []).filter(
              (ev) => ev.type === 'checkpoint'
            );
            const pauses = session.pauseEvents ?? [];
            const lastPause =
              pauses.length > 0 ? pauses[pauses.length - 1] : null;

            return (
              <li
                key={session.id}
                className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (session.intention) {
                          playTactileClick();
                          onReuseIntention(session.intention);
                        }
                      }}
                      disabled={!session.intention}
                      className={`text-sm font-semibold text-left truncate ${
                        session.intention
                          ? 'text-stone-900 dark:text-stone-100 hover:text-emerald-600 dark:hover:text-emerald-400 cursor-pointer'
                          : 'text-stone-400 dark:text-stone-500 italic cursor-default'
                      }`}
                      title={
                        session.intention
                          ? 'Tap to reuse this intention'
                          : 'Unlabeled focus session'
                      }
                    >
                      {session.intention || 'Quiet focus block'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    <span
                      className={
                        session.status === 'completed'
                          ? 'font-medium text-emerald-700 dark:text-emerald-400'
                          : 'font-medium text-amber-700 dark:text-amber-400'
                      }
                    >
                      {session.status === 'completed'
                        ? 'Completed'
                        : 'Saved Early'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {actualDisplay} / {session.plannedMinutes}m
                    </span>
                    {(session.overtimeSeconds ?? 0) > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          +{Math.round((session.overtimeSeconds ?? 0) / 60)}m flow
                        </span>
                      </>
                    )}
                    {checkpoints.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {checkpoints.length}{' '}
                          {checkpoints.length === 1 ? 'mark' : 'marks'} (
                          {checkpoints
                            .map((c) => `${Math.max(1, Math.round(c.minuteOffset))}m`)
                            .join(', ')}
                          )
                        </span>
                      </>
                    )}
                    {lastPause && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Paused @ {Math.max(1, Math.round(lastPause.minuteOffset))}m (
                          {lastPause.reason})
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span>{formatTimestamp(session.endedAt)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    onDeleteSession(session.id);
                  }}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer shrink-0"
                  aria-label="Delete journal entry"
                  title="Delete entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
