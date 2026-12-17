import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Droplets,
  Pill,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  addHealthLog,
  getLocalHealthLogs,
  loadHealthLogs,
  removeHealthLog,
} from '../services/healthLogService';
import type {
  AppUser,
  HealthLog,
  MedicationDoseStatus,
  MedicationLog,
  MedicationSchedule,
  TrackerTab,
} from '../types/app';
import { MedicationCalendarSection } from './MedicationCalendarSection';

interface HealthTrackerViewProps {
  user: AppUser | null;
  demoMode: boolean;
  activeTab: TrackerTab;
  onChangeTab: (tab: TrackerTab) => void;
  selectedMedDateKey: string;
  onSelectMedDateKey: (dateKey: string) => void;
  schedules: MedicationSchedule[];
  medLogs: MedicationLog[];
  onSaveSchedule: (input: {
    id?: string;
    name: string;
    times: string[];
    activeDays: number[];
    note?: string;
    enabled: boolean;
  }) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onSetDoseStatus: (input: {
    medId: string;
    medName: string;
    dateKey: string;
    time: string;
    status: MedicationDoseStatus;
  }) => Promise<void>;
  onTestReminder: () => void;
  onBack: () => void;
}

const BP_CONTEXTS = [
  'En reposo',
  'Después de caminar',
  'Con nervios',
  'Al despertar',
  'Otro',
];

const GLUCOSE_CONTEXTS = [
  'Ayunas',
  'Antes de comer',
  '2h después de comer',
  'Antes de dormir',
  'Otro',
];

type DayChoice = 'today' | 'yesterday' | 'custom';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

const HOURS = Array.from({ length: 24 }, (_, i) => pad2(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => pad2(i));

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toLocalDateKey(d);
}

function buildRecordedAtIso(
  dayChoice: DayChoice,
  customDateKey: string,
  hour: string,
  minute: string
): string | null {
  const dateKey =
    dayChoice === 'today'
      ? toLocalDateKey(new Date())
      : dayChoice === 'yesterday'
        ? getYesterdayDateKey()
        : customDateKey;

  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3) return null;
  const [year, month, day] = parts;
  const h = Number(hour);
  const m = Number(minute);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    !Number.isInteger(h) ||
    !Number.isInteger(m)
  ) {
    return null;
  }

  const composed = new Date(year, month - 1, day, h, m, 0, 0);
  if (
    Number.isNaN(composed.getTime()) ||
    composed.getFullYear() !== year ||
    composed.getMonth() !== month - 1 ||
    composed.getDate() !== day
  ) {
    return null;
  }

  return composed.toISOString();
}

function formatMeasurePreview(
  dayChoice: DayChoice,
  customDateKey: string,
  hour: string,
  minute: string
): string {
  const timePart = `${hour}:${minute} hs`;
  if (dayChoice === 'today') return `Hoy · ${timePart}`;
  if (dayChoice === 'yesterday') return `Ayer · ${timePart}`;
  const parts = customDateKey.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]} · ${timePart}`;
  }
  return timePart;
}

function formatDateTime(iso: string): string {
  try {
    const formatted = new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
    return `${formatted} hs`;
  } catch {
    return iso;
  }
}

function toFriendlyTrackerError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.startsWith('{') && raw.includes('Missing or insufficient permissions')) {
    return 'No se pudo sincronizar con la nube todavía, pero tus registros locales siguen guardados en este dispositivo.';
  }
  return raw || 'No pudimos cargar tu historial diario.';
}

export function HealthTrackerView({
  user,
  demoMode,
  activeTab,
  onChangeTab,
  selectedMedDateKey,
  onSelectMedDateKey,
  schedules,
  medLogs,
  onSaveSchedule,
  onDeleteSchedule,
  onSetDoseStatus,
  onTestReminder,
  onBack,
}: HealthTrackerViewProps) {
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // BP inputs
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [pulse, setPulse] = useState('');
  const [bpContext, setBpContext] = useState(BP_CONTEXTS[0]);

  // Glucose inputs
  const [glucose, setGlucose] = useState('');
  const [glucoseContext, setGlucoseContext] = useState(GLUCOSE_CONTEXTS[0]);

  // Shared optional note & measurement date/time
  const [note, setNote] = useState('');
  const [dayChoice, setDayChoice] = useState<DayChoice>('today');
  const [customDateKey, setCustomDateKey] = useState<string>(() => toLocalDateKey(new Date()));
  const [measureHour, setMeasureHour] = useState<string>(() => pad2(new Date().getHours()));
  const [measureMinute, setMeasureMinute] = useState<string>(() => pad2(new Date().getMinutes()));
  const [copiedSummary, setCopiedSummary] = useState(false);

  const resetMeasureTimeToNow = useCallback(() => {
    const now = new Date();
    setDayChoice('today');
    setCustomDateKey(toLocalDateKey(now));
    setMeasureHour(pad2(now.getHours()));
    setMeasureMinute(pad2(now.getMinutes()));
  }, []);

  const uid = user?.uid || 'local';
  const isPlus = user?.plan === 'plus';

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await loadHealthLogs(user?.uid, demoMode);
      setLogs(data);
    } catch (err) {
      setLogs(getLocalHealthLogs(user?.uid));
      setError(toFriendlyTrackerError(err));
    } finally {
      setLoading(false);
    }
  }, [demoMode, user?.uid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const recordedAt = buildRecordedAtIso(dayChoice, customDateKey, measureHour, measureMinute);
    if (!recordedAt) {
      setError('Revisá la fecha y el horario que elegiste.');
      return;
    }

    if (activeTab === 'bp') {
      const sys = Number(systolic);
      const dia = Number(diastolic);
      const pul = pulse.trim() ? Number(pulse) : undefined;

      if (!Number.isFinite(sys) || sys < 40 || sys > 300) {
        setError('Ingresá una sistólica (alta) válida entre 40 y 300 mmHg.');
        return;
      }
      if (!Number.isFinite(dia) || dia < 25 || dia > 200) {
        setError('Ingresá una diastólica (baja) válida entre 25 y 200 mmHg.');
        return;
      }
      if (pul !== undefined && (!Number.isFinite(pul) || pul < 30 || pul > 240)) {
        setError('El pulso opcional debe estar entre 30 y 240 lpm.');
        return;
      }

      setSaving(true);
      try {
        const created = await addHealthLog(
          {
            uid,
            kind: 'bp',
            systolic: Math.round(sys),
            diastolic: Math.round(dia),
            pulse: pul !== undefined ? Math.round(pul) : undefined,
            context: bpContext,
            note,
            recordedAt,
          },
          demoMode
        );
        setLogs((prev) =>
          [created, ...prev].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
        );
        setSystolic('');
        setDiastolic('');
        setPulse('');
        setNote('');
        resetMeasureTimeToNow();
      } catch (err) {
        setLogs(getLocalHealthLogs(user?.uid));
        setSystolic('');
        setDiastolic('');
        setPulse('');
        setNote('');
        setError(toFriendlyTrackerError(err));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (activeTab === 'glucose') {
      const glu = Number(glucose);
      if (!Number.isFinite(glu) || glu < 20 || glu > 800) {
        setError('Ingresá un valor de glucosa válido entre 20 y 800 mg/dL.');
        return;
      }

      setSaving(true);
      try {
        const created = await addHealthLog(
          {
            uid,
            kind: 'glucose',
            glucose: Math.round(glu),
            context: glucoseContext,
            note,
            recordedAt,
          },
          demoMode
        );
        setLogs((prev) =>
          [created, ...prev].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
        );
        setGlucose('');
        setNote('');
        resetMeasureTimeToNow();
      } catch (err) {
        setLogs(getLocalHealthLogs(user?.uid));
        setGlucose('');
        setNote('');
        setError(toFriendlyTrackerError(err));
      } finally {
        setSaving(false);
      }
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await removeHealthLog(id, user?.uid, demoMode);
      setLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setLogs(getLocalHealthLogs(user?.uid));
      setError(toFriendlyTrackerError(err));
    }
  };

  const recentBpLogs = logs
    .filter((l) => l.kind === 'bp' && l.systolic !== undefined && l.diastolic !== undefined)
    .slice(0, 7);
  const recentGlucoseLogs = logs
    .filter((l) => l.kind === 'glucose' && l.glucose !== undefined)
    .slice(0, 7);

  const avgBp =
    recentBpLogs.length > 0
      ? {
          sys: Math.round(
            recentBpLogs.reduce((acc, item) => acc + (item.systolic ?? 0), 0) /
              recentBpLogs.length
          ),
          dia: Math.round(
            recentBpLogs.reduce((acc, item) => acc + (item.diastolic ?? 0), 0) /
              recentBpLogs.length
          ),
          count: recentBpLogs.length,
        }
      : null;

  const avgGlucose =
    recentGlucoseLogs.length > 0
      ? {
          val: Math.round(
            recentGlucoseLogs.reduce((acc, item) => acc + (item.glucose ?? 0), 0) /
              recentGlucoseLogs.length
          ),
          count: recentGlucoseLogs.length,
        }
      : null;

  const handleCopySummary = async () => {
    const lines = [
      'Resumen de anotaciones — Acá estoy',
      ...(avgBp
        ? [`Promedio reciente de presión (últimas ${avgBp.count}): ${avgBp.sys}/${avgBp.dia} mmHg`]
        : []),
      ...(avgGlucose
        ? [`Promedio reciente de glucosa (últimas ${avgGlucose.count}): ${avgGlucose.val} mg/dL`]
        : []),
      '',
      'Últimos registros:',
      ...logs.slice(0, 10).map((item) => {
        const value =
          item.kind === 'bp'
            ? `${item.systolic}/${item.diastolic} mmHg${item.pulse ? ` (${item.pulse} lpm)` : ''}`
            : `${item.glucose} mg/dL`;
        return `- ${formatDateTime(item.recordedAt)} · ${value} · ${item.context}${item.note ? ` · ${item.note}` : ''}`;
      }),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      setError('No pudimos copiar automáticamente; podés anotar o mostrar esta pantalla en consulta.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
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
              Mis remedios y controles
            </h1>
            <p className="text-xs sm:text-sm text-[#95A5B5]">
              Anotá tus pastillas de cada día, la presión y el azúcar en sangre
            </p>
          </div>
        </div>

        <span className="text-xs text-[#95A5B5]">
          {user && !demoMode ? 'Guardado en tu cuenta y dispositivo' : 'Guardado en este dispositivo'}
        </span>
      </div>

      {/* Unified Tabs: Medicación · Presión arterial · Glucosa */}
      <section className="surface-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div
          role="tablist"
          aria-label="Secciones de seguimiento diario"
          className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[#11161D] border border-white/[0.08]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'meds'}
            onClick={() => {
              onChangeTab('meds');
              setError(null);
            }}
            className={`min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'meds'
                ? 'bg-[#D4A36A] text-[#11161D] font-semibold shadow-sm'
                : 'text-[#95A5B5] hover:text-[#ECF2F6]'
            }`}
          >
            <Pill className="w-4 h-4" aria-hidden="true" />
            <span>Mis pastillas</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bp'}
            onClick={() => {
              onChangeTab('bp');
              setError(null);
            }}
            className={`min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'bp'
                ? 'bg-[#4EA89E] text-[#11161D] font-semibold shadow-sm'
                : 'text-[#95A5B5] hover:text-[#ECF2F6]'
            }`}
          >
            <Activity className="w-4 h-4" aria-hidden="true" />
            <span>La presión</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'glucose'}
            onClick={() => {
              onChangeTab('glucose');
              setError(null);
            }}
            className={`min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'glucose'
                ? 'bg-[#7C8CE0] text-[#11161D] font-semibold shadow-sm'
                : 'text-[#95A5B5] hover:text-[#ECF2F6]'
            }`}
          >
            <Droplets className="w-4 h-4" aria-hidden="true" />
            <span>El azúcar (glucosa)</span>
          </button>
        </div>

        {activeTab === 'meds' ? (
          <MedicationCalendarSection
            schedules={schedules}
            medLogs={medLogs}
            selectedDateKey={selectedMedDateKey}
            onSelectDateKey={onSelectMedDateKey}
            onSetDoseStatus={onSetDoseStatus}
            onSaveSchedule={onSaveSchedule}
            onDeleteSchedule={onDeleteSchedule}
            onTestReminder={onTestReminder}
          />
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            {activeTab === 'bp' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1.5">
                    <span className="text-xs sm:text-sm text-[#ECF2F6] block">Presión alta (sistólica)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={40}
                      max={300}
                      placeholder="Ej. 120"
                      value={systolic}
                      onChange={(e) => setSystolic(e.target.value)}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#11161D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums placeholder:text-[#95A5B5]/50 focus:outline-none focus:border-[#4EA89E]"
                      required
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs sm:text-sm text-[#ECF2F6] block">Presión baja (diastólica)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={25}
                      max={200}
                      placeholder="Ej. 78"
                      value={diastolic}
                      onChange={(e) => setDiastolic(e.target.value)}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#11161D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums placeholder:text-[#95A5B5]/50 focus:outline-none focus:border-[#4EA89E]"
                      required
                    />
                  </label>

                  <label className="space-y-1.5">
                    <span className="text-xs sm:text-sm text-[#ECF2F6] block">Pulso (si querés anotarlo)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={30}
                      max={240}
                      placeholder="Ej. 72"
                      value={pulse}
                      onChange={(e) => setPulse(e.target.value)}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-[#11161D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums placeholder:text-[#95A5B5]/50 focus:outline-none focus:border-[#4EA89E]"
                    />
                  </label>
                </div>

                <div className="space-y-2">
                  <span className="text-xs sm:text-sm text-[#ECF2F6] block">¿En qué momento te la tomaste?</span>
                  <div className="flex flex-wrap gap-2">
                    {BP_CONTEXTS.map((ctx) => (
                      <button
                        key={ctx}
                        type="button"
                        onClick={() => setBpContext(ctx)}
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                          bpContext === ctx
                            ? 'bg-[#4EA89E]/20 border border-[#4EA89E]/60 text-[#ECF2F6]'
                            : 'bg-[#11161D] border border-white/[0.08] text-[#95A5B5] hover:text-[#ECF2F6]'
                        }`}
                      >
                        {ctx}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <label className="space-y-1.5 block">
                  <span className="text-xs sm:text-sm text-[#ECF2F6] block">Azúcar en sangre (mg/dL)</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={20}
                    max={800}
                    placeholder="Ej. 96"
                    value={glucose}
                    onChange={(e) => setGlucose(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#11161D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums placeholder:text-[#95A5B5]/50 focus:outline-none focus:border-[#7C8CE0]"
                    required
                  />
                </label>

                <div className="space-y-2">
                  <span className="text-xs sm:text-sm text-[#ECF2F6] block">¿En qué momento te mediste?</span>
                  <div className="flex flex-wrap gap-2">
                    {GLUCOSE_CONTEXTS.map((ctx) => (
                      <button
                        key={ctx}
                        type="button"
                        onClick={() => setGlucoseContext(ctx)}
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                          glucoseContext === ctx
                            ? 'bg-[#7C8CE0]/20 border border-[#7C8CE0]/60 text-[#ECF2F6]'
                            : 'bg-[#11161D] border border-white/[0.08] text-[#95A5B5] hover:text-[#ECF2F6]'
                        }`}
                      >
                        {ctx}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Horario y día de la medición (compartido entre Presión y Azúcar) */}
            <div className="surface-inset rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock
                    className={`w-4 h-4 ${
                      activeTab === 'bp' ? 'text-[#4EA89E]' : 'text-[#7C8CE0]'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs sm:text-sm font-medium text-[#ECF2F6]">
                    ¿Qué día y a qué hora te mediste?
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm text-[#D4A36A] font-medium tabular-nums">
                    {formatMeasurePreview(dayChoice, customDateKey, measureHour, measureMinute)}
                  </span>
                  <button
                    type="button"
                    onClick={resetMeasureTimeToNow}
                    className="min-h-[38px] px-3 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E]/50 transition-colors cursor-pointer"
                  >
                    Ahora
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'today', label: 'Hoy' },
                    { id: 'yesterday', label: 'Ayer' },
                    { id: 'custom', label: 'Otro día' },
                  ] as const
                ).map((opt) => {
                  const selected = dayChoice === opt.id;
                  const activeStyle =
                    activeTab === 'bp'
                      ? 'bg-[#4EA89E]/20 border border-[#4EA89E]/60 text-[#ECF2F6]'
                      : 'bg-[#7C8CE0]/20 border border-[#7C8CE0]/60 text-[#ECF2F6]';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDayChoice(opt.id)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                        selected
                          ? activeStyle
                          : 'bg-[#11161D] border border-white/[0.08] text-[#95A5B5] hover:text-[#ECF2F6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {dayChoice === 'custom' && (
                <label className="space-y-1.5 block">
                  <span className="text-xs text-[#95A5B5] block">Elegí el día</span>
                  <input
                    type="date"
                    max={toLocalDateKey(new Date())}
                    value={customDateKey}
                    onChange={(e) => {
                      if (e.target.value) setCustomDateKey(e.target.value);
                    }}
                    className={`w-full sm:w-auto min-h-[46px] px-4 rounded-xl bg-[#11161D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums focus:outline-none ${
                      activeTab === 'bp' ? 'focus:border-[#4EA89E]' : 'focus:border-[#7C8CE0]'
                    }`}
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="text-xs text-[#95A5B5] block">Hora</span>
                  <select
                    aria-label="Hora de la medición"
                    value={measureHour}
                    onChange={(e) => setMeasureHour(e.target.value)}
                    className={`w-full min-h-[46px] px-3.5 rounded-xl bg-[#11161D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums focus:outline-none ${
                      activeTab === 'bp' ? 'focus:border-[#4EA89E]' : 'focus:border-[#7C8CE0]'
                    }`}
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h}>
                        {h} hs
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs text-[#95A5B5] block">Minutos</span>
                  <select
                    aria-label="Minutos de la medición"
                    value={measureMinute}
                    onChange={(e) => setMeasureMinute(e.target.value)}
                    className={`w-full min-h-[46px] px-3.5 rounded-xl bg-[#11161D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums focus:outline-none ${
                      activeTab === 'bp' ? 'focus:border-[#4EA89E]' : 'focus:border-[#7C8CE0]'
                    }`}
                  >
                    {MINUTES.map((m) => (
                      <option key={m} value={m}>
                        {m} min
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-xs sm:text-sm text-[#95A5B5] block">Nota breve (opcional)</span>
              <input
                type="text"
                maxLength={200}
                placeholder={
                  activeTab === 'bp'
                    ? 'Ej. después de tomar agua y descansar 5 minutos'
                    : 'Ej. dormí poco, caminé 20 min'
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={`w-full min-h-[48px] px-4 rounded-xl bg-[#11161D] border border-white/[0.1] text-sm sm:text-base text-[#ECF2F6] placeholder:text-[#95A5B5]/50 focus:outline-none ${
                  activeTab === 'bp' ? 'focus:border-[#4EA89E]' : 'focus:border-[#7C8CE0]'
                }`}
              />
            </label>

            {error && (
              <p className="text-xs text-[#D4A36A] bg-[#11161D] border border-[#D4A36A]/40 rounded-xl px-4 py-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="min-h-[48px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Guardando...' : 'Guardar registro'}</span>
            </button>
          </form>
        )}
      </section>

      {/* Plan Plus Summary & Consultation Export */}
      {activeTab !== 'meds' && isPlus && logs.length > 0 && (
        <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-4 border-[#D4A36A]/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4A36A]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Resumen Plan Plus para tu consulta</span>
            </div>

            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#ECF2F6] hover:border-[#D4A36A]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedSummary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#4EA89E]" aria-hidden="true" />
                  <span>Resumen copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#D4A36A]" aria-hidden="true" />
                  <span>Copiar resumen</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="surface-inset rounded-2xl p-4">
              <span className="text-xs text-[#95A5B5] block">
                Promedio presión {avgBp ? `(últimas ${avgBp.count})` : ''}
              </span>
              <span className="font-display text-lg font-semibold text-[#4EA89E] tabular-nums mt-1 block">
                {avgBp ? `${avgBp.sys} / ${avgBp.dia} mmHg` : 'Todavía sin mediciones de presión'}
              </span>
            </div>

            <div className="surface-inset rounded-2xl p-4">
              <span className="text-xs text-[#95A5B5] block">
                Promedio glucosa {avgGlucose ? `(últimas ${avgGlucose.count})` : ''}
              </span>
              <span className="font-display text-lg font-semibold text-[#7C8CE0] tabular-nums mt-1 block">
                {avgGlucose ? `${avgGlucose.val} mg/dL` : 'Todavía sin mediciones de glucosa'}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* History List (Presión y Glucosa) con estado vacío cálido y humano */}
      {activeTab !== 'meds' && (
        <section className="surface-card rounded-3xl p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
              Anotaciones guardadas
            </h2>
            <span className="text-xs sm:text-sm text-[#95A5B5] tabular-nums">
              {logs.length} {logs.length === 1 ? 'anotación' : 'anotaciones'}
            </span>
          </div>

          {loading ? (
            <p className="py-8 text-center text-sm text-[#95A5B5]">
              Buscando tus anotaciones...
            </p>
          ) : logs.length === 0 ? (
            <div className="surface-inset rounded-2xl p-6 text-center space-y-2">
              <p className="text-sm text-[#ECF2F6]">
                Todavía no hay mediciones anotadas acá, y está perfecto ir de a poco.
              </p>
              <p className="text-xs text-[#95A5B5] leading-relaxed max-w-md mx-auto">
                Cuando te sientas tranquilo —mejor después de descansar unos minutos— podés cargar tu presión o glucosa arriba para llevar un registro amable sin presiones.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {logs.map((item) => (
                <div
                  key={item.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-display text-base sm:text-lg font-semibold tabular-nums ${
                          item.kind === 'bp' ? 'text-[#4EA89E]' : 'text-[#7C8CE0]'
                        }`}
                      >
                        {item.kind === 'bp'
                          ? `${item.systolic} / ${item.diastolic} mmHg`
                          : `${item.glucose} mg/dL`}
                      </span>

                      {item.kind === 'bp' && item.pulse !== undefined && (
                        <>
                          <span className="text-xs text-[#95A5B5]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs sm:text-sm text-[#ECF2F6] tabular-nums">
                            {item.pulse} lpm
                          </span>
                        </>
                      )}

                      <span className="text-xs text-[#95A5B5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs sm:text-sm text-[#D4A36A]">
                        {item.context}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#95A5B5]">
                      <span className="tabular-nums">{formatDateTime(item.recordedAt)}</span>
                      {item.note && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#ECF2F6]/80 break-words">{item.note}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    aria-label="Borrar registro"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#11161D] border border-white/[0.08] text-[#95A5B5] hover:text-[#E58A8A] hover:border-[#E58A8A]/40 transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-[#95A5B5]/85 leading-relaxed pt-2 border-t border-white/[0.07]">
            Este espacio es para acompañarte y ordenar tus anotaciones para tu médico. Seguí siempre sus indicaciones ante valores fuera de lo habitual.
          </p>
        </section>
      )}
    </div>
  );
}
