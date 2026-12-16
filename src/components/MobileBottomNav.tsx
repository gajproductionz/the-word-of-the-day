"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const items: { href: string; label: string; icon: ReactNode }[] = [
  {
    href: "/",
    label: "Today",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M12 2.5v2.5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    href: "/devotionals",
    label: "Library",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 5.5c-1.6-1.2-3.8-1.7-6.5-1.5v13c2.7-.2 4.9.3 6.5 1.5 1.6-1.2 3.8-1.7 6.5-1.5v-13c-2.7-.2-4.9.3-6.5 1.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12 5.5v13" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    ),
  },
  {
    href: "/need-a-word",
    label: "I Need a Word",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 20s-7.2-4.5-9.8-9C.6 7.8 1.8 4.5 5 3.6c2-.5 4 .3 5.2 2A5 5 0 0 1 12 7a5 5 0 0 1 1.8-1.4c1.2-1.7 3.2-2.5 5.2-2 3.2.9 4.4 4.2 2.8 7.4-2.6 4.5-9.8 9-9.8 9Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: "/prayer",
    label: "Prayer",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2.5c-2.4 3.4-3.6 6-3.6 8.2a3.6 3.6 0 1 0 7.2 0c0-2.2-1.2-4.8-3.6-8.2Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M6.5 21.5h11M8.5 18.3v3.2M15.5 18.3v3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    href: "/journey",
    label: "My Journey",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 20c3-6 4-9 4-12a4 4 0 1 1 8 0c0 3 1 6 4 12"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="8" r="1.6" fill="currentColor" />
      </svg>
    ),
  },
];

/**
 * Fixed bottom navigation, mobile only (sm:hidden — desktop keeps
 * Header's nav, unchanged). Respects the iOS/Android safe-area inset so
 * it never sits under a home-indicator gesture bar, and the page adds
 * matching bottom padding (see layout.tsx) so this never covers content.
 */
export default function MobileBottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/studio")) return null;

  return (
    <nav
      aria-label="Primary"
      data-mobile-bottom-nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-charcoal/10 bg-ivory/95 backdrop-blur-sm sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="flex items-stretch justify-between">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 transition-colors ${
                  active ? "text-forest" : "text-charcoal/50"
                }`}
              >
                {item.icon}
                <span className="font-sans text-[0.6rem] font-medium tracking-[0.02em]">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
