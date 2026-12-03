import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { buildAttention, type AttentionItem } from "@/lib/domain/attention";
import { addDays, todayISO, formatDate } from "@/lib/domain/dates";
import { isOpenStage } from "@/lib/domain/crm";
import { Sculpture } from "@/components/sculpture/Sculpture";
import { StatusBadge } from "@/components/ui/StatusBadge";

const KIND_LABEL: Record<AttentionItem["kind"], string> = {
  follow_up: "Follow-up", questionnaire: "Onboarding", approval: "Approval", contract: "Contract", invoice: "Invoice",
};
const TONE_DOT = { danger: "bg-danger", warn: "bg-warn", info: "bg-accent-text" } as const;

export default async function HomePage() {
  const viewer = await requireStaff();
  const supabase = await createClient();
  const today = todayISO();

  // Each query runs as the signed-in user, so row level security removes anything they cannot see.
  const [leads, responses, posts, clients, invoices, weekPosts] = await Promise.all([
    viewer.can("viewCrm")
      ? supabase.from("leads").select("id, company_name, stage, next_follow_up, owner_id").not("stage", "in", "(Won,Lost)")
      : Promise.resolve({ data: [] as { id: string; company_name: string; stage: string; next_follow_up: string | null; owner_id: string | null }[] }),
    viewer.can("manageOnboarding")
      ? supabase.from("questionnaire_responses").select("id, client_id, submitted_at, clients(name)").is("reviewed_at", null)
      : Promise.resolve({ data: [] as { id: string; client_id: string; submitted_at: string; clients: { name: string } | null }[] }),
    supabase.from("posts").select("id, title, planned_date, approval_deadline, clients(name)").eq("status", "Needs Approval").order("planned_date"),
    supabase.from("clients").select("id, name, renewal_date, notice_date").neq("status", "ended"),
    viewer.can("viewInvoices")
      ? supabase.from("invoices").select("id, kind, invoice_number, status, due_date, amount, currency, clients(name), team_members(full_name)").neq("status", "Paid")
      : Promise.resolve({ data: [] as never[] }),
    supabase.from("posts").select("id", { count: "exact", head: true }).gte("planned_date", today).lte("planned_date", addDays(today, 6)),
  ]);

  const items = buildAttention(
    {
      leads: leads.data ?? [],
      questionnaires: (responses.data ?? []).map((r) => ({ id: r.id, client_id: r.client_id, client_name: r.clients?.name ?? "Client", submitted_at: r.submitted_at })),
      posts: (posts.data ?? []).map((p) => ({ id: p.id, title: p.title, client_name: p.clients?.name ?? "", planned_date: p.planned_date, approval_deadline: p.approval_deadline })),
      clients: clients.data ?? [],
      invoices: (invoices.data ?? []).map((i: { id: string; kind: string; invoice_number: string; status: string; due_date: string | null; amount: number; currency: string; clients: { name: string } | null; team_members: { full_name: string } | null }) => ({
        ...i, party: i.clients?.name ?? i.team_members?.full_name ?? "",
      })),
    },
    today,
  );

  const firstName = viewer.name.split(" ")[0];
  const stats = [
    viewer.can("viewCrm") && { label: "Open deals", value: (leads.data ?? []).filter((l) => isOpenStage(l.stage)).length, href: "/crm" },
    { label: "Posts this week", value: weekPosts.count ?? 0, href: "/content" },
    { label: "Awaiting approval", value: (posts.data ?? []).length, href: "/content?status=Needs+Approval" },
    viewer.can("viewInvoices") && { label: "Unpaid invoices", value: (invoices.data ?? []).length, href: "/invoices" },
  ].filter(Boolean) as { label: string; value: number; href: string }[];

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0">
        <header className="mb-6">
          <p className="text-sm text-muted">{formatDate(today)}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Good to see you, {firstName}<span className="text-accent">.</span>
          </h1>
          <p className="mt-2 text-muted">
            {items.length === 0 ? "Nothing needs your attention right now." : `${items.length} thing${items.length === 1 ? "" : "s"} need${items.length === 1 ? "s" : ""} attention.`}
          </p>
        </header>

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <Link key={s.label} href={s.href} className="card card-hover block p-4">
              <p className="font-display text-3xl font-semibold tabular-nums">{s.value}</p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </Link>
          ))}
        </div>

        <section aria-labelledby="attention-title" className="card p-2 sm:p-3">
          <h2 id="attention-title" className="px-3 pb-2 pt-2 font-display text-lg font-semibold">Needs attention</h2>
          {items.length === 0 ? (
            <p className="px-3 pb-4 text-sm text-muted">You are all caught up.</p>
          ) : (
            <ul className="flex flex-col" data-testid="attention-list">
              {items.map((it) => (
                <li key={it.key}>
                  <Link href={it.href} className="group flex items-center gap-3 rounded-xl px-3 py-3 transition-colors duration-150 hover:bg-surface-3 focus-visible:bg-surface-3">
                    <span aria-hidden className={`size-2 shrink-0 rounded-full ${TONE_DOT[it.tone]}`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{it.title}</span>
                      <span className="block truncate text-xs text-muted">{it.detail}</span>
                    </span>
                    <span className="hidden sm:block"><StatusBadge status={KIND_LABEL[it.kind]} tone={it.tone === "danger" ? "red" : it.tone === "warn" ? "amber" : "blue"} /></span>
                    <span aria-hidden className="text-faint transition-transform duration-150 group-hover:translate-x-0.5">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside aria-label="Decorative sculpture">
        <div className="mx-auto max-w-[260px] sm:max-w-[320px] xl:sticky xl:top-8 xl:max-w-none">
          <Sculpture />
        </div>
      </aside>
    </div>
  );
}
