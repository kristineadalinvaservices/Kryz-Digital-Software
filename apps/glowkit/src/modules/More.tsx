import type { Route } from '../App';
import { Icon, PageHeader } from '../components/ui';

const ITEMS: { route: Route; icon: string; title: string; sub: string }[] = [
  { route: 'insights', icon: 'chart', title: 'Insights', sub: 'Streaks, completion and skin trends' },
  { route: 'reminders', icon: 'bell', title: 'Reminders', sub: 'Routine and shelf alerts' },
  { route: 'learn', icon: 'learn', title: 'Learn', sub: 'Short practical guides' },
  { route: 'settings', icon: 'gear', title: 'Settings and privacy', sub: 'Theme, backup, install, delete data' },
];

export function More({ go }: { go: (r: Route) => void }) {
  return (
    <section className="page">
      <PageHeader title="More" accent="glow" />
      <div className="list">
        {ITEMS.map((i) => (
          <button key={i.route} className="card row-card" onClick={() => go(i.route)}>
            <span className="period custom">
              <Icon name={i.icon} size={18} />
            </span>
            <span className="grow">
              <strong>{i.title}</strong>
              <span className="muted small block">{i.sub}</span>
            </span>
            <Icon name="chevron" size={18} />
          </button>
        ))}
      </div>
    </section>
  );
}
