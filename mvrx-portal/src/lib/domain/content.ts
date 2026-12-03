import { daysBetween } from "./dates";

export const POST_STATUSES = ["Idea", "Draft", "Needs Approval", "Approved", "Published"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];
export const PLATFORMS = ["Instagram", "LinkedIn", "TikTok", "Facebook", "X", "YouTube", "Blog", "Newsletter", "Other"] as const;
export const APPROVAL_CHANNELS = ["Slack", "Email", "Other"] as const;

/** Days before the publish date at which a post still waiting for approval is flagged. */
export const APPROVAL_WARNING_DAYS = 3;

type PostLike = { status: string; planned_date: string };

/**
 * A post is at risk when the client needs pre-publication approval, approval has not been
 * recorded yet, and the publish date is within the warning window (or already passed).
 */
export function isApprovalAtRisk(post: PostLike, requiresApproval: boolean, today: string): boolean {
  if (!requiresApproval) return false;
  if (post.status === "Approved" || post.status === "Published") return false;
  return daysBetween(today, post.planned_date) <= APPROVAL_WARNING_DAYS;
}
