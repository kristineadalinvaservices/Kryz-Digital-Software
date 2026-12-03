import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LEAVE_KINDS } from "@/lib/domain/hr";
import { formatDate, todayISO } from "@/lib/domain/dates";
import { PageHeader, EmptyState } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionButton } from "@/components/ui/ActionForm";
import { SelectField, TextField, FormGrid } from "@/components/ui/Field";
import { addLeave, setLeaveStatus } from "../actions";

export const metadata: Metadata = { title: "Leave & Availability" };

export default async function LeavePage({ searchParams }: { searchParams: Promise<{ past?: string }> }) {
  const viewer = await requireStaff();
  const sp = await searchParams;
  const hr = viewer.can("editHr");
  const today = todayISO();
  const supabase = await createClient();
  let q = supabase.from("leave_requests").select("id, kind, start_date, end_date, status, note, team_members(full_name, profile_id)").order("start_date");
  if (!sp.past) q = q.gte("end_date", today);
  const [{ data: leave }, { data: members }] = await Promise.all([q, supabase.from("team_members").select("id, full_name, profile_id").neq("status", "Left").order("full_name")]);
  const bookable = (members ?? []).filter((m) => hr || m.profile_id === viewer.id).map((m) => ({ value: m.id, label: m.full_name }));
  const away = (leave ?? []).filter((l) => l.status === "Approved" && l.start_date <= today && l.end_date >= today);

  return (
    <>
      <PageHeader title="Leave & Availability" description="Who is away, and requests waiting for HR."
        action={bookable.length > 0 && (
          <FormDialog trigger="Add Leave" title="Add leave or unavailability" action={addLeave}>
            <SelectField label="Person" name="team_member_id" required options={bookable} defaultValue={bookable.length === 1 ? bookable[0].value : undefined} placeholder="Choose a person" />
            <FormGrid>
              <SelectField label="Type" name="kind" options={LEAVE_KINDS} />
              <span />
              <TextField label="From" name="start_date" type="date" required />
              <TextField label="To" name="end_date" type="date" />
            </FormGrid>
            <TextField label="Note" name="note" />
          </FormDialog>
        )} />
      <p className="mb-4 text-sm text-muted">{away.length ? `Away today: ${away.map((a) => a.team_members?.full_name).join(", ")}.` : "Everyone is available today."}</p>
      {!leave?.length ? <EmptyState title="No upcoming leave" /> : (
        <ul className="card divide-y divide-line p-0">
          {leave.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{l.team_members?.full_name}</span>
                <span className="block text-xs text-muted">{l.kind} · {formatDate(l.start_date)}{l.end_date !== l.start_date ? ` to ${formatDate(l.end_date)}` : ""}{l.note ? ` · ${l.note}` : ""}</span>
              </span>
              <StatusBadge status={l.status} />
              {hr && l.status === "Pending" && (
                <span className="flex gap-2">
                  <ActionButton action={setLeaveStatus} fields={{ id: l.id, status: "Approved" }}>Approve</ActionButton>
                  <ActionButton action={setLeaveStatus} fields={{ id: l.id, status: "Declined" }} variant="ghost">Decline</ActionButton>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
