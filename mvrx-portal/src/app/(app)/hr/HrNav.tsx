"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/hr", label: "Overview" },
  { href: "/hr/team", label: "Team Directory" },
  { href: "/hr/recruitment", label: "Recruitment" },
  { href: "/hr/checklists", label: "Onboarding & Offboarding" },
  { href: "/hr/leave", label: "Leave & Availability" },
  { href: "/hr/documents", label: "Documents & Policies" },
];

export function HrNav() {
  const path = usePathname();
  return (
    <nav aria-label="HR sections" className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 rounded-full border border-line p-1">
        {ITEMS.map((i) => {
          const active = i.href === "/hr" ? path === "/hr" : path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? "page" : undefined}
                className={`block whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm transition-colors ${active ? "bg-surface-3 text-text" : "text-muted hover:text-text"}`}>
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
