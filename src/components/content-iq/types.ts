export type ContentStatus = "covered" | "partial" | "needs_attention";

export const STATUS_LABEL: Record<ContentStatus, string> = {
  covered: "Covered",
  partial: "Partial",
  needs_attention: "Needs attention",
};

export const STATUS_BADGE_CLASS: Record<ContentStatus, string> = {
  covered: "bg-emerald-500 text-white",
  partial: "bg-amber-500 text-white",
  needs_attention: "bg-rose-500 text-white",
};

export function deriveOverallStatus(statuses: ContentStatus[]): ContentStatus {
  if (statuses.some((s) => s === "needs_attention")) return "needs_attention";
  if (statuses.some((s) => s === "partial")) return "partial";
  return "covered";
}
