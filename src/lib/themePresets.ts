import { SurfaceThemeId, ThemeSettings } from '../types';

export interface GradientPreset {
  id: string;
  name: string;
  start: string;
  end: string;
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'ocean-tide',
    name: 'Ocean Tide',
    start: '#38bdf8',
    end: '#2563eb',
  },
  {
    id: 'emerald-mint',
    name: 'Emerald Mint',
    start: '#34d399',
    end: '#059669',
  },
  {
    id: 'sunset-coral',
    name: 'Sunset Coral',
    start: '#fb923c',
    end: '#e11d48',
  },
  {
    id: 'lavender-dusk',
    name: 'Lavender Dusk',
    start: '#c084fc',
    end: '#6366f1',
  },
  {
    id: 'golden-amber',
    name: 'Golden Amber',
    start: '#fbbf24',
    end: '#d97706',
  },
  {
    id: 'teal-aurora',
    name: 'Teal Aurora',
    start: '#2dd4bf',
    end: '#0ea5e9',
  },
];

export interface SurfaceThemeTokens {
  id: SurfaceThemeId;
  label: string;
  isDark: boolean;
  canvasBg: string;
  cardBg: string;
  subCardBg: string;
  headerBg: string;
  border: string;
  textPrimary: string;
  textMuted: string;
  vesselWell: string;
  vesselStroke: string;
  swatch: string;
}

export const SURFACE_THEMES: Record<SurfaceThemeId, SurfaceThemeTokens> = {
  'stone-light': {
    id: 'stone-light',
    label: 'Crisp Stone',
    isDark: false,
    canvasBg: '#f5f5f4',
    cardBg: '#ffffff',
    subCardBg: '#fafaf9',
    headerBg: 'rgba(255, 255, 255, 0.88)',
    border: '#e7e5e4',
    textPrimary: '#1c1917',
    textMuted: '#78716c',
    vesselWell: '#f5f5f4',
    vesselStroke: '#d6d3d1',
    swatch: '#f5f5f4',
  },
  'warm-cream': {
    id: 'warm-cream',
    label: 'Warm Paper',
    isDark: false,
    canvasBg: '#F6F0E4',
    cardBg: '#FBF8F1',
    subCardBg: '#EFE5D3',
    headerBg: 'rgba(251, 248, 241, 0.9)',
    border: '#d6cbb8',
    textPrimary: '#2A3A44',
    textMuted: '#64748b',
    vesselWell: '#EFE5D3',
    vesselStroke: '#bfb39d',
    swatch: '#F6F0E4',
  },
  'slate-dark': {
    id: 'slate-dark',
    label: 'Slate Dusk',
    isDark: true,
    canvasBg: '#0f172a',
    cardBg: '#1e293b',
    subCardBg: '#334155',
    headerBg: 'rgba(30, 41, 59, 0.88)',
    border: '#334155',
    textPrimary: '#f8fafc',
    textMuted: '#94a3b8',
    vesselWell: '#0f172a',
    vesselStroke: '#475569',
    swatch: '#1e293b',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight Ink',
    isDark: true,
    canvasBg: '#09090b',
    cardBg: '#18181b',
    subCardBg: '#27272a',
    headerBg: 'rgba(24, 24, 27, 0.88)',
    border: '#27272a',
    textPrimary: '#fafafa',
    textMuted: '#a1a1aa',
    vesselWell: '#09090b',
    vesselStroke: '#3f3f46',
    swatch: '#18181b',
  },
};

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  gradientStart: '#38bdf8',
  gradientEnd: '#2563eb',
  gradientDirection: 'vertical',
  surfaceTheme: 'stone-light',
  usePhaseColors: false,
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function buildGradientCss(settings: ThemeSettings): string {
  const dir =
    settings.gradientDirection === 'diagonal'
      ? '135deg'
      : settings.gradientDirection === 'radial'
      ? 'circle'
      : '180deg';
  if (settings.gradientDirection === 'radial') {
    return `radial-gradient(circle, ${settings.gradientStart}, ${settings.gradientEnd})`;
  }
  return `linear-gradient(${dir}, ${settings.gradientStart}, ${settings.gradientEnd})`;
}
