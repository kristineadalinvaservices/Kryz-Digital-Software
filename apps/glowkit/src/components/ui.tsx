/** GlowKit UI kit: icons, bottom sheet, toasts, swipe rows, rating. Same stroke style and tokens as Kryz Quick Reply. */
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';

const P: Record<string, ReactElement> = {
  sun: (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />,
  sparkle: (<><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /></>),
  list: (<><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></>),
  bottle: (<><path d="M9 3h6v3l2 2v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8l2-2z" /><path d="M7 12h10" /></>),
  book: (<><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5M8 7h7" /></>),
  grid: (<><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></>),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  trash: (<><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></>),
  edit: (<><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>),
  bell: (<><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z" /><path d="M10 20a2 2 0 0 0 4 0" /></>),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  learn: (<><path d="M2 8l10-5 10 5-10 5z" /><path d="M6 10v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></>),
  gear: (<><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>),
  shield: (<><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></>),
  download: (<><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 20h14" /></>),
  upload: (<><path d="M12 20V9M7 14l5-5 5 5" /><path d="M5 4h14" /></>),
  phone: (<><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>),
  back: <path d="m15 5-7 7 7 7" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  flame: <path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.8 3.4-5.6 4-9.5 2.3 1.4 3.3 3.4 3.3 5.3 1-.6 1.6-1.7 1.8-3 1.8 1.6 3.9 4 3.9 7.2 0 3.4-2.5 6-6.5 6z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  up: <path d="m6 15 6-6 6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>),
};

export function Icon({ name, size = 22, label }: { name: string; size?: number; label?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : true} role={label ? 'img' : undefined} aria-label={label} focusable="false">
      {P[name]}
    </svg>
  );
}

// ---------- Bottom sheet (mobile modal) with focus trap and Escape ----------
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const node = ref.current;
    const focusables = () => Array.from(node?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []).filter((e) => !e.hasAttribute('disabled'));
    (node?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      const sheets = document.querySelectorAll('.sheet');
      if (sheets[sheets.length - 1] !== node) return; // only the top sheet reacts
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        const list = focusables();
        if (!list.length) return;
        const first = list[0]!;
        const last = list[list.length - 1]!;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('sheet-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('sheet-open');
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref}>
        <div className="sheet-grip" aria-hidden="true" />
        <header>
          <h2 id={titleId}>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

export function Confirm({ title, body, confirmLabel, onConfirm, onCancel }: { title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Sheet
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button className="btn" onClick={onCancel} data-autofocus>
            Cancel
          </button>
          <button className="btn danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="muted">{body}</p>
    </Sheet>
  );
}

// ---------- Toasts with optional Undo ----------
interface Toast {
  id: number;
  text: string;
  undo?: () => void;
}
const ToastCtx = createContext<(text: string, undo?: () => void) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, undo?: () => void) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, undo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), undo ? 6000 : 3000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>
            <span>{t.text}</span>
            {t.undo && (
              <button
                onClick={() => {
                  t.undo?.();
                  setToasts((all) => all.filter((x) => x.id !== t.id));
                }}
              >
                Undo
              </button>
            )}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Swipe row: swipe left to reveal Delete. Buttons stay available for non touch users. ----------
export function SwipeRow({ children, onDelete, deleteLabel = 'Delete' }: { children: ReactNode; onDelete: () => void; deleteLabel?: string }) {
  const [dx, setDx] = useState(0);
  const start = useRef<{ x: number; y: number; locked?: 'h' | 'v' } | null>(null);
  const open = dx <= -80;
  return (
    <div className={`swipe-row ${dx !== 0 ? 'swiping' : ''}`} data-swipe-row>
      <button className="swipe-action" onClick={onDelete} tabIndex={open ? 0 : -1} aria-hidden={!open}>
        <Icon name="trash" size={18} />
        {deleteLabel}
      </button>
      <div
        className="swipe-content"
        style={{ transform: `translateX(${dx}px)`, transition: start.current ? 'none' : undefined }}
        onTouchStart={(e) => {
          const t = e.touches[0]!;
          start.current = { x: t.clientX - (open ? -96 : 0), y: t.clientY };
        }}
        onTouchMove={(e) => {
          const s = start.current;
          if (!s) return;
          const t = e.touches[0]!;
          const mx = t.clientX - s.x;
          const my = t.clientY - s.y;
          if (!s.locked && (Math.abs(mx) > 8 || Math.abs(my) > 8)) s.locked = Math.abs(mx) > Math.abs(my) ? 'h' : 'v';
          if (s.locked === 'h') {
            e.stopPropagation();
            setDx(Math.max(-120, Math.min(0, mx)));
          }
        }}
        onTouchEnd={() => {
          start.current = null;
          setDx((d) => (d < -50 ? -96 : 0));
        }}
        onClickCapture={(e) => {
          if (open) {
            e.preventDefault();
            e.stopPropagation();
            setDx(0);
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ---------- 1 to 5 rating as radio pills ----------
export function Rating({ label, value, onChange, low, high }: { label: string; value: number; onChange: (n: number) => void; low: string; high: string }) {
  const name = useId();
  return (
    <fieldset className="rating">
      <legend className="label">{label}</legend>
      <div className="rating-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n === value ? 'on' : ''}>
            <input type="radio" name={name} value={n} checked={n === value} onChange={() => onChange(n)} />
            {n}
          </label>
        ))}
      </div>
      <div className="rating-ends muted">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </fieldset>
  );
}

export function Empty({ icon, title, body, action }: { icon: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>
      <h3>{title}</h3>
      <p className="muted">{body}</p>
      {action}
    </div>
  );
}

export function PageHeader({ title, accent, sub, action, onBack }: { title: string; accent?: string; sub?: string; action?: ReactNode; onBack?: () => void }) {
  return (
    <header className="page-header">
      {onBack && (
        <button className="icon-btn back" onClick={onBack} aria-label="Back">
          <Icon name="back" />
        </button>
      )}
      <div className="ph-text">
        <h1>
          {title} {accent && <em className="accent">{accent}</em>}
        </h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {action}
    </header>
  );
}
