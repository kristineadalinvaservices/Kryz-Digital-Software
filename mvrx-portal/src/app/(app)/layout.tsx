import { requireStaff } from "@/lib/auth";
import { ROLE_LABELS, type Role } from "@/lib/domain/permissions";
import { Sidebar } from "@/components/Sidebar";
import { signOut } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireStaff();
  const roleLabel = viewer.roles.map((r) => ROLE_LABELS[r as Role] ?? r).join(", ");
  return (
    <div className="lg:flex">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2">Skip to content</a>
      <Sidebar name={viewer.name} roleLabel={roleLabel} isAdmin={viewer.can("manageSettings")} signOutAction={signOut} />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-7xl fade-in">{children}</div>
      </main>
    </div>
  );
}
