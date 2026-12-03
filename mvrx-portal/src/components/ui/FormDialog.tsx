"use client";
import { useCallback, useRef, type ReactNode } from "react";
import type { FormAction } from "@/lib/action-state";
import { ActionForm, SubmitButton } from "./ActionForm";
import { buttonClass } from "./Button";

export function FormDialog({
  trigger, title, description, action, children, submitLabel = "Save", triggerVariant = "primary", triggerSize = "md", wide,
}: {
  trigger: ReactNode; title: string; description?: string; action: FormAction; children: ReactNode; submitLabel?: string;
  triggerVariant?: "primary" | "secondary" | "ghost"; triggerSize?: "sm" | "md"; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useCallback(() => ref.current?.close(), []);
  return (
    <>
      <button type="button" className={buttonClass(triggerVariant, triggerSize)} onClick={() => ref.current?.showModal()}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`dlg-${title}`}
        className={`m-auto w-[calc(100%-1.5rem)] ${wide ? "max-w-3xl" : "max-w-xl"} max-h-[90dvh] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-text shadow-2xl`}
        onClick={(e) => { if (e.target === ref.current) close(); }}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface px-5 py-4">
          <div>
            <h2 id={`dlg-${title}`} className="font-display text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button type="button" onClick={close} className={buttonClass("ghost", "sm")} aria-label="Close">✕</button>
        </div>
        <ActionForm action={action} onSuccess={close} className="flex flex-col gap-4 px-5 py-5">
          {children}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={close} className={buttonClass("ghost")}>Cancel</button>
            <SubmitButton>{submitLabel}</SubmitButton>
          </div>
        </ActionForm>
      </dialog>
    </>
  );
}
