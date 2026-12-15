import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { playlists, playlistTracks } from "@/db/schema";
import { getUser } from "@/lib/auth";
import type { Track } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const rows = await db
    .select({
      id: playlists.id,
      name: playlists.name,
      source: playlists.source,
      count: sql<number>`(select count(*) from playlist_tracks pt where pt.playlist_id = ${playlists.id})::int`,
      cover: sql<string | null>`(select pt.track->>'image' from playlist_tracks pt where pt.playlist_id = ${playlists.id} order by pt.id limit 1)`,
    })
    .from(playlists)
    .where(eq(playlists.userId, user.id))
    .orderBy(desc(playlists.createdAt));
  return NextResponse.json({ playlists: rows });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { name?: string; track?: Track };
  const name = String(body.name ?? "").trim().slice(0, 80);
  if (!name) return NextResponse.json({ error: "Give your playlist a name" }, { status: 400 });
  const [pl] = await db.insert(playlists).values({ userId: user.id, name }).returning();
  if (body.track?.id) {
    const { url: _u, ...clean } = body.track;
    void _u;
    await db.insert(playlistTracks).values({ playlistId: pl.id, trackId: clean.id, track: clean });
  }
  return NextResponse.json({ id: pl.id, name: pl.name });
}
