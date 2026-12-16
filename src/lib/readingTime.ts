/** Rough estimate at ~200 wpm (typical silent adult reading speed), rounded up to a whole minute, minimum 1. */
export function estimateReadingTime(...textBlocks: (string | string[] | undefined)[]): number {
  const words = textBlocks
    .flat()
    .filter((s): s is string => Boolean(s))
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
