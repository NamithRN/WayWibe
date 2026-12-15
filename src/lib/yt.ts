import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { Innertube } from "youtubei.js";
import { db } from "@/db";
import { ytAccounts } from "@/db/schema";
import type { Track } from "./types";

type Flow = {
  status: "pending" | "ok" | "error";
  url?: string;
  code?: string;
  creds?: unknown;
  error?: string;
  userId: number;
  at: number;
};

const g = globalThis as typeof globalThis & { __wvFlows?: Map<string, Flow> };
const flows = (g.__wvFlows ??= new Map<string, Flow>());

export async function startFlow(userId: number) {
  for (const [k, f] of flows) if (Date.now() - f.at > 15 * 60_000) flows.delete(k);
  const yt = await Innertube.create({ retrieve_player: false });
  const flowId = randomUUID();
  const flow: Flow = { status: "pending", userId, at: Date.now() };
  flows.set(flowId, flow);
  const ready = new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("YouTube did not respond. Try again.")), 20_000);
    yt.session.on("auth-pending", (d) => {
      flow.url = d.verification_url;
      flow.code = d.user_code;
      clearTimeout(t);
      resolve();
    });
  });
  yt.session.on("auth", ({ credentials }) => {
    flow.status = "ok";
    flow.creds = credentials;
  });
  yt.session.on("auth-error", (err) => {
    flow.status = "error";
    flow.error = String((err as Error)?.message ?? err);
  });
  yt.session.signIn().catch((e) => {
    flow.status = "error";
    flow.error = String(e?.message ?? e);
  });
  await ready;
  return { flowId, url: flow.url!, code: flow.code! };
}

export async function pollFlow(flowId: string, userId: number) {
  const flow = flows.get(flowId);
  if (!flow || flow.userId !== userId) return { status: "error" as const, error: "Sign-in expired" };
  if (flow.status === "ok" && flow.creds) {
    await db
      .insert(ytAccounts)
      .values({ userId, credentials: flow.creds as object })
      .onConflictDoUpdate({
        target: ytAccounts.userId,
        set: { credentials: flow.creds as object, updatedAt: new Date() },
      });
    flows.delete(flowId);
    return { status: "ok" as const };
  }
  if (flow.status === "error") {
    flows.delete(flowId);
    return { status: "error" as const, error: flow.error ?? "Sign-in failed" };
  }
  return { status: "pending" as const };
}

export async function hasAccount(userId: number) {
  const r = await db.select({ u: ytAccounts.userId }).from(ytAccounts).where(eq(ytAccounts.userId, userId));
  return r.length > 0;
}

export async function removeAccount(userId: number) {
  await db.delete(ytAccounts).where(eq(ytAccounts.userId, userId));
}

export async function authedClient(userId: number) {
  const rows = await db.select().from(ytAccounts).where(eq(ytAccounts.userId, userId)).limit(1);
  if (!rows[0]) return null;
  const yt = await Innertube.create({ retrieve_player: false });
  yt.session.on("update-credentials", async ({ credentials }) => {
    await db
      .update(ytAccounts)
      .set({ credentials: credentials as object, updatedAt: new Date() })
      .where(eq(ytAccounts.userId, userId));
  });
  await yt.session.signIn(rows[0].credentials as Parameters<typeof yt.session.signIn>[0]);
  return yt;
}

export async function anonClient() {
  return Innertube.create({ retrieve_player: false });
}

export function parsePlaylistId(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  try {
    const u = new URL(s);
    const l = u.searchParams.get("list");
    if (l) return l;
  } catch {}
  if (/^(PL|OLAK5uy_|RDCLAK|LM|VL|UU|FL)[\w-]*$/.test(s) || /^[\w-]{13,}$/.test(s)) return s.replace(/^VL/, "");
  return null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapItem(it: any): Track | null {
  const vid: string | undefined = it?.id ?? it?.video_id;
  if (!vid) return null;
  const title: string = it.title ?? it.flex_columns?.[0]?.title?.text ?? "";
  if (!title) return null;
  const artists: string =
    it.artists?.map((a: { name: string }) => a.name).join(", ") ||
    it.authors?.map((a: { name: string }) => a.name).join(", ") ||
    it.author?.name ||
    it.flex_columns?.[1]?.title?.text ||
    "";
  const image: string =
    it.thumbnail?.contents?.at(-1)?.url ?? it.thumbnails?.at(-1)?.url ?? "";
  return {
    id: `yt:${vid}`,
    title,
    artist: artists,
    album: it.album?.name ?? "",
    image,
    duration: Number(it.duration?.seconds ?? 0),
    source: "yt",
  };
}

export async function fetchPlaylist(yt: Innertube, id: string, max = 300) {
  let pl = await yt.music.getPlaylist(id);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const header = pl.header as any;
  const title: string = header?.title?.text ?? "YouTube Music playlist";
  const tracks: Track[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const take = (items: any[] | undefined) => {
    for (const it of items ?? []) {
      const t = mapItem(it);
      if (t) tracks.push(t);
    }
  };
  take(pl.items as unknown as unknown[]);
  let guard = 0;
  while (pl.has_continuation && tracks.length < max && guard++ < 6) {
    pl = await pl.getContinuation();
    take(pl.items as unknown as unknown[]);
  }
  return { title, tracks: tracks.slice(0, max) };
}

export async function listLibraryPlaylists(yt: Innertube) {
  const out: { id: string; title: string; count: string; image: string }[] = [
    { id: "LM", title: "Liked Music", count: "", image: "" },
  ];
  try {
    const feed = await yt.getPlaylists();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const p of (feed as any).playlists ?? []) {
      const id = p.id ?? p.content_id;
      if (!id || id === "LM") continue;
      const title =
        p.title?.text ?? p.metadata?.title?.text ?? (typeof p.title === "string" ? p.title : "");
      if (!title) continue;
      out.push({
        id,
        title,
        count: p.video_count?.text ?? p.video_count_short?.text ?? "",
        image: p.thumbnails?.[0]?.url ?? p.content_image?.image?.at?.(-1)?.url ?? "",
      });
    }
  } catch {}
  return out;
}
