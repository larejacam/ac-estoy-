import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock, Shuffle, Sparkles } from 'lucide-react';
import {
  CALM_CARDS,
  CALM_DECKS,
  fetchOptionalRemoteCalmCards,
  shuffleCalmCards,
} from '../data/calmCards';
import type { CalmCard, CalmDeckId, UserPlan } from '../types/app';

interface CalmCardDeckProps {
  userPlan: UserPlan;
  onOpenAccount: () => void;
}

export function CalmCardDeck({ userPlan, onOpenAccount }: CalmCardDeckProps) {
  const [selectedDeck, setSelectedDeck] = useState<CalmDeckId>('esencial');
  const [extraCards, setExtraCards] = useState<CalmCard[]>([]);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const startXRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    void fetchOptionalRemoteCalmCards().then((remote) => {
      if (active && remote.length > 0) {
        setExtraCards(remote);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const currentDeckMeta =
    CALM_DECKS.find((d) => d.id === selectedDeck) ?? CALM_DECKS[0];

  const visibleCards = useMemo(() => {
    const merged = [...CALM_CARDS, ...extraCards].filter((c) => {
      const cardDeck: CalmDeckId =
        c.deck ?? (c.tier === 'plus' ? 'anclaje' : 'esencial');
      return cardDeck === selectedDeck;
    });
    return shuffleSeed === 0 ? merged : shuffleCalmCards(merged);
  }, [selectedDeck, extraCards, shuffleSeed]);

  const isPlusLocked = currentDeckMeta.tier === 'plus' && userPlan !== 'plus';
  const safeIndex = Math.min(index, Math.max(visibleCards.length - 1, 0));
  const currentCard = visibleCards[safeIndex];

  const handleSelectDeck = (deckId: CalmDeckId) => {
    setSelectedDeck(deckId);
    setIndex(0);
    setDragOffset(0);
  };

  const handleShuffle = () => {
    setShuffleSeed((s) => s + 1);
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
      className="surface-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between gap-5"
    >
      {/* Header & Deck Switcher */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#ECF2F6] text-balance">
              Tarjetas para este momento
            </h2>
            <p className="text-xs sm:text-sm text-[#95A5B5] mt-0.5">
              Deslizá con el dedo o tocá las flechas de abajo para leer otra
            </p>
          </div>

          {!isPlusLocked && (
            <button
              type="button"
              onClick={handleShuffle}
              aria-label="Mezclar tarjetas"
              title="Mezclar orden"
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#11161D] border border-white/[0.08] text-xs font-medium text-[#95A5B5] hover:text-[#ECF2F6] hover:border-[#4EA89E]/50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#4EA89E]" aria-hidden="true" />
              <span>Mezclar</span>
            </button>
          )}
        </div>

        {/* Thematic Decks: Esencial + 3 Plus Decks */}
        <div
          role="tablist"
          aria-label="Mazos temáticos"
          className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-[#11161D] border border-white/[0.08]"
        >
          {CALM_DECKS.map((deck) => {
            const isSelected = selectedDeck === deck.id;
            const isPlusDeck = deck.tier === 'plus';
            return (
              <button
                key={deck.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectDeck(deck.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? isPlusDeck
                      ? 'bg-[#D4A36A] text-[#11161D]'
                      : 'bg-[#4EA89E] text-[#11161D]'
                    : 'text-[#95A5B5] hover:text-[#ECF2F6]'
                }`}
              >
                {isPlusDeck && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                <span>{deck.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Swipeable Card Area */}
      {isPlusLocked ? (
        <div className="surface-inset rounded-2xl p-6 flex flex-col items-start justify-between gap-4 min-h-[240px]">
          <div className="flex items-center gap-2 text-xs text-[#D4A36A] font-medium">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Mazo temático · Plan Plus</span>
          </div>
          <div className="space-y-2">
            <h3 className="font-display text-lg font-semibold text-[#ECF2F6]">
              Mazo {currentDeckMeta.label} ({visibleCards.length} tarjetas)
            </h3>
            <p className="text-sm text-[#95A5B5] leading-relaxed">
              {currentDeckMeta.description}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAccount}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] font-semibold text-xs hover:brightness-105 transition-all cursor-pointer whitespace-nowrap shrink-0"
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
          className="surface-inset rounded-2xl p-5 sm:p-6 min-h-[240px] flex flex-col justify-between gap-5 touch-pan-y select-none cursor-grab active:cursor-grabbing"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs text-[#95A5B5]">
              <span
                className={
                  currentDeckMeta.tier === 'plus'
                    ? 'text-[#D4A36A] font-medium'
                    : 'text-[#4EA89E] font-medium'
                }
              >
                {currentCard?.category}
              </span>
              <span className="tabular-nums">
                {safeIndex + 1} / {visibleCards.length}
              </span>
            </div>

            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#ECF2F6] leading-snug text-balance">
              {currentCard?.title}
            </h3>

            <p className="text-sm sm:text-[15px] text-[#95A5B5] leading-relaxed">
              {currentCard?.body}
            </p>
          </div>

          <div className="pt-3 border-t border-white/[0.08] text-xs sm:text-sm text-[#ECF2F6]/90 leading-relaxed">
            <span className="text-[#D4A36A] font-medium">Para probar ahora: </span>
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
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#11161D] border border-white/[0.08] text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1 flex-wrap justify-center max-w-[190px]" aria-hidden="true">
            {visibleCards.slice(0, 12).map((card, idx) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === safeIndex % 12
                    ? currentDeckMeta.tier === 'plus'
                      ? 'w-5 bg-[#D4A36A]'
                      : 'w-5 bg-[#4EA89E]'
                    : 'w-1.5 bg-white/15 hover:bg-white/30'
                }`}
                aria-label={`Ir a tarjeta ${idx + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Tarjeta siguiente"
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#11161D] border border-white/[0.08] text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Discreet Medical Disclaimer */}
      <p className="text-xs text-[#95A5B5]/85 leading-relaxed pt-2 border-t border-white/[0.07]">
        Esta aplicación te acompaña para tranquilizarte en momentos difíciles. No reemplaza la consulta con tu médico ni el control con tensiómetro.
      </p>
    </section>
  );
}
