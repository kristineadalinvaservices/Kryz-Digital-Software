export const EMPLOYMENT_TYPES = ["Employee", "Contractor", "Freelancer", "Intern"] as const;
export const MEMBER_STATUSES = ["Onboarding", "Active", "Offboarding", "Left"] as const;
export const CANDIDATE_STAGES = ["Applied", "Screening", "Interview", "Trial Task", "Offer", "Hired", "Rejected"] as const;
export const CHECKLIST_CATEGORIES = ["Agreement", "Account access", "Handover", "Equipment", "Other"] as const;
export const LEAVE_KINDS = ["Annual leave", "Sick leave", "Unpaid leave", "Public holiday", "Unavailable"] as const;
export const DOC_CATEGORIES = ["Policy", "Handbook", "Template", "Agreement", "Other"] as const;

/** Template editor format: one item per line, optional "Category | Title". */
export function parseTemplateItems(text: string): { title: string; category: string }[] {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 60).map((line) => {
    const [a, ...rest] = line.split("|");
    if (rest.length) {
      const cat = (CHECKLIST_CATEGORIES as readonly string[]).find((c) => c.toLowerCase() === a.trim().toLowerCase());
      return { category: cat ?? "Other", title: rest.join("|").trim().slice(0, 300) };
    }
    return { category: "Other", title: line.slice(0, 300) };
  }).filter((i) => i.title);
}

export function formatTemplateItems(items: { title: string; category: string }[]): string {
  return items.map((i) => `${i.category} | ${i.title}`).join("\n");
}

export function progress(items: { done: boolean }[]): { done: number; total: number; pct: number } {
  const done = items.filter((i) => i.done).length;
  return { done, total: items.length, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}
