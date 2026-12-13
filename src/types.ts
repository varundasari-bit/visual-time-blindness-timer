export type VesselType = 'cylinder' | 'hourglass' | 'chronometer';

export type TimerPhase =
  | 'idle'
  | 'prep'
  | 'active'
  | 'packup'
  | 'overtime'
  | 'completed';

export type FocusMode = 'start-small' | 'focus-block' | 'calm-reset';

export type DisplayMode = 'exact' | 'calm' | 'visual';

export type MascotBackdropId =
  | 'native'
  | 'sunburst'
  | 'mint-grid'
  | 'poster'
  | 'groove'
  | 'cosmic';

export type HandsStyle = 'live' | 'classic-1010';

export type SurfaceThemeId =
  | 'stone-light'
  | 'warm-cream'
  | 'slate-dark'
  | 'midnight';

export type GradientDirection = 'vertical' | 'diagonal' | 'radial';

export interface ThemeSettings {
  gradientStart: string;
  gradientEnd: string;
  gradientDirection: GradientDirection;
  surfaceTheme: SurfaceThemeId;
  usePhaseColors: boolean;
}

export type PauseReason =
  | 'Needed a breath'
  | 'Stepped away'
  | 'Brain tired'
  | 'Switched task'
  | 'Fatigue'
  | 'Distracted'
  | 'Needs Break'
  | 'Task Shifted'
  | 'Done Early';

export interface PauseEvent {
  id: string;
  minuteOffset: number;
  reason: PauseReason | string;
  phase: TimerPhase;
  createdAt: string;
}

export interface TimelineEvent {
  id: string;
  type: 'checkpoint' | 'pause';
  minuteOffset: number;
  label: string;
  phase: TimerPhase;
  createdAt: string;
}

export interface FocusSession {
  id: string;
  intention: string;
  plannedMinutes: number;
  actualMinutes: number;
  overtimeSeconds: number;
  mode: FocusMode;
  status: 'completed' | 'partial';
  usedStartSmall: boolean;
  vesselType: VesselType;
  startedAt: string;
  endedAt: string;
  updatedAt: string;
  pauseEvents: PauseEvent[];
  timelineEvents: TimelineEvent[];
}

export interface AudioSettings {
  soundEnabled: boolean;
  intervalChimeEnabled: boolean;
  intervalMinutes: number;
  halfwayCueEnabled: boolean;
  mechanicalTickEnabled: boolean;
  roomHumEnabled: boolean;
  volume: number; // 0 to 1
  selectedChimeTone: 'marimba' | 'zen-bell' | 'soft-click' | 'crystal';
}

export interface TunePreferences {
  handsStyle: HandsStyle;
  flowPastZero: boolean;
  gentleChimes: boolean;
  halfwayCue: boolean;
  mechanicalTick: boolean;
}
