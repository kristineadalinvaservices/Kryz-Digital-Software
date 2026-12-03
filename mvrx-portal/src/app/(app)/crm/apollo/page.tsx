import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ApolloError, getApolloKey, searchApolloContacts } from "@/lib/apollo";
import { PageHeader, EmptyState } from "@/components/ui/Page";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { importApolloContacts } from "./actions";

export const metadata: Metadata = { title: "Import from Apollo" };

export default async function ApolloImportPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const viewer = await requireStaff();
  if (!viewer.can("importApollo")) redirect("/crm");
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 200);
  const page = Math.max(1, Math.min(500, Number(sp.page) || 1));
  const supabase = await createClient();
  const { data: status } = await supabase.from("integration_status").select("enabled").eq("provider", "apollo").maybeSingle();

  const header = (
    <PageHeader
      eyebrow={<Link href="/crm" className="hover:text-text">← Sales CRM</Link>}
      title="Import from Apollo"
      description="Preview contacts already saved in your Apollo workspace and import the ones you choose. Existing leads are matched by Apollo ID or work email, and their notes, owner and stage are kept."
    />
  );
  if (!status?.enabled) {
    return <>{header}<EmptyState title="Apollo is not connected">An admin can connect it in Settings. Manual entry and CSV import still work.</EmptyState></>;
  }

  let result: Awaited<ReturnType<typeof searchApolloContacts>> | null = null;
  let error: string | null = null;
  const key = await getApolloKey();
  if (!key) error = "Apollo is enabled but no API key is saved. Ask an admin to reconnect it.";
  else {
    try {
      result = await searchApolloContacts(key, q, page);
    } catch (e) {
      error = e instanceof ApolloError ? e.message : "Apollo search failed.";
    }
  }

  return (
    <>
      {header}
      <form className="card mb-4 flex gap-2 p-3" role="search">
        <label htmlFor="aq" className="sr-only">Search Apollo contacts</label>
        <input id="aq" name="q" defaultValue={q} placeholder="Search saved contacts by name, company or title" className="field" />
        <button className={buttonClass("secondary")}>Search</button>
      </form>
      {error && <p role="alert" className="mb-4 rounded-lg border border-[#5a2a2e] bg-[#2e1416] px-3 py-2 text-sm text-danger">{error}</p>}
      {result && (result.contacts.length === 0 ? (
        <EmptyState title="No saved contacts found">Save contacts in Apollo first, or try another search.</EmptyState>
      ) : (
        <ActionForm action={importApolloContacts} resetOnSuccess={false} className="flex flex-col gap-3">
          <input type="hidden" name="q" value={q} />
          <input type="hidden" name="page" value={page} />
          <div className="card overflow-x-auto p-0">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-faint">
                <tr><th className="w-10 px-4 py-3"><span className="sr-only">Select</span></th><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Company</th><th className="px-4 py-3">Email</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.contacts.map((c) => (
                  <tr key={c.apolloId} className="hover:bg-surface-3">
                    <td className="px-4 py-3"><input type="checkbox" name="apollo_id" value={c.apolloId} aria-label={`Select ${c.contactName ?? c.company}`} className="size-4 accent-[#2f66f5]" /></td>
                    <td className="px-4 py-3"><span className="font-medium">{c.contactName ?? "Unnamed"}</span><span className="block text-xs text-muted">{c.title}</span></td>
                    <td className="px-4 py-3">{c.company}</td>
                    <td className="px-4 py-3 text-muted">{c.email ?? "No email"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-faint">Page {page} of {result.totalPages} · {result.total} saved contacts</p>
            <div className="flex gap-2">
              {page > 1 && <Link className={buttonClass("ghost")} href={`/crm/apollo?q=${encodeURIComponent(q)}&page=${page - 1}`}>Previous</Link>}
              {page < result.totalPages && <Link className={buttonClass("ghost")} href={`/crm/apollo?q=${encodeURIComponent(q)}&page=${page + 1}`}>Next</Link>}
              <SubmitButton>Import selected</SubmitButton>
            </div>
          </div>
        </ActionForm>
      ))}
    </>
  );
}
