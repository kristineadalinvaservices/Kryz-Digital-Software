import { redirect } from "next/navigation";
import { Wordmark } from "@/components/Wordmark";
import { getViewer } from "@/lib/auth";
import { isStaff } from "@/lib/domain/permissions";
import { signOut } from "../login/actions";
import { buttonClass } from "@/components/ui/Button";

export default async function NoAccess() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (isStaff(viewer.roles)) redirect("/");
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="card max-w-md p-8">
        <Wordmark />
        <h1 className="mt-6 font-display text-xl font-semibold">Your account is waiting for access</h1>
        <p className="mt-2 text-sm text-muted">
          You are signed in as {viewer.email}, but no role has been assigned yet. Ask an admin to give you access in Settings.
        </p>
        <form action={signOut} className="mt-6">
          <button className={buttonClass("secondary")}>Sign out</button>
        </form>
      </div>
    </main>
  );
}
