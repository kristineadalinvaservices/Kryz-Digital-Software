import { Wordmark } from "@/components/Wordmark";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="card max-w-md p-8">
        <Wordmark />
        <h1 className="mt-6 font-display text-xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-muted">This page does not exist, the link is no longer active, or you do not have access to it.</p>
      </div>
    </main>
  );
}
