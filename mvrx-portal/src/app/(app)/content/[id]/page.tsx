import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientOptions, getStaffOptions } from "@/lib/queries";
import { APPROVAL_CHANNELS, isApprovalAtRisk } from "@/lib/domain/content";
import { formatDate, relativeDay, todayISO } from "@/lib/domain/dates";
import { PageHeader, Card, CardTitle, DefinitionList, ExternalLink } from "@/components/ui/Page";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionForm, ActionButton, SubmitButton } from "@/components/ui/ActionForm";
import { SelectField, TextArea, TextField } from "@/components/ui/Field";
import { PostFields } from "../PostFields";
import { deletePost, markPublished, recordApproval, setPostStatus, updatePost } from "../actions";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: post } = await supabase.from("posts").select("*, clients(id, name, requires_approval)").eq("id", id).maybeSingle();
  if (!post) notFound();
  const [clients, owners] = await Promise.all([getClientOptions(), getStaffOptions()]);
  const today = todayISO();
  const needsApproval = !!post.clients?.requires_approval;
  const risk = isApprovalAtRisk(post, needsApproval, today);
  const canEdit = viewer.can("editContent");
  const ownerName = (pid: string | null) => owners.find((o) => o.value === pid)?.label;

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/content" className="hover:text-text">← Content Calendar</Link>}
        title={post.title}
        description={`${post.clients?.name} · ${post.platform} · ${formatDate(post.planned_date)} (${relativeDay(post.planned_date, today).toLowerCase()})`}
        action={<><StatusBadge status={post.status} />{risk && <StatusBadge status="Approval at risk" tone="red" />}</>}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Details</CardTitle>
            <DefinitionList items={[
              ["Client", post.clients && <Link key="c" href={`/clients/${post.clients.id}`} className="text-accent-text">{post.clients.name}</Link>],
              ["Owner", ownerName(post.owner_id)],
              ["Approval deadline", post.approval_deadline && formatDate(post.approval_deadline)],
              ["Client approval", needsApproval ? "Required before publishing" : "Not required for this client"],
              ["Draft", <ExternalLink key="d" href={post.draft_link} />],
              ["Assets", <ExternalLink key="a" href={post.asset_link} />],
              ["Published URL", <ExternalLink key="p" href={post.published_url} />],
              ["Approval", post.approved_at ? `Received via ${post.approval_channel ?? "Other"} on ${formatDate(post.approved_at.slice(0, 10))}${post.approval_note ? `: ${post.approval_note}` : ""}` : null],
              ["Caption", post.caption && <span className="whitespace-pre-wrap">{post.caption}</span>],
            ]} />
          </Card>
          {canEdit && (
            <Card>
              <CardTitle>Edit post</CardTitle>
              <ActionForm action={updatePost} resetOnSuccess={false} className="flex flex-col gap-4">
                <input type="hidden" name="id" value={post.id} />
                <PostFields post={post} clients={clients} owners={owners} />
                <div className="flex justify-between">
                  <span />
                  <SubmitButton>Save changes</SubmitButton>
                </div>
              </ActionForm>
              <div className="mt-4 border-t border-line pt-4">
                <ActionButton action={deletePost} fields={{ id: post.id }} variant="danger" confirm="Delete this post?">Delete post</ActionButton>
              </div>
            </Card>
          )}
        </div>

        {canEdit && (
          <div className="flex flex-col gap-4">
            {post.status !== "Published" && post.status !== "Approved" && (
              <Card>
                <CardTitle>Status</CardTitle>
                <ActionForm action={setPostStatus} resetOnSuccess={false} className="flex items-end gap-2" key={post.status}>
                  <input type="hidden" name="id" value={post.id} />
                  <div className="flex-1"><SelectField label="Move to" name="status" options={["Idea", "Draft", "Needs Approval"]} defaultValue={post.status} /></div>
                  <SubmitButton variant="secondary">Update</SubmitButton>
                </ActionForm>
              </Card>
            )}
            {post.status !== "Published" && post.status !== "Approved" && (
              <Card>
                <CardTitle>Record approval</CardTitle>
                <ActionForm action={recordApproval} className="flex flex-col gap-3" resetOnSuccess={false}>
                  <input type="hidden" name="id" value={post.id} />
                  <p className="text-sm text-muted">Use this when the client approved in Slack or by email.</p>
                  <SelectField label="Approved via" name="approval_channel" options={APPROVAL_CHANNELS} defaultValue="Slack" />
                  <TextArea label="Note" name="approval_note" rows={2} placeholder="For example: Iris approved in #northwind at 10:14" />
                  <SubmitButton>Record approval</SubmitButton>
                </ActionForm>
              </Card>
            )}
            {post.status !== "Published" && (!needsApproval || post.status === "Approved") && (
              <Card>
                <CardTitle>Mark published</CardTitle>
                <ActionForm action={markPublished} className="flex flex-col gap-3" resetOnSuccess={false}>
                  <input type="hidden" name="id" value={post.id} />
                  <TextField label="Live URL" name="live_url" defaultValue={post.published_url} placeholder="https://" />
                  <SubmitButton>Mark Published</SubmitButton>
                </ActionForm>
              </Card>
            )}
            {post.status === "Published" && (
              <Card><p className="text-sm">Published{post.published_at ? ` on ${formatDate(post.published_at.slice(0, 10))}` : ""}.</p></Card>
            )}
          </div>
        )}
      </div>
    </>
  );
}
