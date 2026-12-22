import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Minus,
  HelpCircle,
  ArrowRight,
  Check,
  Sparkles,
  Maximize2,
  Bookmark,
  Settings,
  AlarmClock,
  StickyNote,
  BellRing,
  GripHorizontal,
  X,
} from 'lucide-react';
import { VisualTimerVessel } from './components/VisualTimerVessel';
import { HourglassVessel } from './components/HourglassVessel';
import { AtomicClockMascot } from './components/AtomicClockMascot';
import { BACKDROP_OPTIONS } from './components/ScenicBackdrop';
import { DurationInput } from './components/DurationInput';
import { CalmMascot } from './components/CalmMascot';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsModal } from './components/SettingsModal';
import { SimpleNotes } from './components/SimpleNotes';
import {
  TimerPhase,
  VesselType,
  FocusMode,
  AudioSettings,
  DisplayMode,
  FocusSession,
  PauseEvent,
  PauseReason,
  TimelineEvent,
  MascotBackdropId,
  TunePreferences,
  ThemeSettings,
} from './types';
import {
  DEFAULT_THEME_SETTINGS,
  SURFACE_THEMES,
  buildGradientCss,
  hexToRgba,
} from './lib/themePresets';
import {
  playTactileClick,
  playStartSound,
  playPauseSound,
  playIntervalChime,
  playCelebrationChime,
  playPhaseTransitionCue,
  playHalfwayChime,
  playEscapementTick,
  playMilestonePing,
  startRoomHum,
  stopRoomHum,
} from './lib/audio';
import {
  loadLocalSessions,
  enqueueSessionSave,
  enqueueSessionDelete,
  enqueueSessionsClear,
  flushSyncQueue,
  getRecentIntentions,
  saveLastIntention,
} from './lib/offlineQueue';
import { useWakeLock } from './hooks/useWakeLock';
import { useNotifications } from './hooks/useNotifications';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useFloatingSticker } from './hooks/useFloatingSticker';

const PAUSE_REASONS: PauseReason[] = [
  'Needed a breath',
  'Stepped away',
  'Brain tired',
  'Switched task',
];

const QUICK_BLOCK_MINUTES = [5, 15, 25, 45];
const PACKUP_SECONDS = 5 * 60; // 5m Breathe / Wind-Down

const STORAGE_VESSEL_KEY = 'vta_vessel_type';
const STORAGE_BACKDROP_KEY = 'vta_backdrop_id';
const STORAGE_TUNE_KEY = 'vta_tune_prefs';
const STORAGE_THEME_KEY = 'vta_theme_settings';

function formatHMS(totalSecs: number): string {
  const safe = Math.max(0, Math.floor(totalSecs));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatCalmTab(secs: number): string {
  if (secs <= 0) return 'Done';
  if (secs < 45) return '< 1m';
  const totalMin = Math.max(1, Math.round(secs / 60));
  return `~${totalMin}m`;
}

export default function App() {
  // Core Timer Configuration
  const [taskSeconds, setTaskSeconds] = useState<number>(15 * 60);
  const [vesselType, setVesselType] = useState<VesselType>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_VESSEL_KEY);
      if (
        saved === 'cylinder' ||
        saved === 'hourglass' ||
        saved === 'chronometer'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'cylinder';
  });
  const [focusMode, setFocusMode] = useState<FocusMode>('start-small');
  const [displayMode, setDisplayMode] = useState<DisplayMode>('exact');
  const [backdropId, setBackdropId] = useState<MascotBackdropId>(() => {
    try {
      const saved = localStorage.getItem(
        STORAGE_BACKDROP_KEY
      ) as MascotBackdropId | null;
      if (saved && BACKDROP_OPTIONS.some((b) => b.id === saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'native';
  });

  const [tunePrefs, setTunePrefs] = useState<TunePreferences>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_TUNE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<TunePreferences>;
        return {
          handsStyle:
            parsed.handsStyle === 'classic-1010' ? 'classic-1010' : 'live',
          flowPastZero: Boolean(parsed.flowPastZero),
          gentleChimes: parsed.gentleChimes ?? true,
          halfwayCue: parsed.halfwayCue ?? true,
          mechanicalTick: Boolean(parsed.mechanicalTick),
        };
      }
    } catch {
      // ignore
    }
    return {
      handsStyle: 'live',
      flowPastZero: false,
      gentleChimes: true,
      halfwayCue: true,
      mechanicalTick: false,
    };
  });

  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_THEME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ThemeSettings>;
        const validSurface =
          parsed.surfaceTheme &&
          parsed.surfaceTheme in SURFACE_THEMES
            ? parsed.surfaceTheme
            : DEFAULT_THEME_SETTINGS.surfaceTheme;
        const validDir =
          parsed.gradientDirection === 'diagonal' ||
          parsed.gradientDirection === 'radial' ||
          parsed.gradientDirection === 'vertical'
            ? parsed.gradientDirection
            : DEFAULT_THEME_SETTINGS.gradientDirection;
        return {
          gradientStart:
            typeof parsed.gradientStart === 'string' &&
            /^#[0-9a-fA-F]{6}$/.test(parsed.gradientStart)
              ? parsed.gradientStart
              : DEFAULT_THEME_SETTINGS.gradientStart,
          gradientEnd:
            typeof parsed.gradientEnd === 'string' &&
            /^#[0-9a-fA-F]{6}$/.test(parsed.gradientEnd)
              ? parsed.gradientEnd
              : DEFAULT_THEME_SETTINGS.gradientEnd,
          gradientDirection: validDir,
          surfaceTheme: validSurface,
          usePhaseColors: Boolean(parsed.usePhaseColors),
        };
      }
    } catch {
      // ignore
    }
    return DEFAULT_THEME_SETTINGS;
  });

  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [showADHDGuide, setShowADHDGuide] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<'alarm' | 'notes'>('alarm');
  const [alarmRinging, setAlarmRinging] = useState<boolean>(false);
  const [stickerMode, setStickerMode] = useState<boolean>(false);
  const [stickerPos, setStickerPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const stickerDragRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const [ctaAnticipation, setCtaAnticipation] = useState<boolean>(false);

  // Intention Anchor & Last 3 Recent Intentions
  const [intention, setIntention] = useState<string>('');
  const [recentIntentions, setRecentIntentions] = useState<string[]>(() =>
    getRecentIntentions()
  );

  // Audio Settings (synchronized with Tune popover)
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    soundEnabled: true,
    intervalChimeEnabled: true,
    intervalMinutes: 1,
    halfwayCueEnabled: true,
    mechanicalTickEnabled: false,
    roomHumEnabled: false,
    volume: 0.5,
    selectedChimeTone: 'zen-bell',
  });

  // Ergonomics: Wake Lock & Gentle Alerts
  const [keepAwakeEnabled, setKeepAwakeEnabled] = useState<boolean>(true);
  const {
    isSupported: alertsSupported,
    alertsEnabled,
    toggleAlerts,
    sendGentleAlert,
  } = useNotifications();

  // Offline-first & Sync State
  const isOnline = useOnlineStatus();
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Running State
  const [currentPhase, setCurrentPhase] = useState<TimerPhase>('idle');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(taskSeconds);
  const [totalSecondsForPhase, setTotalSecondsForPhase] =
    useState<number>(taskSeconds);
  const [overtimeSeconds, setOvertimeSeconds] = useState<number>(0);

  // Gentle inline cues, milestones & pause reflection
  const [transitionBanner, setTransitionBanner] = useState<string | null>(null);
  const [showPauseAnchor, setShowPauseAnchor] = useState<boolean>(false);
  const [loggedPauseReason, setLoggedPauseReason] = useState<string | null>(null);
  const [checkpointCount, setCheckpointCount] = useState<number>(0);

  // Active Session Tracking Refs
  const activeSessionIdRef = useRef<string | null>(null);
  const sessionStartedAtRef = useRef<string | null>(null);
  const elapsedSecondsRef = useRef<number>(0);
  const overtimeSecondsRef = useRef<number>(0);
  const sessionPausesRef = useRef<PauseEvent[]>([]);
  const sessionTimelineRef = useRef<TimelineEvent[]>([]);
  const currentPauseIdRef = useRef<string | null>(null);
  const halfwayFiredRef = useRef<boolean>(false);
  const tickParityRef = useRef<boolean>(false);

  // Persist view, backdrop, and Tune preferences
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VESSEL_KEY, vesselType);
    } catch {
      // ignore
    }
  }, [vesselType]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BACKDROP_KEY, backdropId);
    } catch {
      // ignore
    }
  }, [backdropId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TUNE_KEY, JSON.stringify(tunePrefs));
    } catch {
      // ignore
    }
  }, [tunePrefs]);

  const surfaceTokens =
    SURFACE_THEMES[themeSettings.surfaceTheme] ?? SURFACE_THEMES['stone-light'];
  const accentGradient = buildGradientCss(themeSettings);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_THEME_KEY, JSON.stringify(themeSettings));
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', surfaceTokens.isDark);
    document.body.style.backgroundColor = surfaceTokens.canvasBg;
  }, [themeSettings, surfaceTokens.isDark, surfaceTokens.canvasBg]);

  const { isSupported: wakeLockSupported } = useWakeLock(
    keepAwakeEnabled && isRunning
  );

  const currentProgress =
    totalSecondsForPhase > 0 ? remainingSeconds / totalSecondsForPhase : 0;

  // Live Browser Tab Title
  useEffect(() => {
    const baseTitle = 'Visual Time Anchor';
    const cleanIntention = intention.trim();
    const suffix = cleanIntention ? `${cleanIntention} — ${baseTitle}` : baseTitle;

    if (currentPhase === 'idle') {
      document.title = cleanIntention
        ? `${cleanIntention} — ${baseTitle}`
        : `${baseTitle} — ADHD & Time Blindness Timer`;
      return;
    }

    if (currentPhase === 'overtime') {
      const m = Math.floor(overtimeSeconds / 60);
      const s = overtimeSeconds % 60;
      document.title = `+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} Flow · ${suffix}`;
      return;
    }

    if (currentPhase === 'completed') {
      document.title = `Complete · ${suffix}`;
      return;
    }

    const timeText =
      displayMode === 'calm'
        ? formatCalmTab(remainingSeconds)
        : formatHMS(remainingSeconds);
    document.title = `${isRunning ? '' : 'Paused · '}${timeText} · ${suffix}`;
  }, [
    intention,
    currentPhase,
    overtimeSeconds,
    remainingSeconds,
    displayMode,
    isRunning,
  ]);

  // Initial local-first load + background SQLite reconciliation
  const runSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await flushSyncQueue();
      setSessions(res.sessions);
      setPendingCount(res.pendingCount);
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    loadLocalSessions().then(({ sessions: local, pendingCount: pending }) => {
      if (!mounted) return;
      setSessions(local);
      setPendingCount(pending);
      if (
        local.length > 0 &&
        getRecentIntentions().length === 0 &&
        local[0].intention
      ) {
        const updated = saveLastIntention(local[0].intention);
        setRecentIntentions(updated);
      }
      void runSync();
    });
    return () => {
      mounted = false;
    };
  }, [runSync]);

  // Automatic queue flush when connectivity returns
  useEffect(() => {
    if (isOnline) {
      void runSync();
    }
  }, [isOnline, runSync]);

  // Room Hum Audio Lifecycle
  useEffect(() => {
    if (
      isRunning &&
      audioSettings.soundEnabled &&
      audioSettings.roomHumEnabled
    ) {
      startRoomHum(audioSettings.volume);
    } else {
      stopRoomHum();
    }
    return () => {
      stopRoomHum();
    };
  }, [
    isRunning,
    audioSettings.soundEnabled,
    audioSettings.roomHumEnabled,
    audioSettings.volume,
  ]);

  // Sync remaining seconds when duration or mode changes while idle
  useEffect(() => {
    if (currentPhase === 'idle') {
      const idleSecs = focusMode === 'calm-reset' ? PACKUP_SECONDS : taskSeconds;
      setRemainingSeconds(idleSecs);
      setTotalSecondsForPhase(idleSecs);
    }
  }, [taskSeconds, focusMode, currentPhase]);

  const persistSession = useCallback(
    async (status: 'completed' | 'partial') => {
      const nowIso = new Date().toISOString();
      const id =
        activeSessionIdRef.current ??
        `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const startedAt = sessionStartedAtRef.current ?? nowIso;
      const actualMins = Math.max(
        0.1,
        Number((elapsedSecondsRef.current / 60).toFixed(2))
      );
      const cleanIntention = intention.trim();
      const plannedSecs =
        focusMode === 'calm-reset' ? PACKUP_SECONDS : taskSeconds;

      const newSession: FocusSession = {
        id,
        intention: cleanIntention,
        plannedMinutes: Math.max(1, Math.round(plannedSecs / 60)),
        actualMinutes: actualMins,
        overtimeSeconds: overtimeSecondsRef.current,
        mode: focusMode,
        status,
        usedStartSmall: focusMode === 'start-small',
        vesselType,
        startedAt,
        endedAt: nowIso,
        updatedAt: nowIso,
        pauseEvents: [...sessionPausesRef.current],
        timelineEvents: [...sessionTimelineRef.current],
      };

      if (cleanIntention) {
        setRecentIntentions(saveLastIntention(cleanIntention));
      }

      const res = await enqueueSessionSave(newSession);
      setSessions(res.sessions);
      setPendingCount(res.pendingCount);
    },
    [intention, taskSeconds, focusMode, vesselType]
  );

  const clearActiveSessionTracking = () => {
    activeSessionIdRef.current = null;
    sessionStartedAtRef.current = null;
    elapsedSecondsRef.current = 0;
    overtimeSecondsRef.current = 0;
    sessionPausesRef.current = [];
    sessionTimelineRef.current = [];
    currentPauseIdRef.current = null;
    halfwayFiredRef.current = false;
    setOvertimeSeconds(0);
    setCheckpointCount(0);
  };

  const triggerCompletion = useCallback(() => {
    setIsRunning(false);
    setCurrentPhase('completed');
    setShowPauseAnchor(false);
    setAlarmRinging(true);
    setTransitionBanner('Session complete — well anchored.');

    if (audioSettings.soundEnabled) {
      playCelebrationChime(audioSettings.volume);
    }
    sendGentleAlert(
      'Focus Session Complete',
      intention.trim()
        ? `Finished: ${intention.trim()}`
        : 'Your visual focus block is complete.'
    );

    void persistSession('completed').then(() => {
      clearActiveSessionTracking();
    });

    try {
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#10b981', '#38bdf8', '#f59e0b', '#a855f7'],
      });
    } catch {
      // Ignore if canvas unavailable
    }
  }, [audioSettings, intention, persistSession, sendGentleAlert]);

  const advancePhase = useCallback(
    (fromPhase: TimerPhase) => {
      if (fromPhase === 'active') {
        if (tunePrefs.flowPastZero && focusMode !== 'calm-reset') {
          setCurrentPhase('overtime');
          setRemainingSeconds(0);
          setOvertimeSeconds(0);
          overtimeSecondsRef.current = 0;
          setTransitionBanner(
            '00:00 reached — flowing gently in overtime. Tap Wrap Up when ready.'
          );
          if (audioSettings.soundEnabled) {
            playPhaseTransitionCue('active', audioSettings.volume);
          }
          sendGentleAlert(
            'Flowing Past 00:00',
            'Your block is complete and gently counting upward.'
          );
          return;
        }

        if (focusMode === 'start-small') {
          setCurrentPhase('packup');
          setRemainingSeconds(PACKUP_SECONDS);
          setTotalSecondsForPhase(PACKUP_SECONDS);
          setTransitionBanner(
            'Focus block complete — 5m gentle breathe & wind-down'
          );
          if (audioSettings.soundEnabled) {
            playPhaseTransitionCue('packup', audioSettings.volume);
          }
          sendGentleAlert(
            'Focus Block Complete',
            'Entering 5m breathe & wind-down to decompress.'
          );
        } else {
          triggerCompletion();
        }
        return;
      }

      if (fromPhase === 'packup' || fromPhase === 'overtime') {
        triggerCompletion();
      }
    },
    [
      audioSettings.soundEnabled,
      audioSettings.volume,
      focusMode,
      sendGentleAlert,
      taskSeconds,
      triggerCompletion,
      tunePrefs.flowPastZero,
    ]
  );

  // Main Timer Ticking Engine
  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      elapsedSecondsRef.current += 1;
      tickParityRef.current = !tickParityRef.current;

      if (audioSettings.soundEnabled && audioSettings.mechanicalTickEnabled) {
        playEscapementTick(tickParityRef.current, audioSettings.volume);
      }

      if (currentPhase === 'overtime') {
        overtimeSecondsRef.current += 1;
        setOvertimeSeconds(overtimeSecondsRef.current);
        return;
      }

      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          advancePhase(currentPhase);
          return 0;
        }

        const newRemaining = prev - 1;

        if (
          currentPhase === 'active' &&
          audioSettings.soundEnabled &&
          audioSettings.halfwayCueEnabled &&
          !halfwayFiredRef.current &&
          totalSecondsForPhase >= 20 &&
          newRemaining <= Math.floor(totalSecondsForPhase / 2)
        ) {
          halfwayFiredRef.current = true;
          playHalfwayChime(audioSettings.volume);
        }

        if (
          audioSettings.intervalChimeEnabled &&
          audioSettings.soundEnabled &&
          newRemaining % 60 === 0 &&
          newRemaining > 0
        ) {
          playIntervalChime(
            audioSettings.selectedChimeTone,
            audioSettings.volume
          );
        }

        return newRemaining;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    isRunning,
    currentPhase,
    audioSettings,
    totalSecondsForPhase,
    advancePhase,
  ]);

  const handleStart = (overrideSeconds?: number, overrideMode?: FocusMode) => {
    const modeToUse = overrideMode ?? focusMode;
    const secsToUse = overrideSeconds ?? taskSeconds;
    if (overrideSeconds !== undefined) {
      setTaskSeconds(overrideSeconds);
    }
    setAlarmRinging(false);

    if (audioSettings.soundEnabled) {
      playStartSound(audioSettings.volume);
    }
    setShowPauseAnchor(false);
    setLoggedPauseReason(null);
    currentPauseIdRef.current = null;

    if (currentPhase === 'idle' || currentPhase === 'completed') {
      activeSessionIdRef.current = `sess_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      sessionStartedAtRef.current = new Date().toISOString();
      elapsedSecondsRef.current = 0;
      overtimeSecondsRef.current = 0;
      sessionPausesRef.current = [];
      sessionTimelineRef.current = [];
      halfwayFiredRef.current = false;
      setOvertimeSeconds(0);
      setCheckpointCount(0);

      if (modeToUse === 'calm-reset') {
        setCurrentPhase('packup');
        setRemainingSeconds(PACKUP_SECONDS);
        setTotalSecondsForPhase(PACKUP_SECONDS);
        setTransitionBanner('5m Calm Reset — follow the 4-4-4 breathing halo.');
      } else {
        setCurrentPhase('active');
        setRemainingSeconds(secsToUse);
        setTotalSecondsForPhase(secsToUse);
        setTransitionBanner(null);
      }
    } else {
      setTransitionBanner(null);
    }

    if (intention.trim()) {
      setRecentIntentions(saveLastIntention(intention));
    }
    setIsRunning(true);
  };

  const handlePause = () => {
    if (audioSettings.soundEnabled) {
      playPauseSound(audioSettings.volume);
    }
    setIsRunning(false);
    setLoggedPauseReason(null);
    currentPauseIdRef.current = `pause_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    setShowPauseAnchor(true);
  };

  const { docPipContainer, openFloatingPiP, maximizeFloatingPiP } =
    useFloatingSticker(
      {
        vesselType,
        progress: currentProgress,
        isRunning,
        isCompleted: currentPhase === 'completed',
        isOvertime: currentPhase === 'overtime',
        overtimeSeconds,
        displayMode,
        remainingSeconds,
        phase: currentPhase,
        backdropId,
        handsStyle: tunePrefs.handsStyle,
        themeSettings,
      },
      () => {
        if (isRunning) handlePause();
        else handleStart();
      }
    );

  const handleTagPauseReason = (reason: PauseReason) => {
    playTactileClick();
    const minuteOffset = Math.max(
      0.5,
      Number((elapsedSecondsRef.current / 60).toFixed(1))
    );
    const pauseId =
      currentPauseIdRef.current ??
      `pause_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    currentPauseIdRef.current = pauseId;

    const event: PauseEvent = {
      id: pauseId,
      minuteOffset,
      reason,
      phase: currentPhase,
      createdAt: new Date().toISOString(),
    };

    const existingIdx = sessionPausesRef.current.findIndex(
      (p) => p.id === pauseId
    );
    if (existingIdx >= 0) {
      sessionPausesRef.current[existingIdx] = event;
    } else {
      sessionPausesRef.current.push(event);
    }

    const timelineEv: TimelineEvent = {
      id: `tl_${pauseId}`,
      type: 'pause',
      minuteOffset,
      label: reason,
      phase: currentPhase,
      createdAt: event.createdAt,
    };
    const tlIdx = sessionTimelineRef.current.findIndex(
      (t) => t.id === timelineEv.id
    );
    if (tlIdx >= 0) {
      sessionTimelineRef.current[tlIdx] = timelineEv;
    } else {
      sessionTimelineRef.current.push(timelineEv);
    }

    setLoggedPauseReason(
      `Noted: ${reason} around minute ${Math.max(1, Math.round(minuteOffset))}`
    );
  };

  const handleMarkCheckpoint = () => {
    if (audioSettings.soundEnabled) {
      playMilestonePing(audioSettings.volume);
    } else {
      playTactileClick();
    }
    const minuteOffset = Math.max(
      0.2,
      Number((elapsedSecondsRef.current / 60).toFixed(1))
    );
    const nextCount = checkpointCount + 1;
    const ev: TimelineEvent = {
      id: `cp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'checkpoint',
      minuteOffset,
      label: `Milestone #${nextCount}`,
      phase: currentPhase,
      createdAt: new Date().toISOString(),
    };
    sessionTimelineRef.current.push(ev);
    setCheckpointCount(nextCount);
    setTransitionBanner(
      `Marked Milestone #${nextCount} at minute ${Math.max(
        1,
        Math.round(minuteOffset)
      )}.`
    );
  };

  const handleSaveEarly = async () => {
    playTactileClick();
    setIsRunning(false);
    setAlarmRinging(false);
    const loggedMins = Math.max(1, Math.round(elapsedSecondsRef.current / 60));
    await persistSession('partial');
    clearActiveSessionTracking();
    setShowPauseAnchor(false);
    setLoggedPauseReason(null);
    setCurrentPhase('idle');
    const idleSecs = focusMode === 'calm-reset' ? PACKUP_SECONDS : taskSeconds;
    setRemainingSeconds(idleSecs);
    setTotalSecondsForPhase(idleSecs);
    setTransitionBanner(
      `Saved ${loggedMins}m early — momentum preserved in your Journal.`
    );
  };

  const handleReset = () => {
    playTactileClick();
    setIsRunning(false);
    setAlarmRinging(false);
    setShowPauseAnchor(false);
    setLoggedPauseReason(null);
    setTransitionBanner(null);
    clearActiveSessionTracking();
    setCurrentPhase('idle');
    const idleSecs = focusMode === 'calm-reset' ? PACKUP_SECONDS : taskSeconds;
    setRemainingSeconds(idleSecs);
    setTotalSecondsForPhase(idleSecs);
  };

  const handleAdjustTime = (deltaMinutes: number) => {
    playTactileClick();
    const newRemaining = Math.max(15, remainingSeconds + deltaMinutes * 60);
    setRemainingSeconds(newRemaining);
    if (newRemaining > totalSecondsForPhase) {
      setTotalSecondsForPhase(newRemaining);
    }
  };

  const handleDeleteSession = async (id: string) => {
    const res = await enqueueSessionDelete(id);
    setSessions(res.sessions);
    setPendingCount(res.pendingCount);
  };

  const handleClearAllSessions = async () => {
    const res = await enqueueSessionsClear();
    setSessions(res.sessions);
    setPendingCount(res.pendingCount);
  };

  const handleExportSvg = () => {
    const svgEl = document.getElementById('atomic-chronometer-svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgEl);
    if (!source.includes('xmlns="http://www.w3.org/2000/svg"')) {
      source = source.replace(
        '<svg',
        '<svg xmlns="http://www.w3.org/2000/svg"'
      );
    }
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronometer-${backdropId}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleEnterStickerMode = async () => {
    playTactileClick();
    setShowSettings(false);

    // Desktop Chromium: always-on-top interactive Document PiP window.
    // Mobile / unsupported browsers: minimize the whole app into the in-tab sticker.
    const openedPiP = await openFloatingPiP();
    if (!openedPiP) {
      openMovableSticker();
    }
  };

  const exitStickerMode = () => {
    setStickerMode(false);
    try {
      const historyState = window.history.state as
        | { vtaStickerMinimized?: boolean }
        | null;
      if (historyState?.vtaStickerMinimized) {
        window.history.back();
      }
    } catch {
      // ignore
    }
  };

  const openMovableSticker = () => {
    const width = 190;
    const height = 290;
    const maxX = Math.max(8, window.innerWidth - width - 12);
    const maxY = Math.max(8, window.innerHeight - height - 12);
    setStickerPos({
      x: Math.min(maxX, Math.max(8, window.innerWidth - width - 16)),
      y: Math.min(maxY, Math.max(8, 84)),
    });
    setStickerMode(true);
  };

  const clampStickerPos = (x: number, y: number) => {
    const width = 190;
    const height = 290;
    return {
      x: Math.min(Math.max(8, window.innerWidth - width - 8), Math.max(8, x)),
      y: Math.min(Math.max(8, window.innerHeight - height - 8), Math.max(8, y)),
    };
  };

  useEffect(() => {
    if (!stickerMode) return;
    const onResize = () => {
      setStickerPos((prev) => clampStickerPos(prev.x, prev.y));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [stickerMode]);

  // In-tab minimize: Android/browser Back restores the full app instead of
  // leaving or closing the webapp while the sticker is active.
  useEffect(() => {
    if (!stickerMode) return;
    try {
      window.history.pushState(
        {
          ...(window.history.state as Record<string, unknown> | null),
          vtaStickerMinimized: true,
        },
        ''
      );
    } catch {
      // ignore history restrictions
    }
    const onPopState = () => setStickerMode(false);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [stickerMode]);

  const renderStickerVisual = (forPiP = false) => {
    if (vesselType === 'chronometer') {
      return (
        <AtomicClockMascot
          svgId={
            forPiP
              ? 'atomic-chronometer-pip-svg'
              : 'atomic-chronometer-sticker-svg'
          }
          progress={currentProgress}
          isRunning={isRunning}
          isCompleted={currentPhase === 'completed'}
          isOvertime={currentPhase === 'overtime'}
          overtimeSeconds={overtimeSeconds}
          phase={currentPhase}
          focusMode={focusMode}
          displayMode={displayMode}
          remainingSeconds={remainingSeconds}
          backdropId={backdropId}
          handsStyle={tunePrefs.handsStyle}
          themeSettings={themeSettings}
          stickerOnly={true}
          onQuickToggle={() => (isRunning ? handlePause() : handleStart())}
        />
      );
    }
    if (vesselType === 'cylinder') {
      return (
        <VisualTimerVessel
          progress={currentProgress}
          isRunning={isRunning}
          isCompleted={currentPhase === 'completed'}
          displayMode={displayMode}
          remainingSeconds={remainingSeconds}
          totalSeconds={totalSecondsForPhase}
          phase={currentPhase}
          themeSettings={themeSettings}
          stickerOnly={true}
          onQuickToggle={() => (isRunning ? handlePause() : handleStart())}
        />
      );
    }
    return (
      <HourglassVessel
        progress={currentProgress}
        isRunning={isRunning}
        isCompleted={currentPhase === 'completed'}
        displayMode={displayMode}
        remainingSeconds={remainingSeconds}
        phase={currentPhase}
        themeSettings={themeSettings}
        stickerOnly={true}
        onQuickToggle={() => (isRunning ? handlePause() : handleStart())}
      />
    );
  };

  const currentElapsedMinutes = Math.max(
    1,
    Math.round(elapsedSecondsRef.current / 60)
  );

  return (
    <div
      style={{
        backgroundColor: surfaceTokens.canvasBg,
        color: surfaceTokens.textPrimary,
      }}
      className="min-h-screen flex flex-col antialiased selection:bg-sky-500 selection:text-white transition-colors"
    >
      {/* Document Picture-in-Picture React Portal (~268x268 Always-On-Top Interactive Sticker) */}
      {docPipContainer &&
        createPortal(
          <div className="relative w-full h-full flex items-center justify-center p-2">
            {renderStickerVisual(true)}
            <button
              id="maximize-pip-sticker-btn"
              type="button"
              onClick={() => {
                playTactileClick();
                setStickerMode(false);
                void maximizeFloatingPiP();
              }}
              aria-label="Maximize to full web app"
              title="Maximize to full web app"
              className="absolute top-1 right-1 min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center bg-white/90 text-stone-700 hover:bg-white border border-stone-200 shadow-sm cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>,
          docPipContainer
        )}

      {/* Clean 3-Zone Top Bar */}
      <header
        style={{
          backgroundColor: surfaceTokens.headerBg,
          borderColor: surfaceTokens.border,
        }}
        aria-hidden={stickerMode || undefined}
        className={`w-full border-b backdrop-blur-md sticky top-0 z-30 transition-colors ${
          stickerMode ? 'hidden' : ''
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single wordmark */}
          <a
            href="/"
            className="text-base sm:text-lg font-bold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0"
          >
            Visual Time Anchor
          </a>

          {/* Zone 3: Install App + Settings + Guide */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              id="open-settings-btn"
              type="button"
              onClick={() => {
                playTactileClick();
                setShowSettings(true);
              }}
              className="min-h-[40px] flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:text-stone-900 dark:hover:text-white px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label="Open theme and sound settings"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
            <button
              id="toggle-adhd-guide-btn"
              type="button"
              onClick={() => {
                playTactileClick();
                setShowADHDGuide(!showADHDGuide);
              }}
              className="min-h-[40px] flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Guide</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main
        aria-hidden={stickerMode || undefined}
        className={`w-full max-w-5xl mx-auto flex-1 px-4 sm:px-6 py-5 sm:py-6 space-y-4 ${
          stickerMode ? 'hidden' : ''
        }`}
      >
        {/* Primary Section Switcher: Visual Alarm | Simple Notes */}
        <nav
          aria-label="Primary sections"
          className="w-full grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200/70 dark:border-stone-700/60"
        >
          <button
            id="section-visual-alarm-tab"
            type="button"
            onClick={() => {
              playTactileClick();
              setActiveSection('alarm');
            }}
            style={
              activeSection === 'alarm'
                ? { background: accentGradient }
                : undefined
            }
            aria-current={activeSection === 'alarm' ? 'page' : undefined}
            className={`min-h-[42px] px-3 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeSection === 'alarm'
                ? 'text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <AlarmClock className="w-4 h-4" />
            <span>Visual Alarm</span>
          </button>
          <button
            id="section-simple-notes-tab"
            type="button"
            onClick={() => {
              playTactileClick();
              setActiveSection('notes');
            }}
            style={
              activeSection === 'notes'
                ? { background: accentGradient }
                : undefined
            }
            aria-current={activeSection === 'notes' ? 'page' : undefined}
            className={`min-h-[42px] px-3 py-2 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              activeSection === 'notes'
                ? 'text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            <StickyNote className="w-4 h-4" />
            <span>Simple Notes</span>
          </button>
        </nav>

        {/* Sensory Guide Drawer */}
        {showADHDGuide && (
          <div
            style={{
              backgroundColor: surfaceTokens.cardBg,
              borderColor: surfaceTokens.border,
            }}
            className="w-full p-4 sm:p-5 rounded-2xl border text-xs sm:text-sm space-y-2.5 shadow-xs"
          >
            <div className="flex items-center justify-between font-bold text-stone-800 dark:text-stone-200">
              <span className="flex items-center gap-1.5 text-stone-900 dark:text-stone-100">
                <Sparkles
                  className="w-4 h-4"
                  style={{ color: themeSettings.gradientStart }}
                />{' '}
                Designing for Time Blindness &amp; Drift
              </span>
              <button
                type="button"
                onClick={() => setShowADHDGuide(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
                aria-label="Close guide"
              >
                ✕
              </button>
            </div>
            <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
              Use the <strong>Visual Alarm</strong> section for your countdown:
              switch views between <strong>Cylinder</strong>,{' '}
              <strong>Hourglass</strong>, and <strong>Chronometer</strong>, anchor
              one intention, pick <strong>Start Small</strong>,{' '}
              <strong>Focus Block</strong>, or <strong>Calm Reset</strong>, type{' '}
              <code>hh:mm:ss</code> (or drag the Chronometer dial rim 1–60m), and tap{' '}
              <strong>OK</strong>. The timer only starts when you press Begin or OK.
              Jot quick thoughts in <strong>Simple Notes</strong>; everything works
              100% offline.
            </p>
          </div>
        )}

        {/* Visual Alarm Section — keeps core timer mounted when switching sections */}
        <div
          id="visual-alarm-section"
          className={activeSection === 'alarm' ? 'space-y-4' : 'hidden'}
        >
        {/* Core Timer Workspace (controls now live in Settings) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-12 w-full max-w-3xl mx-auto space-y-4">
            <section
              id="main-timer-widget"
              style={{
                backgroundColor: surfaceTokens.cardBg,
                borderColor: surfaceTokens.border,
              }}
              className="w-full rounded-3xl p-5 sm:p-6 border shadow-xs flex flex-col items-center space-y-5"
            >
              {/* Status + Companion + Sticker Trigger */}
              <div className="w-full flex items-center justify-between gap-3">
                <CalmMascot phase={currentPhase} isRunning={isRunning} />

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-semibold text-stone-600 dark:text-stone-300 whitespace-nowrap">
                    {currentPhase === 'idle'
                      ? 'Ready to Flow'
                      : currentPhase === 'prep'
                      ? 'Ease-In · 2m'
                      : currentPhase === 'active'
                      ? 'Focus Block'
                      : currentPhase === 'overtime'
                      ? 'Flowing Past 00:00'
                      : currentPhase === 'packup'
                      ? 'Breathe · 5m'
                      : 'Completed'}
                  </span>

                  <button
                    id="enter-sticker-mode-btn"
                    type="button"
                    onClick={() => void handleEnterStickerMode()}
                    className="min-h-[38px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-xs font-semibold text-stone-700 dark:text-stone-200 transition-colors cursor-pointer whitespace-nowrap"
                    title="Minimize to a floating Sticker; maximize anytime to restore the full app"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Sticker</span>
                  </button>
                </div>
              </div>

              {/* Switchable Scenic Backdrops Bar (when in Chronometer view) */}
              {vesselType === 'chronometer' && (
                <div className="w-full flex flex-wrap items-center justify-between gap-2 pb-1">
                  <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                    Backdrop
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {BACKDROP_OPTIONS.map((b) => {
                      const isBackdropActive = backdropId === b.id;
                      return (
                        <button
                          key={b.id}
                          id={`backdrop-${b.id}-btn`}
                          type="button"
                          onClick={() => {
                            playTactileClick();
                            setBackdropId(b.id);
                          }}
                          style={
                            isBackdropActive
                              ? {
                                  borderColor: themeSettings.gradientStart,
                                  backgroundColor: hexToRgba(
                                    themeSettings.gradientStart,
                                    0.14
                                  ),
                                }
                              : undefined
                          }
                          className={`min-h-[32px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            isBackdropActive
                              ? 'text-stone-900 dark:text-white'
                              : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-300'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full border border-stone-300 dark:border-stone-600 shrink-0"
                            style={{ backgroundColor: b.swatch }}
                          />
                          <span>{b.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Gentler Phase-Transition Cue Bar */}
              {transitionBanner && (
                <div
                  role="status"
                  className="w-full rounded-2xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200/80 dark:border-stone-700/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-700 dark:text-stone-200"
                >
                  <span className="font-medium">{transitionBanner}</span>

                  {(currentPhase === 'prep' || currentPhase === 'packup') && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAdjustTime(2)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer whitespace-nowrap"
                      >
                        +2m Stay
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTactileClick();
                          advancePhase(currentPhase);
                        }}
                        style={{ background: accentGradient }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-white font-semibold hover:brightness-105 cursor-pointer whitespace-nowrap"
                      >
                        <span>
                          {currentPhase === 'prep'
                            ? 'Enter Focus'
                            : 'Finish Now'}
                        </span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {currentPhase === 'overtime' && (
                    <button
                      id="wrap-up-overtime-btn"
                      type="button"
                      onClick={triggerCompletion}
                      style={{ background: accentGradient }}
                      className="px-3 py-1 rounded-lg hover:brightness-105 text-white font-bold cursor-pointer whitespace-nowrap"
                    >
                      Wrap Up &amp; Save
                    </button>
                  )}
                </div>
              )}

              {/* Visual Timer Stage (Cylinder | Hourglass | Chronometer) */}
              <div className="w-full flex justify-center">
                {vesselType === 'chronometer' ? (
                  <AtomicClockMascot
                    progress={currentProgress}
                    isRunning={isRunning}
                    isCompleted={currentPhase === 'completed'}
                    isOvertime={currentPhase === 'overtime'}
                    overtimeSeconds={overtimeSeconds}
                    phase={currentPhase}
                    focusMode={focusMode}
                    displayMode={displayMode}
                    remainingSeconds={remainingSeconds}
                    backdropId={backdropId}
                    handsStyle={tunePrefs.handsStyle}
                    themeSettings={themeSettings}
                    canDragDial={
                      currentPhase === 'idle' &&
                      !isRunning &&
                      focusMode !== 'calm-reset'
                    }
                    pointerAnticipation={ctaAnticipation}
                    onDialMinutesChange={(mins) => {
                      const secs = mins * 60;
                      setTaskSeconds(secs);
                      if (currentPhase === 'idle') {
                        setRemainingSeconds(secs);
                        setTotalSecondsForPhase(secs);
                      }
                    }}
                    onWinkTap={() => {
                      if (audioSettings.soundEnabled) playTactileClick(0.35);
                    }}
                    onQuickToggle={() => (isRunning ? handlePause() : handleStart())}
                  />
                ) : vesselType === 'cylinder' ? (
                  <VisualTimerVessel
                    progress={currentProgress}
                    isRunning={isRunning}
                    isCompleted={currentPhase === 'completed'}
                    displayMode={displayMode}
                    remainingSeconds={remainingSeconds}
                    totalSeconds={totalSecondsForPhase}
                    phase={currentPhase}
                    themeSettings={themeSettings}
                    onQuickToggle={() => (isRunning ? handlePause() : handleStart())}
                  />
                ) : (
                  <HourglassVessel
                    progress={currentProgress}
                    isRunning={isRunning}
                    isCompleted={currentPhase === 'completed'}
                    displayMode={displayMode}
                    remainingSeconds={remainingSeconds}
                    phase={currentPhase}
                    themeSettings={themeSettings}
                    onQuickToggle={() => (isRunning ? handlePause() : handleStart())}
                  />
                )}
              </div>

              {/* Primary Controls + Running Milestones (Mark) & +5m */}
              <div className="w-full flex flex-col sm:flex-row items-center gap-2.5">
                {!isRunning ? (
                  <button
                    id="main-start-btn"
                    type="button"
                    onMouseEnter={() => setCtaAnticipation(true)}
                    onMouseLeave={() => setCtaAnticipation(false)}
                    onClick={() => handleStart()}
                    style={{ background: accentGradient }}
                    className="w-full sm:flex-1 min-h-[48px] py-3.5 px-6 rounded-2xl hover:brightness-105 active:brightness-95 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {currentPhase === 'idle'
                        ? focusMode === 'calm-reset'
                          ? 'Begin 5m Calm Reset'
                          : 'Begin Focus'
                        : currentPhase === 'completed'
                        ? 'Start Another Block'
                        : 'Resume Flow'}
                    </span>
                  </button>
                ) : (
                  <button
                    id="main-pause-btn"
                    type="button"
                    onClick={handlePause}
                    className="w-full sm:flex-1 min-h-[48px] py-3.5 px-6 rounded-2xl bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pause</span>
                  </button>
                )}

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-center">
                  {currentPhase !== 'idle' && currentPhase !== 'completed' && (
                    <button
                      id="btn-mark-checkpoint"
                      type="button"
                      onClick={handleMarkCheckpoint}
                      style={{
                        borderColor: themeSettings.gradientStart,
                        backgroundColor: hexToRgba(
                          themeSettings.gradientStart,
                          0.12
                        ),
                      }}
                      className="min-h-[48px] px-3.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 border text-stone-800 dark:text-stone-100 hover:brightness-95 cursor-pointer whitespace-nowrap"
                      title="Mark a calm milestone checkpoint"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>
                        Mark{checkpointCount > 0 ? ` (${checkpointCount})` : ''}
                      </span>
                    </button>
                  )}

                  {currentPhase !== 'overtime' && (
                    <>
                      <button
                        id="btn-adjust-minus-1"
                        type="button"
                        onClick={() => handleAdjustTime(-1)}
                        disabled={remainingSeconds <= 60}
                        className="min-h-[48px] px-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                        title="Subtract 1 minute"
                      >
                        <Minus className="w-3.5 h-3.5" />
                        <span>1m</span>
                      </button>

                      <button
                        id="btn-adjust-plus-5"
                        type="button"
                        onClick={() => handleAdjustTime(5)}
                        className="min-h-[48px] px-3 rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        title="Add 5 minutes"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>5m</span>
                      </button>
                    </>
                  )}

                  <button
                    id="btn-reset-timer"
                    type="button"
                    onClick={handleReset}
                    className="min-h-[48px] min-w-[48px] rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center justify-center transition-colors cursor-pointer"
                    title="Reset timer"
                    aria-label="Reset timer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Shame-Free Pause Check-In & Save Early */}
              {showPauseAnchor &&
                !isRunning &&
                currentPhase !== 'idle' &&
                currentPhase !== 'completed' && (
                  <div
                    id="pause-anchor-panel"
                    className="w-full rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/70 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                        Paused around minute {currentElapsedMinutes} — check in
                        gently:
                      </span>
                      {loggedPauseReason && (
                        <span className="text-xs font-medium text-stone-700 dark:text-stone-200 flex items-center gap-1">
                          <Check
                            className="w-3.5 h-3.5"
                            style={{ color: themeSettings.gradientStart }}
                          />
                          {loggedPauseReason}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {PAUSE_REASONS.map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => handleTagPauseReason(reason)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 hover:border-stone-400 dark:hover:border-stone-500 text-xs font-medium text-stone-700 dark:text-stone-200 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {reason}
                        </button>
                      ))}
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/70 dark:border-stone-700/60">
                      <span className="text-xs text-stone-500 dark:text-stone-400">
                        Stopping early still counts toward your rhythm.
                      </span>
                      <button
                        id="log-partial-credit-btn"
                        type="button"
                        onClick={() => void handleSaveEarly()}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                      >
                        Save Early ({currentElapsedMinutes}m)
                      </button>
                    </div>
                  </div>
                )}

              {/* Quick Focus Block Chips + Direct hh:mm:ss Time Input + OK to Start */}
              {focusMode !== 'calm-reset' && (
                <div className="w-full pt-3 border-t border-stone-100 dark:border-stone-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                      Quick Blocks
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {QUICK_BLOCK_MINUTES.map((mins) => {
                        const isSelected = taskSeconds === mins * 60;
                        return (
                          <button
                            key={mins}
                            type="button"
                            disabled={
                              isRunning ||
                              (currentPhase !== 'idle' &&
                                currentPhase !== 'completed')
                            }
                            onClick={() => {
                              playTactileClick();
                              const secs = mins * 60;
                              setTaskSeconds(secs);
                              if (currentPhase === 'idle') {
                                setRemainingSeconds(secs);
                                setTotalSecondsForPhase(secs);
                              }
                            }}
                            style={
                              isSelected ? { background: accentGradient } : undefined
                            }
                            className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer disabled:opacity-45 whitespace-nowrap ${
                              isSelected
                                ? 'text-white shadow-xs'
                                : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                            }`}
                          >
                            {mins}m
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <DurationInput
                    totalSeconds={taskSeconds}
                    onChange={(secs) => {
                      setTaskSeconds(secs);
                      if (currentPhase === 'idle') {
                        setRemainingSeconds(secs);
                        setTotalSecondsForPhase(secs);
                      }
                    }}
                    onConfirmAndStart={(secs) => handleStart(secs)}
                    disabled={
                      isRunning ||
                      (currentPhase !== 'idle' && currentPhase !== 'completed')
                    }
                    accentGradient={accentGradient}
                  />
                </div>
              )}
            </section>
          </div>

        </div>
        </div>

        {/* Simple Notes Section — local extension, never starts the timer */}
        <div
          id="simple-notes-panel"
          className={activeSection === 'notes' ? 'block' : 'hidden'}
        >
          <SimpleNotes
            accentGradient={accentGradient}
            cardBg={surfaceTokens.cardBg}
            borderColor={surfaceTokens.border}
          />
        </div>
      </main>

      {/* Movable Sticker Widget — simple draggable floating timer for mobile/fallback */}
      {stickerMode && (
        <div
          id="movable-sticker-widget"
          style={{
            left: stickerPos.x,
            top: stickerPos.y,
            width: 190,
            backgroundColor: surfaceTokens.cardBg,
            borderColor: surfaceTokens.border,
          }}
          className="fixed z-40 rounded-2xl border shadow-2xl p-1.5 select-none"
        >
          <div
            id="movable-sticker-drag-handle"
            onPointerDown={(e) => {
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              stickerDragRef.current = {
                pointerId: e.pointerId,
                offsetX: e.clientX - stickerPos.x,
                offsetY: e.clientY - stickerPos.y,
              };
            }}
            onPointerMove={(e) => {
              const drag = stickerDragRef.current;
              if (!drag || drag.pointerId !== e.pointerId) return;
              setStickerPos(
                clampStickerPos(
                  e.clientX - drag.offsetX,
                  e.clientY - drag.offsetY
                )
              );
            }}
            onPointerUp={(e) => {
              if (stickerDragRef.current?.pointerId !== e.pointerId) return;
              stickerDragRef.current = null;
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            onPointerCancel={(e) => {
              if (stickerDragRef.current?.pointerId === e.pointerId) {
                stickerDragRef.current = null;
              }
            }}
            className="flex items-center justify-between gap-2 px-1.5 pb-1 cursor-grab active:cursor-grabbing touch-none"
            title="Drag to move widget"
          >
            <span className="text-[10px] font-semibold text-stone-500 dark:text-stone-400 flex items-center gap-1">
              <GripHorizontal className="w-3.5 h-3.5" />
              Drag sticker
            </span>
            <div className="flex items-center gap-0.5">
              <button
                id="maximize-sticker-btn"
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  playTactileClick();
                  exitStickerMode();
                }}
                aria-label="Maximize to full web app"
                title="Maximize to full web app"
                className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                id="exit-sticker-mode-btn"
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  playTactileClick();
                  exitStickerMode();
                }}
                aria-label="Close sticker and restore full web app"
                title="Close sticker and restore full web app"
                className="min-h-[30px] min-w-[30px] rounded-lg flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="w-full rounded-xl overflow-hidden flex items-center justify-center bg-stone-50/50 dark:bg-stone-800/40">
            <div style={{ width: 212, zoom: 0.8 }}>
              {renderStickerVisual(false)}
            </div>
          </div>
        </div>
      )}

      {/* Calm Bottom-Left OfflineIndicator Banner */}
      {!stickerMode && (!isOnline || pendingCount > 0) && (
        <div
          id="offline-indicator"
          role="status"
          className="fixed bottom-4 left-4 z-40 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 bg-amber-50 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 shadow-md"
        >
          <span>{isOnline ? 'Syncing offline changes' : 'Offline Mode'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{pendingCount} queued</span>
        </div>
      )}

      {/* Visual Alarm Ringing Overlay — one-shot, only after a user-started timer finishes */}
      {alarmRinging && (
        <div
          id="visual-alarm-overlay"
          role="alertdialog"
          aria-modal="true"
          aria-label="Visual alarm ringing"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm"
        >
          <div
            style={{ backgroundColor: surfaceTokens.cardBg, borderColor: surfaceTokens.border }}
            className="w-full max-w-sm rounded-3xl border p-6 text-center space-y-4 shadow-2xl"
          >
            <div className="flex justify-center">
              <span
                style={{ background: accentGradient }}
                className="w-16 h-16 rounded-2xl text-white flex items-center justify-center animate-pulse"
              >
                <BellRing className="w-8 h-8" />
              </span>
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-extrabold text-stone-900 dark:text-stone-100">
                Time&apos;s up
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                {intention.trim()
                  ? `“${intention.trim()}”`
                  : 'Your visual alarm finished.'}
              </p>
              <p className="text-xs text-stone-400 dark:text-stone-500">
                Ringing stops when you dismiss it.
              </p>
            </div>
            <button
              id="dismiss-alarm-btn"
              type="button"
              onClick={() => {
                playTactileClick();
                setAlarmRinging(false);
              }}
              style={{ background: accentGradient }}
              className="w-full min-h-[48px] rounded-2xl text-white font-bold text-sm hover:brightness-105 active:brightness-95 transition-all cursor-pointer"
            >
              Dismiss Alarm
            </button>
          </div>
        </div>
      )}

      <SettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        themeSettings={themeSettings}
        onUpdateTheme={setThemeSettings}
        audioSettings={audioSettings}
        onUpdateAudio={(next) => {
          setAudioSettings(next);
          setTunePrefs((prev) => ({
            ...prev,
            gentleChimes: next.soundEnabled,
            halfwayCue: next.halfwayCueEnabled,
            mechanicalTick: next.mechanicalTickEnabled,
          }));
        }}
        backdropId={backdropId}
        onChangeBackdrop={setBackdropId}
        displayMode={displayMode}
        onChangeDisplayMode={setDisplayMode}
        vesselType={vesselType}
        onSelectVessel={setVesselType}
        keepAwakeEnabled={keepAwakeEnabled}
        wakeLockSupported={wakeLockSupported}
        onToggleKeepAwake={() => setKeepAwakeEnabled((v) => !v)}
        alertsSupported={alertsSupported}
        alertsEnabled={alertsEnabled}
        onToggleAlerts={() => void toggleAlerts()}
        tunePrefs={tunePrefs}
        onUpdateTunePrefs={(next) => {
          setTunePrefs(next);
          setAudioSettings((prev) => ({
            ...prev,
            soundEnabled: next.gentleChimes,
            halfwayCueEnabled: next.halfwayCue,
            mechanicalTickEnabled: next.mechanicalTick,
          }));
        }}
        onOpenStickerMode={() => void handleEnterStickerMode()}
        onExportSvg={handleExportSvg}
        focusMode={focusMode}
        onChangeFocusMode={setFocusMode}
        focusModeLocked={
          isRunning ||
          (currentPhase !== 'idle' && currentPhase !== 'completed')
        }
        intention={intention}
        onChangeIntention={setIntention}
        recentIntentions={recentIntentions
          .filter(
            (item) => item.toLowerCase() !== intention.trim().toLowerCase()
          )
          .slice(0, 3)}
      />
    </div>
  );
}
