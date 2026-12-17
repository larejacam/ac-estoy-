import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  Footprints,
  HeartHandshake,
  MapPin,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  DAILY_SUGGESTED_CARDIO_POINTS,
  WHO_WEEKLY_CARDIO_POINTS_GOAL,
  WHO_WEEKLY_DISTANCE_KM_GOAL,
} from '../config/constants';
import {
  pickRandomWalkMessage,
  WALK_PROGRESS_BRISK_MESSAGES,
  WALK_PROGRESS_CALM_MESSAGES,
  WALK_START_MESSAGES,
  WALK_ZERO_GUILT_NOTES,
} from '../data/walkMessages';
import {
  haversineDistanceKm,
  requestWalkLocationPermission,
  startWalkGeolocationWatch,
  type GeoSample,
} from '../services/walkLocationService';
import {
  addWalkLog,
  computeWeeklyWalkSummary,
  getLocalWalkLogs,
  loadWalkLogs,
  removeWalkLog,
  toWalkDateKey,
} from '../services/walkLogService';
import {
  checkAndNotifyWalkMilestones,
  requestWalkNotificationPermission,
  type WalkMilestoneCelebration,
} from '../services/walkNotificationService';
import type { AppUser, WalkLog } from '../types/app';
import { unlockAudioContext } from '../utils/calmAudio';

interface DailyWalkViewProps {
  user: AppUser | null;
  demoMode: boolean;
  initialLogs?: WalkLog[];
  onLogsChanged?: (logs: WalkLog[]) => void;
  onBack: () => void;
}

type WalkSessionStatus = 'idle' | 'active' | 'paused';

function formatWalkDateTime(iso: string): string {
  try {
    const formatted = new Intl.DateTimeFormat('es-AR', {
      weekday: 'short',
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

function toFriendlyWalkSyncError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.startsWith('{') && raw.includes('Missing or insufficient permissions')) {
    return 'Tus caminatas quedaron guardadas en este dispositivo; la nube todavía no sincronizó.';
  }
  return raw || 'No pudimos cargar tus caminatas anteriores.';
}

export function DailyWalkView({
  user,
  demoMode,
  initialLogs,
  onLogsChanged,
  onBack,
}: DailyWalkViewProps) {
  const [logs, setLogs] = useState<WalkLog[]>(() => initialLogs ?? []);
  const [loading, setLoading] = useState(() => !initialLogs);
  const [saving, setSaving] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Estado de caminata en tiempo real
  const [status, setStatus] = useState<WalkSessionStatus>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [calmSeconds, setCalmSeconds] = useState(0);
  const [briskSeconds, setBriskSeconds] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [gpsStatusText, setGpsStatusText] = useState('Listo para salir');
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [simulateIndoors, setSimulateIndoors] = useState(false);
  const [encouragement, setEncouragement] = useState<string>(() =>
    pickRandomWalkMessage(WALK_ZERO_GUILT_NOTES)
  );
  const [celebration, setCelebration] = useState<WalkMilestoneCelebration | null>(null);
  const [notifPerm, setNotifPerm] = useState<'granted' | 'denied' | 'unsupported' | 'unknown'>(
    () => {
      if (typeof window !== 'undefined' && typeof Notification !== 'undefined') {
        if (Notification.permission === 'granted') return 'granted';
        if (Notification.permission === 'denied') return 'denied';
      }
      return 'unknown';
    }
  );

  // Carga manual sin GPS (para quienes salieron sin el teléfono o prefieren anotarlo luego)
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualMinutes, setManualMinutes] = useState('20');
  const [manualPace, setManualPace] = useState<'calm' | 'brisk'>('calm');
  const [manualKm, setManualKm] = useState('');
  const [manualNote, setManualNote] = useState('');

  const uid = user?.uid || 'local';
  const stopWatchRef = useRef<(() => Promise<void>) | null>(null);
  const lastSampleRef = useRef<GeoSample | null>(null);
  const speedRef = useRef(0);
  const simulateRef = useRef(false);

  useEffect(() => {
    simulateRef.current = simulateIndoors;
  }, [simulateIndoors]);

  useEffect(() => {
    speedRef.current = speedKmh;
  }, [speedKmh]);

  const updateLogs = useCallback(
    (updater: WalkLog[] | ((prev: WalkLog[]) => WalkLog[])) => {
      setLogs((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        onLogsChanged?.(next);
        return next;
      });
    },
    [onLogsChanged]
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setSyncNotice(null);
    try {
      const data = await loadWalkLogs(user?.uid, demoMode);
      updateLogs(data);
    } catch (err) {
      updateLogs(getLocalWalkLogs(user?.uid));
      setSyncNotice(toFriendlyWalkSyncError(err));
    } finally {
      setLoading(false);
    }
  }, [demoMode, updateLogs, user?.uid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Limpiar watcher GPS al desmontar la vista
  useEffect(() => {
    return () => {
      if (stopWatchRef.current) {
        void stopWatchRef.current();
        stopWatchRef.current = null;
      }
    };
  }, []);

  const stopGpsWatcher = useCallback(async () => {
    if (stopWatchRef.current) {
      const stopFn = stopWatchRef.current;
      stopWatchRef.current = null;
      await stopFn();
    }
  }, []);

  const handleIncomingGeoSample = useCallback((sample: GeoSample) => {
    // Filtrar lecturas con muy baja precisión cuando ya tenemos puntos previos
    const prev = lastSampleRef.current;
    if (prev && sample.accuracy > 45) return;
    if (!prev && sample.accuracy > 75) return;

    if (!prev) {
      lastSampleRef.current = sample;
      setGpsStatusText('GPS activo');
      setGpsNotice(null);
      if (sample.speedMs !== null) {
        const kmh = Math.min(18, Math.round(sample.speedMs * 3.6 * 10) / 10);
        setSpeedKmh(kmh);
      }
      return;
    }

    const dtHours = (sample.timestamp - prev.timestamp) / (1000 * 60 * 60);
    if (dtHours <= 0) return;

    const deltaKm = haversineDistanceKm(prev.lat, prev.lng, sample.lat, sample.lng);
    const deltaMeters = deltaKm * 1000;

    // Descartar saltos irreales (> 22 km/h caminando) o ruido mínimo estando quieto (< 4m)
    const derivedSpeed = deltaKm / dtHours;
    if (derivedSpeed > 22) return;

    if (deltaMeters >= 4) {
      setDistanceKm((curr) => Math.round((curr + deltaKm) * 1000) / 1000);
      lastSampleRef.current = sample;
    } else if (dtHours * 3600 > 12) {
      // Actualizar referencia temporal si está frenado en una esquina
      lastSampleRef.current = sample;
    }

    const rawKmh =
      sample.speedMs !== null
        ? sample.speedMs * 3.6
        : deltaMeters >= 4
          ? derivedSpeed
          : 0;
    const clampedKmh = Math.min(16, Math.max(0, rawKmh));
    setSpeedKmh((prevSpeed) =>
      Math.round((prevSpeed * 0.45 + clampedKmh * 0.55) * 10) / 10
    );
    setGpsStatusText('GPS activo');
    setGpsNotice(null);
  }, []);

  const startGpsWatcher = useCallback(async () => {
    await stopGpsWatcher();
    const perm = await requestWalkLocationPermission();
    if (perm === 'denied') {
      setGpsStatusText('Por tiempo tranquilo (sin GPS)');
      setGpsNotice(
        'No tenemos permiso de ubicación acá. Igual contamos tu tiempo y tus Puntos Cardio tranquilos.'
      );
      return;
    }

    setGpsStatusText('Buscando señal suave...');
    const stopFn = await startWalkGeolocationWatch(handleIncomingGeoSample, (warnMsg) => {
      setGpsStatusText('Por tiempo tranquilo');
      setGpsNotice(warnMsg);
    });
    stopWatchRef.current = stopFn;
  }, [handleIncomingGeoSample, stopGpsWatcher]);

  // Reloj sereno por segundo (sin mostrar segundos apurados en pantalla)
  useEffect(() => {
    if (status !== 'active') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);

      const isBrisk = speedRef.current >= 4.5;
      if (isBrisk) {
        setBriskSeconds((b) => b + 1);
      } else {
        setCalmSeconds((c) => c + 1);
      }

      if (simulateRef.current) {
        // Simulación suave indoor para pruebas (~3.8 km/h tranquilo o ~5.0 km/h ágil)
        const simKmh = speedRef.current >= 4.5 ? 5.0 : 3.9;
        setSpeedKmh(simKmh);
        setDistanceKm((d) => Math.round((d + simKmh / 3600) * 1000) / 1000);
        setGpsStatusText('Modo prueba sin salir');
      }
    }, 1000);

    return () => {
      window.clearInterval(id);
    };
  }, [status]);

  const liveMinutes = Math.floor(elapsedSeconds / 60);
  const liveCardioPoints = useMemo(() => {
    if (elapsedSeconds < 20) return 0;
    const rawPts = calmSeconds / 60 + (briskSeconds / 60) * 2;
    return Math.max(1, Math.round(rawPts));
  }, [briskSeconds, calmSeconds, elapsedSeconds]);

  const isBriskNow = speedKmh >= 4.5;

  const weeklySummary = useMemo(() => computeWeeklyWalkSummary(logs), [logs]);

  // Frases cálidas periódicas durante la caminata según el ritmo
  useEffect(() => {
    if (status !== 'active') return;
    if (elapsedSeconds > 0 && elapsedSeconds % 90 === 0) {
      const pool = isBriskNow ? WALK_PROGRESS_BRISK_MESSAGES : WALK_PROGRESS_CALM_MESSAGES;
      setEncouragement(pickRandomWalkMessage(pool, elapsedSeconds));
    }
  }, [elapsedSeconds, isBriskNow, status]);

  // Detectar hitos en vivo sin esperar a terminar
  const todayKey = toWalkDateKey(new Date());
  useEffect(() => {
    if (status === 'idle' || liveCardioPoints === 0) return;
    void checkAndNotifyWalkMilestones({
      summary: weeklySummary,
      liveSessionPoints: liveCardioPoints,
      liveSessionKm: distanceKm,
      todayKey,
    }).then((hit) => {
      if (hit) {
        setCelebration(hit);
        setEncouragement(hit.message);
      }
    });
  }, [distanceKm, liveCardioPoints, status, todayKey, weeklySummary]);

  const handleStartWalk = async () => {
    unlockAudioContext();
    setGpsNotice(null);
    setCelebration(null);
    lastSampleRef.current = null;
    setElapsedSeconds(0);
    setCalmSeconds(0);
    setBriskSeconds(0);
    setDistanceKm(0);
    setSpeedKmh(0);
    setSimulateIndoors(false);
    setEncouragement(pickRandomWalkMessage(WALK_START_MESSAGES));
    setStatus('active');
    await startGpsWatcher();
  };

  const handlePauseWalk = async () => {
    setStatus('paused');
    await stopGpsWatcher();
    setGpsStatusText('En pausa tranquila');
  };

  const handleResumeWalk = async () => {
    unlockAudioContext();
    setStatus('active');
    setEncouragement(pickRandomWalkMessage(WALK_PROGRESS_CALM_MESSAGES));
    if (!simulateIndoors) {
      await startGpsWatcher();
    }
  };

  const handleFinishAndSave = async () => {
    await stopGpsWatcher();
    setStatus('idle');
    setSimulateIndoors(false);

    if (elapsedSeconds < 10) {
      setElapsedSeconds(0);
      setCalmSeconds(0);
      setBriskSeconds(0);
      setDistanceKm(0);
      setSpeedKmh(0);
      setGpsStatusText('Listo para salir');
      setEncouragement(pickRandomWalkMessage(WALK_ZERO_GUILT_NOTES));
      return;
    }

    const durationSeconds = Math.max(30, elapsedSeconds);
    const avgSpeed =
      distanceKm > 0.02
        ? Math.round((distanceKm / (durationSeconds / 3600)) * 10) / 10
        : speedKmh;
    const calmMin = Math.round(calmSeconds / 60);
    const briskMin = Math.round(briskSeconds / 60);
    const pts = Math.max(1, liveCardioPoints);

    setSaving(true);
    setSyncNotice(null);
    try {
      const saved = await addWalkLog(
        {
          uid,
          distanceKm: Math.round(distanceKm * 100) / 100,
          durationSeconds,
          cardioPoints: pts,
          avgSpeedKmh: avgSpeed,
          calmMinutes: calmMin,
          briskMinutes: briskMin,
          source: 'gps',
        },
        demoMode
      );
      const nextLogs = [saved, ...logs].sort((a, b) =>
        b.recordedAt.localeCompare(a.recordedAt)
      );
      updateLogs(nextLogs);

      const nextSummary = computeWeeklyWalkSummary(nextLogs);
      const hit = await checkAndNotifyWalkMilestones({
        summary: nextSummary,
        liveSessionPoints: 0,
        liveSessionKm: 0,
        todayKey: toWalkDateKey(new Date()),
      });
      if (hit) {
        setCelebration(hit);
        setEncouragement(hit.message);
      } else {
        setEncouragement(
          `Guardamos tu caminata de ${Math.max(1, Math.round(durationSeconds / 60))} min (+${pts} pts). ¡Qué bien hace salir un rato!`
        );
      }
    } catch (err) {
      updateLogs(getLocalWalkLogs(user?.uid));
      setSyncNotice(toFriendlyWalkSyncError(err));
    } finally {
      setSaving(false);
      setElapsedSeconds(0);
      setCalmSeconds(0);
      setBriskSeconds(0);
      setDistanceKm(0);
      setSpeedKmh(0);
      setGpsStatusText('Listo para salir');
      lastSampleRef.current = null;
    }
  };

  const handleToggleIndoorSimulation = async () => {
    const nextSim = !simulateIndoors;
    setSimulateIndoors(nextSim);
    if (nextSim) {
      await stopGpsWatcher();
      setGpsNotice(null);
      setGpsStatusText('Modo prueba sin salir');
      if (speedKmh === 0) setSpeedKmh(3.9);
    } else if (status === 'active') {
      await startGpsWatcher();
    }
  };

  const handleSaveManualWalk = async (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(manualMinutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 360) {
      setSyncNotice('Ingresá una duración entre 1 y 360 minutos.');
      return;
    }

    const parsedKm = manualKm.trim() ? Number(manualKm.replace(',', '.')) : NaN;
    const approxSpeed = manualPace === 'brisk' ? 5.0 : 3.5;
    const finalKm =
      Number.isFinite(parsedKm) && parsedKm >= 0 && parsedKm <= 100
        ? Math.round(parsedKm * 100) / 100
        : Math.round(((mins / 60) * approxSpeed) * 100) / 100;
    const pts = manualPace === 'brisk' ? Math.round(mins * 2) : Math.round(mins);

    setSaving(true);
    setSyncNotice(null);
    try {
      const saved = await addWalkLog(
        {
          uid,
          distanceKm: finalKm,
          durationSeconds: Math.round(mins * 60),
          cardioPoints: pts,
          avgSpeedKmh: approxSpeed,
          calmMinutes: manualPace === 'calm' ? Math.round(mins) : 0,
          briskMinutes: manualPace === 'brisk' ? Math.round(mins) : 0,
          source: 'manual',
          note: manualNote,
        },
        demoMode
      );
      const nextLogs = [saved, ...logs].sort((a, b) =>
        b.recordedAt.localeCompare(a.recordedAt)
      );
      updateLogs(nextLogs);
      setManualNote('');
      setManualKm('');
      setShowManualForm(false);

      const nextSummary = computeWeeklyWalkSummary(nextLogs);
      const hit = await checkAndNotifyWalkMilestones({
        summary: nextSummary,
        liveSessionPoints: 0,
        liveSessionKm: 0,
        todayKey: toWalkDateKey(new Date()),
      });
      if (hit) {
        setCelebration(hit);
        setEncouragement(hit.message);
      } else {
        setEncouragement(
          `Anotamos tu caminata de ${Math.round(mins)} min (+${pts} pts). Todo suma para despejar la mente.`
        );
      }
    } catch (err) {
      updateLogs(getLocalWalkLogs(user?.uid));
      setSyncNotice(toFriendlyWalkSyncError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    setSyncNotice(null);
    try {
      await removeWalkLog(id, user?.uid, demoMode);
      updateLogs((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      updateLogs(getLocalWalkLogs(user?.uid));
      setSyncNotice(toFriendlyWalkSyncError(err));
    }
  };

  const handleEnableNotifications = async () => {
    const res = await requestWalkNotificationPermission();
    setNotifPerm(res);
  };

  // Totales semanales incluyendo la sesión en curso para barras vivas
  const displayWeekPoints = weeklySummary.totalCardioPoints + liveCardioPoints;
  const displayWeekKm =
    Math.round((weeklySummary.totalDistanceKm + distanceKm) * 100) / 100;
  const pointsPct = Math.min(
    100,
    Math.round((displayWeekPoints / WHO_WEEKLY_CARDIO_POINTS_GOAL) * 100)
  );
  const kmPct = Math.min(
    100,
    Math.round((displayWeekKm / WHO_WEEKLY_DISTANCE_KM_GOAL) * 100)
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Encabezado */}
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
              Caminata diaria
            </h1>
            <p className="text-xs sm:text-sm text-[#95A5B5]">
              Salir a despejar la cabeza a tu ritmo, sin presiones ni marcas
            </p>
          </div>
        </div>

        <span className="text-xs text-[#95A5B5]">
          {user && !demoMode
            ? 'Guardado en tu cuenta y dispositivo'
            : 'Guardado en este dispositivo'}
        </span>
      </div>

      {/* Celebración de hito (diario o semanal OMS) */}
      {celebration && (
        <section
          role="status"
          className="surface-card rounded-3xl p-5 border-[#D4A36A]/45 flex items-start justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#D4A36A]/15 border border-[#D4A36A]/35 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#D4A36A]" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[#ECF2F6]">
                {celebration.title}
              </h2>
              <p className="text-sm text-[#ECF2F6]/85 leading-relaxed">
                {celebration.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCelebration(null)}
            aria-label="Cerrar felicitación"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#11161D] border border-white/[0.08] text-[#95A5B5] hover:text-[#ECF2F6] inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Tarjeta principal de caminata en vivo */}
      <section className="surface-card rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#95A5B5]">
            <MapPin className="w-4 h-4 text-[#4EA89E] shrink-0" aria-hidden="true" />
            <span>{gpsStatusText}</span>
            <span aria-hidden="true">·</span>
            <span>
              {status === 'active'
                ? isBriskNow
                  ? 'Paso ágil (2 pts/min)'
                  : 'Ritmo tranquilo (1 pt/min)'
                : status === 'paused'
                  ? 'Pausa serena'
                  : 'Sin cronómetro estresante'}
            </span>
          </div>

          {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E]/50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bell className="w-3.5 h-3.5 text-[#D4A36A]" aria-hidden="true" />
              <span>Avisarme logros</span>
            </button>
          )}
        </div>

        {/* Frase cálida sin culpa */}
        <div className="surface-inset rounded-2xl p-4 sm:p-5 flex items-start gap-3">
          <HeartHandshake
            className="w-5 h-5 text-[#6B9E88] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-sm sm:text-base text-[#ECF2F6]/90 leading-relaxed">
            {encouragement}
          </p>
        </div>

        {/* Métricas en tiempo real (4 bloques claros con tabular-nums) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="surface-inset rounded-2xl p-4">
            <span className="text-xs text-[#95A5B5] block">Distancia</span>
            <span className="font-display text-2xl font-semibold text-[#4EA89E] tabular-nums mt-1 block">
              {distanceKm.toFixed(2)} km
            </span>
          </div>

          <div className="surface-inset rounded-2xl p-4">
            <span className="text-xs text-[#95A5B5] block">Tiempo tranquilo</span>
            <span className="font-display text-2xl font-semibold text-[#ECF2F6] tabular-nums mt-1 block">
              {status !== 'idle' && elapsedSeconds > 0 && liveMinutes === 0
                ? '< 1 min'
                : `${liveMinutes} min`}
            </span>
          </div>

          <div className="surface-inset rounded-2xl p-4">
            <span className="text-xs text-[#95A5B5] block">Ritmo aprox.</span>
            <span className="font-display text-xl sm:text-2xl font-semibold text-[#ECF2F6] tabular-nums mt-1 block">
              {speedKmh > 0 ? `${speedKmh.toFixed(1)} km/h` : 'Suave'}
            </span>
          </div>

          <div className="surface-inset rounded-2xl p-4">
            <span className="text-xs text-[#95A5B5] block">Puntos Cardio</span>
            <span className="font-display text-2xl font-semibold text-[#D4A36A] tabular-nums mt-1 block">
              +{liveCardioPoints} pts
            </span>
          </div>
        </div>

        {gpsNotice && (
          <p className="text-xs sm:text-sm text-[#D4A36A] bg-[#11161D] border border-[#D4A36A]/35 rounded-2xl px-4 py-3 leading-relaxed">
            {gpsNotice}
          </p>
        )}

        {/* Controles táctiles grandes */}
        <div className="flex flex-wrap items-center gap-3">
          {status === 'idle' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleStartWalk()}
              className="flex-1 sm:flex-initial min-h-[54px] px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-display font-semibold text-base shadow-[0_12px_28px_-12px_rgba(78,168,158,0.6)] hover:brightness-105 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <Play className="w-5 h-5" aria-hidden="true" />
              <span>Empezar caminata</span>
            </button>
          )}

          {status === 'active' && (
            <>
              <button
                type="button"
                onClick={() => void handlePauseWalk()}
                className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#11161D] border border-white/[0.14] text-[#ECF2F6] font-medium text-sm sm:text-base hover:border-[#4EA89E]/60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Pause className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                <span>Pausar un rato</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinishAndSave()}
                className="flex-1 sm:flex-initial min-h-[52px] px-6 py-3 rounded-2xl bg-[#D4A36A] text-[#11161D] font-display font-semibold text-sm sm:text-base hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Square className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'Guardando...' : 'Terminar y guardar'}</span>
              </button>
            </>
          )}

          {status === 'paused' && (
            <>
              <button
                type="button"
                onClick={() => void handleResumeWalk()}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-display font-semibold text-sm sm:text-base hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Seguir caminando</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinishAndSave()}
                className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#D4A36A] text-[#11161D] font-display font-semibold text-sm sm:text-base hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'Guardando...' : 'Terminar y guardar'}</span>
              </button>
            </>
          )}

          {status !== 'idle' && (
            <button
              type="button"
              onClick={() => void handleToggleIndoorSimulation()}
              className={`min-h-[46px] px-4 py-2.5 rounded-2xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                simulateIndoors
                  ? 'bg-[#6B9E88]/20 border-[#6B9E88]/60 text-[#ECF2F6]'
                  : 'bg-[#11161D] border-white/[0.08] text-[#95A5B5] hover:text-[#ECF2F6]'
              }`}
            >
              {simulateIndoors ? 'Modo prueba activo' : 'Probar sin salir (indoor)'}
            </button>
          )}
        </div>

        {/* Opción manual simple para gente grande o sin GPS */}
        <div className="pt-3 border-t border-white/[0.08] space-y-4">
          <button
            type="button"
            onClick={() => setShowManualForm((prev) => !prev)}
            className="min-h-[44px] text-xs sm:text-sm font-medium text-[#95A5B5] hover:text-[#ECF2F6] transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#D4A36A]" aria-hidden="true" />
            <span>
              {showManualForm
                ? 'Ocultar carga manual'
                : '¿Saliste sin llevar el teléfono? Anotá tu caminata a mano'}
            </span>
          </button>

          {showManualForm && (
            <form
              onSubmit={(e) => void handleSaveManualWalk(e)}
              className="surface-inset rounded-2xl p-4 sm:p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1.5">
                  <span className="text-xs sm:text-sm text-[#ECF2F6] block">
                    ¿Cuántos minutos caminaste?
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={360}
                    value={manualMinutes}
                    onChange={(e) => setManualMinutes(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#19222D] border border-white/[0.12] text-base text-[#ECF2F6] tabular-nums focus:outline-none focus:border-[#4EA89E]"
                    required
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-xs sm:text-sm text-[#ECF2F6] block">
                    Kilómetros aprox. (opcional)
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="Si lo dejás vacío lo calculamos"
                    value={manualKm}
                    onChange={(e) => setManualKm(e.target.value)}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-[#19222D] border border-white/[0.12] text-sm sm:text-base text-[#ECF2F6] placeholder:text-[#95A5B5]/55 focus:outline-none focus:border-[#4EA89E]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <span className="text-xs sm:text-sm text-[#ECF2F6] block">
                  ¿Cómo fue tu paso?
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setManualPace('calm')}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      manualPace === 'calm'
                        ? 'bg-[#4EA89E]/20 border border-[#4EA89E]/60 text-[#ECF2F6]'
                        : 'bg-[#19222D] border border-white/[0.08] text-[#95A5B5]'
                    }`}
                  >
                    Ritmo tranquilo (1 pt/min)
                  </button>
                  <button
                    type="button"
                    onClick={() => setManualPace('brisk')}
                    className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      manualPace === 'brisk'
                        ? 'bg-[#D4A36A]/20 border border-[#D4A36A]/60 text-[#ECF2F6]'
                        : 'bg-[#19222D] border border-white/[0.08] text-[#95A5B5]'
                    }`}
                  >
                    Paso ágil (2 pts/min)
                  </button>
                </div>
              </div>

              <label className="space-y-1.5 block">
                <span className="text-xs text-[#95A5B5] block">Nota breve (opcional)</span>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="Ej. vuelta tranquila por la plaza"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#19222D] border border-white/[0.1] text-sm text-[#ECF2F6] placeholder:text-[#95A5B5]/55 focus:outline-none focus:border-[#4EA89E]"
                />
              </label>

              <button
                type="submit"
                disabled={saving}
                className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#4EA89E] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{saving ? 'Guardando...' : 'Guardar caminata'}</span>
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Progreso Semanal Recomendado por la OMS */}
      <section className="surface-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
              Tu semana a tu paso (referencia OMS)
            </h2>
            <p className="text-xs sm:text-sm text-[#95A5B5] mt-0.5">
              Metas orientativas semanales · sin exigencias ni culpa si algún día descansás
            </p>
          </div>
          <span className="text-xs sm:text-sm text-[#6B9E88] font-medium tabular-nums">
            Hoy: {weeklySummary.todayCardioPoints + liveCardioPoints} pts ·{' '}
            {(weeklySummary.todayDistanceKm + distanceKm).toFixed(2)} km
          </span>
        </div>

        {/* Barras visuales semanales */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="surface-inset rounded-2xl p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-[#ECF2F6]">
                Puntos Cardio semanales
              </span>
              <span className="font-display text-base sm:text-lg font-semibold text-[#4EA89E] tabular-nums">
                {displayWeekPoints} / {WHO_WEEKLY_CARDIO_POINTS_GOAL} pts
              </span>
            </div>
            <div
              className="h-3.5 rounded-full bg-[#19222D] border border-white/[0.08] overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.min(WHO_WEEKLY_CARDIO_POINTS_GOAL, displayWeekPoints)}
              aria-valuemin={0}
              aria-valuemax={WHO_WEEKLY_CARDIO_POINTS_GOAL}
              aria-label="Puntos Cardio semanales respecto a 150 puntos recomendados por la OMS"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6B9E88] to-[#4EA89E] transition-all duration-300"
                style={{ width: `${pointsPct}%` }}
              />
            </div>
            <p className="text-xs text-[#95A5B5] leading-relaxed">
              1 pt/min tranquilo · 2 pts/min a paso ágil · Referencia semanal OMS: 150 pts
            </p>
          </div>

          <div className="surface-inset rounded-2xl p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs sm:text-sm font-medium text-[#ECF2F6]">
                Kilómetros acumulados
              </span>
              <span className="font-display text-base sm:text-lg font-semibold text-[#D4A36A] tabular-nums">
                {displayWeekKm.toFixed(1)} / {WHO_WEEKLY_DISTANCE_KM_GOAL} km
              </span>
            </div>
            <div
              className="h-3.5 rounded-full bg-[#19222D] border border-white/[0.08] overflow-hidden"
              role="progressbar"
              aria-valuenow={Math.min(WHO_WEEKLY_DISTANCE_KM_GOAL, displayWeekKm)}
              aria-valuemin={0}
              aria-valuemax={WHO_WEEKLY_DISTANCE_KM_GOAL}
              aria-label="Kilómetros acumulados semanales respecto a 25 km orientativos"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C89D66] to-[#D4A36A] transition-all duration-300"
                style={{ width: `${kmPct}%` }}
              />
            </div>
            <p className="text-xs text-[#95A5B5] leading-relaxed">
              Meta orientativa de ~25 km por semana · cada salida corta también cuenta
            </p>
          </div>
        </div>

        {/* Vista de los 7 días (sin señales negativas) */}
        <div className="grid grid-cols-7 gap-2 pt-1">
          {weeklySummary.days.map((day) => {
            const pts = day.isToday ? day.cardioPoints + liveCardioPoints : day.cardioPoints;
            const fillPct = Math.min(100, Math.round((pts / DAILY_SUGGESTED_CARDIO_POINTS) * 100));
            return (
              <div
                key={day.dateKey}
                className={`rounded-2xl p-2.5 text-center border transition-colors ${
                  day.isToday
                    ? 'bg-[#19222D] border-[#4EA89E]/55'
                    : 'bg-[#11161D] border-white/[0.06]'
                }`}
              >
                <span
                  className={`text-xs block ${
                    day.isToday ? 'text-[#4EA89E] font-semibold' : 'text-[#95A5B5]'
                  }`}
                >
                  {day.label}
                </span>
                <div className="h-10 w-2.5 mx-auto my-2 rounded-full bg-[#19222D] overflow-hidden flex items-end">
                  <div
                    className="w-full rounded-full bg-[#6B9E88]"
                    style={{ height: `${pts > 0 ? Math.max(18, fillPct) : 0}%` }}
                  />
                </div>
                <span className="text-[11px] text-[#ECF2F6]/85 tabular-nums block">
                  {pts > 0 ? `${pts}p` : '—'}
                </span>
              </div>
            );
          })}
        </div>

        {syncNotice && (
          <p className="text-xs text-[#D4A36A] bg-[#11161D] border border-[#D4A36A]/40 rounded-xl px-4 py-3">
            {syncNotice}
          </p>
        )}
      </section>

      {/* Historial de caminatas guardadas */}
      <section className="surface-card rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Footprints className="w-5 h-5 text-[#6B9E88]" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
              Caminatas guardadas
            </h2>
          </div>
          <span className="text-xs sm:text-sm text-[#95A5B5] tabular-nums">
            {logs.length} {logs.length === 1 ? 'salida' : 'salidas'}
          </span>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[#95A5B5]">
            Buscando tus caminatas...
          </p>
        ) : logs.length === 0 ? (
          <div className="surface-inset rounded-2xl p-6 text-center space-y-2">
            <p className="text-sm text-[#ECF2F6]">
              Todavía no anotaste caminatas acá, y no hay ningún apuro.
            </p>
            <p className="text-xs text-[#95A5B5] leading-relaxed max-w-md mx-auto">
              Cuando tengas ganas de dar una vuelta tranquila —aunque sean 5 o 10 minutos— tocá “Empezar caminata” arriba o anotá una salida a mano.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
            {logs.slice(0, 30).map((item) => {
              const mins = Math.max(1, Math.round(item.durationSeconds / 60));
              const briskDominant = item.briskMinutes > item.calmMinutes;
              return (
                <div
                  key={item.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base sm:text-lg font-semibold text-[#4EA89E] tabular-nums">
                        {item.distanceKm.toFixed(2)} km
                      </span>
                      <span className="text-xs text-[#95A5B5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-sm text-[#ECF2F6] tabular-nums">
                        {mins} min
                      </span>
                      <span className="text-xs text-[#95A5B5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-sm font-medium text-[#D4A36A] tabular-nums">
                        +{item.cardioPoints} pts
                      </span>
                      <span className="text-xs text-[#95A5B5]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-[#6B9E88]">
                        {briskDominant ? 'Paso ágil' : 'Ritmo tranquilo'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#95A5B5]">
                      <span className="tabular-nums">{formatWalkDateTime(item.recordedAt)}</span>
                      {item.avgSpeedKmh > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">~{item.avgSpeedKmh.toFixed(1)} km/h</span>
                        </>
                      )}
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
                    onClick={() => void handleDeleteLog(item.id)}
                    aria-label="Borrar caminata"
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-[#11161D] border border-white/[0.08] text-[#95A5B5] hover:text-[#E58A8A] hover:border-[#E58A8A]/40 transition-colors inline-flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
