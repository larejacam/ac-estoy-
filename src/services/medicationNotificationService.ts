import { MED_REMINDER_STATE_KEY } from '../config/constants';
import { pickNextWarmMedicationMessage } from '../data/medicationMessages';
import type {
  MedicationLog,
  MedicationReminderAlert,
  MedicationSchedule,
} from '../types/app';
import {
  buildDeterministicMedLogId,
  getTodayDateKey,
} from './medicationService';

interface CapacitorLocalNotificationItem {
  id: number;
  title: string;
  body: string;
  schedule?: {
    on?: { weekday?: number; hour: number; minute: number };
    repeats?: boolean;
    allowWhileIdle?: boolean;
  };
  extra?: Record<string, string>;
}

interface CapacitorLocalNotificationsPlugin {
  requestPermissions?: () => Promise<{ display: string }>;
  checkPermissions?: () => Promise<{ display: string }>;
  getPending?: () => Promise<{ notifications: { id: number }[] }>;
  cancel?: (opts: { notifications: { id: number }[] }) => Promise<void>;
  schedule?: (opts: { notifications: CapacitorLocalNotificationItem[] }) => Promise<void>;
  addListener?: (
    eventName: 'localNotificationActionPerformed',
    callback: (event: {
      notification?: { extra?: Record<string, string> };
    }) => void
  ) => Promise<{ remove: () => Promise<void> }>;
}

function getCapacitorLocalNotifications(): CapacitorLocalNotificationsPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (
    window as unknown as {
      Capacitor?: {
        Plugins?: { LocalNotifications?: CapacitorLocalNotificationsPlugin };
      };
    }
  ).Capacitor;
  return cap?.Plugins?.LocalNotifications ?? null;
}

export function isCapacitorNativeNotificationsAvailable(): boolean {
  return Boolean(getCapacitorLocalNotifications());
}

export function getWebNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestMedicationNotificationPermission(): Promise<
  'granted' | 'denied' | 'unsupported'
> {
  const nativePlugin = getCapacitorLocalNotifications();
  if (nativePlugin?.requestPermissions) {
    try {
      const res = await nativePlugin.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const res = await Notification.requestPermission();
    return res === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Sincroniza alarmas locales en Android (Capacitor LocalNotifications)
 * para ejecutarse en segundo plano incluso con la app cerrada.
 */
export async function syncNativeCapacitorMedicationAlarms(
  schedules: MedicationSchedule[]
): Promise<void> {
  const plugin = getCapacitorLocalNotifications();
  if (!plugin?.schedule) return;

  try {
    if (plugin.getPending && plugin.cancel) {
      const pending = await plugin.getPending();
      if (pending.notifications && pending.notifications.length > 0) {
        await plugin.cancel({ notifications: pending.notifications });
      }
    }

    const items: CapacitorLocalNotificationItem[] = [];
    let notifId = 1001;

    for (const med of schedules) {
      if (!med.enabled) continue;
      for (const time of med.times) {
        const [hourStr, minStr] = time.split(':');
        const hour = Number(hourStr);
        const minute = Number(minStr);
        if (!Number.isInteger(hour) || !Number.isInteger(minute)) continue;

        for (const day of med.activeDays) {
          // Capacitor Weekday: 1=Domingo .. 7=Sábado
          const capacitorWeekday = day + 1;
          const noteSuffix = med.note ? ` · ${med.note}` : '';
          items.push({
            id: notifId++,
            title: `Horario de ${med.name} · ${time}${noteSuffix}`,
            body: pickNextWarmMedicationMessage(),
            schedule: {
              on: { weekday: capacitorWeekday, hour, minute },
              repeats: true,
              allowWhileIdle: true,
            },
            extra: {
              action: 'open_med_calendar',
              dateKey: getTodayDateKey(),
              medId: med.id,
              time,
            },
          });
        }
      }
    }

    if (items.length > 0) {
      await plugin.schedule({ notifications: items.slice(0, 60) });
    }
  } catch {
    // Silencioso en entorno web o si faltan permisos
  }
}

export function subscribeNativeMedicationTap(
  onOpenCalendarToday: (dateKey: string) => void
): () => void {
  const plugin = getCapacitorLocalNotifications();
  if (!plugin?.addListener) return () => {};

  let cleanup: (() => Promise<void>) | null = null;
  void plugin
    .addListener('localNotificationActionPerformed', (event) => {
      if (event.notification?.extra?.action === 'open_walk') return;
      const targetDate = event.notification?.extra?.dateKey || getTodayDateKey();
      onOpenCalendarToday(targetDate);
    })
    .then((handle) => {
      cleanup = handle.remove;
    })
    .catch(() => {});

  return () => {
    if (cleanup) void cleanup();
  };
}

function readShownKeys(): Record<string, number> {
  try {
    const raw = localStorage.getItem(MED_REMINDER_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function writeShownKeys(map: Record<string, number>): void {
  try {
    const cutoff = Date.now() - 48 * 60 * 60 * 1000;
    const pruned: Record<string, number> = {};
    for (const [k, v] of Object.entries(map)) {
      if (typeof v === 'number' && v > cutoff) {
        pruned[k] = v;
      }
    }
    localStorage.setItem(MED_REMINDER_STATE_KEY, JSON.stringify(pruned));
  } catch {
    // ignore
  }
}

export function markReminderShown(alertId: string): void {
  const map = readShownKeys();
  map[alertId] = Date.now();
  writeShownKeys(map);
}

/**
 * Revisa si corresponde disparar un recordatorio en el minuto actual
 * (evita repetir avisos ya mostrados o tomas ya marcadas como tomadas/no tomadas).
 */
export function findDueMedicationAlert(
  schedules: MedicationSchedule[],
  logs: MedicationLog[],
  snoozedUntilMap: Record<string, number>
): MedicationReminderAlert | null {
  const now = new Date();
  const todayKey = getTodayDateKey();
  const weekday = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const shownMap = readShownKeys();

  for (const med of schedules) {
    if (!med.enabled) continue;
    if (!med.activeDays.includes(weekday)) continue;

    for (const time of med.times) {
      const [h, m] = time.split(':').map(Number);
      if (!Number.isInteger(h) || !Number.isInteger(m)) continue;
      const schedMinutes = h * 60 + m;

      // Ventana amable de hasta 15 minutos desde la hora pautada
      const diff = currentMinutes - schedMinutes;
      if (diff < 0 || diff > 15) continue;

      const logId = buildDeterministicMedLogId(todayKey, time, med.id);
      const existingLog = logs.find((l) => l.id === logId);
      if (existingLog && (existingLog.status === 'taken' || existingLog.status === 'missed')) {
        continue;
      }

      const snoozeDeadline = snoozedUntilMap[logId];
      if (snoozeDeadline) {
        if (Date.now() < snoozeDeadline) {
          continue;
        }
        // Si venció la posposición, permitimos re-disparar usando una clave nueva
        const snoozeKey = `${logId}_snz_${snoozeDeadline}`;
        if (shownMap[snoozeKey]) continue;
        return {
          id: snoozeKey,
          medId: med.id,
          medName: med.name,
          time,
          dateKey: todayKey,
          note: med.note,
          message: pickNextWarmMedicationMessage(),
          triggeredAt: Date.now(),
        };
      }

      if (shownMap[logId]) continue;

      return {
        id: logId,
        medId: med.id,
        medName: med.name,
        time,
        dateKey: todayKey,
        note: med.note,
        message: pickNextWarmMedicationMessage(),
        triggeredAt: Date.now(),
      };
    }
  }

  return null;
}

export function showWebSystemNotification(
  alert: MedicationReminderAlert,
  onClickOpenCalendar: () => void
): void {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return;
  if (Notification.permission !== 'granted') return;

  try {
    const noteSuffix = alert.note ? ` · ${alert.note}` : '';
    const notif = new Notification(
      `Horario de ${alert.medName} · ${alert.time}${noteSuffix}`,
      {
        body: alert.message,
        tag: alert.id,
      }
    );
    notif.onclick = () => {
      window.focus();
      onClickOpenCalendar();
      notif.close();
    };
  } catch {
    // Algunos WebViews restringen new Notification directo; el banner in-app siempre cubre
  }
}

export function createTestMedicationAlert(
  schedules: MedicationSchedule[]
): MedicationReminderAlert {
  const firstActive = schedules.find((s) => s.enabled) ?? schedules[0];
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  return {
    id: `test_${Date.now()}`,
    medId: firstActive?.id ?? 'demo_med',
    medName: firstActive?.name ?? 'Tu medicación',
    time: firstActive?.times[0] ?? `${hh}:${mm}`,
    dateKey: getTodayDateKey(),
    note: firstActive?.note ?? 'con agua tranquila',
    message: pickNextWarmMedicationMessage(),
    triggeredAt: Date.now(),
  };
}
