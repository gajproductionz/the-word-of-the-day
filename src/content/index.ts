import { db } from "@/lib/db";
import type { Devotional, EmotionWord, SeriesMeta, Topic } from "./types";
import type {
  Devotional as PrismaDevotional,
  Topic as PrismaTopic,
  Series as PrismaSeries,
  Prisma,
} from "@prisma/client";

export * from "./types";
export { bibleBooks } from "./books";

type DevotionalRow = PrismaDevotional & { topics: PrismaTopic[]; series: PrismaSeries | null };

/**
 * Maps a database row onto the same `Devotional` shape every page and
 * component already consumes, so the DB migration required no changes
 * to the public site's pages — see src/content/README.md.
 */
function toDevotional(row: DevotionalRow): Devotional {
  return {
    id: row.id,
    slug: row.slug,
    date: row.date.toISOString().slice(0, 10),
    title: row.title,
    book: row.book,
    chapter: row.chapter,
    verseStart: row.verseStart,
    verseEnd: row.verseEnd ?? undefined,
    scriptureReference: row.scriptureReference,
    scriptureText: row.scriptureText,
    keyMessage: row.keyMessage,
    reflection: row.reflection as string[],
    reflectionQuestion: row.reflectionQuestion,
    prayer: row.prayer,
    topics: row.topics.map((t) => t.name) as Topic[],
    series: row.series?.slug,
    seriesDay: row.seriesDay ?? undefined,
    featuredImage: row.featuredImage,
    featuredImageAlt: row.featuredImageAlt,
    unsplashQuery: row.unsplashQuery ?? undefined,
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    published: row.status === "PUBLISHED",
    featured: row.featured,
    audioUrl: row.audioUrl ?? undefined,
    audioDuration: row.audioDuration ?? undefined,
    audioTranscript: (row.audioTranscript as string[] | null) ?? undefined,
  };
}

const include = { topics: true, series: true } as const;

/** Devotionals that are currently live on the public site (status PUBLISHED, date order). */
export async function getAllDevotionals(): Promise<Devotional[]> {
  const rows = await db.devotional.findMany({
    where: { status: "PUBLISHED" },
    include,
    orderBy: { date: "desc" },
  });
  return rows.map(toDevotional);
}

export async function getDevotionalBySlug(slug: string): Promise<Devotional | undefined> {
  const row = await db.devotional.findFirst({
    where: { slug, status: "PUBLISHED" },
    include,
  });
  return row ? toDevotional(row) : undefined;
}

export async function getTodaysWord(): Promise<Devotional> {
  const featured = await db.devotional.findFirst({
    where: { status: "PUBLISHED", featured: true },
    include,
    orderBy: { date: "desc" },
  });
  if (featured) return toDevotional(featured);

  const mostRecent = await db.devotional.findFirstOrThrow({
    where: { status: "PUBLISHED" },
    include,
    orderBy: { date: "desc" },
  });
  return toDevotional(mostRecent);
}

export async function getRecentDevotionals(excludeSlug?: string, limit = 3): Promise<Devotional[]> {
  const rows = await db.devotional.findMany({
    where: { status: "PUBLISHED", ...(excludeSlug ? { slug: { not: excludeSlug } } : {}) },
    include,
    orderBy: { date: "desc" },
    take: limit,
  });
  return rows.map(toDevotional);
}

export async function getDevotionalsByTopic(topic: string): Promise<Devotional[]> {
  const rows = await db.devotional.findMany({
    where: {
      status: "PUBLISHED",
      topics: { some: { name: { equals: topic } } },
    },
    include,
    orderBy: { date: "desc" },
  });
  return rows.map(toDevotional);
}

export async function getDevotionalsByBook(book: string): Promise<Devotional[]> {
  const rows = await db.devotional.findMany({
    where: { status: "PUBLISHED", book: { equals: book } },
    include,
    orderBy: { date: "desc" },
  });
  return rows.map(toDevotional);
}

export async function getDevotionalsBySeries(seriesSlug: string): Promise<Devotional[]> {
  const rows = await db.devotional.findMany({
    where: { status: "PUBLISHED", series: { slug: seriesSlug } },
    include,
    orderBy: { seriesDay: "asc" },
  });
  return rows.map(toDevotional);
}

export async function getSeriesMeta(slug: string): Promise<SeriesMeta | undefined> {
  const row = await db.series.findUnique({ where: { slug } });
  if (!row) return undefined;
  return { slug: row.slug, title: row.title, description: row.description, totalDays: row.totalDays };
}

export async function getAllSeries(): Promise<SeriesMeta[]> {
  const rows = await db.series.findMany({ where: { status: "PUBLISHED" }, orderBy: { createdAt: "asc" } });
  return rows.map((row) => ({
    slug: row.slug,
    title: row.title,
    description: row.description,
    totalDays: row.totalDays,
  }));
}

export async function getFeaturedSeries(): Promise<SeriesMeta | undefined> {
  const series = await getAllSeries();
  for (const s of series) {
    const days = await getDevotionalsBySeries(s.slug);
    if (days.length > 0) return s;
  }
  return undefined;
}

export async function getSeasonPick(): Promise<Devotional> {
  const preferred = await getDevotionalBySlug("the-waiting-is-not-wasted");
  if (preferred) return preferred;
  const recent = await getAllDevotionals();
  return recent[1] ?? recent[0];
}

export async function getEmotionBySlug(slug: string): Promise<EmotionWord | undefined> {
  const row = await db.needCategory.findUnique({ where: { slug } });
  if (!row) return undefined;
  const link = await db.needCategoryDevotional.findFirst({
    where: { needCategoryId: row.id },
    include: { devotional: true },
  });
  return {
    slug: row.slug,
    label: row.label,
    scriptureReference: row.scriptureReference,
    scriptureText: row.scriptureText,
    encouragement: row.encouragement,
    devotionalSlug: link?.devotional.slug ?? "",
    devotionalId: link?.devotional.id ?? "",
  };
}

/** All "I Need a Word" categories, each paired with one rotated-at-random linked devotional. */
export async function getEmotionWords(): Promise<EmotionWord[]> {
  const categories = await db.needCategory.findMany({
    include: { devotionals: { include: { devotional: true } } },
    orderBy: { createdAt: "asc" },
  });

  return categories.map((cat) => {
    const options = cat.devotionals.filter((link) => link.devotional.status === "PUBLISHED");
    const chosen = options[Math.floor(Math.random() * options.length)]?.devotional;
    return {
      slug: cat.slug,
      label: cat.label,
      scriptureReference: cat.scriptureReference,
      scriptureText: cat.scriptureText,
      encouragement: cat.encouragement,
      devotionalSlug: chosen?.slug ?? "",
      devotionalId: chosen?.id ?? "",
    };
  });
}

/**
 * The devotional published just before and just after this one, by
 * date — for the reader's Previous/Next navigation. "Previous" is
 * older (published before), "Next" is newer (published after), like
 * paging back and forward through a daily journal.
 */
export async function getAdjacentDevotionals(
  date: string,
  excludeSlug: string
): Promise<{ prev: Devotional | null; next: Devotional | null }> {
  const current = new Date(date);
  const [prevRow, nextRow] = await Promise.all([
    db.devotional.findFirst({
      where: { status: "PUBLISHED", date: { lt: current }, slug: { not: excludeSlug } },
      include,
      orderBy: { date: "desc" },
    }),
    db.devotional.findFirst({
      where: { status: "PUBLISHED", date: { gt: current }, slug: { not: excludeSlug } },
      include,
      orderBy: { date: "asc" },
    }),
  ]);
  return {
    prev: prevRow ? toDevotional(prevRow) : null,
    next: nextRow ? toDevotional(nextRow) : null,
  };
}

export async function getRelatedDevotional(
  topics: Topic[],
  excludeSlug: string
): Promise<Devotional | undefined> {
  const rows = await db.devotional.findMany({
    where: {
      status: "PUBLISHED",
      slug: { not: excludeSlug },
      topics: { some: { name: { in: topics } } },
    },
    include,
    orderBy: { date: "desc" },
    take: 1,
  });
  if (rows[0]) return toDevotional(rows[0]);

  const fallback = await db.devotional.findFirst({
    where: { status: "PUBLISHED", slug: { not: excludeSlug } },
    include,
    orderBy: { date: "desc" },
  });
  return fallback ? toDevotional(fallback) : undefined;
}

export interface LibrarySearchParams {
  /** Matches title, Scripture reference/text, key message, book, or topic. */
  query?: string;
  topic?: string;
  book?: string;
  series?: string;
  /** Narrows to a specific publication year, optionally a specific month (1-12) within it. */
  year?: number;
  month?: number;
  /** 1-indexed. */
  page?: number;
  pageSize?: number;
}

export interface LibrarySearchResult {
  devotionals: Devotional[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Server-side search/filter/pagination for the Devotional Library —
 * deliberately NOT "fetch everything and filter in the browser," since
 * that stops scaling the moment there are more than a few dozen
 * devotionals. Every filter and the page slice itself happen in the
 * database query.
 */
export async function searchLibrary(params: LibrarySearchParams): Promise<LibrarySearchResult> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = params.pageSize ?? 24;
  const q = params.query?.trim();

  const where: Prisma.DevotionalWhereInput = {
    status: "PUBLISHED",
    ...(params.topic ? { topics: { some: { name: params.topic } } } : {}),
    ...(params.book ? { book: params.book } : {}),
    ...(params.series ? { series: { slug: params.series } } : {}),
    ...(params.year
      ? {
          date: {
            gte: new Date(Date.UTC(params.year, (params.month ?? 1) - 1, 1)),
            lt: params.month
              ? new Date(Date.UTC(params.year, params.month, 1))
              : new Date(Date.UTC(params.year + 1, 0, 1)),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { scriptureReference: { contains: q, mode: "insensitive" } },
            { scriptureText: { contains: q, mode: "insensitive" } },
            { keyMessage: { contains: q, mode: "insensitive" } },
            { book: { contains: q, mode: "insensitive" } },
            { topics: { some: { name: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    db.devotional.findMany({
      where,
      include,
      orderBy: { date: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.devotional.count({ where }),
  ]);

  return {
    devotionals: rows.map(toDevotional),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

/** The ministry's configured timezone for scheduling and "today" labels. */
export async function getDefaultTimezone(): Promise<string> {
  const settings = await db.settings.upsert({ where: { id: "default" }, create: { id: "default" }, update: {} });
  return settings.defaultTimezone;
}

/**
 * Resolves a list of slugs (e.g. from a visitor's localStorage-backed
 * saved/history list — see src/lib/localJourney.ts) into minimal public
 * display data. Silently drops any slug that's unpublished or doesn't
 * exist, and never exposes anything beyond what's already public.
 */
export async function getDevotionalsBySlugs(slugs: string[]): Promise<Devotional[]> {
  if (slugs.length === 0) return [];
  const rows = await db.devotional.findMany({
    where: { slug: { in: slugs }, status: "PUBLISHED" },
    include,
  });
  const bySlug = new Map(rows.map((r) => [r.slug, toDevotional(r)]));
  // Preserve the caller's order (most-recent-first for history) rather
  // than whatever order the database happens to return.
  return slugs.map((s) => bySlug.get(s)).filter((d): d is Devotional => Boolean(d));
}

export interface CalendarEntry {
  slug: string;
  title: string;
  scriptureReference: string;
  day: number;
}

/** Published devotionals for one calendar month — the public Library's calendar archive. */
export async function getCalendarMonth(year: number, month: number): Promise<CalendarEntry[]> {
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0, 23, 59, 59));
  const rows = await db.devotional.findMany({
    where: { status: "PUBLISHED", date: { gte: monthStart, lte: monthEnd } },
    select: { slug: true, title: true, scriptureReference: true, date: true },
  });
  return rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    scriptureReference: r.scriptureReference,
    day: r.date.getUTCDate(),
  }));
}

export async function getAllTopics(): Promise<Topic[]> {
  const rows = await db.topic.findMany({ orderBy: { name: "asc" } });
  return rows.map((t) => t.name) as Topic[];
}
