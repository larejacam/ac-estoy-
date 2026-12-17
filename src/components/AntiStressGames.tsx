import { useCallback, useRef, useState } from 'react';
import { ArrowLeft, Dices, Lock, Sparkles, Volume2, VolumeX, Waves } from 'lucide-react';
import type { UserPlan } from '../types/app';

interface AntiStressGamesProps {
  userPlan: UserPlan;
  onBack: () => void;
  onOpenAccount: () => void;
}

type GameTab = 'keys' | 'dice' | 'bubbles' | 'ripples';

interface BubbleItem {
  id: number;
  popped: boolean;
  tone: 'sage' | 'sand';
  size: 'sm' | 'md' | 'lg';
}

interface WaterRipple {
  id: number;
  x: number;
  y: number;
  tone: 'sage' | 'sand';
}

const TACTILE_KEYS = [
  { id: 'k1', label: 'Pausa', freq: 261.63, tone: 'sage' as const },
  { id: 'k2', label: 'Soltá', freq: 293.66, tone: 'sand' as const },
  { id: 'k3', label: 'Calma', freq: 329.63, tone: 'sage' as const },
  { id: 'k4', label: 'Despacio', freq: 392.0, tone: 'sage' as const },
  { id: 'k5', label: 'Aflojá', freq: 440.0, tone: 'sand' as const },
  { id: 'k6', label: 'Acá', freq: 523.25, tone: 'sage' as const },
];

const DICE_PROMPTS = [
  'Soltá los hombros hacia abajo y aflojá la mandíbula.',
  'Tomate un sorbo chico de agua fresca sin apuro.',
  'Apoyá bien los dos pies en el piso y sentí el peso.',
  'Hacé una exhalación larga por la boca, bien suave.',
  'Mirá un punto quieto de la habitación durante unos segundos.',
  'Dejá descansar las manos sobre tus piernas.',
];

const INITIAL_BUBBLES: BubbleItem[] = Array.from({ length: 12 }, (_, idx) => ({
  id: idx + 1,
  popped: false,
  tone: idx % 3 === 0 ? 'sand' : 'sage',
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

function DiceFace({ value, rolling }: { value: number; rolling: boolean }) {
  const activePips = PIP_POSITIONS[value] || PIP_POSITIONS[1];
  return (
    <div
      className={`w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#14191F] border border-[#2A3441] p-3 grid grid-cols-3 grid-rows-3 gap-1.5 place-items-center transition-transform duration-300 ${
        rolling ? 'rotate-12 scale-95 opacity-80' : 'rotate-0 scale-100 opacity-100'
      }`}
    >
      {Array.from({ length: 9 }, (_, i) => {
        const active = activePips.includes(i);
        return (
          <span
            key={i}
            className={`w-2.5 h-2.5 rounded-full transition-opacity ${
              active ? 'bg-[#E6ECEF] opacity-100' : 'opacity-0'
            }`}
          />
        );
      })}
    </div>
  );
}

export function AntiStressGames({ userPlan, onBack, onOpenAccount }: AntiStressGamesProps) {
  const [activeTab, setActiveTab] = useState<GameTab>('keys');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pressedKeyId, setPressedKeyId] = useState<string | null>(null);
  const [lastKeyWord, setLastKeyWord] = useState('Tocá cualquier tecla a tu ritmo');

  // Dice state
  const [dice, setDice] = useState<[number, number]>([3, 5]);
  const [rolling, setRolling] = useState(false);
  const [dicePrompt, setDicePrompt] = useState(DICE_PROMPTS[0]);

  // Bubbles state
  const [bubbles, setBubbles] = useState<BubbleItem[]>(INITIAL_BUBBLES);

  // Ripples (Plus) state
  const [ripples, setRipples] = useState<WaterRipple[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rippleIdRef = useRef(1);

  const playSoftTone = useCallback(
    (freq: number, durationSec = 0.16) => {
      if (!soundEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + durationSec + 0.02);
      } catch {
        // Audio optional
      }
    },
    [soundEnabled]
  );

  const triggerHaptic = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }
  };

  const handlePressKey = (item: (typeof TACTILE_KEYS)[number]) => {
    setPressedKeyId(item.id);
    setLastKeyWord(item.label);
    playSoftTone(item.freq, 0.2);
    triggerHaptic();
    window.setTimeout(() => {
      setPressedKeyId((prev) => (prev === item.id ? null : prev));
    }, 150);
  };

  const handleRollDice = () => {
    if (rolling) return;
    setRolling(true);
    playSoftTone(240, 0.12);
    triggerHaptic();

    window.setTimeout(() => {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const prompt = DICE_PROMPTS[(d1 + d2) % DICE_PROMPTS.length];
      setDice([d1, d2]);
      setDicePrompt(prompt);
      setRolling(false);
      playSoftTone(360, 0.18);
    }, 280);
  };

  const handlePopBubble = (id: number) => {
    setBubbles((prev) => prev.map((b) => (b.id === id ? { ...b, popped: true } : b)));
    playSoftTone(480 + (id % 4) * 45, 0.12);
    triggerHaptic();

    window.setTimeout(() => {
      setBubbles((prev) =>
        prev.map((b) =>
          b.id === id
            ? {
                ...b,
                popped: false,
                tone: Math.random() > 0.35 ? 'sage' : 'sand',
              }
            : b
        )
      );
    }, 1600);
  };

  const handleSpawnRipple = (e: React.PointerEvent<HTMLDivElement>) => {
    if (userPlan !== 'plus') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = rippleIdRef.current++;
    const tone: 'sage' | 'sand' = id % 3 === 0 ? 'sand' : 'sage';

    setRipples((prev) => [...prev.slice(-8), { id, x, y, tone }]);
    playSoftTone(tone === 'sage' ? 330 : 392, 0.3);
    triggerHaptic();

    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 2200);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar of Minigames */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E2630] border border-[#2A3441] text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors inline-flex items-center justify-center cursor-pointer"
            aria-label="Volver al inicio"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#E6ECEF]">
              Necesito bajar un cambio
            </h1>
            <p className="text-xs sm:text-sm text-[#9AA7B2]">
              Sin puntajes, sin reloj y sin apuro
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E2630] border border-[#2A3441] text-xs font-medium text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-4 h-4 text-[#6B9E88]" aria-hidden="true" />
              <span>Sonido suave</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4 text-[#9AA7B2]" aria-hidden="true" />
              <span>Silencio</span>
            </>
          )}
        </button>
      </div>

      {/* Mode Tabs */}
      <div
        role="tablist"
        aria-label="Actividades antiestrés"
        className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#1E2630] border border-[#2A3441]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'keys'}
          onClick={() => setActiveTab('keys')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'keys'
              ? 'bg-[#6B9E88] text-[#14191F]'
              : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
          }`}
        >
          Tecla táctil
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'dice'}
          onClick={() => setActiveTab('dice')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'dice'
              ? 'bg-[#6B9E88] text-[#14191F]'
              : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
          }`}
        >
          Tirar dados
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bubbles'}
          onClick={() => setActiveTab('bubbles')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'bubbles'
              ? 'bg-[#6B9E88] text-[#14191F]'
              : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
          }`}
        >
          Burbujas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ripples'}
          onClick={() => setActiveTab('ripples')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'ripples'
              ? 'bg-[#C89D66] text-[#14191F]'
              : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ondas Plus</span>
        </button>
      </div>

      {/* Active Game Surface */}
      <div className="rounded-3xl bg-[#1E2630] border border-[#2A3441] p-5 sm:p-8">
        {activeTab === 'keys' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#E6ECEF]">
                  Teclas suaves
                </h2>
                <p className="text-sm text-[#9AA7B2] mt-0.5">{lastKeyWord}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {TACTILE_KEYS.map((item) => {
                const isPressed = pressedKeyId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePressKey(item)}
                    className={`min-h-[84px] sm:min-h-[96px] rounded-2xl border px-4 py-4 flex flex-col items-center justify-center gap-1.5 transition-all select-none cursor-pointer ${
                      isPressed
                        ? 'translate-y-1 bg-[#14191F] border-[#6B9E88]'
                        : 'bg-[#14191F] border-[#2A3441] shadow-[0_5px_0_#0D1116] hover:border-[#6B9E88]/60 active:translate-y-1 active:shadow-none'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.tone === 'sand' ? 'bg-[#C89D66]' : 'bg-[#6B9E88]'
                      }`}
                    />
                    <span className="font-display text-sm sm:text-base font-medium text-[#E6ECEF]">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'dice' && (
          <div className="flex flex-col items-center text-center gap-6 py-2">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#E6ECEF]">
                Tirar dados sin apuro
              </h2>
              <p className="text-sm text-[#9AA7B2]">
                Tocá los dados para acompañarte con un gesto chico
              </p>
            </div>

            <button
              type="button"
              onClick={handleRollDice}
              aria-label="Tirar los dados"
              className="flex items-center justify-center gap-4 sm:gap-6 p-4 rounded-3xl hover:bg-[#14191F]/50 transition-colors cursor-pointer"
            >
              <DiceFace value={dice[0]} rolling={rolling} />
              <DiceFace value={dice[1]} rolling={rolling} />
            </button>

            <p className="max-w-md text-sm sm:text-base text-[#E6ECEF] bg-[#14191F] border border-[#2A3441] rounded-2xl px-5 py-4 leading-relaxed">
              {dicePrompt}
            </p>

            <button
              type="button"
              onClick={handleRollDice}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#6B9E88] text-[#14191F] font-medium text-sm hover:bg-[#78AD96] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Dices className="w-4 h-4" aria-hidden="true" />
              <span>Tirar de nuevo</span>
            </button>
          </div>
        )}

        {activeTab === 'bubbles' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#E6ECEF]">
                Burbujas tranquilas
              </h2>
              <p className="text-sm text-[#9AA7B2] mt-0.5">
                Reventalas despacio. Vuelven a aparecer solas cuando necesites.
              </p>
            </div>

            <div className="rounded-2xl bg-[#14191F] border border-[#2A3441] p-5 sm:p-6 grid grid-cols-3 sm:grid-cols-4 gap-4 place-items-center min-h-[260px]">
              {bubbles.map((b) => {
                const sizeClass =
                  b.size === 'lg'
                    ? 'w-16 h-16 sm:w-20 sm:h-20'
                    : b.size === 'md'
                      ? 'w-14 h-14 sm:w-16 sm:h-16'
                      : 'w-12 h-12 sm:w-14 sm:h-14';
                const colorClass =
                  b.tone === 'sand'
                    ? 'bg-[#C89D66]/20 border-[#C89D66]/55 hover:bg-[#C89D66]/30'
                    : 'bg-[#6B9E88]/20 border-[#6B9E88]/55 hover:bg-[#6B9E88]/30';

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
                      className="w-2.5 h-2.5 rounded-full bg-[#E6ECEF]/35 -translate-x-1.5 -translate-y-1.5"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'ripples' && (
          <div className="space-y-5">
            {userPlan !== 'plus' ? (
              <div className="rounded-2xl bg-[#14191F] border border-[#2A3441] p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#C89D66] font-medium">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Actividad extra del Plan Plus</span>
                </div>
                <h2 className="font-display text-lg font-semibold text-[#E6ECEF]">
                  Ondas en el agua
                </h2>
                <p className="text-sm text-[#9AA7B2] leading-relaxed">
                  Un estanque oscuro y calmo donde cada toque dibuja ondas suaves que se disuelven despacio. Activá el Plan Plus o probalo desde Cuenta.
                </p>
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C89D66] text-[#14191F] font-medium text-xs hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                >
                  Ir a Cuenta y Plan Plus
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#E6ECEF]">
                      Ondas en el agua
                    </h2>
                    <p className="text-sm text-[#9AA7B2] mt-0.5">
                      Tocá en cualquier parte de la superficie
                    </p>
                  </div>
                  <Waves className="w-5 h-5 text-[#C89D66]" aria-hidden="true" />
                </div>

                <div
                  onPointerDown={handleSpawnRipple}
                  role="application"
                  aria-label="Superficie interactiva de ondas en el agua"
                  className="relative overflow-hidden rounded-2xl bg-[#14191F] border border-[#2A3441] h-[280px] sm:h-[320px] select-none touch-none cursor-crosshair flex items-center justify-center"
                >
                  {ripples.length === 0 && (
                    <span className="text-xs text-[#9AA7B2]/70 pointer-events-none">
                      Tocá suavemente para crear ondas
                    </span>
                  )}
                  {ripples.map((r) => (
                    <span
                      key={r.id}
                      style={{ left: r.x - 48, top: r.y - 48 }}
                      className={`pointer-events-none absolute w-24 h-24 rounded-full border-2 animate-ripple-fade ${
                        r.tone === 'sand' ? 'border-[#C89D66]/65' : 'border-[#6B9E88]/65'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
