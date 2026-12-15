import { NextResponse } from "next/server";
import * as saavn from "@/lib/saavn";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const { kind } = await ctx.params;
  const sp = new URL(req.url).searchParams;
  try {
    switch (kind) {
      case "home":
        return NextResponse.json(await saavn.home(sp.get("lang") || "malayalam"));
      case "search": {
        const q = (sp.get("q") ?? "").trim();
        if (!q) return NextResponse.json({ songs: [], albums: [], playlists: [], artists: [] });
        return NextResponse.json(await saavn.search(q));
      }
      case "collection": {
        const type = sp.get("type") === "album" ? "album" : sp.get("type") === "artist" ? "artist" : "playlist";
        const data = await saavn.collection(type, sp.get("id") ?? "");
        if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });
        return NextResponse.json(data);
      }
      case "song": {
        const id = sp.get("id");
        let track = null;
        if (id && !id.startsWith("yt:")) track = await saavn.songById(id);
        if (!track?.url) {
          const title = sp.get("title");
          if (title) {
            track = await saavn.resolve(title, sp.get("artist") ?? "", Number(sp.get("duration") ?? 0));
          }
        }
        if (!track?.url) return NextResponse.json({ error: "Track unavailable" }, { status: 404 });
        return NextResponse.json(track);
      }
      case "lyrics":
        return NextResponse.json(
          await saavn.lyrics({
            id: sp.get("id") ?? undefined,
            title: sp.get("title") ?? "",
            artist: sp.get("artist") ?? "",
            album: sp.get("album") ?? undefined,
            duration: Number(sp.get("duration") ?? 0),
          }),
        );
      default:
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message || "Upstream error" }, { status: 502 });
  }
}
