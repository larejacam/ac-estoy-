import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  serverTimestamp,
  setDoc,
  updateDoc,
  query,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  DEMO_MODE_FLAG_KEY,
  DEMO_SESSION_KEY,
  DEMO_STORAGE_KEY,
} from '../config/constants';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  hasValidFirebaseConfig,
  OperationType,
} from '../config/firebase';
import type { AppUser, AuthErrorDetail, UserPlan, UserStatus } from '../types/app';

const DEFAULT_DEMO_USERS: AppUser[] = [
  {
    uid: 'demo-admin-lareja',
    email: ADMIN_EMAIL,
    displayName: 'Administrador (La Reja)',
    plan: 'plus',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 14).toISOString(),
    updatedAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    uid: 'demo-user-sofia',
    email: 'sofia.martinez@ejemplo.com',
    displayName: 'Sofía Martínez',
    plan: 'free',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    updatedAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    uid: 'demo-user-lucas',
    email: 'lucas.gomez@ejemplo.com',
    displayName: 'Lucas Gómez',
    plan: 'plus',
    status: 'active',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date().toISOString(),
    isDemo: true,
  },
];

export function isDemoModeEnabled(): boolean {
  if (!hasValidFirebaseConfig) return true;
  try {
    return localStorage.getItem(DEMO_MODE_FLAG_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setDemoModeEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(DEMO_MODE_FLAG_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage restriction
  }
}

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

// ============================================================================
// DEMO LOCAL STORAGE HELPERS
// ============================================================================

function readDemoUsers(): AppUser[] {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(DEFAULT_DEMO_USERS));
      return [...DEFAULT_DEMO_USERS];
    }
    const parsed = JSON.parse(raw) as AppUser[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_DEMO_USERS];
  } catch {
    return [...DEFAULT_DEMO_USERS];
  }
}

function writeDemoUsers(users: AppUser[]): void {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // ignore storage errors
  }
}

export function getDemoCurrentUser(): AppUser | null {
  try {
    const uid = localStorage.getItem(DEMO_SESSION_KEY);
    if (!uid) return null;
    const users = readDemoUsers();
    return users.find((u) => u.uid === uid) ?? null;
  } catch {
    return null;
  }
}

export function signInDemoUser(preset: 'user' | 'admin' | 'plus_user'): AppUser {
  const users = readDemoUsers();
  let targetUid = 'demo-user-sofia';
  if (preset === 'admin') targetUid = 'demo-admin-lareja';
  if (preset === 'plus_user') targetUid = 'demo-user-lucas';

  let found = users.find((u) => u.uid === targetUid);
  if (!found) {
    const fallback = DEFAULT_DEMO_USERS.find((u) => u.uid === targetUid) ?? DEFAULT_DEMO_USERS[1];
    users.push(fallback);
    writeDemoUsers(users);
    found = fallback;
  }

  try {
    localStorage.setItem(DEMO_SESSION_KEY, found.uid);
  } catch {
    // ignore
  }
  return found;
}

export function signOutDemoUser(): void {
  try {
    localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

// ============================================================================
// FIREBASE AUTH + FIRESTORE USER SYNC
// ============================================================================

function sanitizeDisplayName(name?: string | null, email?: string | null): string {
  const candidate = (name || email?.split('@')[0] || 'Usuario').trim();
  return candidate.slice(0, 100) || 'Usuario';
}

function sanitizeEmail(email?: string | null): string {
  return (email || '').trim().slice(0, 160);
}

const inFlightUserSync = new Map<string, Promise<AppUser>>();

export function syncFirebaseUserToFirestore(fbUser: FirebaseUser): Promise<AppUser> {
  const existingPromise = inFlightUserSync.get(fbUser.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = performUserSync(fbUser).finally(() => {
    inFlightUserSync.delete(fbUser.uid);
  });
  inFlightUserSync.set(fbUser.uid, promise);
  return promise;
}

async function performUserSync(fbUser: FirebaseUser): Promise<AppUser> {
  if (!db) {
    throw new Error('Firestore no está inicializado.');
  }

  const userPath = `users/${fbUser.uid}`;
  const userRef = doc(db, 'users', fbUser.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const safeEmail = sanitizeEmail(fbUser.email);
  const safeName = sanitizeDisplayName(fbUser.displayName, safeEmail);

  if (!existingSnap.exists()) {
    const initialPlan: UserPlan = isAdminEmail(safeEmail) ? 'plus' : 'free';
    const initialStatus: UserStatus = 'active';
    try {
      await setDoc(userRef, {
        uid: fbUser.uid,
        email: safeEmail,
        displayName: safeName,
        plan: initialPlan,
        status: initialStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }

    return {
      uid: fbUser.uid,
      email: safeEmail,
      displayName: safeName,
      plan: initialPlan,
      status: initialStatus,
    };
  }

  const data = existingSnap.data();
  const currentPlan: UserPlan = data.plan === 'plus' ? 'plus' : 'free';
  const currentStatus: UserStatus = data.status === 'suspended' ? 'suspended' : 'active';

  // Sincronizar displayName / email si cambiaron en Google
  if (data.displayName !== safeName || data.email !== safeEmail) {
    try {
      await updateDoc(userRef, {
        displayName: safeName,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return {
    uid: fbUser.uid,
    email: safeEmail,
    displayName: safeName,
    plan: currentPlan,
    status: currentStatus,
    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : undefined,
    updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : undefined,
  };
}

export function parseFirebaseAuthError(error: unknown): AuthErrorDetail {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : undefined;
  const rawMessage = error instanceof Error ? error.message : String(error);
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain' || rawMessage.includes('auth/unauthorized-domain')) {
    return {
      code: 'auth/unauthorized-domain',
      hostname,
      message: `Este dominio (${hostname || 'actual'}) todavía no está autorizado en Firebase Auth.`,
    };
  }

  if (code === 'auth/popup-blocked') {
    return {
      code,
      hostname,
      message: 'El navegador bloqueó la ventana de Google. Permití popups o probá el Modo Demo Local.',
    };
  }

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      code,
      hostname,
      message: 'Se cerró el inicio de sesión antes de terminar. Podés reintentar cuando quieras.',
    };
  }

  return {
    code,
    hostname,
    message: rawMessage || 'No pudimos conectar con Google en este momento.',
  };
}

export async function signInWithGoogleAccount(): Promise<AppUser> {
  if (!auth) {
    throw {
      code: 'auth/not-configured',
      message: 'Firebase Auth no está disponible. Podés usar el Modo Demo Local.',
    } satisfies AuthErrorDetail;
  }
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return syncFirebaseUserToFirestore(result.user);
  } catch (error) {
    throw parseFirebaseAuthError(error);
  }
}

export async function signOutAccount(): Promise<void> {
  signOutDemoUser();
  if (auth && auth.currentUser) {
    await signOut(auth);
  }
}

export function subscribeFirebaseAuth(
  onUserChange: (user: AppUser | null) => void,
  onReady: () => void,
  onError: (err: string) => void
): () => void {
  if (!auth) {
    onReady();
    return () => {};
  }

  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      onUserChange(null);
      onReady();
      return;
    }

    try {
      const synced = await syncFirebaseUserToFirestore(fbUser);
      onUserChange(synced);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Error sincronizando tu cuenta.');
    } finally {
      onReady();
    }
  });
}

// ============================================================================
// ADMIN PANEL OPERATIONS (lareja@gmail.com)
// ============================================================================

export async function listAllUsers(demoMode: boolean): Promise<AppUser[]> {
  if (demoMode) {
    return readDemoUsers();
  }
  if (!db) return [];

  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('email'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ''),
        displayName: String(data.displayName ?? 'Usuario'),
        plan: data.plan === 'plus' ? 'plus' : 'free',
        status: data.status === 'suspended' ? 'suspended' : 'active',
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : undefined,
        updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminToggleUserPlan(
  uid: string,
  nextPlan: UserPlan,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    const users = readDemoUsers().map((u) =>
      u.uid === uid ? { ...u, plan: nextPlan, updatedAt: new Date().toISOString() } : u
    );
    writeDemoUsers(users);
    return;
  }

  if (!db) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      plan: nextPlan,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminToggleUserStatus(
  uid: string,
  nextStatus: UserStatus,
  demoMode: boolean
): Promise<void> {
  if (demoMode) {
    const users = readDemoUsers().map((u) =>
      u.uid === uid ? { ...u, status: nextStatus, updatedAt: new Date().toISOString() } : u
    );
    writeDemoUsers(users);
    return;
  }

  if (!db) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteUser(uid: string, demoMode: boolean): Promise<void> {
  if (demoMode) {
    const users = readDemoUsers().filter((u) => u.uid !== uid);
    writeDemoUsers(users);
    return;
  }

  if (!db) return;
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
