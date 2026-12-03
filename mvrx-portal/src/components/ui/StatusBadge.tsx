type Tone = "neutral" | "blue" | "green" | "amber" | "red" | "violet";

const TONES: Record<Tone, string> = {
  neutral: "bg-surface-3 text-muted border-line",
  blue: "bg-accent-soft text-accent-text border-[#24386b]",
  green: "bg-[#0f2a1f] text-ok border-[#1d4a37]",
  amber: "bg-[#2c2110] text-warn border-[#4d3a17]",
  red: "bg-[#2e1416] text-danger border-[#5a2a2e]",
  violet: "bg-[#221a33] text-[#c4b0ff] border-[#3b2e5c]",
};

const STATUS_TONE: Record<string, Tone> = {
  // CRM
  New: "neutral", Contacted: "blue", "Call Booked": "violet", "Proposal Sent": "amber", Won: "green", Lost: "red",
  // Content
  Idea: "neutral", Draft: "blue", "Needs Approval": "amber", Approved: "green", Published: "violet",
  // Invoices
  Pending: "amber", Paid: "green", Overdue: "red",
  // Onboarding
  not_started: "neutral", link_sent: "blue", submitted: "amber", complete: "green",
  // HR
  Applied: "neutral", Screening: "blue", Interview: "violet", "Trial Task": "amber", Offer: "amber", Hired: "green", Rejected: "red",
  Onboarding: "blue", Active: "green", Offboarding: "amber", Left: "neutral", Declined: "red",
  Open: "green", Paused: "amber", Closed: "neutral",
  active: "green", paused: "amber", ended: "neutral",
};

const LABELS: Record<string, string> = {
  not_started: "Not started", link_sent: "Link sent", submitted: "Answers to review", complete: "Complete",
  active: "Active", paused: "Paused", ended: "Ended",
};

export function StatusBadge({ status, tone }: { status: string; tone?: Tone }) {
  const t = tone ?? STATUS_TONE[status] ?? "neutral";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[t]}`}>
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-80" />
      {LABELS[status] ?? status}
    </span>
  );
}
