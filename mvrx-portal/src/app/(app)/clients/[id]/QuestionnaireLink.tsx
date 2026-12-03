"use client";
import { useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/Button";
import { ensureQuestionnaireLink } from "../actions";

/** Copy Questionnaire Link: creates the client's unique link on first use, then copies it. */
export function QuestionnaireLink({ clientId, initialUrl }: { clientId: string; initialUrl: string | null }) {
  const [url, setUrl] = useState(initialUrl);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const copy = () =>
    start(async () => {
      let value = url;
      if (!value) {
        const res = await ensureQuestionnaireLink(clientId);
        if (!res.url) return setMsg(res.error ?? "Could not create the link.");
        value = res.url;
        setUrl(value);
      }
      try {
        await navigator.clipboard.writeText(value);
        setMsg("Link copied. Paste it into an email or message to the client.");
      } catch {
        setMsg("Copy the link from the box below.");
      }
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={copy} disabled={pending} className={buttonClass("primary")} data-testid="copy-questionnaire-link">
          {pending ? "Preparing…" : "Copy Questionnaire Link"}
        </button>
      </div>
      {url && (
        <label className="flex flex-col gap-1 text-xs text-faint">
          Client link (no sign-in needed, shows only the questionnaire)
          <input readOnly value={url} className="field font-mono text-xs" onFocus={(e) => e.currentTarget.select()} data-testid="questionnaire-url" />
        </label>
      )}
      <p aria-live="polite" className="text-sm text-ok empty:hidden">{msg}</p>
    </div>
  );
}
