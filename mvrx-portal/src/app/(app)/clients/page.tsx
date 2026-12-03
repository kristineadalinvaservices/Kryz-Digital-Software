import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStaffOptions, nameMap } from "@/lib/queries";
import { searchTerm } from "@/lib/search";
import { PageHeader, EmptyState } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { buttonClass } from "@/components/ui/Button";
import { ClientFields } from "./ClientFields";
import { addClient } from "./actions";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string; onboarding?: string }> }) {
  const viewer = await requireStaff();
  const sp = await searchParams;
  const supabase = await createClient();
  const owners = await getStaffOptions();
  const names = nameMap(owners);
  let query = supabase.from("clients").select("id, name, owner_id, services, onboarding_status, status, renewal_date").order("name");
  const q = searchTerm(sp.q);
  if (q) query = query.ilike("name", `%${q}%`);
  if (sp.onboarding && ["not_started", "link_sent", "submitted", "complete"].includes(sp.onboarding)) query = query.eq("onboarding_status", sp.onboarding);
  const { data: clients } = await query;

  return (
    <>
      <PageHeader
        title="Clients"
        description="One account page per client: contacts, services, onboarding, content and invoices."
        action={viewer.can("editClients") && (
          <FormDialog trigger="Add Client" title="Add client" action={addClient} submitLabel="Add client" wide>
            <ClientFields owners={owners} isNew />
          </FormDialog>
        )}
      />
      <form className="card mb-4 grid gap-3 p-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]" role="search">
        <label htmlFor="cq" className="sr-only">Search clients</label>
        <input id="cq" name="q" defaultValue={sp.q} placeholder="Search clients" className="field" />
        <label htmlFor="co" className="sr-only">Onboarding</label>
        <select id="co" name="onboarding" defaultValue={sp.onboarding ?? ""} className="field">
          <option value="">Any onboarding status</option>
          <option value="not_started">Not started</option>
          <option value="link_sent">Link sent</option>
          <option value="submitted">Answers to review</option>
          <option value="complete">Complete</option>
        </select>
        <button className={buttonClass("secondary")}>Filter</button>
      </form>
      {!clients?.length ? (
        <EmptyState title="No clients found">{viewer.can("viewCrm") ? "Convert a Won deal in the Sales CRM, or add a client." : undefined}</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/clients/${c.id}`} className="card card-hover flex h-full flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-lg font-semibold leading-tight">{c.name}</span>
                  {c.status !== "active" && <StatusBadge status={c.status} />}
                </div>
                <p className="text-sm text-muted">{c.services.join(", ") || "No services set"}</p>
                <div className="mt-auto flex items-center justify-between text-xs text-faint">
                  <span>Owner: {(c.owner_id && names.get(c.owner_id)) || "Unassigned"}</span>
                  <StatusBadge status={c.onboarding_status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
