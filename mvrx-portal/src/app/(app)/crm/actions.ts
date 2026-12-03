"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { handle, str, oneOf, date, email, url, uuid, ok, fail, dbFail } from "@/lib/forms";
import { LEAD_SOURCES, LEAD_STAGES } from "@/lib/domain/crm";
import { csvToLeads } from "@/lib/domain/csv";

function leadFields(fd: FormData) {
  return {
    company_name: str(fd, "company_name", { max: 200, required: "Company name is required." })!,
    contact_name: str(fd, "contact_name", { max: 200 }),
    job_title: str(fd, "job_title", { max: 200 }),
    work_email: email(fd, "work_email"),
    phone: str(fd, "phone", { max: 50 }),
    linkedin_url: url(fd, "linkedin_url"),
    website: url(fd, "website"),
    source: oneOf(fd, "source", LEAD_SOURCES, "Other"),
    service_interest: str(fd, "service_interest", { max: 200 }),
    owner_id: uuid(fd, "owner_id", false),
    notes: str(fd, "notes", { max: 5000 }),
    next_follow_up: date(fd, "next_follow_up"),
  };
}

export const addLead = handle(async (fd) => {
  await requireCapability("viewCrm");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .insert({ ...leadFields(fd), stage: oneOf(fd, "stage", LEAD_STAGES, "New") })
    .select("id")
    .single();
  if (error) return dbFail(error, "A lead with that work email already exists.");
  revalidatePath("/crm");
  redirect(`/crm/${data.id}`);
});

export const updateLead = handle(async (fd) => {
  await requireCapability("viewCrm");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase
    .from("leads")
    .update({ ...leadFields(fd), agreed_scope: str(fd, "agreed_scope", { max: 5000 }) })
    .eq("id", id);
  if (error) return dbFail(error, "A lead with that work email already exists.");
  revalidatePath(`/crm/${id}`);
  revalidatePath("/crm");
  return ok("Lead saved.");
});

export const setLeadStage = handle(async (fd) => {
  await requireCapability("viewCrm");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("leads").update({ stage: oneOf(fd, "stage", LEAD_STAGES) }).eq("id", id);
  if (error) return dbFail(error);
  revalidatePath(`/crm/${id}`);
  revalidatePath("/crm");
  return ok();
});

export const convertLead = handle(async (fd) => {
  await requireCapability("viewCrm");
  const id = uuid(fd, "id")!;
  const existing = uuid(fd, "existing_client_id", false);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("convert_lead_to_client", {
    p_lead_id: id,
    p_existing_client_id: existing ?? undefined,
    p_scope: str(fd, "agreed_scope", { max: 5000 }) ?? undefined,
  });
  if (error) {
    if (error.message.includes("only Won")) return fail("Mark the deal as Won before converting it.");
    return dbFail(error);
  }
  revalidatePath(`/crm/${id}`);
  revalidatePath("/clients");
  redirect(`/clients/${data}`);
});

export const importCsv = handle(async (fd) => {
  const viewer = await requireCapability("viewCrm");
  const text = str(fd, "csv", { max: 2_000_000, required: "Choose a CSV file first." })!;
  const { rows, skipped } = csvToLeads(text);
  if (rows.length === 0) return fail(skipped.length ? `No rows could be imported. First problem: line ${skipped[0].line}, ${skipped[0].reason.toLowerCase()}.` : "The file has no rows.");
  const supabase = await createClient();
  const emails = rows.map((r) => r.work_email).filter(Boolean) as string[];
  const existing = new Set<string>();
  for (let i = 0; i < emails.length; i += 200) {
    const { data } = await supabase.from("leads").select("work_email").in("work_email", emails.slice(i, i + 200));
    (data ?? []).forEach((d) => d.work_email && existing.add(d.work_email.toLowerCase()));
  }
  const seen = new Set<string>();
  const fresh = rows.filter((r) => {
    if (!r.work_email) return true;
    if (existing.has(r.work_email) || seen.has(r.work_email)) return false;
    seen.add(r.work_email);
    return true;
  });
  const duplicates = rows.length - fresh.length;
  if (fresh.length) {
    const { error } = await supabase.from("leads").insert(fresh.map((r) => ({ ...r, owner_id: viewer.id, stage: "New" })));
    if (error) return dbFail(error, "Some rows match leads that already exist. Nothing was imported.");
  }
  revalidatePath("/crm");
  const parts = [`Imported ${fresh.length} lead${fresh.length === 1 ? "" : "s"}.`];
  if (duplicates) parts.push(`${duplicates} already in the CRM (matched by work email) were left unchanged.`);
  if (skipped.length) parts.push(`${skipped.length} row${skipped.length === 1 ? "" : "s"} skipped.`);
  return ok(parts.join(" "));
});
