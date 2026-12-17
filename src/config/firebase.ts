import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';

type AppletFirebaseConfig = {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  firestoreDatabaseId?: string;
};

const configModules = import.meta.glob<{ default: AppletFirebaseConfig }>(
  '../../firebase-applet-config.json',
  { eager: true }
);
const appletConfig: AppletFirebaseConfig =
  Object.values(configModules)[0]?.default ?? {};

/**
 * ============================================================================
 * CONFIGURACIÓN DE FIREBASE ("Acá estoy")
 * ============================================================================
 * Por defecto lee automáticamente `firebase-applet-config.json` si existe.
 * Si exportás este proyecto a otro repo de GitHub o Capacitor, podés:
 *  1) Pegar tus valores en `firebase-applet-config.json`, o
 *  2) Definir variables `VITE_FIREBASE_*` en `.env`, o
 *  3) Activar el "Modo Demo Local" desde la pestaña Cuenta si todavía no
 *     pegaste credenciales reales.
 */
const envConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID as string | undefined,
};

export const firebaseConfig = {
  apiKey: envConfig.apiKey || appletConfig.apiKey || '',
  authDomain: envConfig.authDomain || appletConfig.authDomain || '',
  projectId: envConfig.projectId || appletConfig.projectId || '',
  storageBucket: envConfig.storageBucket || appletConfig.storageBucket || '',
  messagingSenderId: envConfig.messagingSenderId || appletConfig.messagingSenderId || '',
  appId: envConfig.appId || appletConfig.appId || '',
  firestoreDatabaseId: envConfig.firestoreDatabaseId || appletConfig.firestoreDatabaseId || '',
};

export const hasValidFirebaseConfig = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.includes('YOUR_') &&
    firebaseConfig.projectId !== 'remixed-project-id'
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

if (hasValidFirebaseConfig) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = firebaseConfig.firestoreDatabaseId
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
}

export { app, auth, db, googleProvider };

/**
 * Validación de conexión inicial con Firestore
 */
async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase sin conexión o configuración inválida:', error.message);
    }
  }
}

void testConnection();

/**
 * Manejo estructurado de errores de Firestore
 */
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
