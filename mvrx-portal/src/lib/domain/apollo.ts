/** Shape of the fields we read from Apollo's "Search for Contacts" response. */
export type ApolloContact = {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  name?: string | null;
  title?: string | null;
  email?: string | null;
  linkedin_url?: string | null;
  organization_name?: string | null;
  account?: { name?: string | null; domain?: string | null; website_url?: string | null } | null;
  phone_numbers?: { sanitized_number?: string | null; raw_number?: string | null }[] | null;
};

export type ApolloPreview = {
  apolloId: string;
  company: string;
  contactName: string | null;
  title: string | null;
  email: string | null;
  linkedin: string | null;
  website: string | null;
  phone: string | null;
};

export function toPreview(c: ApolloContact): ApolloPreview {
  const contactName = (c.name || [c.first_name, c.last_name].filter(Boolean).join(" ")).trim() || null;
  const company = (c.organization_name || c.account?.name || "").trim() || "Unknown company";
  const domain = c.account?.website_url || (c.account?.domain ? `https://${c.account.domain}` : null);
  const phone = c.phone_numbers?.[0]?.sanitized_number || c.phone_numbers?.[0]?.raw_number || null;
  const email = c.email && c.email.includes("@") ? c.email.trim().toLowerCase() : null;
  return { apolloId: String(c.id), company, contactName, title: c.title ?? null, email, linkedin: c.linkedin_url ?? null, website: domain, phone };
}

type ExistingLead = {
  id: string;
  apollo_id: string | null;
  work_email: string | null;
  contact_name: string | null;
  job_title: string | null;
  linkedin_url: string | null;
  website: string | null;
  phone: string | null;
};

type LeadValues = {
  company_name?: string; contact_name?: string | null; job_title?: string | null; work_email?: string | null;
  linkedin_url?: string | null; website?: string | null; phone?: string | null; apollo_id?: string | null;
  source?: "Apollo"; stage?: "New";
};

export type ImportPlan =
  | { action: "insert"; values: LeadValues & { company_name: string } }
  | { action: "update"; leadId: string; values: LeadValues }
  | { action: "skip"; leadId: string };

/**
 * Decide what to do with one Apollo contact. Existing leads are matched by Apollo ID, then by
 * work email. On a match only empty contact fields are filled in: notes, owner, stage and
 * follow-up dates already in the portal are never overwritten.
 */
export function planApolloImport(p: ApolloPreview, existing: ExistingLead[]): ImportPlan {
  const match =
    existing.find((l) => l.apollo_id === p.apolloId) ??
    (p.email ? existing.find((l) => l.work_email?.toLowerCase() === p.email) : undefined);
  if (!match) {
    return {
      action: "insert",
      values: {
        company_name: p.company, contact_name: p.contactName, job_title: p.title, work_email: p.email,
        linkedin_url: p.linkedin, website: p.website, phone: p.phone, apollo_id: p.apolloId, source: "Apollo", stage: "New",
      },
    };
  }
  const values: LeadValues = {};
  if (!match.apollo_id) values.apollo_id = p.apolloId;
  if (!match.work_email && p.email) values.work_email = p.email;
  if (!match.contact_name && p.contactName) values.contact_name = p.contactName;
  if (!match.job_title && p.title) values.job_title = p.title;
  if (!match.linkedin_url && p.linkedin) values.linkedin_url = p.linkedin;
  if (!match.website && p.website) values.website = p.website;
  if (!match.phone && p.phone) values.phone = p.phone;
  return Object.keys(values).length ? { action: "update", leadId: match.id, values } : { action: "skip", leadId: match.id };
}
