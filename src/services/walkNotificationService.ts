import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  DAILY_SUGGESTED_CARDIO_POINTS,
  WALK_MILESTONE_STATE_KEY,
  WHO_WEEKLY_CARDIO_POINTS_GOAL,
  WHO_WEEKLY_DISTANCE_KM_GOAL,
} from '../config/constants';
import {
  pickRandomWalkMessage,
  WALK_DAILY_MILESTONE_MESSAGES,
  WALK_WEEKLY_KM_GOAL_MESSAGES,
  WALK_WEEKLY_POINTS_GOAL_MESSAGES,
} from '../data/walkMessages';
import type { WalkMilestoneKind, WeeklyWalkSummary } from '../types/app';
import { playWalkMilestoneChime } from '../utils/calmAudio';

export interface WalkMilestoneCelebration {
  kind: WalkMilestoneKind;
  title: string;
  message: string;
}

function readMilestoneState(): Record<string, number> {
  try {
    const raw = localStorage.getItem(WALK_MILESTONE_STATE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function writeMilestoneState(map: Record<string, number>): void {
  try {
    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const pruned: Record<string, number> = {};
    for (const [k, v] of Object.entries(map)) {
      if (typeof v === 'number' && v > cutoff) {
        pruned[k] = v;
      }
    }
    localStorage.setItem(WALK_MILESTONE_STATE_KEY, JSON.stringify(pruned));
  } catch {
    // ignorar
  }
}

export async function requestWalkNotificationPermission(): Promise<
  'granted' | 'denied' | 'unsupported'
> {
  if (Capacitor.isNativePlatform()) {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === 'granted') return 'granted';
      const requested = await LocalNotifications.requestPermissions();
      return requested.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    if (Notification.permission === 'granted') return 'granted';
    const res = await Notification.requestPermission();
    return res === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

async function dispatchWalkLocalNotification(
  title: string,
  body: string,
  idSeed: number
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        if (req.display !== 'granted') return;
      }
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 3000 + (Math.abs(idSeed) % 900),
            title,
            body,
            schedule: { at: new Date(Date.now() + 700), allowWhileIdle: true },
            extra: { action: 'open_walk' },
          },
        ],
      });
    } catch {
      // manejo seguro sin bloquear la UI
    }
    return;
  }

  if (typeof window !== 'undefined' && typeof Notification !== 'undefined') {
    if (Notification.permission === 'granted') {
      try {
        new Notification(title, { body });
      } catch {
        // algunos WebViews bloquean new Notification directo
      }
    }
  }
}

/**
 * Evalúa si el progreso actual (acumulado + sesión en curso) alcanzó un hito diario
 * o semanal OMS nuevo y dispara una única felicitación cálida local.
 */
export async function checkAndNotifyWalkMilestones(input: {
  summary: WeeklyWalkSummary;
  liveSessionPoints: number;
  liveSessionKm: number;
  todayKey: string;
}): Promise<WalkMilestoneCelebration | null> {
  const state = readMilestoneState();
  const totalTodayPts = input.summary.todayCardioPoints + input.liveSessionPoints;
  const totalWeekPts = input.summary.totalCardioPoints + input.liveSessionPoints;
  const totalWeekKm = input.summary.totalDistanceKm + input.liveSessionKm;

  const weeklyPtsKey = `week_pts:${input.summary.weekStartKey}`;
  const weeklyKmKey = `week_km:${input.summary.weekStartKey}`;
  const dailyPtsKey = `day_pts:${input.todayKey}`;

  if (totalWeekPts >= WHO_WEEKLY_CARDIO_POINTS_GOAL && !state[weeklyPtsKey]) {
    state[weeklyPtsKey] = Date.now();
    writeMilestoneState(state);
    const title = 'Meta semanal de la OMS alcanzada';
    const message = pickRandomWalkMessage(WALK_WEEKLY_POINTS_GOAL_MESSAGES);
    playWalkMilestoneChime();
    await dispatchWalkLocalNotification(title, message, 150);
    return { kind: 'weekly_cardio_150', title, message };
  }

  if (totalWeekKm >= WHO_WEEKLY_DISTANCE_KM_GOAL && !state[weeklyKmKey]) {
    state[weeklyKmKey] = Date.now();
    writeMilestoneState(state);
    const title = '25 km semanales caminando';
    const message = pickRandomWalkMessage(WALK_WEEKLY_KM_GOAL_MESSAGES);
    playWalkMilestoneChime();
    await dispatchWalkLocalNotification(title, message, 25);
    return { kind: 'weekly_km_25', title, message };
  }

  if (totalTodayPts >= DAILY_SUGGESTED_CARDIO_POINTS && !state[dailyPtsKey]) {
    state[dailyPtsKey] = Date.now();
    writeMilestoneState(state);
    const title = 'Ratito diario cumplido';
    const message = pickRandomWalkMessage(WALK_DAILY_MILESTONE_MESSAGES);
    playWalkMilestoneChime();
    await dispatchWalkLocalNotification(title, message, 22);
    return { kind: 'daily_points', title, message };
  }

  return null;
}

export function subscribeNativeWalkNotificationTap(
  onOpenWalkView: () => void
): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let cleanup: (() => Promise<void>) | null = null;

  void LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    if (event.notification?.extra?.action === 'open_walk') {
      onOpenWalkView();
    }
  })
    .then((handle) => {
      cleanup = handle.remove;
    })
    .catch(() => {});

  return () => {
    if (cleanup) void cleanup();
  };
}
