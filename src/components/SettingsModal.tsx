import React from 'react';
import {
  X,
  Palette,
  ArrowLeftRight,
  Volume2,
  RotateCcw,
  Check,
  Repeat,
} from 'lucide-react';
import {
  AudioSettings,
  DisplayMode,
  FocusMode,
  GradientDirection,
  MascotBackdropId,
  ThemeSettings,
  TunePreferences,
  VesselType,
} from '../types';
import { SensoryControls } from './SensoryControls';
import {
  GRADIENT_PRESETS,
  SURFACE_THEMES,
  DEFAULT_THEME_SETTINGS,
  buildGradientCss,
} from '../lib/themePresets';
import { BACKDROP_OPTIONS } from './ScenicBackdrop';
import { playIntervalChime, playTactileClick } from '../lib/audio';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  themeSettings: ThemeSettings;
  onUpdateTheme: (next: ThemeSettings) => void;
  audioSettings: AudioSettings;
  onUpdateAudio: (next: AudioSettings) => void;
  backdropId: MascotBackdropId;
  onChangeBackdrop: (id: MascotBackdropId) => void;
  displayMode: DisplayMode;
  onChangeDisplayMode: (mode: DisplayMode) => void;
  vesselType: VesselType;
  onSelectVessel: (type: VesselType) => void;
  keepAwakeEnabled: boolean;
  wakeLockSupported: boolean;
  onToggleKeepAwake: () => void;
  alertsSupported: boolean;
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
  tunePrefs: TunePreferences;
  onUpdateTunePrefs: (next: TunePreferences) => void;
  onOpenStickerMode: () => void;
  onExportSvg: () => void;
  focusMode: FocusMode;
  onChangeFocusMode: (mode: FocusMode) => void;
  focusModeLocked: boolean;
  intention: string;
  onChangeIntention: (value: string) => void;
  recentIntentions: string[];
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  themeSettings,
  onUpdateTheme,
  audioSettings,
  onUpdateAudio,
  backdropId,
  onChangeBackdrop,
  displayMode,
  onChangeDisplayMode,
  vesselType,
  onSelectVessel,
  keepAwakeEnabled,
  wakeLockSupported,
  onToggleKeepAwake,
  alertsSupported,
  alertsEnabled,
  onToggleAlerts,
  tunePrefs,
  onUpdateTunePrefs,
  onOpenStickerMode,
  onExportSvg,
  focusMode,
  onChangeFocusMode,
  focusModeLocked,
  intention,
  onChangeIntention,
  recentIntentions,
}) => {
  if (!open) return null;

  const previewGradient = buildGradientCss(themeSettings);

  const handleSwapColors = () => {
    playTactileClick();
    onUpdateTheme({
      ...themeSettings,
      gradientStart: themeSettings.gradientEnd,
      gradientEnd: themeSettings.gradientStart,
    });
  };

  return (
    <div
      id="settings-modal-overlay"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        id="settings-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-2xl p-5 sm:p-6 space-y-6 text-stone-900 dark:text-stone-100"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs"
              style={{ background: previewGradient }}
            >
              <Palette className="w-4 h-4" />
            </span>
            <div>
              <h2 id="settings-modal-title" className="text-base font-bold">
                Appearance &amp; Sound Settings
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Customize gradients, canvas theme, and audio feedback
              </p>
            </div>
          </div>

          <button
            id="close-settings-btn"
            type="button"
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 0. Timer, Vessel, Display & Sensory Controls */}
        <div className="space-y-2.5">
          <span className="text-xs font-bold text-stone-700 dark:text-stone-200 block">
            Timer Controls
          </span>
          <SensoryControls
            audioSettings={audioSettings}
            onUpdateAudio={onUpdateAudio}
            displayMode={displayMode}
            onChangeDisplayMode={onChangeDisplayMode}
            vesselType={vesselType}
            onSelectVessel={onSelectVessel}
            keepAwakeEnabled={keepAwakeEnabled}
            wakeLockSupported={wakeLockSupported}
            onToggleKeepAwake={onToggleKeepAwake}
            alertsSupported={alertsSupported}
            alertsEnabled={alertsEnabled}
            onToggleAlerts={onToggleAlerts}
            tunePrefs={tunePrefs}
            onUpdateTunePrefs={onUpdateTunePrefs}
            onOpenStickerMode={onOpenStickerMode}
            onExportSvg={onExportSvg}
          />
        </div>

        {/* Intention Anchor + Focus Mode + Repeat Chips */}
        <div className="space-y-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="intention-anchor-input"
              className="text-xs font-bold text-stone-700 dark:text-stone-200"
            >
              Intention Anchor
            </label>

            <div
              className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-stone-800"
              role="group"
              aria-label="Focus mode"
            >
              {(
                [
                  { id: 'start-small', label: 'Start Small' },
                  { id: 'focus-block', label: 'Focus Block' },
                  { id: 'calm-reset', label: 'Calm Reset' },
                ] as { id: FocusMode; label: string }[]
              ).map((modeOpt) => (
                <button
                  key={modeOpt.id}
                  id={`mode-${modeOpt.id}-btn`}
                  type="button"
                  disabled={focusModeLocked}
                  onClick={() => {
                    playTactileClick();
                    onChangeFocusMode(modeOpt.id);
                  }}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${
                    focusMode === modeOpt.id
                      ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-white shadow-xs'
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                  }`}
                >
                  {modeOpt.label}
                </button>
              ))}
            </div>
          </div>

          <input
            id="intention-anchor-input"
            type="text"
            value={intention}
            onChange={(e) => onChangeIntention(e.target.value)}
            placeholder="One thing I'm doing right now..."
            maxLength={120}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          />

          {recentIntentions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-stone-400 dark:text-stone-500 flex items-center gap-1 mr-0.5">
                <Repeat className="w-3 h-3" /> Repeat:
              </span>
              {recentIntentions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    onChangeIntention(item);
                  }}
                  className="min-h-[32px] max-w-[200px] truncate px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:border-stone-400 dark:hover:border-stone-500 transition-colors cursor-pointer"
                  title={`Use "${item}"`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 1. Gradient Presets */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-700 dark:text-stone-200">
              Color Gradient Presets
            </span>
            <span className="text-xs text-stone-400 dark:text-stone-500 font-mono tabular-nums">
              {themeSettings.gradientStart.toUpperCase()} →{' '}
              {themeSettings.gradientEnd.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {GRADIENT_PRESETS.map((preset) => {
              const active =
                themeSettings.gradientStart.toLowerCase() ===
                  preset.start.toLowerCase() &&
                themeSettings.gradientEnd.toLowerCase() ===
                  preset.end.toLowerCase();
              return (
                <button
                  key={preset.id}
                  id={`gradient-preset-${preset.id}`}
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    onUpdateTheme({
                      ...themeSettings,
                      gradientStart: preset.start,
                      gradientEnd: preset.end,
                    });
                  }}
                  className={`min-h-[44px] flex items-center gap-2.5 px-3 py-2 rounded-2xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-800 shadow-xs'
                      : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-lg shrink-0 border border-black/10 flex items-center justify-center text-white"
                    style={{
                      background: `linear-gradient(135deg, ${preset.start}, ${preset.end})`,
                    }}
                  >
                    {active && <Check className="w-3.5 h-3.5 drop-shadow" />}
                  </span>
                  <span className="text-xs font-semibold truncate">
                    {preset.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Custom Two-Color Gradient Builder */}
        <div className="space-y-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-stone-700 dark:text-stone-200">
              Custom Gradient Builder
            </span>

            <button
              type="button"
              onClick={handleSwapColors}
              className="min-h-[32px] flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3 h-3" />
              <span>Swap</span>
            </button>
          </div>

          <div
            className="w-full h-8 rounded-xl border border-black/10 shadow-inner"
            style={{ background: previewGradient }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 cursor-pointer">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold block">Start Color</span>
                <span className="text-[11px] font-mono text-stone-400 tabular-nums">
                  {themeSettings.gradientStart.toUpperCase()}
                </span>
              </div>
              <input
                id="custom-gradient-start"
                type="color"
                value={themeSettings.gradientStart}
                onChange={(e) =>
                  onUpdateTheme({
                    ...themeSettings,
                    gradientStart: e.target.value,
                  })
                }
                className="w-10 h-9 rounded-lg border-0 bg-transparent cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 cursor-pointer">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold block">End Color</span>
                <span className="text-[11px] font-mono text-stone-400 tabular-nums">
                  {themeSettings.gradientEnd.toUpperCase()}
                </span>
              </div>
              <input
                id="custom-gradient-end"
                type="color"
                value={themeSettings.gradientEnd}
                onChange={(e) =>
                  onUpdateTheme({
                    ...themeSettings,
                    gradientEnd: e.target.value,
                  })
                }
                className="w-10 h-9 rounded-lg border-0 bg-transparent cursor-pointer"
              />
            </label>
          </div>

          {/* Gradient Direction + Phase Shift Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-1 bg-white dark:bg-stone-900 p-1 rounded-xl border border-stone-200 dark:border-stone-700">
              {(
                [
                  { id: 'vertical', label: 'Vertical' },
                  { id: 'diagonal', label: 'Diagonal' },
                  { id: 'radial', label: 'Radial' },
                ] as { id: GradientDirection; label: string }[]
              ).map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    onUpdateTheme({
                      ...themeSettings,
                      gradientDirection: dir.id,
                    });
                  }}
                  className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    themeSettings.gradientDirection === dir.id
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900'
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>

            <button
              id="toggle-phase-colors-btn"
              type="button"
              onClick={() => {
                playTactileClick();
                onUpdateTheme({
                  ...themeSettings,
                  usePhaseColors: !themeSettings.usePhaseColors,
                });
              }}
              className="min-h-[36px] flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-xs font-semibold cursor-pointer"
            >
              <span>Shift colors as timer drains</span>
              <span
                className={`w-8 h-4.5 rounded-full p-0.5 flex items-center transition-colors ${
                  themeSettings.usePhaseColors
                    ? 'bg-emerald-600 justify-end'
                    : 'bg-stone-300 dark:bg-stone-700 justify-start'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full bg-white" />
              </span>
            </button>
          </div>
        </div>

        {/* 3. Surface Theme (Canvas & Card Palette) */}
        <div className="space-y-2.5">
          <span className="text-xs font-bold text-stone-700 dark:text-stone-200 block">
            Canvas &amp; Card Theme
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.values(SURFACE_THEMES).map((surface) => {
              const active = themeSettings.surfaceTheme === surface.id;
              return (
                <button
                  key={surface.id}
                  id={`surface-theme-${surface.id}`}
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    onUpdateTheme({
                      ...themeSettings,
                      surfaceTheme: surface.id,
                    });
                  }}
                  className={`min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-2xl border text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-800 shadow-xs'
                      : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full border border-stone-300 dark:border-stone-600 shrink-0"
                    style={{ backgroundColor: surface.swatch }}
                  />
                  <span className="truncate">{surface.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Chronometer Backdrop Selector */}
        <div className="space-y-2.5">
          <span className="text-xs font-bold text-stone-700 dark:text-stone-200 block">
            Chronometer Stage Backdrop
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {BACKDROP_OPTIONS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  playTactileClick();
                  onChangeBackdrop(b.id);
                }}
                className={`min-h-[40px] flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  backdropId === b.id
                    ? 'border-stone-900 dark:border-stone-100 bg-stone-50 dark:bg-stone-800'
                    : 'border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-stone-300 dark:border-stone-600 shrink-0"
                  style={{ backgroundColor: b.swatch }}
                />
                <span className="truncate">{b.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 5. Audio Volume & Chime Tone */}
        <div className="space-y-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200/80 dark:border-stone-700/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold flex items-center gap-1.5 text-stone-700 dark:text-stone-200">
              <Volume2 className="w-3.5 h-3.5" /> Sound Volume &amp; Chime Tone
            </span>
            <span className="text-xs font-mono text-stone-500 tabular-nums">
              {Math.round(audioSettings.volume * 100)}%
            </span>
          </div>

          <input
            type="range"
            min="0.1"
            max="1"
            step="0.05"
            value={audioSettings.volume}
            onChange={(e) =>
              onUpdateAudio({
                ...audioSettings,
                volume: parseFloat(e.target.value),
              })
            }
            aria-label="Master volume"
            className="w-full accent-stone-800 dark:accent-stone-200 cursor-pointer"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {(
              [
                { id: 'zen-bell', label: 'Zen Bell' },
                { id: 'marimba', label: 'Marimba' },
                { id: 'crystal', label: 'Crystal' },
                { id: 'soft-click', label: 'Soft Tap' },
              ] as {
                id: AudioSettings['selectedChimeTone'];
                label: string;
              }[]
            ).map((tone) => (
              <button
                key={tone.id}
                type="button"
                onClick={() => {
                  onUpdateAudio({
                    ...audioSettings,
                    selectedChimeTone: tone.id,
                  });
                  if (audioSettings.soundEnabled) {
                    playIntervalChime(tone.id, audioSettings.volume);
                  }
                }}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  audioSettings.selectedChimeTone === tone.id
                    ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 border-stone-900 dark:border-stone-100'
                    : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                {tone.label}
              </button>
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              playTactileClick();
              onUpdateTheme(DEFAULT_THEME_SETTINGS);
              onChangeBackdrop('native');
            }}
            className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTactileClick();
              onClose();
            }}
            className="min-h-[42px] px-5 py-2 rounded-xl text-xs font-bold text-white shadow-sm cursor-pointer whitespace-nowrap"
            style={{ background: previewGradient }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
