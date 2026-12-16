"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const navLinks = [
  { href: "/", label: "TODAY" },
  { href: "/devotionals", label: "DEVOTIONALS" },
  { href: "/need-a-word", label: "I NEED A WORD" },
  { href: "/prayer", label: "PRAYER" },
  { href: "/about", label: "ABOUT" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Close the mobile menu on navigation. This syncs local UI state to an
    // external signal (the route), which is exactly what effects are for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Keyboard behavior for the full-screen mobile menu: Escape closes it
  // and returns focus to the toggle button, and Tab/Shift+Tab loop
  // within the panel's own links instead of escaping into page content
  // sitting behind it (which `inert` on the closed panel, below, keeps
  // out of the tab order the rest of the time anyway).
  useEffect(() => {
    if (!open) return;
    const focusables = panelRef.current?.querySelectorAll<HTMLElement>("a[href]");
    focusables?.[0]?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Only the homepage and devotional pages open with a dark, full-bleed
  // photo directly under the header — everywhere else the page background
  // is already light ivory, where the original always-charcoal text was
  // already correct. Measured contrast of the default charcoal nav text
  // against a dark hero photo: ~1.1:1 (WCAG AA needs 4.5:1) — a real,
  // confirmed failure, not a false positive, since "transparent" header
  // text has no scrim of its own to fall back on there.
  const hasHero = pathname === "/" || pathname.startsWith("/devotional/");
  const overHero = hasHero && !scrolled && !open;

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-500 ${
        scrolled || open
          ? "bg-ivory/90 backdrop-blur-sm border-b border-charcoal/10"
          : overHero
            ? "bg-gradient-to-b from-near-black/55 to-transparent"
            : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-4 sm:px-8">
        <Link
          href="/"
          className={`font-serif text-[0.95rem] leading-tight tracking-wide transition-colors ${
            overHero ? "text-ivory" : "text-charcoal"
          }`}
          aria-label="The Word of the Day, home"
        >
          <span className="block">THE WORD</span>
          <span className="block">OF THE DAY</span>
        </Link>

        <nav
          aria-label="Primary"
          className={`hidden items-center gap-8 font-sans text-[0.72rem] font-medium tracking-[0.14em] transition-colors lg:flex ${
            overHero ? "text-ivory" : "text-charcoal"
          }`}
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="relative py-2 transition-colors hover:text-forest"
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
              {pathname === link.href && (
                <span className="absolute -bottom-0.5 left-0 right-0 h-px bg-gold" />
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <Link
            href="/devotionals"
            aria-label="Search devotionals"
            className={`hidden rounded-full p-2 transition-colors hover:text-forest sm:inline-flex ${
              overHero ? "text-ivory" : "text-charcoal"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
              <path d="M21 21l-4.3-4.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </Link>
          <Link
            href="/#receive-the-word"
            className={`hidden rounded-full border px-4 py-2 font-sans text-[0.68rem] font-semibold tracking-[0.14em] transition-colors hover:border-forest hover:text-forest md:inline-flex ${
              overHero ? "border-ivory/40 text-ivory" : "border-charcoal/30 text-charcoal"
            }`}
          >
            RECEIVE THE WORD
          </Link>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-9 w-9 flex-col items-center justify-center gap-[5px] lg:hidden"
          >
            <span
              className={`h-px w-5 transition-transform duration-300 ${overHero ? "bg-ivory" : "bg-charcoal"} ${open ? "translate-y-[3px] rotate-45" : ""}`}
            />
            <span
              className={`h-px w-5 transition-transform duration-300 ${overHero ? "bg-ivory" : "bg-charcoal"} ${open ? "-translate-y-[3px] -rotate-45" : ""}`}
            />
          </button>
        </div>
      </div>

      <div
        id="mobile-nav"
        ref={panelRef}
        inert={!open}
        className={`fixed inset-x-0 top-[64px] z-40 origin-top bg-ivory transition-[transform,opacity] duration-[400ms] ease-out lg:hidden ${
          open ? "opacity-100 scale-y-100" : "pointer-events-none opacity-0 scale-y-95"
        }`}
        style={{ height: open ? "calc(100vh - 64px)" : undefined }}
      >
        <nav aria-label="Mobile" className="flex h-full flex-col justify-between px-6 py-10">
          <ul className="space-y-6">
            {navLinks.map((link, i) => (
              <li key={link.href} style={{ transitionDelay: `${i * 40}ms` }}>
                <Link
                  href={link.href}
                  className="font-serif text-3xl text-charcoal transition-colors hover:text-forest"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/#receive-the-word"
            className="w-full rounded-full bg-forest px-6 py-4 text-center font-sans text-[0.72rem] font-semibold tracking-[0.16em] text-ivory"
          >
            RECEIVE THE WORD →
          </Link>
        </nav>
      </div>
    </header>
  );
}
