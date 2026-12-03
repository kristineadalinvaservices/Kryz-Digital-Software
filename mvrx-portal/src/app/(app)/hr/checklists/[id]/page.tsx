import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/domain/dates";
import { CHECKLIST_CATEGORIES, progress } from "@/lib/domain/hr";
import { PageHeader, Card, CardTitle } from "@/components/ui/Page";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SelectField, TextField } from "@/components/ui/Field";
import { ChecklistItem } from "./ChecklistItem";
import { addItem, toggleItem } from "../../actions";

export default async function ChecklistPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: list } = await supabase.from("checklists").select("*, team_members(id, full_name), checklist_items(*)").eq("id", id).maybeSingle();
  if (!list) notFound();
  const hr = viewer.can("editHr");
  const items = [...list.checklist_items].sort((a, b) => a.position - b.position);
  const pr = progress(items);
  const groups = CHECKLIST_CATEGORIES.map((c) => [c, items.filter((i) => i.category === c)] as const).filter(([, g]) => g.length);

  return (
    <>
      <PageHeader eyebrow={<Link href="/hr/checklists" className="hover:text-text">← Onboarding & Offboarding</Link>} title={list.title}
        description={`${pr.done} of ${pr.total} done${list.due_date ? ` · due ${formatDate(list.due_date)}` : ""}`}
        action={list.team_members && <Link href={`/hr/team/${list.team_members.id}`} className="text-sm text-accent-text">View {list.team_members.full_name}</Link>} />
      <div className="mb-4 h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuenow={pr.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Checklist progress">
        <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pr.pct}%` }} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex flex-col gap-4">
          {groups.map(([cat, g]) => (
            <Card key={cat}>
              <CardTitle>{cat}</CardTitle>
              <ul className="flex flex-col gap-1" data-testid="checklist-items">
                {g.map((i) => <ChecklistItem key={i.id} id={i.id} title={i.title} done={i.done} doneAt={i.done_at} canEdit={hr} action={toggleItem} />)}
              </ul>
            </Card>
          ))}
        </div>
        {hr && (
          <Card className="h-fit">
            <CardTitle>Add item</CardTitle>
            <ActionForm action={addItem} className="flex flex-col gap-3">
              <input type="hidden" name="checklist_id" value={list.id} />
              <TextField label="Item" name="title" required />
              <SelectField label="Category" name="category" options={CHECKLIST_CATEGORIES} defaultValue="Other" />
              <SubmitButton variant="secondary">Add item</SubmitButton>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
