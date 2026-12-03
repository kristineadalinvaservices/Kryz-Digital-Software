import type { Metadata } from "next";
import { Wordmark } from "@/components/Wordmark";
import { ActionForm, SubmitButton } from "@/components/ui/ActionForm";
import { signIn } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[680px] -translate-x-1/2 rounded-full bg-accent/20 blur-[120px]" />
      <div className="card relative w-full max-w-sm p-6 sm:p-8 fade-in">
        <Wordmark size="lg" showProduct />
        <h1 className="mt-8 font-display text-xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Team members only. Ask an admin if you need an account.</p>
        <ActionForm action={signIn} className="mt-6 flex flex-col gap-4" resetOnSuccess={false}>
          <input type="hidden" name="next" value={next ?? "/"} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium">Work email</label>
            <input id="email" name="email" type="email" autoComplete="username" required className="field" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
          </div>
          <SubmitButton className="mt-2 w-full">Sign in</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
