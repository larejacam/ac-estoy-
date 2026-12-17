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
import { CALM_NOTES_STORAGE_KEY } from '../config/constants';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../config/firebase';
import type { CalmNote } from '../types/app';

function readLocalNotes(): CalmNote[] {
  try {
    const raw = localStorage.getItem(CALM_NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CalmNote[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalNotes(notes: CalmNote[]): void {
  try {
    localStorage.setItem(CALM_NOTES_STORAGE_KEY, JSON.stringify(notes.slice(0, 60)));
  } catch {
    // ignore storage errors
  }
}

function createSafeNoteId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `note_${Date.now()}_${rand}`;
}

export function getLocalCalmNotes(uid?: string): CalmNote[] {
  return readLocalNotes()
    .filter((item) => !uid || item.uid === uid || item.uid === 'local')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function loadCalmNotes(
  uid: string | undefined,
  demoMode: boolean
): Promise<CalmNote[]> {
  const local = getLocalCalmNotes(uid);

  if (demoMode || !db || !uid || !auth?.currentUser || auth.currentUser.uid !== uid) {
    return local;
  }

  const path = `users/${uid}/calmNotes`;
  try {
    const q = query(collection(db, path), where('uid', '==', uid), limit(60));
    const snap = await getDocs(q);
    const remote: CalmNote[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        uid: String(data.uid ?? uid),
        text: String(data.text ?? ''),
        createdAt:
          typeof data.createdAt === 'string'
            ? data.createdAt
            : typeof (data.createdAt as { toDate?: () => Date } | undefined)?.toDate === 'function'
              ? (data.createdAt as { toDate: () => Date }).toDate().toISOString()
              : new Date().toISOString(),
        synced: true,
      };
    });

    const mergedMap = new Map<string, CalmNote>();
    for (const item of local) mergedMap.set(item.id, item);
    for (const item of remote) mergedMap.set(item.id, item);
    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    writeLocalNotes(merged);
    return merged;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addCalmNote(
  text: string,
  uid: string | undefined,
  demoMode: boolean
): Promise<CalmNote> {
  const safeUid = uid || 'local';
  const id = createSafeNoteId();
  const createdAt = new Date().toISOString();
  const cleanText = text.trim().slice(0, 240);

  const note: CalmNote = {
    id,
    uid: safeUid,
    text: cleanText,
    createdAt,
    synced: false,
  };

  const current = readLocalNotes();
  writeLocalNotes([note, ...current]);

  if (!demoMode && db && auth?.currentUser && auth.currentUser.uid === safeUid) {
    const path = `users/${safeUid}/calmNotes/${id}`;
    try {
      await setDoc(doc(db, 'users', safeUid, 'calmNotes', id), {
        id,
        uid: safeUid,
        text: cleanText,
        createdAt: serverTimestamp(),
      });
      note.synced = true;
      writeLocalNotes([note, ...current]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return note;
}

export async function removeCalmNote(
  id: string,
  uid: string | undefined,
  demoMode: boolean
): Promise<void> {
  const filtered = readLocalNotes().filter((item) => item.id !== id);
  writeLocalNotes(filtered);

  if (!demoMode && db && uid && auth?.currentUser && auth.currentUser.uid === uid) {
    const path = `users/${uid}/calmNotes/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'calmNotes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}
