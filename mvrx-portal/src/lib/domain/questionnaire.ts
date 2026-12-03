export const QUESTIONNAIRE_FIELDS = [
  { key: "goals", label: "What are your main goals for this project?", hint: "For example more enquiries, a product launch, or growing a community.", required: true, long: true },
  { key: "audience", label: "Who is your target audience?", hint: "Who they are, where they are, and what they care about.", required: true, long: true },
  { key: "brand_guidelines", label: "Brand guidelines", hint: "A link to your brand guidelines, or a short description of your tone, colours and fonts.", required: false, long: true },
  { key: "asset_links", label: "Links to logos, photos and other assets", hint: "Shared folder links work best. Please do not paste passwords.", required: false, long: true },
  { key: "approval_contacts", label: "Who approves content before it goes live?", hint: "Names and email addresses.", required: true, long: false },
  { key: "communication", label: "How do you prefer to communicate?", hint: "For example Slack, email, or a weekly call, and the best times.", required: false, long: false },
  { key: "tool_access", label: "Which tools will we need access to?", hint: "List the tools (for example Instagram, Meta Business Suite, Canva, Google Analytics). Please invite us through each tool's own invitation or partner access process. Do not send passwords.", required: false, long: true },
  { key: "anything_else", label: "Anything else we should know?", hint: "", required: false, long: true },
  { key: "submitted_by_name", label: "Your name", hint: "", required: true, long: false },
  { key: "submitted_by_email", label: "Your email", hint: "", required: true, long: false },
] as const;

export type QuestionnaireKey = (typeof QUESTIONNAIRE_FIELDS)[number]["key"];
export const MAX_ANSWER_LENGTH = 4000;

export function validateAnswers(input: Record<string, unknown>):
  | { ok: true; answers: Record<QuestionnaireKey, string> }
  | { ok: false; errors: Partial<Record<QuestionnaireKey, string>> } {
  const answers = {} as Record<QuestionnaireKey, string>;
  const errors: Partial<Record<QuestionnaireKey, string>> = {};
  for (const f of QUESTIONNAIRE_FIELDS) {
    const raw = typeof input[f.key] === "string" ? (input[f.key] as string).trim() : "";
    if (f.required && !raw) errors[f.key] = "Please fill this in.";
    else if (raw.length > MAX_ANSWER_LENGTH) errors[f.key] = `Please keep this under ${MAX_ANSWER_LENGTH} characters.`;
    else if (f.key === "submitted_by_email" && raw && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) errors[f.key] = "Please enter a valid email.";
    answers[f.key] = raw;
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, answers };
}

export const TOKEN_PATTERN = /^[0-9a-f]{48}$/;
