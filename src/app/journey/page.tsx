"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useStreak, streakMilestones } from "@/lib/useStreak";
import { getSavedSlugs, getHistory } from "@/lib/localJourney";
import { formatShortDate } from "@/lib/date";

interface DevotionalSummary {
  slug: string;
  title: string;
  scriptureReference: string;
  date: string;
}

function WordRow({ d }: { d: DevotionalSummary }) {
  return (
    <Link
      href={`/devotional/${d.slug}`}
      className="flex items-center justify-between gap-4 border-b border-charcoal/10 py-4 transition-colors hover:text-forest"
    >
      <div>
        <p className="font-serif text-lg text-charcoal">{d.title}</p>
        <p className="mt-0.5 font-sans text-xs text-charcoal/65">{d.scriptureReference}</p>
      </div>
      <span className="shrink-0 font-sans text-xs text-charcoal/65">{formatShortDate(d.date)}</span>
    </Link>
  );
}

function ComingSoon({ label }: { label: string }) {
  return (
    <div className="rounded-sm border border-dashed border-charcoal/15 px-5 py-6 text-center">
      <p className="font-sans text-xs tracking-[0.1em] text-charcoal/65">{label.toUpperCase()} — COMING SOON</p>
    </div>
  );
}

export default function JourneyPage() {
  const { streak, hydrated } = useStreak();
  const [saved, setSaved] = useState<DevotionalSummary[]>([]);
  const [history, setHistory] = useState<DevotionalSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedSlugs = getSavedSlugs();
    const historySlugs = getHistory().map((h) => h.slug);
    const allSlugs = Array.from(new Set([...savedSlugs, ...historySlugs]));

    if (allSlugs.length === 0) {
      // One-time read of client-only localStorage after mount, same
      // justified pattern as DevotionalActions.tsx's save-state read.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }

    fetch(`/api/devotionals/by-slugs?slugs=${encodeURIComponent(allSlugs.join(","))}`)
      .then((res) => res.json())
      .then((data: { devotionals: DevotionalSummary[] }) => {
        const bySlug = new Map(data.devotionals.map((d) => [d.slug, d]));
        setSaved(savedSlugs.map((s) => bySlug.get(s)).filter((d): d is DevotionalSummary => Boolean(d)));
        setHistory(historySlugs.map((s) => bySlug.get(s)).filter((d): d is DevotionalSummary => Boolean(d)).slice(0, 10));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-10 sm:py-24">
      <p className="font-sans text-xs font-semibold tracking-[0.2em] text-gold-ink">MY JOURNEY</p>
      <h1 className="mt-4 font-serif text-4xl leading-[1.05] text-charcoal sm:text-5xl">
        A quiet record of your time in the Word.
      </h1>
      <p className="mt-4 max-w-xl font-serif text-lg italic text-charcoal/70">
        Kept privately on this device — no account required. There&apos;s no streak to break here, just a
        record of mornings you showed up.
      </p>

      <section className="mt-12 rounded-sm border border-charcoal/10 bg-ivory-deep/60 px-6 py-7 sm:px-8">
        <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">DAYS IN THE WORD</p>
        <p className="mt-2 font-serif text-5xl text-charcoal">{hydrated ? streak : "—"}</p>
        <p className="mt-2 font-sans text-sm text-charcoal/60">
          {streak > 0
            ? "Consecutive mornings you've intentionally received a Word."
            : "Tap “I Received This Word” on any devotional to start counting."}
        </p>
        {hydrated && streak > 0 && (
          <p className="mt-3 font-sans text-xs text-charcoal/65">
            {(() => {
              const next = streakMilestones.find((m) => m.days > streak);
              return next
                ? `${next.days - streak} day${next.days - streak === 1 ? "" : "s"} to "${next.label}"`
                : "You've reached every milestone — keep going.";
            })()}
          </p>
        )}
      </section>

      <section className="mt-12">
        <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">SAVED DEVOTIONALS</p>
        <div className="mt-4">
          {loading ? (
            <p className="font-sans text-sm italic text-charcoal/65">Loading…</p>
          ) : saved.length === 0 ? (
            <div className="rounded-sm border border-dashed border-charcoal/15 px-5 py-8 text-center">
              <p className="font-serif text-lg italic text-charcoal/65">
                Nothing saved yet — look for the SAVE button on any Word.
              </p>
              <Link
                href="/devotionals"
                className="mt-4 inline-flex rounded-full bg-forest px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] text-ivory hover:bg-forest-light"
              >
                BROWSE THE LIBRARY →
              </Link>
            </div>
          ) : (
            saved.map((d) => <WordRow key={d.slug} d={d} />)
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section className="mt-12">
          <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">RECENTLY READ</p>
          <div className="mt-4">
            {history.map((d) => (
              <WordRow key={d.slug} d={d} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        <ComingSoon label="Devotional Journal" />
        <ComingSoon label="Private Prayer List" />
        <ComingSoon label="Series Progress" />
        <ComingSoon label="Reminder Preferences" />
      </section>
    </div>
  );
}
