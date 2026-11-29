import { averageSkin, currentStreak, dateKey, dayCompletion, formatDate, lastNDays, productStatus, tagCounts } from '../lib/logic';
import { useStore } from '../lib/store';
import { PageHeader } from '../components/ui';

export function Insights({ onBack }: { onBack: () => void }) {
  const { state } = useStore();
  const today = dateKey();
  const week = lastNDays(today, 7);
  const month = lastNDays(today, 30);
  const monthVals = month.map((d) => dayCompletion(state, d)).filter((v): v is number => v !== null);
  const monthAvg = monthVals.length ? Math.round((monthVals.reduce((a, b) => a + b, 0) / monthVals.length) * 100) : null;
  const skin14 = averageSkin(state.journal, today, 14);
  const tags = tagCounts(state.journal, today, 30).slice(0, 6);
  const skinWeek = week.map((d) => state.journal.find((j) => j.date === d)?.skin ?? null);
  const shelf = state.products.filter((p) => !p.finished).map((p) => productStatus(p, today, state.settings.expiryAlertDays).status);

  return (
    <section className="page">
      <PageHeader title="Your" accent="insights" sub="Built only from what you logged on this device." onBack={onBack} />
      <div className="stat-grid">
        <div className="card stat-card">
          <span className="big">{currentStreak(state, today)}</span>
          <span className="muted small">day streak</span>
        </div>
        <div className="card stat-card">
          <span className="big">{monthAvg === null ? 'none' : `${monthAvg}%`}</span>
          <span className="muted small">steps done, 30 days</span>
        </div>
        <div className="card stat-card">
          <span className="big">{skin14 === null ? 'none' : skin14.toFixed(1)}</span>
          <span className="muted small">avg skin score, 14 days</span>
        </div>
        <div className="card stat-card">
          <span className="big">{shelf.filter((s) => s === 'expired' || s === 'soon').length}</span>
          <span className="muted small">products to check</span>
        </div>
      </div>

      <article className="card">
        <h2 className="h3">Routine completion, last 7 days</h2>
        <div className="bars" role="list">
          {week.map((d) => {
            const v = dayCompletion(state, d);
            const pct = v === null ? 0 : Math.round(v * 100);
            return (
              <div className="bar-col" role="listitem" key={d} aria-label={`${formatDate(d, { weekday: 'long' })}: ${v === null ? 'nothing scheduled' : `${pct} percent`}`}>
                <div className="bar-track">
                  <div className={`bar ${pct === 100 ? 'full' : ''}`} style={{ height: `${Math.max(pct, v === null ? 0 : 4)}%` }} />
                </div>
                <span className="muted small">{formatDate(d, { weekday: 'narrow' })}</span>
              </div>
            );
          })}
        </div>
      </article>

      <article className="card">
        <h2 className="h3">Skin score, last 7 days</h2>
        <div className="bars" role="list">
          {skinWeek.map((v, i) => (
            <div className="bar-col" role="listitem" key={week[i]} aria-label={`${formatDate(week[i]!, { weekday: 'long' })}: ${v ?? 'no entry'}`}>
              <div className="bar-track">
                <div className="bar yellow" style={{ height: `${v ? v * 20 : 0}%` }} />
              </div>
              <span className="muted small">{formatDate(week[i]!, { weekday: 'narrow' })}</span>
            </div>
          ))}
        </div>
      </article>

      <article className="card">
        <h2 className="h3">Most logged tags, 30 days</h2>
        {tags.length === 0 ? (
          <p className="muted">Add tags to your check ins to see patterns here.</p>
        ) : (
          <ul className="tag-bars">
            {tags.map(([t, n]) => (
              <li key={t}>
                <span>{t}</span>
                <span className="tag-bar" style={{ width: `${(n / tags[0]![1]) * 100}%` }} />
                <span className="num">{n}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
      <p className="hint">GlowKit shows your own patterns. It does not diagnose skin conditions. For persistent concerns, see a dermatologist.</p>
    </section>
  );
}
