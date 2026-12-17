import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { WALK_LOGS_STORAGE_KEY } from '../config/constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../config/firebase';
import type { WalkDayProgress, WalkLog, WeeklyWalkSummary } from '../types/app';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toWalkDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function readLocalWalks(): WalkLog[] {
  try {
    const raw = localStorage.getItem(WALK_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WalkLog[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalWalks(logs: WalkLog[]): void {
  try {
    localStorage.setItem(WALK_LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 250)));
  } catch {
    // ignorar errores de almacenamiento
  }
}

function createWalkLogId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `walk_${Date.now()}_${rand}`;
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function getLocalWalkLogs(uid?: string): WalkLog[] {
  return readLocalWalks()
    .filter((item) => !uid || item.uid === uid || item.uid === 'local')
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export async function loadWalkLogs(
  uid: string | undefined,
  demoMode: boolean
): Promise<WalkLog[]> {
  const local = getLocalWalkLogs(uid);

  if (demoMode || !db || !uid || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return local;
  }

  const path = `users/${uid}/walkLogs`;
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(120));
    const snap = await getDocs(q);
    const remote: WalkLog[] = snap.docs.map((d) => {
      const data = d.data();
      const recordedAt = String(data.recordedAt ?? new Date().toISOString());
      return {
        id: String(data.id ?? d.id),
        uid: String(data.uid ?? uid),
        dateKey:
          typeof data.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.dateKey)
            ? data.dateKey
            : recordedAt.slice(0, 10),
        distanceKm: typeof data.distanceKm === 'number' ? data.distanceKm : 0,
        durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : 60,
        cardioPoints: typeof data.cardioPoints === 'number' ? data.cardioPoints : 0,
        avgSpeedKmh: typeof data.avgSpeedKmh === 'number' ? data.avgSpeedKmh : 0,
        calmMinutes: typeof data.calmMinutes === 'number' ? data.calmMinutes : 0,
        briskMinutes: typeof data.briskMinutes === 'number' ? data.briskMinutes : 0,
        source: data.source === 'manual' ? 'manual' : 'gps',
        note: typeof data.note === 'string' ? data.note : undefined,
        recordedAt,
        synced: true,
      };
    });

    const mergedMap = new Map<string, WalkLog>();
    for (const item of local) mergedMap.set(item.id, item);
    for (const item of remote) mergedMap.set(item.id, item);
    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      b.recordedAt.localeCompare(a.recordedAt)
    );
    writeLocalWalks(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addWalkLog(
  input: Omit<WalkLog, 'id' | 'dateKey' | 'recordedAt' | 'createdAt' | 'synced'> & {
    recordedAt?: string;
    dateKey?: string;
  },
  demoMode: boolean
): Promise<WalkLog> {
  const safeUid = input.uid || 'local';
  const id = createWalkLogId();
  const parsedDate = input.recordedAt ? new Date(input.recordedAt) : null;
  const effectiveDate =
    parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : new Date();
  const recordedAt = effectiveDate.toISOString();
  const dateKey =
    input.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(input.dateKey)
      ? input.dateKey
      : toWalkDateKey(effectiveDate);

  const distanceKm = Math.min(200, Math.max(0, roundTo(input.distanceKm, 2)));
  const durationSeconds = Math.min(43200, Math.max(1, Math.round(input.durationSeconds)));
  const cardioPoints = Math.min(1500, Math.max(0, Math.round(input.cardioPoints)));
  const avgSpeedKmh = Math.min(35, Math.max(0, roundTo(input.avgSpeedKmh, 1)));
  const calmMinutes = Math.min(720, Math.max(0, Math.round(input.calmMinutes)));
  const briskMinutes = Math.min(720, Math.max(0, Math.round(input.briskMinutes)));
  const cleanNote = input.note?.trim().slice(0, 200) || undefined;

  const entry: WalkLog = {
    id,
    uid: safeUid,
    dateKey,
    distanceKm,
    durationSeconds,
    cardioPoints,
    avgSpeedKmh,
    calmMinutes,
    briskMinutes,
    source: input.source,
    note: cleanNote,
    recordedAt,
    createdAt: recordedAt,
    synced: false,
  };

  const current = readLocalWalks();
  const nextLocal = [entry, ...current].sort((a, b) =>
    b.recordedAt.localeCompare(a.recordedAt)
  );
  writeLocalWalks(nextLocal);

  if (!demoMode && db && auth?.currentUser && auth.currentUser.uid === safeUid) {
    const path = `users/${safeUid}/walkLogs/${id}`;
    const payload: Record<string, unknown> = {
      id,
      uid: safeUid,
      dateKey,
      distanceKm,
      durationSeconds,
      cardioPoints,
      avgSpeedKmh,
      calmMinutes,
      briskMinutes,
      source: entry.source,
      recordedAt,
      createdAt: serverTimestamp(),
    };
    if (cleanNote) payload.note = cleanNote;

    try {
      await setDoc(doc(db, 'users', safeUid, 'walkLogs', id), payload);
      entry.synced = true;
      writeLocalWalks(
        [entry, ...current].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return entry;
}

export async function removeWalkLog(
  id: string,
  uid: string | undefined,
  demoMode: boolean
): Promise<void> {
  const filtered = readLocalWalks().filter((item) => item.id !== id);
  writeLocalWalks(filtered);

  if (!demoMode && db && uid && auth?.currentUser && auth.currentUser.uid === uid) {
    const path = `users/${uid}/walkLogs/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'walkLogs', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

const WEEKDAY_SHORT_LABELS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/**
 * Calcula el resumen semanal OMS (lunes a domingo) con Puntos Cardio y km acumulados.
 */
export function computeWeeklyWalkSummary(
  logs: WalkLog[],
  referenceDate: Date = new Date()
): WeeklyWalkSummary {
  const todayKey = toWalkDateKey(referenceDate);
  const start = new Date(referenceDate);
  start.setHours(0, 0, 0, 0);
  // getDay(): 0 = Dom .. 6 = Sáb -> desplazar para que lunes sea el inicio de semana
  const dayOfWeek = start.getDay();
  const offsetFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  start.setDate(start.getDate() - offsetFromMonday);

  const days: WalkDayProgress[] = [];
  const dayMap = new Map<string, WalkDayProgress>();

  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = toWalkDateKey(d);
    const dayEntry: WalkDayProgress = {
      dateKey: key,
      label: WEEKDAY_SHORT_LABELS[i],
      cardioPoints: 0,
      distanceKm: 0,
      minutes: 0,
      isToday: key === todayKey,
    };
    days.push(dayEntry);
    dayMap.set(key, dayEntry);
  }

  for (const log of logs) {
    const bucket = dayMap.get(log.dateKey);
    if (!bucket) continue;
    bucket.cardioPoints += log.cardioPoints;
    bucket.distanceKm = roundTo(bucket.distanceKm + log.distanceKm, 2);
    bucket.minutes += Math.max(1, Math.round(log.durationSeconds / 60));
  }

  let totalCardioPoints = 0;
  let totalDistanceKm = 0;
  let totalMinutes = 0;
  let activeDaysCount = 0;

  for (const d of days) {
    totalCardioPoints += d.cardioPoints;
    totalDistanceKm = roundTo(totalDistanceKm + d.distanceKm, 2);
    totalMinutes += d.minutes;
    if (d.cardioPoints > 0 || d.distanceKm > 0 || d.minutes > 0) {
      activeDaysCount += 1;
    }
  }

  const todayBucket = dayMap.get(todayKey);

  return {
    weekStartKey: days[0].dateKey,
    weekEndKey: days[6].dateKey,
    totalCardioPoints,
    totalDistanceKm,
    totalMinutes,
    todayCardioPoints: todayBucket?.cardioPoints ?? 0,
    todayDistanceKm: todayBucket?.distanceKm ?? 0,
    todayMinutes: todayBucket?.minutes ?? 0,
    activeDaysCount,
    days,
  };
}
