"use server";
import { redirect } from "next/navigation";
import { createAnonClient } from "@/lib/supabase/anon";
import { TOKEN_PATTERN, validateAnswers } from "@/lib/domain/questionnaire";
import type { ActionState } from "@/lib/action-state";

/** Public, signed-out submission. The database function saves to the link's client only. */
export async function submitQuestionnaire(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const token = String(fd.get("token") ?? "");
  if (!TOKEN_PATTERN.test(token)) return { status: "error", message: "This link is not valid.", at: Date.now() };
  const input: Record<string, unknown> = {};
  fd.forEach((v, k) => { if (typeof v === "string") input[k] = v; });
  const result = validateAnswers(input);
  if (!result.ok) return { status: "error", message: "Please check the highlighted answers.", fieldErrors: result.errors, at: Date.now() };
  const answers = Object.fromEntries(Object.entries(result.answers).filter(([, v]) => v !== ""));
  const { data, error } = await createAnonClient().rpc("questionnaire_submit", { p_token: token, p_answers: answers });
  if (error) return { status: "error", message: "We could not save your answers. Please try again.", at: Date.now() };
  if (!data) return { status: "error", message: "This link has already been used or is no longer active. Please contact your MVRX Labs team.", at: Date.now() };
  redirect(`/q/${token}/thanks`);
}
