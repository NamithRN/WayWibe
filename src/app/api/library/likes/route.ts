import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { likes } from "@/db/schema";
import { getUser } from "@/lib/auth";
import type { Track } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const rows = await db
    .select({ track: likes.track })
    .from(likes)
    .where(eq(likes.userId, user.id))
    .orderBy(desc(likes.createdAt))
    .limit(1000);
  return NextResponse.json({ tracks: rows.map((r) => r.track as Track) });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const { track } = (await req.json().catch(() => ({}))) as { track?: Track };
  if (!track?.id) return NextResponse.json({ error: "Invalid track" }, { status: 400 });
  const existing = await db
    .select({ id: likes.trackId })
    .from(likes)
    .where(and(eq(likes.userId, user.id), eq(likes.trackId, track.id)));
  if (existing.length) {
    await db.delete(likes).where(and(eq(likes.userId, user.id), eq(likes.trackId, track.id)));
    return NextResponse.json({ liked: false });
  }
  // never persist signed/ephemeral stream urls
  const { url: _url, ...clean } = track;
  void _url;
  await db.insert(likes).values({ userId: user.id, trackId: track.id, track: clean });
  return NextResponse.json({ liked: true });
}
