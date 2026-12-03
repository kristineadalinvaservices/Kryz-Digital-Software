import "server-only";
import { createClient } from "./supabase/server";

/** Small shared lookups used by forms (owner pickers, client pickers). RLS applies. */
export async function getStaffOptions() {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, email, roles").eq("active", true).order("full_name");
  return (data ?? []).filter((p) => p.roles.length > 0).map((p) => ({ value: p.id, label: p.full_name || p.email }));
}

export async function getClientOptions() {
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("id, name").order("name");
  return (data ?? []).map((c) => ({ value: c.id, label: c.name }));
}

export function nameMap(options: { value: string; label: string }[]) {
  return new Map(options.map((o) => [o.value, o.label]));
}
