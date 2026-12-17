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
import { HEALTH_LOGS_STORAGE_KEY } from '../config/constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../config/firebase';
import type { HealthLog } from '../types/app';

function readLocalLogs(): HealthLog[] {
  try {
    const raw = localStorage.getItem(HEALTH_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HealthLog[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalLogs(logs: HealthLog[]): void {
  try {
    localStorage.setItem(HEALTH_LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 200)));
  } catch {
    // ignore storage errors
  }
}

function createSafeLogId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `log_${Date.now()}_${rand}`;
}

export function getLocalHealthLogs(uid?: string): HealthLog[] {
  return readLocalLogs()
    .filter((item) => !uid || item.uid === uid || item.uid === 'local')
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
}

export async function loadHealthLogs(
  uid: string | undefined,
  demoMode: boolean
): Promise<HealthLog[]> {
  const local = getLocalHealthLogs(uid);

  if (demoMode || !db || !uid || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return local;
  }

  const path = `users/${uid}/healthLogs`;
  try {
    const q = query(
      collection(db, path),
      where('uid', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const remote: HealthLog[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        uid: String(data.uid ?? uid),
        kind: data.kind === 'glucose' ? 'glucose' : 'bp',
        systolic: typeof data.systolic === 'number' ? data.systolic : undefined,
        diastolic: typeof data.diastolic === 'number' ? data.diastolic : undefined,
        pulse: typeof data.pulse === 'number' ? data.pulse : undefined,
        glucose: typeof data.glucose === 'number' ? data.glucose : undefined,
        context: String(data.context ?? ''),
        note: typeof data.note === 'string' ? data.note : undefined,
        recordedAt: String(data.recordedAt ?? new Date().toISOString()),
        synced: true,
      };
    });

    // Fusionar por ID para mantener también cualquier registro local offline
    const mergedMap = new Map<string, HealthLog>();
    for (const item of local) mergedMap.set(item.id, item);
    for (const item of remote) mergedMap.set(item.id, item);
    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      b.recordedAt.localeCompare(a.recordedAt)
    );
    writeLocalLogs(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addHealthLog(
  input: Omit<HealthLog, 'id' | 'recordedAt' | 'createdAt' | 'synced'> & {
    recordedAt?: string;
  },
  demoMode: boolean
): Promise<HealthLog> {
  const safeUid = input.uid || 'local';
  const id = createSafeLogId();
  const parsedDate = input.recordedAt ? new Date(input.recordedAt) : null;
  const recordedAt =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : new Date().toISOString();
  const cleanContext = input.context.trim().slice(0, 80) || 'En reposo';
  const cleanNote = input.note?.trim().slice(0, 200) || undefined;

  const entry: HealthLog = {
    ...input,
    id,
    uid: safeUid,
    context: cleanContext,
    note: cleanNote,
    recordedAt,
    createdAt: recordedAt,
    synced: false,
  };

  const current = readLocalLogs();
  const sortedLocal = [entry, ...current].sort((a, b) =>
    b.recordedAt.localeCompare(a.recordedAt)
  );
  writeLocalLogs(sortedLocal);

  if (!demoMode && db && auth?.currentUser && auth.currentUser.uid === safeUid) {
    const path = `users/${safeUid}/healthLogs/${id}`;
    const payload: Record<string, unknown> = {
      id,
      uid: safeUid,
      kind: entry.kind,
      context: cleanContext,
      recordedAt,
      createdAt: serverTimestamp(),
    };
    if (cleanNote) payload.note = cleanNote;
    if (entry.kind === 'bp') {
      payload.systolic = entry.systolic;
      payload.diastolic = entry.diastolic;
      if (typeof entry.pulse === 'number') payload.pulse = entry.pulse;
    } else {
      payload.glucose = entry.glucose;
    }

    try {
      await setDoc(doc(db, 'users', safeUid, 'healthLogs', id), payload);
      entry.synced = true;
      writeLocalLogs(
        [entry, ...current].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return entry;
}

export async function removeHealthLog(
  id: string,
  uid: string | undefined,
  demoMode: boolean
): Promise<void> {
  const filtered = readLocalLogs().filter((item) => item.id !== id);
  writeLocalLogs(filtered);

  if (!demoMode && db && uid && auth?.currentUser && auth.currentUser.uid === uid) {
    const path = `users/${uid}/healthLogs/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'healthLogs', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}
