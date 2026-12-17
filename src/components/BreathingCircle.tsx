import { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';

type RhythmMode = 'breathe' | 'heartbeat';
type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'rest';

interface BreathingCircleProps {
  fullScreen?: boolean;
  onToggleFullScreen?: () => void;
}

const PHASE_COPY: Record<BreathPhase, { label: string; hint: string }> = {
  inhale: {
    label: 'Inhalá...',
    hint: 'Suave por la nariz, sin llenar de más',
  },
  hold: {
    label: 'Sostené...',
    hint: 'Aflojá los hombros mientras sostenés',
  },
  exhale: {
    label: 'Soltá...',
    hint: 'Dejá salir el aire despacio por la boca',
  },
  rest: {
    label: 'Descansá...',
    hint: 'Un segundo quieto antes de volver a empezar',
  },
};

export function BreathingCircle({ fullScreen = false, onToggleFullScreen }: BreathingCircleProps) {
  const [mode, setMode] = useState<RhythmMode>('breathe');
  const [phase, setPhase] = useState<BreathPhase>('inhale');

  useEffect(() => {
    if (mode !== 'breathe') return;

    let timeoutId: number;
    const scheduleNext = (current: BreathPhase) => {
      if (current === 'inhale') {
        timeoutId = window.setTimeout(() => {
          setPhase('hold');
          scheduleNext('hold');
        }, 4200);
      } else if (current === 'hold') {
        timeoutId = window.setTimeout(() => {
          setPhase('exhale');
          scheduleNext('exhale');
        }, 2600);
      } else if (current === 'exhale') {
        timeoutId = window.setTimeout(() => {
          setPhase('rest');
          scheduleNext('rest');
        }, 5200);
      } else {
        timeoutId = window.setTimeout(() => {
          setPhase('inhale');
          scheduleNext('inhale');
        }, 1400);
      }
    };

    setPhase('inhale');
    scheduleNext('inhale');

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [mode]);

  const isExpanded = mode === 'breathe' && (phase === 'inhale' || phase === 'hold');

  const circleScaleClass =
    mode === 'heartbeat'
      ? 'animate-heartbeat-soft'
      : isExpanded
        ? 'scale-[1.16] opacity-100'
        : 'scale-[0.84] opacity-85';

  const haloScaleClass =
    mode === 'heartbeat'
      ? 'animate-heartbeat-soft'
      : isExpanded
        ? 'scale-[1.28] opacity-35'
        : 'scale-[0.9] opacity-15';

  const durationClass =
    phase === 'inhale'
      ? 'duration-[4000ms]'
      : phase === 'hold'
        ? 'duration-[1000ms]'
        : phase === 'exhale'
          ? 'duration-[5000ms]'
          : 'duration-[1200ms]';

  const activeText =
    mode === 'breathe'
      ? PHASE_COPY[phase]
      : {
          label: 'Latido lento...',
          hint: 'Acompañá este ritmo tranquilo con tu cuerpo',
        };

  return (
    <section
      aria-label="Guía de respiración y latido"
      className={
        fullScreen
          ? 'flex flex-col items-center justify-between min-h-[calc(100dvh-2rem)] py-6 px-4'
          : 'rounded-3xl bg-[#1E2630] border border-[#2A3441] p-5 sm:p-7 flex flex-col items-center justify-between gap-6'
      }
    >
      {/* Top controls: segmented rhythm selector + optional Solo respirar toggle */}
      <div className="w-full flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Tipo de guía"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#14191F] border border-[#2A3441]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'breathe'}
            onClick={() => setMode('breathe')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'breathe'
                ? 'bg-[#6B9E88] text-[#14191F]'
                : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
            }`}
          >
            Respiración
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'heartbeat'}
            onClick={() => setMode('heartbeat')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'heartbeat'
                ? 'bg-[#C89D66] text-[#14191F]'
                : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
            }`}
          >
            Latido suave
          </button>
        </div>

        {onToggleFullScreen && (
          <button
            type="button"
            onClick={onToggleFullScreen}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-xs font-medium text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {fullScreen ? (
              <>
                <Minimize2 className="w-4 h-4 text-[#6B9E88]" aria-hidden="true" />
                <span>Volver</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 text-[#6B9E88]" aria-hidden="true" />
                <span>Solo respirar</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Central Breathing / Heartbeat Circle */}
      <div
        className={`relative flex items-center justify-center select-none ${
          fullScreen ? 'my-auto w-72 h-72 sm:w-84 sm:h-84' : 'my-2 w-56 h-56 sm:w-64 sm:h-64'
        }`}
      >
        {/* Outer soft ambient halo */}
        <div
          aria-hidden="true"
          className={`absolute inset-3 rounded-full transition-transform ease-in-out will-change-transform ${durationClass} ${haloScaleClass} ${
            mode === 'heartbeat' ? 'bg-[#C89D66]/20' : 'bg-[#6B9E88]/20'
          }`}
        />

        {/* Middle breathing ring */}
        <div
          aria-hidden="true"
          className={`absolute inset-7 rounded-full border transition-transform ease-in-out will-change-transform ${durationClass} ${circleScaleClass} ${
            mode === 'heartbeat'
              ? 'border-[#C89D66]/45 bg-[#C89D66]/10'
              : 'border-[#6B9E88]/45 bg-[#6B9E88]/12'
          }`}
        />

        {/* Core organic circle */}
        <div
          className={`relative flex flex-col items-center justify-center text-center rounded-full border transition-transform ease-in-out will-change-transform px-6 ${durationClass} ${circleScaleClass} ${
            fullScreen ? 'w-52 h-52 sm:w-60 sm:h-60' : 'w-40 h-40 sm:w-44 sm:h-44'
          } ${
            mode === 'heartbeat'
              ? 'bg-[#14191F]/90 border-[#C89D66]/60'
              : 'bg-[#14191F]/90 border-[#6B9E88]/60'
          }`}
        >
          <span
            aria-live="polite"
            className={`font-display font-semibold tracking-tight text-[#E6ECEF] ${
              fullScreen ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {activeText.label}
          </span>
        </div>
      </div>

      {/* Gentle non-numeric guidance line */}
      <p className="text-center text-sm text-[#9AA7B2] max-w-xs leading-relaxed">
        {activeText.hint}
      </p>
    </section>
  );
}
