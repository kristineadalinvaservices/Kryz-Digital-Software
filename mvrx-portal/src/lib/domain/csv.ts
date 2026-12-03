import { LEAD_SOURCES, type LeadSource } from "./crm";

/** RFC 4180 style CSV parser: quoted fields, escaped quotes, commas and newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

export type LeadImportRow = {
  company_name: string;
  contact_name?: string;
  job_title?: string;
  work_email?: string;
  phone?: string;
  linkedin_url?: string;
  website?: string;
  source: LeadSource;
  service_interest?: string;
  notes?: string;
  next_follow_up?: string;
};

const HEADER_ALIASES: Record<keyof LeadImportRow, string[]> = {
  company_name: ["company", "company name", "organisation", "organization", "account", "account name", "business"],
  contact_name: ["contact", "contact name", "name", "full name", "person"],
  job_title: ["title", "job title", "position", "role"],
  work_email: ["email", "work email", "email address", "business email"],
  phone: ["phone", "phone number", "mobile", "telephone"],
  linkedin_url: ["linkedin", "linkedin url", "person linkedin url", "linkedin profile"],
  website: ["website", "company website", "url", "domain"],
  source: ["source", "lead source"],
  service_interest: ["service", "service of interest", "interest", "services"],
  notes: ["notes", "note", "comments"],
  next_follow_up: ["follow up", "next follow up", "follow up date", "next follow-up", "follow-up date"],
};

const norm = (h: string) => h.trim().toLowerCase().replace(/[_\-]+/g, " ").replace(/\s+/g, " ");

export function mapHeaders(headers: string[]): Partial<Record<keyof LeadImportRow, number>> {
  const map: Partial<Record<keyof LeadImportRow, number>> = {};
  headers.forEach((h, i) => {
    const n = norm(h);
    for (const [key, aliases] of Object.entries(HEADER_ALIASES) as [keyof LeadImportRow, string[]][]) {
      if (map[key] === undefined && (n === norm(key) || aliases.includes(n))) map[key] = i;
    }
  });
  // "First name" + "Last name" columns (Apollo and LinkedIn exports) become the contact name.
  return map;
}

function normaliseSource(v: string | undefined): LeadSource {
  const n = (v ?? "").trim().toLowerCase();
  const hit = LEAD_SOURCES.find((s) => s.toLowerCase() === n);
  if (hit) return hit;
  if (n.includes("apollo")) return "Apollo";
  if (n.includes("linkedin")) return "LinkedIn";
  if (n.includes("referr")) return "Referral";
  if (n.includes("inbound") || n.includes("website") || n.includes("enquir")) return "Inbound";
  return "CSV import";
}

export type CsvLeadResult = { rows: LeadImportRow[]; skipped: { line: number; reason: string }[] };

export const MAX_IMPORT_ROWS = 1000;

export function csvToLeads(text: string): CsvLeadResult {
  const table = parseCsv(text);
  if (table.length === 0) return { rows: [], skipped: [] };
  const [headers, ...data] = table;
  const map = mapHeaders(headers);
  const lower = headers.map(norm);
  const first = lower.indexOf("first name");
  const last = lower.indexOf("last name");
  const rows: LeadImportRow[] = [];
  const skipped: CsvLeadResult["skipped"] = [];
  const get = (r: string[], k: keyof LeadImportRow) => {
    const i = map[k];
    const v = i === undefined ? "" : (r[i] ?? "").trim();
    return v === "" ? undefined : v.slice(0, 2000);
  };
  data.slice(0, MAX_IMPORT_ROWS).forEach((r, idx) => {
    const line = idx + 2;
    const company = get(r, "company_name");
    if (!company) { skipped.push({ line, reason: "Missing company name" }); return; }
    let contact = get(r, "contact_name");
    if (!contact && (first >= 0 || last >= 0)) {
      contact = [r[first] ?? "", r[last] ?? ""].map((x) => x.trim()).filter(Boolean).join(" ") || undefined;
    }
    const email = get(r, "work_email");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { skipped.push({ line, reason: "Email looks invalid" }); return; }
    const follow = get(r, "next_follow_up");
    rows.push({
      company_name: company.slice(0, 200),
      contact_name: contact,
      job_title: get(r, "job_title"),
      work_email: email?.toLowerCase(),
      phone: get(r, "phone"),
      linkedin_url: get(r, "linkedin_url"),
      website: get(r, "website"),
      source: normaliseSource(get(r, "source")),
      service_interest: get(r, "service_interest"),
      notes: get(r, "notes"),
      next_follow_up: follow && /^\d{4}-\d{2}-\d{2}$/.test(follow) ? follow : undefined,
    });
  });
  if (data.length > MAX_IMPORT_ROWS) skipped.push({ line: MAX_IMPORT_ROWS + 2, reason: `Only the first ${MAX_IMPORT_ROWS} rows are imported at once` });
  return { rows, skipped };
}
