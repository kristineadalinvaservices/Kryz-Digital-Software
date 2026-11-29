/** GlowKit data model. Stored locally only (IndexedDB). Bump SCHEMA_VERSION and add a migration in schema.ts when this shape changes. */
export const SCHEMA_VERSION = 1;

export type ThemePref = 'system' | 'light' | 'signature';
export type Period = 'am' | 'pm' | 'custom';

export interface Step {
  id: string;
  name: string;
  productId?: string;
}

export interface Routine {
  id: string;
  name: string;
  period: Period;
  /** Days of week the routine runs, 0 = Sunday. */
  days: number[];
  steps: Step[];
  /** Reminder time "HH:MM" in local time. */
  time?: string;
  reminder: boolean;
}

export const CATEGORIES = ['Cleanser', 'Toner', 'Serum', 'Treatment', 'Moisturizer', 'Sunscreen', 'Eye care', 'Mask', 'Lip care', 'Body', 'Hair', 'Makeup', 'Fragrance', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: Category;
  /** "YYYY-MM-DD" */
  openedOn?: string;
  /** Period after opening in months, as printed on the jar symbol. */
  paoMonths?: number;
  /** Printed expiry date "YYYY-MM-DD". */
  expiresOn?: string;
  notes: string;
  finished: boolean;
  createdAt: number;
}

export const JOURNAL_TAGS = ['Hydrated', 'Glowing', 'Calm', 'Dry', 'Oily', 'Breakout', 'Redness', 'Sensitive', 'Tired', 'Good sleep', 'Stressed', 'Tried new product'] as const;

export interface JournalEntry {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** 1 to 5 */
  skin: number;
  /** 1 to 5 */
  mood: number;
  tags: string[];
  note: string;
}

export interface Settings {
  theme: ThemePref;
  reduceMotion: boolean;
  notifications: boolean;
  expiryAlerts: boolean;
  expiryAlertDays: number;
  onboarded: boolean;
}

export interface AppState {
  schemaVersion: number;
  routines: Routine[];
  products: Product[];
  journal: JournalEntry[];
  /** dateKey -> routineId -> completed step ids */
  completions: Record<string, Record<string, string[]>>;
  settings: Settings;
  /** reminder key -> dateKey last shown, so each reminder fires at most once a day */
  lastNotified: Record<string, string>;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  reduceMotion: false,
  notifications: false,
  expiryAlerts: true,
  expiryAlertDays: 14,
  onboarded: false,
};

export function emptyState(): AppState {
  return { schemaVersion: SCHEMA_VERSION, routines: [], products: [], journal: [], completions: {}, settings: { ...DEFAULT_SETTINGS }, lastNotified: {} };
}
