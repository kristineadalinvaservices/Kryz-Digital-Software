import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOKEN_PATTERN } from "@/lib/domain/questionnaire";
import { Wordmark } from "@/components/Wordmark";

export const metadata: Metadata = { title: "Thank you", robots: { index: false, follow: false } };

export default async function ThanksPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN_PATTERN.test(token)) notFound();
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-xl place-items-center px-4">
      <div className="card w-full p-8 text-center fade-in">
        <div className="flex justify-center"><Wordmark /></div>
        <h1 className="mt-8 font-display text-2xl font-semibold">Thank you. Your answers are in<span className="text-accent">.</span></h1>
        <p className="mt-3 text-muted">Your MVRX Labs team will review them and be in touch about next steps. You can close this page.</p>
      </div>
    </main>
  );
}
