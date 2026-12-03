import { daysBetween, formatShortDate, relativeDay } from "./dates";
import { isFollowUpOverdue } from "./crm";
import { isOverdue } from "./invoices";
import { formatMoney } from "./invoices";

export type AttentionKind = "follow_up" | "questionnaire" | "approval" | "contract" | "invoice";
export type AttentionItem = {
  key: string;
  kind: AttentionKind;
  title: string;
  detail: string;
  href: string;
  tone: "danger" | "warn" | "info";
  date: string;
};

export const CONTRACT_WINDOW_DAYS = 30;
export const INVOICE_WINDOW_DAYS = 7;

export type AttentionInput = {
  leads: { id: string; company_name: string; stage: string; next_follow_up: string | null }[];
  questionnaires: { id: string; client_id: string; client_name: string; submitted_at: string }[];
  posts: { id: string; title: string; client_name: string; planned_date: string; approval_deadline: string | null }[];
  clients: { id: string; name: string; renewal_date: string | null; notice_date: string | null }[];
  invoices: { id: string; kind: string; invoice_number: string; party: string; status: string; due_date: string | null; amount: number | string; currency: string }[];
};

/** Builds the Home "Needs attention" list. Inputs are already filtered by the database to what the user may see. */
export function buildAttention(input: AttentionInput, today: string): AttentionItem[] {
  const items: AttentionItem[] = [];

  for (const l of input.leads) {
    if (!isFollowUpOverdue(l, today)) continue;
    const late = daysBetween(l.next_follow_up!, today);
    items.push({
      key: `lead-${l.id}`, kind: "follow_up", title: `Follow up with ${l.company_name}`,
      detail: late === 0 ? `Due today · ${l.stage}` : `${late} day${late === 1 ? "" : "s"} overdue · ${l.stage}`,
      href: `/crm/${l.id}`, tone: late > 0 ? "danger" : "warn", date: l.next_follow_up!,
    });
  }

  for (const q of input.questionnaires) {
    items.push({
      key: `q-${q.id}`, kind: "questionnaire", title: `Review onboarding answers from ${q.client_name}`,
      detail: `Submitted ${formatShortDate(q.submitted_at.slice(0, 10))}`,
      href: `/clients/${q.client_id}#onboarding`, tone: "info", date: q.submitted_at.slice(0, 10),
    });
  }

  for (const p of input.posts) {
    const due = p.approval_deadline ?? p.planned_date;
    items.push({
      key: `post-${p.id}`, kind: "approval", title: `Approval needed: ${p.title}`,
      detail: `${p.client_name} · publishes ${relativeDay(p.planned_date, today).toLowerCase()}`,
      href: `/content/${p.id}`, tone: daysBetween(today, due) <= 1 ? "danger" : "warn", date: due,
    });
  }

  for (const c of input.clients) {
    for (const [label, date] of [["Notice date", c.notice_date], ["Renewal", c.renewal_date]] as const) {
      if (!date) continue;
      const d = daysBetween(today, date);
      if (d < 0 || d > CONTRACT_WINDOW_DAYS) continue;
      items.push({
        key: `contract-${c.id}-${label}`, kind: "contract", title: `${label} for ${c.name}`,
        detail: `${formatShortDate(date)} · ${relativeDay(date, today).toLowerCase()}`,
        href: `/clients/${c.id}#contract`, tone: d <= 7 ? "warn" : "info", date,
      });
    }
  }

  for (const inv of input.invoices) {
    if (inv.status === "Paid" || !inv.due_date) continue;
    const overdue = isOverdue(inv, today);
    if (!overdue && daysBetween(today, inv.due_date) > INVOICE_WINDOW_DAYS) continue;
    items.push({
      key: `inv-${inv.id}`, kind: "invoice",
      title: `${inv.kind === "client" ? "Client" : "Contractor"} invoice ${inv.invoice_number} ${overdue ? "is overdue" : "is due"}`,
      detail: `${inv.party} · ${formatMoney(inv.amount, inv.currency)} · due ${relativeDay(inv.due_date, today).toLowerCase()}`,
      href: `/invoices/${inv.id}`, tone: overdue ? "danger" : "warn", date: inv.due_date,
    });
  }

  const rank = { danger: 0, warn: 1, info: 2 } as const;
  return items.sort((a, b) => rank[a.tone] - rank[b.tone] || a.date.localeCompare(b.date));
}
