import React, { useEffect, useState, useMemo } from 'react';
import { DisplayMode, ThemeSettings, TimerPhase } from '../types';
import { DEFAULT_THEME_SETTINGS, hexToRgba } from '../lib/themePresets';

interface VisualTimerVesselProps {
  progress: number; // 1 = 100% full, 0 = empty
  isRunning: boolean;
  isCompleted: boolean;
  displayMode: DisplayMode;
  remainingSeconds: number;
  totalSeconds: number;
  phase: TimerPhase;
  themeSettings?: ThemeSettings;
  stickerOnly?: boolean;
  onQuickToggle?: () => void;
}

export const VisualTimerVessel: React.FC<VisualTimerVesselProps> = ({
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
  const [waveOffset, setWaveOffset] = useState(0);

  useEffect(() => {
    if (!isRunning) return;
    let animId: number;
    const start = performance.now();

    const animate = (time: number) => {
      const elapsed = time - start;
      setWaveOffset((elapsed / 1000) * 1.5);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [isRunning]);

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
  const innerRadius = 36;
  const strokeWidth = 5;

  const clampedProgress = Math.max(0, Math.min(1, progress));
  const liquidFillHeight = clampedProgress * (height - 30);
  const liquidY = height - 15 - liquidFillHeight;

  const generateWavePath = () => {
    if (clampedProgress <= 0.005) return '';
    if (clampedProgress >= 0.995) {
      return `M 15 15 L ${width - 15} 15 L ${width - 15} ${height - 15} Q ${width / 2} ${height - 5} 15 ${height - 15} Z`;
    }

    const amplitude = isRunning ? 4.5 : 2;
    const points: string[] = [];
    const steps = 14;

    for (let i = 0; i <= steps; i++) {
      const x = 15 + (i / steps) * (width - 30);
      const waveVal = Math.sin((i / steps) * Math.PI * 2 + waveOffset * 2.5) * amplitude;
      const y = liquidY + waveVal;
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }

    points.push(`L ${width - 15} ${height - 15}`);
    points.push(`Q ${width / 2} ${height - 5} 15 ${height - 15}`);
    points.push('Z');

    return points.join(' ');
  };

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
        id="visual-vessel-container"
        onClick={onQuickToggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onQuickToggle?.();
          }
        }}
        aria-label="Toggle timer start or pause"
        className="relative cursor-pointer transition-transform duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-500 rounded-[40px]"
        style={{
          filter: `drop-shadow(0 14px 28px ${visualTheme.glow})`,
        }}
        title="Click vessel to Start / Pause"
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="overflow-visible"
        >
          <defs>
            {isRadial ? (
              <radialGradient id="liquidGrad" cx="50%" cy="45%" r="65%">
                <stop offset="0%" stopColor={visualTheme.primary} stopOpacity="0.96" />
                <stop offset="100%" stopColor={visualTheme.secondary} stopOpacity="0.9" />
              </radialGradient>
            ) : (
              <linearGradient
                id="liquidGrad"
                x1="0"
                y1="0"
                x2={isDiagonal ? '1' : '0'}
                y2="1"
              >
                <stop offset="0%" stopColor={visualTheme.primary} stopOpacity="0.96" />
                <stop offset="100%" stopColor={visualTheme.secondary} stopOpacity="0.9" />
              </linearGradient>
            )}

            <linearGradient id="glassShine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
              <stop offset="35%" stopColor="#ffffff" stopOpacity="0.04" />
              <stop offset="70%" stopColor="#ffffff" stopOpacity="0.01" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.22" />
            </linearGradient>

            <clipPath id="cylinderClip">
              <rect
                x="15"
                y="15"
                width={width - 30}
                height={height - 30}
                rx={innerRadius}
                ry={innerRadius}
              />
            </clipPath>
          </defs>

          <rect
            x="15"
            y="15"
            width={width - 30}
            height={height - 30}
            rx={innerRadius}
            ry={innerRadius}
            fill="currentColor"
            className="text-stone-100 dark:text-stone-900/80 transition-colors"
          />

          <g clipPath="url(#cylinderClip)">
            <path
              d={generateWavePath()}
              fill="url(#liquidGrad)"
              className="transition-[d] duration-200 ease-out"
            />

            {isRunning && clampedProgress > 0.1 && (
              <g className="opacity-60">
                <circle
                  cx={width * 0.35 + Math.sin(waveOffset * 1.5) * 8}
                  cy={liquidY + liquidFillHeight * 0.4 + Math.cos(waveOffset * 1.2) * 12}
                  r="3.5"
                  fill="#ffffff"
                  className="opacity-70"
                />
                <circle
                  cx={width * 0.65 - Math.sin(waveOffset * 2) * 10}
                  cy={liquidY + liquidFillHeight * 0.7 - Math.sin(waveOffset * 1.5) * 15}
                  r="2.5"
                  fill="#ffffff"
                  className="opacity-50"
                />
                <circle
                  cx={width * 0.5 + Math.cos(waveOffset * 2.2) * 12}
                  cy={liquidY + liquidFillHeight * 0.2}
                  r="4"
                  fill="#ffffff"
                  className="opacity-40"
                />
              </g>
            )}

            <g className="stroke-stone-400/40 dark:stroke-stone-500/30 stroke-[1.5]">
              <line x1="24" y1={height * 0.28} x2="48" y2={height * 0.28} strokeDasharray="2,2" />
              <line x1={width - 48} y1={height * 0.28} x2={width - 24} y2={height * 0.28} strokeDasharray="2,2" />
              <line x1="20" y1={height * 0.5} x2="58" y2={height * 0.5} strokeWidth="2.5" />
              <line x1={width - 58} y1={height * 0.5} x2={width - 20} y2={height * 0.5} strokeWidth="2.5" />
              <line x1="24" y1={height * 0.72} x2="48" y2={height * 0.72} strokeDasharray="2,2" />
              <line x1={width - 48} y1={height * 0.72} x2={width - 24} y2={height * 0.72} strokeDasharray="2,2" />
            </g>

            <rect
              x="15"
              y="15"
              width={width - 30}
              height={height - 30}
              rx={innerRadius}
              ry={innerRadius}
              fill="url(#glassShine)"
              pointerEvents="none"
            />
          </g>

          <rect
            x="15"
            y="15"
            width={width - 30}
            height={height - 30}
            rx={innerRadius}
            ry={innerRadius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-stone-300 dark:text-stone-700/90 transition-colors"
          />

          <rect
            x="18"
            y="18"
            width={width - 36}
            height={height - 36}
            rx={innerRadius - 2}
            ry={innerRadius - 2}
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
            pointerEvents="none"
          />
        </svg>

        {/* Center Sensory Status Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-4">
          {displayMode === 'exact' && (
            <div className="flex flex-col items-center justify-center bg-white/85 dark:bg-stone-900/85 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-sm border border-stone-200/50 dark:border-stone-700/50">
              <span className="font-mono text-2xl font-bold tracking-tight text-stone-800 dark:text-stone-100 tabular-nums">
                {formatTime(remainingSeconds)}
              </span>
              <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                {Math.round(clampedProgress * 100)}% left
              </span>
            </div>
          )}

          {displayMode === 'calm' && (
            <div className="flex flex-col items-center justify-center bg-white/85 dark:bg-stone-900/85 backdrop-blur-md px-4 py-2 rounded-2xl shadow-sm border border-stone-200/50 dark:border-stone-700/50">
              <span className="font-mono text-2xl font-bold tracking-tight text-stone-800 dark:text-stone-100 tabular-nums">
                {formatCalmMinutes(remainingSeconds)}
              </span>
              <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 mt-0.5">
                {visualTheme.stateName}
              </span>
            </div>
          )}

          {displayMode === 'visual' && (
            <div className="flex flex-col items-center justify-center bg-white/80 dark:bg-stone-900/80 backdrop-blur-md px-3.5 py-1.5 rounded-xl shadow-sm border border-stone-200/40 dark:border-stone-700/40">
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

      {/* Quiet unboxed phase guidance */}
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
