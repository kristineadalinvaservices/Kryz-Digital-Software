import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/domain/dates";
import { progress } from "@/lib/domain/hr";
import { PageHeader, Card, CardTitle, DefinitionList, ExternalLink } from "@/components/ui/Page";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormDialog } from "@/components/ui/FormDialog";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SelectField, TextArea, TextField } from "@/components/ui/Field";
import { MemberFields } from "../../MemberFields";
import { startChecklist, updateMember, updateMemberPrivate } from "../../actions";

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: m } = await supabase.from("team_members").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const hr = viewer.can("editHr");
  const [priv, lists, templates, leave] = await Promise.all([
    viewer.can("viewHrPrivate") ? supabase.from("team_member_private").select("*").eq("team_member_id", id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("checklists").select("id, title, kind, checklist_items(done)").eq("team_member_id", id).order("created_at", { ascending: false }),
    hr ? supabase.from("checklist_templates").select("id, name").order("name") : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    supabase.from("leave_requests").select("id, kind, start_date, end_date, status").eq("team_member_id", id).order("start_date", { ascending: false }).limit(5),
  ]);
  const p = priv.data;

  return (
    <>
      <PageHeader eyebrow={<Link href="/hr/team" className="hover:text-text">← Team Directory</Link>} title={m.full_name}
        description={[m.role_title, m.employment_type].filter(Boolean).join(" · ")}
        action={<>
          <StatusBadge status={m.status} />
          {hr && <FormDialog trigger="Edit" triggerVariant="secondary" title="Edit team member" action={updateMember}><input type="hidden" name="id" value={m.id} /><MemberFields m={m} /></FormDialog>}
        </>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Profile</CardTitle>
            <DefinitionList items={[
              ["Email", m.email], ["Department", m.department], ["Location", m.location], ["Timezone", m.timezone],
              ["Start date", m.start_date && formatDate(m.start_date)], ["End date", m.end_date && formatDate(m.end_date)],
            ]} />
          </Card>
          <Card>
            <CardTitle action={hr && templates.data?.length ? (
              <FormDialog trigger="Start checklist" triggerVariant="secondary" triggerSize="sm" title="Start a checklist" action={startChecklist} submitLabel="Start">
                <input type="hidden" name="team_member_id" value={m.id} />
                <SelectField label="Template" name="template_id" required options={templates.data.map((t) => ({ value: t.id, label: t.name }))} placeholder="Choose a template" />
                <TextField label="Due date" name="due_date" type="date" />
              </FormDialog>
            ) : null}>Onboarding & offboarding</CardTitle>
            {!lists.data?.length ? <p className="text-sm text-muted">No checklists yet.</p> : (
              <ul className="flex flex-col gap-2">
                {lists.data.map((l) => {
                  const pr = progress(l.checklist_items);
                  return (
                    <li key={l.id}>
                      <Link href={`/hr/checklists/${l.id}`} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-surface-3">
                        <span className="text-sm">{l.title}</span><span className="text-xs text-muted">{pr.done}/{pr.total} done</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
        <div className="flex flex-col gap-4">
          {viewer.can("viewHrPrivate") && (
            <Card className="border-[#3b2e5c]">
              <CardTitle>Compensation & contract <span className="ml-1 text-xs font-normal text-faint">HR only</span></CardTitle>
              <ActionForm action={updateMemberPrivate} resetOnSuccess={false} className="flex flex-col gap-3">
                <input type="hidden" name="team_member_id" value={m.id} />
                <TextField label="Compensation" name="compensation" defaultValue={p?.compensation} placeholder="For example GBP 30,000 per year" />
                <TextField label="Contract link" name="contract_url" defaultValue={p?.contract_url} />
                {p?.contract_file_path && <p className="text-xs"><a className="text-accent-text" href={`/hr/documents/contract-${m.id}/file`} target="_blank" rel="noopener">Open uploaded contract</a></p>}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="cf" className="text-sm font-medium">Upload contract</label>
                  <input id="cf" type="file" name="file" accept="application/pdf,image/png,image/jpeg,.docx" className="field" />
                </div>
                <TextArea label="Private notes" name="private_notes" defaultValue={p?.private_notes} rows={3} />
                <SubmitButton variant="secondary">Save private details</SubmitButton>
              </ActionForm>
            </Card>
          )}
          <Card>
            <CardTitle action={<Link href="/hr/leave" className="text-xs text-accent-text">All leave</Link>}>Recent leave</CardTitle>
            {!leave.data?.length ? <p className="text-sm text-muted">None recorded.</p> : (
              <ul className="flex flex-col gap-2 text-sm">
                {leave.data.map((l) => <li key={l.id} className="flex items-center justify-between gap-2"><span>{l.kind}<span className="block text-xs text-muted">{formatDate(l.start_date)} to {formatDate(l.end_date)}</span></span><StatusBadge status={l.status} /></li>)}
              </ul>
            )}
          </Card>
          {p?.contract_url && viewer.can("viewHrPrivate") && <Card><ExternalLink href={p.contract_url}>Open contract link</ExternalLink></Card>}
        </div>
      </div>
    </>
  );
}
