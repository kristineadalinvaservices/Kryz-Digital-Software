import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientOptions, getStaffOptions } from "@/lib/queries";
import { LEAD_STAGES, isFollowUpOverdue } from "@/lib/domain/crm";
import { formatDate, todayISO } from "@/lib/domain/dates";
import { PageHeader, Card, CardTitle, DefinitionList, ExternalLink } from "@/components/ui/Page";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { SelectField, TextArea } from "@/components/ui/Field";
import { LinkButton } from "@/components/ui/Button";
import { LeadFields } from "../LeadFields";
import { convertLead, setLeadStage, updateLead } from "../actions";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireStaff();
  if (!viewer.can("viewCrm")) redirect("/");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const { data: lead } = await supabase.from("leads").select("*, clients(id, name)").eq("id", id).maybeSingle();
  if (!lead) notFound();
  const [owners, clients] = await Promise.all([getStaffOptions(), getClientOptions()]);
  const today = todayISO();
  const late = isFollowUpOverdue(lead, today);

  return (
    <>
      <PageHeader
        eyebrow={<Link href="/crm" className="hover:text-text">← Sales CRM</Link>}
        title={lead.company_name}
        description={[lead.contact_name, lead.job_title].filter(Boolean).join(", ") || undefined}
        action={<StatusBadge status={lead.stage} />}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Overview</CardTitle>
            <DefinitionList items={[
              ["Work email", lead.work_email && <a className="text-accent-text" href={`mailto:${lead.work_email}`}>{lead.work_email}</a>],
              ["Phone", lead.phone],
              ["Source", lead.source],
              ["Service of interest", lead.service_interest],
              ["Owner", owners.find((o) => o.value === lead.owner_id)?.label],
              ["Next follow-up", lead.next_follow_up && <span className={late ? "text-danger font-medium" : ""}>{formatDate(lead.next_follow_up)}{late ? " (overdue)" : ""}</span>],
              ["LinkedIn", <ExternalLink key="li" href={lead.linkedin_url} />],
              ["Website", <ExternalLink key="web" href={lead.website} />],
              ["Apollo ID", lead.apollo_id],
              ["Notes", lead.notes && <span className="whitespace-pre-wrap">{lead.notes}</span>],
            ]} />
          </Card>
          <Card>
            <CardTitle>Edit lead</CardTitle>
            <ActionForm action={updateLead} resetOnSuccess={false} className="flex flex-col gap-4">
              <input type="hidden" name="id" value={lead.id} />
              <LeadFields lead={lead} owners={owners} />
              <input type="hidden" name="agreed_scope" value={lead.agreed_scope ?? ""} />
              <div className="flex justify-end"><SubmitButton>Save changes</SubmitButton></div>
            </ActionForm>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Move stage</CardTitle>
            <ActionForm action={setLeadStage} resetOnSuccess={false} className="flex items-end gap-2" key={lead.stage}>
              <input type="hidden" name="id" value={lead.id} />
              <div className="flex-1"><SelectField label="Stage" name="stage" options={LEAD_STAGES} defaultValue={lead.stage} /></div>
              <SubmitButton variant="secondary">Update</SubmitButton>
            </ActionForm>
          </Card>

          {lead.stage === "Won" && (
            <Card className="border-[#1d4a37]" id="convert">
              <CardTitle>Convert to client</CardTitle>
              {lead.clients ? (
                <div className="flex flex-col gap-3 text-sm">
                  <p>This deal is linked to <strong>{lead.clients.name}</strong>{lead.converted_at ? ` since ${formatDate(lead.converted_at.slice(0, 10))}` : ""}.</p>
                  <LinkButton href={`/clients/${lead.clients.id}`} variant="primary">Open client account</LinkButton>
                </div>
              ) : (
                <ActionForm action={convertLead} className="flex flex-col gap-4" resetOnSuccess={false}>
                  <input type="hidden" name="id" value={lead.id} />
                  <p className="text-sm text-muted">Creates a client account with this company and contact, or links the deal to an existing client. Safe to press twice.</p>
                  <SelectField label="Client account" name="existing_client_id" options={clients} placeholder={`Create new: ${lead.company_name}`} />
                  <TextArea label="Agreed scope" name="agreed_scope" defaultValue={lead.agreed_scope} placeholder="What the client has agreed to, for example 3 posts per week and a monthly report." rows={4} />
                  <SubmitButton>Convert to Client</SubmitButton>
                </ActionForm>
              )}
            </Card>
          )}
          {lead.stage !== "Won" && lead.clients && (
            <Card><p className="text-sm">Linked client: <Link className="text-accent-text" href={`/clients/${lead.clients.id}`}>{lead.clients.name}</Link></p></Card>
          )}
        </div>
      </div>
    </>
  );
}
