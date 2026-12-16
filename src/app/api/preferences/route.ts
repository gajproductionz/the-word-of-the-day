import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { COMMON_TIMEZONES } from "@/lib/date";

/**
 * Token-based preference updates for an existing subscriber — same
 * no-login-required identification as /api/unsubscribe, just broader
 * than "unsubscribe only". A subscriber can turn email back on (not
 * just off), and set their timezone (stored for a future personalized-
 * delivery-time feature — see /preferences's own copy, which is careful
 * not to claim that exists yet).
 */
export async function POST(request: NextRequest) {
  let body: { token?: string; emailStatus?: string; timezone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const token = body.token?.trim();
  if (!token) {
    return NextResponse.json({ error: "Missing preferences token." }, { status: 400 });
  }

  const subscriber = await db.subscriber.findUnique({ where: { unsubscribeToken: token } });
  if (!subscriber) {
    return NextResponse.json({ error: "This preferences link is no longer valid." }, { status: 404 });
  }

  const data: { emailStatus?: "SUBSCRIBED" | "UNSUBSCRIBED"; unsubscribedAt?: Date | null; timezone?: string } = {};

  if (body.emailStatus === "SUBSCRIBED" || body.emailStatus === "UNSUBSCRIBED") {
    data.emailStatus = body.emailStatus;
    data.unsubscribedAt = body.emailStatus === "UNSUBSCRIBED" ? new Date() : null;
  }

  if (typeof body.timezone === "string") {
    if (!COMMON_TIMEZONES.includes(body.timezone)) {
      return NextResponse.json({ error: "Unrecognized timezone." }, { status: 400 });
    }
    data.timezone = body.timezone;
  }

  const updated = await db.subscriber.update({ where: { id: subscriber.id }, data });

  return NextResponse.json({
    success: true,
    subscriber: { emailStatus: updated.emailStatus, timezone: updated.timezone },
  });
}
