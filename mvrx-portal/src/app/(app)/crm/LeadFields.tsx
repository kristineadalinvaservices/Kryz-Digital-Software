import { TextField, SelectField, TextArea, MoreDetails, FormGrid } from "@/components/ui/Field";
import { LEAD_SOURCES, LEAD_STAGES, SERVICES } from "@/lib/domain/crm";

type Lead = {
  company_name?: string; contact_name?: string | null; job_title?: string | null; work_email?: string | null; phone?: string | null;
  linkedin_url?: string | null; website?: string | null; source?: string; service_interest?: string | null; owner_id?: string | null;
  notes?: string | null; next_follow_up?: string | null; stage?: string;
};

/** Lead form fields. Only the company name is required; everything else is optional. */
export function LeadFields({ lead = {}, owners, showStage }: { lead?: Lead; owners: { value: string; label: string }[]; showStage?: boolean }) {
  return (
    <>
      <TextField label="Company name" name="company_name" required defaultValue={lead.company_name} maxLength={200} />
      <FormGrid>
        <TextField label="Contact name" name="contact_name" defaultValue={lead.contact_name} />
        <TextField label="Work email" name="work_email" type="email" defaultValue={lead.work_email} />
        <SelectField label="Source" name="source" options={LEAD_SOURCES} defaultValue={lead.source ?? "Other"} />
        <TextField label="Next follow-up" name="next_follow_up" type="date" defaultValue={lead.next_follow_up} />
        {showStage && <SelectField label="Stage" name="stage" options={LEAD_STAGES} defaultValue={lead.stage ?? "New"} />}
      </FormGrid>
      <MoreDetails>
        <SelectField label="Service of interest" name="service_interest" options={SERVICES} defaultValue={lead.service_interest} placeholder="Not sure yet" />
        <SelectField label="Owner" name="owner_id" options={owners} defaultValue={lead.owner_id} placeholder="Unassigned" />
        <TextField label="Job title" name="job_title" defaultValue={lead.job_title} />
        <TextField label="Phone" name="phone" type="tel" defaultValue={lead.phone} />
        <TextField label="LinkedIn profile" name="linkedin_url" defaultValue={lead.linkedin_url} placeholder="https://linkedin.com/in/…" />
        <TextField label="Website" name="website" defaultValue={lead.website} />
        <TextArea label="Notes" name="notes" defaultValue={lead.notes} className="sm:col-span-2" />
      </MoreDetails>
    </>
  );
}
