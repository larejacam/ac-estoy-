import { useState } from 'react';
import { Bell, BellRing, Check, Clock, Pill, Plus, Trash2, Volume2 } from 'lucide-react';
import {
  getWebNotificationPermission,
  isCapacitorNativeNotificationsAvailable,
  requestMedicationNotificationPermission,
} from '../services/medicationNotificationService';
import type { MedicationSchedule } from '../types/app';

interface MedicationScheduleManagerProps {
  schedules: MedicationSchedule[];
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

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];

const WEEK_DAYS = [
  { id: 1, label: 'Lun' },
  { id: 2, label: 'Mar' },
  { id: 3, label: 'Mié' },
  { id: 4, label: 'Jue' },
  { id: 5, label: 'Vie' },
  { id: 6, label: 'Sáb' },
  { id: 0, label: 'Dom' },
];

const PRESET_MOMENTS = [
  { label: 'Mañana', time: '08:00' },
  { label: 'Mediodía', time: '12:30' },
  { label: 'Tarde', time: '17:00' },
  { label: 'Noche', time: '21:00' },
];

const QUICK_NOTES = ['Con comida', 'En ayunas', 'Con un vaso de agua'];

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];

export function formatReadableTime(time: string): string {
  if (time === '08:00') return '08:00 (Mañana)';
  if (time === '12:30') return '12:30 (Mediodía)';
  if (time === '17:00') return '17:00 (Tarde)';
  if (time === '21:00') return '21:00 (Noche)';
  return time;
}

export function MedicationScheduleManager({
  schedules,
  onSaveSchedule,
  onDeleteSchedule,
  onTestReminder,
}: MedicationScheduleManagerProps) {
  const [name, setName] = useState('');
  const [times, setTimes] = useState<string[]>(['08:00']);
  const [showCustomHour, setShowCustomHour] = useState(false);
  const [customHour, setCustomHour] = useState('09');
  const [customMinute, setCustomMinute] = useState('00');
  const [everyDay, setEveryDay] = useState(true);
  const [activeDays, setActiveDays] = useState<number[]>(ALL_DAYS);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permState, setPermState] = useState<string>(() =>
    isCapacitorNativeNotificationsAvailable()
      ? 'native'
      : getWebNotificationPermission()
  );

  const handleTogglePresetTime = (time: string) => {
    setError(null);
    setTimes((prev) => {
      if (prev.includes(time)) {
        if (prev.length <= 1) return prev;
        return prev.filter((t) => t !== time);
      }
      if (prev.length >= 8) {
        setError('Podés elegir hasta 8 horarios para una misma pastilla.');
        return prev;
      }
      return [...prev, time].sort();
    });
  };

  const handleAddCustomTime = () => {
    const candidate = `${customHour}:${customMinute}`;
    setError(null);
    if (times.includes(candidate)) return;
    if (times.length >= 8) {
      setError('Podés elegir hasta 8 horarios para una misma pastilla.');
      return;
    }
    setTimes((prev) => [...prev, candidate].sort());
  };

  const handleRemoveTime = (target: string) => {
    if (times.length <= 1) return;
    setTimes((prev) => prev.filter((t) => t !== target));
  };

  const handleToggleDay = (dayId: number) => {
    setActiveDays((prev) => {
      if (prev.includes(dayId)) {
        if (prev.length <= 1) return prev;
        return prev.filter((d) => d !== dayId);
      }
      return [...prev, dayId];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Escribí primero el nombre de la pastilla (por ejemplo: Presión o Enalapril).');
      return;
    }

    setSaving(true);
    try {
      await onSaveSchedule({
        name: cleanName,
        times,
        activeDays: everyDay ? ALL_DAYS : activeDays,
        note: note.trim() || undefined,
        enabled: true,
      });
      setName('');
      setNote('');
      setTimes(['08:00']);
      setEveryDay(true);
      setActiveDays(ALL_DAYS);
      setShowCustomHour(false);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No pudimos guardar esta pastilla.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRequestNotifications = async () => {
    const result = await requestMedicationNotificationPermission();
    setPermState(result);
  };

  return (
    <div className="space-y-5">
      {/* Avisos claros en el teléfono */}
      <div className="surface-inset rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 max-w-lg">
          <div className="flex items-center gap-2 text-sm font-medium text-[#4EA89E]">
            <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Avisos con campanita suave</span>
          </div>
          <p className="text-xs sm:text-sm text-[#95A5B5] leading-relaxed">
            {permState === 'granted' || permState === 'native'
              ? 'Los avisos están activados. Cuando llegue la hora te mostramos un cartel grande y suena una campanita suave.'
              : 'Tocá "Activar avisos" para que el teléfono te avise a la hora de cada pastilla.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {permState !== 'granted' && (
            <button
              type="button"
              onClick={() => void handleRequestNotifications()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4EA89E]/20 border border-[#4EA89E]/55 text-xs sm:text-sm font-medium text-[#ECF2F6] hover:bg-[#4EA89E]/30 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
              <span>Activar avisos</span>
            </button>
          )}

          <button
            type="button"
            onClick={onTestReminder}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#19222D] border border-white/[0.1] text-xs sm:text-sm font-medium text-[#ECF2F6] hover:border-[#D4A36A]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Volume2 className="w-4 h-4 text-[#D4A36A]" aria-hidden="true" />
            <span>Probar aviso</span>
          </button>
        </div>
      </div>

      {/* Formulario simple en pasos claros para tercera edad */}
      <form onSubmit={handleSubmit} className="surface-inset rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 text-base font-semibold text-[#ECF2F6]">
          <Pill className="w-5 h-5 text-[#4EA89E]" aria-hidden="true" />
          <span>Agregar una pastilla nueva</span>
        </div>

        {/* Paso 1: Nombre */}
        <label className="space-y-2 block">
          <span className="text-sm font-medium text-[#ECF2F6] block">
            1. ¿Qué pastilla es?
          </span>
          <input
            type="text"
            maxLength={80}
            placeholder="Ej. Pastilla de la presión, Metformina, Aspirina"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[50px] px-4 rounded-xl bg-[#11161D] border border-white/[0.15] text-base text-[#ECF2F6] placeholder:text-[#95A5B5]/55 focus:outline-none focus:border-[#4EA89E]"
          />
        </label>

        {/* Paso 2: Momentos del día con botones grandes (sin pelear con relojitos chicos) */}
        <div className="space-y-3">
          <span className="text-sm font-medium text-[#ECF2F6] block">
            2. ¿En qué momento la tomás? (Tocá uno o varios)
          </span>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PRESET_MOMENTS.map((moment) => {
              const selected = times.includes(moment.time);
              return (
                <button
                  key={moment.time}
                  type="button"
                  onClick={() => handleTogglePresetTime(moment.time)}
                  aria-pressed={selected}
                  className={`min-h-[54px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-center ${
                    selected
                      ? 'bg-[#4EA89E] border-[#4EA89E] text-[#11161D] font-semibold'
                      : 'bg-[#11161D] border-white/[0.12] text-[#ECF2F6] hover:border-[#4EA89E]/55'
                  }`}
                >
                  <span className="text-sm leading-tight">{moment.label}</span>
                  <span
                    className={`text-xs tabular-nums mt-0.5 ${
                      selected ? 'text-[#11161D]/80' : 'text-[#95A5B5]'
                    }`}
                  >
                    {moment.time} hs
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowCustomHour((v) => !v)}
            className="text-xs sm:text-sm text-[#4EA89E] hover:underline inline-flex items-center gap-1.5 cursor-pointer py-1"
          >
            <Clock className="w-4 h-4" aria-hidden="true" />
            <span>
              {showCustomHour ? 'Ocultar otra hora' : 'Elegir otra hora exacta'}
            </span>
          </button>

          {showCustomHour && (
            <div className="p-3.5 rounded-xl bg-[#19222D] border border-white/[0.08] flex flex-wrap items-center gap-2.5">
              <span className="text-xs sm:text-sm text-[#95A5B5]">Hora:</span>
              <select
                aria-label="Hora"
                value={customHour}
                onChange={(e) => setCustomHour(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl bg-[#11161D] border border-white/[0.15] text-sm text-[#ECF2F6] tabular-nums"
              >
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h} hs
                  </option>
                ))}
              </select>

              <select
                aria-label="Minutos"
                value={customMinute}
                onChange={(e) => setCustomMinute(e.target.value)}
                className="min-h-[44px] px-3 rounded-xl bg-[#11161D] border border-white/[0.15] text-sm text-[#ECF2F6] tabular-nums"
              >
                {MINUTES.map((m) => (
                  <option key={m} value={m}>
                    :{m}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAddCustomTime}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4EA89E]/20 border border-[#4EA89E]/55 text-xs sm:text-sm font-medium text-[#ECF2F6] hover:bg-[#4EA89E]/30 cursor-pointer"
              >
                Sumar horario
              </button>
            </div>
          )}

          {/* Horarios elegidos */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#95A5B5]">Horarios elegidos:</span>
            {times.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleRemoveTime(t)}
                title={times.length > 1 ? 'Tocar para quitar' : 'Debe quedar al menos un horario'}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-[#4EA89E]/15 border border-[#4EA89E]/45 text-xs sm:text-sm font-medium text-[#ECF2F6] tabular-nums inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{formatReadableTime(t)}</span>
                {times.length > 1 && <span className="text-[#95A5B5]">×</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Paso 3: Días */}
        <div className="space-y-3">
          <span className="text-sm font-medium text-[#ECF2F6] block">
            3. ¿Qué días la tomás?
          </span>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEveryDay(true);
                setActiveDays(ALL_DAYS);
              }}
              className={`min-h-[46px] px-4 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                everyDay
                  ? 'bg-[#4EA89E] border-[#4EA89E] text-[#11161D] font-semibold'
                  : 'bg-[#11161D] border-white/[0.12] text-[#ECF2F6]'
              }`}
            >
              Todos los días
            </button>
            <button
              type="button"
              onClick={() => setEveryDay(false)}
              className={`min-h-[46px] px-4 py-2 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                !everyDay
                  ? 'bg-[#4EA89E] border-[#4EA89E] text-[#11161D] font-semibold'
                  : 'bg-[#11161D] border-white/[0.12] text-[#ECF2F6]'
              }`}
            >
              Solo algunos días
            </button>
          </div>

          {!everyDay && (
            <div className="flex flex-wrap gap-2 pt-1">
              {WEEK_DAYS.map((day) => {
                const selected = activeDays.includes(day.id);
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => handleToggleDay(day.id)}
                    aria-pressed={selected}
                    className={`min-h-[44px] px-3.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#4EA89E] text-[#11161D] font-semibold'
                        : 'bg-[#11161D] border border-white/[0.12] text-[#95A5B5]'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Paso 4: Nota opcional muy simple */}
        <div className="space-y-2">
          <span className="text-sm font-medium text-[#ECF2F6] block">
            4. Recordatorio breve (opcional)
          </span>
          <div className="flex flex-wrap gap-2">
            {QUICK_NOTES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setNote((prev) => (prev === item ? '' : item))}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs sm:text-sm cursor-pointer transition-colors ${
                  note === item
                    ? 'bg-[#D4A36A]/20 border-[#D4A36A]/70 text-[#ECF2F6]'
                    : 'bg-[#11161D] border-white/[0.1] text-[#95A5B5]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
          <input
            type="text"
            maxLength={120}
            placeholder="O escribí tu nota: ej. media pastilla con el desayuno"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full min-h-[46px] px-4 rounded-xl bg-[#11161D] border border-white/[0.12] text-sm text-[#ECF2F6] placeholder:text-[#95A5B5]/55 focus:outline-none focus:border-[#4EA89E]"
          />
        </div>

        {error && (
          <p className="text-sm text-[#D4A36A] bg-[#19222D] border border-[#D4A36A]/45 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        {savedNotice && (
          <p className="text-sm text-emerald-300 bg-emerald-500/15 border border-emerald-400/50 rounded-xl px-4 py-3 flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>¡Listo! Guardamos tu pastilla. Ya aparece arriba en Tus pastillas de hoy.</span>
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto min-h-[52px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-semibold text-base hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-5 h-5" aria-hidden="true" />
          <span>{saving ? 'Guardando...' : 'Guardar pastilla'}</span>
        </button>
      </form>

      {/* Lista de pastillas ya guardadas */}
      {schedules.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-[#ECF2F6]">
            Tus pastillas guardadas ({schedules.length})
          </h3>
          <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
            {schedules.map((med) => {
              const isAllDays = med.activeDays.length >= 7;
              return (
                <div
                  key={med.id}
                  className="py-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-semibold text-base ${
                          med.enabled ? 'text-[#ECF2F6]' : 'text-[#95A5B5] line-through'
                        }`}
                      >
                        {med.name}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#4EA89E] tabular-nums">
                      {med.times.map(formatReadableTime).join(' · ')}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#95A5B5]">
                      <span>
                        {isAllDays
                          ? 'Todos los días'
                          : WEEK_DAYS.filter((d) => med.activeDays.includes(d.id))
                              .map((d) => d.label)
                              .join(', ')}
                      </span>
                      {med.note && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#D4A36A]">{med.note}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void onSaveSchedule({
                          id: med.id,
                          name: med.name,
                          times: med.times,
                          activeDays: med.activeDays,
                          note: med.note,
                          enabled: !med.enabled,
                        })
                      }
                      className="min-h-[42px] px-3.5 rounded-xl bg-[#11161D] border border-white/[0.12] text-xs sm:text-sm text-[#ECF2F6] hover:border-[#4EA89E]/60 cursor-pointer"
                    >
                      {med.enabled ? 'Pausar' : 'Activar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteSchedule(med.id)}
                      aria-label={`Borrar ${med.name}`}
                      className="min-h-[42px] min-w-[42px] rounded-xl bg-[#11161D] border border-white/[0.12] text-[#95A5B5] hover:text-[#F07A7A] inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-xs sm:text-sm text-[#95A5B5]/85 leading-relaxed">
        Seguí siempre la indicación de tu médico respecto a dosis, horarios y cambios en tu medicación.
      </p>
    </div>
  );
}
