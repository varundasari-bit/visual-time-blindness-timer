import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DisplayMode,
  HandsStyle,
  MascotBackdropId,
  ThemeSettings,
  TimerPhase,
  VesselType,
} from '../types';
import { DEFAULT_THEME_SETTINGS, SURFACE_THEMES } from '../lib/themePresets';

export interface FloatingStickerState {
  vesselType: VesselType;
  progress: number;
  isRunning: boolean;
  isCompleted: boolean;
  isOvertime?: boolean;
  overtimeSeconds?: number;
  displayMode: DisplayMode;
  remainingSeconds: number;
  phase: TimerPhase;
  backdropId?: MascotBackdropId;
  handsStyle?: HandsStyle;
  themeSettings?: ThemeSettings;
}

interface DocumentPictureInPictureApi {
  requestWindow: (options?: {
    width?: number;
    height?: number;
  }) => Promise<Window>;
}

function getColors(state: FloatingStickerState) {
  const theme = state.themeSettings ?? DEFAULT_THEME_SETTINGS;
  if (!theme.usePhaseColors) {
    return {
      primary: theme.gradientStart,
      secondary: theme.gradientEnd,
      label: state.isOvertime
        ? 'Flowing'
        : state.phase === 'prep'
        ? 'Ease-In'
        : state.phase === 'packup'
        ? 'Breathe'
        : state.isCompleted
        ? 'Complete'
        : 'Steady',
    };
  }
  if (state.isOvertime)
    return { primary: '#f59e0b', secondary: '#d97706', label: 'Flowing' };
  if (state.phase === 'prep')
    return { primary: '#38bdf8', secondary: '#0284c7', label: 'Ease-In' };
  if (state.phase === 'packup')
    return { primary: '#a855f7', secondary: '#7e22ce', label: 'Breathe' };
  if (state.isCompleted)
    return { primary: theme.gradientStart, secondary: theme.gradientEnd, label: 'Complete' };
  if (state.progress > 0.5)
    return { primary: theme.gradientStart, secondary: theme.gradientEnd, label: 'Steady' };
  if (state.progress > 0.2)
    return { primary: '#f59e0b', secondary: '#d97706', label: 'Halfway' };
  return { primary: '#f43f5e', secondary: '#e11d48', label: 'Final' };
}

function formatStickerText(state: FloatingStickerState): string {
  if (state.isOvertime) {
    const ov = Math.max(0, Math.floor(state.overtimeSeconds ?? 0));
    const m = Math.floor(ov / 60);
    const s = ov % 60;
    return `+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  if (state.displayMode === 'exact') {
    const safe = Math.max(0, Math.floor(state.remainingSeconds));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    const s = safe % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  if (state.displayMode === 'calm') {
    if (state.remainingSeconds <= 0) return 'Done';
    if (state.remainingSeconds < 45) return '< 1m';
    const totalMin = Math.max(1, Math.round(state.remainingSeconds / 60));
    if (totalMin >= 60) {
      const h = Math.floor(totalMin / 60);
      const m = totalMin % 60;
      return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
    }
    return `~${totalMin}m`;
  }
  return getColors(state).label;
}

function drawChronometerToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: FloatingStickerState,
  t: number
) {
  const theme = state.themeSettings ?? DEFAULT_THEME_SETTINGS;
  const surface = SURFACE_THEMES[theme.surfaceTheme] ?? SURFACE_THEMES['stone-light'];
  const bgMap: Record<MascotBackdropId, string> = {
    native: surface.vesselWell,
    sunburst: '#2A3A44',
    'mint-grid': '#7FC7B6',
    poster: '#EFE5D3',
    groove: '#1F3A44',
    cosmic: '#1E2440',
  };
  const bg = bgMap[state.backdropId ?? 'native'] ?? surface.vesselWell;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const colors = getColors(state);
  const cx = w / 2;
  const cy = h * 0.44;
  const bob = state.isRunning ? Math.sin(t * 2.2) * 3 : Math.sin(t * 1.4) * 2;
  const isPaused =
    !state.isRunning &&
    (state.phase === 'prep' || state.phase === 'active' || state.phase === 'packup');

  ctx.save();
  ctx.translate(0, bob);

  // Limbs
  const drawLimb = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 7.5;
    ctx.stroke();
  };

  drawLimb(cx - 26, cy + 92, cx - 34, cy + 150);
  drawLimb(cx + 26, cy + 92, cx + 34, cy + 150);
  drawLimb(cx - 86, cy + 18, cx - 118, cy + 82);
  drawLimb(cx + 86, cy + 18, cx + 118, cy + 82);

  // Shoes
  for (const sx of [cx - 50, cx + 50]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sx, cy + 156, 26, 13, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // White Cartoon Gloves
  for (const gx of [cx - 120, cx + 120]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(gx, cy + 86, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Stone-50 Bezel
  ctx.fillStyle = '#fafaf9';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gradient Clock Face
  const faceGrad = ctx.createLinearGradient(cx - 84, cy - 84, cx + 84, cy + 84);
  faceGrad.addColorStop(0, colors.primary);
  faceGrad.addColorStop(1, colors.secondary);
  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Clock Hands
  const clamped = Math.max(0, Math.min(1, state.progress));
  const minAngle =
    state.handsStyle === 'classic-1010'
      ? Math.PI / 3
      : (1 - clamped) * Math.PI * 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.95);
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, -44);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(minAngle);
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, -64);
  ctx.stroke();
  ctx.restore();

  // Eyes
  for (const ex of [cx - 28, cx + 28]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(ex, cy - 18, 15, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isPaused) {
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.ellipse(ex, cy - 16, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Smile
  if (isPaused) {
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 26);
    ctx.quadraticCurveTo(cx, cy + 40, cx + 28, cy + 26);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#064e3b';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy + 20);
    ctx.quadraticCurveTo(cx, cy + 32, cx + 38, cy + 20);
    ctx.bezierCurveTo(cx + 38, cy + 52, cx - 38, cy + 52, cx - 38, cy + 20);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Frosted Native Readout Badge
  const labelText = formatStickerText(state);
  if (state.displayMode !== 'visual' || state.isOvertime) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = 'rgba(214, 211, 209, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 72, h - 52, 144, 34, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = state.isOvertime ? '#d97706' : '#1c1917';
    ctx.font = '700 17px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, cx, h - 34);
  }
}

function drawVesselToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: FloatingStickerState,
  t: number
) {
  ctx.clearRect(0, 0, w, h);

  if (state.vesselType === 'chronometer') {
    drawChronometerToCanvas(ctx, w, h, state, t);
    return;
  }

  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, w, h);

  const colors = getColors(state);
  const clamped = Math.max(0, Math.min(1, state.progress));

  if (state.vesselType === 'cylinder') {
    const vx = 84;
    const vy = 32;
    const vw = w - 168;
    const vh = h - 64;
    const r = 42;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(vx, vy, vw, vh, r);
    ctx.fillStyle = '#292524';
    ctx.fill();
    ctx.clip();

    if (clamped > 0.005) {
      const fillH = clamped * vh;
      const topY = vy + vh - fillH;
      const amp = state.isRunning ? 5 : 1.5;

      const grad = ctx.createLinearGradient(0, topY, 0, vy + vh);
      grad.addColorStop(0, colors.primary);
      grad.addColorStop(1, colors.secondary);

      ctx.beginPath();
      ctx.moveTo(vx, vy + vh);
      for (let x = 0; x <= vw; x += 6) {
        const wave = Math.sin((x / vw) * Math.PI * 2 + t * 3) * amp;
        ctx.lineTo(vx + x, topY + wave);
      }
      ctx.lineTo(vx + vw, vy + vh);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.roundRect(vx, vy, vw, vh, r);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#57534e';
    ctx.stroke();
  } else {
    const topY = 38;
    const midY = h / 2;
    const botY = h - 38;
    const leftX = 94;
    const rightX = w - 94;
    const neckHalf = 10;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftX, topY);
    ctx.bezierCurveTo(
      leftX,
      midY - 36,
      w / 2 - neckHalf,
      midY - 14,
      w / 2 - neckHalf,
      midY - 5
    );
    ctx.lineTo(w / 2 + neckHalf, midY - 5);
    ctx.bezierCurveTo(
      w / 2 + neckHalf,
      midY - 14,
      rightX,
      midY - 36,
      rightX,
      topY
    );
    ctx.closePath();
    ctx.fillStyle = '#292524';
    ctx.fill();
    ctx.clip();

    const topH = clamped * (midY - topY - 10);
    const gradTop = ctx.createLinearGradient(0, midY - topH, 0, midY);
    gradTop.addColorStop(0, colors.primary);
    gradTop.addColorStop(1, colors.secondary);
    ctx.fillStyle = gradTop;
    ctx.fillRect(leftX, midY - 5 - topH, rightX - leftX, topH + 10);
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w / 2 - neckHalf, midY + 5);
    ctx.bezierCurveTo(
      w / 2 - neckHalf,
      midY + 14,
      leftX,
      midY + 36,
      leftX,
      botY
    );
    ctx.lineTo(rightX, botY);
    ctx.bezierCurveTo(
      rightX,
      midY + 36,
      w / 2 + neckHalf,
      midY + 14,
      w / 2 + neckHalf,
      midY + 5
    );
    ctx.closePath();
    ctx.fillStyle = '#292524';
    ctx.fill();
    ctx.clip();

    const botH = (1 - clamped) * (botY - midY - 10);
    const gradBot = ctx.createLinearGradient(0, botY - botH, 0, botY);
    gradBot.addColorStop(0, colors.primary);
    gradBot.addColorStop(1, colors.secondary);
    ctx.fillStyle = gradBot;
    ctx.fillRect(leftX, botY - botH, rightX - leftX, botH + 10);
    ctx.restore();

    if (state.isRunning && clamped > 0.01) {
      ctx.beginPath();
      ctx.moveTo(w / 2, midY - 5);
      ctx.lineTo(w / 2, botY - (1 - clamped) * (botY - midY - 10));
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    ctx.fillStyle = '#57534e';
    ctx.beginPath();
    ctx.roundRect(leftX - 10, topY - 14, rightX - leftX + 20, 14, 5);
    ctx.roundRect(leftX - 10, botY, rightX - leftX + 20, 14, 5);
    ctx.fill();
  }

  const mainText = formatStickerText(state);
  ctx.save();
  ctx.fillStyle = 'rgba(28, 25, 23, 0.85)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 76, h / 2 - 26, 152, 52, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = state.displayMode === 'visual' ? colors.primary : '#fafaf9';
  ctx.font =
    state.displayMode === 'visual'
      ? '600 16px system-ui, sans-serif'
      : '700 22px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mainText, w / 2, h / 2 + 1);
  ctx.restore();
}

export function useFloatingSticker(
  state: FloatingStickerState,
  onTogglePlay: () => void
) {
  const [isFloatingPiP, setIsFloatingPiP] = useState(false);
  const [docPipContainer, setDocPipContainer] = useState<HTMLElement | null>(
    null
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  const onToggleRef = useRef(onTogglePlay);
  onToggleRef.current = onTogglePlay;

  const docPipWinRef = useRef<Window | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const closeFloatingPiP = useCallback(async () => {
    if (docPipWinRef.current && !docPipWinRef.current.closed) {
      docPipWinRef.current.close();
    }
    docPipWinRef.current = null;
    setDocPipContainer(null);

    if (typeof document !== 'undefined' && document.pictureInPictureElement) {
      try {
        await document.exitPictureInPicture();
      } catch {
        // ignore
      }
    }
    if (videoRef.current) {
      const stream = videoRef.current.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      videoRef.current.remove();
      videoRef.current = null;
    }
    setIsFloatingPiP(false);
  }, []);

  // Animation loop when Canvas->Video PiP is active (non-Document-PiP browsers)
  useEffect(() => {
    if (!isFloatingPiP || docPipContainer) return;
    let animId = 0;
    const start = performance.now();

    const renderLoop = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawVesselToCanvas(
            ctx,
            canvas.width,
            canvas.height,
            stateRef.current,
            (now - start) / 1000
          );
        }
      }
      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [isFloatingPiP, docPipContainer]);

  useEffect(() => {
    return () => {
      void closeFloatingPiP();
    };
  }, [closeFloatingPiP]);

  const maximizeFloatingPiP = useCallback(async () => {
    await closeFloatingPiP();
    try {
      window.focus();
    } catch {
      // ignore
    }
  }, [closeFloatingPiP]);

  const openFloatingPiP = useCallback(async () => {
    // 1. Desktop Chrome/Edge: Document Picture-in-Picture with live React Portal (~268x268)
    const docPiP = (
      window as unknown as {
        documentPictureInPicture?: DocumentPictureInPictureApi;
      }
    ).documentPictureInPicture;

    if (docPiP?.requestWindow) {
      try {
        const pipWin = await docPiP.requestWindow({ width: 268, height: 268 });
        docPipWinRef.current = pipWin;

        // Copy styles & keyframes so Tailwind + Mascot CSS animations work inside PiP window
        Array.from(document.styleSheets).forEach((sheet) => {
          try {
            const cssRules = Array.from(sheet.cssRules)
              .map((r) => r.cssText)
              .join('\n');
            const style = pipWin.document.createElement('style');
            style.textContent = cssRules;
            pipWin.document.head.appendChild(style);
          } catch {
            if (sheet.href) {
              const link = pipWin.document.createElement('link');
              link.rel = 'stylesheet';
              link.href = sheet.href;
              pipWin.document.head.appendChild(link);
            }
          }
        });

        pipWin.document.body.style.margin = '0';
        pipWin.document.body.style.padding = '0';
        pipWin.document.body.style.width = '100vw';
        pipWin.document.body.style.height = '100vh';
        pipWin.document.body.style.overflow = 'hidden';
        pipWin.document.body.style.display = 'flex';
        pipWin.document.body.style.alignItems = 'center';
        pipWin.document.body.style.justifyContent = 'center';
        const pipSurface =
          SURFACE_THEMES[
            (stateRef.current.themeSettings ?? DEFAULT_THEME_SETTINGS)
              .surfaceTheme
          ] ?? SURFACE_THEMES['stone-light'];
        pipWin.document.body.style.background = pipSurface.canvasBg;
        pipWin.document.title = 'Focus Sticker';

        const container = pipWin.document.createElement('div');
        container.style.width = '100%';
        container.style.height = '100%';
        container.style.display = 'flex';
        container.style.alignItems = 'center';
        container.style.justifyContent = 'center';
        pipWin.document.body.appendChild(container);

        pipWin.addEventListener('pagehide', () => {
          docPipWinRef.current = null;
          setDocPipContainer(null);
          setIsFloatingPiP(false);
        });

        setDocPipContainer(container);
        setIsFloatingPiP(true);
        return true;
      } catch {
        // Fallback to video PiP if Document PiP is unavailable or blocked
      }
    }

    // 2. Mobile browsers: use the in-tab sticker minimize mode instead of a
    // non-interactive canvas video PiP window.
    const isMobileLike =
      (typeof window !== 'undefined' &&
        window.matchMedia('(pointer: coarse)').matches) ||
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    if (isMobileLike) {
      return false;
    }

    // 3. Desktop Safari / Chromium Fallback: 400x400 Canvas -> MediaStream -> Video PiP
    if (!canvasRef.current) {
      const c = document.createElement('canvas');
      c.width = 400;
      c.height = 400;
      canvasRef.current = c;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawVesselToCanvas(ctx, canvas.width, canvas.height, stateRef.current, 0);
    }

    try {
      const stream = (
        canvas as HTMLCanvasElement & {
          captureStream?: (fps?: number) => MediaStream;
        }
      ).captureStream?.(15);
      if (!stream) return false;

      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      video.style.position = 'fixed';
      video.style.width = '1px';
      video.style.height = '1px';
      video.style.opacity = '0';
      video.style.pointerEvents = 'none';
      document.body.appendChild(video);
      videoRef.current = video;

      await video.play();

      const safariVideo = video as HTMLVideoElement & {
        webkitSupportsPresentationMode?: (mode: string) => boolean;
        webkitSetPresentationMode?: (mode: string) => void;
      };

      if ('requestPictureInPicture' in video) {
        await video.requestPictureInPicture();
        video.addEventListener('leavepictureinpicture', () => {
          void closeFloatingPiP();
        });
        setIsFloatingPiP(true);
        return true;
      } else if (
        safariVideo.webkitSupportsPresentationMode?.('picture-in-picture')
      ) {
        safariVideo.webkitSetPresentationMode?.('picture-in-picture');
        setIsFloatingPiP(true);
        return true;
      }
    } catch {
      await closeFloatingPiP();
    }

    return false;
  }, [closeFloatingPiP]);

  return {
    isFloatingPiP,
    docPipContainer,
    openFloatingPiP,
    closeFloatingPiP,
    maximizeFloatingPiP,
  };
}
