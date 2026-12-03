import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStaffOptions, nameMap } from "@/lib/queries";
import { searchTerm } from "@/lib/search";
import { LEAD_STAGES, isFollowUpOverdue } from "@/lib/domain/crm";
import { addDays, formatShortDate, todayISO } from "@/lib/domain/dates";
import { PageHeader, EmptyState } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { buttonClass, LinkButton } from "@/components/ui/Button";
import { LeadFields } from "./LeadFields";
import { CsvImport } from "./CsvImport";
import { addLead, importCsv } from "./actions";

export const metadata: Metadata = { title: "Sales CRM" };

type SP = { q?: string; stage?: string; owner?: string; follow?: string };

export default async function CrmPage({ searchParams }: { searchParams: Promise<SP> }) {
  const viewer = await requireStaff();
  if (!viewer.can("viewCrm")) redirect("/");
  const sp = await searchParams;
  const supabase = await createClient();
  const today = todayISO();
  const owners = await getStaffOptions();
  const ownerNames = nameMap(owners);

  let query = supabase
    .from("leads")
    .select("id, company_name, contact_name, work_email, source, stage, owner_id, next_follow_up, client_id, updated_at")
    .order("next_follow_up", { ascending: true, nullsFirst: false })
    .order("updated_at", { ascending: false })
    .limit(500);
  const q = searchTerm(sp.q);
  if (q) query = query.or(`company_name.ilike.%${q}%,contact_name.ilike.%${q}%,work_email.ilike.%${q}%`);
  if (sp.stage && (LEAD_STAGES as readonly string[]).includes(sp.stage)) query = query.eq("stage", sp.stage);
  if (sp.owner === "me") query = query.eq("owner_id", viewer.id);
  else if (sp.owner === "none") query = query.is("owner_id", null);
  else if (sp.owner && /^[0-9a-f-]{36}$/.test(sp.owner)) query = query.eq("owner_id", sp.owner);
  if (sp.follow === "overdue") query = query.lte("next_follow_up", today).not("stage", "in", "(Won,Lost)");
  else if (sp.follow === "week") query = query.gte("next_follow_up", today).lte("next_follow_up", addDays(today, 7));
  else if (sp.follow === "none") query = query.is("next_follow_up", null);

  const [{ data: leads }, { data: apollo }] = await Promise.all([
    query,
    supabase.from("integration_status").select("enabled").eq("provider", "apollo").maybeSingle(),
  ]);
  const filtered = !!(q || sp.stage || sp.owner || sp.follow);

  return (
    <>
      <PageHeader
        title="Sales CRM"
        description="Every lead in one list. Search, filter and follow up."
        action={
          <>
            {apollo?.enabled && viewer.can("importApollo") && <LinkButton href="/crm/apollo">Import from Apollo</LinkButton>}
            <CsvImport action={importCsv} />
            <FormDialog trigger="Add Lead" title="Add lead" description="Only the company name is required." action={addLead} submitLabel="Add lead">
              <LeadFields owners={owners} />
            </FormDialog>
          </>
        }
      />

      <form className="card mb-4 grid gap-3 p-3 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))_auto]" role="search">
        <label className="sr-only" htmlFor="q">Search leads</label>
        <input id="q" name="q" defaultValue={sp.q} placeholder="Search company, contact or email" className="field" />
        <label className="sr-only" htmlFor="stage">Stage</label>
        <select id="stage" name="stage" defaultValue={sp.stage ?? ""} className="field">
          <option value="">All stages</option>
          {LEAD_STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="sr-only" htmlFor="owner">Owner</label>
        <select id="owner" name="owner" defaultValue={sp.owner ?? ""} className="field">
          <option value="">Any owner</option>
          <option value="me">My leads</option>
          <option value="none">Unassigned</option>
          {owners.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <label className="sr-only" htmlFor="follow">Follow-up</label>
        <select id="follow" name="follow" defaultValue={sp.follow ?? ""} className="field">
          <option value="">Any follow-up</option>
          <option value="overdue">Due or overdue</option>
          <option value="week">Next 7 days</option>
          <option value="none">No follow-up set</option>
        </select>
        <div className="flex gap-2">
          <button className={buttonClass("secondary")}>Filter</button>
          {filtered && <Link href="/crm" className={buttonClass("ghost")}>Clear</Link>}
        </div>
      </form>

      {!leads?.length ? (
        <EmptyState title={filtered ? "No leads match these filters" : "No leads yet"}>
          {filtered ? "Try clearing a filter." : "Add your first lead or import a CSV."}
        </EmptyState>
      ) : (
        <div className="card overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead className="hidden border-b border-line text-left text-xs uppercase tracking-wide text-faint md:table-header-group">
              <tr>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Next follow-up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {leads.map((l) => {
                const late = isFollowUpOverdue(l, today);
                return (
                  <tr key={l.id} className="relative flex flex-col gap-1 px-4 py-3 transition-colors hover:bg-surface-3 md:table-row md:p-0">
                    <td className="md:px-4 md:py-3">
                      <Link href={`/crm/${l.id}`} className="font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent-text">
                        {l.company_name}
                      </Link>
                      <span className="block text-xs text-muted">{[l.contact_name, l.work_email].filter(Boolean).join(" · ") || "No contact yet"}</span>
                    </td>
                    <td className="md:px-4 md:py-3"><StatusBadge status={l.stage} />{l.client_id && <span className="ml-2 text-xs text-ok">Client</span>}</td>
                    <td className="text-muted md:px-4 md:py-3"><span className="md:hidden">Owner: </span>{(l.owner_id && ownerNames.get(l.owner_id)) || "Unassigned"}</td>
                    <td className="text-muted md:px-4 md:py-3"><span className="md:hidden">Source: </span>{l.source}</td>
                    <td className={`md:px-4 md:py-3 ${late ? "font-medium text-danger" : "text-muted"}`}>
                      {l.next_follow_up ? <>{late && <span className="sr-only">Overdue: </span>}{formatShortDate(l.next_follow_up)}</> : <span className="text-faint">None</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-faint">{leads?.length ?? 0} lead{leads?.length === 1 ? "" : "s"} shown. Outreach sequences are managed in Apollo.</p>
    </>
  );
}
