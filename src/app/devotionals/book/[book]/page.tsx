import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bibleBooks, searchLibrary } from "@/content";
import { resolveImages } from "@/lib/resolveImage";
import LibraryPagination from "@/components/LibraryPagination";
import DevotionalCard from "@/components/DevotionalCard";
import RevealText from "@/components/RevealText";

interface PageProps {
  params: Promise<{ book: string }>;
  searchParams: Promise<{ page?: string }>;
}

function findBook(slug: string) {
  return bibleBooks.find((b) => b.toLowerCase().replace(/\s+/g, "-") === slug.toLowerCase());
}

// Paginated, so this is per-request rather than statically generated —
// see searchLibrary in src/content/index.ts.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { book: bookSlug } = await params;
  const book = findBook(bookSlug);
  if (!book) return {};
  return {
    title: `${book} Devotionals — King James Version`,
    description: `Daily devotionals rooted in the book of ${book} — Scripture, reflection, and prayer from The Word of the Day.`,
    alternates: { canonical: `/devotionals/book/${bookSlug}` },
  };
}

export default async function BookPage({ params, searchParams }: PageProps) {
  const { book: bookSlug } = await params;
  const book = findBook(bookSlug);
  if (!book) notFound();
  const sp = await searchParams;

  const { devotionals, total, page, totalPages } = await searchLibrary({
    book,
    page: sp.page ? Number(sp.page) : 1,
  });
  const withImages = await resolveImages(devotionals);

  return (
    <div className="px-5 py-20 sm:px-10 sm:py-28">
      <div className="mx-auto max-w-[1400px]">
        <p className="font-sans text-xs font-semibold tracking-[0.2em] text-gold-ink">BIBLE BOOK</p>
        <RevealText
          as="h1"
          text={book}
          className="mt-4 block font-serif text-5xl leading-[1.02] text-charcoal sm:text-6xl"
        />
        <p className="mt-4 max-w-xl font-sans text-base text-charcoal/70">
          Devotionals drawn from the book of {book}, King James Version.
        </p>

        <p className="mt-10 font-sans text-xs text-charcoal/60">
          {total} {total === 1 ? "devotional" : "devotionals"}
          {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}
        </p>

        {withImages.length === 0 ? (
          <div className="mt-6 rounded-sm border border-dashed border-charcoal/15 px-6 py-16 text-center">
            <p className="font-serif text-xl italic text-charcoal/60">
              No devotionals from {book} yet — check back soon, or explore the full library.
            </p>
            <Link
              href="/devotionals"
              className="mt-5 inline-flex rounded-full border border-charcoal/20 px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] text-charcoal hover:border-forest hover:text-forest"
            >
              BROWSE THE FULL LIBRARY
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {withImages.map((d, i) => (
              <DevotionalCard key={d.id} devotional={d} layout={i % 5 === 2 ? "text-only" : "image-top"} />
            ))}
          </div>
        )}

        <LibraryPagination page={page} totalPages={totalPages} searchParams={sp} basePath={`/devotionals/book/${bookSlug}`} />
      </div>
    </div>
  );
}
