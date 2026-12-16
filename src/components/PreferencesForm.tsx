"use client";

import { useState } from "react";
import { COMMON_TIMEZONES, zonedTimeToUtc } from "@/lib/date";

type EmailStatus = "SUBSCRIBED" | "UNSUBSCRIBED";

interface PreferencesFormProps {
  token: string;
  initialEmailStatus: EmailStatus;
  initialTimezone: string | null;
  /** The ministry's own default send timezone — used only to preview roughly when a Word "usually" arrives in the subscriber's own timezone. */
  adminTimezone: string;
}

/** "6:00 AM America/St_Thomas" converted into whatever timezone the subscriber picks — informational only, not a delivery promise. */
function previewLocalTime(adminTimezone: string, subscriberTimezone: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const referenceInstant = zonedTimeToUtc(today, "06:00", adminTimezone);
  return referenceInstant.toLocaleTimeString("en-US", {
    timeZone: subscriberTimezone,
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function PreferencesForm({
  token,
  initialEmailStatus,
  initialTimezone,
  adminTimezone,
}: PreferencesFormProps) {
  const [emailStatus, setEmailStatus] = useState<EmailStatus>(initialEmailStatus);
  const [timezone, setTimezone] = useState(initialTimezone ?? "");
  const [saving, setSaving] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save(patch: { emailStatus?: EmailStatus; timezone?: string }) {
    setSaving("saving");
    try {
      const res = await fetch("/api/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, ...patch }),
      });
      if (!res.ok) throw new Error();
      setSaving("saved");
      setTimeout(() => setSaving("idle"), 1500);
    } catch {
      setSaving("error");
    }
  }

  function toggleEmail() {
    const next: EmailStatus = emailStatus === "SUBSCRIBED" ? "UNSUBSCRIBED" : "SUBSCRIBED";
    setEmailStatus(next);
    save({ emailStatus: next });
  }

  function changeTimezone(next: string) {
    setTimezone(next);
    save({ timezone: next });
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-6 rounded-sm border border-charcoal/10 px-6 py-5">
        <div>
          <p className="font-serif text-lg text-charcoal">Email reminders</p>
          <p className="mt-1 font-sans text-sm text-charcoal/60">
            A short morning nudge linking back to that day&apos;s Word — never the full devotional by email.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={emailStatus === "SUBSCRIBED"}
          onClick={toggleEmail}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
            emailStatus === "SUBSCRIBED" ? "bg-forest" : "bg-charcoal/20"
          }`}
        >
          <span
            className={`absolute top-1 h-5 w-5 rounded-full bg-ivory transition-transform ${
              emailStatus === "SUBSCRIBED" ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      <div>
        <label htmlFor="pref-timezone" className="font-sans text-xs font-semibold tracking-[0.14em] text-charcoal/60">
          YOUR TIMEZONE
        </label>
        <p className="mt-1 max-w-md font-sans text-sm text-charcoal/60">
          Stored for when personalized delivery timing becomes available — it doesn&apos;t change anything
          today, but a new Word is typically sent around{" "}
          <span className="font-semibold text-charcoal">
            {timezone ? previewLocalTime(adminTimezone, timezone) : "6:00 AM, Atlantic time"}
          </span>
          {timezone ? " your time." : "."}
        </p>
        <select
          id="pref-timezone"
          value={timezone}
          onChange={(e) => changeTimezone(e.target.value)}
          className="mt-3 w-full max-w-xs rounded-sm border border-charcoal/20 bg-white/60 px-4 py-2.5 font-sans text-sm text-charcoal outline-none focus:border-forest"
        >
          <option value="">Choose your timezone…</option>
          {COMMON_TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>

      <p className="font-sans text-xs text-charcoal/65" role="status">
        {saving === "saving" && "Saving…"}
        {saving === "saved" && "Saved."}
        {saving === "error" && "Couldn't save — please try again."}
      </p>
    </div>
  );
}
