export type Track = {
  id: string;
  title: string;
  artist: string;
  album?: string;
  image: string;
  duration: number;
  /** direct stream url (JioSaavn CDN). Missing => resolve lazily */
  url?: string;
  language?: string;
  year?: string;
  hasLyrics?: boolean;
  source?: "saavn" | "yt";
};

export type Collection = {
  id: string;
  type: "playlist" | "album" | "artist";
  title: string;
  subtitle?: string;
  image: string;
  language?: string;
};

export type CollectionDetail = Collection & { tracks: Track[] };

export type HomeData = {
  charts: Collection[];
  featured: Collection[];
  albums: Collection[];
  songs: Track[];
};

export type SearchData = {
  songs: Track[];
  albums: Collection[];
  playlists: Collection[];
  artists: Collection[];
};

export type LyricLine = { t: number; text: string };
export type LyricsData = {
  synced: LyricLine[] | null;
  plain: string | null;
  source?: string;
};

export type User = { id: number; name: string; email: string };

export type PlaylistSummary = {
  id: number;
  name: string;
  source: string;
  count: number;
  cover: string | null;
};

export type RoomState = {
  track: Track | null;
  queue: Track[];
  index: number;
  playing: boolean;
  position: number;
  updatedAt: number;
};

export type RoomSnapshot = {
  code: string;
  kind: "party" | "tv";
  hostClientId: string | null;
  hostName: string | null;
  hostActive: boolean;
  state: RoomState | null;
  version: number;
  serverNow: number;
  members: { name: string; role: string; clientId: string }[];
  unchanged?: boolean;
};

export const LANGUAGES = [
  "malayalam",
  "tamil",
  "telugu",
  "kannada",
  "hindi",
  "english",
  "punjabi",
  "bengali",
  "marathi",
  "gujarati",
  "bhojpuri",
] as const;
export type Language = (typeof LANGUAGES)[number];

export function thumb(url: string, size: 50 | 150 | 500 = 150) {
  return url ? url.replace(/(50x50|150x150|500x500)/, `${size}x${size}`) : url;
}

export function fmtTime(sec: number) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
