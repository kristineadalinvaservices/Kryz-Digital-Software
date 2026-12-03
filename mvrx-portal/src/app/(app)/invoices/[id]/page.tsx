import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientOptions } from "@/lib/queries";
import { displayStatus, formatMoney } from "@/lib/domain/invoices";
import { formatDate, todayISO } from "@/lib/domain/dates";
import { PageHeader, Card, CardTitle, DefinitionList, ExternalLink } from "@/components/ui/Page";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionForm, ActionButton, SubmitButton } from "@/components/ui/ActionForm";
import { InvoiceFields } from "../InvoiceFields";
import { setInvoiceStatus, updateInvoice } from "../actions";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  if (!viewer.can("viewInvoices")) redirect("/");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: inv } = await supabase.from("invoices").select("*, clients(id, name), team_members(id, full_name)").eq("id", id).maybeSingle();
  if (!inv) notFound();
  const today = todayISO();
  const st = displayStatus(inv, today);
  const kind = inv.kind as "client" | "contractor";
  const parties = kind === "client"
    ? await getClientOptions()
    : ((await supabase.from("team_members").select("id, full_name").order("full_name")).data ?? []).map((m) => ({ value: m.id, label: m.full_name }));

  return (
    <>
      <PageHeader
        eyebrow={<Link href={`/invoices?tab=${kind}`} className="hover:text-text">← {kind === "client" ? "Client Invoices" : "Contractor Invoices"}</Link>}
        title={`Invoice ${inv.invoice_number}`}
        description={`${inv.clients?.name ?? inv.team_members?.full_name} · ${formatMoney(inv.amount, inv.currency)}`}
        action={<StatusBadge status={st} />}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Details</CardTitle>
            <DefinitionList items={[
              [kind === "client" ? "Client" : "Contractor", inv.clients ? <Link key="c" className="text-accent-text" href={`/clients/${inv.clients.id}`}>{inv.clients.name}</Link> : inv.team_members?.full_name],
              ["Amount", formatMoney(inv.amount, inv.currency)],
              ["Due date", inv.due_date && formatDate(inv.due_date)],
              ["Billing period", inv.period_start && `${formatDate(inv.period_start)} to ${formatDate(inv.period_end)}`],
              ["Hours and rate", inv.hours != null ? `${inv.hours} h${inv.rate != null ? ` at ${formatMoney(inv.rate, inv.currency)}` : ""}` : null],
              ["Paid on", inv.paid_at && formatDate(inv.paid_at.slice(0, 10))],
              ["Document link", <ExternalLink key="d" href={inv.document_url} />],
              ["Uploaded file", inv.file_path ? <a key="f" href={`/invoices/${inv.id}/file`} target="_blank" rel="noopener" className="text-accent-text">Open private file</a> : null],
              ["Notes", inv.notes && <span className="whitespace-pre-wrap">{inv.notes}</span>],
            ]} />
          </Card>
          <Card>
            <CardTitle>Edit invoice</CardTitle>
            <ActionForm action={updateInvoice} resetOnSuccess={false} className="flex flex-col gap-4">
              <input type="hidden" name="id" value={inv.id} />
              <InvoiceFields kind={kind} invoice={inv} parties={parties} />
              <div className="flex justify-end"><SubmitButton>Save changes</SubmitButton></div>
            </ActionForm>
          </Card>
        </div>
        <Card className="h-fit">
          <CardTitle>Status</CardTitle>
          <div className="flex flex-col gap-2">
            {inv.status === "Pending" && <ActionButton action={setInvoiceStatus} fields={{ id: inv.id, status: "Approved" }} size="md">Approve</ActionButton>}
            {inv.status !== "Paid" ? (
              <ActionButton action={setInvoiceStatus} fields={{ id: inv.id, status: "Paid" }} variant="primary" size="md">Mark paid</ActionButton>
            ) : (
              <ActionButton action={setInvoiceStatus} fields={{ id: inv.id, status: "Approved" }} variant="ghost" confirm="Mark this invoice as unpaid?">Undo paid</ActionButton>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
