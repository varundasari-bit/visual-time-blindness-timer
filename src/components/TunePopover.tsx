import React, { useEffect, useRef, useState } from 'react';
import {
  SlidersHorizontal,
  Download,
  Maximize2,
  Minimize,
  Expand,
} from 'lucide-react';
import { AudioSettings, TunePreferences, VesselType } from '../types';
import { playTactileClick } from '../lib/audio';

interface TunePopoverProps {
  vesselType: VesselType;
  tunePrefs: TunePreferences;
  onUpdateTunePrefs: (next: TunePreferences) => void;
  audioSettings: AudioSettings;
  onUpdateAudio: (next: AudioSettings) => void;
  alertsSupported: boolean;
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
  onOpenStickerMode: () => void;
  onExportSvg: () => void;
}

export const TunePopover: React.FC<TunePopoverProps> = ({
  vesselType,
  tunePrefs,
  onUpdateTunePrefs,
  audioSettings,
  onUpdateAudio,
  alertsSupported,
  alertsEnabled,
  onToggleAlerts,
  onOpenStickerMode,
  onExportSvg,
}) => {
  const [open, setOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [open]);

  const toggleFullscreen = async () => {
    playTactileClick();
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore if blocked by iframe policy
    }
  };

  const toggleRow = (
    id: string,
    label: string,
    checked: boolean,
    onToggle: () => void
  ) => (
    <button
      id={id}
      type="button"
      onClick={() => {
        playTactileClick();
        onToggle();
      }}
      className="w-full min-h-[40px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 transition-colors cursor-pointer"
    >
      <span className="whitespace-nowrap">{label}</span>
      <span
        className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
          checked
            ? 'bg-emerald-600 justify-end'
            : 'bg-stone-300 dark:bg-stone-700 justify-start'
        }`}
      >
        <span className="w-3.5 h-3.5 rounded-full bg-white" />
      </span>
    </button>
  );

  return (
    <div ref={popoverRef} className="relative">
      <button
        id="tune-preferences-btn"
        type="button"
        onClick={() => {
          playTactileClick();
          setOpen((v) => !v);
        }}
        className={`min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          open
            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
            : 'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200'
        }`}
        aria-expanded={open}
        title="Tune timer behavior & sensory preferences"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        <span>Tune</span>
      </button>

      {open && (
        <div
          id="tune-preferences-popover"
          className="absolute right-0 mt-2 w-72 z-50 p-3 space-y-1.5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl shadow-lg text-stone-900 dark:text-stone-100"
        >
          <div className="px-2 pb-1.5 border-b border-stone-200/70 dark:border-stone-800 flex items-center justify-between">
            <span className="text-xs font-bold">Preferences</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 px-1.5 py-0.5 cursor-pointer"
              aria-label="Close preferences"
            >
              ✕
            </button>
          </div>

          {vesselType === 'chronometer' && (
            <div className="px-2 py-1.5 space-y-1">
              <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 block">
                Clock Hands
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    onUpdateTunePrefs({ ...tunePrefs, handsStyle: 'live' });
                  }}
                  className={`min-h-[34px] text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                    tunePrefs.handsStyle === 'live'
                      ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  Live Sweep
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTactileClick();
                    onUpdateTunePrefs({
                      ...tunePrefs,
                      handsStyle: 'classic-1010',
                    });
                  }}
                  className={`min-h-[34px] text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap ${
                    tunePrefs.handsStyle === 'classic-1010'
                      ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  10:10 Classic
                </button>
              </div>
            </div>
          )}

          {toggleRow(
            'tune-flow-overtime',
            'Flow Past 00:00',
            tunePrefs.flowPastZero,
            () =>
              onUpdateTunePrefs({
                ...tunePrefs,
                flowPastZero: !tunePrefs.flowPastZero,
              })
          )}

          {toggleRow(
            'tune-gentle-chimes',
            'Gentle Chimes',
            audioSettings.soundEnabled,
            () =>
              onUpdateAudio({
                ...audioSettings,
                soundEnabled: !audioSettings.soundEnabled,
              })
          )}

          {toggleRow(
            'tune-halfway-cue',
            'Soft Halfway Cue',
            audioSettings.halfwayCueEnabled,
            () =>
              onUpdateAudio({
                ...audioSettings,
                halfwayCueEnabled: !audioSettings.halfwayCueEnabled,
              })
          )}

          {toggleRow(
            'tune-mechanical-tick',
            'Mechanical Tick',
            audioSettings.mechanicalTickEnabled,
            () =>
              onUpdateAudio({
                ...audioSettings,
                mechanicalTickEnabled: !audioSettings.mechanicalTickEnabled,
              })
          )}

          {alertsSupported &&
            toggleRow(
              'tune-desktop-alerts',
              'Gentle Desktop Alerts',
              alertsEnabled,
              onToggleAlerts
            )}

          <div className="pt-1.5 border-t border-stone-200/70 dark:border-stone-800 grid grid-cols-2 gap-1.5">
            <button
              id="tune-sticker-mode-btn"
              type="button"
              onClick={() => {
                playTactileClick();
                setOpen(false);
                onOpenStickerMode();
              }}
              className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Sticker</span>
            </button>

            <button
              id="tune-fullscreen-btn"
              type="button"
              onClick={() => void toggleFullscreen()}
              className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 cursor-pointer whitespace-nowrap"
            >
              {isFullscreen ? (
                <Minimize className="w-3.5 h-3.5" />
              ) : (
                <Expand className="w-3.5 h-3.5" />
              )}
              <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
            </button>

            {vesselType === 'chronometer' && (
              <button
                id="tune-export-svg-btn"
                type="button"
                onClick={() => {
                  playTactileClick();
                  onExportSvg();
                }}
                className="col-span-2 min-h-[38px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Mascot SVG</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
