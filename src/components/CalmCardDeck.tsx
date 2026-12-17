import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Sparkles } from 'lucide-react';
import { CALM_CARDS } from '../data/calmCards';
import type { UserPlan } from '../types/app';

interface CalmCardDeckProps {
  userPlan: UserPlan;
  onOpenAccount: () => void;
}

export function CalmCardDeck({ userPlan, onOpenAccount }: CalmCardDeckProps) {
  const [deckTier, setDeckTier] = useState<'free' | 'plus'>('free');
  const [index, setIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const startXRef = useRef<number | null>(null);

  const visibleCards = CALM_CARDS.filter((c) => c.tier === deckTier);
  const isPlusLocked = deckTier === 'plus' && userPlan !== 'plus';
  const safeIndex = Math.min(index, Math.max(visibleCards.length - 1, 0));
  const currentCard = visibleCards[safeIndex];

  const handleSelectDeck = (tier: 'free' | 'plus') => {
    setDeckTier(tier);
    setIndex(0);
    setDragOffset(0);
  };

  const goPrev = () => {
    setIndex((prev) => (prev === 0 ? visibleCards.length - 1 : prev - 1));
  };

  const goNext = () => {
    setIndex((prev) => (prev === visibleCards.length - 1 ? 0 : prev + 1));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPlusLocked) return;
    startXRef.current = e.clientX;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (startXRef.current === null || isPlusLocked) return;
    const delta = e.clientX - startXRef.current;
    setDragOffset(Math.max(-90, Math.min(90, delta)));
  };

  const handlePointerEnd = () => {
    if (startXRef.current === null) return;
    if (dragOffset <= -45) {
      goNext();
    } else if (dragOffset >= 45) {
      goPrev();
    }
    startXRef.current = null;
    setDragOffset(0);
  };

  return (
    <section
      aria-label="Tarjetas para bajar la ansiedad"
      className="rounded-3xl bg-[#1E2630] border border-[#2A3441] p-5 sm:p-7 flex flex-col justify-between gap-5"
    >
      {/* Header & Deck Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#E6ECEF] text-balance">
            Tarjetas para este momento
          </h2>
          <p className="text-xs text-[#9AA7B2] mt-0.5">
            Deslizá o tocá las flechas a tu ritmo
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Mazos de tarjetas"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#14191F] border border-[#2A3441]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={deckTier === 'free'}
            onClick={() => handleSelectDeck('free')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              deckTier === 'free'
                ? 'bg-[#6B9E88] text-[#14191F]'
                : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
            }`}
          >
            Esencial
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={deckTier === 'plus'}
            onClick={() => handleSelectDeck('plus')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              deckTier === 'plus'
                ? 'bg-[#C89D66] text-[#14191F]'
                : 'text-[#9AA7B2] hover:text-[#E6ECEF]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mazo Plus</span>
          </button>
        </div>
      </div>

      {/* Swipeable Card Area */}
      {isPlusLocked ? (
        <div className="rounded-2xl bg-[#14191F] border border-[#2A3441] p-6 flex flex-col items-start justify-between gap-4 min-h-[230px]">
          <div className="flex items-center gap-2 text-xs text-[#C89D66] font-medium">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Contenido del Plan Plus</span>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-[#E6ECEF]">
              Mazo Calma Profunda (6 tarjetas extra)
            </h3>
            <p className="text-sm text-[#9AA7B2] leading-relaxed">
              Incluye guías breves para despertares de madrugada, tensión muscular, anclaje sensorial y recuperación después de un susto.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAccount}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C89D66] text-[#14191F] font-medium text-xs hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            Ver Plan Plus en Cuenta
          </button>
        </div>
      ) : (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{
            transform: `translateX(${dragOffset}px)`,
            transition: dragOffset === 0 ? 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none',
          }}
          className="rounded-2xl bg-[#14191F] border border-[#2A3441] p-5 sm:p-6 min-h-[230px] flex flex-col justify-between gap-5 touch-pan-y select-none cursor-grab active:cursor-grabbing"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[#9AA7B2]">
              <span className={deckTier === 'plus' ? 'text-[#C89D66]' : 'text-[#6B9E88]'}>
                {currentCard?.category}
              </span>
              <span className="tabular-nums">
                {safeIndex + 1} / {visibleCards.length}
              </span>
            </div>

            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#E6ECEF] leading-snug text-balance">
              {currentCard?.title}
            </h3>

            <p className="text-sm sm:text-[15px] text-[#9AA7B2] leading-relaxed">
              {currentCard?.body}
            </p>
          </div>

          <div className="pt-3 border-t border-[#2A3441] text-xs sm:text-sm text-[#E6ECEF]/90 leading-relaxed">
            <span className="text-[#C89D66] font-medium">Para probar ahora: </span>
            {currentCard?.anchorTip}
          </div>
        </div>
      )}

      {/* Navigation Arrows & Clean Progress Indicators */}
      {!isPlusLocked && (
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Tarjeta anterior"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#14191F] border border-[#2A3441] text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1.5" aria-hidden="true">
            {visibleCards.map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === safeIndex
                    ? deckTier === 'plus'
                      ? 'w-6 bg-[#C89D66]'
                      : 'w-6 bg-[#6B9E88]'
                    : 'w-1.5 bg-[#2A3441] hover:bg-[#9AA7B2]/60'
                }`}
                aria-label={`Ir a tarjeta ${idx + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Tarjeta siguiente"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#14191F] border border-[#2A3441] text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Discreet Medical Disclaimer */}
      <p className="text-xs text-[#9AA7B2]/85 leading-relaxed pt-1 border-t border-[#2A3441]/70">
        Esta app acompaña para bajar un cambio en momentos de estrés. No reemplaza la atención médica ni el control habitual con tensiómetro.
      </p>
    </section>
  );
}
