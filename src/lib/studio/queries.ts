import { db } from "@/lib/db";
import type { DevotionalStatus } from "@prisma/client";

const fullInclude = {
  topics: true,
  series: true,
  notifications: true,
} as const;

/**
 * Studio's "what's the current Word" — distinct from the public site's
 * getTodaysWord() because it needs to surface scheduled/draft states too,
 * so the dashboard always shows something actionable.
 */
export async function getStudioFeaturedDevotional() {
  const published = await db.devotional.findFirst({
    where: { status: "PUBLISHED", featured: true },
    include: fullInclude,
    orderBy: { date: "desc" },
  });
  if (published) return { devotional: published, state: "published" as const };

  const mostRecent = await db.devotional.findFirst({
    where: { status: "PUBLISHED" },
    include: fullInclude,
    orderBy: { date: "desc" },
  });
  if (mostRecent) return { devotional: mostRecent, state: "published" as const };

  const nextScheduled = await db.devotional.findFirst({
    where: { status: "SCHEDULED" },
    include: fullInclude,
    orderBy: { publishAt: "asc" },
  });
  if (nextScheduled) return { devotional: nextScheduled, state: "scheduled" as const };

  return { devotional: null, state: "none" as const };
}

export async function getDevotionalEngagement(devotionalId: string) {
  const events = await db.analyticsEvent.groupBy({
    by: ["type"],
    where: { devotionalId },
    _count: { _all: true },
  });
  const countFor = (type: string) => events.find((e) => e.type === type)?._count._all ?? 0;

  return {
    views: countFor("PAGE_VIEW"),
    wordReceived: countFor("WORD_RECEIVED"),
    prayerInteractions: countFor("PRAYER_PRAYED") + countFor("PRAYER_SUBMITTED"),
    shares: countFor("SHARE"),
  };
}

export interface DevotionalListFilters {
  status?: DevotionalStatus;
  query?: string;
}

export async function listDevotionals(filters: DevotionalListFilters = {}) {
  return db.devotional.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.query
        ? {
            OR: [
              { title: { contains: filters.query } },
              { scriptureReference: { contains: filters.query } },
              { book: { contains: filters.query } },
            ],
          }
        : {}),
    },
    include: fullInclude,
    orderBy: { date: "desc" },
  });
}

export async function getDevotionalForEdit(id: string) {
  return db.devotional.findUnique({
    where: { id },
    include: fullInclude,
  });
}

/**
 * Site-wide traffic — every public page, not just devotional reads (see
 * getDevotionalEngagement above for that). Shared by the Studio Home
 * dashboard and the full Analytics page so both read the same numbers.
 */
export async function getTrafficSummary() {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setUTCHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);

  const uniqueSessions = (where: object) =>
    db.analyticsEvent
      .findMany({ where, select: { sessionId: true }, distinct: ["sessionId"] })
      .then((rows) => rows.length);

  const [readersToday, uniqueToday, readers7d, uniqueVisitors7d] = await Promise.all([
    db.analyticsEvent.count({ where: { type: "PAGE_VIEW", createdAt: { gte: startOfToday } } }),
    uniqueSessions({ type: "PAGE_VIEW", createdAt: { gte: startOfToday } }),
    db.analyticsEvent.count({ where: { type: "PAGE_VIEW", createdAt: { gte: sevenDaysAgo } } }),
    uniqueSessions({ type: "PAGE_VIEW", createdAt: { gte: sevenDaysAgo } }),
  ]);

  return { readersToday, uniqueToday, readers7d, uniqueVisitors7d };
}

export async function getDashboardCounts() {
  const [draft, scheduled, published, subscribers, newPrayers] = await Promise.all([
    db.devotional.count({ where: { status: "DRAFT" } }),
    db.devotional.count({ where: { status: "SCHEDULED" } }),
    db.devotional.count({ where: { status: "PUBLISHED" } }),
    db.subscriber.count({ where: { emailStatus: "SUBSCRIBED" } }),
    db.prayerRequest.count({ where: { status: "NEW" } }),
  ]);
  return { draft, scheduled, published, subscribers, newPrayers };
}
