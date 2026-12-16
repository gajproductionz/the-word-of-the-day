"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const DISMISSED_KEY = "wordoftheday_install_dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari's own (non-standard) flag — not covered by the media query above.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Prompts to install the site as a home-screen app — platform-specific,
 * since only Chromium browsers support the native install prompt. iOS
 * Safari never fires beforeinstallprompt at all, so there's nothing to
 * "trigger" there; the only honest option is to say what the visitor
 * can do by hand (Share → Add to Home Screen). Dismissed once,
 * permanently, so this never nags.
 */
export default function InstallPrompt() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    // One-time read of client-only localStorage after mount, to avoid a
    // server/client hydration mismatch — same justified pattern used
    // throughout (DevotionalActions.tsx, useStreak.ts).
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDismissed(window.localStorage.getItem(DISMISSED_KEY) === "true");
    } catch {
      setDismissed(false);
    }

    if (isStandalone()) return;

    function onBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);

    const isIOS = /iPad|iPhone|iPod/.test(window.navigator.userAgent);
    if (isIOS) setIosHint(true);

    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
  }, []);

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, "true");
    } catch {
      // localStorage unavailable — it'll just show again next visit, which is fine.
    }
  }

  async function install() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }

  if (pathname.startsWith("/studio")) return null;
  if (dismissed || (!deferredPrompt && !iosHint)) return null;

  return (
    <div className="fixed inset-x-4 bottom-[88px] z-30 mx-auto max-w-sm rounded-sm border border-charcoal/10 bg-ivory px-5 py-4 shadow-lg sm:bottom-6 sm:left-auto sm:right-6 sm:mx-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-serif text-base text-charcoal">Add to your Home Screen</p>
          {deferredPrompt ? (
            <p className="mt-1 font-sans text-xs text-charcoal/60">
              Install The Word of the Day for quick, one-tap access each morning.
            </p>
          ) : (
            <p className="mt-1 font-sans text-xs text-charcoal/60">
              Tap the Share icon, then &ldquo;Add to Home Screen.&rdquo;
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="shrink-0 font-sans text-sm text-charcoal/40 hover:text-charcoal"
        >
          ✕
        </button>
      </div>
      {deferredPrompt && (
        <button
          type="button"
          onClick={install}
          className="mt-3 w-full rounded-full bg-forest px-4 py-2.5 font-sans text-xs font-semibold tracking-[0.1em] text-ivory hover:bg-forest-light"
        >
          INSTALL
        </button>
      )}
    </div>
  );
}
