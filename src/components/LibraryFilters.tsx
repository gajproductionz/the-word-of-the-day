"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import Link from "next/link";
import type { Topic } from "@/content/types";
import type { SeriesMeta } from "@/content/types";

interface LibraryFiltersProps {
  topics: Topic[];
  books: string[];
  series: SeriesMeta[];
}

/**
 * Drives the Library's search and filters via the URL (?q=&topic=&book=&series=)
 * rather than filtering an in-memory array — the actual filtering happens
 * server-side in searchLibrary (src/content/index.ts), so this scales to
 * however many devotionals eventually exist. Changing any filter resets
 * to page 1, since the result set (and therefore page count) changes.
 */
export default function LibraryFilters({ topics, books, series }: LibraryFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  const activeTopic = searchParams.get("topic") ?? "";
  const activeBook = searchParams.get("book") ?? "";
  const activeSeries = searchParams.get("series") ?? "";
  const hasActiveFilters = Boolean(
    searchParams.get("q") || activeTopic || activeBook || activeSeries || searchParams.get("year")
  );

  function navigate(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("page"); // any filter change invalidates the current page number
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate({ q: query.trim() || null });
  }

  return (
    <div className={isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <form onSubmit={handleSearchSubmit} className="relative max-w-xl" role="search">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Scripture, topics, or devotionals…"
          aria-label="Search devotionals"
          className="w-full rounded-full border border-charcoal/20 bg-white/60 px-6 py-4 font-sans text-sm text-charcoal placeholder:text-charcoal/40 outline-none transition-colors focus:border-forest"
        />
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <span className="font-sans text-[0.68rem] font-semibold tracking-[0.14em] text-charcoal/60">TOPIC</span>
        <button
          type="button"
          onClick={() => navigate({ topic: null })}
          className={`rounded-full border px-4 py-1.5 font-sans text-xs transition-colors ${
            activeTopic === "" ? "border-forest bg-forest text-ivory" : "border-charcoal/20 text-charcoal/70 hover:border-forest"
          }`}
        >
          All
        </button>
        {topics.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => navigate({ topic: activeTopic === t ? null : t })}
            className={`rounded-full border px-4 py-1.5 font-sans text-xs transition-colors ${
              activeTopic === t ? "border-forest bg-forest text-ivory" : "border-charcoal/20 text-charcoal/70 hover:border-forest"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-3">
          <span className="font-sans text-[0.68rem] font-semibold tracking-[0.14em] text-charcoal/60">BOOK</span>
          <label className="sr-only" htmlFor="book-filter">
            Filter by Bible book
          </label>
          <select
            id="book-filter"
            value={activeBook}
            onChange={(e) => navigate({ book: e.target.value || null })}
            className="rounded-full border border-charcoal/20 bg-white/60 px-4 py-1.5 font-sans text-xs text-charcoal outline-none focus:border-forest"
          >
            <option value="">All books</option>
            {books.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        {series.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="font-sans text-[0.68rem] font-semibold tracking-[0.14em] text-charcoal/60">SERIES</span>
            <label className="sr-only" htmlFor="series-filter">
              Filter by devotional series
            </label>
            <select
              id="series-filter"
              value={activeSeries}
              onChange={(e) => navigate({ series: e.target.value || null })}
              className="rounded-full border border-charcoal/20 bg-white/60 px-4 py-1.5 font-sans text-xs text-charcoal outline-none focus:border-forest"
            >
              <option value="">All series</option>
              {series.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <Link
          href="/devotionals/calendar"
          className="font-sans text-xs font-semibold tracking-[0.1em] text-charcoal/60 underline-offset-4 hover:text-forest hover:underline"
        >
          BROWSE BY DATE (CALENDAR) →
        </Link>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              router.push(pathname);
            }}
            className="font-sans text-xs font-medium text-charcoal/50 underline-offset-4 hover:text-charcoal hover:underline"
          >
            CLEAR ALL FILTERS
          </button>
        )}
      </div>
    </div>
  );
}
