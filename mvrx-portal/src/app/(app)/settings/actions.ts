"use server";
import { revalidatePath } from "next/cache";
import { requireCapability } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { handle, str, uuid, email, bool, ok, fail, dbFail } from "@/lib/forms";
import { ROLES } from "@/lib/domain/permissions";
import { ApolloError, searchApolloContacts } from "@/lib/apollo";
import { siteUrl } from "@/lib/site";

export const setUserAccess = handle(async (fd) => {
  const viewer = await requireCapability("manageSettings");
  const id = uuid(fd, "id")!;
  const roles = fd.getAll("roles").map(String).filter((r) => (ROLES as readonly string[]).includes(r));
  const active = bool(fd, "active");
  if (id === viewer.id && (!roles.includes("admin") || !active)) return fail("You cannot remove your own admin access.");
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ roles, active }).eq("id", id);
  if (error) return dbFail(error);
  revalidatePath("/settings");
  return ok("Access updated.");
});

/** Sends a Supabase invite email. The new person has no access until roles are assigned here. */
export const inviteUser = handle(async (fd) => {
  await requireCapability("manageSettings");
  const address = email(fd, "email");
  if (!address) return fail("Enter an email address.");
  const { error } = await createAdminClient().auth.admin.inviteUserByEmail(address, {
    data: { full_name: str(fd, "full_name", { max: 200 }) ?? "" },
    redirectTo: `${siteUrl()}/login`,
  });
  if (error) return fail(error.message.includes("already") ? "That person already has an account." : "The invite could not be sent. Check the email settings in Supabase.");
  revalidatePath("/settings");
  return ok(`Invite sent to ${address}. Assign their roles below once they appear.`);
});

export const saveApollo = handle(async (fd) => {
  const viewer = await requireCapability("manageSettings");
  const key = str(fd, "api_key", { max: 200 });
  const enabled = bool(fd, "enabled");
  const admin = createAdminClient();
  const { data: existing } = await admin.from("integration_secrets").select("api_key").eq("provider", "apollo").maybeSingle();
  const effectiveKey = key ?? existing?.api_key ?? null;
  if (enabled && !effectiveKey) return fail("Add an Apollo API key before enabling the integration.");

  let checkOk: boolean | null = null;
  if (key) {
    try {
      await searchApolloContacts(key, "", 1, 1);
      checkOk = true;
    } catch (e) {
      return fail(`The key was not saved. ${e instanceof ApolloError ? e.message : "Apollo could not be reached."}`);
    }
    const { error } = await admin.from("integration_secrets").upsert({ provider: "apollo", api_key: key, updated_at: new Date().toISOString() });
    if (error) return dbFail(error);
  }
  const supabase = await createClient();
  const { error } = await supabase.from("integration_status").update({
    enabled,
    ...(key ? { key_last4: key.slice(-4), connected_by: viewer.id, last_checked_at: new Date().toISOString(), last_check_ok: checkOk } : {}),
    updated_at: new Date().toISOString(),
  }).eq("provider", "apollo");
  if (error) return dbFail(error);
  revalidatePath("/settings");
  revalidatePath("/crm");
  return ok(enabled ? "Apollo is connected and enabled for the Sales team." : "Apollo settings saved. Import is turned off.");
});

export const disconnectApollo = handle(async () => {
  await requireCapability("manageSettings");
  const admin = createAdminClient();
  await admin.from("integration_secrets").delete().eq("provider", "apollo");
  const supabase = await createClient();
  const { error } = await supabase.from("integration_status").update({ enabled: false, key_last4: null, last_check_ok: null, last_checked_at: null, updated_at: new Date().toISOString() }).eq("provider", "apollo");
  if (error) return dbFail(error);
  revalidatePath("/settings");
  revalidatePath("/crm");
  return ok("Apollo disconnected and the key deleted.");
});
