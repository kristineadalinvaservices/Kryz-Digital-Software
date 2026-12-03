import Link from "next/link";
import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getClientOptions, getStaffOptions } from "@/lib/queries";
import { PLATFORMS, POST_STATUSES, isApprovalAtRisk } from "@/lib/domain/content";
import { addDays, formatDate, todayISO } from "@/lib/domain/dates";
import { PageHeader, EmptyState } from "@/components/ui/Page";
import { FormDialog } from "@/components/ui/FormDialog";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { buttonClass } from "@/components/ui/Button";
import { PostFields } from "./PostFields";
import { addPost } from "./actions";

export const metadata: Metadata = { title: "Content Calendar" };

type SP = { month?: string; view?: string; client?: string; platform?: string; status?: string };

const CHIP: Record<string, string> = {
  Idea: "border-line bg-surface-3 text-muted",
  Draft: "border-[#24386b] bg-accent-soft text-accent-text",
  "Needs Approval": "border-[#4d3a17] bg-[#2c2110] text-warn",
  Approved: "border-[#1d4a37] bg-[#0f2a1f] text-ok",
  Published: "border-[#3b2e5c] bg-[#221a33] text-[#c4b0ff]",
};

function monthBounds(month: string) {
  const start = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  return { start, end: addDays(`${next}-01`, -1), next, prev };
}

export default async function ContentPage({ searchParams }: { searchParams: Promise<SP> }) {
  const viewer = await requireStaff();
  const sp = await searchParams;
  const today = todayISO();
  const month = sp.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : today.slice(0, 7);
  const { start, end, next, prev } = monthBounds(month);
  const view = sp.view === "list" ? "list" : "calendar";
  const supabase = await createClient();
  const [clients, owners] = await Promise.all([getClientOptions(), getStaffOptions()]);

  let query = supabase
    .from("posts")
    .select("id, title, platform, planned_date, status, client_id, clients(name, requires_approval)")
    .gte("planned_date", start)
    .lte("planned_date", end)
    .order("planned_date");
  if (sp.client && /^[0-9a-f-]{36}$/.test(sp.client)) query = query.eq("client_id", sp.client);
  if (sp.platform && (PLATFORMS as readonly string[]).includes(sp.platform)) query = query.eq("platform", sp.platform);
  if (sp.status && (POST_STATUSES as readonly string[]).includes(sp.status)) query = query.eq("status", sp.status);
  const { data: posts } = await query;
  const list = posts ?? [];

  const qs = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged = { month, view, client: sp.client, platform: sp.platform, status: sp.status, ...over };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/content?${p.toString()}`;
  };

  // Calendar grid, weeks start on Monday
  const firstDow = (new Date(`${start}T00:00:00Z`).getUTCDay() + 6) % 7;
  const gridStart = addDays(start, -firstDow);
  const days: string[] = [];
  for (let d = gridStart; d <= end || days.length % 7 !== 0; d = addDays(d, 1)) days.push(d);
  const byDay = new Map<string, typeof list>();
  list.forEach((p) => byDay.set(p.planned_date, [...(byDay.get(p.planned_date) ?? []), p]));
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${start}T00:00:00Z`));

  const ListView = (
    <ul className="card divide-y divide-line p-0" data-testid="content-list">
      {list.map((p) => {
        const risk = isApprovalAtRisk(p, !!p.clients?.requires_approval, today);
        return (
          <li key={p.id}>
            <Link href={`/content/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-surface-3">
              <span className="w-24 shrink-0 text-sm text-muted">{formatDate(p.planned_date)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{p.title}</span>
                <span className="block text-xs text-muted">{p.clients?.name} · {p.platform}</span>
              </span>
              {risk && <StatusBadge status="Approval at risk" tone="red" />}
              <StatusBadge status={p.status} />
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <PageHeader
        title="Content Calendar"
        description="All clients in one calendar. Posts waiting on approval close to their date are flagged."
        action={viewer.can("editContent") && (
          <FormDialog trigger="Add Post" title="Add post" action={addPost} submitLabel="Add post">
            <PostFields clients={clients} owners={owners} post={{ client_id: sp.client }} />
          </FormDialog>
        )}
      />

      <form className="card mb-4 grid gap-3 p-3 sm:grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
        <input type="hidden" name="month" value={month} />
        <input type="hidden" name="view" value={view} />
        <label className="sr-only" htmlFor="fc">Client</label>
        <select id="fc" name="client" defaultValue={sp.client ?? ""} className="field">
          <option value="">All clients</option>
          {clients.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <label className="sr-only" htmlFor="fp">Platform</label>
        <select id="fp" name="platform" defaultValue={sp.platform ?? ""} className="field">
          <option value="">All platforms</option>
          {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
        </select>
        <label className="sr-only" htmlFor="fs">Status</label>
        <select id="fs" name="status" defaultValue={sp.status ?? ""} className="field">
          <option value="">All statuses</option>
          {POST_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className={buttonClass("secondary")}>Filter</button>
      </form>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Link href={qs({ month: prev })} className={buttonClass("ghost", "sm")} aria-label="Previous month">←</Link>
          <h2 className="min-w-40 text-center font-display text-lg font-semibold">{monthLabel}</h2>
          <Link href={qs({ month: next })} className={buttonClass("ghost", "sm")} aria-label="Next month">→</Link>
          {month !== today.slice(0, 7) && <Link href={qs({ month: today.slice(0, 7) })} className={buttonClass("ghost", "sm")}>Today</Link>}
        </div>
        <div className="hidden rounded-full border border-line p-0.5 md:flex" role="group" aria-label="View">
          <Link href={qs({ view: "calendar" })} aria-current={view === "calendar" ? "page" : undefined} className={`rounded-full px-3 py-1 text-sm ${view === "calendar" ? "bg-surface-3" : "text-muted"}`}>Calendar</Link>
          <Link href={qs({ view: "list" })} aria-current={view === "list" ? "page" : undefined} className={`rounded-full px-3 py-1 text-sm ${view === "list" ? "bg-surface-3" : "text-muted"}`}>List</Link>
        </div>
      </div>

      {list.length === 0 && <div className="mb-4"><EmptyState title="Nothing planned this month for these filters" /></div>}

      {/* List view: always on mobile, optional on desktop */}
      {list.length > 0 && <div className={view === "list" ? "" : "md:hidden"}>{ListView}</div>}

      {view === "calendar" && (
        <div className="card hidden overflow-hidden p-0 md:block" data-testid="content-calendar">
          <div className="grid grid-cols-7 border-b border-line text-xs uppercase tracking-wide text-faint">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="px-2 py-2">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const inMonth = d.startsWith(month);
              const items = byDay.get(d) ?? [];
              return (
                <div key={d} className={`min-h-28 border-b border-r border-line p-1.5 ${inMonth ? "" : "bg-ink/50"} ${d === today ? "bg-accent-soft/40" : ""}`}>
                  <div className={`mb-1 px-1 text-xs ${d === today ? "font-semibold text-accent-text" : inMonth ? "text-muted" : "text-faint/60"}`}>
                    {Number(d.slice(8))}<span className="sr-only"> {formatDate(d)}</span>
                  </div>
                  <ul className="flex flex-col gap-1">
                    {items.map((p) => {
                      const risk = isApprovalAtRisk(p, !!p.clients?.requires_approval, today);
                      return (
                        <li key={p.id}>
                          <Link href={`/content/${p.id}`} title={`${p.title} · ${p.clients?.name} · ${p.platform} · ${p.status}`}
                            className={`block truncate rounded-md border px-1.5 py-1 text-[11px] leading-tight transition-transform duration-150 hover:-translate-y-px ${CHIP[p.status]} ${risk ? "ring-1 ring-danger" : ""}`}>
                            {risk && <span className="mr-1 text-danger" aria-label="Approval at risk">!</span>}
                            {p.title}
                            <span className="block truncate opacity-70">{p.clients?.name} · {p.platform}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
