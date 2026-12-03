"use client";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { initialState, type FormAction } from "@/lib/action-state";
import { buttonClass } from "./Button";

export function SubmitButton({ children, variant = "primary", size = "md", className = "" }: { children: ReactNode; variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md"; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClass(variant, size, className)}>
      {pending ? "Saving…" : children}
    </button>
  );
}

export function ActionForm({
  action, children, onSuccess, className = "", resetOnSuccess = true, successMessage, id,
}: {
  action: FormAction; children: ReactNode; onSuccess?: () => void; className?: string; resetOnSuccess?: boolean; successMessage?: string; id?: string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const ref = useRef<HTMLFormElement>(null);
  const handled = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (state.status === "ok" && state.at !== handled.current) {
      handled.current = state.at;
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.();
    }
  }, [state, onSuccess, resetOnSuccess]);

  return (
    <form ref={ref} action={formAction} className={className} id={id} noValidate={false}>
      {children}
      <div aria-live="polite" className="empty:hidden">
        {state.status === "error" && (
          <p role="alert" className="mt-3 rounded-lg border border-[#5a2a2e] bg-[#2e1416] px-3 py-2 text-sm text-danger">
            {state.message ?? "Something went wrong. Please try again."}
            {state.fieldErrors && (
              <span className="mt-1 block text-xs">
                {Object.entries(state.fieldErrors).map(([k, v]) => <span key={k} className="block">{v}</span>)}
              </span>
            )}
          </p>
        )}
        {state.status === "ok" && (successMessage || state.message) && (
          <p className="mt-3 text-sm text-ok">{state.message ?? successMessage}</p>
        )}
      </div>
    </form>
  );
}

/** A one-click action (Mark paid, Approve, ...) with optional hidden fields. */
export function ActionButton({ action, fields, children, variant = "secondary", size = "sm", confirm }: {
  action: FormAction; fields: Record<string, string>; children: ReactNode; variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md"; confirm?: string;
}) {
  return (
    <ActionForm action={action} resetOnSuccess={false} className="inline-flex flex-col">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <ConfirmSubmit variant={variant} size={size} confirm={confirm}>{children}</ConfirmSubmit>
    </ActionForm>
  );
}

function ConfirmSubmit({ children, variant, size, confirm }: { children: ReactNode; variant: "primary" | "secondary" | "ghost" | "danger"; size: "sm" | "md"; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit" disabled={pending} aria-busy={pending} className={buttonClass(variant, size)}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}
