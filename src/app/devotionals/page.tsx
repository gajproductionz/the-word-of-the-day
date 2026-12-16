import type { Metadata } from "next";
import { searchLibrary, getAllTopics, getAllSeries, bibleBooks } from "@/content";
import { resolveImages } from "@/lib/resolveImage";
import LibraryFilters from "@/components/LibraryFilters";
import LibraryPagination from "@/components/LibraryPagination";
import DevotionalCard from "@/components/DevotionalCard";
import RevealText from "@/components/RevealText";

export const metadata: Metadata = {
  title: "Find Your Word — Devotional Library",
  description:
    "Search and browse every Word of the Day devotional by topic, Scripture, series, or date.",
  alternates: { canonical: "/devotionals" },
};

// Reads searchParams, so this is inherently per-request — no revalidate window applies.
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    topic?: string;
    book?: string;
    series?: string;
    year?: string;
    month?: string;
    page?: string;
  }>;
}

export default async function DevotionalsPage({ searchParams }: PageProps) {
  const sp = await searchParams;

  const [{ devotionals, total, page, totalPages }, allTopics, allSeries] = await Promise.all([
    searchLibrary({
      query: sp.q,
      topic: sp.topic,
      book: sp.book,
      series: sp.series,
      year: sp.year ? Number(sp.year) : undefined,
      month: sp.month ? Number(sp.month) : undefined,
      page: sp.page ? Number(sp.page) : 1,
    }),
    getAllTopics(),
    getAllSeries(),
  ]);
  const withImages = await resolveImages(devotionals);

  const hasActiveFilters = Boolean(sp.q || sp.topic || sp.book || sp.series || sp.year);

  return (
    <div className="px-5 py-20 sm:px-10 sm:py-28">
      <div className="mx-auto max-w-[1400px]">
        <p className="font-sans text-xs font-semibold tracking-[0.2em] text-gold-ink">DEVOTIONAL LIBRARY</p>
        <h1 className="mt-4 font-serif text-5xl leading-[1.02] text-charcoal sm:text-6xl lg:text-7xl">
          <RevealText as="span" text="FIND YOUR" className="block" />
          <RevealText as="span" text="WORD." className="block" />
        </h1>

        <div className="mt-14">
          <LibraryFilters topics={allTopics} books={[...bibleBooks]} series={allSeries} />
        </div>

        <p className="mt-10 font-sans text-xs text-charcoal/60">
          {total} {total === 1 ? "devotional" : "devotionals"}
          {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}
        </p>

        {withImages.length === 0 ? (
          <div className="mt-6 rounded-sm border border-dashed border-charcoal/15 px-6 py-16 text-center">
            <p className="font-serif text-xl italic text-charcoal/60">
              {hasActiveFilters
                ? "No devotionals match these filters yet."
                : "No devotionals published yet — check back soon."}
            </p>
            {hasActiveFilters && (
              <a
                href="/devotionals"
                className="mt-5 inline-flex rounded-full border border-charcoal/20 px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] text-charcoal hover:border-forest hover:text-forest"
              >
                CLEAR ALL FILTERS
              </a>
            )}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {withImages.map((d, i) => (
              <DevotionalCard key={d.id} devotional={d} layout={i % 5 === 2 ? "text-only" : "image-top"} />
            ))}
          </div>
        )}

        <LibraryPagination page={page} totalPages={totalPages} searchParams={sp} />
      </div>
    </div>
  );
}
