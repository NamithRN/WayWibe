import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { playlists, playlistTracks } from "@/db/schema";
import { getUser } from "@/lib/auth";
import type { Track } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function own(ctx: Ctx) {
  const user = await getUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required" }, { status: 401 }) };
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return { error: NextResponse.json({ error: "Bad id" }, { status: 400 }) };
  const [pl] = await db
    .select()
    .from(playlists)
    .where(and(eq(playlists.id, id), eq(playlists.userId, user.id)));
  if (!pl) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  return { pl };
}

export async function GET(_req: Request, ctx: Ctx) {
  const r = await own(ctx);
  if (r.error) return r.error;
  const rows = await db
    .select({ track: playlistTracks.track })
    .from(playlistTracks)
    .where(eq(playlistTracks.playlistId, r.pl.id))
    .orderBy(asc(playlistTracks.id));
  const tracks = rows.map((x) => x.track as Track);
  return NextResponse.json({
    id: String(r.pl.id),
    type: "playlist",
    title: r.pl.name,
    subtitle: r.pl.source === "yt" ? "Imported from YouTube Music" : "Your playlist",
    image: tracks[0]?.image ?? "",
    tracks,
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const r = await own(ctx);
  if (r.error) return r.error;
  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  const n = String(name ?? "").trim().slice(0, 80);
  if (!n) return NextResponse.json({ error: "Name required" }, { status: 400 });
  await db.update(playlists).set({ name: n }).where(eq(playlists.id, r.pl.id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const r = await own(ctx);
  if (r.error) return r.error;
  await db.delete(playlists).where(eq(playlists.id, r.pl.id));
  return NextResponse.json({ ok: true });
}

export async function POST(req: Request, ctx: Ctx) {
  const r = await own(ctx);
  if (r.error) return r.error;
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    track?: Track;
    trackId?: string;
  };
  if (body.action === "remove" && body.trackId) {
    await db
      .delete(playlistTracks)
      .where(and(eq(playlistTracks.playlistId, r.pl.id), eq(playlistTracks.trackId, body.trackId)));
    return NextResponse.json({ ok: true });
  }
  if (body.action === "add" && body.track?.id) {
    const dup = await db
      .select({ id: playlistTracks.id })
      .from(playlistTracks)
      .where(and(eq(playlistTracks.playlistId, r.pl.id), eq(playlistTracks.trackId, body.track.id)));
    if (dup.length) return NextResponse.json({ ok: true, duplicate: true });
    const { url: _u, ...clean } = body.track;
    void _u;
    await db.insert(playlistTracks).values({ playlistId: r.pl.id, trackId: clean.id, track: clean });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}
