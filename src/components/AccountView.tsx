import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  LogIn,
  LogOut,
  Pill,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../config/constants';
import { hasValidFirebaseConfig } from '../config/firebase';
import type { AppUser, AuthErrorDetail, MedicationSchedule } from '../types/app';
import { MedicationScheduleManager } from './MedicationScheduleManager';

interface AccountViewProps {
  user: AppUser | null;
  demoMode: boolean;
  authBusy: boolean;
  authError: AuthErrorDetail | null;
  schedules: MedicationSchedule[];
  onSaveSchedule: (input: {
    id?: string;
    name: string;
    times: string[];
    activeDays: number[];
    note?: string;
    enabled: boolean;
  }) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onTestReminder: () => void;
  onOpenMedCalendar: () => void;
  onToggleDemoMode: (next: boolean) => void;
  onGoogleLogin: () => Promise<void>;
  onDemoLogin: (preset: 'user' | 'plus_user' | 'admin') => void;
  onLogout: () => Promise<void>;
  onOpenAdmin: () => void;
  onBack: () => void;
}

export function AccountView({
  user,
  demoMode,
  authBusy,
  authError,
  schedules,
  onSaveSchedule,
  onDeleteSchedule,
  onTestReminder,
  onOpenMedCalendar,
  onToggleDemoMode,
  onGoogleLogin,
  onDemoLogin,
  onLogout,
  onOpenAdmin,
  onBack,
}: AccountViewProps) {
  const [showDemoHelp, setShowDemoHelp] = useState(false);
  const isAdmin = Boolean(
    user && user.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const isUnauthorizedDomain = authError?.code === 'auth/unauthorized-domain';

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] px-3 rounded-2xl surface-card text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center justify-center cursor-pointer"
          aria-label="Volver al inicio"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#ECF2F6]">
            Mi cuenta
          </h1>
          <p className="text-xs sm:text-sm text-[#95A5B5]">
            Tus datos, tus pastillas y cómo se guarda todo
          </p>
        </div>
      </div>

      {/* Active User Profile Card */}
      <section className="surface-card rounded-3xl p-6 space-y-5">
        {user ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#4EA89E] font-medium">
                  {user.isDemo ? 'Sesión en modo demo local' : 'Sesión vinculada con Google'}
                </p>
                <h2 className="font-display text-xl font-semibold text-[#ECF2F6]">
                  {user.displayName}
                </h2>
                <p className="text-sm text-[#95A5B5]">{user.email}</p>
              </div>

              <div className="flex items-center gap-3 text-xs text-[#95A5B5]">
                <span className={user.plan === 'plus' ? 'text-[#D4A36A] font-medium' : 'text-[#ECF2F6]'}>
                  {user.plan === 'plus' ? 'Plan Plus' : 'Plan Gratis'}
                </span>
                <span aria-hidden="true">·</span>
                <span className={user.status === 'active' ? 'text-[#4EA89E]' : 'text-[#E58A8A]'}>
                  {user.status === 'active' ? 'Cuenta activa' : 'Cuenta suspendida'}
                </span>
              </div>
            </div>

            {user.status === 'suspended' && (
              <div className="surface-inset rounded-2xl border-[#E58A8A]/40 p-4 text-sm text-[#ECF2F6]">
                Tu cuenta figura pausada en este momento. Igual podés usar la respiración y los recursos básicos locales.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.08]">
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir Panel de Administrador</span>
                </button>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={onLogout}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#11161D] border border-white/[0.1] text-sm font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <LogOut className="w-4 h-4 text-[#95A5B5]" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
                Ingresá cuando quieras
              </h2>
              <p className="text-sm text-[#95A5B5] leading-relaxed">
                Podés usar la app sin cuenta. Si entrás con Google, guardamos tu perfil, sincronizamos tu seguimiento diario y habilitamos el Plan Plus cuando corresponda.
              </p>
            </div>

            {!demoMode && (
              <button
                type="button"
                disabled={authBusy || !hasValidFirebaseConfig}
                onClick={onGoogleLogin}
                className="min-h-[48px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#4EA89E] to-[#3E948A] text-[#11161D] font-semibold text-sm hover:brightness-105 transition-all inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{authBusy ? 'Conectando...' : 'Continuar con Google'}</span>
              </button>
            )}

            {demoMode && (
              <div className="space-y-3 pt-1">
                <p className="text-xs text-[#D4A36A]">
                  Elegí un perfil local para probar todas las vistas de inmediato:
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onDemoLogin('user')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E] transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
                    <span>Usuario Gratis (Sofía)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDemoLogin('plus_user')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#ECF2F6] hover:border-[#D4A36A] transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#D4A36A]" aria-hidden="true" />
                    <span>Usuario Plus (Lucas)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDemoLogin('admin')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] text-xs font-semibold hover:brightness-105 transition-all inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Admin ({ADMIN_EMAIL})</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Manejo claro de auth/unauthorized-domain y otros errores */}
        {authError && (
          <div className="surface-inset rounded-2xl border-[#D4A36A]/50 p-4 sm:p-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#D4A36A] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed">
                <p className="font-medium text-[#ECF2F6]">
                  {authError.message.startsWith('{') &&
                  authError.message.includes('Missing or insufficient permissions')
                    ? 'La nube devolvió permisos pendientes para tu perfil. Podés reintentar o seguir en Modo Demo Local.'
                    : authError.message}
                </p>

                {isUnauthorizedDomain && (
                  <p className="text-[#95A5B5]">
                    Para habilitar Google Sign-In en este dominio o APK, abrí{' '}
                    <strong className="text-[#ECF2F6] font-medium">
                      Firebase Console → Authentication → Settings → Authorized domains
                    </strong>{' '}
                    y agregá{' '}
                    <code className="px-1.5 py-0.5 rounded bg-[#19222D] text-[#4EA89E]">
                      {authError.hostname || 'localhost'}
                    </code>
                    .
                  </p>
                )}
              </div>
            </div>

            {!demoMode && (
              <button
                type="button"
                onClick={() => {
                  onToggleDemoMode(true);
                  onDemoLogin('user');
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4EA89E]/20 border border-[#4EA89E]/50 text-xs font-medium text-[#ECF2F6] hover:bg-[#4EA89E]/30 transition-colors cursor-pointer"
              >
                Seguir probando en Modo Demo Local
              </button>
            )}
          </div>
        )}
      </section>

      {/* Mi esquema de medicación */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#D4A36A] font-medium">
              <Pill className="w-4 h-4" aria-hidden="true" />
              <span>Pastillas de cada día</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
              Mis pastillas y horarios
            </h2>
            <p className="text-xs sm:text-sm text-[#95A5B5]">
              Cargá qué pastillas tomás y en qué momento. También lo podés ver en Pastillas y salud.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenMedCalendar}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#11161D] border border-white/[0.12] text-xs sm:text-sm font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Calendar className="w-4 h-4 text-[#4EA89E]" aria-hidden="true" />
            <span>Ver mis pastillas de hoy</span>
          </button>
        </div>

        <MedicationScheduleManager
          schedules={schedules}
          onSaveSchedule={onSaveSchedule}
          onDeleteSchedule={onDeleteSchedule}
          onTestReminder={onTestReminder}
        />
      </section>

      {/* Plan Plus Info */}
      <section className="surface-card rounded-3xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs text-[#D4A36A] font-medium">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Plan Plus</span>
        </div>
        <h2 className="font-display text-lg font-semibold text-[#ECF2F6]">
          Acompañamiento extendido sin ruido
        </h2>
        <p className="text-sm text-[#95A5B5] leading-relaxed">
          Con el Plan Plus activo sumás <strong className="text-[#ECF2F6] font-medium">3 mazos temáticos</strong> (Para dormir, Si hay susto y Al cuerpo), ritmo <strong className="text-[#ECF2F6] font-medium">Suspiro largo</strong> con elección directa de sonido natural, <strong className="text-[#ECF2F6] font-medium">Agua y Estrellas</strong> en Bajar un cambio, y resumen para tu médico en Pastillas y salud.
        </p>
      </section>

      {/* Firebase / Demo Mode Switcher */}
      <section className="surface-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#ECF2F6]">
              Cómo se guardan tus datos
            </h2>
            <p className="text-xs sm:text-sm text-[#95A5B5] mt-0.5">
              {demoMode
                ? 'Todo se guarda solo en este teléfono (sin usar internet ni cuenta)'
                : 'Conectado a tu cuenta de Google'}
            </p>
          </div>

          <button
            type="button"
            disabled={!hasValidFirebaseConfig && demoMode}
            onClick={() => onToggleDemoMode(!demoMode)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#11161D] border border-white/[0.12] text-xs sm:text-sm font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {demoMode ? 'Entrar con mi cuenta Google' : 'Usar solo en este teléfono'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowDemoHelp((v) => !v)}
          className="text-xs text-[#4EA89E] hover:underline cursor-pointer"
        >
          {showDemoHelp ? 'Ocultar detalle técnico' : '¿Cómo funciona el modo demo vs Firebase?'}
        </button>

        {showDemoHelp && (
          <p className="text-xs text-[#95A5B5] leading-relaxed surface-inset rounded-2xl p-4">
            La configuración de Firebase está centralizada en <code className="text-[#ECF2F6]">src/config/firebase.ts</code> y <code className="text-[#ECF2F6]">firebase-applet-config.json</code>. Si ves <code className="text-[#D4A36A]">auth/unauthorized-domain</code> en una vista previa o APK, agregá ese dominio en Firebase Console o usá el modo demo local para probar todas las pantallas y el Panel Admin (<code className="text-[#ECF2F6]">{ADMIN_EMAIL}</code>) sin trabas.
          </p>
        )}
      </section>

      <p className="text-center text-xs text-[#95A5B5]/80 pb-2">
        Tu espacio queda guardado tal como lo dejaste. Volvé cuando necesites frenar un minuto.
      </p>
    </div>
  );
}
