import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { playTactileClick } from '../lib/audio';

interface DurationInputProps {
  totalSeconds: number;
  onChange: (seconds: number) => void;
  onConfirmAndStart: (seconds: number) => void;
  disabled?: boolean;
  accentGradient?: string;
}

function splitHMS(totalSecs: number) {
  const safe = Math.max(1, Math.floor(totalSecs));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return { h, m, s };
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export const DurationInput: React.FC<DurationInputProps> = ({
  totalSeconds,
  onChange,
  onConfirmAndStart,
  disabled = false,
  accentGradient,
}) => {
  const initial = splitHMS(totalSeconds);
  const [hours, setHours] = useState<string>(pad2(initial.h));
  const [minutes, setMinutes] = useState<string>(pad2(initial.m));
  const [seconds, setSeconds] = useState<string>(pad2(initial.s));
  const [focusedField, setFocusedField] = useState<'h' | 'm' | 's' | null>(
    null
  );

  useEffect(() => {
    if (focusedField !== null) return;
    const { h, m, s } = splitHMS(totalSeconds);
    setHours(pad2(h));
    setMinutes(pad2(m));
    setSeconds(pad2(s));
  }, [totalSeconds, focusedField]);

  const computeClamped = (hStr: string, mStr: string, sStr: string) => {
    const h = Math.min(23, Math.max(0, parseInt(hStr || '0', 10) || 0));
    const m = Math.min(59, Math.max(0, parseInt(mStr || '0', 10) || 0));
    const s = Math.min(59, Math.max(0, parseInt(sStr || '0', 10) || 0));
    const total = h * 3600 + m * 60 + s;
    return total > 0 ? { h, m, s, total } : { h: 0, m: 0, s: 10, total: 10 };
  };

  const handleFieldChange = (field: 'h' | 'm' | 's', rawVal: string) => {
    const cleaned = rawVal.replace(/[^0-9]/g, '').slice(0, 2);
    const nextH = field === 'h' ? cleaned : hours;
    const nextM = field === 'm' ? cleaned : minutes;
    const nextS = field === 's' ? cleaned : seconds;

    if (field === 'h') setHours(cleaned);
    if (field === 'm') setMinutes(cleaned);
    if (field === 's') setSeconds(cleaned);

    const hNum = parseInt(nextH || '0', 10) || 0;
    const mNum = parseInt(nextM || '0', 10) || 0;
    const sNum = parseInt(nextS || '0', 10) || 0;
    const previewTotal =
      Math.min(23, hNum) * 3600 +
      Math.min(59, mNum) * 60 +
      Math.min(59, sNum);

    if (previewTotal > 0) {
      onChange(previewTotal);
    }
  };

  const handleBlur = () => {
    setFocusedField(null);
    const { h, m, s, total } = computeClamped(hours, minutes, seconds);
    setHours(pad2(h));
    setMinutes(pad2(m));
    setSeconds(pad2(s));
    onChange(total);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (disabled) return;
    playTactileClick();
    setFocusedField(null);
    const { h, m, s, total } = computeClamped(hours, minutes, seconds);
    setHours(pad2(h));
    setMinutes(pad2(m));
    setSeconds(pad2(s));
    onChange(total);
    onConfirmAndStart(total);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-2 py-1">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="duration-hours-input"
          className="text-xs font-semibold text-stone-600 dark:text-stone-300"
        >
          Focus Duration (hh:mm:ss)
        </label>
        <span className="text-xs text-stone-400 dark:text-stone-500 font-mono">
          HH : MM : SS
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex-1 min-h-[48px] px-3 py-1.5 rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 flex items-center justify-center gap-1 focus-within:ring-2 focus-within:ring-emerald-500/40">
          <div className="flex flex-col items-center">
            <input
              id="duration-hours-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={hours}
              disabled={disabled}
              onFocus={(e) => {
                setFocusedField('h');
                e.target.select();
              }}
              onChange={(e) => handleFieldChange('h', e.target.value)}
              onBlur={handleBlur}
              aria-label="Hours"
              className="w-11 text-center bg-transparent font-mono text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="text-[9px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500 -mt-1">
              hh
            </span>
          </div>

          <span className="font-mono text-lg font-bold text-stone-400 pb-3 select-none">
            :
          </span>

          <div className="flex flex-col items-center">
            <input
              id="duration-minutes-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={minutes}
              disabled={disabled}
              onFocus={(e) => {
                setFocusedField('m');
                e.target.select();
              }}
              onChange={(e) => handleFieldChange('m', e.target.value)}
              onBlur={handleBlur}
              aria-label="Minutes"
              className="w-11 text-center bg-transparent font-mono text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="text-[9px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500 -mt-1">
              mm
            </span>
          </div>

          <span className="font-mono text-lg font-bold text-stone-400 pb-3 select-none">
            :
          </span>

          <div className="flex flex-col items-center">
            <input
              id="duration-seconds-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              value={seconds}
              disabled={disabled}
              onFocus={(e) => {
                setFocusedField('s');
                e.target.select();
              }}
              onChange={(e) => handleFieldChange('s', e.target.value)}
              onBlur={handleBlur}
              aria-label="Seconds"
              className="w-11 text-center bg-transparent font-mono text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <span className="text-[9px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500 -mt-1">
              ss
            </span>
          </div>
        </div>

        <button
          id="duration-ok-start-btn"
          type="submit"
          disabled={disabled}
          style={accentGradient ? { background: accentGradient } : undefined}
          className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-sky-600 hover:brightness-105 active:brightness-95 text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Check className="w-4 h-4" />
          <span>OK</span>
        </button>
      </div>
    </form>
  );
};
