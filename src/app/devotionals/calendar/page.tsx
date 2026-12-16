import type { Metadata } from "next";
import Link from "next/link";
import { getCalendarMonth } from "@/content";

export const metadata: Metadata = {
  title: "Calendar Archive",
  description: "Browse every published Word of the Day by the date it was published.",
  alternates: { canonical: "/devotionals/calendar" },
};

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ year?: string; month?: string }>;
}

const WEEKDAY_LABELS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export default async function CalendarArchivePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const now = new Date();
  const year = sp.year ? Number(sp.year) : now.getUTCFullYear();
  const month = sp.month ? Number(sp.month) : now.getUTCMonth() + 1; // 1-indexed

  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const firstWeekday = monthStart.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthLabel = monthStart.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

  const entries = await getCalendarMonth(year, month);
  const byDay = new Map<number, (typeof entries)[number]>();
  for (const e of entries) byDay.set(e.day, e);

  const prevMonth = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const nextMonth = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  // Don't let visitors page into months that haven't happened yet.
  const isCurrentOrFuture = year > now.getUTCFullYear() || (year === now.getUTCFullYear() && month >= now.getUTCMonth() + 1);

  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="px-5 py-20 sm:px-10 sm:py-28">
      <div className="mx-auto max-w-4xl">
        <p className="font-sans text-xs font-semibold tracking-[0.2em] text-gold-ink">CALENDAR ARCHIVE</p>
        <h1 className="mt-4 font-serif text-4xl leading-[1.05] text-charcoal sm:text-5xl">{monthLabel}</h1>

        <div className="mt-8 flex items-center justify-between">
          <Link
            href={`/devotionals/calendar?year=${prevMonth.year}&month=${prevMonth.month}`}
            className="rounded-full border border-charcoal/20 px-5 py-2.5 font-sans text-xs font-semibold tracking-[0.1em] text-charcoal transition-colors hover:border-forest hover:text-forest"
          >
            ← PREVIOUS MONTH
          </Link>
          <Link
            href="/devotionals"
            className="font-sans text-xs font-semibold tracking-[0.1em] text-charcoal/60 hover:text-forest"
          >
            SEARCH &amp; FILTER INSTEAD →
          </Link>
          {!isCurrentOrFuture ? (
            <Link
              href={`/devotionals/calendar?year=${nextMonth.year}&month=${nextMonth.month}`}
              className="rounded-full border border-charcoal/20 px-5 py-2.5 font-sans text-xs font-semibold tracking-[0.1em] text-charcoal transition-colors hover:border-forest hover:text-forest"
            >
              NEXT MONTH →
            </Link>
          ) : (
            <span className="px-5 py-2.5 font-sans text-xs font-semibold tracking-[0.1em] text-charcoal/20">
              NEXT MONTH →
            </span>
          )}
        </div>

        <div className="mt-8 grid grid-cols-7 gap-px overflow-hidden rounded-sm border border-charcoal/10 bg-charcoal/10">
          {WEEKDAY_LABELS.map((label) => (
            <div
              key={label}
              className="bg-ivory-deep px-2 py-2 text-center font-sans text-[0.6rem] font-semibold tracking-[0.05em] text-charcoal/50"
            >
              {label}
            </div>
          ))}
          {cells.map((day, i) => {
            if (day === null) return <div key={i} className="min-h-[90px] bg-ivory/50 sm:min-h-[110px]" />;
            const entry = byDay.get(day);
            return (
              <div key={i} className="min-h-[90px] bg-ivory p-2 sm:min-h-[110px]">
                <p className="font-sans text-xs text-charcoal/40">{day}</p>
                {entry ? (
                  <Link
                    href={`/devotional/${entry.slug}`}
                    className="group mt-1 block"
                    title={`${entry.title} — ${entry.scriptureReference}`}
                  >
                    <span className="line-clamp-2 font-serif text-xs leading-snug text-charcoal transition-colors group-hover:text-forest sm:text-sm">
                      {entry.title}
                    </span>
                    <span className="mt-0.5 hidden font-sans text-[0.6rem] text-charcoal/50 sm:block">
                      {entry.scriptureReference}
                    </span>
                  </Link>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
