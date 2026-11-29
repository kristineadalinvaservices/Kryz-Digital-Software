import { useRef, useState } from 'react';
import { dateKey } from '../lib/logic';
import { downloadText, installPlatform, isStandalone } from '../lib/platform';
import { exportPayload, sanitizeState } from '../lib/schema';
import { useStore, wipeEverything } from '../lib/store';
import { emptyState, type ThemePref } from '../lib/types';
import { Confirm, Icon, PageHeader, useToast } from '../components/ui';
import { useInstallPrompt } from '../lib/install';

export const APP_VERSION = '0.1.0';

export function Settings({ onBack }: { onBack: () => void }) {
  const { state, actions } = useStore();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<'wipe' | null>(null);
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof sanitizeState> | null>(null);
  const s = state.settings;

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5_000_000) return toast('That file is too large to be a GlowKit backup');
    try {
      setPendingImport(sanitizeState(JSON.parse(await f.text())));
    } catch (e) {
      toast(e instanceof Error && e.message.includes('GlowKit') ? e.message : 'That file is not a GlowKit backup');
    } finally {
      if (file.current) file.current.value = '';
    }
  };

  return (
    <section className="page">
      <PageHeader title="Settings and" accent="privacy" onBack={onBack} />

      <article className="card">
        <h2 className="h3">Appearance</h2>
        <div className="segmented full" role="group" aria-label="Theme">
          {(['system', 'light', 'signature'] as ThemePref[]).map((t) => (
            <button key={t} aria-pressed={s.theme === t} onClick={() => actions.setSettings({ theme: t })}>
              {t === 'system' ? 'Match device' : t === 'light' ? 'Light' : 'Dark'}
            </button>
          ))}
        </div>
        <label className="switch top-gap">
          <input type="checkbox" checked={s.reduceMotion} onChange={(e) => actions.setSettings({ reduceMotion: e.target.checked })} />
          Reduce motion
        </label>
      </article>

      <article className="card">
        <h2 className="h3">
          <Icon name="shield" size={18} /> Your data stays on this device
        </h2>
        <ul className="checks">
          <li>No account and no sign up.</li>
          <li>No tracking, ads or analytics.</li>
          <li>GlowKit makes no network requests with your data. Routines, products and journal entries are saved in this browser's storage on this device only.</li>
          <li>Clearing site data or uninstalling the browser app deletes it. Export a backup to keep a copy.</li>
        </ul>
        <div className="btn-row">
          <button className="btn" onClick={() => downloadText(`glowkit-backup-${dateKey()}.json`, exportPayload(state))}>
            <Icon name="download" size={18} /> Export backup
          </button>
          <button className="btn" onClick={() => file.current?.click()}>
            <Icon name="upload" size={18} /> Import backup
          </button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
        </div>
        <button className="btn ghost danger-text top-gap" onClick={() => setConfirm('wipe')}>
          <Icon name="trash" size={18} /> Delete all my data
        </button>
      </article>

      <InstallCard />

      <article className="card">
        <h2 className="h3">About</h2>
        <p className="muted small">
          GlowKit {APP_VERSION} by Kryz Digital Partners. A personal organizer for your routines and products. It is not medical advice and does not diagnose or treat any condition.
        </p>
      </article>

      {confirm === 'wipe' && (
        <Confirm
          title="Delete everything?"
          body="This removes all routines, products, journal entries and settings from this device. It cannot be undone. Export a backup first if you want a copy."
          confirmLabel="Delete everything"
          onCancel={() => setConfirm(null)}
          onConfirm={async () => {
            await wipeEverything();
            actions.replaceAll(emptyState());
            setConfirm(null);
            toast('All data deleted');
          }}
        />
      )}
      {pendingImport && (
        <Confirm
          title="Replace your data with this backup?"
          body={`The backup has ${pendingImport.routines.length} routines, ${pendingImport.products.length} products and ${pendingImport.journal.length} journal entries. Everything currently in GlowKit on this device will be replaced.`}
          confirmLabel="Replace"
          onCancel={() => setPendingImport(null)}
          onConfirm={() => {
            actions.replaceAll({ ...pendingImport, settings: { ...pendingImport.settings, onboarded: true } });
            setPendingImport(null);
            toast('Backup restored');
          }}
        />
      )}
    </section>
  );
}

export function InstallCard() {
  const { canPrompt, prompt } = useInstallPrompt();
  const platform = installPlatform();
  if (isStandalone()) {
    return (
      <article className="card">
        <h2 className="h3">
          <Icon name="phone" size={18} /> Installed
        </h2>
        <p className="muted">GlowKit is running as an app on this device and works offline.</p>
      </article>
    );
  }
  return (
    <article className="card" id="install">
      <h2 className="h3">
        <Icon name="phone" size={18} /> Install GlowKit
      </h2>
      <p className="muted">Free, no app store needed. It opens full screen and works offline.</p>
      {canPrompt && (
        <button className="btn primary" onClick={() => void prompt()}>
          Install app
        </button>
      )}
      <details open={platform === 'ios'}>
        <summary>iPhone and iPad (Safari)</summary>
        <ol>
          <li>Open GlowKit in Safari.</li>
          <li>Tap the Share button.</li>
          <li>Scroll and tap Add to Home Screen.</li>
          <li>Tap Add. Open GlowKit from your Home Screen.</li>
        </ol>
      </details>
      <details open={platform === 'android'}>
        <summary>Android (Chrome)</summary>
        <ol>
          <li>Open GlowKit in Chrome.</li>
          <li>Tap Install app when it appears, or open the three dot menu.</li>
          <li>Tap Install app or Add to Home screen, then Install.</li>
        </ol>
      </details>
      <details open={platform === 'desktop'}>
        <summary>Computer (Chrome or Edge)</summary>
        <ol>
          <li>Click the install icon at the right of the address bar.</li>
          <li>Click Install.</li>
        </ol>
      </details>
    </article>
  );
}
