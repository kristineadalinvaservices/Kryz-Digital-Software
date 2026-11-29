import { currentStreak, dateKey, dayCompletion, formatDate, productStatus, routineDone, routinesForDay } from '../lib/logic';
import { vibrate } from '../lib/platform';
import { useStore } from '../lib/store';
import { Empty, Icon } from '../components/ui';
import type { Route } from '../App';

function greeting(h: number): [string, string] {
  if (h < 12) return ['Good morning,', 'glow on.'];
  if (h < 18) return ['Good afternoon,', 'keep glowing.'];
  return ['Good evening,', 'wind down.'];
}

export function Today({ go }: { go: (r: Route) => void }) {
  const { state, actions } = useStore();
  const today = dateKey();
  const list = routinesForDay(state.routines, today);
  const pct = dayCompletion(state, today);
  const streak = currentStreak(state, today);
  const [hello, accent] = greeting(new Date().getHours());
  const shelfAlerts = state.products.filter((p) => ['expired', 'soon'].includes(productStatus(p, today, state.settings.expiryAlertDays).status));
  const loggedToday = state.journal.some((j) => j.date === today);

  return (
    <section className="page">
      <header className="today-hero">
        <p className="eyebrow">{formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>
          {hello} <em className="accent">{accent}</em>
        </h1>
        <div className="hero-stats">
          <div className="ring" style={{ ['--p' as string]: `${Math.round((pct ?? 0) * 100)}` }} role="img" aria-label={`Today ${Math.round((pct ?? 0) * 100)} percent done`}>
            <span>{pct === null ? '0' : Math.round(pct * 100)}%</span>
          </div>
          <div className="stat">
            <span className="stat-num">
              <Icon name="flame" size={18} /> {streak}
            </span>
            <span className="stat-label">day streak</span>
          </div>
          <div className="stat">
            <span className="stat-num">{list.filter((r) => routineDone(state, r, today)).length}/{list.length}</span>
            <span className="stat-label">routines done</span>
          </div>
        </div>
      </header>

      {shelfAlerts.length > 0 && (
        <button className="alert-card" onClick={() => go('shelf')}>
          <Icon name="bottle" />
          <span>
            <strong>{shelfAlerts.length === 1 ? '1 product needs' : `${shelfAlerts.length} products need`} a look</strong>
            <span className="muted"> {shelfAlerts.slice(0, 2).map((p) => p.name).join(', ')}</span>
          </span>
          <Icon name="chevron" size={18} />
        </button>
      )}

      {list.length === 0 ? (
        <Empty
          icon="sparkle"
          title="Nothing scheduled today"
          body="Build a routine and it will show up here on the days you choose."
          action={
            <button className="btn primary" onClick={() => go('routines')}>
              <Icon name="plus" size={18} /> Create a routine
            </button>
          }
        />
      ) : (
        list.map((r) => {
          const done = state.completions[today]?.[r.id] ?? [];
          const complete = routineDone(state, r, today);
          return (
            <article className={`card routine-card ${complete ? 'complete' : ''}`} key={r.id}>
              <header>
                <span className={`period ${r.period}`}>
                  <Icon name={r.period === 'pm' ? 'moon' : r.period === 'am' ? 'sun' : 'sparkle'} size={18} />
                </span>
                <div className="grow">
                  <h2>{r.name}</h2>
                  <p className="muted small">
                    {done.filter((id) => r.steps.some((s) => s.id === id)).length} of {r.steps.length} steps{r.time ? ` · ${r.time}` : ''}
                  </p>
                </div>
                {!complete && (
                  <button
                    className="btn sm"
                    onClick={() => {
                      actions.completeRoutine(r);
                      vibrate(20);
                    }}
                  >
                    All done
                  </button>
                )}
                {complete && <span className="badge good">Done</span>}
              </header>
              <ul className="steps">
                {r.steps.map((s) => {
                  const on = done.includes(s.id);
                  const product = s.productId ? state.products.find((p) => p.id === s.productId) : undefined;
                  return (
                    <li key={s.id}>
                      <label className={`step ${on ? 'on' : ''}`}>
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => {
                            actions.toggleStep(r.id, s.id);
                            vibrate();
                          }}
                        />
                        <span className="tick" aria-hidden="true">
                          <Icon name="check" size={16} />
                        </span>
                        <span className="step-text">
                          {s.name}
                          {product && product.name.toLowerCase() !== s.name.toLowerCase() && <span className="muted small"> {product.brand ? `${product.brand} ` : ''}{product.name}</span>}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </article>
          );
        })
      )}

      {!loggedToday && (
        <button className="alert-card soft" onClick={() => go('journal')}>
          <Icon name="book" />
          <span>
            <strong>How is your skin today?</strong>
            <span className="muted"> A ten second check in builds your trend.</span>
          </span>
          <Icon name="chevron" size={18} />
        </button>
      )}
    </section>
  );
}
