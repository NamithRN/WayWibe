import { NextResponse } from "next/server";
import { db } from "@/db";
import { playlists, playlistTracks } from "@/db/schema";
import { getUser } from "@/lib/auth";
import {
  anonClient,
  authedClient,
  fetchPlaylist,
  hasAccount,
  listLibraryPlaylists,
  parsePlaylistId,
  pollFlow,
  removeAccount,
  startFlow,
} from "@/lib/yt";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** GET -> connection status + the user's YouTube Music playlists */
export async function GET() {
  const user = await getUser();
  if (!user) return fail("Sign in to WayVibe first", 401);
  if (!(await hasAccount(user.id))) return NextResponse.json({ connected: false, playlists: [] });
  try {
    const yt = await authedClient(user.id);
    if (!yt) return NextResponse.json({ connected: false, playlists: [] });
    return NextResponse.json({ connected: true, playlists: await listLibraryPlaylists(yt) });
  } catch (e) {
    return NextResponse.json({
      connected: true,
      playlists: [],
      error: "Couldn't load your YouTube Music library. Reconnect and try again.",
      detail: (e as Error).message,
    });
  }
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return fail("Sign in to WayVibe first", 401);
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    flowId?: string;
    input?: string;
    name?: string;
  };

  try {
    if (body.action === "start") {
      return NextResponse.json(await startFlow(user.id));
    }
    if (body.action === "poll") {
      return NextResponse.json(await pollFlow(String(body.flowId ?? ""), user.id));
    }
    if (body.action === "disconnect") {
      await removeAccount(user.id);
      return NextResponse.json({ ok: true });
    }
    if (body.action === "import") {
      const id = parsePlaylistId(String(body.input ?? ""));
      if (!id) return fail("That doesn't look like a YouTube Music playlist link");
      const yt = (await hasAccount(user.id)) ? await authedClient(user.id) : null;
      const client = yt ?? (await anonClient());
      let result;
      try {
        result = await fetchPlaylist(client, id);
      } catch {
        return fail("Couldn't read that playlist. Make sure it is public or unlisted.", 404);
      }
      if (!result.tracks.length) return fail("That playlist has no playable songs", 404);
      const name = String(body.name ?? "").trim().slice(0, 80) || result.title;
      const [pl] = await db
        .insert(playlists)
        .values({ userId: user.id, name, source: "yt" })
        .returning();
      const seen = new Set<string>();
      const rows = result.tracks
        .filter((t) => (seen.has(t.id) ? false : (seen.add(t.id), true)))
        .map((t) => ({ playlistId: pl.id, trackId: t.id, track: t }));
      for (let i = 0; i < rows.length; i += 100) {
        await db.insert(playlistTracks).values(rows.slice(i, i + 100));
      }
      return NextResponse.json({ id: pl.id, name, count: rows.length });
    }
    return fail("Unknown action");
  } catch (e) {
    return fail((e as Error).message || "YouTube Music error", 502);
  }
}
