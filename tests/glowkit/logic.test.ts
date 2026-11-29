import { describe, expect, it } from 'vitest';
import { addMonths, currentStreak, dateKey, dayCompletion, dueReminders, isValidDateKey, productStatus, productUseBy, routinesForDay } from '../../apps/glowkit/src/lib/logic';
import { sanitizeState } from '../../apps/glowkit/src/lib/schema';
import { emptyState, type AppState, type Product, type Routine } from '../../apps/glowkit/src/lib/types';

const routine = (over: Partial<Routine> = {}): Routine => ({ id: 'r1', name: 'AM', period: 'am', days: [0, 1, 2, 3, 4, 5, 6], steps: [{ id: 's1', name: 'Cleanse' }, { id: 's2', name: 'SPF' }], reminder: false, ...over });
const product = (over: Partial<Product> = {}): Product => ({ id: 'p1', name: 'Cream', brand: '', category: 'Moisturizer', notes: '', finished: false, createdAt: 0, ...over });

describe('dates', () => {
  it('adds months and clamps month end', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2026-11-15', 12)).toBe('2027-11-15');
  });
  it('validates date keys', () => {
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('2026-02-28')).toBe(true);
    expect(isValidDateKey('<script>')).toBe(false);
  });
});

describe('product use by', () => {
  it('takes the earlier of PAO and printed expiry', () => {
    expect(productUseBy({ openedOn: '2026-01-10', paoMonths: 6 })).toBe('2026-07-10');
    expect(productUseBy({ openedOn: '2026-01-10', paoMonths: 12, expiresOn: '2026-05-01' })).toBe('2026-05-01');
    expect(productUseBy({})).toBeUndefined();
  });
  it('classifies status', () => {
    const p = product({ openedOn: '2026-01-01', paoMonths: 12 });
    expect(productStatus(p, '2026-12-01', 14).status).toBe('ok');
    expect(productStatus(p, '2026-12-25', 14)).toMatchObject({ status: 'soon', daysLeft: 7 });
    expect(productStatus(p, '2027-01-02', 14).status).toBe('expired');
    expect(productStatus({ ...p, finished: true }, '2027-01-02', 14).status).toBe('finished');
    expect(productStatus(product(), '2027-01-02', 14).status).toBe('unknown');
  });
});

describe('routines and streaks', () => {
  const base = (): AppState => ({ ...emptyState(), routines: [routine()] });
  it('filters by weekday', () => {
    const s = { ...base(), routines: [routine({ days: [1] })] };
    expect(routinesForDay(s.routines, '2026-11-30')).toHaveLength(1); // Monday
    expect(routinesForDay(s.routines, '2026-11-29')).toHaveLength(0); // Sunday
  });
  it('computes completion and streak; unfinished today does not break it', () => {
    const s = base();
    s.completions = { '2026-11-27': { r1: ['s1', 's2'] }, '2026-11-28': { r1: ['s1', 's2'] }, '2026-11-29': { r1: ['s1'] } };
    expect(dayCompletion(s, '2026-11-29')).toBe(0.5);
    expect(currentStreak(s, '2026-11-29')).toBe(2);
    s.completions['2026-11-29'] = { r1: ['s1', 's2'] };
    expect(currentStreak(s, '2026-11-29')).toBe(3);
  });
  it('a missed day ends the streak', () => {
    const s = base();
    s.completions = { '2026-11-26': { r1: ['s1', 's2'] }, '2026-11-28': { r1: ['s1', 's2'] } };
    expect(currentStreak(s, '2026-11-29')).toBe(1);
  });
});

describe('reminders', () => {
  it('fires once a day, after the time, only when not done', () => {
    const s: AppState = { ...emptyState(), routines: [routine({ time: '07:30', reminder: true })] };
    const now = new Date(2026, 10, 29, 7, 31);
    expect(dueReminders(s, new Date(2026, 10, 29, 7, 0))).toHaveLength(0);
    expect(dueReminders(s, now).map((r) => r.key)).toEqual(['routine:r1']);
    expect(dueReminders({ ...s, lastNotified: { 'routine:r1': dateKey(now) } }, now)).toHaveLength(0);
    expect(dueReminders({ ...s, completions: { [dateKey(now)]: { r1: ['s1', 's2'] } } }, now)).toHaveLength(0);
  });
});

describe('import validation', () => {
  it('rejects non objects and newer schema', () => {
    expect(() => sanitizeState([1, 2])).toThrow(/GlowKit/);
    expect(() => sanitizeState({ schemaVersion: 99 })).toThrow(/newer/);
  });
  it('drops malformed items and clamps values', () => {
    const s = sanitizeState({
      routines: [{ name: 'Ok', steps: [{ name: 'A' }, { nope: 1 }], days: [9, 1, 1], time: '25:00' }, { steps: [] }],
      products: [{ name: 'P', category: 'Weird', paoMonths: 9999, openedOn: 'bad' }],
      journal: [{ date: '2026-11-29', skin: 50, tags: ['x', 'x'] }, { date: 'nope' }],
      completions: { '2026-11-29': { r1: ['s1', '<x>'] }, bad: {} },
      settings: { theme: 'neon', expiryAlertDays: -5 },
      __proto__: { polluted: true },
    });
    expect(s.routines).toHaveLength(1);
    expect(s.routines[0]).toMatchObject({ days: [1], time: undefined, steps: [{ name: 'A' }] });
    expect(s.products[0]).toMatchObject({ category: 'Other', paoMonths: 120, openedOn: undefined });
    expect(s.journal).toHaveLength(1);
    expect(s.journal[0]).toMatchObject({ skin: 5, tags: ['x'] });
    expect(s.completions).toEqual({ '2026-11-29': { r1: ['s1'] } });
    expect(s.settings).toMatchObject({ theme: 'system', expiryAlertDays: 1 });
    expect((s as unknown as Record<string, unknown>).polluted).toBeUndefined();
  });
});

import { FREE_FEATURES, hasFeature } from '../../apps/glowkit/src/lib/plan';
describe('plans', () => {
  it('every core feature is free and no paid extra is active yet', () => {
    for (const f of FREE_FEATURES) expect(hasFeature(f)).toBe(true);
    expect(hasFeature('progressPhotos', 'plus')).toBe(false);
  });
});
