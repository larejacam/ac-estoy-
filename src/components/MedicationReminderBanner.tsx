import { Bell, Check, Clock, X } from 'lucide-react';
import type { MedicationReminderAlert } from '../types/app';

interface MedicationReminderBannerProps {
  alert: MedicationReminderAlert;
  onOpenTodayCalendar: (dateKey: string) => void;
  onMarkTaken: (alert: MedicationReminderAlert) => void;
  onMarkMissed: (alert: MedicationReminderAlert) => void;
  onSnooze: (alert: MedicationReminderAlert) => void;
  onDismiss: () => void;
}

export function MedicationReminderBanner({
  alert,
  onOpenTodayCalendar,
  onMarkTaken,
  onMarkMissed,
  onSnooze,
  onDismiss,
}: MedicationReminderBannerProps) {
  return (
    <aside
      role="alert"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-5 right-3 left-3 sm:left-auto sm:w-[440px] z-50 surface-card rounded-2xl border-2 border-[#4EA89E]/65 p-4 sm:p-5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] space-y-3.5"
    >
      <div className="flex items-start justify-between gap-2.5">
        <button
          type="button"
          onClick={() => onOpenTodayCalendar(alert.dateKey)}
          className="flex-1 text-left space-y-1.5 cursor-pointer group"
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#4EA89E]">
            <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Hora de tu pastilla: {alert.medName} · {alert.time}
              {alert.note ? ` (${alert.note})` : ''}
            </span>
          </div>
          <p className="text-sm sm:text-base text-[#ECF2F6] leading-snug group-hover:text-[#4EA89E] transition-colors">
            {alert.message}
          </p>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar recordatorio"
          className="min-h-[40px] min-w-[40px] rounded-xl bg-[#11161D] border border-white/[0.12] text-[#95A5B5] hover:text-[#ECF2F6] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onMarkTaken(alert)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/70 text-xs sm:text-sm font-semibold text-emerald-300 hover:bg-emerald-500/30 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>Ya la tomé</span>
        </button>

        <button
          type="button"
          onClick={() => onMarkMissed(alert)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F07A7A]/15 border border-[#F07A7A]/65 text-xs sm:text-sm font-semibold text-[#F7A3A3] hover:bg-[#F07A7A]/25 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span>No la tomé</span>
        </button>

        <button
          type="button"
          onClick={() => onSnooze(alert)}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#11161D] border border-white/[0.12] text-xs sm:text-sm font-medium text-[#95A5B5] hover:text-[#ECF2F6] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Clock className="w-4 h-4" aria-hidden="true" />
          <span>En 10 min</span>
        </button>
      </div>

      <p className="text-xs text-[#95A5B5]/85 leading-snug">
        Tocá el mensaje para abrir tus pastillas de hoy · Seguí siempre la indicación de tu médico.
      </p>
    </aside>
  );
}
