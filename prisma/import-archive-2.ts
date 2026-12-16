/**
 * Imports the second historical archive batch
 * (prisma/archive-2/word-of-the-day-archive.json) — a different export
 * shape than the first (prisma/archive/, see import-archive.ts):
 * snake_case fields, no title/topics/series, and a separate
 * scripture-tracker.csv of used references instead of an inline catalog.
 *
 * Same integrity rule as the first import: only entries with
 * status "recovered_original_sections" are imported verbatim (scripture,
 * key message, reflection, prayer untouched). Every other reference in
 * the tracker is catalog-only — known to have existed, wording
 * unrecoverable — and is never turned into fabricated devotional copy.
 *
 * This archive doesn't supply a title, topics, or series grouping, so
 * — unlike the first import — nothing here invents a series
 * relationship that wasn't in the source; these six stand alone.
 *
 * Safe to re-run: upserts by slug, same as import-archive.ts and
 * prisma/seed.ts.
 *
 * Usage: npm run db:import-archive-2
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { PrismaClient } from "@prisma/client";
import { promises as fs } from "fs";
import path from "path";

const db = new PrismaClient();

interface ArchiveEntry {
  date: string;
  verse: string;
  translation: string;
  scripture: string;
  key_message: string;
  reflection: string;
  prayer: string;
  status: "recovered_original_sections" | "catalog_only";
}

interface ArchiveFile {
  coverage: string;
  entries: ArchiveEntry[];
  used_scripture_references: string[];
}

/** Parses "Colossians 3:23" / "Galatians 5:22-23" into book/chapter/verse range. */
function parseReference(ref: string): { book: string; chapter: number; verseStart: number; verseEnd: number | null } {
  const match = ref.match(/^(.+?)\s+(\d+):(\d+)(?:-(\d+))?$/);
  if (!match) throw new Error(`Unparseable Scripture reference: "${ref}"`);
  const [, book, chapter, verseStart, verseEnd] = match;
  return {
    book: book.trim(),
    chapter: Number(chapter),
    verseStart: Number(verseStart),
    verseEnd: verseEnd ? Number(verseEnd) : null,
  };
}

/**
 * Editorial decisions for this batch — not part of the archive. Each
 * maps a verse reference to the slug/title this import gives it (the
 * source has neither), the (max two) existing site topics it genuinely
 * fits, a reflectionQuestion grounded in its own content, an Atmosphere
 * fallback + alt text, SEO copy, and — only on a real thematic match —
 * an "I Need a Word" category slug.
 */
const editorial: Record<
  string,
  {
    slug: string;
    title: string;
    topics: string[];
    reflectionQuestion: string;
    featuredImage: string;
    featuredImageAlt: string;
    seoTitle: string;
    seoDescription: string;
    needCategorySlug?: string;
  }
> = {
  "Colossians 3:23": {
    slug: "work-as-unto-the-lord",
    title: "Work As Unto the Lord",
    topics: ["Purpose", "Discipline"],
    reflectionQuestion: "Where have you been working for recognition instead of working as unto the Lord?",
    featuredImage: "window-light",
    featuredImageAlt: "Soft light spilling across a quiet workspace",
    seoTitle: "Work As Unto the Lord — Colossians 3:23 | The Word of the Day",
    seoDescription:
      "A devotional on Colossians 3:23 about working with excellence and sincerity, whether or not anyone is watching.",
  },
  "Lamentations 3:40": {
    slug: "examine-your-own-ways",
    title: "Examine Your Own Ways",
    topics: ["Spiritual Growth", "Obedience"],
    reflectionQuestion: "What would honest self-examination reveal about where you've grown and where you still need to change?",
    featuredImage: "storm-light",
    featuredImageAlt: "Light breaking quietly through heavy clouds",
    seoTitle: "Examine Your Own Ways — Lamentations 3:40 | The Word of the Day",
    seoDescription:
      "A devotional on Lamentations 3:40 about honest self-examination as the starting point of real spiritual growth.",
  },
  "Isaiah 26:3": {
    slug: "perfect-peace",
    title: "Perfect Peace",
    topics: ["Peace", "Faith"],
    reflectionQuestion: "What disappointment are you still replaying that it's time to release and trust God with instead?",
    featuredImage: "harbor-dawn",
    featuredImageAlt: "A still harbor at first light, calm before the day begins",
    seoTitle: "Perfect Peace — Isaiah 26:3 | The Word of the Day",
    seoDescription:
      "A devotional on Isaiah 26:3 about finding peace by keeping your mind anchored in God rather than your circumstances.",
    needCategorySlug: "need-peace",
  },
  "Romans 13:11": {
    slug: "time-to-wake-up",
    title: "Time to Wake Up",
    topics: ["Spiritual Growth", "Prayer"],
    reflectionQuestion: "Are you praying more or worrying more about what's happening in the world right now?",
    featuredImage: "sunrise-ridge",
    featuredImageAlt: "Warm early light breaking gently over a distant ridge",
    seoTitle: "Time to Wake Up — Romans 13:11 | The Word of the Day",
    seoDescription:
      "A devotional on Romans 13:11 about staying spiritually alert and faithful rather than anxious amid a troubled world.",
  },
  "Proverbs 22:3": {
    slug: "prepare-without-fear",
    title: "Prepare Without Fear",
    topics: ["Fear", "Discipline"],
    reflectionQuestion: "What's one responsible step you could take to prepare, without letting it turn into fear or panic?",
    featuredImage: "desert-road",
    featuredImageAlt: "A long, sunlit road stretching across open desert",
    seoTitle: "Prepare Without Fear — Proverbs 22:3 | The Word of the Day",
    seoDescription:
      "A devotional on Proverbs 22:3 about preparing wisely for uncertainty without letting preparation become fear.",
  },
  "2 Corinthians 4:18": {
    slug: "look-at-what-you-cannot-see",
    title: "Look at What You Cannot See",
    topics: ["Faith", "Strength"],
    reflectionQuestion: "What temporary circumstance has been making you question God's eternal promises?",
    featuredImage: "ocean-horizon",
    featuredImageAlt: "A wide, calm ocean horizon meeting the early sky",
    seoTitle: "Look at What You Cannot See — 2 Corinthians 4:18 | The Word of the Day",
    seoDescription:
      "A devotional on 2 Corinthians 4:18 about keeping an eternal perspective when present circumstances feel overwhelming.",
    needCategorySlug: "discouraged",
  },
};

async function resolveTopicIds(names: string[]): Promise<string[]> {
  const ids: string[] = [];
  for (const name of names) {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    const topic = await db.topic.upsert({ where: { name }, create: { name, slug }, update: {} });
    ids.push(topic.id);
  }
  return ids;
}

async function importArchive() {
  const raw = await fs.readFile(path.join(__dirname, "archive-2/word-of-the-day-archive.json"), "utf-8");
  const archive = JSON.parse(raw) as ArchiveFile;

  const recovered = archive.entries.filter((e) => e.status === "recovered_original_sections");
  const errors: { verse: string; reason: string }[] = [];
  const imported: ArchiveEntry[] = [];

  for (const entry of recovered) {
    const meta = editorial[entry.verse];
    if (!meta) {
      errors.push({ verse: entry.verse, reason: "No editorial mapping written for this verse yet." });
      continue;
    }

    try {
      const { book, chapter, verseStart, verseEnd } = parseReference(entry.verse);
      const topicIds = await resolveTopicIds(meta.topics);
      const reflection = entry.reflection
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      await db.devotional.upsert({
        where: { slug: meta.slug },
        create: {
          slug: meta.slug,
          date: new Date(entry.date + "T06:00:00.000Z"),
          title: meta.title,
          book,
          chapter,
          verseStart,
          verseEnd,
          scriptureReference: entry.verse,
          scriptureText: entry.scripture,
          keyMessage: entry.key_message,
          reflection,
          reflectionQuestion: meta.reflectionQuestion,
          prayer: entry.prayer,
          topics: { connect: topicIds.map((id) => ({ id })) },
          featuredImage: meta.featuredImage,
          featuredImageAlt: meta.featuredImageAlt,
          seoTitle: meta.seoTitle,
          seoDescription: meta.seoDescription,
          status: "PUBLISHED",
          publishAt: new Date(entry.date + "T06:00:00.000Z"),
          featured: false,
          emailEnabled: false,
          pushEnabled: false,
          socialEnabled: false,
        },
        update: {},
      });

      if (meta.needCategorySlug) {
        const category = await db.needCategory.findUnique({ where: { slug: meta.needCategorySlug } });
        const devotional = await db.devotional.findUnique({ where: { slug: meta.slug } });
        if (category && devotional) {
          await db.needCategoryDevotional.upsert({
            where: { needCategoryId_devotionalId: { needCategoryId: category.id, devotionalId: devotional.id } },
            create: { needCategoryId: category.id, devotionalId: devotional.id },
            update: {},
          });
        } else if (!category) {
          errors.push({ verse: entry.verse, reason: `needCategorySlug "${meta.needCategorySlug}" not found` });
        }
      }

      imported.push(entry);
    } catch (err) {
      errors.push({ verse: entry.verse, reason: err instanceof Error ? err.message : String(err) });
    }
  }

  // --- Validation report ---
  const byBook = new Map<string, number>();
  const byTopic = new Map<string, number>();
  const refCounts = new Map<string, number>();
  for (const e of imported) {
    const { book } = parseReference(e.verse);
    byBook.set(book, (byBook.get(book) ?? 0) + 1);
    for (const t of editorial[e.verse].topics) byTopic.set(t, (byTopic.get(t) ?? 0) + 1);
    refCounts.set(e.verse, (refCounts.get(e.verse) ?? 0) + 1);
  }
  const duplicateRefs = [...refCounts.entries()].filter(([, n]) => n > 1).map(([ref]) => ref);
  const catalogOnly = archive.entries.filter((e) => e.status === "catalog_only").length;

  console.log("\n=== HISTORICAL ARCHIVE IMPORT REPORT (batch 2) ===\n");
  console.log(`Total devotionals imported: ${imported.length}`);
  console.log(`\nBy Bible book:`);
  for (const [book, n] of byBook) console.log(`  ${book}: ${n}`);
  console.log(`\nBy topic:`);
  for (const [t, n] of byTopic) console.log(`  ${t}: ${n}`);
  console.log(`\nEntries missing dates: ${imported.filter((e) => !e.date).length}`);
  console.log(`Entries missing titles in the source archive: ${imported.length} (all — this archive format has no title field; each was given one, listed in this script's "editorial" map)`);
  console.log(
    `Entries missing a reflectionQuestion in the source archive: ${imported.length} (same reason — generated per entry from its own key message)`
  );
  console.log(`Duplicate Scripture references among imported entries: ${duplicateRefs.length ? duplicateRefs.join(", ") : "none"}`);
  console.log(`\nCatalog-only entries in this archive's own entries[] array (not imported): ${catalogOnly}`);
  console.log(
    `Additional catalog-only references tracked in used_scripture_references (recovery checklist, not importable copy): ${archive.used_scripture_references.length}`
  );
  console.log(`\nImport errors: ${errors.length}`);
  for (const e of errors) console.log(`  ${e.verse}: ${e.reason}`);
  console.log("\n=== END REPORT ===\n");
}

importArchive()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
