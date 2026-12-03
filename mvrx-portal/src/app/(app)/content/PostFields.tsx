import { TextField, SelectField, TextArea, MoreDetails, FormGrid } from "@/components/ui/Field";
import { PLATFORMS } from "@/lib/domain/content";

type P = { title?: string; client_id?: string; platform?: string; planned_date?: string; owner_id?: string | null; caption?: string | null; draft_link?: string | null; asset_link?: string | null; approval_deadline?: string | null; published_url?: string | null };

export function PostFields({ post = {}, clients, owners }: { post?: P; clients: { value: string; label: string }[]; owners: { value: string; label: string }[] }) {
  return (
    <>
      <TextField label="Title" name="title" required defaultValue={post.title} maxLength={200} />
      <FormGrid>
        <SelectField label="Client" name="client_id" required options={clients} defaultValue={post.client_id} placeholder="Choose a client" />
        <SelectField label="Platform" name="platform" required options={PLATFORMS} defaultValue={post.platform} placeholder="Choose a platform" />
        <TextField label="Planned publish date" name="planned_date" type="date" required defaultValue={post.planned_date} />
      </FormGrid>
      <MoreDetails>
        <SelectField label="Owner" name="owner_id" options={owners} defaultValue={post.owner_id} placeholder="Unassigned" />
        <TextField label="Approval deadline" name="approval_deadline" type="date" defaultValue={post.approval_deadline} />
        <TextArea label="Caption" name="caption" defaultValue={post.caption} className="sm:col-span-2" rows={4} />
        <TextField label="Draft link" name="draft_link" defaultValue={post.draft_link} placeholder="https://" />
        <TextField label="Asset link" name="asset_link" defaultValue={post.asset_link} placeholder="https://" />
        <TextField label="Published URL" name="published_url" defaultValue={post.published_url} placeholder="https://" className="sm:col-span-2" />
      </MoreDetails>
    </>
  );
}
