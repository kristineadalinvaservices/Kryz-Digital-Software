import { useState } from 'react';
import { uid } from '../lib/logic';
import { useStore } from '../lib/store';
import type { Period, Routine } from '../lib/types';
import { Confirm, Empty, Icon, PageHeader, Sheet, useToast } from '../components/ui';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function daysLabel(days: number[]): string {
  if (days.length === 7) return 'Every day';
  if (days.join() === '1,2,3,4,5') return 'Weekdays';
  if (days.join() === '0,6') return 'Weekends';
  return days.map((d) => DAY_NAMES[d]!.slice(0, 3)).join(', ');
}

export function Routines() {
  const { state, actions } = useStore();
  const toast = useToast();
  const [editing, setEditing] = useState<Routine | null>(null);
  const blank = (): Routine => ({ id: uid(), name: '', period: 'am', days: [0, 1, 2, 3, 4, 5, 6], steps: [], time: '', reminder: false });

  return (
    <section className="page">
      <PageHeader
        title="Your"
        accent="routines"
        sub="Morning, evening and anything in between."
        action={
          <button className="fab-inline" onClick={() => setEditing(blank())} aria-label="New routine">
            <Icon name="plus" />
          </button>
        }
      />
      {state.routines.length === 0 ? (
        <Empty icon="list" title="No routines yet" body="Start with your morning or evening steps. You can change them anytime." action={<button className="btn primary" onClick={() => setEditing(blank())}>Create a routine</button>} />
      ) : (
        <div className="list">
          {state.routines.map((r) => (
            <button className="card row-card" key={r.id} onClick={() => setEditing(r)}>
              <span className={`period ${r.period}`}>
                <Icon name={r.period === 'pm' ? 'moon' : r.period === 'am' ? 'sun' : 'sparkle'} size={18} />
              </span>
              <span className="grow">
                <strong>{r.name}</strong>
                <span className="muted small block">
                  {r.steps.length} steps · {daysLabel(r.days)}
                  {r.reminder && r.time ? ` · reminder ${r.time}` : ''}
                </span>
              </span>
              <Icon name="chevron" size={18} />
            </button>
          ))}
        </div>
      )}
      {editing && (
        <RoutineEditor
          initial={editing}
          isNew={!state.routines.some((r) => r.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            actions.saveRoutine(r);
            setEditing(null);
            toast('Routine saved');
          }}
          onDelete={(r) => {
            actions.deleteRoutine(r.id);
            setEditing(null);
            toast('Routine deleted', () => actions.saveRoutine(r));
          }}
        />
      )}
    </section>
  );
}

function RoutineEditor({ initial, isNew, onClose, onSave, onDelete }: { initial: Routine; isNew: boolean; onClose: () => void; onSave: (r: Routine) => void; onDelete: (r: Routine) => void }) {
  const { state } = useStore();
  const [r, setR] = useState<Routine>(initial);
  const [newStep, setNewStep] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const set = (patch: Partial<Routine>) => setR((x) => ({ ...x, ...patch }));
  const move = (i: number, dir: -1 | 1) => {
    const steps = [...r.steps];
    const j = i + dir;
    if (j < 0 || j >= steps.length) return;
    [steps[i], steps[j]] = [steps[j]!, steps[i]!];
    set({ steps });
  };
  const addStep = () => {
    const name = newStep.trim();
    if (!name) return;
    set({ steps: [...r.steps, { id: uid(), name: name.slice(0, 80) }] });
    setNewStep('');
  };
  const save = () => {
    if (!r.name.trim()) return setError('Give your routine a name.');
    if (!r.days.length) return setError('Pick at least one day.');
    if (!r.steps.length && !newStep.trim()) return setError('Add at least one step.');
    const steps = newStep.trim() ? [...r.steps, { id: uid(), name: newStep.trim().slice(0, 80) }] : r.steps;
    onSave({ ...r, name: r.name.trim(), steps, time: r.time || undefined, reminder: r.reminder && !!r.time });
  };
  const products = state.products.filter((p) => !p.finished);

  return (
    <Sheet
      title={isNew ? 'New routine' : 'Edit routine'}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button className="btn ghost danger-text" onClick={() => setConfirm(true)}>
              Delete
            </button>
          )}
          <span className="grow" />
          <button className="btn primary" onClick={save}>
            Save routine
          </button>
        </>
      }
    >
      <label className="field">
        <span className="label">Name</span>
        <input className="input" value={r.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} placeholder="Morning routine" data-autofocus />
      </label>
      <div className="field">
        <span className="label">When</span>
        <div className="segmented" role="group" aria-label="Time of day">
          {(['am', 'pm', 'custom'] as Period[]).map((p) => (
            <button key={p} type="button" aria-pressed={r.period === p} onClick={() => set({ period: p })}>
              {p === 'am' ? 'Morning' : p === 'pm' ? 'Evening' : 'Other'}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Days</span>
        <div className="days" role="group" aria-label="Days of week">
          {DAYS.map((d, i) => (
            <button key={i} type="button" aria-label={DAY_NAMES[i]} aria-pressed={r.days.includes(i)} onClick={() => set({ days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort() })}>
              {d}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="label">Steps</span>
        <ol className="edit-steps">
          {r.steps.map((s, i) => (
            <li key={s.id}>
              <span className="num">{i + 1}</span>
              <div className="grow">
                <input className="input" aria-label={`Step ${i + 1} name`} value={s.name} maxLength={80} onChange={(e) => set({ steps: r.steps.map((x) => (x.id === s.id ? { ...x, name: e.target.value } : x)) })} />
                {products.length > 0 && (
                  <select
                    className="select small-select"
                    aria-label={`Product for step ${i + 1}`}
                    value={s.productId ?? ''}
                    onChange={(e) => set({ steps: r.steps.map((x) => (x.id === s.id ? (e.target.value ? { ...x, productId: e.target.value } : { id: x.id, name: x.name }) : x)) })}
                  >
                    <option value="">No product linked</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.brand ? `${p.brand} ` : ''}
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div className="step-tools">
                <button className="icon-btn" type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${s.name} up`}>
                  <Icon name="up" size={18} />
                </button>
                <button className="icon-btn" type="button" onClick={() => move(i, 1)} disabled={i === r.steps.length - 1} aria-label={`Move ${s.name} down`}>
                  <Icon name="down" size={18} />
                </button>
                <button className="icon-btn" type="button" onClick={() => set({ steps: r.steps.filter((x) => x.id !== s.id) })} aria-label={`Remove ${s.name}`}>
                  <Icon name="trash" size={18} />
                </button>
              </div>
            </li>
          ))}
        </ol>
        <div className="add-row">
          <input className="input" value={newStep} maxLength={80} placeholder="Add a step, for example Toner" aria-label="New step" onChange={(e) => setNewStep(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStep())} />
          <button className="btn" type="button" onClick={addStep}>
            Add
          </button>
        </div>
      </div>
      <div className="field two">
        <label>
          <span className="label">Reminder time</span>
          <input className="input" type="time" value={r.time ?? ''} onChange={(e) => set({ time: e.target.value })} />
        </label>
        <label className="switch">
          <input type="checkbox" checked={r.reminder} onChange={(e) => set({ reminder: e.target.checked })} disabled={!r.time} />
          Remind me
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {confirm && <Confirm title="Delete this routine?" body="Its past check marks stay in your stats. You can undo right after." confirmLabel="Delete routine" onCancel={() => setConfirm(false)} onConfirm={() => onDelete(initial)} />}
    </Sheet>
  );
}
