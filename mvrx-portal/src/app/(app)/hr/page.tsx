import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatShortDate, todayISO } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { MemberFields } from "./MemberFields";
import { addMember } from "./actions";

export const metadata: Metadata = { title: "HR" };

export default async function HrOverview() {
  const viewer = await requireStaff();
  const supabase = await createClient();
  const today = todayISO();
  const [members, candidates, items, leave, docs] = await Promise.all([
    supabase.from("team_members").select("id, status").neq("status", "Left"),
    supabase.from("candidates").select("id, full_name, next_step, next_step_date, stage").not("stage", "in", "(Hired,Rejected)").order("next_step_date", { nullsFirst: false }),
    supabase.from("checklist_items").select("id, done, checklist_id"),
    supabase.from("leave_requests").select("id, status, start_date, end_date").gte("end_date", today),
    supabase.from("hr_documents").select("id", { count: "exact", head: true }),
  ]);
  const openItems = (items.data ?? []).filter((i) => !i.done).length;
  const openLists = new Set((items.data ?? []).filter((i) => !i.done).map((i) => i.checklist_id)).size;
  const pendingLeave = (leave.data ?? []).filter((l) => l.status === "Pending").length;
  const awayNow = (leave.data ?? []).filter((l) => l.status === "Approved" && l.start_date <= today).length;

  const cards = [
    { href: "/hr/team", title: "Team Directory", stat: `${members.data?.length ?? 0} people`, note: `${(members.data ?? []).filter((m) => m.status === "Onboarding").length} onboarding` },
    { href: "/hr/recruitment", title: "Recruitment", stat: `${candidates.data?.length ?? 0} active candidates`, note: candidates.data?.[0]?.next_step ? `Next: ${candidates.data[0].next_step}${candidates.data[0].next_step_date ? `, ${formatShortDate(candidates.data[0].next_step_date)}` : ""}` : "No next steps" },
    { href: "/hr/checklists", title: "Team Onboarding & Offboarding", stat: `${openLists} open checklist${openLists === 1 ? "" : "s"}`, note: `${openItems} item${openItems === 1 ? "" : "s"} to do` },
    { href: "/hr/leave", title: "Leave & Availability", stat: `${awayNow} away today`, note: `${pendingLeave} request${pendingLeave === 1 ? "" : "s"} pending` },
    { href: "/hr/documents", title: "Documents & Policies", stat: `${docs.count ?? 0} documents`, note: "Handbook, policies, templates" },
  ];

  return (
    <>
      <PageHeader
        title="HR"
        description="People, hiring, onboarding, time off and policies."
        action={viewer.can("editHr") && (
          <FormDialog trigger="Add Team Member" title="Add team member" action={addMember} submitLabel="Add">
            <MemberFields />
          </FormDialog>
        )}
      />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="card card-hover flex h-full flex-col gap-2 p-5">
              <span className="font-display text-lg font-semibold">{c.title}</span>
              <span className="text-2xl font-semibold tabular-nums">{c.stat}</span>
              <span className="text-sm text-muted">{c.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
