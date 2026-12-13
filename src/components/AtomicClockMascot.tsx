import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DisplayMode,
  FocusMode,
  HandsStyle,
  MascotBackdropId,
  ThemeSettings,
  TimerPhase,
} from '../types';
import { BackdropSvgArt, BACKDROP_OPTIONS } from './ScenicBackdrop';
import {
  DEFAULT_THEME_SETTINGS,
  SURFACE_THEMES,
  hexToRgba,
} from '../lib/themePresets';

interface AtomicClockMascotProps {
  svgId?: string;
  progress: number; // 1 = full remaining, 0 = finished
  isRunning: boolean;
  isCompleted: boolean;
  isOvertime?: boolean;
  overtimeSeconds?: number;
  phase: TimerPhase;
  focusMode: FocusMode;
  displayMode: DisplayMode;
  remainingSeconds: number;
  backdropId: MascotBackdropId;
  handsStyle: HandsStyle;
  themeSettings?: ThemeSettings;
  stickerOnly?: boolean;
  canDragDial?: boolean;
  pointerAnticipation?: boolean;
  onDialMinutesChange?: (minutes: number) => void;
  onQuickToggle?: () => void;
  onWinkTap?: () => void;
}

function formatClockText(secs: number): string {
  const safe = Math.max(0, Math.floor(secs));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatCalmText(secs: number): string {
  if (secs <= 0) return 'Done';
  if (secs < 45) return '< 1m';
  const totalMin = Math.max(1, Math.round(secs / 60));
  if (totalMin >= 60) {
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
  }
  return `~${totalMin}m`;
}

export const AtomicClockMascot: React.FC<AtomicClockMascotProps> = ({
  svgId = 'atomic-chronometer-svg',
  progress,
  isRunning,
  isCompleted,
  isOvertime = false,
  overtimeSeconds = 0,
  phase,
  focusMode,
  displayMode,
  remainingSeconds,
  backdropId,
  handsStyle,
  themeSettings = DEFAULT_THEME_SETTINGS,
  stickerOnly = false,
  canDragDial = false,
  pointerAnticipation = false,
  onDialMinutesChange,
  onQuickToggle,
  onWinkTap,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pupilOffset, setPupilOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [isWinking, setIsWinking] = useState(false);
  const [isDraggingDial, setIsDraggingDial] = useState(false);
  const [dragMinutesPreview, setDragMinutesPreview] = useState<number | null>(
    null
  );
  const [breathTick, setBreathTick] = useState(0);

  const isPaused =
    !isRunning && (phase === 'prep' || phase === 'active' || phase === 'packup');
  const isBreathingMode =
    (focusMode === 'calm-reset' || phase === 'packup') && !isCompleted;
  const isFinalMinuteFootTap =
    isRunning && !isOvertime && remainingSeconds > 0 && remainingSeconds <= 60;

  const surface =
    SURFACE_THEMES[themeSettings.surfaceTheme] ?? SURFACE_THEMES['stone-light'];

  const visualTheme = useMemo(() => {
    const customPrimary = themeSettings.gradientStart;
    const customSecondary = themeSettings.gradientEnd;

    if (!themeSettings.usePhaseColors) {
      return {
        primary: customPrimary,
        secondary: customSecondary,
        smile: '#1c1917',
        tongue: customPrimary,
        glow: hexToRgba(customPrimary, 0.35),
        stateName:
          phase === 'prep'
            ? 'Ease-In (2m)'
            : phase === 'packup'
            ? 'Breathe (5m)'
            : isOvertime
            ? 'Flowing Overtime'
            : isCompleted
            ? 'Complete'
            : 'Steady Flow',
      };
    }

    if (isOvertime) {
      return {
        primary: '#f59e0b',
        secondary: '#d97706',
        smile: '#78350f',
        tongue: '#fbbf24',
        glow: 'rgba(245, 158, 11, 0.35)',
        stateName: 'Flowing Overtime',
      };
    }
    if (phase === 'prep') {
      return {
        primary: '#38bdf8',
        secondary: '#0284c7',
        smile: '#0c4a6e',
        tongue: '#7dd3fc',
        glow: 'rgba(56, 189, 248, 0.35)',
        stateName: 'Ease-In (2m)',
      };
    }
    if (phase === 'packup') {
      return {
        primary: '#a855f7',
        secondary: '#7e22ce',
        smile: '#581c87',
        tongue: '#d8b4fe',
        glow: 'rgba(168, 85, 247, 0.35)',
        stateName: 'Breathe (5m)',
      };
    }
    if (isCompleted || progress > 0.5) {
      return {
        primary: customPrimary,
        secondary: customSecondary,
        smile: '#1c1917',
        tongue: customPrimary,
        glow: hexToRgba(customPrimary, isCompleted ? 0.45 : 0.32),
        stateName: isCompleted ? 'Complete' : 'Steady Flow',
      };
    }
    if (progress > 0.2) {
      return {
        primary: '#f59e0b',
        secondary: '#d97706',
        smile: '#78350f',
        tongue: '#fcd34d',
        glow: 'rgba(245, 158, 11, 0.35)',
        stateName: 'Halfway Anchor',
      };
    }
    return {
      primary: '#f43f5e',
      secondary: '#e11d48',
      smile: '#881337',
      tongue: '#fda4af',
      glow: 'rgba(244, 63, 94, 0.4)',
      stateName: 'Final Stretch',
    };
  }, [progress, isCompleted, phase, isOvertime, themeSettings]);

  // 4-4-4 Guided Box Breathing phase label (12-second cycle: 0-4 In, 4-8 Hold, 8-12 Out)
  useEffect(() => {
    if (!isBreathingMode) return;
    const id = setInterval(() => {
      setBreathTick((t) => (t + 1) % 12);
    }, 1000);
    return () => clearInterval(id);
  }, [isBreathingMode]);

  const breathPhaseLabel =
    breathTick < 4 ? 'Breathe In' : breathTick < 8 ? 'Hold' : 'Breathe Out';

  useEffect(() => {
    if (pointerAnticipation) {
      setPupilOffset({ x: 0, y: 4.5 });
    }
  }, [pointerAnticipation]);

  const computeDialMinutes = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.455;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    const mins = Math.max(1, Math.min(60, Math.round((deg / 360) * 60) || 60));
    return mins;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;

    if (canDragDial && onDialMinutesChange) {
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.455;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const ringOuter = rect.width * 0.31;
      const ringInner = rect.width * 0.14;

      if (dist >= ringInner && dist <= ringOuter) {
        setIsDraggingDial(true);
        svg.setPointerCapture(e.pointerId);
        const mins = computeDialMinutes(e.clientX, e.clientY);
        if (mins !== null) {
          setDragMinutesPreview(mins);
          onDialMinutesChange(mins);
        }
        return;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.44;
    const normX = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width * 0.5)));
    const normY = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height * 0.5)));
    setPupilOffset({ x: normX * 4.2, y: normY * 5.2 });

    if (isDraggingDial && canDragDial && onDialMinutesChange) {
      const mins = computeDialMinutes(e.clientX, e.clientY);
      if (mins !== null) {
        setDragMinutesPreview(mins);
        onDialMinutesChange(mins);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDraggingDial) {
      setIsDraggingDial(false);
      setDragMinutesPreview(null);
      try {
        svgRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    setIsWinking(true);
    window.setTimeout(() => setIsWinking(false), 520);
    onWinkTap?.();
    if (stickerOnly) {
      onQuickToggle?.();
    }
  };

  const { minuteAngle, hourAngle } = useMemo(() => {
    if (handsStyle === 'classic-1010') {
      return { hourAngle: -55, minuteAngle: 60 };
    }
    const clamped = Math.max(0, Math.min(1, progress));
    const elapsedFrac = isOvertime ? (overtimeSeconds % 3600) / 3600 : 1 - clamped;
    return {
      minuteAngle: elapsedFrac * 360,
      hourAngle: -55 + elapsedFrac * 45,
    };
  }, [handsStyle, progress, isOvertime, overtimeSeconds]);

  const bodyAnimClass = isWinking
    ? 'mascot-wink-pop'
    : isCompleted
    ? 'mascot-celebrate'
    : isPaused
    ? 'mascot-paused'
    : isBreathingMode
    ? 'mascot-breathe-guide'
    : 'mascot-idle';

  const backdropMeta =
    BACKDROP_OPTIONS.find((b) => b.id === backdropId) ?? BACKDROP_OPTIONS[0];

  const readoutValue = isOvertime
    ? `+${formatClockText(overtimeSeconds)}`
    : displayMode === 'exact'
    ? formatClockText(remainingSeconds)
    : displayMode === 'calm'
    ? formatCalmText(remainingSeconds)
    : visualTheme.stateName;

  const isDiagonal = themeSettings.gradientDirection === 'diagonal';
  const isRadial = themeSettings.gradientDirection === 'radial';
  const gradId = `${svgId}-face-grad`;

  return (
    <div className="relative flex flex-col items-center justify-center select-none w-full py-1">
      <div
        className="relative w-full max-w-[330px] aspect-square overflow-hidden rounded-3xl border border-stone-200 dark:border-stone-800 transition-transform duration-200"
        style={{
          filter: `drop-shadow(0 14px 28px ${visualTheme.glow})`,
        }}
      >
        <svg
          id={svgId}
          ref={svgRef}
          viewBox="0 0 400 400"
          role="button"
          tabIndex={0}
          aria-label={
            stickerOnly
              ? 'Tap Chronometer mascot to toggle start or pause'
              : 'Interactive Chronometer mascot. Drag dial rim when idle to set minutes, or tap to wink.'
          }
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsWinking(true);
              window.setTimeout(() => setIsWinking(false), 520);
              onQuickToggle?.();
            }
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            if (!pointerAnticipation) setPupilOffset({ x: 0, y: 0 });
          }}
          className="w-full h-full block touch-none cursor-pointer focus-visible:outline-none"
        >
          <defs>
            {isRadial ? (
              <radialGradient id={gradId} cx="50%" cy="45%" r="65%">
                <stop offset="0%" stopColor={visualTheme.primary} />
                <stop offset="100%" stopColor={visualTheme.secondary} />
              </radialGradient>
            ) : (
              <linearGradient
                id={gradId}
                x1="0"
                y1="0"
                x2={isDiagonal ? '1' : '0'}
                y2="1"
              >
                <stop offset="0%" stopColor={visualTheme.primary} />
                <stop offset="100%" stopColor={visualTheme.secondary} />
              </linearGradient>
            )}
          </defs>

          {/* 1. Scenic Flat-Vector Backdrop (Native adapts cleanly to selected canvas theme) */}
          {backdropId === 'native' ? (
            <g>
              <rect width="400" height="400" fill={surface.vesselWell} />
              <circle
                cx="200"
                cy="182"
                r="150"
                fill="none"
                stroke={surface.vesselStroke}
                strokeWidth="2"
                strokeDasharray="6 8"
              />
              <circle
                cx="200"
                cy="182"
                r="176"
                fill="none"
                stroke={surface.vesselStroke}
                strokeWidth="1.5"
              />
            </g>
          ) : (
            <BackdropSvgArt backdropId={backdropId} />
          )}

          {/* 2. Guided 4-4-4 Box Breathing Halo */}
          {isBreathingMode && (
            <g className="mascot-halo-guide">
              <circle
                cx="200"
                cy="182"
                r="142"
                fill="none"
                stroke={visualTheme.primary}
                strokeWidth="6"
                strokeDasharray="16 10"
              />
              <circle
                cx="200"
                cy="182"
                r="156"
                fill="none"
                stroke={visualTheme.secondary}
                strokeWidth="2.5"
                strokeDasharray="6 14"
              />
            </g>
          )}

          {/* 3. Completion Flat Geometric Sparks */}
          {isCompleted && (
            <g>
              <path
                className="mascot-spark"
                d="M 62 114 L 68 128 L 82 134 L 68 140 L 62 154 L 56 140 L 42 134 L 56 128 Z"
                fill={visualTheme.primary}
                stroke="#1c1917"
                strokeWidth="2.5"
              />
              <path
                className="mascot-spark"
                d="M 338 112 L 344 126 L 358 132 L 344 138 L 338 152 L 332 138 L 318 132 L 332 126 Z"
                fill={visualTheme.secondary}
                stroke="#1c1917"
                strokeWidth="2.5"
              />
              <polygon
                className="mascot-spark"
                points="76,262 86,274 76,286 66,274"
                fill={visualTheme.secondary}
                stroke="#1c1917"
                strokeWidth="2.5"
              />
              <polygon
                className="mascot-spark"
                points="324,254 334,266 324,278 314,266"
                fill={visualTheme.primary}
                stroke="#1c1917"
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* Ground Contact Ellipse */}
          <ellipse cx="200" cy="364" rx="74" ry="11" fill="#1c1917" opacity="0.18" />

          {/* 4. Main Animated Rubber-Hose Clock Character */}
          <g className={bodyAnimClass}>
            {/* Left Leg & White Shoe */}
            <g>
              <path
                d="M 174 282 Q 168 318, 166 344"
                fill="none"
                stroke="#ffffff"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d="M 174 282 Q 168 318, 166 344"
                fill="none"
                stroke="#1c1917"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 122 356 C 122 332, 178 332, 180 356 Z"
                fill="#FFFFFF"
                stroke="#1c1917"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <rect
                x="118"
                y="352"
                width="64"
                height="9"
                rx="4.5"
                fill="#1c1917"
              />
            </g>

            {/* Right Leg & White Shoe */}
            <g className={isFinalMinuteFootTap ? 'mascot-foot-tap' : ''}>
              <path
                d="M 226 282 Q 232 318, 234 344"
                fill="none"
                stroke="#ffffff"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d="M 226 282 Q 232 318, 234 344"
                fill="none"
                stroke="#1c1917"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <path
                d="M 220 356 C 222 332, 278 332, 278 356 Z"
                fill="#FFFFFF"
                stroke="#1c1917"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <rect
                x="218"
                y="352"
                width="64"
                height="9"
                rx="4.5"
                fill="#1c1917"
              />
            </g>

            {/* Left Rubber-Hose Arm + Stitched White Glove */}
            <g className="mascot-arm-left">
              <path
                d={
                  isCompleted
                    ? 'M 114 202 C 78 190, 62 152, 74 128'
                    : 'M 114 202 C 74 220, 64 256, 84 274'
                }
                fill="none"
                stroke="#ffffff"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d={
                  isCompleted
                    ? 'M 114 202 C 78 190, 62 152, 74 128'
                    : 'M 114 202 C 74 220, 64 256, 84 274'
                }
                fill="none"
                stroke="#1c1917"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <g
                transform={
                  isCompleted
                    ? 'translate(74, 122) rotate(-25)'
                    : 'translate(84, 278) rotate(12)'
                }
              >
                <ellipse
                  cx="0"
                  cy="0"
                  rx="19"
                  ry="15"
                  fill="#FFFFFF"
                  stroke="#1c1917"
                  strokeWidth="4"
                />
                <circle
                  cx="13"
                  cy="-9"
                  r="6.5"
                  fill="#FFFFFF"
                  stroke="#1c1917"
                  strokeWidth="3.5"
                />
                <line x1="-8" y1="-5" x2="-3" y2="5" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="-1" y1="-6" x2="4" y2="5" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="6" y1="-5" x2="10" y2="4" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            </g>

            {/* Right Rubber-Hose Arm + Stitched White Glove */}
            <g className="mascot-arm-right">
              <path
                d={
                  isCompleted
                    ? 'M 286 202 C 322 190, 338 152, 326 128'
                    : 'M 286 202 C 326 220, 336 256, 316 274'
                }
                fill="none"
                stroke="#ffffff"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d={
                  isCompleted
                    ? 'M 286 202 C 322 190, 338 152, 326 128'
                    : 'M 286 202 C 326 220, 336 256, 316 274'
                }
                fill="none"
                stroke="#1c1917"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <g
                transform={
                  isCompleted
                    ? 'translate(326, 122) rotate(25)'
                    : 'translate(316, 278) rotate(-12)'
                }
              >
                <ellipse
                  cx="0"
                  cy="0"
                  rx="19"
                  ry="15"
                  fill="#FFFFFF"
                  stroke="#1c1917"
                  strokeWidth="4"
                />
                <circle
                  cx="-13"
                  cy="-9"
                  r="6.5"
                  fill="#FFFFFF"
                  stroke="#1c1917"
                  strokeWidth="3.5"
                />
                <line x1="8" y1="-5" x2="3" y2="5" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="1" y1="-6" x2="-4" y2="5" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="-6" y1="-5" x2="-10" y2="4" stroke="#1c1917" strokeWidth="2.5" strokeLinecap="round" />
              </g>
            </g>

            {/* Outer Bezel */}
            <circle
              cx="200"
              cy="182"
              r="104"
              fill="#fafaf9"
              stroke="#1c1917"
              strokeWidth="5.5"
            />

            {/* User Custom Gradient Clock Face */}
            <circle
              cx="200"
              cy="182"
              r="88"
              fill={`url(#${gradId})`}
              stroke="#1c1917"
              strokeWidth="4.5"
            />

            {/* 4 Cardinal Block Ticks */}
            <rect x="195" y="99" width="10" height="16" rx="2" fill="#1c1917" />
            <rect x="195" y="249" width="10" height="16" rx="2" fill="#1c1917" />
            <rect x="117" y="177" width="16" height="10" rx="2" fill="#1c1917" />
            <rect x="267" y="177" width="16" height="10" rx="2" fill="#1c1917" />

            {/* Minimalist Straight Clock Hands */}
            <g transform="translate(200, 182)">
              <line
                x1="0"
                y1="6"
                x2="0"
                y2="-46"
                stroke="#1c1917"
                strokeWidth="7"
                strokeLinecap="round"
                transform={`rotate(${hourAngle})`}
              />
              <line
                x1="0"
                y1="8"
                x2="0"
                y2="-68"
                stroke="#1c1917"
                strokeWidth="5"
                strokeLinecap="round"
                transform={`rotate(${minuteAngle})`}
              />
              <circle cx="0" cy="0" r="6" fill="#fafaf9" stroke="#1c1917" strokeWidth="3.5" />
            </g>

            {/* Left Eye */}
            <g>
              <line x1="158" y1="138" x2="150" y2="126" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
              <line x1="170" y1="134" x2="168" y2="121" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
              <line x1="182" y1="138" x2="188" y2="127" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
              <ellipse
                cx="170"
                cy="160"
                rx="17"
                ry="26"
                fill="#FFFFFF"
                stroke="#1c1917"
                strokeWidth="4"
              />
              {isPaused ? (
                <path
                  d="M 157 162 Q 170 170 183 162"
                  fill="none"
                  stroke="#1c1917"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              ) : (
                <g transform={`translate(${pupilOffset.x}, ${pupilOffset.y})`}>
                  <ellipse cx="170" cy="162" rx="7.5" ry="11" fill="#1c1917" />
                  <circle cx="173" cy="157" r="2.6" fill="#FFFFFF" />
                </g>
              )}
            </g>

            {/* Right Eye (Winks on Tap) */}
            <g>
              <line x1="218" y1="138" x2="212" y2="127" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
              <line x1="230" y1="134" x2="232" y2="121" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
              <line x1="242" y1="138" x2="250" y2="126" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" />
              {isWinking ? (
                <path
                  d="M 214 162 Q 230 146 246 162"
                  fill="none"
                  stroke="#1c1917"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              ) : (
                <>
                  <ellipse
                    cx="230"
                    cy="160"
                    rx="17"
                    ry="26"
                    fill="#FFFFFF"
                    stroke="#1c1917"
                    strokeWidth="4"
                  />
                  {isPaused ? (
                    <path
                      d="M 217 162 Q 230 170 243 162"
                      fill="none"
                      stroke="#1c1917"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  ) : (
                    <g transform={`translate(${pupilOffset.x}, ${pupilOffset.y})`}>
                      <ellipse cx="230" cy="162" rx="7.5" ry="11" fill="#1c1917" />
                      <circle cx="233" cy="157" r="2.6" fill="#FFFFFF" />
                    </g>
                  )}
                </>
              )}
            </g>

            {/* Smile */}
            {isPaused ? (
              <path
                d="M 168 206 Q 200 222 232 206"
                fill="none"
                stroke={visualTheme.smile}
                strokeWidth="5"
                strokeLinecap="round"
              />
            ) : (
              <g>
                <path
                  d="M 158 200 Q 200 212 242 200 C 242 234, 158 234, 158 200 Z"
                  fill={visualTheme.smile}
                  stroke="#1c1917"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path
                  d="M 181 218 Q 200 210 219 218 Q 200 227 181 218 Z"
                  fill={visualTheme.tongue}
                />
              </g>
            )}
          </g>

          {/* 5. Live Drag Dial Badge */}
          {dragMinutesPreview !== null && (
            <g>
              <rect
                x="130"
                y="18"
                width="140"
                height="34"
                rx="10"
                fill="#ffffff"
                stroke="#d6d3d1"
                strokeWidth="2"
              />
              <text
                x="200"
                y="40"
                textAnchor="middle"
                fill="#1c1917"
                fontFamily="IBM Plex Mono, monospace"
                fontWeight="700"
                fontSize="14"
              >
                {`SET ${String(dragMinutesPreview).padStart(2, '0')} MIN`}
              </text>
            </g>
          )}

          {/* 6. Breathing Phase Label */}
          {isBreathingMode && dragMinutesPreview === null && (
            <g>
              <rect
                x="132"
                y="14"
                width="136"
                height="30"
                rx="10"
                fill="#ffffff"
                stroke="#d6d3d1"
                strokeWidth="2"
              />
              <text
                x="200"
                y="34"
                textAnchor="middle"
                fill={visualTheme.secondary}
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="700"
                fontSize="13"
              >
                {breathPhaseLabel}
              </text>
            </g>
          )}
        </svg>

        {/* Native Frosted Bottom Readout Strip */}
        {(displayMode !== 'visual' || isOvertime) && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2">
            <div className="flex flex-col items-center justify-center bg-white/85 dark:bg-stone-900/85 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-sm border border-stone-200/60 dark:border-stone-700/60">
              <span
                className={`font-mono font-bold tabular-nums text-base sm:text-lg whitespace-nowrap ${
                  isOvertime
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-stone-800 dark:text-stone-100'
                }`}
              >
                {readoutValue}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Quiet Unboxed Caption Outside Stage */}
      {!stickerOnly && (
        <div className="mt-2.5 text-xs font-medium text-stone-500 dark:text-stone-400 flex flex-wrap items-center justify-center gap-2">
          <span>{visualTheme.stateName}</span>
          <span aria-hidden="true">·</span>
          <span>
            {canDragDial
              ? 'Drag dial rim (1–60m) or tap mascot to wink'
              : isBreathingMode
              ? `Guided 4-4-4 · ${breathPhaseLabel}`
              : `${backdropMeta.label} · Tap mascot to wink`}
          </span>
        </div>
      )}
    </div>
  );
};
