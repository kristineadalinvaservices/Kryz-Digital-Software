"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { handle, str, oneOf, date, email, url, uuid, bool, ok, fail, dbFail, FormError } from "@/lib/forms";
import { SERVICES } from "@/lib/domain/crm";
import { questionnaireUrl } from "@/lib/site";

function services(fd: FormData): string[] {
  return fd.getAll("services").map(String).filter((s) => (SERVICES as readonly string[]).includes(s));
}

function sharedLinks(fd: FormData) {
  const raw = str(fd, "shared_links", { max: 5000 }) ?? "";
  return raw.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 20).map((line) => {
    const [label, ...rest] = line.split("|");
    const u = (rest.length ? rest.join("|") : label).trim();
    const href = /^https?:\/\//i.test(u) ? u : `https://${u}`;
    try { new URL(href); } catch { throw new FormError("shared_links", `"${line}" is not a valid link.`); }
    return { label: rest.length ? label.trim().slice(0, 80) : new URL(href).hostname, url: href };
  });
}

function clientFields(fd: FormData) {
  return {
    name: str(fd, "name", { max: 200, required: "Client name is required." })!,
    website: url(fd, "website"),
    owner_id: uuid(fd, "owner_id", false),
    services: services(fd),
    agreed_scope: str(fd, "agreed_scope", { max: 5000 }),
    requires_approval: bool(fd, "requires_approval"),
    contract_start: date(fd, "contract_start"),
    renewal_date: date(fd, "renewal_date"),
    notice_date: date(fd, "notice_date"),
    notes: str(fd, "notes", { max: 5000 }),
  };
}

export const addClient = handle(async (fd) => {
  await requireCapability("editClients");
  const supabase = await createClient();
  const { data, error } = await supabase.from("clients").insert({ ...clientFields(fd), shared_links: sharedLinks(fd) }).select("id").single();
  if (error) return dbFail(error);
  const contactName = str(fd, "contact_name", { max: 200 });
  if (contactName) {
    await supabase.from("client_contacts").insert({ client_id: data.id, name: contactName, email: email(fd, "contact_email"), is_primary: true, is_approval_contact: true });
  }
  revalidatePath("/clients");
  redirect(`/clients/${data.id}`);
});

export const updateClient = handle(async (fd) => {
  await requireCapability("editClients");
  const id = uuid(fd, "id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("clients").update({
    ...clientFields(fd), shared_links: sharedLinks(fd), status: oneOf(fd, "status", ["active", "paused", "ended"] as const),
  }).eq("id", id);
  if (error) return dbFail(error);
  revalidatePath(`/clients/${id}`);
  return ok("Client saved.");
});

export const addContact = handle(async (fd) => {
  await requireCapability("editClients");
  const clientId = uuid(fd, "client_id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("client_contacts").insert({
    client_id: clientId,
    name: str(fd, "name", { max: 200, required: "Contact name is required." })!,
    email: email(fd, "email"),
    phone: str(fd, "phone", { max: 50 }),
    job_title: str(fd, "job_title", { max: 200 }),
    is_approval_contact: bool(fd, "is_approval_contact"),
  });
  if (error) return dbFail(error);
  revalidatePath(`/clients/${clientId}`);
  return ok("Contact added.");
});

export const removeContact = handle(async (fd) => {
  await requireCapability("editClients");
  const id = uuid(fd, "id")!;
  const clientId = uuid(fd, "client_id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("client_contacts").delete().eq("id", id);
  if (error) return dbFail(error);
  revalidatePath(`/clients/${clientId}`);
  return ok();
});

/** Returns the client's active questionnaire link, creating one if needed. */
export async function ensureQuestionnaireLink(clientId: string): Promise<{ url?: string; error?: string }> {
  try {
    await requireCapability("manageOnboarding");
  } catch {
    return { error: "You do not have permission to do that." };
  }
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) return { error: "Invalid client." };
  const supabase = await createClient();
  let { data: link } = await supabase.from("onboarding_links").select("token").eq("client_id", clientId).is("revoked_at", null).maybeSingle();
  if (!link) {
    const { data, error } = await supabase.from("onboarding_links").insert({ client_id: clientId }).select("token").single();
    if (error) return { error: "Could not create the link. Please try again." };
    link = data;
    await supabase.from("clients").update({ onboarding_status: "link_sent" }).eq("id", clientId).eq("onboarding_status", "not_started");
    revalidatePath(`/clients/${clientId}`);
  }
  return { url: questionnaireUrl(link.token) };
}

/** Revokes the current link. The old URL stops working immediately. */
export const revokeQuestionnaireLink = handle(async (fd) => {
  await requireCapability("manageOnboarding");
  const clientId = uuid(fd, "client_id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("onboarding_links").update({ revoked_at: new Date().toISOString() }).eq("client_id", clientId).is("revoked_at", null);
  if (error) return dbFail(error);
  revalidatePath(`/clients/${clientId}`);
  return ok("Link revoked. Create a new one when you are ready.");
});

export const markResponseReviewed = handle(async (fd) => {
  const viewer = await requireCapability("manageOnboarding");
  const id = uuid(fd, "id")!;
  const clientId = uuid(fd, "client_id")!;
  const supabase = await createClient();
  const { error } = await supabase.from("questionnaire_responses").update({ reviewed_by: viewer.id, reviewed_at: new Date().toISOString() }).eq("id", id);
  if (error) return dbFail(error);
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/");
  return ok();
});

export const setOnboardingComplete = handle(async (fd) => {
  const viewer = await requireCapability("manageOnboarding");
  const clientId = uuid(fd, "client_id")!;
  const complete = fd.get("complete") === "true";
  const supabase = await createClient();
  if (complete) {
    // Completing onboarding also marks any unreviewed answers as reviewed.
    await supabase.from("questionnaire_responses").update({ reviewed_by: viewer.id, reviewed_at: new Date().toISOString() }).eq("client_id", clientId).is("reviewed_at", null);
  }
  const { data: responses } = await supabase.from("questionnaire_responses").select("id").eq("client_id", clientId).limit(1);
  const { error } = await supabase.from("clients").update({
    onboarding_status: complete ? "complete" : responses?.length ? "submitted" : "link_sent",
    onboarding_completed_at: complete ? new Date().toISOString() : null,
  }).eq("id", clientId);
  if (error) return dbFail(error);
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/");
  return ok(complete ? "Onboarding marked complete." : "Onboarding reopened.");
});
