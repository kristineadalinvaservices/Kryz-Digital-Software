import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { searchTerm } from "@/lib/search";
import { PageHeader, EmptyState } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { MemberFields } from "../MemberFields";
import { addMember } from "../actions";

export const metadata: Metadata = { title: "Team Directory" };

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ q?: string; left?: string }> }) {
  const viewer = await requireStaff();
  const sp = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("team_members").select("id, full_name, role_title, department, employment_type, email, location, status").order("full_name");
  const q = searchTerm(sp.q);
  if (q) query = query.or(`full_name.ilike.%${q}%,role_title.ilike.%${q}%,department.ilike.%${q}%,email.ilike.%${q}%`);
  if (!sp.left) query = query.neq("status", "Left");
  const { data } = await query;
  return (
    <>
      <PageHeader title="Team Directory" description="Everyone on the team, including contractors."
        action={viewer.can("editHr") && <FormDialog trigger="Add Team Member" title="Add team member" action={addMember} submitLabel="Add"><MemberFields /></FormDialog>} />
      <form className="card mb-4 flex flex-wrap items-center gap-3 p-3" role="search">
        <label htmlFor="tq" className="sr-only">Search team</label>
        <input id="tq" name="q" defaultValue={sp.q} placeholder="Search name, role, team or email" className="field flex-1" />
        <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" name="left" value="1" defaultChecked={!!sp.left} className="size-4 accent-[#2f66f5]" />Include people who left</label>
      </form>
      {!data?.length ? <EmptyState title="No one found" /> : (
        <ul className="card divide-y divide-line p-0">
          {data.map((m) => (
            <li key={m.id}>
              <Link href={`/hr/team/${m.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-3">
                <span aria-hidden className="grid size-9 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-text">{m.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{m.full_name}</span>
                  <span className="block text-xs text-muted">{[m.role_title, m.department, m.location].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="text-xs text-faint">{m.employment_type}</span>
                <StatusBadge status={m.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
