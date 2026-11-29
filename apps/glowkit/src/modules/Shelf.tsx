import { useMemo, useState } from 'react';
import { dateKey, formatDate, productStatus, productUseBy, uid, type ProductStatus } from '../lib/logic';
import { useStore } from '../lib/store';
import { CATEGORIES, type Product } from '../lib/types';
import { Confirm, Empty, Icon, PageHeader, Sheet, SwipeRow, useToast } from '../components/ui';

const STATUS_LABEL: Record<ProductStatus, string> = { expired: 'Past use by', soon: 'Use soon', ok: 'Fresh', unknown: 'No dates', finished: 'Finished' };
const STATUS_CLASS: Record<ProductStatus, string> = { expired: 'bad', soon: 'warn', ok: 'good', unknown: '', finished: '' };
type Filter = 'active' | 'attention' | 'finished';

export function Shelf() {
  const { state, actions } = useStore();
  const toast = useToast();
  const today = dateKey();
  const [editing, setEditing] = useState<Product | null>(null);
  const [filter, setFilter] = useState<Filter>('active');
  const [q, setQ] = useState('');
  const soon = state.settings.expiryAlertDays;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return state.products
      .map((p) => ({ p, s: productStatus(p, today, soon) }))
      .filter(({ p, s }) => (filter === 'finished' ? p.finished : !p.finished) && (filter !== 'attention' || s.status === 'expired' || s.status === 'soon'))
      .filter(({ p }) => !needle || `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(needle))
      .sort((a, b) => (a.s.daysLeft ?? 1e9) - (b.s.daysLeft ?? 1e9) || a.p.name.localeCompare(b.p.name));
  }, [state.products, filter, q, today, soon]);

  const blank = (): Product => ({ id: uid(), name: '', brand: '', category: 'Moisturizer', notes: '', finished: false, createdAt: Date.now() });
  const remove = (p: Product) => {
    actions.deleteProduct(p.id);
    toast(`${p.name} removed`, () => actions.saveProduct(p));
  };

  return (
    <section className="page">
      <PageHeader
        title="My"
        accent="shelf"
        sub="Know what is fresh and what to toss."
        action={
          <button className="fab-inline" onClick={() => setEditing(blank())} aria-label="Add product">
            <Icon name="plus" />
          </button>
        }
      />
      {state.products.length > 0 && (
        <div className="toolbar">
          <input className="input search" type="search" placeholder="Search products" aria-label="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="segmented full" role="group" aria-label="Filter products">
            {(['active', 'attention', 'finished'] as Filter[]).map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {f === 'active' ? 'In use' : f === 'attention' ? 'Needs a look' : 'Finished'}
              </button>
            ))}
          </div>
        </div>
      )}
      {state.products.length === 0 ? (
        <Empty icon="bottle" title="Your shelf is empty" body="Add the products you use. GlowKit tracks when each one was opened and when to replace it." action={<button className="btn primary" onClick={() => setEditing(blank())}>Add a product</button>} />
      ) : list.length === 0 ? (
        <p className="muted center pad">Nothing here.</p>
      ) : (
        <div className="list">
          {list.map(({ p, s }) => (
            <SwipeRow key={p.id} onDelete={() => remove(p)}>
              <button className="card row-card" onClick={() => setEditing(p)}>
                <span className="cat-dot" aria-hidden="true">
                  {p.category.slice(0, 2)}
                </span>
                <span className="grow">
                  <strong>{p.name}</strong>
                  <span className="muted small block">
                    {[p.brand, p.category].filter(Boolean).join(' · ')}
                    {s.useBy ? ` · use by ${formatDate(s.useBy)}` : ''}
                  </span>
                </span>
                <span className={`badge ${STATUS_CLASS[s.status]}`}>
                  {s.status === 'soon' && s.daysLeft !== undefined ? `${s.daysLeft} ${s.daysLeft === 1 ? 'day' : 'days'}` : STATUS_LABEL[s.status]}
                </span>
              </button>
            </SwipeRow>
          ))}
        </div>
      )}
      {state.products.length > 0 && <p className="hint">Tip: swipe a product left to remove it.</p>}
      {editing && (
        <ProductEditor
          initial={editing}
          isNew={!state.products.some((p) => p.id === editing.id)}
          onClose={() => setEditing(null)}
          onSave={(p) => {
            actions.saveProduct(p);
            setEditing(null);
            toast('Saved to your shelf');
          }}
          onDelete={(p) => {
            setEditing(null);
            remove(p);
          }}
        />
      )}
    </section>
  );
}

function ProductEditor({ initial, isNew, onClose, onSave, onDelete }: { initial: Product; isNew: boolean; onClose: () => void; onSave: (p: Product) => void; onDelete: (p: Product) => void }) {
  const [p, setP] = useState<Product>(initial);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const set = (patch: Partial<Product>) => setP((x) => ({ ...x, ...patch }));
  const useBy = productUseBy(p);
  const save = () => {
    if (!p.name.trim()) return setError('Add the product name.');
    if (p.paoMonths && !p.openedOn) return setError('Add the date you opened it so GlowKit can count the months.');
    onSave({ ...p, name: p.name.trim(), brand: p.brand.trim() });
  };
  return (
    <Sheet
      title={isNew ? 'Add product' : 'Edit product'}
      onClose={onClose}
      footer={
        <>
          {!isNew && (
            <button className="btn ghost danger-text" onClick={() => setConfirm(true)}>
              Remove
            </button>
          )}
          <span className="grow" />
          <button className="btn primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      <label className="field">
        <span className="label">Product name</span>
        <input className="input" value={p.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} placeholder="Daily moisturizer" data-autofocus />
      </label>
      <div className="field two">
        <label>
          <span className="label">Brand</span>
          <input className="input" value={p.brand} maxLength={80} onChange={(e) => set({ brand: e.target.value })} />
        </label>
        <label>
          <span className="label">Category</span>
          <select className="select" value={p.category} onChange={(e) => set({ category: e.target.value as Product['category'] })}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="field two">
        <label>
          <span className="label">Opened on</span>
          <input className="input" type="date" value={p.openedOn ?? ''} max={dateKey()} onChange={(e) => set({ openedOn: e.target.value || undefined })} />
        </label>
        <label>
          <span className="label">Months after opening</span>
          <input className="input" type="number" inputMode="numeric" min={1} max={120} value={p.paoMonths ?? ''} placeholder="12" onChange={(e) => set({ paoMonths: e.target.value ? Math.min(120, Math.max(1, Number(e.target.value))) : undefined })} />
        </label>
      </div>
      <p className="help">Copy the number from the open jar symbol on the pack, for example 12M. If there is none, leave it blank.</p>
      <label className="field">
        <span className="label">Printed expiry date</span>
        <input className="input" type="date" value={p.expiresOn ?? ''} onChange={(e) => set({ expiresOn: e.target.value || undefined })} />
      </label>
      {useBy && (
        <p className="callout">
          Use by <strong>{formatDate(useBy)}</strong>, the earlier of the two dates.
        </p>
      )}
      <label className="field">
        <span className="label">Notes</span>
        <textarea className="textarea" value={p.notes} maxLength={2000} rows={3} onChange={(e) => set({ notes: e.target.value })} placeholder="How it works for you" />
      </label>
      <label className="switch">
        <input type="checkbox" checked={p.finished} onChange={(e) => set({ finished: e.target.checked })} />
        Finished or no longer using
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {confirm && <Confirm title="Remove this product?" body="Routine steps linked to it stay, without the link." confirmLabel="Remove" onCancel={() => setConfirm(false)} onConfirm={() => onDelete(initial)} />}
    </Sheet>
  );
}
