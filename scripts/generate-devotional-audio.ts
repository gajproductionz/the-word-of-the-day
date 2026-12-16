/**
 * Generates a spoken-word audio recording for a devotional using this
 * Mac's built-in text-to-speech (`say` + `afconvert`) — no external
 * account, API key, or paid service required. This is a real, working
 * option, not a premium one: macOS's built-in voices are intelligible
 * and pleasant enough for accessibility use, but noticeably synthetic
 * compared to a paid neural TTS service (ElevenLabs, OpenAI TTS, Amazon
 * Polly, etc.) or a real human recording. Swapping in one of those later
 * only means changing synthesize() below — nothing else in the app
 * needs to change, same provider-swap pattern as src/lib/email/providers.
 *
 * macOS only (uses `say`/`afconvert`/`afinfo`) — this is a local content-
 * generation tool you run on your own machine, like `npm run fetch-images`,
 * not something that runs in production.
 *
 * Usage:
 *   npm run generate-audio -- <slug>              # one devotional
 *   npm run generate-audio -- --all                # every devotional missing audio
 *   npm run generate-audio -- <slug> --voice=Daniel # a different installed voice (see `say -v ?`)
 */
import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { execFile } from "child_process";
import { promisify } from "util";
import { promises as fs } from "fs";
import path from "path";
import os from "os";
import { PrismaClient, Prisma } from "@prisma/client";

const execFileAsync = promisify(execFile);
const db = new PrismaClient();

const AUDIO_DIR = path.join(process.cwd(), "public/audio");

function buildSpokenText(d: {
  title: string;
  scriptureReference: string;
  scriptureText: string;
  keyMessage: string;
  reflection: unknown;
  reflectionQuestion: string;
  prayer: string;
}): string {
  const reflection = (d.reflection as string[]) ?? [];
  return [
    "Good morning, family.",
    `Today's word: ${d.title}.`,
    `${d.scriptureReference}, King James Version.`,
    d.scriptureText,
    d.keyMessage,
    ...reflection,
    `Today's question: ${d.reflectionQuestion}`,
    "Let's pray.",
    d.prayer,
    "Amen.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** The paragraphs AudioPlayer.tsx's transcript toggle shows — mirrors what's actually spoken. */
function buildTranscript(d: {
  scriptureReference: string;
  scriptureText: string;
  keyMessage: string;
  reflection: unknown;
  reflectionQuestion: string;
  prayer: string;
}): string[] {
  const reflection = (d.reflection as string[]) ?? [];
  return [
    `"${d.scriptureText}" — ${d.scriptureReference}, KJV`,
    d.keyMessage,
    ...reflection,
    `Today's question: ${d.reflectionQuestion}`,
    `Prayer: ${d.prayer}`,
  ];
}

/** Swap this for a real TTS provider's API call later — same signature, same caller. */
async function synthesize(text: string, outPath: string, voice: string): Promise<void> {
  const tmpTxt = path.join(os.tmpdir(), `wotd-audio-${Date.now()}.txt`);
  const tmpAiff = path.join(os.tmpdir(), `wotd-audio-${Date.now()}.aiff`);
  await fs.writeFile(tmpTxt, text, "utf-8");
  try {
    await execFileAsync("say", ["-v", voice, "-f", tmpTxt, "-o", tmpAiff]);
    await execFileAsync("afconvert", ["-f", "m4af", "-d", "aac", tmpAiff, outPath]);
  } finally {
    await fs.unlink(tmpTxt).catch(() => {});
    await fs.unlink(tmpAiff).catch(() => {});
  }
}

async function getDurationSeconds(filePath: string): Promise<number> {
  const { stdout } = await execFileAsync("afinfo", [filePath]);
  const match = stdout.match(/estimated duration:\s*([\d.]+)/);
  return match ? Math.round(parseFloat(match[1])) : 0;
}

async function generateFor(slug: string, voice: string): Promise<void> {
  const devotional = await db.devotional.findUnique({ where: { slug } });
  if (!devotional) {
    console.warn(`  ✗ No devotional found for slug "${slug}".`);
    return;
  }

  const spokenText = buildSpokenText(devotional);
  const outPath = path.join(AUDIO_DIR, `${slug}.m4a`);

  console.log(`Generating audio for "${devotional.title}" (voice: ${voice})…`);
  await synthesize(spokenText, outPath, voice);
  const duration = await getDurationSeconds(outPath);

  await db.devotional.update({
    where: { slug },
    data: {
      audioUrl: `/audio/${slug}.m4a`,
      audioDuration: duration,
      audioTranscript: buildTranscript(devotional) as Prisma.InputJsonValue,
    },
  });

  console.log(`  ✓ ${duration}s — saved to public/audio/${slug}.m4a`);
}

async function main() {
  const args = process.argv.slice(2);
  const voiceArg = args.find((a) => a.startsWith("--voice="));
  const voice = voiceArg ? voiceArg.split("=")[1] : "Samantha";
  const all = args.includes("--all");
  const slugArg = args.find((a) => !a.startsWith("--"));

  await fs.mkdir(AUDIO_DIR, { recursive: true });

  if (all) {
    const missing = await db.devotional.findMany({
      where: { audioUrl: null, status: "PUBLISHED" },
      select: { slug: true },
    });
    console.log(`${missing.length} devotional(s) missing audio.\n`);
    for (const { slug } of missing) {
      await generateFor(slug, voice);
    }
  } else if (slugArg) {
    await generateFor(slugArg, voice);
  } else {
    console.error("Usage: npm run generate-audio -- <slug> | --all [--voice=Name]");
    process.exit(1);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
