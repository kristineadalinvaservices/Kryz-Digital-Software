import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStaffOptions } from "@/lib/queries";
import { questionnaireUrl } from "@/lib/site";
import { QUESTIONNAIRE_FIELDS } from "@/lib/domain/questionnaire";
import { daysBetween, formatDate, formatShortDate, relativeDay, todayISO } from "@/lib/domain/dates";
import { displayStatus, formatMoney } from "@/lib/domain/invoices";
import { isApprovalAtRisk } from "@/lib/domain/content";
import { PageHeader, Card, CardTitle, DefinitionList, ExternalLink, EmptyState } from "@/components/ui/Page";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FormDialog } from "@/components/ui/FormDialog";
import { ActionButton } from "@/components/ui/ActionForm";
import { TextField, Checkbox, FormGrid } from "@/components/ui/Field";
import { LinkButton } from "@/components/ui/Button";
import { ClientFields } from "../ClientFields";
import { QuestionnaireLink } from "./QuestionnaireLink";
import { addContact, markResponseReviewed, removeContact, revokeQuestionnaireLink, setOnboardingComplete, updateClient } from "../actions";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const today = todayISO();
  const { data: client } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!client) notFound();

  const canOnboard = viewer.can("manageOnboarding");
  const [owners, contacts, posts, invoices, linkRes, responsesRes, dealsRes] = await Promise.all([
    getStaffOptions(),
    supabase.from("client_contacts").select("*").eq("client_id", id).order("is_primary", { ascending: false }).order("name"),
    supabase.from("posts").select("id, title, platform, planned_date, status").eq("client_id", id).gte("planned_date", today).order("planned_date").limit(12),
    viewer.can("viewInvoices")
      ? supabase.from("invoices").select("id, invoice_number, amount, currency, due_date, status").eq("client_id", id).order("due_date", { ascending: false }).limit(10)
      : Promise.resolve({ data: null }),
    canOnboard ? supabase.from("onboarding_links").select("token, created_at").eq("client_id", id).is("revoked_at", null).maybeSingle() : Promise.resolve({ data: null }),
    canOnboard ? supabase.from("questionnaire_responses").select("*").eq("client_id", id).order("submitted_at", { ascending: false }) : Promise.resolve({ data: null }),
    viewer.can("viewCrm") ? supabase.from("leads").select("id, company_name, stage").eq("client_id", id) : Promise.resolve({ data: null }),
  ]);
  const link = linkRes.data;
  const responses = responsesRes.data;
  const deals = dealsRes.data;
  const owner = owners.find((o) => o.value === client.owner_id)?.label;
  const links = (Array.isArray(client.shared_links) ? client.shared_links : []) as { label: string; url: string }[];
  const dateNote = (d: string | null) => {
    if (!d) return null;
    const n = daysBetween(today, d);
    return <span className={n >= 0 && n <= 30 ? "text-warn" : ""}>{formatDate(d)} <span className="text-faint">({relativeDay(d, today).toLowerCase()})</span></span>;
  };

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/clients" className="hover:text-text">← Clients</Link>}
        title={client.name}
        description={client.services.join(" · ") || undefined}
        action={viewer.can("editClients") && (
          <FormDialog trigger="Edit details" triggerVariant="secondary" title="Edit client" action={updateClient} submitLabel="Save" wide>
            <input type="hidden" name="id" value={client.id} />
            <ClientFields client={client} owners={owners} />
          </FormDialog>
        )}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Account</CardTitle>
            <DefinitionList items={[
              ["MVRX owner", owner],
              ["Status", <StatusBadge key="s" status={client.status} />],
              ["Website", <ExternalLink key="w" href={client.website} />],
              ["Client approval before publishing", client.requires_approval ? "Required" : "Not required"],
              ["Agreed scope", client.agreed_scope && <span className="whitespace-pre-wrap">{client.agreed_scope}</span>],
              ["Shared links", links.length ? <ul key="l" className="flex flex-col gap-1">{links.map((l) => <li key={l.url}><ExternalLink href={l.url}>{l.label}</ExternalLink></li>)}</ul> : null],
              ...(deals?.length ? [["Linked deals", deals.map((d) => <Link key={d.id} href={`/crm/${d.id}`} className="mr-2 text-accent-text">{d.company_name} ({d.stage})</Link>)] as [string, React.ReactNode]] : []),
              ["Internal notes", client.notes && <span className="whitespace-pre-wrap">{client.notes}</span>],
            ]} />
          </Card>

          <Card id="onboarding" aria-labelledby="onb-title">
            <CardTitle id="onb-title" action={<StatusBadge status={client.onboarding_status} />}>Onboarding</CardTitle>
            {!canOnboard ? (
              <p className="text-sm text-muted">Onboarding answers are visible to account managers.</p>
            ) : (
              <div className="flex flex-col gap-5">
                <QuestionnaireLink key={link?.token ?? "none"} clientId={client.id} initialUrl={link?.token ? questionnaireUrl(link.token) : null} />
                {link && (
                  <div className="-mt-2">
                    <ActionButton action={revokeQuestionnaireLink} fields={{ client_id: client.id }} variant="ghost" confirm="Revoke this link? The client will no longer be able to open it.">
                      Revoke link
                    </ActionButton>
                  </div>
                )}
                {responses?.length ? responses.map((r) => {
                  const a = r.answers as Record<string, string>;
                  return (
                    <article key={r.id} className="rounded-xl border border-line bg-ink/40 p-4" data-testid="questionnaire-response">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">Submitted {formatDate(r.submitted_at.slice(0, 10))}{a.submitted_by_name ? ` by ${a.submitted_by_name}` : ""}</p>
                        {r.reviewed_at ? <StatusBadge status="Reviewed" tone="green" /> : (
                          <ActionButton action={markResponseReviewed} fields={{ id: r.id, client_id: client.id }}>Mark reviewed</ActionButton>
                        )}
                      </div>
                      <dl className="flex flex-col gap-3">
                        {QUESTIONNAIRE_FIELDS.filter((f) => a[f.key]).map((f) => (
                          <div key={f.key}>
                            <dt className="text-xs uppercase tracking-wide text-faint">{f.label}</dt>
                            <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm">{a[f.key]}</dd>
                          </div>
                        ))}
                      </dl>
                    </article>
                  );
                }) : <p className="text-sm text-muted">No answers yet. Send the client their questionnaire link.</p>}
                <div className="flex justify-end">
                  {client.onboarding_status === "complete" ? (
                    <ActionButton action={setOnboardingComplete} fields={{ client_id: client.id, complete: "false" }} variant="ghost">Reopen onboarding</ActionButton>
                  ) : (
                    <ActionButton action={setOnboardingComplete} fields={{ client_id: client.id, complete: "true" }} variant="primary" size="md">Mark onboarding complete</ActionButton>
                  )}
                </div>
              </div>
            )}
          </Card>

          <Card aria-labelledby="content-title">
            <CardTitle id="content-title" action={<LinkButton size="sm" href={`/content?client=${client.id}`}>Open in calendar</LinkButton>}>Upcoming content</CardTitle>
            {!posts.data?.length ? <EmptyState title="Nothing scheduled" /> : (
              <ul className="divide-y divide-line">
                {posts.data.map((p) => (
                  <li key={p.id}>
                    <Link href={`/content/${p.id}`} className="flex items-center gap-3 py-2.5 hover:text-accent-text">
                      <span className="w-16 shrink-0 text-xs text-muted">{formatShortDate(p.planned_date)}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{p.title} <span className="text-faint">· {p.platform}</span></span>
                      {isApprovalAtRisk(p, client.requires_approval, today) && <StatusBadge status="Approval at risk" tone="red" />}
                      <StatusBadge status={p.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card aria-labelledby="contacts-title">
            <CardTitle id="contacts-title" action={viewer.can("editClients") && (
              <FormDialog trigger="Add contact" triggerVariant="secondary" triggerSize="sm" title="Add contact" action={addContact}>
                <input type="hidden" name="client_id" value={client.id} />
                <TextField label="Name" name="name" id="contact-name" required />
                <FormGrid>
                  <TextField label="Email" name="email" id="contact-email" type="email" />
                  <TextField label="Phone" name="phone" id="contact-phone" type="tel" />
                </FormGrid>
                <TextField label="Job title" name="job_title" id="contact-job_title" />
                <Checkbox name="is_approval_contact" label="Approves content" />
              </FormDialog>
            )}>Contacts</CardTitle>
            {!contacts.data?.length ? <p className="text-sm text-muted">No contacts yet.</p> : (
              <ul className="flex flex-col gap-3">
                {contacts.data.map((c) => (
                  <li key={c.id} className="flex items-start justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">{c.name}{c.is_primary && <span className="ml-2 text-xs text-accent-text">Primary</span>}{c.is_approval_contact && <span className="ml-2 text-xs text-ok">Approver</span>}</p>
                      <p className="truncate text-xs text-muted">{[c.job_title, c.email, c.phone].filter(Boolean).join(" · ")}</p>
                    </div>
                    {viewer.can("editClients") && <ActionButton action={removeContact} fields={{ id: c.id, client_id: client.id }} variant="ghost" confirm={`Remove ${c.name}?`}>Remove</ActionButton>}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card id="contract">
            <CardTitle>Contract</CardTitle>
            <DefinitionList items={[
              ["Start", client.contract_start && formatDate(client.contract_start)],
              ["Renewal", dateNote(client.renewal_date)],
              ["Notice date", dateNote(client.notice_date)],
            ]} />
          </Card>

          {invoices.data && (
            <Card>
              <CardTitle action={<LinkButton size="sm" href={`/invoices?client=${client.id}`}>All</LinkButton>}>Invoices</CardTitle>
              {!invoices.data.length ? <p className="text-sm text-muted">No invoices yet.</p> : (
                <ul className="divide-y divide-line">
                  {invoices.data.map((i) => (
                    <li key={i.id}>
                      <Link href={`/invoices/${i.id}`} className="flex items-center justify-between gap-2 py-2 text-sm hover:text-accent-text">
                        <span>{i.invoice_number}<span className="block text-xs text-muted">{formatMoney(i.amount, i.currency)}</span></span>
                        <StatusBadge status={displayStatus(i, today)} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
