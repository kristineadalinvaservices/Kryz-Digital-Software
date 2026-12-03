"use server";
import { revalidatePath } from "next/cache";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { handle, str, ok, fail, dbFail } from "@/lib/forms";
import { ApolloError, getApolloKey, searchApolloContacts } from "@/lib/apollo";
import { planApolloImport } from "@/lib/domain/apollo";

export const importApolloContacts = handle(async (fd) => {
  const viewer = await requireCapability("importApollo");
  const supabase = await createClient();
  const { data: status } = await supabase.from("integration_status").select("enabled").eq("provider", "apollo").maybeSingle();
  if (!status?.enabled) return fail("Apollo is not connected. Use manual entry or CSV import.");
  const ids = fd.getAll("apollo_id").map(String).filter((v) => /^[A-Za-z0-9_-]{1,64}$/.test(v)).slice(0, 100);
  if (!ids.length) return fail("Select at least one contact to import.");
  const q = str(fd, "q", { max: 200 }) ?? "";
  const page = Math.max(1, Math.min(500, Number(fd.get("page")) || 1));

  const key = await getApolloKey();
  if (!key) return fail("Apollo is not connected. Use manual entry or CSV import.");
  let previews;
  try {
    // Re-read the contacts from Apollo so only real Apollo data is imported.
    previews = (await searchApolloContacts(key, q, page)).contacts.filter((c) => ids.includes(c.apolloId));
  } catch (e) {
    return fail(e instanceof ApolloError ? e.message : "Apollo import failed.");
  }

  const emails = previews.map((p) => p.email).filter(Boolean) as string[];
  const [{ data: byId }, { data: byEmail }] = await Promise.all([
    supabase.from("leads").select("id, apollo_id, work_email, contact_name, job_title, linkedin_url, website, phone").in("apollo_id", previews.map((p) => p.apolloId)),
    emails.length
      ? supabase.from("leads").select("id, apollo_id, work_email, contact_name, job_title, linkedin_url, website, phone").in("work_email", emails)
      : Promise.resolve({ data: [] }),
  ]);
  const existing = [...(byId ?? []), ...(byEmail ?? [])];

  let created = 0, updated = 0, unchanged = 0;
  for (const p of previews) {
    const plan = planApolloImport(p, existing);
    if (plan.action === "insert") {
      const { data, error } = await supabase.from("leads").insert({ ...plan.values, owner_id: viewer.id }).select("id, apollo_id, work_email, contact_name, job_title, linkedin_url, website, phone").single();
      if (error) return dbFail(error);
      existing.push(data);
      created++;
    } else if (plan.action === "update") {
      const { error } = await supabase.from("leads").update(plan.values).eq("id", plan.leadId);
      if (error) return dbFail(error);
      updated++;
    } else unchanged++;
  }
  revalidatePath("/crm");
  return ok(`Imported ${created} new lead${created === 1 ? "" : "s"}. ${updated} existing lead${updated === 1 ? "" : "s"} matched and filled in, ${unchanged} already up to date. Notes, owners and stages were kept.`);
});
