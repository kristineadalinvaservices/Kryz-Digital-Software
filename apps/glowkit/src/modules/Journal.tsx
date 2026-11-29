import { useState } from 'react';
import { dateKey, formatDate, uid } from '../lib/logic';
import { useStore } from '../lib/store';
import { JOURNAL_TAGS, type JournalEntry } from '../lib/types';
import { Confirm, Empty, Icon, PageHeader, Rating, Sheet, SwipeRow, useToast } from '../components/ui';

const SKIN_WORDS = ['', 'Rough', 'Off', 'Okay', 'Good', 'Glowing'];

export function Journal() {
  const { state, actions } = useStore();
  const toast = useToast();
  const today = dateKey();
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const todays = state.journal.find((j) => j.date === today);
  const openNew = () => setEditing(todays ?? { id: uid(), date: today, skin: 3, mood: 3, tags: [], note: '' });
  const remove = (e: JournalEntry) => {
    actions.deleteEntry(e.id);
    toast('Entry deleted', () => actions.saveEntry(e));
  };

  return (
    <section className="page">
      <PageHeader
        title="Skin"
        accent="journal"
        sub="Notice what helps. Private to this device."
        action={
          <button className="fab-inline" onClick={openNew} aria-label={todays ? "Edit today's entry" : 'New entry'}>
            <Icon name={todays ? 'edit' : 'plus'} />
          </button>
        }
      />
      {state.journal.length === 0 ? (
        <Empty icon="book" title="Start your first check in" body="Rate your skin and mood, tap a few tags, add a note. Patterns show up in Insights." action={<button className="btn primary" onClick={openNew}>Check in now</button>} />
      ) : (
        <div className="list">
          {state.journal.map((j) => (
            <SwipeRow key={j.id} onDelete={() => remove(j)}>
              <button className="card entry" onClick={() => setEditing(j)}>
                <span className="entry-date">
                  <span className="d">{formatDate(j.date, { day: 'numeric' })}</span>
                  <span className="m">{formatDate(j.date, { month: 'short' })}</span>
                </span>
                <span className="grow">
                  <strong>
                    Skin {SKIN_WORDS[j.skin]} <span className="muted small">· mood {j.mood}/5</span>
                  </strong>
                  {j.tags.length > 0 && (
                    <span className="tags">
                      {j.tags.slice(0, 4).map((t) => (
                        <span className="chip" key={t}>
                          {t}
                        </span>
                      ))}
                    </span>
                  )}
                  {j.note && <span className="muted small clamp">{j.note}</span>}
                </span>
              </button>
            </SwipeRow>
          ))}
        </div>
      )}
      {editing && (
        <EntryEditor
          initial={editing}
          isNew={!state.journal.some((j) => j.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(e) => {
            const clash = state.journal.find((x) => x.date === e.date && x.id !== e.id);
            actions.saveEntry(clash ? { ...e, id: clash.id } : e);
            setEditing(null);
            toast(clash ? 'Updated the entry for that day' : 'Check in saved');
          }}
          onDelete={(e) => {
            setEditing(null);
            remove(e);
          }}
        />
      )}
    </section>
  );
}

function EntryEditor({ initial, isNew, onClose, onSave, onDelete }: { initial: JournalEntry; isNew: boolean; onClose: () => void; onSave: (e: JournalEntry) => void; onDelete: (e: JournalEntry) => void }) {
  const [e, setE] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const set = (patch: Partial<JournalEntry>) => setE((x) => ({ ...x, ...patch }));
  return (
    <Sheet
      title={isNew ? 'Daily check in' : 'Edit check in'}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button className="btn ghost danger-text" onClick={() => setConfirm(true)}>
              Delete
            </button>
          )}
          <span className="grow" />
          <button className="btn primary" onClick={() => onSave({ ...e, note: e.note.trim() })} data-autofocus>
            Save
          </button>
        </>
      }
    >
      <label className="field">
        <span className="label">Date</span>
        <input className="input" type="date" value={e.date} max={dateKey()} onChange={(ev) => ev.target.value && set({ date: ev.target.value })} />
      </label>
      <Rating label="How does your skin feel?" value={e.skin} onChange={(skin) => set({ skin })} low="Rough" high="Glowing" />
      <Rating label="How do you feel?" value={e.mood} onChange={(mood) => set({ mood })} low="Low" high="Great" />
      <div className="field">
        <span className="label">Tags</span>
        <div className="chips" role="group" aria-label="Tags">
          {JOURNAL_TAGS.map((t) => (
            <button key={t} type="button" className="chip toggle" aria-pressed={e.tags.includes(t)} onClick={() => set({ tags: e.tags.includes(t) ? e.tags.filter((x) => x !== t) : [...e.tags, t] })}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <label className="field">
        <span className="label">Note</span>
        <textarea className="textarea" rows={3} maxLength={2000} value={e.note} onChange={(ev) => set({ note: ev.target.value })} placeholder="What did you try? Anything different today?" />
      </label>
      {confirm && <Confirm title="Delete this check in?" body="You can undo right after." confirmLabel="Delete" onCancel={() => setConfirm(false)} onConfirm={() => onDelete(initial)} />}
    </Sheet>
  );
}
