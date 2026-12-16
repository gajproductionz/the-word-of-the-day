"use client";

/**
 * A visitor's personal "My Journey" data — saved Words and reading
 * history — kept entirely in localStorage. No account is required; this
 * is designed so a future account-based sync can read/write the same
 * shapes without visitors losing anything already stored locally.
 *
 * `wordoftheday_saved` already existed (src/components/DevotionalActions.tsx's
 * save button) — kept as-is here so saved Words aren't lost for anyone
 * who already used it.
 */
const SAVED_KEY = "wordoftheday_saved";
const HISTORY_KEY = "wordoftheday_history";
const HISTORY_LIMIT = 50;

export interface HistoryEntry {
  slug: string;
  visitedAt: string;
}

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // localStorage unavailable (private mode, quota, etc.) — just won't persist.
  }
}

export function getSavedSlugs(): string[] {
  return readJSON<string[]>(SAVED_KEY, []);
}

export function isSaved(slug: string): boolean {
  return getSavedSlugs().includes(slug);
}

export function toggleSaved(slug: string): boolean {
  const current = getSavedSlugs();
  const next = current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug];
  writeJSON(SAVED_KEY, next);
  return next.includes(slug);
}

export function getHistory(): HistoryEntry[] {
  return readJSON<HistoryEntry[]>(HISTORY_KEY, []);
}

/** Records a visit to a devotional — one entry per slug, timestamp refreshed, most-recent first, capped. */
export function recordVisit(slug: string): void {
  const current = getHistory().filter((h) => h.slug !== slug);
  const next = [{ slug, visitedAt: new Date().toISOString() }, ...current].slice(0, HISTORY_LIMIT);
  writeJSON(HISTORY_KEY, next);
}
