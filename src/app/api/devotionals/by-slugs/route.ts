import { NextRequest, NextResponse } from "next/server";
import { getDevotionalsBySlugs } from "@/content";

/**
 * Resolves a visitor's locally-saved slugs (My Journey's "Saved" and
 * "Recently Read" lists — see src/lib/localJourney.ts) into minimal
 * public display data. Only ever returns already-public fields for
 * published devotionals; this is not a general content API.
 */
export async function GET(request: NextRequest) {
  const slugsParam = request.nextUrl.searchParams.get("slugs") ?? "";
  const slugs = slugsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 50);

  const devotionals = await getDevotionalsBySlugs(slugs);

  return NextResponse.json({
    devotionals: devotionals.map((d) => ({
      slug: d.slug,
      title: d.title,
      scriptureReference: d.scriptureReference,
      date: d.date,
    })),
  });
}
