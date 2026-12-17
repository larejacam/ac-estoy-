import { useCallback, useEffect, useState } from 'react';
import { HeartHandshake, Plus, Trash2 } from 'lucide-react';
import {
  addCalmNote,
  getLocalCalmNotes,
  loadCalmNotes,
  removeCalmNote,
} from '../services/calmNotesService';
import type { AppUser, CalmNote } from '../types/app';

interface PersonalCalmNotesProps {
  user: AppUser | null;
  demoMode: boolean;
}

const EXAMPLE_SUGGESTIONS = [
  'Ya atravesé momentos así antes y siempre terminan pasando.',
  'Tomar agua fresca y apoyar los pies me vuelve al cuerpo.',
  'No tengo que demostrarle apuro a nadie hoy.',
];

export function PersonalCalmNotes({ user, demoMode }: PersonalCalmNotesProps) {
  const [notes, setNotes] = useState<CalmNote[]>([]);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const list = await loadCalmNotes(user?.uid, demoMode);
      setNotes(list);
    } catch {
      setNotes(getLocalCalmNotes(user?.uid));
    }
  }, [user?.uid, demoMode]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    setSaving(true);
    try {
      const created = await addCalmNote(clean, user?.uid, demoMode);
      setNotes((prev) => [created, ...prev]);
      setDraft('');
    } catch {
      setNotes(getLocalCalmNotes(user?.uid));
      setDraft('');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeCalmNote(id, user?.uid, demoMode);
      setNotes((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setNotes(getLocalCalmNotes(user?.uid));
    }
  };

  return (
    <section
      aria-label="Notas de calma propias"
      className="surface-card rounded-3xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#11161D] border border-white/[0.08] flex items-center justify-center shrink-0">
            <HeartHandshake className="w-4 h-4 text-[#D4A36A]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#ECF2F6]">
              Mis frases de calma
            </h2>
            <p className="text-xs sm:text-sm text-[#95A5B5]">
              Escribí frases cortas que te hagan bien leer cuando te sentís nervioso o acelerado
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          maxLength={240}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ej. Esto es pasajero, ya me voy a sentir mejor..."
          aria-label="Escribí tu nota de calma propia"
          className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#11161D] border border-white/[0.1] text-sm text-[#ECF2F6] placeholder:text-[#95A5B5]/55 focus:outline-none focus:border-[#4EA89E]"
        />
        <button
          type="submit"
          disabled={saving || !draft.trim()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#4EA89E] text-[#11161D] font-semibold text-xs sm:text-sm hover:brightness-105 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Guardando...' : 'Guardar frase'}</span>
        </button>
      </form>

      {notes.length === 0 ? (
        <div className="surface-inset rounded-2xl p-4 space-y-2.5">
          <p className="text-xs sm:text-sm text-[#95A5B5] leading-relaxed">
            Todavía no dejaste frases propias. Podés escribir algo que te haga bien recordar en un mal momento, o tocar una idea para empezar:
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setDraft(s)}
                className="text-left text-xs px-3 py-1.5 rounded-xl bg-[#19222D] border border-white/[0.08] text-[#ECF2F6]/85 hover:border-[#4EA89E]/55 transition-colors cursor-pointer"
              >
                “{s}”
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {notes.map((n) => (
            <div
              key={n.id}
              className="surface-inset rounded-2xl px-4 py-3 flex items-start justify-between gap-3"
            >
              <p className="text-xs sm:text-sm text-[#ECF2F6] leading-relaxed break-words">
                “{n.text}”
              </p>
              <button
                type="button"
                onClick={() => void handleDelete(n.id)}
                aria-label="Borrar nota de calma"
                className="min-h-[32px] min-w-[32px] rounded-lg text-[#95A5B5] hover:text-[#E58A8A] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
