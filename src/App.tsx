import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ChevronRight,
  Droplets,
  Footprints,
  HandHeart,
  Home,
  Pill,
  ShieldCheck,
  Sparkles,
  User,
  Wind,
} from 'lucide-react';
import { AccountView } from './components/AccountView';
import { AdminPanel } from './components/AdminPanel';
import { AntiStressGames } from './components/AntiStressGames';
import { BreathingCircle } from './components/BreathingCircle';
import { CalmCardDeck } from './components/CalmCardDeck';
import { DailyWalkView } from './components/DailyWalkView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HealthTrackerView } from './components/HealthTrackerView';
import { MedicationReminderBanner } from './components/MedicationReminderBanner';
import { PersonalCalmNotes } from './components/PersonalCalmNotes';
import { PlanPlusView } from './components/PlanPlusView';
import {
  ADMIN_EMAIL,
  APP_ICON_URL,
  APP_NAME,
  WHO_WEEKLY_CARDIO_POINTS_GOAL,
} from './config/constants';
import { auth } from './config/firebase';
import { getLocalHealthLogs, loadHealthLogs } from './services/healthLogService';
import {
  computeWeeklyWalkSummary,
  getLocalWalkLogs,
  loadWalkLogs,
} from './services/walkLogService';
import { subscribeNativeWalkNotificationTap } from './services/walkNotificationService';
import {
  createTestMedicationAlert,
  findDueMedicationAlert,
  markReminderShown,
  showWebSystemNotification,
  subscribeNativeMedicationTap,
  syncNativeCapacitorMedicationAlarms,
} from './services/medicationNotificationService';
import {
  buildDeterministicMedLogId,
  getLocalMedicationLogs,
  getLocalMedicationSchedules,
  getTodayDateKey,
  loadMedicationLogs,
  loadMedicationSchedules,
  removeMedicationSchedule,
  saveMedicationSchedule,
  setMedicationDoseStatus,
} from './services/medicationService';
import {
  getDemoCurrentUser,
  isAdminEmail,
  isDemoModeEnabled,
  parseFirebaseAuthError,
  setDemoModeEnabled,
  signInDemoUser,
  signInWithGoogleAccount,
  signOutAccount,
  subscribeFirebaseAuth,
  syncFirebaseUserToFirestore,
} from './services/userService';
import type {
  ActiveView,
  AppUser,
  AuthErrorDetail,
  HealthLog,
  MedicationDoseStatus,
  MedicationLog,
  MedicationReminderAlert,
  MedicationSchedule,
  TrackerTab,
  WalkLog,
} from './types/app';
import { playMedicationReminderChime } from './utils/calmAudio';
import { getTimeOfDayGreeting } from './utils/timeGreeting';

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function MainApp() {
  const [view, setView] = useState<ActiveView>('home');
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoModeEnabled());
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorDetail | null>(null);
  const [recentLogs, setRecentLogs] = useState<HealthLog[]>([]);
  const [walkLogs, setWalkLogs] = useState<WalkLog[]>([]);
  const [trackerTab, setTrackerTab] = useState<TrackerTab>('meds');
  const [selectedMedDateKey, setSelectedMedDateKey] = useState<string>(() =>
    getTodayDateKey()
  );
  const [schedules, setSchedules] = useState<MedicationSchedule[]>([]);
  const [medLogs, setMedLogs] = useState<MedicationLog[]>([]);
  const [activeAlert, setActiveAlert] = useState<MedicationReminderAlert | null>(null);
  const [snoozedUntilMap, setSnoozedUntilMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (demoMode) {
      setUser(getDemoCurrentUser());
      setAuthReady(true);
      return;
    }

    setAuthReady(false);
    const unsubscribe = subscribeFirebaseAuth(
      (syncedUser) => setUser(syncedUser),
      () => setAuthReady(true),
      (errMessage) => setAuthError({ message: errMessage })
    );
    return unsubscribe;
  }, [demoMode]);

  useEffect(() => {
    if (!authReady || view !== 'home') return;
    let active = true;
    void loadHealthLogs(user?.uid, demoMode)
      .then((logs) => {
        if (active) setRecentLogs(logs);
      })
      .catch(() => {
        if (active) setRecentLogs(getLocalHealthLogs(user?.uid));
      });
    void loadWalkLogs(user?.uid, demoMode)
      .then((walks) => {
        if (active) setWalkLogs(walks);
      })
      .catch(() => {
        if (active) setWalkLogs(getLocalWalkLogs(user?.uid));
      });
    return () => {
      active = false;
    };
  }, [authReady, view, user?.uid, demoMode]);

  // Cargar esquema de medicación y registros diarios (activos en toda la app para recordatorios)
  useEffect(() => {
    if (!authReady) return;
    let active = true;

    void loadMedicationSchedules(user?.uid, demoMode)
      .then((list) => {
        if (active) setSchedules(list);
      })
      .catch(() => {
        if (active) setSchedules(getLocalMedicationSchedules(user?.uid));
      });

    void loadMedicationLogs(user?.uid, demoMode)
      .then((list) => {
        if (active) setMedLogs(list);
      })
      .catch(() => {
        if (active) setMedLogs(getLocalMedicationLogs(user?.uid));
      });

    return () => {
      active = false;
    };
  }, [authReady, user?.uid, demoMode]);

  const openMedicationCalendarOnDate = useCallback((dateKey: string) => {
    setSelectedMedDateKey(dateKey || getTodayDateKey());
    setTrackerTab('meds');
    setView('tracker');
  }, []);

  // Sincronización nativa Android (Capacitor LocalNotifications) + listener al tocar la notificación
  useEffect(() => {
    if (!authReady) return;
    void syncNativeCapacitorMedicationAlarms(schedules);
  }, [authReady, schedules]);

  useEffect(() => {
    const unsubMed = subscribeNativeMedicationTap((dateKey) => {
      openMedicationCalendarOnDate(dateKey);
    });
    const unsubWalk = subscribeNativeWalkNotificationTap(() => {
      setView('walk');
    });
    return () => {
      unsubMed();
      unsubWalk();
    };
  }, [openMedicationCalendarOnDate]);

  // Revisión periódica cada 20s para disparar recordatorios cálidos a la hora justa
  useEffect(() => {
    if (!authReady || schedules.length === 0) return;

    const checkReminders = () => {
      if (activeAlert) return;
      const due = findDueMedicationAlert(schedules, medLogs, snoozedUntilMap);
      if (!due) return;

      markReminderShown(due.id);
      setActiveAlert(due);
      playMedicationReminderChime();
      showWebSystemNotification(due, () => {
        openMedicationCalendarOnDate(due.dateKey);
      });
    };

    checkReminders();
    const intervalId = window.setInterval(checkReminders, 20000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    authReady,
    schedules,
    medLogs,
    snoozedUntilMap,
    activeAlert,
    openMedicationCalendarOnDate,
  ]);

  const handleToggleDemoMode = (nextDemo: boolean) => {
    setAuthError(null);
    setDemoModeEnabled(nextDemo);
    setDemoMode(nextDemo);
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const synced = await signInWithGoogleAccount();
      setUser(synced);
    } catch (err) {
      if (
        typeof err === 'object' &&
        err !== null &&
        'message' in err &&
        typeof (err as AuthErrorDetail).message === 'string'
      ) {
        setAuthError(err as AuthErrorDetail);
      } else {
        setAuthError(parseFirebaseAuthError(err));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDemoLogin = (preset: 'user' | 'plus_user' | 'admin') => {
    setAuthError(null);
    const demoUser = signInDemoUser(preset);
    setUser(demoUser);
  };

  const handleLogout = async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
      setUser(null);
      if (view === 'admin') {
        setView('home');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const refreshCurrentUser = useCallback(async () => {
    if (demoMode) {
      setUser(getDemoCurrentUser());
      return;
    }
    if (auth?.currentUser) {
      const refreshed = await syncFirebaseUserToFirestore(auth.currentUser);
      setUser(refreshed);
    }
  }, [demoMode]);

  const handleSaveSchedule = async (input: {
    id?: string;
    name: string;
    times: string[];
    activeDays: number[];
    note?: string;
    enabled: boolean;
  }) => {
    try {
      const saved = await saveMedicationSchedule(
        {
          ...input,
          uid: user?.uid || 'local',
        },
        demoMode
      );
      setSchedules((prev) =>
        [saved, ...prev.filter((item) => item.id !== saved.id)].sort((a, b) =>
          a.name.localeCompare(b.name, 'es')
        )
      );
    } catch {
      setSchedules(getLocalMedicationSchedules(user?.uid));
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      await removeMedicationSchedule(id, user?.uid, demoMode);
      setSchedules((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setSchedules(getLocalMedicationSchedules(user?.uid));
    }
  };

  const handleSetDoseStatus = async (input: {
    medId: string;
    medName: string;
    dateKey: string;
    time: string;
    status: MedicationDoseStatus;
  }) => {
    try {
      const updated = await setMedicationDoseStatus(
        {
          ...input,
          uid: user?.uid || 'local',
        },
        demoMode
      );
      setMedLogs((prev) => [updated, ...prev.filter((item) => item.id !== updated.id)]);
    } catch {
      setMedLogs(getLocalMedicationLogs(user?.uid));
    }
  };

  const handleTestReminder = () => {
    const sample = createTestMedicationAlert(schedules);
    setActiveAlert(sample);
    playMedicationReminderChime();
    showWebSystemNotification(sample, () => {
      openMedicationCalendarOnDate(sample.dateKey);
    });
  };

  const handleAlertTaken = (alert: MedicationReminderAlert) => {
    setActiveAlert(null);
    if (!alert.id.startsWith('test_')) {
      void handleSetDoseStatus({
        medId: alert.medId,
        medName: alert.medName,
        dateKey: alert.dateKey,
        time: alert.time,
        status: 'taken',
      });
    }
  };

  const handleAlertMissed = (alert: MedicationReminderAlert) => {
    setActiveAlert(null);
    if (!alert.id.startsWith('test_')) {
      void handleSetDoseStatus({
        medId: alert.medId,
        medName: alert.medName,
        dateKey: alert.dateKey,
        time: alert.time,
        status: 'missed',
      });
    }
  };

  const handleAlertSnooze = (alert: MedicationReminderAlert) => {
    const logId = buildDeterministicMedLogId(alert.dateKey, alert.time, alert.medId);
    setSnoozedUntilMap((prev) => ({
      ...prev,
      [logId]: Date.now() + 10 * 60 * 1000,
    }));
    setActiveAlert(null);
  };

  const userPlan = user?.plan ?? 'free';
  const isAdmin = isAdminEmail(user?.email);
  const firstName = user?.displayName ? user.displayName.split(' ')[0] : undefined;
  const greeting = getTimeOfDayGreeting(firstName);

  const latestBp = recentLogs.find((l) => l.kind === 'bp');
  const latestGlucose = recentLogs.find((l) => l.kind === 'glucose');

  const todayKey = getTodayDateKey();
  const todayWeekday = new Date().getDay();
  const todayScheduledDoses = schedules.flatMap((med) => {
    if (!med.enabled || !med.activeDays.includes(todayWeekday)) return [];
    return med.times.map((time) => ({
      logId: buildDeterministicMedLogId(todayKey, time, med.id),
    }));
  });
  const todayTakenCount = todayScheduledDoses.filter((d) =>
    medLogs.some((l) => l.id === d.logId && l.status === 'taken')
  ).length;
  const todayTotalCount = todayScheduledDoses.length;
  const weeklyWalkSummary = computeWeeklyWalkSummary(walkLogs);

  // Full-screen "Solo respirar" mode
  if (view === 'breathe') {
    return (
      <div className="min-h-dvh-safe bg-calm-canvas text-[#ECF2F6] px-4">
        <div className="max-w-3xl mx-auto">
          <BreathingCircle
            userPlan={userPlan}
            fullScreen
            onToggleFullScreen={() => setView('home')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh-safe bg-calm-canvas text-[#ECF2F6] flex flex-col">
      {/* Top Bar con margen superior seguro para barra de estado/notch Android */}
      <header className="sticky top-0 z-30 bg-[#11161D]/92 backdrop-blur-lg border-b border-[#2A3441]">
        <div className="max-w-6xl mx-auto pt-safe-header pb-3 px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Icon + Wordmark */}
          <button
            type="button"
            onClick={() => setView('home')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#ECF2F6] inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={APP_ICON_URL}
              alt="Acá estoy"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-xl object-cover border border-white/[0.12] shrink-0"
            />
            <span>{APP_NAME}</span>
          </button>

          {/* Zone 2: Desktop concise navigation links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-5 text-sm font-medium text-[#95A5B5]"
          >
            <button
              type="button"
              onClick={() => setView('home')}
              className={`hover:text-[#ECF2F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home' ? 'text-[#ECF2F6] underline underline-offset-8 decoration-[#4EA89E]' : ''
              }`}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => setView('walk')}
              className={`hover:text-[#ECF2F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'walk' ? 'text-[#ECF2F6] underline underline-offset-8 decoration-[#6B9E88]' : ''
              }`}
            >
              Caminar
            </button>
            <button
              type="button"
              onClick={() => setView('games')}
              className={`hover:text-[#ECF2F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'games' ? 'text-[#ECF2F6] underline underline-offset-8 decoration-[#4EA89E]' : ''
              }`}
            >
              Bajar un cambio
            </button>
            <button
              type="button"
              onClick={() => setView('tracker')}
              className={`hover:text-[#ECF2F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'tracker' ? 'text-[#ECF2F6] underline underline-offset-8 decoration-[#4EA89E]' : ''
              }`}
            >
              Pastillas y salud
            </button>
            <button
              type="button"
              onClick={() => setView('plus')}
              className={`hover:text-[#ECF2F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'plus' ? 'text-[#D4A36A] underline underline-offset-8 decoration-[#D4A36A]' : ''
              }`}
            >
              Plan Plus
            </button>
          </nav>

          {/* Zone 3: Top-right panel (Modo Administrador para larejacam@gmail.com + Cuenta) */}
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setView('admin')}
                aria-label="Modo Administrador"
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  view === 'admin'
                    ? 'bg-[#D4A36A] border-[#D4A36A] text-[#11161D]'
                    : 'bg-[#19222D] border-[#D4A36A]/55 text-[#D4A36A] hover:bg-[#D4A36A]/15'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Modo Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setView('account')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#19222D] border border-[#2A3441] text-xs sm:text-sm font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
              <span className="max-w-[110px] truncate">
                {user ? user.displayName.split(' ')[0] : 'Cuenta'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12">
        {!authReady ? (
          <div className="py-20 text-center text-sm text-[#95A5B5]">
            Preparando tu espacio de calma...
          </div>
        ) : (
          <>
            {view === 'home' && (
              <div className="space-y-6 sm:space-y-8">
                {/* Saludo cálido según momento del día */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <span className="text-xs font-medium text-[#4EA89E] block">
                      {greeting.momentLabel}
                    </span>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#ECF2F6] text-balance">
                      {greeting.headline}
                    </h1>
                    <p className="text-sm sm:text-base text-[#95A5B5] leading-relaxed">
                      {greeting.subtitle}
                    </p>
                  </div>

                  {user && (
                    <div className="flex items-center gap-2 text-xs text-[#95A5B5]">
                      <span>{user.displayName}</span>
                      <span aria-hidden="true">·</span>
                      <span className={userPlan === 'plus' ? 'text-[#D4A36A] font-medium' : ''}>
                        {userPlan === 'plus' ? 'Plan Plus' : 'Plan Gratis'}
                      </span>
                      {isAdmin && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setView('admin')}
                            className="text-[#D4A36A] hover:underline cursor-pointer"
                          >
                            Admin ({ADMIN_EMAIL})
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Main 2-column responsive layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* Left: Breathing Circle + Primary CTAs */}
                  <div className="lg:col-span-6 flex flex-col gap-4">
                    <BreathingCircle
                      userPlan={userPlan}
                      onToggleFullScreen={() => setView('breathe')}
                    />

                    {/* Primary Thumb-Zone CTA + Solo Respirar */}
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      <button
                        type="button"
                        onClick={() => setView('games')}
                        className="sm:col-span-3 min-h-[54px] px-5 py-3.5 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-display font-semibold text-sm sm:text-base shadow-[0_12px_28px_-12px_rgba(78,168,158,0.6)] hover:brightness-105 active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
                      >
                        <HandHeart className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>Necesito bajar un cambio</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setView('breathe')}
                        className="sm:col-span-2 min-h-[54px] px-4 py-3.5 rounded-2xl surface-card text-[#ECF2F6] font-medium text-sm hover:border-[#4EA89E]/60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <Wind className="w-4 h-4 text-[#4EA89E] shrink-0" aria-hidden="true" />
                        <span>Pantalla grande</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Swipeable Calm Card Deck */}
                  <div className="lg:col-span-6 flex flex-col">
                    <CalmCardDeck
                      userPlan={userPlan}
                      onOpenAccount={() => setView('account')}
                    />
                  </div>
                </div>

                {/* Cierre útil del Inicio: Resumen rápido claro para gente grande */}
                <section
                  aria-label="Tus controles de hoy"
                  className="surface-card rounded-3xl p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base sm:text-lg font-semibold text-[#ECF2F6]">
                        Tus controles de hoy
                      </h2>
                      <p className="text-xs sm:text-sm text-[#95A5B5] mt-0.5">
                        Tocá cualquiera para anotar tus pastillas, la presión o el azúcar
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setView('tracker')}
                      className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#11161D] border border-white/[0.1] text-xs sm:text-sm font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Ver mis controles</span>
                      <ChevronRight className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => openMedicationCalendarOnDate(todayKey)}
                      className="surface-inset rounded-2xl p-4 flex items-center justify-between gap-3 text-left hover:border-[#D4A36A]/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#19222D] border border-white/[0.08] flex items-center justify-center shrink-0">
                          <Pill className="w-5 h-5 text-[#D4A36A]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs text-[#95A5B5] block">Mis pastillas hoy</span>
                          {schedules.length === 0 ? (
                            <span className="text-sm text-[#ECF2F6]/85 truncate block">
                              Tocá para agregar
                            </span>
                          ) : todayTotalCount === 0 ? (
                            <span className="text-sm text-[#95A5B5] truncate block">
                              Hoy no te toca ninguna
                            </span>
                          ) : (
                            <span
                              className={`font-display text-base font-semibold tabular-nums block ${
                                todayTakenCount === todayTotalCount
                                  ? 'text-emerald-400'
                                  : 'text-[#F07A7A]'
                              }`}
                            >
                              {todayTakenCount} de {todayTotalCount} tomadas
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTrackerTab('bp');
                        setView('tracker');
                      }}
                      className="surface-inset rounded-2xl p-4 flex items-center justify-between gap-3 text-left hover:border-[#4EA89E]/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#19222D] border border-white/[0.08] flex items-center justify-center shrink-0">
                          <Activity className="w-5 h-5 text-[#4EA89E]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs text-[#95A5B5] block">Última presión</span>
                          {latestBp ? (
                            <span className="font-display text-base font-semibold text-[#ECF2F6] tabular-nums block">
                              {latestBp.systolic} / {latestBp.diastolic} mmHg
                            </span>
                          ) : (
                            <span className="text-sm text-[#95A5B5] block">
                              Tocá para anotar
                            </span>
                          )}
                        </div>
                      </div>
                      {latestBp && (
                        <div className="text-right text-xs text-[#95A5B5] shrink-0">
                          <span className="block text-[#D4A36A]">{latestBp.context}</span>
                          <span className="tabular-nums">{formatShortDate(latestBp.recordedAt)}</span>
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTrackerTab('glucose');
                        setView('tracker');
                      }}
                      className="surface-inset rounded-2xl p-4 flex items-center justify-between gap-3 text-left hover:border-[#7C8CE0]/50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#19222D] border border-white/[0.08] flex items-center justify-center shrink-0">
                          <Droplets className="w-5 h-5 text-[#7C8CE0]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs text-[#95A5B5] block">Último azúcar</span>
                          {latestGlucose ? (
                            <span className="font-display text-base font-semibold text-[#ECF2F6] tabular-nums block">
                              {latestGlucose.glucose} mg/dL
                            </span>
                          ) : (
                            <span className="text-sm text-[#95A5B5] block">
                              Tocá para anotar
                            </span>
                          )}
                        </div>
                      </div>
                      {latestGlucose && (
                        <div className="text-right text-xs text-[#95A5B5] shrink-0">
                          <span className="block text-[#D4A36A]">{latestGlucose.context}</span>
                          <span className="tabular-nums">
                            {formatShortDate(latestGlucose.recordedAt)}
                          </span>
                        </div>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setView('walk')}
                      className="surface-inset rounded-2xl p-4 flex items-center justify-between gap-3 text-left hover:border-[#6B9E88]/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#19222D] border border-white/[0.08] flex items-center justify-center shrink-0">
                          <Footprints className="w-5 h-5 text-[#6B9E88]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs text-[#95A5B5] block">Caminata semanal</span>
                          {weeklyWalkSummary.totalCardioPoints > 0 ||
                          weeklyWalkSummary.totalDistanceKm > 0 ? (
                            <span className="font-display text-base font-semibold text-[#ECF2F6] tabular-nums block">
                              {weeklyWalkSummary.totalCardioPoints} / {WHO_WEEKLY_CARDIO_POINTS_GOAL} pts
                            </span>
                          ) : (
                            <span className="text-sm text-[#ECF2F6]/85 truncate block">
                              Salir a caminar
                            </span>
                          )}
                        </div>
                      </div>
                      {weeklyWalkSummary.totalDistanceKm > 0 && (
                        <div className="text-right text-xs text-[#95A5B5] shrink-0">
                          <span className="block text-[#6B9E88] tabular-nums">
                            {weeklyWalkSummary.totalDistanceKm.toFixed(1)} km
                          </span>
                          <span>semana</span>
                        </div>
                      )}
                    </button>
                  </div>
                </section>

                {/* Notas de calma propias */}
                <PersonalCalmNotes user={user} demoMode={demoMode} />
              </div>
            )}

            {view === 'walk' && (
              <DailyWalkView
                user={user}
                demoMode={demoMode}
                initialLogs={walkLogs}
                onLogsChanged={setWalkLogs}
                onBack={() => setView('home')}
              />
            )}

            {view === 'games' && (
              <AntiStressGames
                userPlan={userPlan}
                onBack={() => setView('home')}
                onOpenAccount={() => setView('account')}
              />
            )}

            {view === 'tracker' && (
              <HealthTrackerView
                user={user}
                demoMode={demoMode}
                activeTab={trackerTab}
                onChangeTab={setTrackerTab}
                selectedMedDateKey={selectedMedDateKey}
                onSelectMedDateKey={setSelectedMedDateKey}
                schedules={schedules}
                medLogs={medLogs}
                onSaveSchedule={handleSaveSchedule}
                onDeleteSchedule={handleDeleteSchedule}
                onSetDoseStatus={handleSetDoseStatus}
                onTestReminder={handleTestReminder}
                onBack={() => setView('home')}
              />
            )}

            {view === 'plus' && (
              <PlanPlusView
                user={user}
                onOpenGames={() => setView('games')}
                onOpenAccount={() => setView('account')}
                onBack={() => setView('home')}
              />
            )}

            {view === 'account' && (
              <AccountView
                user={user}
                demoMode={demoMode}
                authBusy={authBusy}
                authError={authError}
                schedules={schedules}
                onSaveSchedule={handleSaveSchedule}
                onDeleteSchedule={handleDeleteSchedule}
                onTestReminder={handleTestReminder}
                onOpenMedCalendar={() => openMedicationCalendarOnDate(getTodayDateKey())}
                onToggleDemoMode={handleToggleDemoMode}
                onGoogleLogin={handleGoogleLogin}
                onDemoLogin={handleDemoLogin}
                onLogout={handleLogout}
                onOpenAdmin={() => setView('admin')}
                onBack={() => setView('home')}
              />
            )}

            {view === 'admin' && (
              <AdminPanel
                currentUser={user}
                demoMode={demoMode}
                onUserUpdated={refreshCurrentUser}
                onBack={() => setView('home')}
              />
            )}
          </>
        )}
      </main>

      {activeAlert && (
        <MedicationReminderBanner
          alert={activeAlert}
          onOpenTodayCalendar={(dateKey) => {
            setActiveAlert(null);
            openMedicationCalendarOnDate(dateKey);
          }}
          onMarkTaken={handleAlertTaken}
          onMarkMissed={handleAlertMissed}
          onSnooze={handleAlertSnooze}
          onDismiss={() => setActiveAlert(null)}
        />
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#11161D]/95 backdrop-blur-lg border-t border-[#2A3441] pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-14">
          <button
            type="button"
            onClick={() => setView('home')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'home' ? 'text-[#4EA89E]' : 'text-[#95A5B5]'
            }`}
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-medium leading-none">Inicio</span>
          </button>

          <button
            type="button"
            onClick={() => setView('walk')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'walk' ? 'text-[#6B9E88]' : 'text-[#95A5B5]'
            }`}
          >
            <Footprints className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-medium leading-none">Caminar</span>
          </button>

          <button
            type="button"
            onClick={() => setView('games')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'games' ? 'text-[#4EA89E]' : 'text-[#95A5B5]'
            }`}
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-medium leading-none">Calma</span>
          </button>

          <button
            type="button"
            onClick={() => setView('tracker')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'tracker' ? 'text-[#4EA89E]' : 'text-[#95A5B5]'
            }`}
          >
            <Pill className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-medium leading-none">Pastillas</span>
          </button>

          <button
            type="button"
            onClick={() => setView('account')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'account' || view === 'admin' || view === 'plus'
                ? 'text-[#D4A36A]'
                : 'text-[#95A5B5]'
            }`}
          >
            <User className="w-5 h-5" aria-hidden="true" />
            <span className="text-[10px] font-medium leading-none">Cuenta</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
