import type { ReactNode } from "react";

type Common = { label: string; name: string; required?: boolean; hint?: string; className?: string; id?: string };
const fid = (c: { id?: string; name: string }) => c.id ?? `f-${c.name}`;

function Wrap({ label, name, required, hint, className = "", children, id }: Common & { children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={fid({ id, name })} className="text-sm font-medium">
        {label}
        {required ? <span className="text-accent-text"> *</span> : <span className="sr-only"> (optional)</span>}
      </label>
      {children}
      {hint && <p id={`h-${fid({ id, name })}`} className="text-xs text-faint">{hint}</p>}
    </div>
  );
}

export function TextField({ type = "text", defaultValue, placeholder, autoComplete, maxLength = 500, ...c }: Common & { type?: string; defaultValue?: string | number | null; placeholder?: string; autoComplete?: string; maxLength?: number; step?: string }) {
  return (
    <Wrap {...c}>
      <input
        id={fid(c)} name={c.name} type={type} required={c.required} defaultValue={defaultValue ?? undefined}
        placeholder={placeholder} autoComplete={autoComplete ?? "off"} maxLength={type === "date" ? undefined : maxLength}
        step={type === "number" ? "0.01" : undefined} min={type === "number" ? "0" : undefined}
        aria-describedby={c.hint ? `h-${fid(c)}` : undefined} className="field"
      />
    </Wrap>
  );
}

export function TextArea({ defaultValue, rows = 3, placeholder, maxLength = 4000, ...c }: Common & { defaultValue?: string | null; rows?: number; placeholder?: string; maxLength?: number }) {
  return (
    <Wrap {...c}>
      <textarea id={fid(c)} name={c.name} required={c.required} rows={rows} defaultValue={defaultValue ?? undefined} placeholder={placeholder} maxLength={maxLength} aria-describedby={c.hint ? `h-${fid(c)}` : undefined} className="field" />
    </Wrap>
  );
}

export function SelectField({ options, defaultValue, placeholder, ...c }: Common & { options: readonly (string | { value: string; label: string })[]; defaultValue?: string | null; placeholder?: string }) {
  return (
    <Wrap {...c}>
      <select id={fid(c)} name={c.name} required={c.required} defaultValue={defaultValue ?? ""} className="field">
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o : o.label;
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
    </Wrap>
  );
}

export function Checkbox({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-4 accent-[#2f66f5]" />
      <span>
        {label}
        {hint && <span className="block text-xs text-faint">{hint}</span>}
      </span>
    </label>
  );
}

/** Optional fields live here so forms stay short. */
export function MoreDetails({ children, open }: { children: ReactNode; open?: boolean }) {
  return (
    <details className="group rounded-xl border border-line bg-ink/40" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-muted hover:text-text [&::-webkit-details-marker]:hidden">
        More details
        <span aria-hidden className="transition-transform duration-150 group-open:rotate-180">⌄</span>
      </summary>
      <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2">{children}</div>
    </details>
  );
}

export function FormGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}
