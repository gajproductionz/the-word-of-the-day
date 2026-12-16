"use client";

import { useEffect } from "react";

/**
 * Registers the service worker for offline caching on every visit —
 * distinct from PushOptIn.tsx's own registration call, which exists so
 * the "REMIND ME" flow works even if this hasn't run yet. Registration
 * itself never prompts for anything; the browser's notification
 * permission dialog only ever appears from PushOptIn's explicit click
 * handler. The service worker's own fetch handler (public/sw.js) is
 * what actually excludes /studio and /api/ from caching — this
 * component doesn't need to know that boundary itself.
 */
export default function PWARegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline caching just won't be available — not worth surfacing to the visitor.
    });
  }, []);

  return null;
}
