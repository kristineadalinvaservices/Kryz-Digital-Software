import { TextField, SelectField, TextArea, MoreDetails, FormGrid, Checkbox } from "@/components/ui/Field";
import { SERVICES } from "@/lib/domain/crm";

type C = {
  name?: string; website?: string | null; owner_id?: string | null; services?: string[]; agreed_scope?: string | null;
  requires_approval?: boolean; contract_start?: string | null; renewal_date?: string | null; notice_date?: string | null;
  notes?: string | null; shared_links?: unknown; status?: string;
};

export function ClientFields({ client = {}, owners, isNew }: { client?: C; owners: { value: string; label: string }[]; isNew?: boolean }) {
  const links = Array.isArray(client.shared_links) ? (client.shared_links as { label: string; url: string }[]).map((l) => `${l.label} | ${l.url}`).join("\n") : "";
  return (
    <>
      <TextField label="Client name" name="name" required defaultValue={client.name} maxLength={200} />
      <FormGrid>
        <SelectField label="MVRX owner" name="owner_id" options={owners} defaultValue={client.owner_id} placeholder="Unassigned" />
        {isNew ? <TextField label="Main contact name" name="contact_name" /> : <SelectField label="Status" name="status" options={[{ value: "active", label: "Active" }, { value: "paused", label: "Paused" }, { value: "ended", label: "Ended" }]} defaultValue={client.status ?? "active"} />}
        {isNew && <TextField label="Main contact email" name="contact_email" type="email" />}
      </FormGrid>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Agreed services</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SERVICES.map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="services" value={s} defaultChecked={client.services?.includes(s)} className="size-4 accent-[#2f66f5]" />{s}
            </label>
          ))}
        </div>
      </fieldset>
      <Checkbox name="requires_approval" label="Posts need client approval before publishing" defaultChecked={client.requires_approval ?? true} />
      <MoreDetails>
        <TextArea label="Agreed scope" name="agreed_scope" defaultValue={client.agreed_scope} className="sm:col-span-2" />
        <TextField label="Website" name="website" defaultValue={client.website} />
        <TextField label="Contract start" name="contract_start" type="date" defaultValue={client.contract_start} />
        <TextField label="Renewal date" name="renewal_date" type="date" defaultValue={client.renewal_date} />
        <TextField label="Notice date" name="notice_date" type="date" defaultValue={client.notice_date} hint="Last day to give notice." />
        <TextArea label="Shared links" name="shared_links" defaultValue={links} className="sm:col-span-2" hint="One per line. Optional label first, for example: Shared drive | https://drive.example/abc" />
        <TextArea label="Internal notes" name="notes" defaultValue={client.notes} className="sm:col-span-2" />
      </MoreDetails>
    </>
  );
}
