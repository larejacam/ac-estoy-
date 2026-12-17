import { useState } from 'react';
import type { CuriosityFact } from '../types/app';

interface CuriosityIllustrationProps {
  fact: CuriosityFact;
}

function ThemeSvg({ fact }: { fact: CuriosityFact }) {
  const palette =
    fact.accent === 'sand'
      ? { primary: '#D4A36A', secondary: '#4EA89E', bg1: '#23201B', bg2: '#11161D' }
      : fact.accent === 'lavender'
        ? { primary: '#7C8CE0', secondary: '#4EA89E', bg1: '#1D2234', bg2: '#11161D' }
        : { primary: '#4EA89E', secondary: '#7C8CE0', bg1: '#17282D', bg2: '#11161D' };

  return (
    <svg
      viewBox="0 0 320 240"
      className="w-full h-full"
      role="img"
      aria-label={fact.imageAlt}
    >
      <defs>
        <linearGradient id={`grad-${fact.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.bg1} />
          <stop offset="100%" stopColor={palette.bg2} />
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill={`url(#grad-${fact.id})`} />

      {/* Fondo estrellado/orgánico sutil */}
      <circle cx="52" cy="48" r="2" fill={palette.primary} opacity="0.45" />
      <circle cx="268" cy="42" r="2.5" fill={palette.secondary} opacity="0.45" />
      <circle cx="220" cy="70" r="1.5" fill="#ECF2F6" opacity="0.35" />
      <circle cx="96" cy="34" r="1.5" fill="#ECF2F6" opacity="0.25" />

      {fact.svgTheme === 'space' && (
        <g>
          <circle cx="160" cy="116" r="44" fill={palette.primary} opacity="0.22" />
          <circle cx="160" cy="116" r="32" fill={palette.primary} opacity="0.55" />
          <ellipse
            cx="160"
            cy="118"
            rx="68"
            ry="18"
            fill="none"
            stroke={palette.secondary}
            strokeWidth="3"
            opacity="0.7"
            transform="rotate(-14 160 118)"
          />
        </g>
      )}

      {fact.svgTheme === 'ocean' && (
        <g>
          <circle cx="230" cy="64" r="20" fill={palette.primary} opacity="0.25" />
          <path
            d="M0 148 Q 55 128, 110 148 T 220 148 T 320 148 L 320 240 L 0 240 Z"
            fill={palette.primary}
            opacity="0.22"
          />
          <path
            d="M0 172 Q 65 154, 130 172 T 260 172 T 320 172 L 320 240 L 0 240 Z"
            fill={palette.secondary}
            opacity="0.26"
          />
        </g>
      )}

      {fact.svgTheme === 'forest' && (
        <g>
          <path d="M55 210 L95 102 L135 210 Z" fill={palette.primary} opacity="0.32" />
          <path d="M125 210 L175 78 L225 210 Z" fill={palette.secondary} opacity="0.35" />
          <path d="M195 210 L240 112 L285 210 Z" fill={palette.primary} opacity="0.25" />
          <rect x="0" y="206" width="320" height="34" fill="#0E1319" opacity="0.8" />
        </g>
      )}

      {fact.svgTheme === 'bird' && (
        <g>
          <circle cx="160" cy="116" r="46" fill={palette.primary} opacity="0.14" />
          <path
            d="M92 122 Q 130 88, 160 114 Q 190 88, 228 122"
            fill="none"
            stroke={palette.primary}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M122 146 Q 150 126, 174 142 Q 198 126, 222 146"
            fill="none"
            stroke={palette.secondary}
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      )}

      {fact.svgTheme === 'body' && (
        <g>
          <circle cx="160" cy="118" r="56" fill={palette.primary} opacity="0.12" />
          <circle cx="160" cy="118" r="38" fill="none" stroke={palette.primary} strokeWidth="2.5" opacity="0.55" />
          <circle cx="160" cy="118" r="20" fill={palette.secondary} opacity="0.45" />
          <path
            d="M72 184 Q 116 164, 160 184 T 248 184"
            fill="none"
            stroke={palette.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>
      )}

      {fact.svgTheme === 'lion' && (
        <g>
          <circle cx="160" cy="112" r="54" fill={palette.primary} opacity="0.22" />
          <circle cx="160" cy="112" r="34" fill={palette.primary} opacity="0.48" />
          <path
            d="M0 188 Q 160 160, 320 188 L 320 240 L 0 240 Z"
            fill={palette.secondary}
            opacity="0.2"
          />
        </g>
      )}
    </svg>
  );
}

export function CuriosityIllustration({ fact }: CuriosityIllustrationProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(fact.imageSrc) && failedSrc !== fact.imageSrc;

  if (showImage && fact.imageSrc) {
    return (
      <img
        src={fact.imageSrc}
        alt={fact.imageAlt}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(fact.imageSrc ?? null)}
        className="w-full h-full object-cover"
      />
    );
  }

  return <ThemeSvg fact={fact} />;
}
