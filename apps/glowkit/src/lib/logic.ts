/** Pure, testable logic: dates, product expiry, streaks, stats. No DOM, no storage. */
import type { AppState, JournalEntry, Product, Routine } from './types';

export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date key "YYYY-MM-DD". */
export function dateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y!, (m ?? 1) - 1, d ?? 1);
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

/** Adds calendar months, clamping to the month's last day (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(key: string, months: number): string {
  const d = parseKey(key);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return dateKey(d);
}

export function daysBetween(fromKey: string, toKey: string): number {
  return Math.round((parseKey(toKey).getTime() - parseKey(fromKey).getTime()) / 86_400_000);
}

export const isValidDateKey = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && dateKey(parseKey(s)) === s;

export function formatDate(key: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
  return parseKey(key).toLocaleDateString(undefined, opts);
}

// ---------- Products ----------

/** The earlier of (opened + PAO) and the printed expiry date, or undefined if neither is known. */
export function productUseBy(p: Pick<Product, 'openedOn' | 'paoMonths' | 'expiresOn'>): string | undefined {
  const candidates: string[] = [];
  if (p.openedOn && p.paoMonths && p.paoMonths > 0) candidates.push(addMonths(p.openedOn, p.paoMonths));
  if (p.expiresOn) candidates.push(p.expiresOn);
  return candidates.sort()[0];
}

export type ProductStatus = 'expired' | 'soon' | 'ok' | 'unknown' | 'finished';

export function productStatus(p: Product, today: string, soonDays: number): { status: ProductStatus; useBy?: string; daysLeft?: number } {
  if (p.finished) return { status: 'finished' };
  const useBy = productUseBy(p);
  if (!useBy) return { status: 'unknown' };
  const daysLeft = daysBetween(today, useBy);
  if (daysLeft < 0) return { status: 'expired', useBy, daysLeft };
  if (daysLeft <= soonDays) return { status: 'soon', useBy, daysLeft };
  return { status: 'ok', useBy, daysLeft };
}

// ---------- Routines ----------

export function routinesForDay(routines: Routine[], key: string): Routine[] {
  const dow = parseKey(key).getDay();
  const order = { am: 0, pm: 2, custom: 1 } as const;
  return routines.filter((r) => r.days.includes(dow) && r.steps.length > 0).sort((a, b) => order[a.period] - order[b.period] || (a.time ?? '').localeCompare(b.time ?? ''));
}

export function routineDone(state: Pick<AppState, 'completions'>, routine: Routine, key: string): boolean {
  const done = state.completions[key]?.[routine.id] ?? [];
  return routine.steps.length > 0 && routine.steps.every((s) => done.includes(s.id));
}

/** Fraction 0..1 of scheduled steps completed on a day, or null when nothing was scheduled. */
export function dayCompletion(state: Pick<AppState, 'completions' | 'routines'>, key: string): number | null {
  const list = routinesForDay(state.routines, key);
  const total = list.reduce((n, r) => n + r.steps.length, 0);
  if (!total) return null;
  const done = list.reduce((n, r) => n + r.steps.filter((s) => (state.completions[key]?.[r.id] ?? []).includes(s.id)).length, 0);
  return done / total;
}

/**
 * Current streak: consecutive days where every scheduled routine was completed.
 * Days with nothing scheduled are skipped (they neither break nor add). Today counts
 * only once complete, so an unfinished today does not break yesterday's streak.
 */
export function currentStreak(state: Pick<AppState, 'completions' | 'routines'>, today: string, maxLookback = 400): number {
  let streak = 0;
  for (let i = 0; i < maxLookback; i++) {
    const key = addDays(today, -i);
    const c = dayCompletion(state, key);
    if (c === null) continue;
    if (c >= 1) streak++;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

export function lastNDays(today: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

export function averageSkin(journal: JournalEntry[], today: string, days: number): number | null {
  const from = addDays(today, -days + 1);
  const list = journal.filter((j) => j.date >= from && j.date <= today);
  if (!list.length) return null;
  return list.reduce((n, j) => n + j.skin, 0) / list.length;
}

export function tagCounts(journal: JournalEntry[], today: string, days: number): [string, number][] {
  const from = addDays(today, -days + 1);
  const counts = new Map<string, number>();
  for (const j of journal) if (j.date >= from && j.date <= today) for (const t of j.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

// ---------- Reminders ----------

export interface DueReminder {
  key: string;
  title: string;
  body: string;
}

/** Reminders that are due now and have not been shown today. Pure: caller records lastNotified. */
export function dueReminders(state: AppState, now: Date): DueReminder[] {
  const today = dateKey(now);
  const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const out: DueReminder[] = [];
  for (const r of routinesForDay(state.routines, today)) {
    if (!r.reminder || !r.time || r.time > hhmm) continue;
    const key = `routine:${r.id}`;
    if (state.lastNotified[key] === today || routineDone(state, r, today)) continue;
    out.push({ key, title: `Time for your ${r.name}`, body: `${r.steps.length} ${r.steps.length === 1 ? 'step' : 'steps'} waiting in GlowKit.` });
  }
  if (state.settings.expiryAlerts && state.lastNotified['expiry'] !== today) {
    const flagged = state.products.filter((p) => ['expired', 'soon'].includes(productStatus(p, today, state.settings.expiryAlertDays).status));
    if (flagged.length) out.push({ key: 'expiry', title: 'Check your shelf', body: `${flagged.length} ${flagged.length === 1 ? 'product needs' : 'products need'} a look: ${flagged.slice(0, 3).map((p) => p.name).join(', ')}.` });
  }
  return out;
}
