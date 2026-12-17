import { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, RefreshCw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { HEARTBEAT_INTERVAL_MS } from '../config/constants';
import type { BreathAmbienceKind, BreathRhythmId, UserPlan } from '../types/app';
import {
  BREATH_AMBIENCE_LABELS,
  pickRandomBreathAmbience,
  playHeartbeatLubDub,
  setAmbienceVolume,
  startBreathAmbience,
  stopBreathAmbience,
  unlockAudioContext,
  updateBreathAmbiencePhase,
} from '../utils/calmAudio';

type RhythmMode = 'breathe' | 'heartbeat';
type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'rest';

interface BreathingCircleProps {
  userPlan?: UserPlan;
  fullScreen?: boolean;
  onToggleFullScreen?: () => void;
}

const PHASE_COPY: Record<BreathPhase, { label: string; hint: string }> = {
  inhale: {
    label: 'Inhalá...',
    hint: 'Suave por la nariz, acompañando el círculo',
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
    hint: 'Un instante quieto antes de volver a empezar',
  },
};

// Duraciones alineadas orgánicamente al pulso calmo de 65 lpm (~923ms por latido)
const RHYTHM_TIMINGS: Record<
  BreathRhythmId,
  { inhale: number; hold: number; exhale: number; rest: number }
> = {
  calm: {
    inhale: HEARTBEAT_INTERVAL_MS * 4, // ~3.7s
    hold: HEARTBEAT_INTERVAL_MS * 2, // ~1.85s
    exhale: HEARTBEAT_INTERVAL_MS * 6, // ~5.5s
    rest: Math.round(HEARTBEAT_INTERVAL_MS * 1.5), // ~1.4s
  },
  long_sigh: {
    inhale: HEARTBEAT_INTERVAL_MS * 4, // ~3.7s
    hold: HEARTBEAT_INTERVAL_MS * 2, // ~1.85s
    exhale: Math.round(HEARTBEAT_INTERVAL_MS * 7.5), // ~6.9s
    rest: Math.round(HEARTBEAT_INTERVAL_MS * 1.5), // ~1.4s
  },
};

export function BreathingCircle({
  userPlan = 'free',
  fullScreen = false,
  onToggleFullScreen,
}: BreathingCircleProps) {
  const [mode, setMode] = useState<RhythmMode>('breathe');
  const [rhythm, setRhythm] = useState<BreathRhythmId>('calm');
  const [phase, setPhase] = useState<BreathPhase>('inhale');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [ambienceKind, setAmbienceKind] = useState<BreathAmbienceKind>(() =>
    pickRandomBreathAmbience()
  );
  const [volume, setVolume] = useState(0.55);
  const volumeRef = useRef(volume);
  volumeRef.current = volume;

  const activeRhythm: BreathRhythmId = userPlan === 'plus' ? rhythm : 'calm';

  // Ciclo de respiración guiada sincronizado al pulso de 65 lpm (sin cronómetros numéricos)
  useEffect(() => {
    if (mode !== 'breathe') return;

    const timing = RHYTHM_TIMINGS[activeRhythm];
    let timeoutId: number;

    const scheduleNext = (current: BreathPhase) => {
      if (current === 'inhale') {
        timeoutId = window.setTimeout(() => {
          setPhase('hold');
          scheduleNext('hold');
        }, timing.inhale);
      } else if (current === 'hold') {
        timeoutId = window.setTimeout(() => {
          setPhase('exhale');
          scheduleNext('exhale');
        }, timing.hold);
      } else if (current === 'exhale') {
        timeoutId = window.setTimeout(() => {
          setPhase('rest');
          scheduleNext('rest');
        }, timing.exhale);
      } else {
        timeoutId = window.setTimeout(() => {
          setPhase('inhale');
          scheduleNext('inhale');
        }, timing.rest);
      }
    };

    setPhase('inhale');
    scheduleNext('inhale');

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [mode, activeRhythm]);

  // Sonido ambiental aleatorio (viento, lluvia o agua) sincronizado con cada fase
  useEffect(() => {
    if (mode === 'breathe' && soundEnabled) {
      startBreathAmbience(ambienceKind, volumeRef.current);
      updateBreathAmbiencePhase(phase);
    } else {
      stopBreathAmbience();
    }
  }, [mode, soundEnabled, ambienceKind, phase]);

  useEffect(() => {
    return () => {
      stopBreathAmbience();
    };
  }, []);

  useEffect(() => {
    if (mode === 'breathe' && soundEnabled) {
      setAmbienceVolume(volume);
    }
  }, [volume, mode, soundEnabled]);

  // Latido fijo y tranquilo de 65 lpm (sin selector de velocidad)
  useEffect(() => {
    if (mode !== 'heartbeat' || !soundEnabled) return;

    playHeartbeatLubDub(volumeRef.current);
    const intervalId = window.setInterval(() => {
      playHeartbeatLubDub(volumeRef.current);
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [mode, soundEnabled]);

  const handleToggleSound = () => {
    unlockAudioContext();
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next && mode === 'breathe') {
        setAmbienceKind((current) => pickRandomBreathAmbience(current));
      }
      return next;
    });
  };

  const handleSwitchMode = (nextMode: RhythmMode) => {
    unlockAudioContext();
    if (nextMode === 'breathe' && soundEnabled) {
      setAmbienceKind((current) => pickRandomBreathAmbience(current));
    }
    setMode(nextMode);
  };

  const handleCycleAmbience = () => {
    unlockAudioContext();
    setAmbienceKind((current) => pickRandomBreathAmbience(current));
  };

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
        ? 'scale-[1.28] opacity-40'
        : 'scale-[0.9] opacity-18';

  const durationStyle =
    mode === 'heartbeat'
      ? undefined
      : {
          transitionDuration:
            phase === 'inhale'
              ? '3600ms'
              : phase === 'hold'
                ? '1100ms'
                : phase === 'exhale'
                  ? activeRhythm === 'long_sigh'
                    ? '6600ms'
                    : '5300ms'
                  : '1200ms',
        };

  const activeText =
    mode === 'breathe'
      ? PHASE_COPY[phase]
      : {
          label: 'Latido calmo...',
          hint: 'Un ritmo tranquilo y constante para acompañar tu pecho',
        };

  return (
    <section
      aria-label="Guía de respiración y latido"
      className={
        fullScreen
          ? 'pt-safe-header flex flex-col items-center justify-between min-h-dvh-safe pb-8 px-4'
          : 'surface-card rounded-3xl p-5 sm:p-7 flex flex-col items-center justify-between gap-6'
      }
    >
      {/* Top controls */}
      <div className="w-full flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Tipo de guía"
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#11161D] border border-white/[0.08]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'breathe'}
            onClick={() => handleSwitchMode('breathe')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'breathe'
                ? 'bg-[#4EA89E] text-[#11161D] shadow-sm'
                : 'text-[#95A5B5] hover:text-[#ECF2F6]'
            }`}
          >
            Respiración
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'heartbeat'}
            onClick={() => handleSwitchMode('heartbeat')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'heartbeat'
                ? 'bg-[#D4A36A] text-[#11161D] shadow-sm'
                : 'text-[#95A5B5] hover:text-[#ECF2F6]'
            }`}
          >
            Latido suave
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            className={`min-h-[44px] px-3.5 py-2 rounded-2xl border text-xs font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
              soundEnabled
                ? 'bg-[#4EA89E]/15 border-[#4EA89E]/50 text-[#ECF2F6]'
                : 'bg-[#11161D] border-white/[0.08] text-[#95A5B5] hover:text-[#ECF2F6]'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                <span>
                  {mode === 'breathe'
                    ? BREATH_AMBIENCE_LABELS[ambienceKind]
                    : 'Latido calmo'}
                </span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" aria-hidden="true" />
                <span>Activar sonido</span>
              </>
            )}
          </button>

          {onToggleFullScreen && (
            <button
              type="button"
              onClick={onToggleFullScreen}
              className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#11161D] border border-white/[0.08] text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {fullScreen ? (
                <>
                  <Minimize2 className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                  <span>Volver</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                  <span>Pantalla grande</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Central Breathing / Heartbeat Circle */}
      <div
        className={`relative flex items-center justify-center select-none ${
          fullScreen ? 'my-auto w-72 h-72 sm:w-84 sm:h-84' : 'my-2 w-56 h-56 sm:w-64 sm:h-64'
        }`}
      >
        <div
          aria-hidden="true"
          style={durationStyle}
          className={`absolute inset-2 rounded-full blur-xl transition-transform ease-in-out will-change-transform ${haloScaleClass} ${
            mode === 'heartbeat' ? 'bg-[#D4A36A]/22' : 'bg-[#4EA89E]/22'
          }`}
        />

        <div
          aria-hidden="true"
          style={durationStyle}
          className={`absolute inset-7 rounded-full border transition-transform ease-in-out will-change-transform ${circleScaleClass} ${
            mode === 'heartbeat'
              ? 'border-[#D4A36A]/45 bg-[#D4A36A]/10'
              : 'border-[#7C8CE0]/40 bg-[#4EA89E]/12'
          }`}
        />

        <div
          style={durationStyle}
          className={`relative flex flex-col items-center justify-center text-center rounded-full border shadow-[0_18px_45px_-12px_rgba(0,0,0,0.75)] transition-transform ease-in-out will-change-transform px-6 ${circleScaleClass} ${
            fullScreen ? 'w-52 h-52 sm:w-60 sm:h-60' : 'w-40 h-40 sm:w-44 sm:h-44'
          } ${
            mode === 'heartbeat'
              ? 'bg-gradient-to-b from-[#1F2A38] to-[#11161D] border-[#D4A36A]/65'
              : 'bg-gradient-to-b from-[#1F2A38] to-[#11161D] border-[#4EA89E]/65'
          }`}
        >
          <span
            aria-live="polite"
            className={`font-display font-semibold tracking-tight text-[#ECF2F6] ${
              fullScreen ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {activeText.label}
          </span>
        </div>
      </div>

      {/* Bottom guidance + random ambience / Plus controls */}
      <div className="w-full flex flex-col items-center gap-3">
        <p className="text-center text-sm text-[#95A5B5] max-w-xs leading-relaxed">
          {activeText.hint}
        </p>

        {soundEnabled && (
          <div className="w-full flex flex-col items-center gap-2.5 pt-1">
            <div className="flex items-center gap-3 w-full max-w-[240px]">
              <span className="text-xs text-[#95A5B5] whitespace-nowrap">Volumen</span>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volumen del sonido ambiental"
                className="w-full accent-[#4EA89E] cursor-pointer h-1.5"
              />
            </div>

            {mode === 'breathe' && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {userPlan === 'plus' ? (
                  (['wind', 'rain', 'water'] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => {
                        unlockAudioContext();
                        setAmbienceKind(kind);
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                        ambienceKind === kind
                          ? 'bg-[#D4A36A] text-[#11161D]'
                          : 'bg-[#11161D] border border-white/[0.08] text-[#95A5B5] hover:text-[#ECF2F6]'
                      }`}
                    >
                      {BREATH_AMBIENCE_LABELS[kind].split(' ')[0]}
                    </button>
                  ))
                ) : (
                  <button
                    type="button"
                    onClick={handleCycleAmbience}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-[#11161D] border border-white/[0.08] text-xs text-[#95A5B5] hover:text-[#ECF2F6] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#4EA89E]" aria-hidden="true" />
                    <span>Otro sonido natural</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {mode === 'breathe' && userPlan === 'plus' && (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#11161D] border border-[#D4A36A]/30">
            <button
              type="button"
              onClick={() => setRhythm('calm')}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                rhythm === 'calm' ? 'bg-[#1F2A38] text-[#ECF2F6]' : 'text-[#95A5B5]'
              }`}
            >
              Ritmo calmo
            </button>
            <button
              type="button"
              onClick={() => setRhythm('long_sigh')}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                rhythm === 'long_sigh' ? 'bg-[#D4A36A] text-[#11161D]' : 'text-[#95A5B5]'
              }`}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Suspiro largo</span>
            </button>
          </div>
        )}
        {fullScreen && (
          <p className="text-center text-xs text-[#95A5B5]/85 pt-2">
            Cuando quieras volver, ya hiciste algo bueno por vos.
          </p>
        )}
      </div>
    </section>
  );
}
