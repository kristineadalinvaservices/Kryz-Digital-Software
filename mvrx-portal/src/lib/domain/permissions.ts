export const ROLES = ["admin", "sales", "delivery", "finance", "hr"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  sales: "Sales",
  delivery: "Delivery and content",
  finance: "Finance",
  hr: "HR",
};

/**
 * What each role can do in the UI. The database enforces the same rules with
 * row level security (supabase/migrations), so hiding a button is never the only guard.
 */
export const CAPABILITIES = {
  viewCrm: ["sales"],
  editClients: ["sales", "delivery"],
  manageOnboarding: ["sales", "delivery"],
  editContent: ["delivery"],
  viewInvoices: ["finance"],
  editHr: ["hr"],
  viewHrPrivate: ["hr"],
  manageSettings: ["admin"],
  importApollo: ["sales"],
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof CAPABILITIES;

export function can(roles: readonly string[], capability: Capability): boolean {
  if (roles.includes("admin")) return true;
  return (CAPABILITIES[capability] as readonly string[]).some((r) => roles.includes(r));
}

export function isStaff(roles: readonly string[]): boolean {
  return roles.some((r) => (ROLES as readonly string[]).includes(r));
}
