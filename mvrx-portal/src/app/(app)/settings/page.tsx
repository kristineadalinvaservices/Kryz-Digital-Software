import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ROLES, ROLE_LABELS } from "@/lib/domain/permissions";
import { formatDate } from "@/lib/domain/dates";
import { PageHeader, Card, CardTitle } from "@/components/ui/Page";
import { ActionForm, ActionButton, SubmitButton } from "@/components/ui/ActionForm";
import { FormDialog } from "@/components/ui/FormDialog";
import { TextField, Checkbox } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { disconnectApollo, inviteUser, saveApollo, setUserAccess } from "./actions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const viewer = await requireStaff();
  if (!viewer.can("manageSettings")) redirect("/");
  const supabase = await createClient();
  const [{ data: profiles }, { data: apollo }] = await Promise.all([
    supabase.from("profiles").select("*").order("full_name"),
    supabase.from("integration_status").select("*").eq("provider", "apollo").maybeSingle(),
  ]);

  return (
    <>
      <PageHeader title="Settings" description="Team access and optional integrations. Admins only." />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card aria-labelledby="access-title">
          <CardTitle id="access-title" action={
            <FormDialog trigger="Invite person" triggerSize="sm" title="Invite a team member" action={inviteUser} submitLabel="Send invite">
              <TextField label="Full name" name="full_name" />
              <TextField label="Work email" name="email" type="email" required />
              <p className="text-sm text-muted">They get a Supabase sign-in email. They see nothing until you assign roles.</p>
            </FormDialog>
          }>Team access</CardTitle>
          <p className="mb-4 text-sm text-muted">Roles decide what each person can see and change. Admin includes everything. The database enforces the same rules.</p>
          <ul className="flex flex-col gap-3">
            {(profiles ?? []).map((p) => (
              <li key={p.id} className="rounded-xl border border-line p-3">
                <ActionForm action={setUserAccess} resetOnSuccess={false} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={p.id} />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><p className="font-medium">{p.full_name || p.email}</p><p className="text-xs text-muted">{p.email}</p></div>
                    {p.roles.length === 0 && <StatusBadge status="No access yet" tone="amber" />}
                  </div>
                  <fieldset className="flex flex-wrap gap-x-4 gap-y-2">
                    <legend className="sr-only">Roles for {p.full_name || p.email}</legend>
                    {ROLES.map((r) => (
                      <label key={r} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="roles" value={r} defaultChecked={p.roles.includes(r)} className="size-4 accent-[#2f66f5]" />{ROLE_LABELS[r]}
                      </label>
                    ))}
                    <label className="flex items-center gap-2 text-sm text-muted">
                      <input type="checkbox" name="active" defaultChecked={p.active} className="size-4 accent-[#2f66f5]" />Active
                    </label>
                  </fieldset>
                  <div><SubmitButton variant="secondary" size="sm">Save access</SubmitButton></div>
                </ActionForm>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="h-fit" aria-labelledby="apollo-title">
          <CardTitle id="apollo-title" action={<StatusBadge status={apollo?.enabled ? "Connected" : "Off"} tone={apollo?.enabled ? "green" : "neutral"} />}>Apollo (optional)</CardTitle>
          <div className="mb-4 space-y-2 text-sm text-muted">
            <p>Lets the Sales team preview and import contacts already saved in your Apollo workspace. Outreach sequences stay in Apollo. Manual entry and CSV import always work, connected or not.</p>
            <p>Create a key in Apollo under Settings, Integrations, API. The key is stored on the server only and never shown again.</p>
          </div>
          {apollo?.key_last4 && (
            <p className="mb-3 text-sm">Saved key ending in <span className="font-mono">{apollo.key_last4}</span>{apollo.last_checked_at ? `, checked ${formatDate(apollo.last_checked_at.slice(0, 10))}` : ""}.</p>
          )}
          <ActionForm action={saveApollo} resetOnSuccess={false} className="flex flex-col gap-4">
            <TextField label={apollo?.key_last4 ? "Replace API key" : "Apollo API key"} name="api_key" type="password" autoComplete="off" placeholder={apollo?.key_last4 ? "Leave empty to keep the saved key" : ""} />
            <Checkbox name="enabled" label="Enable Apollo import for Sales" defaultChecked={!!apollo?.enabled} />
            <SubmitButton>Save Apollo settings</SubmitButton>
          </ActionForm>
          {apollo?.key_last4 && (
            <div className="mt-4 border-t border-line pt-4">
              <ActionButton action={disconnectApollo} fields={{}} variant="danger" confirm="Disconnect Apollo and delete the saved key?">Disconnect Apollo</ActionButton>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
