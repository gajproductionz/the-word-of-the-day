"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { EmotionWord } from "@/content/types";
import { isSaved, toggleSaved } from "@/lib/localJourney";
import { SITE_URL } from "@/lib/site";
import RevealText from "./RevealText";

interface NeedAWordExperienceProps {
  emotions: EmotionWord[];
}

function trackShare(devotionalId: string, channel: string) {
  if (!devotionalId) return;
  fetch("/api/analytics/event", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "SHARE", devotionalId, metadata: { channel, source: "need-a-word" } }),
    keepalive: true,
  }).catch(() => {});
}

export default function NeedAWordExperience({ emotions }: NeedAWordExperienceProps) {
  const [selected, setSelected] = useState<EmotionWord | null>(null);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [shareState, setShareState] = useState<"idle" | "copied">("idle");

  useEffect(() => {
    // One-time read of client-only localStorage after mount, to avoid a
    // server/client hydration mismatch — same pattern as DevotionalActions.tsx.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(selected ? isSaved(selected.devotionalSlug) : false);
    setShareState("idle");
  }, [selected]);

  function pick(e: EmotionWord) {
    setSelected(e);
    setExcluded([e.slug]);
    fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "NEED_A_WORD_SELECTED",
        metadata: { need: e.slug, devotionalSlug: e.devotionalSlug },
      }),
      keepalive: true,
    }).catch(() => {});
  }

  function another() {
    if (!selected) return;
    const pool = emotions.filter((e) => !excluded.includes(e.slug));
    const next = pool[Math.floor(Math.random() * pool.length)] ?? selected;
    setSelected(next);
    setExcluded((prev) => [...prev, next.slug]);
  }

  function handleSave() {
    if (!selected) return;
    setSaved(toggleSaved(selected.devotionalSlug));
  }

  async function handleShare() {
    if (!selected) return;
    const url = new URL(`/devotional/${selected.devotionalSlug}`, SITE_URL).toString();
    const title = `${selected.scriptureReference} — The Word of the Day`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        trackShare(selected.devotionalId, "native");
      } catch {
        // visitor cancelled — no-op
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareState("copied");
      trackShare(selected.devotionalId, "copy_link");
      setTimeout(() => setShareState("idle"), 2000);
    } catch {
      // clipboard unavailable — no-op
    }
  }

  if (selected) {
    return (
      <div key={selected.slug} className="animate-fade-up">
        <p className="font-sans text-xs font-semibold tracking-[0.2em] text-gold-ink">
          HERE&apos;S A WORD FOR YOU.
        </p>
        <p className="mt-6 font-sans text-sm font-medium tracking-[0.1em] text-charcoal/60">
          {selected.scriptureReference} — KJV
        </p>
        <RevealText
          as="blockquote"
          text={`“${selected.scriptureText}”`}
          stagger={20}
          className="mt-4 block max-w-2xl border-l-2 border-gold/50 pl-6 font-serif text-2xl italic leading-relaxed text-charcoal sm:text-3xl"
        />
        <p className="mt-8 max-w-xl font-serif text-xl leading-relaxed text-charcoal/80">
          {selected.encouragement}
        </p>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href={`/devotional/${selected.devotionalSlug}`}
            className="rounded-full bg-forest px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.14em] text-ivory transition-colors hover:bg-forest-light"
          >
            READ THIS WORD →
          </Link>
          <button
            type="button"
            onClick={another}
            className="rounded-full border border-charcoal/20 px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.14em] text-charcoal transition-colors hover:border-forest hover:text-forest"
          >
            GIVE ME ANOTHER WORD
          </button>
          <button
            type="button"
            onClick={handleSave}
            aria-pressed={saved}
            className={`rounded-full border px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.14em] transition-colors ${
              saved
                ? "border-gold bg-gold/10 text-gold-ink"
                : "border-charcoal/20 text-charcoal hover:border-forest hover:text-forest"
            }`}
          >
            {saved ? "SAVED" : "SAVE THIS WORD"}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="rounded-full border border-charcoal/20 px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.14em] text-charcoal transition-colors hover:border-forest hover:text-forest"
          >
            {shareState === "copied" ? "LINK COPIED" : "SHARE THIS WORD"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-5 sm:gap-x-7 sm:gap-y-6">
      {emotions.map((e, i) => (
        <button
          key={e.slug}
          type="button"
          onClick={() => pick(e)}
          className="group font-serif text-charcoal transition-colors hover:text-forest"
          style={{ fontSize: `${1.15 + (i % 4) * 0.28}rem` }}
        >
          <span className="border-b border-transparent pb-0.5 italic transition-colors group-hover:border-forest">
            {e.label}
          </span>
        </button>
      ))}
    </div>
  );
}
