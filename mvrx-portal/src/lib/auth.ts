import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { can, isStaff, type Capability } from "./domain/permissions";

export type Viewer = {
  id: string;
  email: string;
  name: string;
  roles: string[];
  can: (c: Capability) => boolean;
};

/** The signed-in user and their roles, read once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, roles, active")
    .eq("id", userId)
    .maybeSingle();
  const roles = profile?.active ? profile.roles : [];
  return {
    id: userId,
    email: profile?.email ?? String(data.claims.email ?? ""),
    name: profile?.full_name || profile?.email || "Team member",
    roles,
    can: (c) => can(roles, c),
  };
});

/** For pages: signed in and has at least one role. */
export async function requireStaff(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!isStaff(viewer.roles)) redirect("/no-access");
  return viewer;
}

export class PermissionError extends Error {
  constructor() {
    super("You do not have permission to do that.");
  }
}

/** For server actions: throws unless the user has the capability. RLS checks again in the database. */
export async function requireCapability(capability: Capability): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer || !viewer.can(capability)) throw new PermissionError();
  return viewer;
}
