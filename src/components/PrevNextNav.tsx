import Link from "next/link";

interface AdjacentSummary {
  slug: string;
  title: string;
  scriptureReference: string;
}

interface PrevNextNavProps {
  prev: AdjacentSummary | null;
  next: AdjacentSummary | null;
}

function Arrow({ direction, summary }: { direction: "prev" | "next"; summary: AdjacentSummary }) {
  return (
    <Link
      href={`/devotional/${summary.slug}`}
      className={`group flex flex-1 flex-col gap-1 border-charcoal/10 px-5 py-5 transition-colors hover:border-forest/30 sm:px-6 ${
        direction === "prev" ? "items-start border-r-0 sm:border-r" : "items-end text-right"
      }`}
    >
      <span className="font-sans text-[0.65rem] font-semibold tracking-[0.14em] text-charcoal/50">
        {direction === "prev" ? "← PREVIOUS DAY" : "NEXT DAY →"}
      </span>
      <span className="font-serif text-lg text-charcoal transition-colors group-hover:text-forest">
        {summary.title}
      </span>
      <span className="font-sans text-xs text-charcoal/50">{summary.scriptureReference}</span>
    </Link>
  );
}

/** Pages back/forward through devotionals in publication order, like a daily journal. */
export default function PrevNextNav({ prev, next }: PrevNextNavProps) {
  if (!prev && !next) return null;

  return (
    <nav aria-label="More devotionals" className="flex flex-col border-y border-charcoal/10 sm:flex-row">
      {prev ? <Arrow direction="prev" summary={prev} /> : <div className="flex-1" />}
      {next ? <Arrow direction="next" summary={next} /> : <div className="flex-1" />}
    </nav>
  );
}
