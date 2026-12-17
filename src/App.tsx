import { useCallback, useEffect, useState } from 'react';
import {
  HandHeart,
  Home,
  ShieldCheck,
  Sparkles,
  User,
  Wind,
} from 'lucide-react';
import { AccountView } from './components/AccountView';
import { AdminPanel } from './components/AdminPanel';
import { AntiStressGames } from './components/AntiStressGames';
import { BreathingCircle } from './components/BreathingCircle';
import { CalmCardDeck } from './components/CalmCardDeck';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ADMIN_EMAIL, APP_NAME } from './config/constants';
import { auth } from './config/firebase';
import {
  getDemoCurrentUser,
  isAdminEmail,
  isDemoModeEnabled,
  setDemoModeEnabled,
  signInDemoUser,
  signInWithGoogleAccount,
  signOutAccount,
  subscribeFirebaseAuth,
  syncFirebaseUserToFirestore,
} from './services/userService';
import type { ActiveView, AppUser } from './types/app';

function MainApp() {
  const [view, setView] = useState<ActiveView>('home');
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoModeEnabled());
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (demoMode) {
      setUser(getDemoCurrentUser());
      setAuthReady(true);
      return;
    }

    setAuthReady(false);
    const unsubscribe = subscribeFirebaseAuth(
      (syncedUser) => setUser(syncedUser),
      () => setAuthReady(true),
      (err) => setAuthError(err)
    );
    return unsubscribe;
  }, [demoMode]);

  const handleToggleDemoMode = (nextDemo: boolean) => {
    setAuthError(null);
    setDemoModeEnabled(nextDemo);
    setDemoMode(nextDemo);
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const synced = await signInWithGoogleAccount();
      setUser(synced);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No pudimos iniciar sesión con Google. Podés probar el modo demo local.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleDemoLogin = (preset: 'user' | 'plus_user' | 'admin') => {
    setAuthError(null);
    const demoUser = signInDemoUser(preset);
    setUser(demoUser);
  };

  const handleLogout = async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
      setUser(null);
      if (view === 'admin') {
        setView('home');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const refreshCurrentUser = useCallback(async () => {
    if (demoMode) {
      setUser(getDemoCurrentUser());
      return;
    }
    if (auth?.currentUser) {
      const refreshed = await syncFirebaseUserToFirestore(auth.currentUser);
      setUser(refreshed);
    }
  }, [demoMode]);

  const userPlan = user?.plan ?? 'free';
  const isAdmin = isAdminEmail(user?.email);

  // Full-screen "Solo respirar" mode
  if (view === 'breathe') {
    return (
      <div className="min-h-dvh bg-[#14191F] text-[#E6ECEF] px-4">
        <div className="max-w-3xl mx-auto">
          <BreathingCircle fullScreen onToggleFullScreen={() => setView('home')} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#14191F] text-[#E6ECEF] flex flex-col">
      {/* Top Bar: Clean 3-zone header */}
      <header className="sticky top-0 z-30 bg-[#14191F]/90 backdrop-blur-md border-b border-[#2A3441]">
        <div className="max-w-6xl mx-auto h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('home')}
            className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#E6ECEF] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {APP_NAME}
          </button>

          {/* Zone 2: Desktop concise navigation links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#9AA7B2]"
          >
            <button
              type="button"
              onClick={() => setView('home')}
              className={`hover:text-[#E6ECEF] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home' ? 'text-[#E6ECEF] underline underline-offset-8 decoration-[#6B9E88]' : ''
              }`}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => setView('games')}
              className={`hover:text-[#E6ECEF] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'games' ? 'text-[#E6ECEF] underline underline-offset-8 decoration-[#6B9E88]' : ''
              }`}
            >
              Bajar un cambio
            </button>
            <button
              type="button"
              onClick={() => setView('breathe')}
              className="hover:text-[#E6ECEF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Solo respirar
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setView('admin')}
                className={`hover:text-[#E6ECEF] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view === 'admin'
                    ? 'text-[#C89D66] underline underline-offset-8 decoration-[#C89D66]'
                    : 'text-[#C89D66]/90'
                }`}
              >
                Panel Admin
              </button>
            )}
          </nav>

          {/* Zone 3: Single primary account action */}
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setView('admin')}
                aria-label="Panel de Administrador"
                className="md:hidden min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1E2630] border border-[#C89D66]/45 text-xs font-medium text-[#C89D66] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setView('account')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1E2630] border border-[#2A3441] text-xs sm:text-sm font-medium text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4 text-[#6B9E88]" aria-hidden="true" />
              <span className="max-w-[110px] truncate">
                {user ? user.displayName.split(' ')[0] : 'Cuenta'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-12">
        {!authReady ? (
          <div className="py-20 text-center text-sm text-[#9AA7B2]">
            Preparando tu espacio de calma...
          </div>
        ) : (
          <>
            {view === 'home' && (
              <div className="space-y-6 sm:space-y-8">
                {/* Quiet Intro & Account Context */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#E6ECEF] text-balance">
                      Estás a salvo en este momento
                    </h1>
                    <p className="text-sm sm:text-base text-[#9AA7B2] leading-relaxed">
                      No hace falta apurarse. Seguí el círculo despacio o deslizá una tarjeta si sentís la cabeza acelerada.
                    </p>
                  </div>

                  {user && (
                    <div className="flex items-center gap-2 text-xs text-[#9AA7B2]">
                      <span>{user.displayName}</span>
                      <span aria-hidden="true">·</span>
                      <span className={userPlan === 'plus' ? 'text-[#C89D66] font-medium' : ''}>
                        {userPlan === 'plus' ? 'Plan Plus' : 'Plan Gratis'}
                      </span>
                      {isAdmin && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setView('admin')}
                            className="text-[#C89D66] hover:underline cursor-pointer"
                          >
                            Admin ({ADMIN_EMAIL})
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Main 2-column responsive layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  {/* Left: Breathing Circle + Primary CTAs */}
                  <div className="lg:col-span-6 flex flex-col gap-5">
                    <BreathingCircle onToggleFullScreen={() => setView('breathe')} />

                    {/* Primary Thumb-Zone CTA + Solo Respirar */}
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                      <button
                        type="button"
                        onClick={() => setView('games')}
                        className="sm:col-span-3 min-h-[54px] px-5 py-3.5 rounded-2xl bg-[#6B9E88] text-[#14191F] font-display font-semibold text-sm sm:text-base hover:bg-[#78AD96] active:scale-[0.99] transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer whitespace-nowrap"
                      >
                        <HandHeart className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>Necesito bajar un cambio</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setView('breathe')}
                        className="sm:col-span-2 min-h-[54px] px-4 py-3.5 rounded-2xl bg-[#1E2630] border border-[#2A3441] text-[#E6ECEF] font-medium text-sm hover:border-[#6B9E88]/60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <Wind className="w-4 h-4 text-[#6B9E88] shrink-0" aria-hidden="true" />
                        <span>Solo respirar</span>
                      </button>
                    </div>
                  </div>

                  {/* Right: Swipeable Calm Card Deck */}
                  <div className="lg:col-span-6 flex flex-col">
                    <CalmCardDeck
                      userPlan={userPlan}
                      onOpenAccount={() => setView('account')}
                    />
                  </div>
                </div>
              </div>
            )}

            {view === 'games' && (
              <AntiStressGames
                userPlan={userPlan}
                onBack={() => setView('home')}
                onOpenAccount={() => setView('account')}
              />
            )}

            {view === 'account' && (
              <AccountView
                user={user}
                demoMode={demoMode}
                authBusy={authBusy}
                authError={authError}
                onToggleDemoMode={handleToggleDemoMode}
                onGoogleLogin={handleGoogleLogin}
                onDemoLogin={handleDemoLogin}
                onLogout={handleLogout}
                onOpenAdmin={() => setView('admin')}
                onBack={() => setView('home')}
              />
            )}

            {view === 'admin' && (
              <AdminPanel
                currentUser={user}
                demoMode={demoMode}
                onUserUpdated={refreshCurrentUser}
                onBack={() => setView('home')}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (compact thumb-zone bar) */}
      <nav
        aria-label="Navegación inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#14191F]/95 backdrop-blur-md border-t border-[#2A3441] pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-14">
          <button
            type="button"
            onClick={() => setView('home')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'home' ? 'text-[#6B9E88]' : 'text-[#9AA7B2]'
            }`}
          >
            <Home className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium leading-none">Inicio</span>
          </button>

          <button
            type="button"
            onClick={() => setView('games')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'games' ? 'text-[#6B9E88]' : 'text-[#9AA7B2]'
            }`}
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium leading-none">Calma</span>
          </button>

          <button
            type="button"
            onClick={() => setView('breathe')}
            className="h-full flex flex-col items-center justify-center gap-1 text-[#9AA7B2] cursor-pointer"
          >
            <Wind className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium leading-none">Respirar</span>
          </button>

          <button
            type="button"
            onClick={() => setView('account')}
            className={`h-full flex flex-col items-center justify-center gap-1 cursor-pointer ${
              view === 'account' || view === 'admin' ? 'text-[#C89D66]' : 'text-[#9AA7B2]'
            }`}
          >
            <User className="w-5 h-5" aria-hidden="true" />
            <span className="text-[11px] font-medium leading-none">Cuenta</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
