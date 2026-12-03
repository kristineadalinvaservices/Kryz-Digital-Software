import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStaffOptions } from "@/lib/queries";
import { searchTerm } from "@/lib/search";
import { CANDIDATE_STAGES } from "@/lib/domain/hr";
import { formatShortDate } from "@/lib/domain/dates";
import { PageHeader, EmptyState, Card, CardTitle } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionButton } from "@/components/ui/ActionForm";
import { TextField, TextArea } from "@/components/ui/Field";
import { buttonClass } from "@/components/ui/Button";
import { CandidateFields } from "../CandidateFields";
import { addCandidate, addRole, setRoleStatus } from "../actions";

export const metadata: Metadata = { title: "Recruitment" };

export default async function RecruitmentPage({ searchParams }: { searchParams: Promise<{ q?: string; stage?: string; role?: string }> }) {
  const viewer = await requireStaff();
  const sp = await searchParams;
  const supabase = await createClient();
  const hr = viewer.can("editHr");
  let query = supabase.from("candidates").select("id, full_name, stage, next_step, next_step_date, portfolio_url, job_roles(title)").order("next_step_date", { nullsFirst: false });
  const q = searchTerm(sp.q);
  if (q) query = query.ilike("full_name", `%${q}%`);
  if (sp.stage && (CANDIDATE_STAGES as readonly string[]).includes(sp.stage)) query = query.eq("stage", sp.stage);
  if (sp.role && /^[0-9a-f-]{36}$/.test(sp.role)) query = query.eq("role_id", sp.role);
  const [{ data: candidates }, { data: roles }, owners] = await Promise.all([query, supabase.from("job_roles").select("*").order("status").order("title"), getStaffOptions()]);
  const roleOptions = (roles ?? []).filter((r) => r.status !== "Closed").map((r) => ({ value: r.id, label: r.title }));

  return (
    <>
      <PageHeader title="Recruitment" description="Open roles, candidates and their next steps. Feedback and offer details are visible to HR only."
        action={hr && <>
          <FormDialog trigger="Add role" triggerVariant="secondary" title="Add role" action={addRole}>
            <TextField label="Role title" name="title" required />
            <TextField label="Department" name="department" />
            <TextArea label="Description" name="description" />
          </FormDialog>
          <FormDialog trigger="Add Candidate" title="Add candidate" action={addCandidate} submitLabel="Add candidate">
            <CandidateFields roles={roleOptions} owners={owners} />
          </FormDialog>
        </>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <form className="card mb-4 grid gap-3 p-3 sm:grid-cols-[minmax(0,2fr)_repeat(2,minmax(0,1fr))_auto]" role="search">
            <label htmlFor="rq" className="sr-only">Search candidates</label>
            <input id="rq" name="q" defaultValue={sp.q} placeholder="Search candidates" className="field" />
            <label htmlFor="rs" className="sr-only">Stage</label>
            <select id="rs" name="stage" defaultValue={sp.stage ?? ""} className="field"><option value="">All stages</option>{CANDIDATE_STAGES.map((s) => <option key={s}>{s}</option>)}</select>
            <label htmlFor="rr" className="sr-only">Role</label>
            <select id="rr" name="role" defaultValue={sp.role ?? ""} className="field"><option value="">All roles</option>{(roles ?? []).map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select>
            <button className={buttonClass("secondary")}>Filter</button>
          </form>
          {!candidates?.length ? <EmptyState title="No candidates found" /> : (
            <ul className="card divide-y divide-line p-0">
              {candidates.map((c) => (
                <li key={c.id}>
                  <Link href={`/hr/recruitment/${c.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-3">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{c.full_name}</span>
                      <span className="block text-xs text-muted">{c.job_roles?.title ?? "No role"}{c.next_step ? ` · Next: ${c.next_step}` : ""}{c.next_step_date ? ` (${formatShortDate(c.next_step_date)})` : ""}</span>
                    </span>
                    <StatusBadge status={c.stage} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Card className="h-fit">
          <CardTitle>Roles</CardTitle>
          {!roles?.length ? <p className="text-sm text-muted">No roles yet.</p> : (
            <ul className="flex flex-col gap-3">
              {roles.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
                  <span><Link href={`/hr/recruitment?role=${r.id}`} className="hover:text-accent-text">{r.title}</Link><span className="block text-xs text-muted">{r.department}</span></span>
                  {hr ? <ActionButton action={setRoleStatus} fields={{ id: r.id, status: r.status === "Open" ? "Closed" : "Open" }} variant="ghost">{r.status === "Open" ? "Close" : "Reopen"}</ActionButton> : <StatusBadge status={r.status} />}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
