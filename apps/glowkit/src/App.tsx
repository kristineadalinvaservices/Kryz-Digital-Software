import { useEffect, useRef, useState, type TouchEvent } from 'react';
// Official logo (brand/logo/kryz-logo-3d-glow-for-dark.png), only resized to 560 px wide for load speed.
import logoDark from './assets/kryz-logo-3d-glow-for-dark-560.png';
import { starterRoutines, useStore } from './lib/store';
import { Icon } from './components/ui';
import { Today } from './modules/Today';
import { Routines } from './modules/Routines';
import { Shelf } from './modules/Shelf';
import { Journal } from './modules/Journal';
import { More } from './modules/More';
import { Insights } from './modules/Insights';
import { Reminders, useReminderScheduler } from './modules/Reminders';
import { Learn } from './modules/Learn';
import { Settings } from './modules/Settings';

export type Route = 'today' | 'routines' | 'shelf' | 'journal' | 'more' | 'insights' | 'reminders' | 'learn' | 'settings';
const TABS: { route: Route; icon: string; label: string }[] = [
  { route: 'today', icon: 'sun', label: 'Today' },
  { route: 'routines', icon: 'list', label: 'Routines' },
  { route: 'shelf', icon: 'bottle', label: 'Shelf' },
  { route: 'journal', icon: 'book', label: 'Journal' },
  { route: 'more', icon: 'grid', label: 'More' },
];
const ALL: Route[] = ['today', 'routines', 'shelf', 'journal', 'more', 'insights', 'reminders', 'learn', 'settings'];
const PARENT: Partial<Record<Route, Route>> = { insights: 'more', reminders: 'more', learn: 'more', settings: 'more' };

const readHash = (): Route => {
  const h = location.hash.replace(/^#\/?/, '') as Route;
  return ALL.includes(h) ? h : 'today';
};

function useTheme() {
  const { state } = useStore();
  const { theme, reduceMotion } = state.settings;
  useEffect(() => {
    const apply = () => {
      const dark = theme === 'signature' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
      const root = document.documentElement;
      root.dataset.theme = dark ? 'signature' : 'light';
      root.dataset.motion = reduceMotion ? 'reduce' : 'system';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#141012' : '#f6eff1');
      try {
        if (theme === 'system') localStorage.removeItem('glowkit-theme');
        else localStorage.setItem('glowkit-theme', theme);
      } catch {
        /* storage blocked: theme still applies this session */
      }
    };
    apply();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme, reduceMotion]);
}

export function App() {
  const { state, ready, saveError, actions } = useStore();
  const [route, setRoute] = useState<Route>(readHash);
  const main = useRef<HTMLElement>(null);
  useTheme();
  useReminderScheduler();

  useEffect(() => {
    const on = () => setRoute(readHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    main.current?.scrollTo?.(0, 0);
    window.scrollTo?.(0, 0);
  }, [route]);

  const go = (r: Route) => {
    if (r !== route) location.hash = `/${r}`;
  };
  const back = () => (history.length > 1 ? history.back() : go(PARENT[route] ?? 'today'));

  // Swipe left or right anywhere on a main tab to move between tabs.
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);
  const tabIndex = TABS.findIndex((t) => t.route === route);
  const onTouchStart = (e: TouchEvent) => {
    const el = e.target as HTMLElement;
    if (document.body.classList.contains('sheet-open') || el.closest('input, textarea, select, [data-swipe-row], .segmented, .days, .chips')) return (touch.current = null);
    const t = e.touches[0]!;
    touch.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const s = touch.current;
    touch.current = null;
    if (!s || tabIndex < 0) return;
    const t = e.changedTouches[0]!;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 50 || Date.now() - s.t > 600) return;
    const next = TABS[tabIndex + (dx < 0 ? 1 : -1)];
    if (next) go(next.route);
  };

  if (!ready) return <Splash />;
  if (!state.settings.onboarded)
    return (
      <Welcome
        onStart={(withExamples) => {
          if (withExamples && state.routines.length === 0) starterRoutines().forEach((r) => actions.saveRoutine(r));
          actions.setSettings({ onboarded: true });
          go('today');
        }}
      />
    );

  const activeTab = PARENT[route] ?? route;
  return (
    <div className="shell">
      {saveError && (
        <div className="save-error" role="alert">
          Changes could not be saved on this device. Check that storage is allowed for GlowKit.
        </div>
      )}
      <main ref={main} id="main" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} key={route} className="route-enter">
        {route === 'today' && <Today go={go} />}
        {route === 'routines' && <Routines />}
        {route === 'shelf' && <Shelf />}
        {route === 'journal' && <Journal />}
        {route === 'more' && <More go={go} />}
        {route === 'insights' && <Insights onBack={back} />}
        {route === 'reminders' && <Reminders onBack={back} />}
        {route === 'learn' && <Learn onBack={back} />}
        {route === 'settings' && <Settings onBack={back} />}
      </main>
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <a key={t.route} href={`#/${t.route}`} className="tab" aria-current={activeTab === t.route ? 'page' : undefined}>
            <span className="tab-icon">
              <Icon name={t.icon} size={22} />
            </span>
            <span className="tab-label">{t.label}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

function Splash() {
  return (
    <div className="splash" aria-label="Loading GlowKit">
      <img src={logoDark} alt="Kryz Digital Partners" width={220} />
    </div>
  );
}

function Welcome({ onStart }: { onStart: (withExamples: boolean) => void }) {
  return (
    <div className="welcome" data-force-dark>
      <img className="welcome-logo" src={logoDark} alt="Kryz Digital Partners" width={170} />
      <p className="eyebrow">GlowKit</p>
      <h1>
        Your routine, your shelf, <em className="accent">your glow.</em>
      </h1>
      <p className="lead">Plan your skincare, track your products and notice what works. All in one calm place.</p>
      <ul className="checks">
        <li>No account. No sign up. Free.</li>
        <li>Everything stays on this device. No tracking.</li>
        <li>Works offline once installed.</li>
      </ul>
      <div className="welcome-actions">
        <button className="btn primary big" onClick={() => onStart(true)}>
          Start with example routines
        </button>
        <button className="btn ghost-light" onClick={() => onStart(false)}>
          Start empty
        </button>
      </div>
      <p className="fine">GlowKit is a personal organizer, not medical advice.</p>
    </div>
  );
}
