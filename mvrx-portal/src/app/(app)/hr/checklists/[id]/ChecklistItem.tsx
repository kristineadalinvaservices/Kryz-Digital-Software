"use client";
import { useActionState, useOptimistic, useTransition } from "react";
import { initialState, type FormAction } from "@/lib/action-state";

/** A checklist row. Ticking saves straight away; the tick shows instantly and rolls back on error. */
export function ChecklistItem({ id, title, done, doneAt, canEdit, action }: { id: string; title: string; done: boolean; doneAt: string | null; canEdit: boolean; action: FormAction }) {
  const [state, run] = useActionState(action, initialState);
  const [optimistic, setOptimistic] = useOptimistic(done);
  const [, start] = useTransition();
  return (
    <li>
      <label className={`flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors ${canEdit ? "cursor-pointer hover:bg-surface-3" : ""}`}>
        <input
          type="checkbox" checked={optimistic} disabled={!canEdit} className="mt-0.5 size-5 accent-[#2f66f5]"
          onChange={(e) => {
            const next = e.target.checked;
            const fd = new FormData();
            fd.set("id", id);
            fd.set("done", String(next));
            start(() => { setOptimistic(next); run(fd); });
          }}
        />
        <span className={`text-sm ${optimistic ? "text-muted line-through decoration-faint" : ""}`}>
          {title}
          {optimistic && doneAt && <span className="ml-2 text-xs text-faint no-underline">done {new Date(doneAt).toLocaleDateString("en-GB")}</span>}
        </span>
      </label>
      {state.status === "error" && <p role="alert" className="px-2 text-xs text-danger">{state.message}</p>}
    </li>
  );
}
