import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  MED_LOGS_STORAGE_KEY,
  MED_SCHEDULES_STORAGE_KEY,
} from '../config/constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../config/firebase';
import type {
  MedicationDoseStatus,
  MedicationLog,
  MedicationSchedule,
} from '../types/app';

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDateKey(): string {
  return formatDateKey(new Date());
}

export function parseDateKeyToLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

export function buildDeterministicMedLogId(
  dateKey: string,
  time: string,
  medId: string
): string {
  const safeDate = dateKey.replace(/[^0-9]/g, '_');
  const safeTime = time.replace(/[^0-9]/g, '');
  const safeMed = medId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 60);
  return `mlog_${safeDate}_${safeTime}_${safeMed}`.slice(0, 128);
}

function createSafeMedId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `med_${Date.now()}_${rand}`;
}

function readLocalSchedules(): MedicationSchedule[] {
  try {
    const raw = localStorage.getItem(MED_SCHEDULES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MedicationSchedule[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSchedules(items: MedicationSchedule[]): void {
  try {
    localStorage.setItem(MED_SCHEDULES_STORAGE_KEY, JSON.stringify(items.slice(0, 50)));
  } catch {
    // ignore storage errors
  }
}

function readLocalMedLogs(): MedicationLog[] {
  try {
    const raw = localStorage.getItem(MED_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MedicationLog[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalMedLogs(items: MedicationLog[]): void {
  try {
    localStorage.setItem(MED_LOGS_STORAGE_KEY, JSON.stringify(items.slice(0, 400)));
  } catch {
    // ignore storage errors
  }
}

export function getLocalMedicationSchedules(uid?: string): MedicationSchedule[] {
  return readLocalSchedules()
    .filter((item) => !uid || item.uid === uid || item.uid === 'local')
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function getLocalMedicationLogs(uid?: string): MedicationLog[] {
  return readLocalMedLogs().filter(
    (item) => !uid || item.uid === uid || item.uid === 'local'
  );
}

export async function loadMedicationSchedules(
  uid: string | undefined,
  demoMode: boolean
): Promise<MedicationSchedule[]> {
  const local = getLocalMedicationSchedules(uid);

  if (demoMode || !db || !uid || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return local;
  }

  const path = `users/${uid}/medications`;
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(50));
    const snap = await getDocs(q);
    const remote: MedicationSchedule[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        uid: String(data.uid ?? uid),
        name: String(data.name ?? ''),
        times: Array.isArray(data.times) ? data.times.map(String) : ['08:00'],
        activeDays: Array.isArray(data.activeDays)
          ? data.activeDays.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
          : [0, 1, 2, 3, 4, 5, 6],
        note: typeof data.note === 'string' && data.note.trim() ? data.note : undefined,
        enabled: data.enabled !== false,
        createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
        synced: true,
      };
    });

    const mergedMap = new Map<string, MedicationSchedule>();
    for (const item of local) mergedMap.set(item.id, item);
    for (const item of remote) mergedMap.set(item.id, item);
    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'es')
    );
    writeLocalSchedules(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMedicationSchedule(
  input: {
    id?: string;
    uid: string;
    name: string;
    times: string[];
    activeDays: number[];
    note?: string;
    enabled: boolean;
  },
  demoMode: boolean
): Promise<MedicationSchedule> {
  const safeUid = input.uid || 'local';
  const nowIso = new Date().toISOString();
  const cleanName = input.name.trim().slice(0, 80);
  const cleanTimes = Array.from(
    new Set(
      input.times
        .map((t) => t.trim())
        .filter((t) => /^\d{2}:\d{2}$/.test(t))
    )
  )
    .sort()
    .slice(0, 8);
  const cleanDays = Array.from(
    new Set(input.activeDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
  ).sort((a, b) => a - b);
  const cleanNote = input.note?.trim().slice(0, 120) || undefined;

  const existingAll = readLocalSchedules();
  const existing = input.id ? existingAll.find((item) => item.id === input.id) : undefined;
  const id = existing?.id || input.id || createSafeMedId();

  const saved: MedicationSchedule = {
    id,
    uid: safeUid,
    name: cleanName,
    times: cleanTimes.length > 0 ? cleanTimes : ['08:00'],
    activeDays: cleanDays.length > 0 ? cleanDays : [0, 1, 2, 3, 4, 5, 6],
    note: cleanNote,
    enabled: input.enabled,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    synced: false,
  };

  const nextLocal = [saved, ...existingAll.filter((item) => item.id !== id)];
  writeLocalSchedules(nextLocal);

  if (!demoMode && db && auth?.currentUser && auth.currentUser.uid === safeUid) {
    const path = `users/${safeUid}/medications/${id}`;
    const ref = doc(db, 'users', safeUid, 'medications', id);

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const updatePayload: Record<string, unknown> = {
          name: saved.name,
          times: saved.times,
          activeDays: saved.activeDays,
          enabled: saved.enabled,
          updatedAt: serverTimestamp(),
        };
        if (saved.note) {
          updatePayload.note = saved.note;
        }
        await updateDoc(ref, updatePayload);
      } else {
        const createPayload: Record<string, unknown> = {
          id,
          uid: safeUid,
          name: saved.name,
          times: saved.times,
          activeDays: saved.activeDays,
          enabled: saved.enabled,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (saved.note) {
          createPayload.note = saved.note;
        }
        await setDoc(ref, createPayload);
      }
      saved.synced = true;
      writeLocalSchedules([saved, ...existingAll.filter((item) => item.id !== id)]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return saved;
}

export async function removeMedicationSchedule(
  id: string,
  uid: string | undefined,
  demoMode: boolean
): Promise<void> {
  const filtered = readLocalSchedules().filter((item) => item.id !== id);
  writeLocalSchedules(filtered);

  if (!demoMode && db && uid && auth?.currentUser && auth.currentUser.uid === uid) {
    const path = `users/${uid}/medications/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'medications', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function loadMedicationLogs(
  uid: string | undefined,
  demoMode: boolean
): Promise<MedicationLog[]> {
  const local = getLocalMedicationLogs(uid);

  if (demoMode || !db || !uid || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return local;
  }

  const path = `users/${uid}/medLogs`;
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(250));
    const snap = await getDocs(q);
    const remote: MedicationLog[] = snap.docs.map((d) => {
      const data = d.data();
      const rawStatus = data.status;
      const status: MedicationDoseStatus =
        rawStatus === 'taken' || rawStatus === 'missed' ? rawStatus : 'pending';
      return {
        id: String(data.id ?? d.id),
        uid: String(data.uid ?? uid),
        medId: String(data.medId ?? ''),
        medName: String(data.medName ?? ''),
        dateKey: String(data.dateKey ?? getTodayDateKey()),
        time: String(data.time ?? '08:00'),
        status,
        updatedAt: new Date().toISOString(),
        synced: true,
      };
    });

    const mergedMap = new Map<string, MedicationLog>();
    for (const item of local) mergedMap.set(item.id, item);
    for (const item of remote) mergedMap.set(item.id, item);
    const merged = Array.from(mergedMap.values());
    writeLocalMedLogs(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setMedicationDoseStatus(
  input: {
    uid: string;
    medId: string;
    medName: string;
    dateKey: string;
    time: string;
    status: MedicationDoseStatus;
  },
  demoMode: boolean
): Promise<MedicationLog> {
  const safeUid = input.uid || 'local';
  const id = buildDeterministicMedLogId(input.dateKey, input.time, input.medId);
  const nowIso = new Date().toISOString();

  const entry: MedicationLog = {
    id,
    uid: safeUid,
    medId: input.medId,
    medName: input.medName.trim().slice(0, 80),
    dateKey: input.dateKey,
    time: input.time,
    status: input.status,
    updatedAt: nowIso,
    synced: false,
  };

  const current = readLocalMedLogs();
  writeLocalMedLogs([entry, ...current.filter((item) => item.id !== id)]);

  if (!demoMode && db && auth?.currentUser && auth.currentUser.uid === safeUid) {
    const path = `users/${safeUid}/medLogs/${id}`;
    const ref = doc(db, 'users', safeUid, 'medLogs', id);

    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          status: entry.status,
          medName: entry.medName,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          id,
          uid: safeUid,
          medId: entry.medId,
          medName: entry.medName,
          dateKey: entry.dateKey,
          time: entry.time,
          status: entry.status,
          updatedAt: serverTimestamp(),
        });
      }
      entry.synced = true;
      writeLocalMedLogs([entry, ...current.filter((item) => item.id !== id)]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return entry;
}
