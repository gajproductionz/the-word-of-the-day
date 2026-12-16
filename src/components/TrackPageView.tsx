"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

interface TrackPageViewProps {
  /** Pass this on the devotional detail page only — see src/app/devotional/[slug]/page.tsx. */
  devotionalId?: string;
}

/**
 * Fires one PAGE_VIEW event per page load — see /api/analytics/event.
 * Mounted once, generically, in the root layout so every public page
 * counts toward site-wide traffic (Studio's "READERS TODAY" etc.), with
 * one deliberate exception: it never fires on /studio (that's the
 * admin's own usage, not visitor traffic) or on /devotional/* when no
 * devotionalId was passed — those pages mount their own instance *with*
 * the id, so per-Word view counts stay attributed correctly and don't
 * get double-counted by the generic one.
 */
export default function TrackPageView({ devotionalId }: TrackPageViewProps) {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/studio")) return;
    if (!devotionalId && pathname.startsWith("/devotional/")) return;

    fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "PAGE_VIEW", devotionalId, metadata: { path: pathname } }),
      keepalive: true,
    }).catch(() => {
      // Analytics failures should never be visible to the reader.
    });
  }, [pathname, devotionalId]);

  return null;
}
