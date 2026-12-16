"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useStreak, streakMilestones } from "@/lib/useStreak";
import { isSaved, toggleSaved, recordVisit } from "@/lib/localJourney";
import ShareBar from "./ShareBar";

interface DevotionalActionsProps {
  devotionalId: string;
  slug: string;
  title: string;
}

function trackEvent(type: string, devotionalId: string, metadata?: Record<string, unknown>) {
  fetch("/api/analytics/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, devotionalId, metadata }),
    keepalive: true,
  }).catch(() => {});
}

export default function DevotionalActions({ devotionalId, slug, title }: DevotionalActionsProps) {
  const { streak, receivedToday, receiveToday, hydrated } = useStreak();
  const [saved, setSaved] = useState(false);

  function handleReceive() {
    receiveToday();
    trackEvent("WORD_RECEIVED", devotionalId);
  }

  useEffect(() => {
    // One-time read of client-only localStorage after mount, to avoid a
    // server/client hydration mismatch — not syncing to an external store.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(isSaved(slug));
    recordVisit(slug);
  }, [slug]);

  function toggleSave() {
    setSaved(toggleSaved(slug));
  }

  const nextMilestone = streakMilestones.find((m) => m.days > streak);

  return (
    <div className="space-y-8 border-t border-charcoal/10 pt-10">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={handleReceive}
          disabled={receivedToday}
          className={`rounded-full px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] transition-colors disabled:cursor-default ${
            receivedToday
              ? "bg-forest/10 text-forest"
              : "bg-forest text-ivory hover:bg-forest-light"
          }`}
        >
          {receivedToday ? "✓ YOU RECEIVED THIS WORD" : "I RECEIVED THIS WORD"}
        </button>

        <button
          type="button"
          onClick={toggleSave}
          aria-pressed={saved}
          className={`rounded-full border px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] transition-colors ${
            saved ? "border-gold bg-gold/10 text-gold-ink" : "border-charcoal/20 text-charcoal hover:border-forest hover:text-forest"
          }`}
        >
          {saved ? "SAVED" : "SAVE"}
        </button>

        <Link
          href="/prayer"
          className="rounded-full border border-charcoal/20 px-6 py-3 font-sans text-xs font-semibold tracking-[0.14em] text-charcoal transition-colors hover:border-forest hover:text-forest"
        >
          PRAY
        </Link>
      </div>

      {hydrated && receivedToday && streak > 0 && (
        <div className="animate-fade-up rounded-sm border border-gold/30 bg-gold/5 px-6 py-5">
          <p className="font-serif text-2xl text-charcoal">🔥 {streak} DAY{streak === 1 ? "" : "S"} STREAK</p>
          <p className="mt-1 font-sans text-sm text-charcoal/60">
            You&apos;ve spent {streak} consecutive day{streak === 1 ? "" : "s"} intentionally starting your day in the Word.
          </p>
          {nextMilestone && (
            <p className="mt-2 font-sans text-xs tracking-wide text-charcoal/60">
              Next milestone: {nextMilestone.days - streak} day{nextMilestone.days - streak === 1 ? "" : "s"} to &ldquo;{nextMilestone.label}&rdquo;
            </p>
          )}
        </div>
      )}

      <div>
        <p className="mb-3 font-sans text-xs font-medium tracking-[0.14em] text-charcoal/60">SHARE THIS WORD</p>
        <div className="flex flex-wrap items-center gap-3">
          <ShareBar title={title} url={`/devotional/${slug}`} devotionalId={devotionalId} />
          <a
            href={`/devotional/${slug}/verse-image`}
            download={`${slug}-verse.png`}
            onClick={() => trackEvent("SHARE", devotionalId, { channel: "verse_image" })}
            className="rounded-full border border-charcoal/20 px-4 py-2 font-sans text-xs font-medium tracking-wide text-charcoal transition-colors hover:border-forest hover:text-forest"
          >
            DOWNLOAD VERSE IMAGE
          </a>
        </div>
      </div>
    </div>
  );
}
