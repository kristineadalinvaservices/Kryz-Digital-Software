import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAnonClient } from "@/lib/supabase/anon";
import { QUESTIONNAIRE_FIELDS, TOKEN_PATTERN, MAX_ANSWER_LENGTH } from "@/lib/domain/questionnaire";
import { Wordmark } from "@/components/Wordmark";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { submitQuestionnaire } from "./actions";

export const metadata: Metadata = { title: "Onboarding questionnaire", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Standalone public page. Exposes only the client's name and the questionnaire. */
export default async function QuestionnairePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN_PATTERN.test(token)) notFound();
  const { data } = await createAnonClient().rpc("questionnaire_lookup", { p_token: token });
  const info = data?.[0];
  if (!info) notFound();

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-14">
      <Wordmark />
      <h1 className="mt-8 font-display text-3xl font-semibold tracking-tight">Welcome, {info.client_name}<span className="text-accent">.</span></h1>
      <p className="mt-2 text-muted">A few questions so we can start well. It takes about ten minutes. Required questions are marked with *.</p>
      {info.already_submitted ? (
        <div className="card mt-8 p-6">
          <h2 className="font-display text-lg font-semibold">We already have your answers</h2>
          <p className="mt-1 text-sm text-muted">Thank you. If something has changed, reply to your MVRX Labs contact and we will update it.</p>
        </div>
      ) : (
        <ActionForm action={submitQuestionnaire} resetOnSuccess={false} className="card mt-8 flex flex-col gap-6 p-5 sm:p-7">
          <input type="hidden" name="token" value={token} />
          {QUESTIONNAIRE_FIELDS.map((f) => (
            <div key={f.key} className="flex flex-col gap-1.5">
              <label htmlFor={`q-${f.key}`} className="font-medium">
                {f.label}{f.required && <span className="text-accent-text"> *</span>}
              </label>
              {f.hint && <p id={`qh-${f.key}`} className="text-sm text-muted">{f.hint}</p>}
              {f.long ? (
                <textarea id={`q-${f.key}`} name={f.key} required={f.required} rows={4} maxLength={MAX_ANSWER_LENGTH} aria-describedby={f.hint ? `qh-${f.key}` : undefined} className="field text-base" />
              ) : (
                <input id={`q-${f.key}`} name={f.key} required={f.required} maxLength={f.key === "submitted_by_email" ? 254 : 500}
                  type={f.key === "submitted_by_email" ? "email" : "text"} autoComplete={f.key === "submitted_by_email" ? "email" : f.key === "submitted_by_name" ? "name" : "off"}
                  aria-describedby={f.hint ? `qh-${f.key}` : undefined} className="field text-base" />
              )}
            </div>
          ))}
          <p className="text-sm text-muted">Please never include passwords. Grant access through each tool&apos;s own invite or partner access process instead.</p>
          <SubmitButton className="h-12 w-full sm:w-auto sm:self-end">Send answers</SubmitButton>
        </ActionForm>
      )}
    </main>
  );
}
