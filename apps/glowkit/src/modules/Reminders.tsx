import { useEffect, useState } from 'react';
import { dueReminders } from '../lib/logic';
import { isNative, notificationPermission, notificationsSupported, requestNotificationPermission, showNotification } from '../lib/platform';
import { useStore } from '../lib/store';
import { Icon, PageHeader, useToast } from '../components/ui';

/** Checks every 30 seconds while GlowKit is open and shows due reminders once per day each. */
export function useReminderScheduler() {
  const { state, ready, actions } = useStore();
  useEffect(() => {
    if (!ready || !state.settings.notifications || notificationPermission() !== 'granted') return;
    const tick = () => {
      const due = dueReminders(state, new Date());
      if (!due.length) return;
      due.forEach((d) => void showNotification(d));
      actions.markNotified(due.map((d) => d.key));
    };
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [state, ready, actions]);
}

export function Reminders({ onBack }: { onBack: () => void }) {
  const { state, actions } = useStore();
  const toast = useToast();
  const [perm, setPerm] = useState(notificationPermission());
  const s = state.settings;

  const enable = async () => {
    const p = await requestNotificationPermission();
    setPerm(p);
    if (p === 'granted') {
      actions.setSettings({ notifications: true });
      toast('Reminders are on');
    } else if (p === 'denied') toast('Notifications are blocked in your device settings');
  };

  return (
    <section className="page">
      <PageHeader title="Gentle" accent="reminders" sub="Only if you want them. Off by default." onBack={onBack} />

      <article className="card">
        <h2 className="h3">Notifications</h2>
        {perm === 'unsupported' ? (
          <p className="muted">This browser does not support notifications. On iPhone, add GlowKit to your Home Screen first (iOS 16.4 or later), then come back here.</p>
        ) : perm === 'denied' ? (
          <p className="muted">Notifications are blocked for GlowKit. To turn them on, allow notifications for this app in your device or browser settings.</p>
        ) : s.notifications && perm === 'granted' ? (
          <div className="row between">
            <span className="badge good">On</span>
            <span className="row gap">
              <button className="btn sm" onClick={() => showNotification({ key: 'test', title: 'GlowKit reminder', body: 'This is how your reminders will look.' }).then((ok) => toast(ok ? 'Test sent' : 'Could not show a notification'))}>
                Send a test
              </button>
              <button className="btn sm ghost" onClick={() => actions.setSettings({ notifications: false })}>
                Turn off
              </button>
            </span>
          </div>
        ) : (
          <>
            <p className="muted">Your device will ask for permission. GlowKit never asks on its own.</p>
            <button className="btn primary" onClick={enable}>
              <Icon name="bell" size={18} /> Turn on reminders
            </button>
          </>
        )}
        {!isNative() && notificationsSupported() && (
          <p className="help">
            Browser apps can only show reminders while GlowKit is open or recently used. Reminders that arrive when the app is fully closed come with the Android and iPhone app store versions.
          </p>
        )}
      </article>

      <article className="card">
        <h2 className="h3">Routine reminders</h2>
        {state.routines.length === 0 && <p className="muted">Create a routine first.</p>}
        <ul className="plain-list">
          {state.routines.map((r) => (
            <li key={r.id} className="row between">
              <span>
                <strong>{r.name}</strong>
                <span className="muted small block">{r.time ? `at ${r.time}` : 'Set a time in the routine first'}</span>
              </span>
              <label className="switch">
                <input type="checkbox" aria-label={`Remind me for ${r.name}`} checked={r.reminder && !!r.time} disabled={!r.time} onChange={(e) => actions.saveRoutine({ ...r, reminder: e.target.checked })} />
              </label>
            </li>
          ))}
        </ul>
      </article>

      <article className="card">
        <h2 className="h3">Shelf alerts</h2>
        <label className="switch">
          <input type="checkbox" checked={s.expiryAlerts} onChange={(e) => actions.setSettings({ expiryAlerts: e.target.checked })} />
          Tell me when a product is close to its use by date
        </label>
        <label className="field inline">
          <span className="label">Warn me this many days before</span>
          <input className="input narrow" type="number" min={1} max={90} value={s.expiryAlertDays} onChange={(e) => actions.setSettings({ expiryAlertDays: Math.min(90, Math.max(1, Number(e.target.value) || 14)) })} />
        </label>
      </article>
    </section>
  );
}
