import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStaffOptions } from "@/lib/queries";
import { formatDate } from "@/lib/domain/dates";
import { PageHeader, Card, CardTitle, DefinitionList, ExternalLink } from "@/components/ui/Page";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { TextArea } from "@/components/ui/Field";
import { CandidateFields } from "../../CandidateFields";
import { addFeedback, updateCandidate } from "../../actions";

export default async function CandidatePage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: c } = await supabase.from("candidates").select("*, job_roles(title)").eq("id", id).maybeSingle();
  if (!c) notFound();
  const canPrivate = viewer.can("viewHrPrivate");
  const [owners, roles, feedback] = await Promise.all([
    getStaffOptions(),
    supabase.from("job_roles").select("id, title").order("title"),
    canPrivate ? supabase.from("candidate_feedback").select("id, body, created_at, profiles(full_name)").eq("candidate_id", id).order("created_at", { ascending: false }) : Promise.resolve({ data: null }),
  ]);

  return (
    <>
      <PageHeader eyebrow={<Link href="/hr/recruitment" className="hover:text-text">← Recruitment</Link>} title={c.full_name} description={c.job_roles?.title ?? undefined} action={<StatusBadge status={c.stage} />} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Candidate</CardTitle>
            <DefinitionList items={[
              ["Portfolio", <ExternalLink key="p" href={c.portfolio_url} />], ["Email", c.email],
              ["Next step", c.next_step], ["Next step date", c.next_step_date && formatDate(c.next_step_date)],
              ["Source", c.source], ["Hiring owner", owners.find((o) => o.value === c.owner_id)?.label],
            ]} />
          </Card>
          {viewer.can("editHr") && (
            <Card>
              <CardTitle>Update</CardTitle>
              <ActionForm action={updateCandidate} resetOnSuccess={false} className="flex flex-col gap-4">
                <input type="hidden" name="id" value={c.id} />
                <CandidateFields c={c} roles={(roles.data ?? []).map((r) => ({ value: r.id, label: r.title }))} owners={owners} />
                <div className="flex justify-end"><SubmitButton>Save changes</SubmitButton></div>
              </ActionForm>
            </Card>
          )}
        </div>
        {canPrivate ? (
          <Card className="h-fit border-[#3b2e5c]" aria-labelledby="fb-title">
            <CardTitle id="fb-title">Feedback <span className="ml-1 text-xs font-normal text-faint">HR only</span></CardTitle>
            <ActionForm action={addFeedback} className="mb-4 flex flex-col gap-3">
              <input type="hidden" name="candidate_id" value={c.id} />
              <TextArea label="Add feedback" name="body" rows={3} required />
              <SubmitButton variant="secondary">Add feedback</SubmitButton>
            </ActionForm>
            <ul className="flex flex-col gap-3" data-testid="candidate-feedback">
              {(feedback.data ?? []).map((f) => (
                <li key={f.id} className="rounded-lg border border-line p-3 text-sm">
                  <p className="whitespace-pre-wrap">{f.body}</p>
                  <p className="mt-1 text-xs text-faint">{f.profiles?.full_name} · {formatDate(f.created_at.slice(0, 10))}</p>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <Card className="h-fit"><p className="text-sm text-muted">Interview feedback and offer details are restricted to HR.</p></Card>
        )}
      </div>
    </>
  );
}
