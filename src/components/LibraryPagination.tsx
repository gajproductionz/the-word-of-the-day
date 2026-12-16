import Link from "next/link";

interface LibraryPaginationProps {
  page: number;
  totalPages: number;
  /** The current URL's query params, so page links preserve every active filter. */
  searchParams: Record<string, string | undefined>;
  /** Defaults to /devotionals — pass the dedicated topic/book page's own path so pagination stays on it. */
  basePath?: string;
}

function hrefForPage(
  basePath: string,
  searchParams: Record<string, string | undefined>,
  page: number
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (value && key !== "page") params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export default function LibraryPagination({
  page,
  totalPages,
  searchParams,
  basePath = "/devotionals",
}: LibraryPaginationProps) {
  if (totalPages <= 1) return null;

  // A handful of page numbers centered on the current one, not every
  // page — keeps this readable even with hundreds of pages.
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, start + 4);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <nav aria-label="Devotional library pages" className="mt-16 flex items-center justify-center gap-2">
      {page > 1 && (
        <Link
          href={hrefForPage(basePath, searchParams, page - 1)}
          className="rounded-full border border-charcoal/20 px-4 py-2 font-sans text-xs font-semibold text-charcoal transition-colors hover:border-forest hover:text-forest"
        >
          ← PREV
        </Link>
      )}
      {start > 1 && <span className="px-1 font-sans text-xs text-charcoal/40">…</span>}
      {pages.map((p) => (
        <Link
          key={p}
          href={hrefForPage(basePath, searchParams, p)}
          aria-current={p === page ? "page" : undefined}
          className={`flex h-9 w-9 items-center justify-center rounded-full font-sans text-xs font-semibold transition-colors ${
            p === page ? "bg-forest text-ivory" : "text-charcoal/60 hover:bg-charcoal/5"
          }`}
        >
          {p}
        </Link>
      ))}
      {end < totalPages && <span className="px-1 font-sans text-xs text-charcoal/40">…</span>}
      {page < totalPages && (
        <Link
          href={hrefForPage(basePath, searchParams, page + 1)}
          className="rounded-full border border-charcoal/20 px-4 py-2 font-sans text-xs font-semibold text-charcoal transition-colors hover:border-forest hover:text-forest"
        >
          NEXT →
        </Link>
      )}
    </nav>
  );
}
