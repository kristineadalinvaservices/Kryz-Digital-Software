/** App state container: loads from IndexedDB, saves every change, exposes typed actions. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { clearAll, loadRaw, requestPersistence, saveRaw } from './db';
import { dateKey, uid } from './logic';
import { sanitizeState } from './schema';
import { emptyState, type AppState, type JournalEntry, type Product, type Routine, type Settings } from './types';

type Updater = (s: AppState) => AppState;

interface Store {
  state: AppState;
  ready: boolean;
  saveError: boolean;
  update: (fn: Updater) => void;
  actions: ReturnType<typeof makeActions>;
}

const Ctx = createContext<Store | null>(null);

export function starterRoutines(): Routine[] {
  const all = [0, 1, 2, 3, 4, 5, 6];
  const steps = (...names: string[]) => names.map((name) => ({ id: uid(), name }));
  return [
    { id: uid(), name: 'Morning routine', period: 'am', days: all, steps: steps('Cleanse', 'Moisturize', 'Sunscreen'), time: '07:30', reminder: false },
    { id: uid(), name: 'Evening routine', period: 'pm', days: all, steps: steps('Remove makeup', 'Cleanse', 'Moisturize'), time: '21:30', reminder: false },
  ];
}

function makeActions(update: (fn: Updater) => void) {
  return {
    toggleStep(routineId: string, stepId: string, day = dateKey()) {
      update((s) => {
        const dayMap = { ...(s.completions[day] ?? {}) };
        const done = new Set(dayMap[routineId] ?? []);
        if (done.has(stepId)) done.delete(stepId);
        else done.add(stepId);
        dayMap[routineId] = [...done];
        return { ...s, completions: { ...s.completions, [day]: dayMap } };
      });
    },
    completeRoutine(routine: Routine, day = dateKey()) {
      update((s) => ({ ...s, completions: { ...s.completions, [day]: { ...(s.completions[day] ?? {}), [routine.id]: routine.steps.map((x) => x.id) } } }));
    },
    saveRoutine(r: Routine) {
      update((s) => ({ ...s, routines: s.routines.some((x) => x.id === r.id) ? s.routines.map((x) => (x.id === r.id ? r : x)) : [...s.routines, r] }));
    },
    deleteRoutine(id: string) {
      update((s) => ({ ...s, routines: s.routines.filter((x) => x.id !== id) }));
    },
    saveProduct(p: Product) {
      update((s) => ({ ...s, products: s.products.some((x) => x.id === p.id) ? s.products.map((x) => (x.id === p.id ? p : x)) : [p, ...s.products] }));
    },
    deleteProduct(id: string) {
      update((s) => ({
        ...s,
        products: s.products.filter((x) => x.id !== id),
        routines: s.routines.map((r) => ({ ...r, steps: r.steps.map((st) => (st.productId === id ? { id: st.id, name: st.name } : st)) })),
      }));
    },
    saveEntry(e: JournalEntry) {
      update((s) => ({ ...s, journal: [e, ...s.journal.filter((x) => x.id !== e.id)].sort((a, b) => b.date.localeCompare(a.date)) }));
    },
    deleteEntry(id: string) {
      update((s) => ({ ...s, journal: s.journal.filter((x) => x.id !== id) }));
    },
    setSettings(patch: Partial<Settings>) {
      update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
    },
    markNotified(keys: string[], day = dateKey()) {
      update((s) => ({ ...s, lastNotified: { ...s.lastNotified, ...Object.fromEntries(keys.map((k) => [k, day])) } }));
    },
    replaceAll(next: AppState) {
      update(() => next);
    },
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(emptyState);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    loadRaw()
      .then((raw) => {
        if (raw) setState(sanitizeState(raw));
      })
      .catch(() => setSaveError(true))
      .finally(() => {
        loaded.current = true;
        setReady(true);
        void requestPersistence();
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    saveRaw(state).then(
      () => setSaveError(false),
      () => setSaveError(true),
    );
  }, [state]);

  const update = useCallback((fn: Updater) => setState((s) => fn(s)), []);
  const actions = useMemo(() => makeActions(update), [update]);
  const value = useMemo(() => ({ state, ready, saveError, update, actions }), [state, ready, saveError, update, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}

export async function wipeEverything(): Promise<void> {
  await clearAll();
  try {
    localStorage.removeItem('glowkit-theme');
  } catch {
    /* ignore */
  }
}
