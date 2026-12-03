import { describe, expect, it } from "vitest";
import { addDays, daysBetween, isValidISODate, relativeDay, todayISO } from "@/lib/domain/dates";
import { displayStatus, formatMoney, totalsByCurrency } from "@/lib/domain/invoices";
import { isApprovalAtRisk } from "@/lib/domain/content";
import { isFollowUpOverdue } from "@/lib/domain/crm";
import { buildAttention } from "@/lib/domain/attention";
import { csvToLeads, parseCsv } from "@/lib/domain/csv";
import { planApolloImport, toPreview } from "@/lib/domain/apollo";
import { validateAnswers, TOKEN_PATTERN } from "@/lib/domain/questionnaire";
import { can, isStaff } from "@/lib/domain/permissions";
import { parseTemplateItems, progress } from "@/lib/domain/hr";

const T = "2026-12-03";

describe("dates", () => {
  it("adds days and measures distance across month ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(daysBetween("2026-12-03", "2026-12-10")).toBe(7);
    expect(relativeDay("2026-12-02", T)).toBe("Yesterday");
    expect(relativeDay("2026-12-08", T)).toBe("In 5 days");
  });
  it("validates ISO dates", () => {
    expect(isValidISODate("2026-02-30")).toBe(false);
    expect(isValidISODate("2026-02-28")).toBe(true);
    expect(isValidISODate("28/02/2026")).toBe(false);
  });
  it("uses the London calendar day", () => {
    expect(todayISO(new Date("2026-12-03T23:30:00Z"))).toBe("2026-12-03");
    expect(todayISO(new Date("2026-07-03T23:30:00Z"))).toBe("2026-07-04"); // BST
  });
});

describe("invoices", () => {
  it("shows Overdue only for unpaid invoices past their due date", () => {
    expect(displayStatus({ status: "Pending", due_date: "2026-12-02" }, T)).toBe("Overdue");
    expect(displayStatus({ status: "Approved", due_date: "2026-12-03" }, T)).toBe("Approved");
    expect(displayStatus({ status: "Paid", due_date: "2026-01-01" }, T)).toBe("Paid");
  });
  it("keeps GBP, USD and INR totals separate and exact", () => {
    const t = totalsByCurrency([
      { status: "Pending", due_date: "2026-12-01", amount: "0.10", currency: "GBP" },
      { status: "Pending", due_date: "2026-12-20", amount: "0.20", currency: "GBP" },
      { status: "Paid", due_date: null, amount: 100, currency: "USD" },
      { status: "Approved", due_date: null, amount: 72000, currency: "INR" },
    ], T);
    expect(t.GBP).toEqual({ outstanding: 0.3, overdue: 0.1, paid: 0, count: 2 });
    expect(t.USD.paid).toBe(100);
    expect(t.INR.outstanding).toBe(72000);
  });
  it("formats each currency", () => {
    expect(formatMoney(2400, "GBP")).toBe("£2,400.00");
    expect(formatMoney(72000, "INR")).toBe("₹72,000.00");
  });
});

describe("content approval risk", () => {
  it("flags pending approval within 3 days only when the client requires approval", () => {
    expect(isApprovalAtRisk({ status: "Needs Approval", planned_date: "2026-12-05" }, true, T)).toBe(true);
    expect(isApprovalAtRisk({ status: "Draft", planned_date: "2026-12-06" }, true, T)).toBe(true);
    expect(isApprovalAtRisk({ status: "Draft", planned_date: "2026-12-07" }, true, T)).toBe(false);
    expect(isApprovalAtRisk({ status: "Approved", planned_date: "2026-12-04" }, true, T)).toBe(false);
    expect(isApprovalAtRisk({ status: "Needs Approval", planned_date: "2026-12-04" }, false, T)).toBe(false);
  });
});

describe("needs attention", () => {
  it("collects each kind and links to the exact record", () => {
    const items = buildAttention({
      leads: [
        { id: "l1", company_name: "Acme", stage: "Contacted", next_follow_up: "2026-12-01" },
        { id: "l2", company_name: "Done", stage: "Won", next_follow_up: "2026-12-01" },
        { id: "l3", company_name: "Later", stage: "New", next_follow_up: "2026-12-09" },
      ],
      questionnaires: [{ id: "q1", client_id: "c1", client_name: "Client", submitted_at: "2026-12-02T10:00:00Z" }],
      posts: [{ id: "p1", title: "Post", client_name: "Client", planned_date: "2026-12-05", approval_deadline: null }],
      clients: [{ id: "c1", name: "Client", renewal_date: "2026-12-20", notice_date: "2027-03-01" }],
      invoices: [
        { id: "i1", kind: "client", invoice_number: "1", party: "Client", status: "Pending", due_date: "2026-11-30", amount: 1, currency: "GBP" },
        { id: "i2", kind: "client", invoice_number: "2", party: "Client", status: "Paid", due_date: "2026-11-30", amount: 1, currency: "GBP" },
        { id: "i3", kind: "contractor", invoice_number: "3", party: "C", status: "Pending", due_date: "2027-01-30", amount: 1, currency: "INR" },
      ],
    }, T);
    expect(items.map((i) => i.href)).toEqual(expect.arrayContaining(["/crm/l1", "/clients/c1#onboarding", "/content/p1", "/clients/c1#contract", "/invoices/i1"]));
    expect(items).toHaveLength(5);
    expect(items[0].tone).toBe("danger");
  });
  it("treats follow-ups due today as needing attention", () => {
    expect(isFollowUpOverdue({ stage: "New", next_follow_up: T }, T)).toBe(true);
    expect(isFollowUpOverdue({ stage: "Lost", next_follow_up: "2026-01-01" }, T)).toBe(false);
  });
});

describe("CSV import", () => {
  it("parses quotes, commas and newlines", () => {
    expect(parseCsv('a,"b,c","d ""e"""\r\n1,"2\n3",4\n')).toEqual([["a", "b,c", 'd "e"'], ["1", "2\n3", "4"]]);
  });
  it("maps common headers, joins first and last names, and skips rows without a company", () => {
    const r = csvToLeads("Company,First Name,Last Name,Email,Source,Follow up\nAcme,Jo,Bloggs,JO@ACME.EXAMPLE,linkedin,2026-12-10\n,No,Company,x@y.z,,\nBeta,,,not-an-email,,");
    expect(r.rows).toEqual([expect.objectContaining({ company_name: "Acme", contact_name: "Jo Bloggs", work_email: "jo@acme.example", source: "LinkedIn", next_follow_up: "2026-12-10" })]);
    expect(r.skipped.map((s) => s.reason)).toEqual(["Missing company name", "Email looks invalid"]);
  });
});

describe("Apollo import plan", () => {
  const preview = toPreview({ id: "ap1", first_name: "Jo", last_name: "B", email: "Jo@X.example", organization_name: "X Ltd", title: "CEO", account: { domain: "x.example" } });
  const base = { apollo_id: null, work_email: null, contact_name: null, job_title: null, linkedin_url: null, website: null, phone: null };
  it("maps Apollo fields", () => {
    expect(preview).toMatchObject({ apolloId: "ap1", contactName: "Jo B", email: "jo@x.example", company: "X Ltd", website: "https://x.example" });
  });
  it("inserts new contacts as Apollo leads in New", () => {
    const plan = planApolloImport(preview, []);
    expect(plan.action).toBe("insert");
    if (plan.action === "insert") expect(plan.values).toMatchObject({ source: "Apollo", stage: "New", apollo_id: "ap1" });
  });
  it("matches by work email and only fills blanks", () => {
    const plan = planApolloImport(preview, [{ ...base, id: "L", work_email: "jo@x.example", contact_name: "Joanna" }]);
    expect(plan).toEqual({ action: "update", leadId: "L", values: { apollo_id: "ap1", job_title: "CEO", website: "https://x.example" } });
  });
  it("matches by Apollo ID and skips when nothing new", () => {
    const plan = planApolloImport(preview, [{ ...base, id: "L", apollo_id: "ap1", work_email: "jo@x.example", contact_name: "Jo", job_title: "CEO", website: "w" }]);
    expect(plan).toEqual({ action: "skip", leadId: "L" });
  });
});

describe("questionnaire", () => {
  it("requires the essentials and validates email", () => {
    const r = validateAnswers({ goals: "Grow", audience: "", submitted_by_email: "nope" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["approval_contacts", "audience", "submitted_by_email", "submitted_by_name"]);
  });
  it("accepts only 48 hex character tokens", () => {
    expect(TOKEN_PATTERN.test("a".repeat(48))).toBe(true);
    expect(TOKEN_PATTERN.test("../" + "a".repeat(45))).toBe(false);
  });
});

describe("permissions", () => {
  it("grants by role and admin sees everything", () => {
    expect(can(["delivery"], "viewInvoices")).toBe(false);
    expect(can(["finance"], "viewInvoices")).toBe(true);
    expect(can(["admin"], "viewHrPrivate")).toBe(true);
    expect(can(["sales"], "editContent")).toBe(false);
    expect(isStaff([])).toBe(false);
  });
});

describe("HR checklists", () => {
  it("parses template lines and tracks progress", () => {
    expect(parseTemplateItems("Agreement | NDA signed\nLaptop\naccount access | Slack")).toEqual([
      { category: "Agreement", title: "NDA signed" }, { category: "Other", title: "Laptop" }, { category: "Account access", title: "Slack" },
    ]);
    expect(progress([{ done: true }, { done: false }])).toEqual({ done: 1, total: 2, pct: 50 });
  });
});
