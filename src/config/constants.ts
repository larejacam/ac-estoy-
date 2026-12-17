/**
 * Constantes globales de Acá estoy (v0.0.1)
 */

export const APP_NAME = 'Acá estoy';
export const APP_VERSION = '0.0.1';

/**
 * Correo único autorizado como Administrador en la app y en Firestore Security Rules.
 */
export const ADMIN_EMAIL = 'lareja@gmail.com';

/**
 * Clave de almacenamiento local para el modo demo (cuando no se usan credenciales reales o para pruebas rápidas).
 */
export const DEMO_STORAGE_KEY = 'aca_estoy_demo_users_v1';
export const DEMO_SESSION_KEY = 'aca_estoy_demo_session_v1';
export const DEMO_MODE_FLAG_KEY = 'aca_estoy_use_demo_mode_v1';

/**
 * Reglas de Firestore recomendadas (sincronizadas con /firestore.rules):
 * - Solo el dueño (uid) o lareja@gmail.com (email verificado) puede leer su documento /users/{uid}.
 * - Solo lareja@gmail.com puede listar todos los usuarios, cambiar plan ("free" | "plus") o eliminar cuentas.
 * - Un usuario común al crearse siempre arranca con plan "free" y status "active", y no puede auto-asignarse "plus".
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
    }
  }
}`;
