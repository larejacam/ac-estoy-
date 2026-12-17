import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Layers,
  Sparkles,
  Waves,
  Wind,
} from 'lucide-react';
import type { AppUser } from '../types/app';

interface PlanPlusViewProps {
  user: AppUser | null;
  onOpenGames: () => void;
  onOpenAccount: () => void;
  onBack: () => void;
}

const PLUS_BENEFITS = [
  {
    icon: Layers,
    title: '3 mazos temáticos (18 tarjetas extra)',
    description:
      'Mazos separados para Noche y descanso, Pánico y presión, y Anclaje rápido, pensados para el momento exacto en que los necesitás.',
  },
  {
    icon: Wind,
    title: 'Suspiro largo y elección de sonido natural',
    description:
      'Sumá una exhalación más profunda sincronizada al ritmo calmo y elegí directo entre Viento suave, Lluvia serena o Agua tranquila.',
  },
  {
    icon: Waves,
    title: 'Agua y Estrellas para distraerse',
    description:
      'Dos actividades extra dentro de Bajar un cambio: ondas suaves en un estanque oscuro y unión de estrellas con sonidos tranquilos.',
  },
  {
    icon: Activity,
    title: 'Promedios y resumen para tu médico',
    description:
      'En Mis remedios y controles ves el promedio de tus últimas mediciones y podés copiar un resumen ordenado para llevarle a tu médico.',
  },
];

export function PlanPlusView({
  user,
  onOpenGames,
  onOpenAccount,
  onBack,
}: PlanPlusViewProps) {
  const isPlus = user?.plan === 'plus';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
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
            Plan Plus
          </h1>
          <p className="text-xs sm:text-sm text-[#95A5B5]">
            Acompañamiento extendido sin publicidades ni presión
          </p>
        </div>
      </div>

      {/* Status Card */}
      <section className="surface-card rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4A36A]">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>
              {isPlus ? 'Tu cuenta ya tiene Plan Plus activo' : 'Versión actual: Plan Gratis'}
            </span>
          </div>
          {user && <span className="text-xs text-[#95A5B5]">{user.email}</span>}
        </div>

        <h2 className="font-display text-xl font-semibold text-[#ECF2F6]">
          Más herramientas para bajar un cambio cuando el día pesa
        </h2>
        <p className="text-sm text-[#95A5B5] leading-relaxed">
          La versión gratuita incluye toda la guía de respiración, latido calmo, mazo esencial, seguimiento diario y actividades base. Plan Plus suma recursos temáticos y detalle extendido sin llenar el inicio de avisos.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {isPlus ? (
            <button
              type="button"
              onClick={onOpenGames}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <Waves className="w-4 h-4" aria-hidden="true" />
              <span>Abrir actividades Plus</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccount}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Gestionar o probar en Cuenta</span>
            </button>
          )}
        </div>
      </section>

      {/* Benefits List */}
      <section className="surface-card rounded-3xl p-6 sm:p-7 space-y-4">
        <h3 className="font-display text-base font-semibold text-[#ECF2F6]">
          Qué incluye Plan Plus
        </h3>

        <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
          {PLUS_BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="py-4 flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-[#11161D] border border-white/[0.08] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#D4A36A]" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-[#ECF2F6]">{item.title}</h4>
                    {isPlus && (
                      <CheckCircle2 className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#95A5B5] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
