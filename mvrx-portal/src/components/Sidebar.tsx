"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Wordmark } from "./Wordmark";

const ICONS: Record<string, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  crm: <path d="M4 5h16M4 5l2 14h12l2-14M9 10h6M10 14h4" />,
  clients: <path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M21 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8" />,
  content: <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 9h16M8 2v4M16 2v4M8 13h3M8 16h6" />,
  invoices: <path d="M6 3h9l4 4v14l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21V4a1 1 0 0 1 1-1M9 9h6M9 13h6" />,
  hr: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21a8 8 0 0 1 16 0" />,
  settings: <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1" />,
};

export const NAV = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/crm", label: "Sales CRM", icon: "crm" },
  { href: "/clients", label: "Clients", icon: "clients" },
  { href: "/content", label: "Content Calendar", icon: "content" },
  { href: "/invoices", label: "Invoices", icon: "invoices" },
  { href: "/hr", label: "HR", icon: "hr" },
] as const;

function Icon({ name }: { name: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

function NavLinks({ isAdmin, onNavigate }: { isAdmin: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
  const item = (href: string, label: string, icon: string) => (
    <li key={href}>
      <Link
        href={href}
        onClick={onNavigate}
        aria-current={active(href) ? "page" : undefined}
        className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150 ${
          active(href) ? "bg-accent-soft text-text shadow-[inset_2px_0_0_0_var(--color-accent)]" : "text-muted hover:bg-surface-2 hover:text-text"
        }`}
      >
        <span className={active(href) ? "text-accent-text" : ""}><Icon name={icon} /></span>
        {label}
      </Link>
    </li>
  );
  return (
    <nav aria-label="Main" className="flex flex-1 flex-col">
      <ul className="flex flex-col gap-1">{NAV.map((n) => item(n.href, n.label, n.icon))}</ul>
      {isAdmin && <ul className="mt-auto flex flex-col gap-1 border-t border-line pt-3">{item("/settings", "Settings", "settings")}</ul>}
    </nav>
  );
}

export function Sidebar({ name, roleLabel, isAdmin, signOutAction }: { name: string; roleLabel: string; isAdmin: boolean; signOutAction: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const footer = (
    <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/60 px-3 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-faint">{roleLabel}</p>
      </div>
      <form action={signOutAction}>
        <button className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-surface-3 hover:text-text">Sign out</button>
      </form>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ink/90 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/" aria-label="Home"><Wordmark size="sm" /></Link>
        <button type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)} className="rounded-lg border border-line px-3 py-1.5 text-sm">
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div id="mobile-nav" className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-surface p-4 fade-in">
            <div className="mb-6 px-2"><Wordmark showProduct /></div>
            <NavLinks isAdmin={isAdmin} onNavigate={() => setOpen(false)} />
            {footer}
          </div>
        </div>
      )}
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-line bg-surface/60 p-4 lg:flex">
        <Link href="/" className="mb-8 px-2 pt-2"><Wordmark showProduct /></Link>
        <NavLinks isAdmin={isAdmin} />
        {footer}
      </aside>
    </>
  );
}
