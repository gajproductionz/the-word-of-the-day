/**
 * Both formatters below take a date-only string ("YYYY-MM-DD") and parse
 * it at local midnight. They also accept a full ISO datetime string
 * (e.g. `someDate.toISOString()`, which includes a "T...Z" already) by
 * taking just its date portion first — callers reach for `.toISOString()`
 * on a Prisma `Date` often enough that silently mishandling it produced
 * an "Invalid Date" bug more than once; this makes that mistake inert.
 */
function toDateOnly(iso: string): string {
  return iso.slice(0, 10);
}

export function formatLongDate(iso: string): string {
  const d = new Date(toDateOnly(iso) + "T00:00:00");
  return d
    .toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
}

export function formatShortDate(iso: string): string {
  const d = new Date(toDateOnly(iso) + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Common IANA timezones for the Studio's scheduling UI and the subscriber preferences page. */
export const COMMON_TIMEZONES = [
  "America/St_Thomas",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
  "UTC",
  "Europe/London",
  "Europe/Paris",
  "Africa/Lagos",
  "Asia/Jerusalem",
  "Asia/Manila",
  "Australia/Sydney",
];

/**
 * Today's date ("YYYY-MM-DD") as it currently reads in a given IANA
 * timezone — used for the homepage's "today" label, which must advance
 * with the calendar even on days nobody has published a new Word yet,
 * rather than freezing on whichever devotional happens to be featured.
 */
export function getTodayInTimezone(timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
}

/**
 * Converts a wall-clock date/time in a specific IANA timezone to the
 * correct UTC instant — scheduling must never assume the admin's own
 * device timezone (brief section 7), so the chosen zone is applied
 * explicitly rather than relying on the browser's local interpretation.
 */
/**
 * Formats a UTC instant as wall-clock parts in `timeZone`, reconstructed
 * via Date.UTC — never via `new Date(someLocalizedString)`, which parses
 * using the *server's own* local timezone and would silently corrupt
 * this whole calculation on any machine not running in UTC (this is
 * exactly the bug this function used to have).
 */
function formatAsUtcMillis(instantMs: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
      .formatToParts(new Date(instantMs))
      .map((p) => [p.type, p.value])
  );
  return Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour) % 24, // some locales format midnight as "24"
    Number(parts.minute),
    Number(parts.second)
  );
}

export function zonedTimeToUtc(dateStr: string, timeStr: string, timeZone: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hour, minute] = timeStr.split(":").map(Number);

  // The desired wall-clock, expressed as a fixed reference point (never
  // mutated below — each iteration's error must be measured against
  // this, not against the evolving guess, or the correction diverges
  // instead of converging).
  const target = Date.UTC(year, month - 1, day, hour, minute);

  // Start with a naive guess (treating the wall-clock values as if they
  // were already UTC), then iteratively correct it by checking what
  // that guess actually reads as in the target zone — converges in at
  // most two passes since no timezone's DST offset exceeds a few hours.
  let guess = target;
  for (let i = 0; i < 2; i++) {
    const asFormatted = formatAsUtcMillis(guess, timeZone);
    guess += target - asFormatted;
  }

  return new Date(guess);
}
