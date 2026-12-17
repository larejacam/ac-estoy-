/**
 * Constantes globales de Acá estoy (v0.0.5)
 */

export const APP_NAME = 'Acá estoy';
export const APP_VERSION = '0.0.5';
export const APP_ICON_URL = '/assets/aistudio/Gemini_Generated_Image_96a4848c11d07257_f323a287.jpeg';

/**
 * Latido fijo y calmo (65 lpm, sin selector de velocidad)
 */
export const HEARTBEAT_BPM = 65;
export const HEARTBEAT_INTERVAL_MS = Math.round(60000 / HEARTBEAT_BPM);

/**
 * Correo único autorizado como Administrador en la app y en Firestore Security Rules.
 */
export const ADMIN_EMAIL = 'larejacam@gmail.com';

/**
 * Claves de almacenamiento local
 */
export const DEMO_STORAGE_KEY = 'aca_estoy_demo_users_v1';
export const DEMO_SESSION_KEY = 'aca_estoy_demo_session_v1';
export const DEMO_MODE_FLAG_KEY = 'aca_estoy_use_demo_mode_v1';
export const HEALTH_LOGS_STORAGE_KEY = 'aca_estoy_health_logs_v2';
export const MED_SCHEDULES_STORAGE_KEY = 'aca_estoy_med_schedules_v1';
export const MED_LOGS_STORAGE_KEY = 'aca_estoy_med_logs_v1';
export const CALM_NOTES_STORAGE_KEY = 'aca_estoy_calm_notes_v1';
export const MED_REMINDER_STATE_KEY = 'aca_estoy_med_reminder_state_v1';
export const WALK_LOGS_STORAGE_KEY = 'aca_estoy_walk_logs_v1';
export const WALK_MILESTONE_STATE_KEY = 'aca_estoy_walk_milestones_v1';

/**
 * Referencias semanales OMS (orientativas y sin presión ni culpa)
 */
export const WHO_WEEKLY_CARDIO_POINTS_GOAL = 150;
export const WHO_WEEKLY_DISTANCE_KM_GOAL = 25;
export const DAILY_SUGGESTED_CARDIO_POINTS = 22;

/**
 * URLs opcionales de banco remoto JSON para ampliar frases o datos asombrosos
 * sin inflar el peso de la APK (siempre con fallback automático local).
 */
export const OPTIONAL_REMOTE_CARDS_URL = '';
export const OPTIONAL_REMOTE_FACTS_URL = '';

/**
 * Reglas de Firestore recomendadas (sincronizadas con /firestore.rules):
 * - Solo el dueño (uid) o lareja@gmail.com (email verificado) puede leer su documento /users/{uid}.
 * - Solo el dueño puede leer, crear y borrar sus propios registros en /users/{uid}/healthLogs/{logId}.
 * - Solo lareja@gmail.com puede listar todos los usuarios, cambiar plan ("free" | "plus") o eliminar cuentas.
 */
export const RECOMMENDED_FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} { allow read, write: if false; }
    function isSignedIn() { return request.auth != null && request.auth.token.email_verified == true; }
    function isAdmin() { return isSignedIn() && request.auth.token.email == '${ADMIN_EMAIL}'; }
    match /users/{userId} {
      allow get: if isSignedIn() && (request.auth.uid == userId || isAdmin());
      allow list: if isAdmin();
      allow create: if isSignedIn() && request.auth.uid == userId && request.resource.data.plan == 'free' && request.resource.data.status == 'active';
      allow update: if isAdmin() || (isSignedIn() && request.auth.uid == userId && request.resource.data.plan == resource.data.plan && request.resource.data.status == resource.data.status);
      allow delete: if isAdmin();

      match /healthLogs/{logId} {
        allow read, create, delete: if isSignedIn() && request.auth.uid == userId;
      }
    }
  }
}`;
