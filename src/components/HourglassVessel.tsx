import React, { useEffect, useState, useMemo } from 'react';
import { DisplayMode, ThemeSettings, TimerPhase } from '../types';
import { DEFAULT_THEME_SETTINGS, hexToRgba } from '../lib/themePresets';

interface HourglassVesselProps {
  progress: number; // 1 = 100% in top bulb, 0 = all drained into bottom
  isRunning: boolean;
  isCompleted: boolean;
  displayMode: DisplayMode;
  remainingSeconds: number;
  phase: TimerPhase;
  themeSettings?: ThemeSettings;
  stickerOnly?: boolean;
  onQuickToggle?: () => void;
}

export const HourglassVessel: React.FC<HourglassVesselProps> = ({
  progress,
  isRunning,
  isCompleted,
  displayMode,
  remainingSeconds,
  phase,
  themeSettings = DEFAULT_THEME_SETTINGS,
  stickerOnly = false,
  onQuickToggle,
}) => {
  const [streamJitter, setStreamJitter] = useState(0);

  useEffect(() => {
    if (!isRunning || progress <= 0) return;
    let animId: number;
    const animate = () => {
      setStreamJitter((Math.random() - 0.5) * 1.5);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [isRunning, progress]);

  const visualTheme = useMemo(() => {
    const customPrimary = themeSettings.gradientStart;
    const customSecondary = themeSettings.gradientEnd;

    if (!themeSettings.usePhaseColors) {
      const stateName =
        phase === 'prep'
          ? 'Ease-In (2m)'
          : phase === 'packup'
          ? 'Wind-Down (5m)'
          : phase === 'overtime'
          ? 'Flowing Overtime'
          : isCompleted
          ? 'Complete'
          : 'Steady Flow';
      const guidance =
        phase === 'prep'
          ? 'Start Small · Gentle Entry'
          : phase === 'packup'
          ? 'Decompression · Save & Wrap Up'
          : phase === 'overtime'
          ? 'Gentle Overtime Flow'
          : isCompleted
          ? 'Session Complete'
          : 'Custom Gradient Flow';

      return {
        primary: customPrimary,
        secondary: customSecondary,
        glow: hexToRgba(customPrimary, 0.35),
        stateName,
        guidance,
      };
    }

    if (phase === 'prep') {
      return {
        primary: '#38bdf8',
        secondary: '#0284c7',
        glow: 'rgba(56, 189, 248, 0.35)',
        stateName: 'Ease-In (2m)',
        guidance: 'Start Small · Gentle Entry',
      };
    }
    if (phase === 'packup') {
      return {
        primary: '#a855f7',
        secondary: '#7e22ce',
        glow: 'rgba(168, 85, 247, 0.35)',
        stateName: 'Wind-Down (5m)',
        guidance: 'Decompression · Save & Wrap Up',
      };
    }
    if (phase === 'overtime') {
      return {
        primary: '#f59e0b',
        secondary: '#d97706',
        glow: 'rgba(245, 158, 11, 0.35)',
        stateName: 'Flowing Overtime',
        guidance: 'Gentle Overtime Flow',
      };
    }
    if (isCompleted) {
      return {
        primary: customPrimary,
        secondary: customSecondary,
        glow: hexToRgba(customPrimary, 0.45),
        stateName: 'Complete',
        guidance: 'Session Complete',
      };
    }

    if (progress > 0.5) {
      return {
        primary: customPrimary,
        secondary: customSecondary,
        glow: hexToRgba(customPrimary, 0.32),
        stateName: 'Steady Flow',
        guidance: 'Abundant Focus Window',
      };
    } else if (progress > 0.2) {
      return {
        primary: '#f59e0b',
        secondary: '#d97706',
        glow: 'rgba(245, 158, 11, 0.35)',
        stateName: 'Halfway Anchor',
        guidance: 'Midway Mind Anchor',
      };
    } else {
      return {
        primary: '#f43f5e',
        secondary: '#e11d48',
        glow: 'rgba(244, 63, 94, 0.4)',
        stateName: 'Final Stretch',
        guidance: 'Winding Down Phase',
      };
    }
  }, [progress, isCompleted, phase, themeSettings]);

  const width = 212;
  const height = 324;
  const clampedProgress = Math.max(0, Math.min(1, progress));

  const topMaxHeight = 120;
  const topCurrentHeight = clampedProgress * topMaxHeight;
  const topY = 148 - topCurrentHeight;

  const bottomFillFraction = 1 - clampedProgress;
  const bottomMaxHeight = 120;
  const bottomCurrentHeight = bottomFillFraction * bottomMaxHeight;
  const bottomY = 300 - bottomCurrentHeight;

  const formatTime = (secs: number) => {
    const safe = Math.max(0, Math.floor(secs));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatCalmMinutes = (secs: number) => {
    if (secs <= 0) return 'Done';
    if (secs < 45) return '< 1m';
    const totalMin = Math.max(1, Math.round(secs / 60));
    if (totalMin >= 60) {
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
    }
    return `~${totalMin}m`;
  };

  const isDiagonal = themeSettings.gradientDirection === 'diagonal';
  const isRadial = themeSettings.gradientDirection === 'radial';

  return (
    <div className="relative flex flex-col items-center justify-center select-none py-1">
      <div
        id="hourglass-vessel-container"
        onClick={onQuickToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onQuickToggle?.();
          }
        }}
        aria-label="Toggle hourglass start or pause"
        className="relative cursor-pointer transition-transform duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500 rounded-3xl"
        style={{
          filter: `drop-shadow(0 14px 28px ${visualTheme.glow})`,
        }}
        title="Click hourglass to Start / Pause"
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="overflow-visible"
        >
          <defs>
            {isRadial ? (
              <radialGradient id="hgGrad" cx="50%" cy="50%" r="65%">
                <stop offset="0%" stopColor={visualTheme.primary} stopOpacity="0.96" />
                <stop offset="100%" stopColor={visualTheme.secondary} stopOpacity="0.88" />
              </radialGradient>
            ) : (
              <linearGradient
                id="hgGrad"
                x1="0"
                y1="0"
                x2={isDiagonal ? '1' : '0'}
                y2="1"
              >
                <stop offset="0%" stopColor={visualTheme.primary} stopOpacity="0.96" />
                <stop offset="100%" stopColor={visualTheme.secondary} stopOpacity="0.88" />
              </linearGradient>
            )}

            <clipPath id="topBulbClip">
              <path d="M 28 24 C 28 106, 92 148, 101 157 L 111 157 C 120 148, 184 106, 184 24 Z" />
            </clipPath>

            <clipPath id="bottomBulbClip">
              <path d="M 101 167 C 92 176, 28 218, 28 300 L 184 300 C 184 218, 120 176, 111 167 Z" />
            </clipPath>
          </defs>

          <rect
            x="18"
            y="11"
            width={width - 36}
            height="13"
            rx="5"
            fill="currentColor"
            className="text-stone-300 dark:text-stone-700"
          />
          <rect
            x="18"
            y="300"
            width={width - 36}
            height="13"
            rx="5"
            fill="currentColor"
            className="text-stone-300 dark:text-stone-700"
          />

          <path
            d="M 28 24 C 28 110, 92 153, 101 162 C 92 171, 28 214, 28 300 L 184 300 C 184 214, 120 171, 111 162 C 120 153, 184 110, 184 24 Z"
            fill="currentColor"
            className="text-stone-100 dark:text-stone-900/80 transition-colors"
            stroke="currentColor"
            strokeWidth="4"
          />

          <g clipPath="url(#topBulbClip)">
            <rect
              x="18"
              y={topY}
              width={width - 36}
              height={topCurrentHeight + 20}
              fill="url(#hgGrad)"
              className="transition-[y,height] duration-200"
            />
          </g>

          {isRunning && clampedProgress > 0 && (
            <line
              x1={106 + streamJitter}
              y1="157"
              x2={106 + streamJitter * 0.5}
              y2={bottomY + 5}
              stroke={visualTheme.primary}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="4 2"
            />
          )}

          <g clipPath="url(#bottomBulbClip)">
            <rect
              x="18"
              y={bottomY}
              width={width - 36}
              height={bottomCurrentHeight + 20}
              fill="url(#hgGrad)"
              className="transition-[y,height] duration-200"
            />

            {bottomFillFraction > 0.02 && (
              <ellipse
                cx="106"
                cy={bottomY + 2}
                rx="34"
                ry={isRunning ? 7 : 4}
                fill={visualTheme.primary}
                className="opacity-90"
              />
            )}
          </g>

          <path
            d="M 28 24 C 28 110, 92 153, 101 162 C 92 171, 28 214, 28 300 L 184 300 C 184 214, 120 171, 111 162 C 120 153, 184 110, 184 24 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            className="text-stone-300 dark:text-stone-700"
          />

          <path
            d="M 36 34 C 36 90, 76 132, 91 147"
            fill="none"
            stroke="rgba(255,255,255,0.4)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M 36 290 C 36 234, 76 192, 91 177"
            fill="none"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-4">
          {displayMode === 'exact' && (
            <div className="flex flex-col items-center justify-center bg-white/85 dark:bg-stone-900/85 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-sm border border-stone-200/50 dark:border-stone-700/50">
              <span className="font-mono text-xl font-bold tracking-tight text-stone-800 dark:text-stone-100 tabular-nums">
                {formatTime(remainingSeconds)}
              </span>
              <span className="text-[10px] font-medium text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                {Math.round(clampedProgress * 100)}% left
              </span>
            </div>
          )}

          {displayMode === 'calm' && (
            <div className="flex flex-col items-center justify-center bg-white/85 dark:bg-stone-900/85 backdrop-blur-md px-4 py-2 rounded-2xl shadow-sm border border-stone-200/50 dark:border-stone-700/50">
              <span className="font-mono text-2xl font-bold tracking-tight text-stone-800 dark:text-stone-100 tabular-nums">
                {formatCalmMinutes(remainingSeconds)}
              </span>
              <span className="text-[10px] font-medium text-stone-500 dark:text-stone-400 mt-0.5">
                {visualTheme.stateName}
              </span>
            </div>
          )}

          {displayMode === 'visual' && (
            <div className="flex flex-col items-center justify-center bg-white/80 dark:bg-stone-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-sm border border-stone-200/40 dark:border-stone-700/40">
              <span
                className="text-xs font-semibold tracking-wide transition-colors"
                style={{ color: visualTheme.primary }}
              >
                {visualTheme.stateName}
              </span>
            </div>
          )}
        </div>
      </div>

      {!stickerOnly && (
        <div className="mt-2.5 text-xs font-medium text-stone-500 dark:text-stone-400 flex items-center gap-2">
          <span>{visualTheme.stateName}</span>
          <span aria-hidden="true">·</span>
          <span>{visualTheme.guidance}</span>
        </div>
      )}
    </div>
  );
};
