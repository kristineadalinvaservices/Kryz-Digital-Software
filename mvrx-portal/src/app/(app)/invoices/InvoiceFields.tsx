import { TextField, SelectField, TextArea, MoreDetails, FormGrid } from "@/components/ui/Field";
import { CURRENCIES, INVOICE_STATUSES } from "@/lib/domain/invoices";

type I = { client_id?: string | null; team_member_id?: string | null; invoice_number?: string; amount?: number; currency?: string; due_date?: string | null; status?: string; period_start?: string | null; period_end?: string | null; hours?: number | null; rate?: number | null; document_url?: string | null; notes?: string | null };

export function InvoiceFields({ kind, invoice = {}, parties }: { kind: "client" | "contractor"; invoice?: I; parties: { value: string; label: string }[] }) {
  return (
    <>
      <input type="hidden" name="kind" value={kind} />
      <FormGrid>
        <SelectField label={kind === "client" ? "Client" : "Contractor"} name="party_id" required options={parties}
          defaultValue={kind === "client" ? invoice.client_id : invoice.team_member_id} placeholder={kind === "client" ? "Choose a client" : "Choose a contractor"} />
        <TextField label="Invoice number" name="invoice_number" required defaultValue={invoice.invoice_number} maxLength={60} />
        <TextField label="Amount" name="amount" type="number" required defaultValue={invoice.amount} />
        <SelectField label="Currency" name="currency" required options={CURRENCIES} defaultValue={invoice.currency ?? "GBP"} />
        <TextField label="Due date" name="due_date" type="date" defaultValue={invoice.due_date} />
        <SelectField label="Status" name="status" options={INVOICE_STATUSES} defaultValue={invoice.status ?? "Pending"} />
      </FormGrid>
      <MoreDetails>
        <TextField label="Billing period start" name="period_start" type="date" defaultValue={invoice.period_start} />
        <TextField label="Billing period end" name="period_end" type="date" defaultValue={invoice.period_end} />
        <TextField label="Hours" name="hours" type="number" defaultValue={invoice.hours} />
        <TextField label="Rate" name="rate" type="number" defaultValue={invoice.rate} hint="Per hour, in the invoice currency." />
        <TextField label="Document link" name="document_url" defaultValue={invoice.document_url} placeholder="https://" className="sm:col-span-2" />
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="f-file" className="text-sm font-medium">Upload PDF or image</label>
          <input id="f-file" name="file" type="file" accept="application/pdf,image/png,image/jpeg" className="field" />
          <p className="text-xs text-faint">Stored privately. Only finance can open it. Up to 20 MB.</p>
        </div>
        <TextArea label="Notes" name="notes" defaultValue={invoice.notes} className="sm:col-span-2" />
      </MoreDetails>
    </>
  );
}
