import React from 'react';
import { TimerPhase } from '../types';

interface CalmMascotProps {
  phase: TimerPhase;
  isRunning: boolean;
}

/**
 * A gentle, low-stimulation animated mascot buddy (Tide Pebble)
 * that breathes calmly during active flow, rests when paused, and smiles on completion.
 */
export const CalmMascot: React.FC<CalmMascotProps> = ({ phase, isRunning }) => {
  const isPaused = !isRunning && (phase === 'prep' || phase === 'active' || phase === 'packup');

  const tone =
    phase === 'prep'
      ? { body: '#38bdf8', cheek: '#7dd3fc', label: 'Warming up' }
      : phase === 'packup'
      ? { body: '#a855f7', cheek: '#d8b4fe', label: 'Winding down' }
      : phase === 'completed'
      ? { body: '#10b981', cheek: '#6ee7b7', label: 'Well anchored' }
      : isPaused
      ? { body: '#a8a29e', cheek: '#d6d3d1', label: 'Resting' }
      : isRunning
      ? { body: '#10b981', cheek: '#6ee7b7', label: 'Breathing with you' }
      : { body: '#78716c', cheek: '#a8a29e', label: 'Ready beside you' };

  return (
    <div
      className="flex items-center gap-2.5 select-none"
      aria-label={`Focus companion: ${tone.label}`}
      title={tone.label}
    >
      <div
        className={`relative w-10 h-10 flex items-center justify-center transition-transform duration-700 ${
          isRunning
            ? 'animate-[breathe_4s_ease-in-out_infinite] motion-reduce:animate-none'
            : phase === 'completed'
            ? 'animate-[gentleHop_1.4s_ease-in-out_2] motion-reduce:animate-none'
            : ''
        }`}
      >
        <svg viewBox="0 0 48 48" className="w-10 h-10 overflow-visible">
          {/* Soft grounding shadow */}
          <ellipse cx="24" cy="43" rx="13" ry="3" fill="currentColor" className="text-stone-300/70 dark:text-stone-700/60" />

          {/* Calm pebble/droplet body */}
          <path
            d="M 24 6 C 34 6, 41 16, 41 27 C 41 36, 34 40, 24 40 C 14 40, 7 36, 7 27 C 7 16, 14 6, 24 6 Z"
            fill={tone.body}
            className="transition-colors duration-500"
          />

          {/* Little sprout leaf on head */}
          <path
            d="M 24 7 C 24 3, 29 1, 31 4 C 29 7, 25 7, 24 7 Z"
            fill={tone.cheek}
            className="transition-colors duration-500"
          />

          {/* Soft cheeks */}
          <circle cx="15" cy="27" r="2.2" fill={tone.cheek} opacity="0.7" />
          <circle cx="33" cy="27" r="2.2" fill={tone.cheek} opacity="0.7" />

          {/* Eyes */}
          {isPaused ? (
            <>
              <path d="M 16 23 Q 18 25 20 23" fill="none" stroke="#fafaf9" strokeWidth="2" strokeLinecap="round" />
              <path d="M 28 23 Q 30 25 32 23" fill="none" stroke="#fafaf9" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : phase === 'completed' ? (
            <>
              <path d="M 16 24 Q 18 21 20 24" fill="none" stroke="#fafaf9" strokeWidth="2" strokeLinecap="round" />
              <path d="M 28 24 Q 30 21 32 24" fill="none" stroke="#fafaf9" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="18" cy="23" r="1.8" fill="#fafaf9" />
              <circle cx="30" cy="23" r="1.8" fill="#fafaf9" />
            </>
          )}

          {/* Mouth */}
          {phase === 'completed' ? (
            <path d="M 20 28 Q 24 33 28 28" fill="none" stroke="#fafaf9" strokeWidth="2" strokeLinecap="round" />
          ) : isPaused ? (
            <line x1="22" y1="29" x2="26" y2="29" stroke="#fafaf9" strokeWidth="1.8" strokeLinecap="round" />
          ) : (
            <path d="M 21 28.5 Q 24 31 27 28.5" fill="none" stroke="#fafaf9" strokeWidth="1.8" strokeLinecap="round" />
          )}
        </svg>
      </div>
      <span className="text-xs font-medium text-stone-500 dark:text-stone-400 whitespace-nowrap">
        {tone.label}
      </span>
    </div>
  );
};
