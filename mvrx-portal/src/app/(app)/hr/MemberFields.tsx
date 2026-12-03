import { TextField, SelectField, MoreDetails, FormGrid } from "@/components/ui/Field";
import { EMPLOYMENT_TYPES, MEMBER_STATUSES } from "@/lib/domain/hr";

type M = { full_name?: string; role_title?: string | null; department?: string | null; employment_type?: string; email?: string | null; location?: string | null; timezone?: string | null; start_date?: string | null; end_date?: string | null; status?: string };

export function MemberFields({ m = {} }: { m?: M }) {
  return (
    <>
      <TextField label="Full name" name="full_name" required defaultValue={m.full_name} />
      <FormGrid>
        <TextField label="Role" name="role_title" defaultValue={m.role_title} />
        <SelectField label="Type" name="employment_type" options={EMPLOYMENT_TYPES} defaultValue={m.employment_type ?? "Employee"} />
        <TextField label="Work email" name="email" type="email" defaultValue={m.email} />
        <SelectField label="Status" name="status" options={MEMBER_STATUSES} defaultValue={m.status ?? "Active"} />
      </FormGrid>
      <MoreDetails>
        <TextField label="Department" name="department" defaultValue={m.department} />
        <TextField label="Location" name="location" defaultValue={m.location} />
        <TextField label="Timezone" name="timezone" defaultValue={m.timezone} placeholder="Europe/London" />
        <TextField label="Start date" name="start_date" type="date" defaultValue={m.start_date} />
        <TextField label="End date" name="end_date" type="date" defaultValue={m.end_date} />
      </MoreDetails>
    </>
  );
}
