"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCapability, requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { handle, str, oneOf, date, email, url, uuid, bool, ok, fail, dbFail, FormError } from "@/lib/forms";
import { uploadPrivateFile } from "@/lib/files";
import { CANDIDATE_STAGES, CHECKLIST_CATEGORIES, EMPLOYMENT_TYPES, LEAVE_KINDS, MEMBER_STATUSES, DOC_CATEGORIES, parseTemplateItems } from "@/lib/domain/hr";

const r = (...paths: string[]) => paths.forEach((p) => revalidatePath(p));

// Team directory -------------------------------------------------------------
function memberFields(fd: FormData) {
  return {
    full_name: str(fd, "full_name", { max: 200, required: "Name is required." })!,
    role_title: str(fd, "role_title", { max: 200 }),
    department: str(fd, "department", { max: 100 }),
    employment_type: oneOf(fd, "employment_type", EMPLOYMENT_TYPES, "Employee"),
    email: email(fd, "email"),
    location: str(fd, "location", { max: 100 }),
    timezone: str(fd, "timezone", { max: 60 }),
    start_date: date(fd, "start_date"),
    end_date: date(fd, "end_date"),
    status: oneOf(fd, "status", MEMBER_STATUSES, "Active"),
  };
}

export const addMember = handle(async (fd) => {
  await requireCapability("editHr");
  const supabase = await createClient();
  const { data, error } = await supabase.from("team_members").insert(memberFields(fd)).select("id").single();
  if (error) return dbFail(error);
  r("/hr", "/hr/team");
  redirect(`/hr/team/${data.id}`);
});

export const updateMember = handle(async (fd) => {
  await requireCapability("editHr");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("team_members").update(memberFields(fd)).eq("id", id);
  if (error) return dbFail(error);
  r(`/hr/team/${id}`, "/hr/team");
  return ok("Saved.");
});

/** Compensation and contract: HR only, stored in a separate table with HR-only access. */
export const updateMemberPrivate = handle(async (fd) => {
  await requireCapability("viewHrPrivate");
  const id = uuid(fd, "team_member_id")!;
  const supabase = await createClient();
  const contract_file_path = await uploadPrivateFile(supabase, "hr-private", `contracts/${id}`, fd.get("file"), true);
  const { error } = await supabase.from("team_member_private").upsert({
    team_member_id: id,
    compensation: str(fd, "compensation", { max: 500 }),
    contract_url: url(fd, "contract_url"),
    private_notes: str(fd, "private_notes", { max: 5000 }),
    ...(contract_file_path ? { contract_file_path } : {}),
    updated_at: new Date().toISOString(),
  });
  if (error) return dbFail(error);
  r(`/hr/team/${id}`);
  return ok("Private details saved.");
});

// Recruitment ------------------------------------------------------------------
export const addRole = handle(async (fd) => {
  await requireCapability("editHr");
  const supabase = await createClient();
  const { error } = await supabase.from("job_roles").insert({
    title: str(fd, "title", { max: 200, required: "Role title is required." })!,
    department: str(fd, "department", { max: 100 }),
    description: str(fd, "description", { max: 5000 }),
  });
  if (error) return dbFail(error);
  r("/hr/recruitment", "/hr");
  return ok("Role added.");
});

export const setRoleStatus = handle(async (fd) => {
  await requireCapability("editHr");
  const supabase = await createClient();
  const { error } = await supabase.from("job_roles").update({ status: oneOf(fd, "status", ["Open", "Paused", "Closed"] as const) }).eq("id", uuid(fd, "id")!);
  if (error) return dbFail(error);
  r("/hr/recruitment");
  return ok();
});

function candidateFields(fd: FormData) {
  return {
    full_name: str(fd, "full_name", { max: 200, required: "Candidate name is required." })!,
    role_id: uuid(fd, "role_id", false),
    email: email(fd, "email"),
    portfolio_url: url(fd, "portfolio_url"),
    stage: oneOf(fd, "stage", CANDIDATE_STAGES, "Applied"),
    next_step: str(fd, "next_step", { max: 500 }),
    next_step_date: date(fd, "next_step_date"),
    source: str(fd, "source", { max: 100 }),
    owner_id: uuid(fd, "owner_id", false),
  };
}

export const addCandidate = handle(async (fd) => {
  await requireCapability("editHr");
  const supabase = await createClient();
  const { data, error } = await supabase.from("candidates").insert(candidateFields(fd)).select("id").single();
  if (error) return dbFail(error);
  r("/hr/recruitment", "/hr");
  redirect(`/hr/recruitment/${data.id}`);
});

export const updateCandidate = handle(async (fd) => {
  await requireCapability("editHr");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("candidates").update(candidateFields(fd)).eq("id", id);
  if (error) return dbFail(error);
  r(`/hr/recruitment/${id}`, "/hr/recruitment");
  return ok("Saved.");
});

export const addFeedback = handle(async (fd) => {
  await requireCapability("viewHrPrivate");
  const id = uuid(fd, "candidate_id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("candidate_feedback").insert({ candidate_id: id, body: str(fd, "body", { max: 5000, required: "Write some feedback first." })! });
  if (error) return dbFail(error);
  r(`/hr/recruitment/${id}`);
  return ok("Feedback added.");
});

// Checklists ---------------------------------------------------------------------
export const startChecklist = handle(async (fd) => {
  await requireCapability("editHr");
  const memberId = uuid(fd, "team_member_id")!;
  const templateId = uuid(fd, "template_id")!;
  const supabase = await createClient();
  const [{ data: tpl }, { data: member }] = await Promise.all([
    supabase.from("checklist_templates").select("*").eq("id", templateId).single(),
    supabase.from("team_members").select("full_name").eq("id", memberId).single(),
  ]);
  if (!tpl || !member) return fail("Choose a team member and a checklist template.");
  const { data: list, error } = await supabase.from("checklists").insert({
    team_member_id: memberId, kind: tpl.kind, title: `${tpl.kind}: ${member.full_name}`, due_date: date(fd, "due_date"),
  }).select("id").single();
  if (error) return dbFail(error);
  const items = (tpl.items as { title: string; category: string }[]).map((it, i) => ({
    checklist_id: list.id, title: it.title, category: (CHECKLIST_CATEGORIES as readonly string[]).includes(it.category) ? it.category : "Other", position: i,
  }));
  if (items.length) await supabase.from("checklist_items").insert(items);
  r("/hr/checklists", `/hr/team/${memberId}`, "/hr");
  redirect(`/hr/checklists/${list.id}`);
});

export const toggleItem = handle(async (fd) => {
  const viewer = await requireCapability("editHr");
  const id = uuid(fd, "id")!;
  const done = fd.get("done") === "true";
  const supabase = await createClient();
  const { data, error } = await supabase.from("checklist_items").update({
    done, done_at: done ? new Date().toISOString() : null, done_by: done ? viewer.id : null,
  }).eq("id", id).select("checklist_id").single();
  if (error) return dbFail(error);
  r(`/hr/checklists/${data.checklist_id}`, "/hr/checklists", "/hr");
  return ok();
});

export const addItem = handle(async (fd) => {
  await requireCapability("editHr");
  const checklistId = uuid(fd, "checklist_id")!;
  const supabase = await createClient();
  const { count } = await supabase.from("checklist_items").select("id", { count: "exact", head: true }).eq("checklist_id", checklistId);
  const { error } = await supabase.from("checklist_items").insert({
    checklist_id: checklistId, title: str(fd, "title", { max: 300, required: "Item title is required." })!,
    category: oneOf(fd, "category", CHECKLIST_CATEGORIES, "Other"), position: count ?? 0,
  });
  if (error) return dbFail(error);
  r(`/hr/checklists/${checklistId}`);
  return ok("Item added.");
});

export const saveTemplate = handle(async (fd) => {
  await requireCapability("editHr");
  const id = uuid(fd, "id", false);
  const items = parseTemplateItems(str(fd, "items", { max: 10000 }) ?? "");
  if (!items.length) throw new FormError("items", "Add at least one item.");
  const values = { name: str(fd, "name", { max: 200, required: "Template name is required." })!, kind: oneOf(fd, "kind", ["Onboarding", "Offboarding"] as const), items };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("checklist_templates").update(values).eq("id", id) : await supabase.from("checklist_templates").insert(values);
  if (error) return dbFail(error);
  r("/hr/checklists");
  return ok("Template saved.");
});

// Leave ----------------------------------------------------------------------------
export const addLeave = handle(async (fd) => {
  await requireStaff(); // HR, or anyone booking for their own directory entry (checked by RLS)
  const start = date(fd, "start_date", "Start date is required.")!;
  const end = date(fd, "end_date") ?? start;
  if (end < start) throw new FormError("end_date", "End date is before the start date.");
  const supabase = await createClient();
  const { error } = await supabase.from("leave_requests").insert({
    team_member_id: uuid(fd, "team_member_id")!, kind: oneOf(fd, "kind", LEAVE_KINDS, "Annual leave"),
    start_date: start, end_date: end, note: str(fd, "note", { max: 1000 }),
  });
  if (error) return dbFail(error);
  r("/hr/leave", "/hr");
  return ok("Leave added.");
});

export const setLeaveStatus = handle(async (fd) => {
  await requireCapability("editHr");
  const supabase = await createClient();
  const { error } = await supabase.from("leave_requests").update({ status: oneOf(fd, "status", ["Pending", "Approved", "Declined"] as const) }).eq("id", uuid(fd, "id")!);
  if (error) return dbFail(error);
  r("/hr/leave", "/hr");
  return ok();
});

// Documents ------------------------------------------------------------------------
export const addDocument = handle(async (fd) => {
  await requireCapability("editHr");
  const supabase = await createClient();
  const link = url(fd, "url");
  const restricted = bool(fd, "restricted");
  const file_path = await uploadPrivateFile(supabase, "hr-private", restricted ? "documents/restricted" : "documents/open", fd.get("file"), true);
  if (!link && !file_path) throw new FormError("url", "Add a link or upload a file.");
  const { error } = await supabase.from("hr_documents").insert({
    title: str(fd, "title", { max: 200, required: "Title is required." })!, category: oneOf(fd, "category", DOC_CATEGORIES, "Policy"),
    url: link, file_path, restricted,
  });
  if (error) return dbFail(error);
  r("/hr/documents");
  return ok("Document added.");
});
