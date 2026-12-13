import React from 'react';
import {
  Volume2,
  VolumeX,
  Bell,
  BellOff,
  Cylinder,
  Hourglass,
  Clock,
  Wind,
  Sun,
  BellRing,
} from 'lucide-react';
import {
  AudioSettings,
  DisplayMode,
  TunePreferences,
  VesselType,
} from '../types';
import { playIntervalChime, playTactileClick } from '../lib/audio';
import { TunePopover } from './TunePopover';

interface SensoryControlsProps {
  audioSettings: AudioSettings;
  onUpdateAudio: (newAudio: AudioSettings) => void;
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
}

export const SensoryControls: React.FC<SensoryControlsProps> = ({
  audioSettings,
  onUpdateAudio,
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
}) => {
  const toggleSound = () => {
    playTactileClick();
    onUpdateAudio({
      ...audioSettings,
      soundEnabled: !audioSettings.soundEnabled,
    });
  };

  const toggleIntervalChime = () => {
    const nextState = !audioSettings.intervalChimeEnabled;
    playTactileClick();
    onUpdateAudio({
      ...audioSettings,
      intervalChimeEnabled: nextState,
    });
    if (nextState && audioSettings.soundEnabled) {
      playIntervalChime(audioSettings.selectedChimeTone, audioSettings.volume);
    }
  };

  const toggleRoomHum = () => {
    playTactileClick();
    onUpdateAudio({
      ...audioSettings,
      roomHumEnabled: !audioSettings.roomHumEnabled,
    });
  };

  return (
    <div
      id="sensory-controls-bar"
      className="w-full flex flex-wrap items-center justify-between gap-2 p-2.5 sm:p-3 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs"
    >
      {/* 1. View / Vessel Selector: Cylinder | Hourglass | Chronometer */}
      <div
        className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-xl"
        role="group"
        aria-label="Visual timer style"
      >
        <button
          id="vessel-cylinder-btn"
          type="button"
          onClick={() => {
            playTactileClick();
            onSelectVessel('cylinder');
          }}
          className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            vesselType === 'cylinder'
              ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
              : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
          title="Vertical Fluid Cylinder"
        >
          <Cylinder className="w-3.5 h-3.5" />
          <span>Cylinder</span>
        </button>

        <button
          id="vessel-hourglass-btn"
          type="button"
          onClick={() => {
            playTactileClick();
            onSelectVessel('hourglass');
          }}
          className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            vesselType === 'hourglass'
              ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
              : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
          title="Hourglass Vessel"
        >
          <Hourglass className="w-3.5 h-3.5" />
          <span>Hourglass</span>
        </button>

        <button
          id="vessel-chronometer-btn"
          type="button"
          onClick={() => {
            playTactileClick();
            onSelectVessel('chronometer');
          }}
          className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            vesselType === 'chronometer'
              ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
              : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
          }`}
          title="Interactive Clock Mascot View"
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Chronometer</span>
        </button>
      </div>

      {/* 2. 3-Way Display Mode (Exact Secs | Calm ~Min | Pure Visual) */}
      <div
        className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-xl"
        role="group"
        aria-label="Time readout mode"
      >
        {(
          [
            { id: 'exact', label: 'Exact Secs' },
            { id: 'calm', label: 'Calm ~Min' },
            { id: 'visual', label: 'Pure Visual' },
          ] as { id: DisplayMode; label: string }[]
        ).map((opt) => (
          <button
            key={opt.id}
            id={`display-mode-${opt.id}`}
            type="button"
            onClick={() => {
              playTactileClick();
              onChangeDisplayMode(opt.id);
            }}
            className={`min-h-[36px] px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              displayMode === opt.id
                ? 'bg-white dark:bg-stone-900 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-stone-500 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* 3. Sensory Audio, Ergonomics & Tune Popover */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          id="toggle-room-hum"
          type="button"
          onClick={toggleRoomHum}
          className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            audioSettings.roomHumEnabled
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
          }`}
          title="Warm brown-noise room hum while timer runs"
        >
          <Wind className="w-3.5 h-3.5" />
          <span>Room Hum</span>
        </button>

        <button
          id="toggle-interval-chime"
          type="button"
          onClick={toggleIntervalChime}
          className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            audioSettings.intervalChimeEnabled
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
              : 'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
          }`}
          title="Play a gentle anchor chime every minute"
        >
          {audioSettings.intervalChimeEnabled ? (
            <Bell className="w-3.5 h-3.5" />
          ) : (
            <BellOff className="w-3.5 h-3.5" />
          )}
          <span>1m Chime</span>
        </button>

        {wakeLockSupported && (
          <button
            id="toggle-wake-lock"
            type="button"
            onClick={() => {
              playTactileClick();
              onToggleKeepAwake();
            }}
            className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              keepAwakeEnabled
                ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-300'
                : 'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
            }`}
            title="Keep screen awake while timer runs"
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Keep Awake</span>
          </button>
        )}

        {alertsSupported && (
          <button
            id="toggle-gentle-alerts"
            type="button"
            onClick={() => {
              playTactileClick();
              onToggleAlerts();
            }}
            className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              alertsEnabled
                ? 'bg-violet-50 dark:bg-violet-950/40 border-violet-300 dark:border-violet-800 text-violet-800 dark:text-violet-300'
                : 'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300'
            }`}
            title="Send gentle OS notifications when a phase finishes"
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>Alerts</span>
          </button>
        )}

        <TunePopover
          vesselType={vesselType}
          tunePrefs={tunePrefs}
          onUpdateTunePrefs={onUpdateTunePrefs}
          audioSettings={audioSettings}
          onUpdateAudio={onUpdateAudio}
          alertsSupported={alertsSupported}
          alertsEnabled={alertsEnabled}
          onToggleAlerts={onToggleAlerts}
          onOpenStickerMode={onOpenStickerMode}
          onExportSvg={onExportSvg}
        />

        <button
          id="toggle-sound-mute"
          type="button"
          onClick={toggleSound}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/80 text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 transition-colors cursor-pointer"
          title={audioSettings.soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
          aria-label={audioSettings.soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
        >
          {audioSettings.soundEnabled ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4 text-stone-400" />
          )}
        </button>
      </div>
    </div>
  );
};
