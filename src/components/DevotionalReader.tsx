import type { ReactNode } from "react";
import { formatLongDate } from "@/lib/date";
import { estimateReadingTime } from "@/lib/readingTime";
import type { ResolvedImage } from "@/content/types";
import DevotionalImage from "./DevotionalImage";
import ReadingProgress from "./ReadingProgress";
import AudioPlayer from "./AudioPlayer";
import Reveal from "./Reveal";
import RevealText from "./RevealText";

export interface DevotionalReaderData {
  title: string;
  /** ISO date string. */
  date: string;
  scriptureReference: string;
  scriptureText: string;
  keyMessage: string;
  reflection: string[];
  reflectionQuestion: string;
  prayer: string;
  /** Absent for every devotional until a real recording exists — the player only renders when this is set. */
  audioUrl?: string;
  audioDuration?: number;
  audioTranscript?: string[];
}

interface DevotionalReaderProps {
  devotional: DevotionalReaderData;
  heroImage: ResolvedImage;
  /** Off in Studio's live preview — there's nothing real to save/share yet. */
  showReadingProgress?: boolean;
  /** The reader-preferences toolbar (font size / dark mode / Quiet Time) — see DevotionalReaderShell.tsx. Absent in Studio's preview. */
  readerControls?: ReactNode;
}

/**
 * The actual public devotional reading experience — header image through
 * the closing prayer. Used by both /devotional/[slug] (the real public
 * page) and Studio's live preview, so "what readers will see" is never a
 * reimplementation that can drift from the real thing.
 */
export default function DevotionalReader({
  devotional: d,
  heroImage,
  showReadingProgress = true,
  readerControls,
}: DevotionalReaderProps) {
  const minutes = estimateReadingTime(d.scriptureText, d.keyMessage, d.reflection, d.reflectionQuestion, d.prayer);

  return (
    <article>
      {showReadingProgress && <ReadingProgress />}

      <header className="relative">
        <DevotionalImage image={heroImage} className="h-[52vh] min-h-[380px] w-full" priority>
          <div className="absolute inset-0 bg-gradient-to-t from-near-black/75 via-near-black/15 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 px-5 pb-12 sm:px-10 sm:pb-16">
            <div className="mx-auto max-w-3xl">
              <p className="font-sans text-xs font-semibold tracking-[0.18em] text-ivory/80">
                {d.date ? formatLongDate(d.date) : ""}
                {d.date ? " · " : ""}
                {minutes} MIN READ
              </p>
              <RevealText
                as="h1"
                text={d.title || "Untitled Word"}
                stagger={45}
                className="mt-3 block font-serif text-4xl leading-[1.05] text-ivory sm:text-5xl lg:text-6xl"
              />
              <p className="mt-4 font-sans text-sm font-medium tracking-[0.1em] text-gold-soft">
                {d.scriptureReference ? `${d.scriptureReference} — KJV` : ""}
              </p>
            </div>
          </div>
        </DevotionalImage>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
        {readerControls}

        {d.audioUrl && (
          <div className="mb-10">
            <AudioPlayer src={d.audioUrl} duration={d.audioDuration} transcript={d.audioTranscript} />
          </div>
        )}

        {d.scriptureText && (
          <RevealText
            as="blockquote"
            text={`“${d.scriptureText}”`}
            stagger={20}
            className="block border-l-2 border-gold/50 pl-6 font-serif italic leading-relaxed text-charcoal/90"
            style={{ fontSize: "calc(clamp(1.5rem, 1.3rem + 1vw, 1.875rem) * var(--reader-scale, 1))" }}
          />
        )}

        {d.keyMessage && (
          <Reveal delay={0.1}>
            <div className="mt-10">
              <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">
                KEY MESSAGE
              </p>
              <p
                className="mt-3 font-serif leading-snug text-forest"
                style={{ fontSize: "calc(clamp(1.5rem, 1.3rem + 1vw, 1.875rem) * var(--reader-scale, 1))" }}
              >
                {d.keyMessage}
              </p>
            </div>
          </Reveal>
        )}

        {d.reflection.length > 0 && (
          <div className="mt-14 space-y-6">
            <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">
              REFLECTION
            </p>
            {d.reflection.map((paragraph, i) => (
              <Reveal key={i} delay={i * 0.05}>
                <p
                  className={`font-serif leading-[1.75] text-charcoal/90 ${i === 0 ? "drop-cap" : ""}`}
                  style={{ fontSize: "calc(clamp(1.125rem, 1.05rem + 0.4vw, 1.25rem) * var(--reader-scale, 1))" }}
                >
                  {paragraph}
                </p>
              </Reveal>
            ))}
          </div>
        )}

        {d.reflectionQuestion && (
          <Reveal>
            <div className="mt-14 rounded-sm bg-ivory-deep px-6 py-8 sm:px-10 sm:py-10">
              <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">
                TODAY&apos;S QUESTION
              </p>
              <p
                className="mt-3 font-serif italic leading-snug text-charcoal"
                style={{ fontSize: "calc(clamp(1.25rem, 1.1rem + 0.8vw, 1.5rem) * var(--reader-scale, 1))" }}
              >
                {d.reflectionQuestion}
              </p>
            </div>
          </Reveal>
        )}

        {d.prayer && (
          <Reveal>
            <div className="mt-14">
              <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">
                PRAYER
              </p>
              <p
                className="mt-4 font-serif italic leading-[1.8] text-charcoal/90"
                style={{ fontSize: "calc(clamp(1.125rem, 1.05rem + 0.4vw, 1.25rem) * var(--reader-scale, 1))" }}
              >
                {d.prayer}
              </p>
              <p className="mt-8 font-serif text-lg text-charcoal">
                Amen.
                <br />
                <span className="text-base text-charcoal/60">— TheWordofTheDay</span>
              </p>
            </div>
          </Reveal>
        )}
      </div>
    </article>
  );
}
