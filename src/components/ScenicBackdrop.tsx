import React from 'react';
import { MascotBackdropId } from '../types';

export interface BackdropMeta {
  id: MascotBackdropId;
  label: string;
  swatch: string;
  accent: string;
  isDark: boolean;
}

export const BACKDROP_OPTIONS: BackdropMeta[] = [
  {
    id: 'native',
    label: 'Native Stone',
    swatch: '#f5f5f4',
    accent: '#10b981',
    isDark: false,
  },
  {
    id: 'sunburst',
    label: 'Atomic Sunburst',
    swatch: '#2A3A44',
    accent: '#10b981',
    isDark: true,
  },
  {
    id: 'mint-grid',
    label: 'Mint Grid',
    swatch: '#7FC7B6',
    accent: '#2A3A44',
    isDark: false,
  },
  {
    id: 'poster',
    label: 'Poster',
    swatch: '#EFE5D3',
    accent: '#10b981',
    isDark: false,
  },
  {
    id: 'groove',
    label: '70s Groove',
    swatch: '#1F3A44',
    accent: '#10b981',
    isDark: true,
  },
  {
    id: 'cosmic',
    label: 'Cosmic Space',
    swatch: '#1E2440',
    accent: '#38bdf8',
    isDark: true,
  },
];

export const BackdropSvgArt: React.FC<{ backdropId: MascotBackdropId }> = ({
  backdropId,
}) => {
  if (backdropId === 'native') {
    return (
      <g>
        <rect width="400" height="400" fill="#f5f5f4" />
        <circle
          cx="200"
          cy="182"
          r="150"
          fill="none"
          stroke="#e7e5e4"
          strokeWidth="2"
          strokeDasharray="6 8"
        />
        <circle
          cx="200"
          cy="182"
          r="176"
          fill="none"
          stroke="#e7e5e4"
          strokeWidth="1.5"
        />
      </g>
    );
  }

  if (backdropId === 'sunburst') {
    const rays = Array.from({ length: 12 }, (_, idx) => {
      const a1 = (idx * 30 * Math.PI) / 180;
      const a2 = ((idx * 30 + 15) * Math.PI) / 180;
      const r = 360;
      const x1 = 200 + Math.cos(a1) * r;
      const y1 = 200 + Math.sin(a1) * r;
      const x2 = 200 + Math.cos(a2) * r;
      const y2 = 200 + Math.sin(a2) * r;
      return `M 200 200 L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
    });

    return (
      <g>
        <rect width="400" height="400" fill="#2A3A44" />
        {rays.map((d, idx) => (
          <path key={idx} d={d} fill="#344854" />
        ))}
        <ellipse
          cx="200"
          cy="200"
          rx="168"
          ry="84"
          transform="rotate(-24 200 200)"
          fill="none"
          stroke="#7FC7B6"
          strokeWidth="3"
        />
        <ellipse
          cx="200"
          cy="200"
          rx="168"
          ry="84"
          transform="rotate(24 200 200)"
          fill="none"
          stroke="#D6B33E"
          strokeWidth="3"
        />
        <path
          d="M 56 58 L 62 72 L 76 78 L 62 84 L 56 98 L 50 84 L 36 78 L 50 72 Z"
          fill="#D6B33E"
        />
        <path
          d="M 342 66 L 346 76 L 356 80 L 346 84 L 342 94 L 338 84 L 328 80 L 338 76 Z"
          fill="#7FC7B6"
        />
        <path
          d="M 336 314 L 342 328 L 356 334 L 342 340 L 336 354 L 330 340 L 316 334 L 330 328 Z"
          fill="#10b981"
        />
        <circle cx="64" cy="332" r="7" fill="#FFF5E1" />
      </g>
    );
  }

  if (backdropId === 'mint-grid') {
    const gridLines = [40, 80, 120, 160, 200, 240, 280, 320, 360];
    return (
      <g>
        <rect width="400" height="400" fill="#7FC7B6" />
        {gridLines.map((pos) => (
          <g key={pos}>
            <line
              x1={pos}
              y1="0"
              x2={pos}
              y2="400"
              stroke={pos === 200 ? '#2A3A44' : '#A4DDD0'}
              strokeWidth={pos === 200 ? '2' : '1.5'}
              strokeDasharray={pos === 200 ? '6 6' : undefined}
            />
            <line
              x1="0"
              y1={pos}
              x2="400"
              y2={pos}
              stroke={pos === 200 ? '#2A3A44' : '#A4DDD0'}
              strokeWidth={pos === 200 ? '2' : '1.5'}
              strokeDasharray={pos === 200 ? '6 6' : undefined}
            />
          </g>
        ))}
        <path d="M 22 46 L 22 22 L 46 22" fill="none" stroke="#2A3A44" strokeWidth="4" />
        <path d="M 354 22 L 378 22 L 378 46" fill="none" stroke="#2A3A44" strokeWidth="4" />
        <path d="M 22 354 L 22 378 L 46 378" fill="none" stroke="#2A3A44" strokeWidth="4" />
        <path d="M 354 378 L 378 378 L 378 354" fill="none" stroke="#2A3A44" strokeWidth="4" />
        <circle cx="46" cy="46" r="6" fill="none" stroke="#FFF5E1" strokeWidth="3" />
        <circle cx="354" cy="354" r="6" fill="none" stroke="#FFF5E1" strokeWidth="3" />
      </g>
    );
  }

  if (backdropId === 'poster') {
    const dots: { x: number; y: number }[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        dots.push({ x: 312 + c * 18, y: 312 + r * 18 });
      }
    }
    return (
      <g>
        <rect width="400" height="400" fill="#EFE5D3" />
        <rect x="0" y="0" width="96" height="96" fill="#10b981" />
        <circle cx="96" cy="96" r="46" fill="#38bdf8" />
        <rect x="308" y="0" width="92" height="58" fill="#2A3A44" />
        <path d="M 0 326 L 98 326 L 98 400 L 0 400 Z" fill="#f59e0b" />
        <circle cx="332" cy="84" r="18" fill="#f59e0b" />
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r="4.5" fill="#2A3A44" />
        ))}
        <rect
          x="18"
          y="18"
          width="364"
          height="364"
          fill="none"
          stroke="#2A3A44"
          strokeWidth="3"
        />
      </g>
    );
  }

  if (backdropId === 'groove') {
    return (
      <g>
        <rect width="400" height="400" fill="#1F3A44" />
        <path
          d="M -20 340 C 70 250, 120 110, 260 -20 L 320 -20 C 175 130, 130 280, 40 420 L -20 420 Z"
          fill="#7FC7B6"
        />
        <path
          d="M 40 420 C 130 280, 175 130, 320 -20 L 372 -20 C 230 140, 185 295, 102 420 Z"
          fill="#D6B33E"
        />
        <path
          d="M 102 420 C 185 295, 230 140, 372 -20 L 420 -20 L 420 26 C 280 165, 238 308, 162 420 Z"
          fill="#10b981"
        />
        <circle cx="72" cy="86" r="24" fill="#FFF5E1" />
        <circle cx="332" cy="322" r="28" fill="#7FC7B6" />
      </g>
    );
  }

  // 'cosmic'
  return (
    <g>
      <rect width="400" height="400" fill="#1E2440" />
      <circle cx="78" cy="78" r="28" fill="#FFF5E1" />
      <circle cx="90" cy="70" r="24" fill="#1E2440" />
      <ellipse
        cx="326"
        cy="92"
        rx="44"
        ry="12"
        transform="rotate(-18 326 92)"
        fill="none"
        stroke="#D6B33E"
        strokeWidth="5"
      />
      <circle cx="326" cy="92" r="20" fill="#10b981" stroke="#FFF5E1" strokeWidth="2.5" />
      <path
        d="M 284 105 Q 326 116 368 79"
        fill="none"
        stroke="#D6B33E"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M 60 286 L 65 298 L 77 303 L 65 308 L 60 320 L 55 308 L 43 303 L 55 298 Z" fill="#7FC7B6" />
      <path d="M 338 296 L 343 306 L 353 311 L 343 316 L 338 326 L 333 316 L 323 311 L 333 306 Z" fill="#FFF5E1" />
      <circle cx="176" cy="46" r="3.5" fill="#FFF5E1" />
      <circle cx="242" cy="64" r="2.5" fill="#7FC7B6" />
      <circle cx="44" cy="186" r="3" fill="#D6B33E" />
      <circle cx="358" cy="212" r="3.5" fill="#7FC7B6" />
      <circle cx="106" cy="356" r="2.5" fill="#FFF5E1" />
      <circle cx="284" cy="356" r="3" fill="#D6B33E" />
    </g>
  );
};

export const ScenicBackdrop: React.FC<{
  backdropId: MascotBackdropId;
  className?: string;
}> = ({ backdropId, className = '' }) => {
  return (
    <svg
      viewBox="0 0 400 400"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <BackdropSvgArt backdropId={backdropId} />
    </svg>
  );
};
