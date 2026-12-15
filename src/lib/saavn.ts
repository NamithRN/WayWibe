import CryptoJS from "crypto-js";
import type {
  Collection,
  CollectionDetail,
  HomeData,
  LyricsData,
  SearchData,
  Track,
} from "./types";

const BASE =
  "https://www.jiosaavn.com/api.php?_format=json&_marker=0&api_version=4&ctx=web6dot0&";

const cache = new Map<string, { at: number; data: unknown }>();

async function call<T = any>(
  params: Record<string, string | number>,
  opts: { ttl?: number; language?: string } = {},
): Promise<T> {
  const qs = new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)]),
  ).toString();
  const key = qs + "|" + (opts.language ?? "");
  const ttl = opts.ttl ?? 0;
  if (ttl) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.data as T;
  }
  const headers: Record<string, string> = {
    "user-agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  };
  if (opts.language) headers.cookie = `L=${encodeURIComponent(opts.language)}`;
  const res = await fetch(BASE + qs, { headers, cache: "no-store" });
  if (!res.ok) throw new Error(`Saavn ${res.status}`);
  const text = await res.text();
  const data = JSON.parse(text) as T;
  if (ttl) {
    cache.set(key, { at: Date.now(), data });
    if (cache.size > 300) cache.delete(cache.keys().next().value as string);
  }
  return data;
}

export function decode(s: unknown): string {
  if (typeof s !== "string") return "";
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function decryptUrl(enc: string, high: boolean): string | undefined {
  try {
    const key = CryptoJS.enc.Utf8.parse("38346591");
    const url = CryptoJS.DES.decrypt(
      { ciphertext: CryptoJS.enc.Base64.parse(enc) } as CryptoJS.lib.CipherParams,
      key,
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 },
    ).toString(CryptoJS.enc.Utf8);
    if (!url) return undefined;
    return url.replace("http://", "https://").replace("_96.", high ? "_320." : "_160.");
  } catch {
    return undefined;
  }
}

function img(u: unknown): string {
  if (typeof u !== "string") return "";
  return u.replace(/(50x50|150x150)/, "500x500").replace("http://", "https://");
}

function artistNames(s: any): string {
  const primary = s?.more_info?.artistMap?.primary_artists;
  if (Array.isArray(primary) && primary.length) {
    return primary.map((a: any) => decode(a.name)).join(", ");
  }
  const m = s?.more_info?.music;
  if (m) return decode(m);
  return decode(s?.subtitle ?? "").split(" - ")[0];
}

export function normSong(s: any): Track | null {
  if (!s || !s.id) return null;
  const mi = s.more_info ?? {};
  const enc: string | undefined = mi.encrypted_media_url;
  return {
    id: String(s.id),
    title: decode(s.title),
    artist: artistNames(s),
    album: decode(mi.album ?? ""),
    image: img(s.image),
    duration: Number(mi.duration ?? 0),
    url: enc ? decryptUrl(enc, mi["320kbps"] === "true") : undefined,
    language: s.language,
    year: s.year,
    hasLyrics: mi.has_lyrics === "true",
    source: "saavn",
  };
}

function normCollection(c: any): Collection | null {
  if (!c || !c.id) return null;
  const type = c.type === "album" ? "album" : c.type === "artist" ? "artist" : "playlist";
  return {
    id: String(c.id),
    type,
    title: decode(c.title ?? c.name),
    subtitle: decode(
      type === "album"
        ? (c.more_info?.music ?? c.subtitle ?? c.year ?? "")
        : (c.subtitle ?? c.header_desc ?? ""),
    ),
    image: img(c.image),
    language: c.language,
  };
}

const compact = <T,>(a: (T | null)[]): T[] => a.filter((x): x is T => !!x);

export async function home(language: string): Promise<HomeData> {
  const j = await call({ __call: "content.getHomepageData" }, { ttl: 10 * 60_000, language });
  const albumsRaw: any[] = j.new_albums ?? [];
  const songs = compact(albumsRaw.filter((x) => x.type === "song").map(normSong));
  const albums = compact(albumsRaw.filter((x) => x.type === "album").map(normCollection));
  return {
    charts: compact((j.charts ?? []).map(normCollection)),
    featured: compact((j.featured_playlists ?? []).map(normCollection)),
    albums,
    songs,
  };
}

export async function search(q: string): Promise<SearchData> {
  const [songs, albums, playlists, artists] = await Promise.all([
    call({ __call: "search.getResults", q, n: 25, p: 1 }, { ttl: 5 * 60_000 }).catch(() => null),
    call({ __call: "search.getAlbumResults", q, n: 12, p: 1 }, { ttl: 5 * 60_000 }).catch(() => null),
    call({ __call: "search.getPlaylistResults", q, n: 12, p: 1 }, { ttl: 5 * 60_000 }).catch(() => null),
    call({ __call: "search.getArtistResults", q, n: 10, p: 1 }, { ttl: 5 * 60_000 }).catch(() => null),
  ]);
  return {
    songs: compact((songs?.results ?? []).map(normSong)),
    albums: compact((albums?.results ?? []).map(normCollection)),
    playlists: compact((playlists?.results ?? []).map(normCollection)),
    artists: compact(
      (artists?.results ?? []).map((a: any) =>
        normCollection({ ...a, type: "artist", title: a.name, subtitle: a.role }),
      ),
    ),
  };
}

export async function collection(
  type: "playlist" | "album" | "artist",
  id: string,
): Promise<CollectionDetail | null> {
  if (type === "artist") {
    const j = await call(
      { __call: "artist.getArtistPageDetails", artistId: id, n_song: 40, n_album: 10, page: 0, category: "", sort_order: "" },
      { ttl: 10 * 60_000 },
    );
    if (!j?.artistId && !j?.name) return null;
    return {
      id,
      type,
      title: decode(j.name),
      subtitle: "Artist",
      image: img(j.image),
      tracks: compact((j.topSongs ?? []).map(normSong)),
    };
  }
  const j =
    type === "playlist"
      ? await call({ __call: "playlist.getDetails", listid: id, n: 100, p: 1 }, { ttl: 10 * 60_000 })
      : await call({ __call: "content.getAlbumDetails", albumid: id }, { ttl: 10 * 60_000 });
  if (!j?.id) return null;
  return {
    id,
    type,
    title: decode(j.title),
    subtitle: decode(
      type === "album" ? (j.more_info?.music ?? j.subtitle ?? "") : (j.subtitle ?? j.header_desc ?? ""),
    ),
    image: img(j.image),
    language: j.language,
    tracks: compact((j.list ?? []).map(normSong)),
  };
}

export async function songById(id: string): Promise<Track | null> {
  const j = await call({ __call: "song.getDetails", pids: id }, { ttl: 30 * 60_000 });
  const s = j?.songs?.[0];
  return s ? normSong(s) : null;
}

function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Find the best playable match for a title/artist (used for YT Music imports). */
export async function resolve(title: string, artist: string, duration = 0): Promise<Track | null> {
  const artists = artist
    .split(/,|&| feat\.? | x /i)
    .map((a) => norm(a))
    .filter(Boolean);
  const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, " ").replace(/\s+/g, " ").trim();
  const queries = Array.from(new Set([`${cleanTitle} ${artists[0] ?? ""}`.trim(), cleanTitle]));
  const want = norm(title);
  const results = await Promise.all(
    queries.map((q) =>
      call({ __call: "search.getResults", q, n: 15, p: 1 }, { ttl: 30 * 60_000 }).catch(() => null),
    ),
  );
  const seen = new Set<string>();
  const list: Track[] = [];
  for (const j of results) {
    for (const t of compact<Track>((j?.results ?? []).map(normSong))) {
      if (t.url && !seen.has(t.id)) {
        seen.add(t.id);
        list.push(t);
      }
    }
  }
  const scored = list
    .map((t) => {
      const tt = norm(t.title);
      const ta = norm(t.artist);
      let score = 0;
      if (tt === want) score += 5;
      else if (tt.includes(want) || want.includes(tt)) score += 3;
      if (artists.length && artists.some((a) => ta.includes(a) || a.includes(ta))) score += 6;
      if (duration && t.duration) {
        const d = Math.abs(t.duration - duration);
        if (d < 6) score += 2;
        else if (d < 15) score += 1;
      }
      return { t, score };
    })
    .sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best) return null;
  const ok = artists.length ? best.score >= 7 : best.score >= 3;
  return ok ? best.t : null;
}

function cleanForLyrics(title: string) {
  return title
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/\s+-\s+.*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseLrc(lrc: string) {
  const out: { t: number; text: string }[] = [];
  for (const line of lrc.split("\n")) {
    const m = line.match(/^((?:\[\d+:\d+(?:\.\d+)?\])+)(.*)$/);
    if (!m) continue;
    const text = m[2].trim();
    for (const tm of m[1].matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) {
      out.push({ t: Number(tm[1]) * 60 + Number(tm[2]), text });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

export async function lyrics(p: {
  id?: string;
  title: string;
  artist: string;
  album?: string;
  duration?: number;
}): Promise<LyricsData> {
  const title = cleanForLyrics(p.title);
  const artist = p.artist.split(/[,&]/)[0]?.trim() ?? "";
  const dur = Math.round(p.duration ?? 0);
  const headers = { "user-agent": "WayVibe/1.0 (https://github.com/NamithRN)" };

  const pick = (r: any): LyricsData | null => {
    if (!r) return null;
    if (r.syncedLyrics) {
      const synced = parseLrc(r.syncedLyrics);
      if (synced.length) return { synced, plain: r.plainLyrics ?? null, source: "LRCLIB" };
    }
    if (r.plainLyrics) return { synced: null, plain: r.plainLyrics, source: "LRCLIB" };
    return null;
  };

  try {
    const qs = new URLSearchParams({ track_name: title, artist_name: artist });
    if (p.album) qs.set("album_name", decode(p.album));
    if (dur) qs.set("duration", String(dur));
    const r = await fetch(`https://lrclib.net/api/get?${qs}`, { headers, cache: "no-store" });
    if (r.ok) {
      const out = pick(await r.json());
      if (out) return out;
    }
  } catch {}

  try {
    const qs = new URLSearchParams({ track_name: title, artist_name: artist });
    const r = await fetch(`https://lrclib.net/api/search?${qs}`, { headers, cache: "no-store" });
    if (r.ok) {
      const arr: any[] = await r.json();
      const ranked = arr
        .filter((x) => x.syncedLyrics || x.plainLyrics)
        .sort((a, b) => {
          const sa = (a.syncedLyrics ? 0 : 1000) + (dur ? Math.abs((a.duration ?? 0) - dur) : 0);
          const sb = (b.syncedLyrics ? 0 : 1000) + (dur ? Math.abs((b.duration ?? 0) - dur) : 0);
          return sa - sb;
        });
      const out = ranked.length && (!dur || Math.abs((ranked[0].duration ?? 0) - dur) < 15) ? pick(ranked[0]) : null;
      if (out) return out;
    }
  } catch {}

  try {
    const q = `${title} ${artist}`.trim();
    const r = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(q)}`, { headers, cache: "no-store" });
    if (r.ok) {
      const arr: any[] = await r.json();
      const best = arr.find((x) => x.syncedLyrics && (!dur || Math.abs((x.duration ?? 0) - dur) < 8)) ??
        arr.find((x) => x.plainLyrics && (!dur || Math.abs((x.duration ?? 0) - dur) < 8));
      const out = pick(best);
      if (out) return out;
    }
  } catch {}

  if (p.id && !p.id.startsWith("yt:")) {
    try {
      const j = await call({ __call: "lyrics.getLyrics", lyrics_id: p.id });
      if (j?.lyrics) {
        const plain = decode(String(j.lyrics).replace(/<br\s*\/?>/gi, "\n"));
        return { synced: null, plain, source: "JioSaavn" };
      }
    } catch {}
  }
  return { synced: null, plain: null };
}
