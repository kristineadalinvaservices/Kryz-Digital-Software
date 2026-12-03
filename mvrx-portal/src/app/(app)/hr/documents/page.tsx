import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { searchTerm } from "@/lib/search";
import { DOC_CATEGORIES } from "@/lib/domain/hr";
import { PageHeader, EmptyState, ExternalLink } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SelectField, TextField, Checkbox, MoreDetails } from "@/components/ui/Field";
import { addDocument } from "../actions";

export const metadata: Metadata = { title: "Documents & Policies" };

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const viewer = await requireStaff();
  const sp = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("hr_documents").select("*").order("category").order("title");
  const q = searchTerm(sp.q);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data: docs } = await query;
  return (
    <>
      <PageHeader title="Documents & Policies" description="Handbook, policies and templates. Agreements marked restricted are visible to HR only."
        action={viewer.can("editHr") && (
          <FormDialog trigger="Add Document" title="Add document" action={addDocument}>
            <TextField label="Title" name="title" required />
            <SelectField label="Category" name="category" options={DOC_CATEGORIES} />
            <TextField label="Link" name="url" placeholder="https://" hint="Add a link, or upload a file below." />
            <Checkbox name="restricted" label="Restricted to HR" hint="Use for contracts, compensation and anything personal." />
            <MoreDetails>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="df" className="text-sm font-medium">Upload file</label>
                <input id="df" name="file" type="file" accept="application/pdf,image/png,image/jpeg,.docx" className="field" />
                <p className="text-xs text-faint">Stored privately. PDF, Word, PNG or JPG up to 20 MB.</p>
              </div>
            </MoreDetails>
          </FormDialog>
        )} />
      <form className="card mb-4 p-3" role="search">
        <label htmlFor="dq" className="sr-only">Search documents</label>
        <input id="dq" name="q" defaultValue={sp.q} placeholder="Search documents" className="field" />
      </form>
      {!docs?.length ? <EmptyState title="No documents found" /> : (
        <ul className="card divide-y divide-line p-0">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{d.title}</span>
                <span className="block text-xs text-muted">{d.category}</span>
              </span>
              {d.restricted && <StatusBadge status="HR only" tone="violet" />}
              <span className="flex gap-3 text-sm">
                {d.url && <ExternalLink href={d.url}>Open link</ExternalLink>}
                {d.file_path && <a href={`/hr/documents/${d.id}/file`} target="_blank" rel="noopener" className="text-accent-text">Open file</a>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
