import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatShortDate } from "@/lib/domain/dates";
import { formatTemplateItems, progress } from "@/lib/domain/hr";
import { PageHeader, EmptyState, Card, CardTitle } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { SelectField, TextField, TextArea } from "@/components/ui/Field";
import { startChecklist, saveTemplate } from "../actions";

export const metadata: Metadata = { title: "Team Onboarding & Offboarding" };

export default async function ChecklistsPage() {
  const viewer = await requireStaff();
  const hr = viewer.can("editHr");
  const supabase = await createClient();
  const [{ data: lists }, { data: templates }, { data: members }] = await Promise.all([
    supabase.from("checklists").select("id, title, kind, due_date, team_members(full_name), checklist_items(done)").order("created_at", { ascending: false }),
    supabase.from("checklist_templates").select("*").order("name"),
    hr ? supabase.from("team_members").select("id, full_name").neq("status", "Left").order("full_name") : Promise.resolve({ data: [] as { id: string; full_name: string }[] }),
  ]);
  const help = "One item per line: Category | Title. Categories: Agreement, Account access, Handover, Equipment, Other.";

  return (
    <>
      <PageHeader title="Team Onboarding & Offboarding" description="Reusable checklists for agreements, account access and handovers."
        action={hr && (
          <FormDialog trigger="Start Checklist" title="Start a checklist" action={startChecklist} submitLabel="Start">
            <SelectField label="Team member" name="team_member_id" required options={(members ?? []).map((m) => ({ value: m.id, label: m.full_name }))} placeholder="Choose a person" />
            <SelectField label="Template" name="template_id" required options={(templates ?? []).map((t) => ({ value: t.id, label: t.name }))} placeholder="Choose a template" />
            <TextField label="Due date" name="due_date" type="date" />
          </FormDialog>
        )} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {!lists?.length ? <EmptyState title="No checklists yet" /> : (
          <ul className="flex flex-col gap-3">
            {lists.map((l) => {
              const pr = progress(l.checklist_items);
              return (
                <li key={l.id}>
                  <Link href={`/hr/checklists/${l.id}`} className="card card-hover flex flex-col gap-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{l.title}</span>
                      <span className="text-sm tabular-nums text-muted">{pr.done}/{pr.total}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={pr.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${l.title} progress`}>
                      <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pr.pct}%` }} />
                    </div>
                    <span className="text-xs text-faint">{l.kind}{l.due_date ? ` · due ${formatShortDate(l.due_date)}` : ""}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Card className="h-fit">
          <CardTitle action={hr && (
            <FormDialog trigger="New template" triggerVariant="secondary" triggerSize="sm" title="New checklist template" action={saveTemplate}>
              <TextField label="Name" name="name" required />
              <SelectField label="Type" name="kind" options={["Onboarding", "Offboarding"]} />
              <TextArea label="Items" name="items" rows={8} required hint={help} />
            </FormDialog>
          )}>Templates</CardTitle>
          <ul className="flex flex-col gap-2">
            {(templates ?? []).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                <span>{t.name}<span className="block text-xs text-muted">{(t.items as unknown[]).length} items · {t.kind}</span></span>
                {hr && (
                  <FormDialog trigger="Edit" triggerVariant="ghost" triggerSize="sm" title={`Edit ${t.name}`} action={saveTemplate}>
                    <input type="hidden" name="id" value={t.id} />
                    <TextField label="Name" name="name" id={`t-${t.id}-name`} required defaultValue={t.name} />
                    <SelectField label="Type" name="kind" id={`t-${t.id}-kind`} options={["Onboarding", "Offboarding"]} defaultValue={t.kind} />
                    <TextArea label="Items" name="items" id={`t-${t.id}-items`} rows={10} required hint={help} defaultValue={formatTemplateItems(t.items as { title: string; category: string }[])} />
                  </FormDialog>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
