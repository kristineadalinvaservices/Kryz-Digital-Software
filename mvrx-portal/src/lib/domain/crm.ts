export const LEAD_STAGES = ["New", "Contacted", "Call Booked", "Proposal Sent", "Won", "Lost"] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];
export const LEAD_SOURCES = ["Apollo", "LinkedIn", "Referral", "Inbound", "CSV import", "Other"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];
export const SERVICES = [
  "Social media management",
  "Content strategy",
  "Short form video",
  "Paid social",
  "Copywriting",
  "Other",
] as const;

export function isOpenStage(stage: string): boolean {
  return stage !== "Won" && stage !== "Lost";
}

export function isFollowUpOverdue(lead: { stage: string; next_follow_up: string | null }, today: string): boolean {
  return isOpenStage(lead.stage) && !!lead.next_follow_up && lead.next_follow_up <= today;
}
