import { TextField, SelectField, MoreDetails, FormGrid } from "@/components/ui/Field";
import { CANDIDATE_STAGES } from "@/lib/domain/hr";

type C = { full_name?: string; role_id?: string | null; email?: string | null; portfolio_url?: string | null; stage?: string; next_step?: string | null; next_step_date?: string | null; source?: string | null; owner_id?: string | null };

export function CandidateFields({ c = {}, roles, owners }: { c?: C; roles: { value: string; label: string }[]; owners: { value: string; label: string }[] }) {
  return (
    <>
      <TextField label="Candidate name" name="full_name" required defaultValue={c.full_name} />
      <FormGrid>
        <SelectField label="Role" name="role_id" options={roles} defaultValue={c.role_id} placeholder="No role yet" />
        <SelectField label="Stage" name="stage" options={CANDIDATE_STAGES} defaultValue={c.stage ?? "Applied"} />
        <TextField label="Portfolio" name="portfolio_url" defaultValue={c.portfolio_url} placeholder="https://" />
        <TextField label="Next step" name="next_step" defaultValue={c.next_step} placeholder="For example book screening call" />
      </FormGrid>
      <MoreDetails>
        <TextField label="Next step date" name="next_step_date" type="date" defaultValue={c.next_step_date} />
        <TextField label="Email" name="email" type="email" defaultValue={c.email} />
        <TextField label="Source" name="source" defaultValue={c.source} placeholder="Referral, LinkedIn, job board" />
        <SelectField label="Hiring owner" name="owner_id" options={owners} defaultValue={c.owner_id} placeholder="Unassigned" />
      </MoreDetails>
    </>
  );
}
