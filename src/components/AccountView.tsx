import { useState } from 'react';
import { ArrowLeft, LogIn, LogOut, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { ADMIN_EMAIL } from '../config/constants';
import { hasValidFirebaseConfig } from '../config/firebase';
import type { AppUser } from '../types/app';

interface AccountViewProps {
  user: AppUser | null;
  demoMode: boolean;
  authBusy: boolean;
  authError: string | null;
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

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#1E2630] border border-[#2A3441] text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors inline-flex items-center justify-center cursor-pointer"
          aria-label="Volver al inicio"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#E6ECEF]">
            Tu cuenta
          </h1>
          <p className="text-xs sm:text-sm text-[#9AA7B2]">
            Sincronización con Google, Plan Plus y modo de prueba
          </p>
        </div>
      </div>

      {/* Active User Profile Card */}
      <section className="rounded-3xl bg-[#1E2630] border border-[#2A3441] p-6 space-y-5">
        {user ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#6B9E88] font-medium">
                  {user.isDemo ? 'Sesión en modo demo local' : 'Sesión vinculada con Google'}
                </p>
                <h2 className="font-display text-xl font-semibold text-[#E6ECEF]">
                  {user.displayName}
                </h2>
                <p className="text-sm text-[#9AA7B2]">{user.email}</p>
              </div>

              <div className="flex items-center gap-3 text-xs text-[#9AA7B2]">
                <span className={user.plan === 'plus' ? 'text-[#C89D66] font-medium' : 'text-[#E6ECEF]'}>
                  {user.plan === 'plus' ? 'Plan Plus' : 'Plan Gratis'}
                </span>
                <span aria-hidden="true">·</span>
                <span className={user.status === 'active' ? 'text-[#6B9E88]' : 'text-[#D97C7C]'}>
                  {user.status === 'active' ? 'Cuenta activa' : 'Cuenta suspendida'}
                </span>
              </div>
            </div>

            {user.status === 'suspended' && (
              <div className="rounded-2xl bg-[#14191F] border border-[#D97C7C]/40 p-4 text-sm text-[#E6ECEF]">
                Tu cuenta figura pausada en este momento. Igual podés usar la respiración y los recursos básicos locales.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#2A3441]">
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C89D66] text-[#14191F] font-medium text-sm hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir Panel de Administrador</span>
                </button>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={onLogout}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#14191F] border border-[#2A3441] text-sm font-medium text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <LogOut className="w-4 h-4 text-[#9AA7B2]" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-semibold text-[#E6ECEF]">
                Ingresá cuando quieras
              </h2>
              <p className="text-sm text-[#9AA7B2] leading-relaxed">
                Podés usar la app sin cuenta. Si entrás con Google, guardamos tu perfil y habilitamos el Plan Plus cuando corresponda.
              </p>
            </div>

            {!demoMode && (
              <button
                type="button"
                disabled={authBusy || !hasValidFirebaseConfig}
                onClick={onGoogleLogin}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-[#6B9E88] text-[#14191F] font-medium text-sm hover:bg-[#78AD96] transition-colors inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{authBusy ? 'Conectando...' : 'Continuar con Google'}</span>
              </button>
            )}

            {demoMode && (
              <div className="space-y-3 pt-1">
                <p className="text-xs text-[#C89D66]">
                  Elegí un perfil local para probar todas las vistas de inmediato:
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onDemoLogin('user')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-xs font-medium text-[#E6ECEF] hover:border-[#6B9E88] transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-[#6B9E88]" aria-hidden="true" />
                    <span>Usuario Gratis (Sofía)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDemoLogin('plus_user')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-xs font-medium text-[#E6ECEF] hover:border-[#C89D66] transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#C89D66]" aria-hidden="true" />
                    <span>Usuario Plus (Lucas)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDemoLogin('admin')}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C89D66] text-[#14191F] text-xs font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Admin ({ADMIN_EMAIL})</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {authError && (
          <div className="rounded-2xl bg-[#14191F] border border-[#C89D66]/50 p-3.5 text-xs text-[#E6ECEF] leading-relaxed">
            {authError}
          </div>
        )}
      </section>

      {/* Plan Plus Info */}
      <section className="rounded-3xl bg-[#1E2630] border border-[#2A3441] p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs text-[#C89D66] font-medium">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          <span>Plan Plus</span>
        </div>
        <h2 className="font-display text-lg font-semibold text-[#E6ECEF]">
          Acompañamiento extendido sin ruido
        </h2>
        <p className="text-sm text-[#9AA7B2] leading-relaxed">
          Con el Plan Plus activo sumás el <strong className="text-[#E6ECEF] font-medium">Mazo Calma Profunda</strong> (6 tarjetas extra para madrugada, anclaje sensorial y recuperación) y la actividad <strong className="text-[#E6ECEF] font-medium">Ondas en el agua</strong> dentro de Bajar un cambio.
        </p>
      </section>

      {/* Firebase / Demo Mode Switcher */}
      <section className="rounded-3xl bg-[#1E2630] border border-[#2A3441] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#E6ECEF]">
              Modo de conexión
            </h2>
            <p className="text-xs text-[#9AA7B2] mt-0.5">
              {demoMode
                ? 'Modo demo local activo (datos guardados en este dispositivo)'
                : 'Conectado a Firebase Auth y Cloud Firestore'}
            </p>
          </div>

          <button
            type="button"
            disabled={!hasValidFirebaseConfig && demoMode}
            onClick={() => onToggleDemoMode(!demoMode)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-xs font-medium text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {demoMode ? 'Cambiar a Firebase real' : 'Probar en modo demo local'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowDemoHelp((v) => !v)}
          className="text-xs text-[#6B9E88] hover:underline cursor-pointer"
        >
          {showDemoHelp ? 'Ocultar detalle técnico' : '¿Cómo funciona el modo demo vs Firebase?'}
        </button>

        {showDemoHelp && (
          <p className="text-xs text-[#9AA7B2] leading-relaxed bg-[#14191F] rounded-2xl p-4 border border-[#2A3441]">
            La configuración de Firebase está centralizada en <code className="text-[#E6ECEF]">src/config/firebase.ts</code> y <code className="text-[#E6ECEF]">firebase-applet-config.json</code>. Si todavía no configuraste tus credenciales o querés probar el Panel de Administrador (<code className="text-[#E6ECEF]">{ADMIN_EMAIL}</code>) al instante sin salir de la pantalla, usá el modo demo local.
          </p>
        )}
      </section>
    </div>
  );
}
