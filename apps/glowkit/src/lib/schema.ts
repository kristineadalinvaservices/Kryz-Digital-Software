/** Validation and migration for stored data and imported backups. Untrusted input is rebuilt field by field, never spread. */
import { isValidDateKey, uid } from './logic';
import { CATEGORIES, DEFAULT_SETTINGS, SCHEMA_VERSION, emptyState, type AppState, type Category, type JournalEntry, type Period, type Product, type Routine, type Settings, type Step } from './types';

const MAX_TEXT = 2000;
const MAX_ITEMS = 5000;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 200): string => (typeof v === 'string' ? v.slice(0, max) : '');
const int = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
const id = (v: unknown): string => (typeof v === 'string' && /^[\w-]{1,64}$/.test(v) ? v : uid());
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v.slice(0, MAX_ITEMS) : []);
const date = (v: unknown): string | undefined => (isValidDateKey(v) ? v : undefined);
const time = (v: unknown): string | undefined => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : undefined);

function step(v: unknown): Step | null {
  if (!isObj(v) || !str(v.name).trim()) return null;
  const s: Step = { id: id(v.id), name: str(v.name, 80).trim() };
  if (typeof v.productId === 'string') s.productId = id(v.productId);
  return s;
}

function routine(v: unknown): Routine | null {
  if (!isObj(v) || !str(v.name).trim()) return null;
  const period: Period = v.period === 'am' || v.period === 'pm' ? v.period : 'custom';
  const days = [...new Set(arr(v.days).filter((d): d is number => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6))].sort();
  return {
    id: id(v.id),
    name: str(v.name, 60).trim(),
    period,
    days: days.length ? days : [0, 1, 2, 3, 4, 5, 6],
    steps: arr(v.steps).map(step).filter((s): s is Step => !!s).slice(0, 30),
    time: time(v.time),
    reminder: v.reminder === true,
  };
}

function product(v: unknown): Product | null {
  if (!isObj(v) || !str(v.name).trim()) return null;
  const category: Category = (CATEGORIES as readonly string[]).includes(v.category as string) ? (v.category as Category) : 'Other';
  const pao = int(v.paoMonths, 0, 120, 0);
  return {
    id: id(v.id),
    name: str(v.name, 80).trim(),
    brand: str(v.brand, 80).trim(),
    category,
    openedOn: date(v.openedOn),
    paoMonths: pao || undefined,
    expiresOn: date(v.expiresOn),
    notes: str(v.notes, MAX_TEXT),
    finished: v.finished === true,
    createdAt: int(v.createdAt, 0, 8.64e15, Date.now()),
  };
}

function entry(v: unknown): JournalEntry | null {
  if (!isObj(v) || !isValidDateKey(v.date)) return null;
  return {
    id: id(v.id),
    date: v.date,
    skin: int(v.skin, 1, 5, 3),
    mood: int(v.mood, 1, 5, 3),
    tags: [...new Set(arr(v.tags).map((t) => str(t, 30).trim()).filter(Boolean))].slice(0, 20),
    note: str(v.note, MAX_TEXT),
  };
}

function settings(v: unknown): Settings {
  const s = isObj(v) ? v : {};
  return {
    theme: s.theme === 'light' || s.theme === 'signature' ? s.theme : 'system',
    reduceMotion: s.reduceMotion === true,
    notifications: s.notifications === true,
    expiryAlerts: s.expiryAlerts !== false,
    expiryAlertDays: int(s.expiryAlertDays, 1, 90, DEFAULT_SETTINGS.expiryAlertDays),
    onboarded: s.onboarded === true,
  };
}

/** Rebuild a full AppState from unknown input. Throws only when the input is not a GlowKit object at all. */
export function sanitizeState(raw: unknown): AppState {
  if (!isObj(raw)) throw new Error('This file is not a GlowKit backup.');
  const migrated = migrate(raw);
  const completions: AppState['completions'] = {};
  if (isObj(migrated.completions)) {
    for (const [day, map] of Object.entries(migrated.completions).slice(0, 3000)) {
      if (!isValidDateKey(day) || !isObj(map)) continue;
      const clean: Record<string, string[]> = {};
      for (const [rid, steps] of Object.entries(map)) if (/^[\w-]{1,64}$/.test(rid)) clean[rid] = arr(steps).filter((s): s is string => typeof s === 'string' && /^[\w-]{1,64}$/.test(s));
      completions[day] = clean;
    }
  }
  const lastNotified: Record<string, string> = {};
  if (isObj(migrated.lastNotified)) for (const [k, d] of Object.entries(migrated.lastNotified)) if (k.length <= 80 && isValidDateKey(d)) lastNotified[k] = d;
  return {
    ...emptyState(),
    routines: arr(migrated.routines).map(routine).filter((r): r is Routine => !!r),
    products: arr(migrated.products).map(product).filter((p): p is Product => !!p),
    journal: arr(migrated.journal).map(entry).filter((j): j is JournalEntry => !!j),
    completions,
    settings: settings(migrated.settings),
    lastNotified,
  };
}

/** Upgrade older stored shapes step by step. Version 1 is the first release, so nothing to do yet. */
function migrate(raw: Record<string, unknown>): Record<string, unknown> {
  const v = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1;
  if (v > SCHEMA_VERSION) throw new Error('This backup was made by a newer GlowKit. Update the app first.');
  return raw;
}

export function exportPayload(state: AppState): string {
  return JSON.stringify({ app: 'GlowKit', exportedAt: new Date().toISOString(), ...state }, null, 2);
}
