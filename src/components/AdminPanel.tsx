import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  RECOMMENDED_FIRESTORE_RULES_SNIPPET,
} from '../config/constants';
import {
  adminDeleteUser,
  adminToggleUserPlan,
  adminToggleUserStatus,
  listAllUsers,
} from '../services/userService';
import type { AppUser } from '../types/app';

interface AdminPanelProps {
  currentUser: AppUser | null;
  demoMode: boolean;
  onUserUpdated: () => Promise<void>;
  onBack: () => void;
}

export function AdminPanel({
  currentUser,
  demoMode,
  onUserUpdated,
  onBack,
}: AdminPanelProps) {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<AppUser | null>(null);
  const [showRules, setShowRules] = useState(false);

  const isAuthorized = Boolean(
    currentUser &&
      currentUser.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  const loadUsers = useCallback(async () => {
    if (!isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await listAllUsers(demoMode);
      setUsers(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el listado de usuarios.'
      );
    } finally {
      setLoading(false);
    }
  }, [demoMode, isAuthorized]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleTogglePlan = async (target: AppUser) => {
    const nextPlan = target.plan === 'plus' ? 'free' : 'plus';
    setBusyUid(target.uid);
    setError(null);
    try {
      await adminToggleUserPlan(target.uid, nextPlan, demoMode);
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, plan: nextPlan } : u))
      );
      if (currentUser?.uid === target.uid) {
        await onUserUpdated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el plan.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleStatus = async (target: AppUser) => {
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    setBusyUid(target.uid);
    setError(null);
    try {
      await adminToggleUserStatus(target.uid, nextStatus, demoMode);
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, status: nextStatus } : u))
      );
      if (currentUser?.uid === target.uid) {
        await onUserUpdated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteUser) return;
    const target = confirmDeleteUser;
    setBusyUid(target.uid);
    setError(null);
    try {
      await adminDeleteUser(target.uid, demoMode);
      setUsers((prev) => prev.filter((u) => u.uid !== target.uid));
      setConfirmDeleteUser(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la cuenta.');
    } finally {
      setBusyUid(null);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-[#1E2630] border border-[#2A3441] p-6 space-y-4">
        <h1 className="font-display text-xl font-semibold text-[#E6ECEF]">
          Acceso restringido
        </h1>
        <p className="text-sm text-[#9AA7B2] leading-relaxed">
          Este panel solo está habilitado para la cuenta administradora ({ADMIN_EMAIL}).
        </p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#6B9E88] text-[#14191F] font-medium text-sm cursor-pointer"
        >
          Volver al inicio
        </button>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q)
    );
  });

  const plusCount = users.filter((u) => u.plan === 'plus').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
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
            <div className="flex items-center gap-2 text-xs text-[#C89D66] font-medium">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Administrador · {ADMIN_EMAIL}</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#E6ECEF]">
              Panel de Administrador
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1E2630] border border-[#2A3441] text-xs font-medium text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-[#6B9E88] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Actualizar lista</span>
        </button>
      </div>

      {/* Summary & Search */}
      <section className="rounded-3xl bg-[#1E2630] border border-[#2A3441] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-sm text-[#9AA7B2] tabular-nums">
            <span>
              <strong className="text-[#E6ECEF] font-semibold">{users.length}</strong> usuarios
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#C89D66] font-semibold">{plusCount}</strong> en Plan Plus
            </span>
            <span aria-hidden="true">·</span>
            <span>{demoMode ? 'Modo demo local' : 'Firestore en vivo'}</span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-[#9AA7B2] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por correo o nombre"
              aria-label="Buscar usuarios"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#14191F] border border-[#2A3441] text-sm text-[#E6ECEF] placeholder:text-[#9AA7B2]/60 focus:outline-none focus:border-[#6B9E88]"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-[#14191F] border border-[#D97C7C]/50 p-4 text-xs text-[#E6ECEF]">
            {error}
          </div>
        )}

        {/* Users List */}
        {loading ? (
          <div className="py-12 text-center text-sm text-[#9AA7B2]">
            Cargando usuarios...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#9AA7B2]">
            No hay usuarios que coincidan con la búsqueda.
          </div>
        ) : (
          <div className="divide-y divide-[#2A3441] border-t border-[#2A3441]">
            {filteredUsers.map((u) => {
              const isBusy = busyUid === u.uid;
              const isSelfAdmin =
                u.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

              return (
                <div
                  key={u.uid}
                  className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-sm sm:text-base text-[#E6ECEF] truncate">
                        {u.displayName}
                      </span>
                      <span className="text-xs text-[#9AA7B2]" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          u.plan === 'plus' ? 'text-[#C89D66]' : 'text-[#9AA7B2]'
                        }`}
                      >
                        {u.plan === 'plus' ? 'Plan Plus' : 'Plan Gratis'}
                      </span>
                      <span className="text-xs text-[#9AA7B2]" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`text-xs ${
                          u.status === 'active' ? 'text-[#6B9E88]' : 'text-[#D97C7C]'
                        }`}
                      >
                        {u.status === 'active' ? 'active' : 'suspended'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#9AA7B2] truncate">{u.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleTogglePlan(u)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                        u.plan === 'plus'
                          ? 'bg-[#14191F] border border-[#2A3441] text-[#E6ECEF] hover:border-[#C89D66]/60'
                          : 'bg-[#C89D66] text-[#14191F] hover:opacity-90'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {u.plan === 'plus' ? 'Desactivar Plus' : 'Activar Plus'}
                      </span>
                    </button>

                    {!isSelfAdmin && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleStatus(u)}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-xs font-medium text-[#9AA7B2] hover:text-[#E6ECEF] hover:border-[#6B9E88]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          {u.status === 'active' ? 'Suspender' : 'Reactivar'}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteUser(u)}
                          aria-label={`Eliminar usuario ${u.email}`}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-xs font-medium text-[#D97C7C] hover:border-[#D97C7C]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Eliminar</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Security Rules Reference */}
      <section className="rounded-3xl bg-[#1E2630] border border-[#2A3441] p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#E6ECEF]">
              Reglas de seguridad recomendadas
            </h2>
            <p className="text-xs text-[#9AA7B2]">
              Desplegadas en <code className="text-[#E6ECEF]">firestore.rules</code> protegiendo acciones de admin para {ADMIN_EMAIL}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-xs font-medium text-[#6B9E88] hover:border-[#6B9E88]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {showRules ? 'Ocultar reglas' : 'Ver reglas'}
          </button>
        </div>

        {showRules && (
          <pre className="overflow-x-auto rounded-2xl bg-[#14191F] border border-[#2A3441] p-4 text-xs text-[#9AA7B2] leading-relaxed font-mono">
            {RECOMMENDED_FIRESTORE_RULES_SNIPPET}
          </pre>
        )}
      </section>

      {/* Custom Delete Confirmation Modal */}
      {confirmDeleteUser && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#1E2630] border border-[#2A3441] p-6 space-y-4">
            <h2
              id="confirm-delete-title"
              className="font-display text-lg font-semibold text-[#E6ECEF]"
            >
              ¿Eliminar este usuario?
            </h2>
            <p className="text-sm text-[#9AA7B2] leading-relaxed">
              Vas a borrar el registro de <strong className="text-[#E6ECEF]">{confirmDeleteUser.email}</strong> de la colección <code className="text-[#E6ECEF]">users</code>. Esta acción no se puede deshacer.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteUser(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#14191F] border border-[#2A3441] text-sm font-medium text-[#E6ECEF] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyUid === confirmDeleteUser.uid}
                onClick={() => void handleConfirmDelete()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D97C7C] text-[#14191F] text-sm font-medium cursor-pointer disabled:opacity-50"
              >
                {busyUid === confirmDeleteUser.uid ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
