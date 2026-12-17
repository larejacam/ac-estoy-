import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Brush,
  ChevronLeft,
  ChevronRight,
  Dices,
  Lock,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import {
  CURIOSITY_FACTS,
  fetchDynamicCuriosityFacts,
  shuffleCuriosityFacts,
} from '../data/curiosityFacts';
import type { CuriosityFact, UserPlan } from '../types/app';
import { CuriosityIllustration } from './CuriosityIllustration';
import {
  playBubblePop,
  playCuriosityChime,
  playDiceWoodRoll,
  playHarmonicOrb,
  playLightStrokeTone,
  playTactileSwitch,
  unlockAudioContext,
} from '../utils/calmAudio';

interface AntiStressGamesProps {
  userPlan: UserPlan;
  onBack: () => void;
  onOpenAccount: () => void;
}

type GameTab =
  | 'canvas'
  | 'curiosity'
  | 'dice'
  | 'bubbles'
  | 'switches'
  | 'orbs'
  | 'ripples'
  | 'constellation';
type BrushPalette = 'teal' | 'lavender' | 'sand';

interface BubbleItem {
  id: number;
  popped: boolean;
  tone: 'teal' | 'lavender' | 'sand';
  size: 'sm' | 'md' | 'lg';
}

interface WaterRipple {
  id: number;
  x: number;
  y: number;
  tone: 'teal' | 'sand';
}

interface LightPoint {
  x: number;
  y: number;
  px: number;
  py: number;
  born: number;
  color: string;
}

interface StarNode {
  id: number;
  xPct: number;
  yPct: number;
  freq: number;
  label: string;
}

const CONSTELLATION_STARS: StarNode[] = [
  { id: 1, xPct: 18, yPct: 30, freq: 261.63, label: 'Calma' },
  { id: 2, xPct: 34, yPct: 18, freq: 293.66, label: 'Brisa' },
  { id: 3, xPct: 50, yPct: 36, freq: 329.63, label: 'Pulso' },
  { id: 4, xPct: 68, yPct: 22, freq: 392.0, label: 'Noche' },
  { id: 5, xPct: 82, yPct: 42, freq: 440.0, label: 'Paz' },
  { id: 6, xPct: 27, yPct: 66, freq: 329.63, label: 'Tierra' },
  { id: 7, xPct: 55, yPct: 72, freq: 392.0, label: 'Agua' },
  { id: 8, xPct: 75, yPct: 76, freq: 523.25, label: 'Luz' },
];

const DICE_PROMPTS = [
  'Soltá los hombros hacia abajo y dejá caer la mandíbula.',
  'Tomate un sorbo chico de agua fresca, sintiendo el recorrido.',
  'Apoyá bien los dos pies en el piso y notá el peso de tus piernas.',
  'Hacé una exhalación larga por la boca, como empañando un vidrio.',
  'Mirá tres objetos tranquilos alrededor sin apuro por nombrarlos rápido.',
  'Dejá descansar las manos tibias sobre tus muslos.',
  'Acordate: esta sensación es incómoda, pero es pasajera.',
  'No hace falta resolver nada en los próximos cinco minutos.',
  'Despegá la lengua del paladar y aflojá el entrecejo.',
  'Abrí y cerrá despacio los puños tres veces para soltar tensión.',
  'Si te cuesta respirar hondo, probá solo soltar el aire más lento.',
  'Poné una mano suave sobre el pecho y acompañá tu propio ritmo.',
  'Alejá el teléfono un segundo de tu cara y mirá un punto lejano.',
  'Date permiso para estar lento hoy; no tenés que demostrar nada.',
  'Este momento no te exige velocidad, solo presencia tranquila.',
  'Mojate apenas las muñecas con agua fresca si sentís calor o nervios.',
];

const createInitialBubbles = (): BubbleItem[] =>
  Array.from({ length: 12 }, (_, idx) => ({
    id: idx + 1,
    popped: false,
    tone: idx % 3 === 0 ? 'sand' : idx % 2 === 0 ? 'lavender' : 'teal',
    size: idx % 3 === 0 ? 'lg' : idx % 2 === 0 ? 'md' : 'sm',
  }));

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const FIDGET_SWITCHES = [
  { id: 'sw1', label: 'Pausa' },
  { id: 'sw2', label: 'Soltar' },
  { id: 'sw3', label: 'Silencio' },
  { id: 'sw4', label: 'Calma' },
];

const HARMONIC_ORBS = [
  { id: 'orb1', label: 'Do', freq: 261.63, color: '#4EA89E' },
  { id: 'orb2', label: 'Re', freq: 293.66, color: '#63B0A8' },
  { id: 'orb3', label: 'Mi', freq: 329.63, color: '#7C8CE0' },
  { id: 'orb4', label: 'Sol', freq: 392.0, color: '#9DA7EC' },
  { id: 'orb5', label: 'La', freq: 440.0, color: '#D4A36A' },
];

const BRUSH_HEX: Record<BrushPalette, string> = {
  teal: '#4EA89E',
  lavender: '#7C8CE0',
  sand: '#D4A36A',
};

function DiceFace({ value, rolling }: { value: number; rolling: boolean }) {
  const activePips = PIP_POSITIONS[value] || PIP_POSITIONS[1];
  return (
    <div
      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl surface-inset p-3 grid grid-cols-3 grid-rows-3 gap-1.5 place-items-center transition-transform duration-300 ${
        rolling ? 'rotate-12 scale-95 opacity-80' : 'rotate-0 scale-100 opacity-100'
      }`}
    >
      {Array.from({ length: 9 }, (_, i) => {
        const active = activePips.includes(i);
        return (
          <span
            key={i}
            className={`w-2.5 h-2.5 rounded-full transition-opacity ${
              active ? 'bg-[#ECF2F6] opacity-100' : 'opacity-0'
            }`}
          />
        );
      })}
    </div>
  );
}

export function AntiStressGames({ userPlan, onBack, onOpenAccount }: AntiStressGamesProps) {
  // Pestaña inicial predeterminada: Lienzo de luz (sin tecla mecánica)
  const [activeTab, setActiveTab] = useState<GameTab>('canvas');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.75);

  // Datos wow (30+ curiosidades mezcladas al azar en cada apertura + fuente remota opcional)
  const [facts, setFacts] = useState<CuriosityFact[]>(() =>
    shuffleCuriosityFacts(CURIOSITY_FACTS)
  );
  const [factIndex, setFactIndex] = useState(0);
  const [factJumping, setFactJumping] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchDynamicCuriosityFacts().then((remote) => {
      if (!active || remote.length === 0) return;
      setFacts((prev) => {
        const mergedMap = new Map<string, CuriosityFact>();
        for (const f of prev) mergedMap.set(f.id, f);
        for (const f of remote) mergedMap.set(f.id, f);
        return shuffleCuriosityFacts(Array.from(mergedMap.values()));
      });
    });
    return () => {
      active = false;
    };
  }, []);

  // Dice state (no repite la misma frase seguida)
  const [dice, setDice] = useState<[number, number]>([3, 5]);
  const [rolling, setRolling] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);

  // Bubbles state
  const [bubbles, setBubbles] = useState<BubbleItem[]>(createInitialBubbles);

  // Light canvas state
  const [brushPalette, setBrushPalette] = useState<BrushPalette>('teal');
  const [canvasSound, setCanvasSound] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointsRef = useRef<LightPoint[]>([]);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastStrokeSoundRef = useRef(0);

  // Switches state
  const [switchStates, setSwitchStates] = useState<Record<string, boolean>>({
    sw1: true,
    sw2: false,
    sw3: true,
    sw4: false,
  });

  // Orbs state
  const [activeOrbId, setActiveOrbId] = useState<string | null>(null);
  const [orbTrail, setOrbTrail] = useState<string[]>([]);

  // Ripples (Plus) state
  const [ripples, setRipples] = useState<WaterRipple[]>([]);
  const rippleIdRef = useRef(1);

  // Constellation (Plus) state
  const [connectedStars, setConnectedStars] = useState<number[]>([1, 2]);

  const triggerHaptic = useCallback((ms = 16) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore
      }
    }
  }, []);

  // Animación continua para Lienzo de luz
  useEffect(() => {
    if (activeTab !== 'canvas') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const lifetimeMs = 3400;

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      pointsRef.current = pointsRef.current.filter((p) => now - p.born < lifetimeMs);

      for (const p of pointsRef.current) {
        const age = (now - p.born) / lifetimeMs;
        const alpha = Math.max(0, 1 - age);
        ctx.save();
        ctx.globalAlpha = alpha * 0.88;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6 * (1 - age * 0.45);
        ctx.lineCap = 'round';
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 14 * alpha;
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [activeTab]);

  const addCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const prev = lastPosRef.current ?? { x, y };

    pointsRef.current.push({
      x,
      y,
      px: prev.x,
      py: prev.y,
      born: performance.now(),
      color: BRUSH_HEX[brushPalette],
    });
    lastPosRef.current = { x, y };

    const now = performance.now();
    if (soundEnabled && canvasSound && now - lastStrokeSoundRef.current > 190) {
      lastStrokeSoundRef.current = now;
      const ratio = 1 - Math.max(0, Math.min(1, y / Math.max(rect.height, 1)));
      playLightStrokeTone(250 + ratio * 210, volume);
    }
  };

  const jumpToFact = (targetIndex: number) => {
    unlockAudioContext();
    setFactJumping(true);
    if (soundEnabled) playCuriosityChime(targetIndex, volume);
    triggerHaptic(10);
    window.setTimeout(() => {
      setFactIndex(targetIndex);
      setFactJumping(false);
    }, 140);
  };

  const handleRandomFactJump = () => {
    if (facts.length <= 1) return;
    let next = Math.floor(Math.random() * facts.length);
    if (next === factIndex) {
      next = (factIndex + 1) % facts.length;
    }
    jumpToFact(next);
  };

  const handleRollDice = () => {
    if (rolling) return;
    unlockAudioContext();
    setRolling(true);
    if (soundEnabled) playDiceWoodRoll(volume);
    triggerHaptic(14);

    window.setTimeout(() => {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      setDice([d1, d2]);
      setPromptIndex((prev) => {
        let next = Math.floor(Math.random() * DICE_PROMPTS.length);
        if (next === prev) {
          next = (prev + 1) % DICE_PROMPTS.length;
        }
        return next;
      });
      setRolling(false);
    }, 300);
  };

  const handlePopBubble = (id: number) => {
    unlockAudioContext();
    setBubbles((prev) => prev.map((b) => (b.id === id ? { ...b, popped: true } : b)));
    if (soundEnabled) playBubblePop(id, volume);
    triggerHaptic(12);

    window.setTimeout(() => {
      const tones: BubbleItem['tone'][] = ['teal', 'lavender', 'sand'];
      setBubbles((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                popped: false,
                tone: tones[Math.floor(Math.random() * tones.length)],
              }
            : b
        )
      );
    }, 2200);
  };

  const handleResetBubbles = () => {
    unlockAudioContext();
    setBubbles(createInitialBubbles());
    if (soundEnabled) playBubblePop(2, volume * 0.85);
    triggerHaptic(10);
  };

  const handleToggleFidgetSwitch = (id: string) => {
    unlockAudioContext();
    setSwitchStates((prev) => {
      const next = !prev[id];
      if (soundEnabled) playTactileSwitch(next, volume);
      triggerHaptic(14);
      return { ...prev, [id]: next };
    });
  };

  const handleTapOrb = (orb: (typeof HARMONIC_ORBS)[number]) => {
    unlockAudioContext();
    setActiveOrbId(orb.id);
    setOrbTrail((prev) => [...prev.slice(-5), orb.label]);
    if (soundEnabled) playHarmonicOrb(orb.freq, volume);
    triggerHaptic(12);
    window.setTimeout(() => {
      setActiveOrbId((prev) => (prev === orb.id ? null : prev));
    }, 320);
  };

  const handleSpawnRipple = (e: React.PointerEvent<HTMLDivElement>) => {
    if (userPlan !== 'plus') return;
    unlockAudioContext();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = rippleIdRef.current++;
    const tone: 'teal' | 'sand' = id % 3 === 0 ? 'sand' : 'teal';

    setRipples((prev) => [...prev.slice(-8), { id, x, y, tone }]);
    if (soundEnabled) playHarmonicOrb(tone === 'teal' ? 329.63 : 392.0, volume);
    triggerHaptic(12);

    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 2200);
  };

  const handleTapStar = (star: StarNode) => {
    if (userPlan !== 'plus') return;
    unlockAudioContext();
    if (soundEnabled) playHarmonicOrb(star.freq, volume);
    triggerHaptic(12);
    setConnectedStars((prev) => {
      if (prev[prev.length - 1] === star.id) return prev;
      return [...prev, star.id];
    });
  };

  const currentFact = facts[factIndex] ?? facts[0];
  const factAccentClass =
    currentFact.accent === 'sand'
      ? 'text-[#D4A36A]'
      : currentFact.accent === 'lavender'
        ? 'text-[#7C8CE0]'
        : 'text-[#4EA89E]';

  return (
    <div className="space-y-6">
      {/* Top Bar of Minigames */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] px-3 rounded-2xl surface-card text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center justify-center cursor-pointer"
            aria-label="Volver al inicio"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#ECF2F6]">
              Necesito bajar un cambio
            </h1>
            <p className="text-xs sm:text-sm text-[#95A5B5]">
              Sin puntajes, sin reloj y con sonido propio en cada actividad
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {soundEnabled && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-2xl surface-card">
              <span className="text-xs text-[#95A5B5]">Volumen</span>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volumen de minijuegos"
                className="w-20 accent-[#4EA89E] cursor-pointer h-1.5"
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              unlockAudioContext();
              setSoundEnabled((v) => !v);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl surface-card text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                <span>Sonido activo</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-[#95A5B5]" aria-hidden="true" />
                <span>Silencio</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Pestañas claras y directas */}
      <div
        role="tablist"
        aria-label="Actividades tranquilas"
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl surface-card"
      >
        {[
          { id: 'canvas' as const, label: 'Dibujar con el dedo' },
          { id: 'curiosity' as const, label: 'Datos curiosos' },
          { id: 'dice' as const, label: 'Tirar dados' },
          { id: 'bubbles' as const, label: 'Tocar burbujas' },
          { id: 'switches' as const, label: 'Botones suaves' },
          { id: 'orbs' as const, label: 'Notas musicales' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#4EA89E] text-[#11161D] font-semibold shadow-sm'
                : 'text-[#95A5B5] hover:text-[#ECF2F6]'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ripples'}
          onClick={() => setActiveTab('ripples')}
          className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'ripples'
              ? 'bg-[#D4A36A] text-[#11161D] font-semibold shadow-sm'
              : 'text-[#95A5B5] hover:text-[#ECF2F6]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Agua (Plus)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'constellation'}
          onClick={() => setActiveTab('constellation')}
          className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'constellation'
              ? 'bg-[#D4A36A] text-[#11161D] font-semibold shadow-sm'
              : 'text-[#95A5B5] hover:text-[#ECF2F6]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Estrellas (Plus)</span>
        </button>
      </div>

      {/* Active Game Surface */}
      <div className="surface-card rounded-3xl p-5 sm:p-8">
        {activeTab === 'canvas' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                  Lienzo de luz
                </h2>
                <p className="text-sm text-[#95A5B5] mt-0.5">
                  Dibujá con el dedo o mouse; las estelas se disuelven solas
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#11161D] border border-white/[0.08]">
                  {(
                    [
                      { id: 'teal', label: 'Agua', dot: 'bg-[#4EA89E]' },
                      { id: 'lavender', label: 'Lavanda', dot: 'bg-[#7C8CE0]' },
                      { id: 'sand', label: 'Arena', dot: 'bg-[#D4A36A]' },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setBrushPalette(c.id)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        brushPalette === c.id
                          ? 'bg-[#1F2A38] text-[#ECF2F6]'
                          : 'text-[#95A5B5] hover:text-[#ECF2F6]'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setCanvasSound((v) => !v)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#11161D] border border-white/[0.08] text-xs text-[#95A5B5] hover:text-[#ECF2F6] cursor-pointer"
                >
                  {canvasSound ? 'Tono suave' : 'Trazos mudos'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    pointsRef.current = [];
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#11161D] border border-white/[0.08] text-xs text-[#95A5B5] hover:text-[#ECF2F6] cursor-pointer"
                >
                  Limpiar
                </button>
              </div>
            </div>

            <div className="relative surface-inset rounded-2xl overflow-hidden h-[290px] sm:h-[330px]">
              <canvas
                ref={canvasRef}
                onPointerDown={(e) => {
                  unlockAudioContext();
                  drawingRef.current = true;
                  lastPosRef.current = null;
                  addCanvasPoint(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (!drawingRef.current) return;
                  addCanvasPoint(e.clientX, e.clientY);
                }}
                onPointerUp={() => {
                  drawingRef.current = false;
                  lastPosRef.current = null;
                }}
                onPointerLeave={() => {
                  drawingRef.current = false;
                  lastPosRef.current = null;
                }}
                className="w-full h-full block touch-none cursor-crosshair"
              />
              <div className="pointer-events-none absolute bottom-3 left-4 flex items-center gap-1.5 text-xs text-[#95A5B5]/70">
                <Brush className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Deslizá despacio para trazar</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'curiosity' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                  Datos curiosos del mundo y el cuerpo
                </h2>
                <p className="text-sm text-[#95A5B5] mt-0.5">
                  {facts.length} curiosidades reales mezcladas al azar para distraer la cabeza
                </p>
              </div>

              <button
                type="button"
                onClick={handleRandomFactJump}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-semibold text-xs sm:text-sm hover:brightness-105 transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-4 h-4" aria-hidden="true" />
                <span>Ver otro dato</span>
              </button>
            </div>

            <div
              className={`surface-inset rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 transition-all duration-200 ${
                factJumping ? 'opacity-65 scale-[0.99]' : 'opacity-100 scale-100'
              }`}
            >
              <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[270px] bg-gradient-to-br from-[#1F2A38] to-[#11161D] flex items-center justify-center overflow-hidden">
                <CuriosityIllustration fact={currentFact} />
              </div>

              <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-medium ${factAccentClass}`}>
                      {currentFact.category}
                    </span>
                    <span className="text-[#95A5B5] tabular-nums">
                      {factIndex + 1} / {facts.length}
                    </span>
                  </div>

                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#ECF2F6] leading-snug text-balance">
                    {currentFact.title}
                  </h3>

                  <p className="text-sm sm:text-[15px] text-[#95A5B5] leading-relaxed">
                    {currentFact.fact}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[#ECF2F6]/85 leading-relaxed max-w-md">
                    {currentFact.wonderNote}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        jumpToFact(
                          factIndex === 0 ? facts.length - 1 : factIndex - 1
                        )
                      }
                      aria-label="Dato anterior"
                      className="min-h-[42px] min-w-[42px] rounded-xl bg-[#19222D] border border-white/[0.08] text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        jumpToFact((factIndex + 1) % facts.length)
                      }
                      aria-label="Siguiente dato"
                      className="min-h-[42px] min-w-[42px] rounded-xl bg-[#19222D] border border-white/[0.08] text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'dice' && (
          <div className="flex flex-col items-center text-center gap-6 py-2">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                Tirar dados sin apuro
              </h2>
              <p className="text-sm text-[#95A5B5]">
                Tocá los dados para escuchar su caída suave y leer una nueva frase
              </p>
            </div>

            <button
              type="button"
              onClick={handleRollDice}
              aria-label="Tirar los dados"
              className="flex items-center justify-center gap-4 sm:gap-6 p-4 rounded-3xl hover:bg-[#11161D]/60 transition-colors cursor-pointer"
            >
              <DiceFace value={dice[0]} rolling={rolling} />
              <DiceFace value={dice[1]} rolling={rolling} />
            </button>

            <p className="max-w-lg text-sm sm:text-base text-[#ECF2F6] surface-inset rounded-2xl px-5 py-4 leading-relaxed">
              {DICE_PROMPTS[promptIndex]}
            </p>

            <button
              type="button"
              onClick={handleRollDice}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Dices className="w-4 h-4" aria-hidden="true" />
              <span>Tirar de nuevo</span>
            </button>
          </div>
        )}

        {activeTab === 'bubbles' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                  Burbujas tranquilas
                </h2>
                <p className="text-sm text-[#95A5B5] mt-0.5">
                  Explotalas despacio; vuelven solas o podés reiniciar todas
                </p>
              </div>

              <button
                type="button"
                onClick={handleResetBubbles}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#4EA89E]" aria-hidden="true" />
                <span>Reiniciar</span>
              </button>
            </div>

            <div className="surface-inset rounded-2xl p-5 sm:p-6 grid grid-cols-3 sm:grid-cols-4 gap-4 place-items-center min-h-[265px]">
              {bubbles.map((b) => {
                const sizeClass =
                  b.size === 'lg'
                    ? 'w-16 h-16 sm:w-20 sm:h-20'
                    : b.size === 'md'
                      ? 'w-14 h-14 sm:w-16 sm:h-16'
                      : 'w-12 h-12 sm:w-14 sm:h-14';
                const colorClass =
                  b.tone === 'sand'
                    ? 'bg-[#D4A36A]/20 border-[#D4A36A]/55 hover:bg-[#D4A36A]/30'
                    : b.tone === 'lavender'
                      ? 'bg-[#7C8CE0]/20 border-[#7C8CE0]/55 hover:bg-[#7C8CE0]/30'
                      : 'bg-[#4EA89E]/20 border-[#4EA89E]/55 hover:bg-[#4EA89E]/30';

                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={b.popped}
                    onClick={() => handlePopBubble(b.id)}
                    aria-label="Tocar burbuja"
                    className={`rounded-full border transition-all duration-300 flex items-center justify-center cursor-pointer ${sizeClass} ${colorClass} ${
                      b.popped
                        ? 'scale-125 opacity-0 pointer-events-none'
                        : 'animate-bubble-float scale-100 opacity-100 active:scale-90'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full bg-[#ECF2F6]/35 -translate-x-1.5 -translate-y-1.5"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'switches' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                Interruptores y palancas táctiles
              </h2>
              <p className="text-sm text-[#95A5B5] mt-0.5">
                Cambiá cada interruptor de lugar con chasquido suave
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {FIDGET_SWITCHES.map((sw) => {
                const isOn = Boolean(switchStates[sw.id]);
                return (
                  <button
                    key={sw.id}
                    type="button"
                    role="switch"
                    aria-checked={isOn}
                    onClick={() => handleToggleFidgetSwitch(sw.id)}
                    className={`min-h-[108px] rounded-2xl border p-4 flex flex-col items-start justify-between transition-all cursor-pointer ${
                      isOn
                        ? 'bg-[#4EA89E]/15 border-[#4EA89E]/55'
                        : 'bg-[#11161D] border-white/[0.08]'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between">
                      <span className="text-sm font-medium text-[#ECF2F6]">
                        {sw.label}
                      </span>
                      <SlidersHorizontal
                        className={`w-4 h-4 ${isOn ? 'text-[#4EA89E]' : 'text-[#95A5B5]/50'}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className={`w-14 h-7 rounded-full p-1 transition-colors flex items-center ${
                        isOn ? 'bg-[#4EA89E] justify-end' : 'bg-[#283546] justify-start'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-full bg-[#11161D] shadow-sm" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'orbs' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                Secuencia calmante de esferas
              </h2>
              <p className="text-sm text-[#95A5B5] mt-0.5">
                Tocá las esferas armónicas en el orden que quieras; sin errores ni puntaje
              </p>
            </div>

            <div className="surface-inset rounded-2xl p-6 flex flex-wrap items-center justify-center gap-4 sm:gap-6 min-h-[210px]">
              {HARMONIC_ORBS.map((orb) => {
                const isActive = activeOrbId === orb.id;
                return (
                  <button
                    key={orb.id}
                    type="button"
                    onClick={() => handleTapOrb(orb)}
                    style={{
                      borderColor: isActive ? orb.color : 'rgba(148, 175, 196, 0.22)',
                      boxShadow: isActive ? `0 0 26px ${orb.color}66` : 'none',
                    }}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 bg-[#19222D] flex items-center justify-center font-display text-sm font-medium text-[#ECF2F6] transition-all cursor-pointer ${
                      isActive ? 'scale-110' : 'hover:scale-105 active:scale-95'
                    }`}
                  >
                    {orb.label}
                  </button>
                );
              })}
            </div>

            {orbTrail.length > 0 && (
              <p className="text-xs text-[#95A5B5] text-center">
                Últimos toques: {orbTrail.join(' · ')}
              </p>
            )}
          </div>
        )}

        {activeTab === 'ripples' && (
          <div className="space-y-5">
            {userPlan !== 'plus' ? (
              <div className="surface-inset rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#D4A36A] font-medium">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Actividad extra del Plan Plus</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                  Ondas en el agua
                </h2>
                <p className="text-sm text-[#95A5B5] leading-relaxed">
                  Un estanque oscuro y calmo donde cada toque dibuja ondas suaves que se disuelven despacio. Activá el Plan Plus o probalo desde Cuenta.
                </p>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] font-semibold text-xs hover:brightness-105 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Ir a Cuenta y Plan Plus
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                      Ondas en el agua
                    </h2>
                    <p className="text-sm text-[#95A5B5] mt-0.5">
                      Tocá en cualquier parte de la superficie
                    </p>
                  </div>
                  <Waves className="w-5 h-5 text-[#D4A36A]" aria-hidden="true" />
                </div>

                <div
                  onPointerDown={handleSpawnRipple}
                  role="application"
                  aria-label="Superficie interactiva de ondas en el agua"
                  className="relative overflow-hidden surface-inset rounded-2xl h-[280px] sm:h-[320px] select-none touch-none cursor-crosshair flex items-center justify-center"
                >
                  {ripples.length === 0 && (
                    <span className="text-xs text-[#95A5B5]/70 pointer-events-none">
                      Tocá suavemente para crear ondas
                    </span>
                  )}
                  {ripples.map((r) => (
                    <span
                      key={r.id}
                      style={{ left: r.x - 48, top: r.y - 48 }}
                      className={`pointer-events-none absolute w-24 h-24 rounded-full border-2 animate-ripple-fade ${
                        r.tone === 'sand' ? 'border-[#D4A36A]/65' : 'border-[#4EA89E]/65'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'constellation' && (
          <div className="space-y-5">
            {userPlan !== 'plus' ? (
              <div className="surface-inset rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#D4A36A] font-medium">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Actividad extra del Plan Plus</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                  Constelación calma
                </h2>
                <p className="text-sm text-[#95A5B5] leading-relaxed">
                  Un cielo nocturno interactivo para unir estrellas a tu ritmo con acordes suaves. Disponible con Plan Plus desde Cuenta.
                </p>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] font-semibold text-xs hover:brightness-105 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  Ir a Cuenta y Plan Plus
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                      Constelación calma
                    </h2>
                    <p className="text-sm text-[#95A5B5] mt-0.5">
                      Tocá las estrellas en el orden que quieras para unir líneas de luz
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConnectedStars([])}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs text-[#ECF2F6] hover:border-[#D4A36A]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#D4A36A]" aria-hidden="true" />
                    <span>Nueva constelación</span>
                  </button>
                </div>

                <div className="relative surface-inset rounded-2xl h-[290px] sm:h-[330px] overflow-hidden select-none">
                  <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    {connectedStars.map((starId, idx) => {
                      if (idx === 0) return null;
                      const prev = CONSTELLATION_STARS.find(
                        (s) => s.id === connectedStars[idx - 1]
                      );
                      const curr = CONSTELLATION_STARS.find((s) => s.id === starId);
                      if (!prev || !curr) return null;
                      return (
                        <line
                          key={`${prev.id}-${curr.id}-${idx}`}
                          x1={prev.xPct}
                          y1={prev.yPct}
                          x2={curr.xPct}
                          y2={curr.yPct}
                          stroke="#D4A36A"
                          strokeOpacity="0.55"
                          strokeWidth="0.6"
                          strokeLinecap="round"
                        />
                      );
                    })}
                  </svg>

                  {CONSTELLATION_STARS.map((star) => {
                    const isLit = connectedStars.includes(star.id);
                    return (
                      <button
                        key={star.id}
                        type="button"
                        onClick={() => handleTapStar(star)}
                        style={{
                          left: `${star.xPct}%`,
                          top: `${star.yPct}%`,
                        }}
                        aria-label={`Estrella ${star.label}`}
                        className="absolute -translate-x-1/2 -translate-y-1/2 p-2 cursor-pointer group"
                      >
                        <span
                          className={`block rounded-full transition-all duration-300 ${
                            isLit
                              ? 'w-4 h-4 bg-[#D4A36A] shadow-[0_0_18px_rgba(212,163,106,0.9)]'
                              : 'w-3 h-3 bg-[#7C8CE0]/65 group-hover:scale-125 group-hover:bg-[#4EA89E]'
                          }`}
                        />
                        <span className="block mt-1 text-[10px] text-[#95A5B5] opacity-80">
                          {star.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Cierre cálido al salir o descansar de las actividades */}
      <div className="surface-card rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[#95A5B5] leading-relaxed">
          Cuando sientas que ya bajó un poco el ruido, podés volver despacio al inicio. No hay ningún apuro.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          Volver tranquilo al inicio
        </button>
      </div>
    </div>
  );
}
