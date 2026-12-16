import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getDefaultTimezone } from "@/content";
import PreferencesForm from "@/components/PreferencesForm";
import PushOptIn from "@/components/PushOptIn";

export const metadata: Metadata = {
  title: "Notification Preferences",
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function PreferencesPage({ searchParams }: PageProps) {
  const { token } = await searchParams;
  const subscriber = token ? await db.subscriber.findUnique({ where: { unsubscribeToken: token } }) : null;
  const adminTimezone = await getDefaultTimezone();

  if (!subscriber) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-24 text-center">
        <h1 className="font-serif text-3xl text-charcoal sm:text-4xl">Link not found.</h1>
        <p className="mt-5 max-w-sm font-sans text-charcoal/70">
          This preferences link is missing or no longer valid. Use the link from your email directly.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex rounded-full bg-forest px-7 py-3.5 font-sans text-xs font-semibold tracking-[0.14em] text-ivory hover:bg-forest-light"
        >
          VISIT THE SITE →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-5 py-20 sm:px-10 sm:py-28">
      <p className="font-sans text-xs font-semibold tracking-[0.2em] text-gold-ink">YOUR PREFERENCES</p>
      <h1 className="mt-4 font-serif text-4xl leading-[1.05] text-charcoal sm:text-5xl">
        Never Miss Your Word.
      </h1>
      <p className="mt-4 font-serif text-lg italic text-charcoal/70">{subscriber.email}</p>

      <div className="mt-12">
        <PreferencesForm
          token={token!}
          initialEmailStatus={subscriber.emailStatus}
          initialTimezone={subscriber.timezone}
          adminTimezone={adminTimezone}
        />
      </div>

      <div className="mt-14 border-t border-charcoal/10 pt-10">
        <p className="font-sans text-xs font-semibold tracking-[0.16em] text-charcoal/60">WEB PUSH</p>
        <p className="mt-2 max-w-md font-sans text-sm text-charcoal/60">
          Push reminders are tied to this browser, not your email — manage them here or from any page on the site.
        </p>
        <div className="mt-5">
          <PushOptIn />
        </div>
      </div>
    </div>
  );
}
