import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientOptions } from "@/lib/queries";
import { CURRENCIES, displayStatus, formatMoney, totalsByCurrency } from "@/lib/domain/invoices";
import { formatDate, todayISO } from "@/lib/domain/dates";
import { PageHeader, EmptyState } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionButton } from "@/components/ui/ActionForm";
import { buttonClass } from "@/components/ui/Button";
import { InvoiceFields } from "./InvoiceFields";
import { recordInvoice, setInvoiceStatus } from "./actions";

export const metadata: Metadata = { title: "Invoices" };

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ tab?: string; status?: string; client?: string }> }) {
  const viewer = await requireStaff();
  if (!viewer.can("viewInvoices")) redirect("/");
  const sp = await searchParams;
  const tab = sp.tab === "contractor" ? "contractor" : "client";
  const today = todayISO();
  const supabase = await createClient();

  let query = supabase
    .from("invoices")
    .select("id, invoice_number, amount, currency, due_date, status, period_start, period_end, clients(name), team_members(full_name)")
    .eq("kind", tab)
    .order("due_date", { ascending: false, nullsFirst: true });
  if (sp.client && /^[0-9a-f-]{36}$/.test(sp.client)) query = query.eq("client_id", sp.client);
  if (sp.status === "Overdue") query = query.neq("status", "Paid").lt("due_date", today);
  else if (sp.status && ["Pending", "Approved", "Paid"].includes(sp.status)) query = query.eq("status", sp.status);

  const [{ data: invoices }, { data: all }, clients, { data: members }] = await Promise.all([
    query,
    supabase.from("invoices").select("amount, currency, status, due_date").eq("kind", tab),
    getClientOptions(),
    supabase.from("team_members").select("id, full_name, employment_type").order("full_name"),
  ]);
  const totals = totalsByCurrency(all ?? [], today);
  const parties = tab === "client" ? clients : (members ?? []).map((m) => ({ value: m.id, label: `${m.full_name} (${m.employment_type})` }));

  return (
    <>
      <PageHeader
        title="Invoices"
        description="Client and contractor invoices. Totals stay in their own currency."
        action={
          <FormDialog trigger="Record Invoice" title={tab === "client" ? "Record client invoice" : "Record contractor invoice"} action={recordInvoice} submitLabel="Record invoice">
            <InvoiceFields kind={tab} parties={parties} />
          </FormDialog>
        }
      />
      <div role="tablist" aria-label="Invoice type" className="mb-4 inline-flex rounded-full border border-line p-1">
        {(["client", "contractor"] as const).map((t) => (
          <Link key={t} role="tab" aria-selected={tab === t} href={`/invoices?tab=${t}`}
            className={`rounded-full px-4 py-1.5 text-sm transition-colors ${tab === t ? "bg-accent text-white" : "text-muted hover:text-text"}`}>
            {t === "client" ? "Client Invoices" : "Contractor Invoices"}
          </Link>
        ))}
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3" data-testid="currency-totals">
        {CURRENCIES.map((c) => (
          <div key={c} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-faint">{c}</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{formatMoney(totals[c].outstanding, c)}</p>
            <p className="text-xs text-muted">
              outstanding{totals[c].overdue > 0 && <span className="text-danger"> · {formatMoney(totals[c].overdue, c)} overdue</span>} · {formatMoney(totals[c].paid, c)} paid
            </p>
          </div>
        ))}
      </div>

      <form className="mb-4 flex flex-wrap gap-2">
        <input type="hidden" name="tab" value={tab} />
        <label className="sr-only" htmlFor="is">Status</label>
        <select id="is" name="status" defaultValue={sp.status ?? ""} className="field w-auto">
          <option value="">All statuses</option>
          <option>Pending</option><option>Approved</option><option>Paid</option><option>Overdue</option>
        </select>
        <button className={buttonClass("secondary")}>Filter</button>
      </form>

      {!invoices?.length ? <EmptyState title="No invoices here yet" /> : (
        <div className="card overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead className="hidden border-b border-line text-left text-xs uppercase tracking-wide text-faint md:table-header-group">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">{tab === "client" ? "Client" : "Contractor"}</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Due</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {invoices.map((i) => {
                const st = displayStatus(i, today);
                return (
                  <tr key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-3 md:table-row md:p-0">
                    <td className="md:px-4 md:py-3"><Link href={`/invoices/${i.id}`} className="font-medium hover:text-accent-text">{i.invoice_number}</Link></td>
                    <td className="text-muted md:px-4 md:py-3">{i.clients?.name ?? i.team_members?.full_name}</td>
                    <td className="tabular-nums md:px-4 md:py-3 md:text-right">{formatMoney(i.amount, i.currency)}</td>
                    <td className={`md:px-4 md:py-3 ${st === "Overdue" ? "text-danger" : "text-muted"}`}>{i.due_date ? formatDate(i.due_date) : "No due date"}</td>
                    <td className="md:px-4 md:py-3"><StatusBadge status={st} /></td>
                    <td className="md:px-4 md:py-3 md:text-right">
                      {i.status !== "Paid" && <ActionButton action={setInvoiceStatus} fields={{ id: i.id, status: "Paid" }}>Mark paid</ActionButton>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
