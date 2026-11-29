/**
 * Plans and feature access. Everything is free today: no paywall, no purchase code, no network.
 * When a paid tier launches, gate new extras here with hasFeature() so the UI changes in one place.
 *
 * Promise to users (keep it): features that are free today stay free. Privacy controls
 * (export, import, delete all data) are never paid. See docs/glowkit/MOBILE-PUBLISHING-ROADMAP.md, "Free now, paid later".
 */
export type Tier = 'free' | 'plus';

/** Core features: free forever for everyone. */
export const FREE_FEATURES = ['routines', 'shelf', 'journal', 'insights', 'reminders', 'learn', 'themes', 'backup', 'deleteData'] as const;

/** Candidate paid extras (not built yet). Owner decides the final list and price. */
export const PLUS_FEATURES = ['progressPhotos', 'unlimitedHistoryCharts', 'barcodeScan', 'extraThemes', 'multipleProfiles', 'widgets', 'encryptedBackupFile'] as const;

export type Feature = (typeof FREE_FEATURES)[number] | (typeof PLUS_FEATURES)[number];

/** Paid tier is switched off until the owner approves pricing and a store billing setup. */
export const PAID_TIER_ENABLED = false;

export function currentTier(): Tier {
  return 'free';
}

export function hasFeature(f: Feature, tier: Tier = currentTier()): boolean {
  if ((FREE_FEATURES as readonly string[]).includes(f)) return true;
  if (!PAID_TIER_ENABLED) return false; // not built yet, so nothing to unlock
  return tier === 'plus';
}
