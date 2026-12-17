import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Settings2,
  X,
} from 'lucide-react';
import {
  buildDeterministicMedLogId,
  formatDateKey,
  getTodayDateKey,
  parseDateKeyToLocalDate,
} from '../services/medicationService';
import type {
  MedicationDoseStatus,
  MedicationLog,
  MedicationSchedule,
} from '../types/app';
import {
  formatReadableTime,
  MedicationScheduleManager,
} from './MedicationScheduleManager';

interface MedicationCalendarSectionProps {
  schedules: MedicationSchedule[];
  medLogs: MedicationLog[];
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  onSetDoseStatus: (input: {
    medId: string;
    medName: string;
    dateKey: string;
    time: string;
    status: MedicationDoseStatus;
  }) => Promise<void>;
  onSaveSchedule: (input: {
    id?: string;
    name: string;
    times: string[];
    activeDays: number[];
    note?: string;
    enabled: boolean;
  }) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onTestReminder: () => void;
}

const WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

function formatMonthTitle(year: number, month: number): string {
  const raw = new Intl.DateTimeFormat('es-AR', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month, 1));
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function formatReadableDay(dateKey: string): string {
  const date = parseDateKeyToLocalDate(dateKey);
  const raw = new Intl.DateTimeFormat('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function MedicationCalendarSection({
  schedules,
  medLogs,
  selectedDateKey,
  onSelectDateKey,
  onSetDoseStatus,
  onSaveSchedule,
  onDeleteSchedule,
  onTestReminder,
}: MedicationCalendarSectionProps) {
  const initialDate = parseDateKeyToLocalDate(selectedDateKey);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [showConfig, setShowConfig] = useState(false);

  useEffect(() => {
    const parsed = parseDateKeyToLocalDate(selectedDateKey);
    setViewYear(parsed.getFullYear());
    setViewMonth(parsed.getMonth());
  }, [selectedDateKey]);

  const todayKey = getTodayDateKey();

  const logById = useMemo(() => {
    const map = new Map<string, MedicationLog>();
    for (const l of medLogs) {
      map.set(l.id, l);
    }
    return map;
  }, [medLogs]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const mondayOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ dateKey: string; dayNum: number } | null> = [];
    for (let i = 0; i < mondayOffset; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= totalDays; d++) {
      const cellDate = new Date(viewYear, viewMonth, d);
      cells.push({ dateKey: formatDateKey(cellDate), dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const getDosesForDate = (dateKey: string) => {
    const dateObj = parseDateKeyToLocalDate(dateKey);
    const weekday = dateObj.getDay();
    const list: Array<{
      logId: string;
      medId: string;
      medName: string;
      note?: string;
      time: string;
      status: MedicationDoseStatus;
    }> = [];

    for (const med of schedules) {
      if (!med.enabled) continue;
      if (!med.activeDays.includes(weekday)) continue;
      for (const time of med.times) {
        const logId = buildDeterministicMedLogId(dateKey, time, med.id);
        const existing = logById.get(logId);
        list.push({
          logId,
          medId: med.id,
          medName: med.name,
          note: med.note,
          time,
          status: existing?.status ?? 'pending',
        });
      }
    }

    return list.sort((a, b) => {
      const tCmp = a.time.localeCompare(b.time);
      return tCmp !== 0 ? tCmp : a.medName.localeCompare(b.medName, 'es');
    });
  };

  const selectedDayDoses = getDosesForDate(selectedDateKey);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onSelectDateKey(formatDateKey(now));
  };

  return (
    <div className="space-y-6">
      {/* 1. PRIMERO LO MÁS IMPORTANTE PARA GENTE GRANDE: LAS TOMAS DEL DÍA EN GRANDE */}
      <div className="surface-inset rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#ECF2F6]">
              {selectedDateKey === todayKey
                ? 'Tus pastillas de hoy'
                : formatReadableDay(selectedDateKey)}
            </h3>
            <p className="text-xs sm:text-sm text-[#95A5B5] mt-0.5">
              {selectedDateKey === todayKey
                ? formatReadableDay(selectedDateKey)
                : 'Tomas ordenadas por horario'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedDateKey !== todayKey && (
              <button
                type="button"
                onClick={handleGoToday}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4EA89E]/20 border border-[#4EA89E]/55 text-xs sm:text-sm font-medium text-[#ECF2F6] cursor-pointer"
              >
                Volver a hoy
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowConfig((v) => !v)}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                showConfig
                  ? 'bg-[#4EA89E] border-[#4EA89E] text-[#11161D] font-semibold'
                  : 'bg-[#19222D] border-white/[0.12] text-[#ECF2F6] hover:border-[#4EA89E]/60'
              }`}
            >
              <Settings2 className="w-4 h-4" aria-hidden="true" />
              <span>{showConfig ? 'Listo, cerrar' : 'Agregar o cambiar pastillas'}</span>
            </button>
          </div>
        </div>

        {/* Leyenda clara verde / rojo */}
        {schedules.length > 0 && (
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm">
            <span className="text-emerald-400 font-medium">● En verde: Ya la tomé</span>
            <span className="text-[#F07A7A] font-medium">● En rojo: No la tomé / falta</span>
          </div>
        )}

        {schedules.length === 0 ? (
          <div className="rounded-2xl bg-[#19222D]/80 border border-white/[0.08] p-6 text-center space-y-3">
            <p className="text-base font-medium text-[#ECF2F6]">
              Todavía no anotaste ninguna pastilla.
            </p>
            <p className="text-sm text-[#95A5B5] leading-relaxed max-w-md mx-auto">
              Tocá el botón verde para elegir el nombre y si la tomás a la mañana, mediodía, tarde o noche. Es muy rápido.
            </p>
            {!showConfig && (
              <button
                type="button"
                onClick={() => setShowConfig(true)}
                className="min-h-[50px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-semibold text-base inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>Agregar mi primera pastilla</span>
              </button>
            )}
          </div>
        ) : selectedDayDoses.length === 0 ? (
          <p className="text-sm sm:text-base text-[#95A5B5] py-4 text-center">
            Para este día no tenés pastillas anotadas.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
            {selectedDayDoses.map((dose) => {
              const isTaken = dose.status === 'taken';
              // Verde para "Ya la tomé"; rojo para "No la tomé" o pendientes
              const statusColorClass = isTaken ? 'text-emerald-400' : 'text-[#F07A7A]';

              return (
                <div
                  key={dose.logId}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums ${statusColorClass}`}
                      >
                        <Clock className="w-4 h-4" aria-hidden="true" />
                        {formatReadableTime(dose.time)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className={`font-display text-lg font-semibold ${statusColorClass}`}>
                        {dose.medName}
                      </span>
                      <span className={`text-sm font-medium ${statusColorClass}`}>
                        —{' '}
                        {isTaken
                          ? 'Ya la tomé'
                          : dose.status === 'missed'
                            ? 'No la tomé'
                            : 'Falta tomar'}
                      </span>
                    </div>

                    {dose.note && (
                      <p className="text-xs sm:text-sm text-[#95A5B5]">{dose.note}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void onSetDoseStatus({
                          medId: dose.medId,
                          medName: dose.medName,
                          dateKey: selectedDateKey,
                          time: dose.time,
                          status: 'taken',
                        })
                      }
                      className={`min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                        isTaken
                          ? 'bg-emerald-500/25 border-2 border-emerald-400 text-emerald-300'
                          : 'bg-[#19222D] border border-white/[0.15] text-[#ECF2F6] hover:border-emerald-400/70'
                      }`}
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Ya la tomé</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void onSetDoseStatus({
                          medId: dose.medId,
                          medName: dose.medName,
                          dateKey: selectedDateKey,
                          time: dose.time,
                          status: 'missed',
                        })
                      }
                      className={`min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                        dose.status === 'missed'
                          ? 'bg-[#F07A7A]/25 border-2 border-[#F07A7A] text-[#F7A3A3]'
                          : 'bg-[#19222D] border border-white/[0.15] text-[#95A5B5] hover:text-[#F07A7A] hover:border-[#F07A7A]/70'
                      }`}
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                      <span>No la tomé</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. CONFIGURACIÓN SIMPLE DESPLEGABLE */}
      {showConfig && (
        <MedicationScheduleManager
          schedules={schedules}
          onSaveSchedule={onSaveSchedule}
          onDeleteSchedule={onDeleteSchedule}
          onTestReminder={onTestReminder}
        />
      )}

      {/* 3. CALENDARIO PARA REVISAR OTROS DÍAS */}
      <div className="surface-inset rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#4EA89E]">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>Revisar otros días</span>
            </div>
            <h3 className="font-display text-base sm:text-lg font-semibold text-[#ECF2F6]">
              {formatMonthTitle(viewYear, viewMonth)}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleGoToday}
              className="min-h-[40px] px-3 rounded-xl bg-[#19222D] border border-white/[0.1] text-xs sm:text-sm text-[#4EA89E] hover:border-[#4EA89E]/60 cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Mes anterior"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#19222D] border border-white/[0.1] text-[#ECF2F6] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Mes siguiente"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#19222D] border border-white/[0.1] text-[#ECF2F6] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#95A5B5]">
          Tocá cualquier número del calendario para ver si tomaste tus pastillas ese día.
        </p>

        <div className="grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_HEADERS.map((h) => (
            <span key={h} className="text-xs font-medium text-[#95A5B5] py-1">
              {h}
            </span>
          ))}

          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} className="h-12" />;
            }

            const doses = getDosesForDate(cell.dateKey);
            const hasTaken = doses.some((d) => d.status === 'taken');
            const hasMissedOrPendingPast = doses.some(
              (d) =>
                d.status === 'missed' ||
                (d.status === 'pending' && cell.dateKey <= todayKey)
            );
            const isSelected = cell.dateKey === selectedDateKey;
            const isToday = cell.dateKey === todayKey;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => onSelectDateKey(cell.dateKey)}
                className={`h-12 rounded-xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-[#4EA89E]/25 border-2 border-[#4EA89E] text-[#ECF2F6] font-semibold'
                    : isToday
                      ? 'bg-[#19222D] border border-[#D4A36A]/65 text-[#ECF2F6] font-medium'
                      : 'hover:bg-[#19222D]/70 text-[#95A5B5]'
                }`}
              >
                <span className="text-sm leading-none">{cell.dayNum}</span>
                {doses.length > 0 && (
                  <span className="flex items-center gap-1">
                    {hasTaken && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    )}
                    {hasMissedOrPendingPast && (
                      <span className="w-2 h-2 rounded-full bg-[#F07A7A]" />
                    )}
                    {!hasTaken && !hasMissedOrPendingPast && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#95A5B5]/50" />
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
