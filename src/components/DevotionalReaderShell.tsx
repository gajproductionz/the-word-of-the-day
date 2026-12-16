"use client";

import { useEffect, useState, type ReactNode } from "react";
import DevotionalReader, { type DevotionalReaderData } from "./DevotionalReader";
import type { ResolvedImage } from "@/content/types";

type FontScale = "sm" | "md" | "lg";

const PREFS_KEY = "wordoftheday_reader_prefs";

interface ReaderPrefs {
  fontScale: FontScale;
  dark: boolean;
}

function readPrefs(): ReaderPrefs {
  if (typeof window === "undefined") return { fontScale: "md", dark: false };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { fontScale: "md", dark: false };
    return { fontScale: "md", dark: false, ...JSON.parse(raw) };
  } catch {
    return { fontScale: "md", dark: false };
  }
}

function writePrefs(prefs: ReaderPrefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // localStorage unavailable — preference just won't persist.
  }
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 2.5v2.5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface DevotionalReaderShellProps {
  devotional: DevotionalReaderData;
  heroImage: ResolvedImage;
  /** Everything below the reader itself — actions, prev/next, related, back link. Hidden during Quiet Time. */
  extras: ReactNode;
}

/**
 * Owns the reader's personal preferences — font size, dark mode (both
 * persisted), and Quiet Time (deliberately not persisted; it's a mode
 * you step into for one reading, not a standing site setting). Dark
 * mode and font size are scoped to this component's own subtree via
 * data attributes (see globals.css) — nothing outside the reader
 * changes. Quiet Time is the one exception that must reach outside this
 * tree (Header/Footer/mobile nav live in the root layout), so it sets a
 * single data attribute on <html>, cleaned up on exit or unmount.
 */
export default function DevotionalReaderShell({ devotional, heroImage, extras }: DevotionalReaderShellProps) {
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [dark, setDark] = useState(false);
  const [quietTime, setQuietTime] = useState(false);

  useEffect(() => {
    // One-time read of client-only localStorage after mount, to avoid a
    // server/client hydration mismatch — same justified pattern used
    // throughout (DevotionalActions.tsx, useStreak.ts).
    const prefs = readPrefs();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFontScale(prefs.fontScale);
    setDark(prefs.dark);
  }, []);

  useEffect(() => {
    if (quietTime) {
      document.documentElement.dataset.quietTime = "true";
    } else {
      delete document.documentElement.dataset.quietTime;
    }
    return () => {
      delete document.documentElement.dataset.quietTime;
    };
  }, [quietTime]);

  useEffect(() => {
    if (!quietTime) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setQuietTime(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quietTime]);

  function updateFontScale(next: FontScale) {
    setFontScale(next);
    writePrefs({ fontScale: next, dark });
  }

  function toggleDark() {
    const next = !dark;
    setDark(next);
    writePrefs({ fontScale, dark: next });
  }

  const toolbar = (
    <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-charcoal/10 pb-6">
      <div className="flex items-center gap-1" role="group" aria-label="Text size">
        {(["sm", "md", "lg"] as const).map((size) => (
          <button
            key={size}
            type="button"
            onClick={() => updateFontScale(size)}
            aria-pressed={fontScale === size}
            aria-label={`${size === "sm" ? "Smaller" : size === "lg" ? "Larger" : "Default"} text size`}
            className={`flex h-8 w-8 items-center justify-center rounded-full font-serif transition-colors ${
              fontScale === size ? "bg-charcoal/10 text-charcoal" : "text-charcoal/65 hover:text-charcoal"
            } ${size === "sm" ? "text-xs" : size === "lg" ? "text-base" : "text-sm"}`}
          >
            A
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleDark}
          aria-pressed={dark}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-sans text-[0.65rem] font-semibold tracking-[0.1em] text-charcoal/60 transition-colors hover:text-charcoal"
        >
          {dark ? <SunIcon /> : <MoonIcon />}
          {dark ? "LIGHT" : "DARK"}
        </button>
        <button
          type="button"
          onClick={() => setQuietTime(true)}
          className="rounded-full border border-charcoal/20 px-4 py-1.5 font-sans text-[0.65rem] font-semibold tracking-[0.1em] text-charcoal/70 transition-colors hover:border-forest hover:text-forest"
        >
          QUIET TIME
        </button>
      </div>
    </div>
  );

  return (
    <div data-reader-theme={dark ? "dark" : undefined} data-font-scale={fontScale} className="bg-ivory text-charcoal">
      <DevotionalReader
        devotional={devotional}
        heroImage={heroImage}
        readerControls={!quietTime ? toolbar : undefined}
      />
      {!quietTime && extras}

      {quietTime && (
        <button
          type="button"
          onClick={() => setQuietTime(false)}
          className="fixed right-4 top-4 z-50 rounded-full border border-charcoal/20 bg-ivory/90 px-4 py-2 font-sans text-xs font-semibold tracking-[0.1em] text-charcoal shadow-sm backdrop-blur-sm transition-colors hover:border-forest hover:text-forest sm:right-6 sm:top-6"
        >
          ✕ EXIT QUIET TIME
        </button>
      )}
    </div>
  );
}
