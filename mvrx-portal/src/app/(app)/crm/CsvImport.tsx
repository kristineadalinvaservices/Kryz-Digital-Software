"use client";
import { useRef, useState } from "react";
import { csvToLeads } from "@/lib/domain/csv";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { buttonClass } from "@/components/ui/Button";
import type { FormAction } from "@/lib/action-state";

export function CsvImport({ action }: { action: FormAction }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [summary, setSummary] = useState<string | null>(null);

  return (
    <>
      <button type="button" className={buttonClass("secondary")} onClick={() => dlg.current?.showModal()}>Import CSV</button>
      <dialog ref={dlg} aria-labelledby="csv-title" className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl border border-line bg-surface p-0 text-text">
        <div className="border-b border-line px-5 py-4">
          <h2 id="csv-title" className="font-display text-lg font-semibold">Import leads from CSV</h2>
          <p className="mt-1 text-sm text-muted">
            Needs a column called Company. Optional: Contact, First name, Last name, Email, Title, Phone, LinkedIn, Website, Source, Service, Notes, Follow up (YYYY-MM-DD). Existing leads with the same work email are left unchanged.
          </p>
        </div>
        <ActionForm action={action} className="flex flex-col gap-4 px-5 py-5" resetOnSuccess={false}>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            CSV file
            <input
              type="file" accept=".csv,text/csv" className="field"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 2_000_000) { setSummary("That file is larger than 2 MB. Split it into smaller files."); setText(""); return; }
                const t = await f.text();
                const r = csvToLeads(t);
                setText(t);
                setSummary(`${r.rows.length} row${r.rows.length === 1 ? "" : "s"} ready to import${r.skipped.length ? `, ${r.skipped.length} will be skipped` : ""}.`);
              }}
            />
          </label>
          <input type="hidden" name="csv" value={text} />
          {summary && <p className="text-sm text-muted" aria-live="polite">{summary}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={buttonClass("ghost")} onClick={() => dlg.current?.close()}>Close</button>
            <SubmitButton>Import leads</SubmitButton>
          </div>
        </ActionForm>
      </dialog>
    </>
  );
}
