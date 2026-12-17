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
      <div className="max-w-xl mx-auto surface-card rounded-3xl p-6 space-y-4">
        <h1 className="font-display text-xl font-semibold text-[#ECF2F6]">
          Acceso restringido
        </h1>
        <p className="text-sm text-[#95A5B5] leading-relaxed">
          Este panel solo está habilitado para la cuenta administradora ({ADMIN_EMAIL}).
        </p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#4EA89E] text-[#11161D] font-semibold text-sm cursor-pointer"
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
            className="min-h-[44px] min-w-[44px] px-3 rounded-2xl surface-card text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center justify-center cursor-pointer"
            aria-label="Volver al inicio"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-[#D4A36A] font-medium">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Administrador · {ADMIN_EMAIL}</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#ECF2F6]">
              Panel de Administrador
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-2xl surface-card text-xs font-medium text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-[#4EA89E] ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Actualizar lista</span>
        </button>
      </div>

      {/* Summary & Search */}
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-sm text-[#95A5B5] tabular-nums">
            <span>
              <strong className="text-[#ECF2F6] font-semibold">{users.length}</strong> usuarios
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-[#D4A36A] font-semibold">{plusCount}</strong> en Plan Plus
            </span>
            <span aria-hidden="true">·</span>
            <span>{demoMode ? 'Modo demo local' : 'Firestore en vivo'}</span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              className="w-4 h-4 text-[#95A5B5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por correo o nombre"
              aria-label="Buscar usuarios"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#11161D] border border-white/[0.1] text-sm text-[#ECF2F6] placeholder:text-[#95A5B5]/60 focus:outline-none focus:border-[#4EA89E]"
            />
          </div>
        </div>

        {error && (
          <div className="surface-inset rounded-2xl border-[#E58A8A]/40 p-4 text-xs text-[#ECF2F6]">
            {error}
          </div>
        )}

        {/* Users List */}
        {loading ? (
          <div className="py-12 text-center text-sm text-[#95A5B5]">
            Cargando usuarios...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#95A5B5]">
            No hay usuarios que coincidan con la búsqueda.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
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
                      <span className="font-medium text-sm sm:text-base text-[#ECF2F6] truncate">
                        {u.displayName}
                      </span>
                      <span className="text-xs text-[#95A5B5]" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          u.plan === 'plus' ? 'text-[#D4A36A]' : 'text-[#95A5B5]'
                        }`}
                      >
                        {u.plan === 'plus' ? 'Plan Plus' : 'Plan Gratis'}
                      </span>
                      <span className="text-xs text-[#95A5B5]" aria-hidden="true">
                        ·
                      </span>
                      <span
                        className={`text-xs ${
                          u.status === 'active' ? 'text-[#4EA89E]' : 'text-[#E58A8A]'
                        }`}
                      >
                        {u.status === 'active' ? 'active' : 'suspended'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#95A5B5] truncate">{u.email}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleTogglePlan(u)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                        u.plan === 'plus'
                          ? 'bg-[#11161D] border border-white/[0.1] text-[#ECF2F6] hover:border-[#D4A36A]/60'
                          : 'bg-gradient-to-r from-[#D4A36A] to-[#C28D52] text-[#11161D] font-semibold hover:brightness-105'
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
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#95A5B5] hover:text-[#ECF2F6] hover:border-[#4EA89E]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          {u.status === 'active' ? 'Suspender' : 'Reactivar'}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteUser(u)}
                          aria-label={`Eliminar usuario ${u.email}`}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#E58A8A] hover:border-[#E58A8A]/60 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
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
      <section className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#ECF2F6]">
              Reglas de seguridad recomendadas
            </h2>
            <p className="text-xs text-[#95A5B5]">
              Desplegadas en <code className="text-[#ECF2F6]">firestore.rules</code> protegiendo usuarios y registros de salud.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#11161D] border border-white/[0.1] text-xs font-medium text-[#4EA89E] hover:border-[#4EA89E]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {showRules ? 'Ocultar reglas' : 'Ver reglas'}
          </button>
        </div>

        {showRules && (
          <pre className="overflow-x-auto surface-inset rounded-2xl p-4 text-xs text-[#95A5B5] leading-relaxed font-mono">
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
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md surface-card rounded-3xl p-6 space-y-4">
            <h2
              id="confirm-delete-title"
              className="font-display text-lg font-semibold text-[#ECF2F6]"
            >
              ¿Eliminar este usuario?
            </h2>
            <p className="text-sm text-[#95A5B5] leading-relaxed">
              Vas a borrar el registro de <strong className="text-[#ECF2F6]">{confirmDeleteUser.email}</strong> de la colección <code className="text-[#ECF2F6]">users</code>. Esta acción no se puede deshacer.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteUser(null)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#11161D] border border-white/[0.1] text-sm font-medium text-[#ECF2F6] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busyUid === confirmDeleteUser.uid}
                onClick={() => void handleConfirmDelete()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E58A8A] text-[#11161D] text-sm font-semibold cursor-pointer disabled:opacity-50"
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
