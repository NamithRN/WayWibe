"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LANGUAGES,
  type Collection,
  type CollectionDetail,
  type HomeData,
  type SearchData,
  type Track,
} from "@/lib/types";
import { useApp, type Detail } from "./app-context";
import { usePlayer } from "./player-context";
import {
  Artwork,
  Button,
  Card,
  CardSkeletons,
  RowSkeletons,
  SectionTitle,
  Spinner,
  TextInput,
  TrackRow,
} from "./ui";
import {
  CastIcon,
  UsersIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartFillIcon,
  PlayIcon,
  PlusIcon,
  SearchIcon,
  ShuffleIcon,
  TrashIcon,
  UserIcon,
  YoutubeIcon,
} from "./icons";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Avatar() {
  const { user, openSheet } = useApp();
  return (
    <button
      onClick={() => openSheet({ type: "account" })}
      className="press grid h-10 w-10 place-content-center rounded-full bg-surface2 text-sm font-semibold"
      aria-label="Account"
    >
      {user ? user.name.slice(0, 1).toUpperCase() : <UserIcon size={20} />}
    </button>
  );
}

function PageHeader({ title, sub }: { title: string; sub?: string }) {
  const { openSheet } = useApp();
  const { room } = usePlayer();
  return (
    <header className="flex items-end justify-between px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8 sm:pt-8">
      <div>
        {sub && <div className="text-[13px] font-semibold uppercase tracking-wider text-muted">{sub}</div>}
        <h1 className="text-[34px] font-extrabold leading-tight tracking-tight sm:text-[40px]">{title}</h1>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => openSheet({ type: "together" })}
          className={`press grid h-10 w-10 place-content-center rounded-full lg:hidden ${room?.kind === "party" ? "bg-accent text-white" : "bg-surface2"}`}
          aria-label="Listen together"
        >
          <UsersIcon size={19} />
        </button>
        <button
          onClick={() => openSheet({ type: "cast" })}
          className={`press grid h-10 w-10 place-content-center rounded-full lg:hidden ${room?.kind === "tv" ? "bg-accent text-white" : "bg-surface2"}`}
          aria-label="Cast to TV"
        >
          <CastIcon size={19} />
        </button>
        <Avatar />
      </div>
    </header>
  );
}

function useTrackMenu() {
  const { openSheet } = useApp();
  return useCallback((track: Track, extra?: { playlistId?: number; onRemoved?: () => void }) => {
    openSheet({ type: "menu", track, ...extra });
  }, [openSheet]);
}

/* ============================== HOME ============================== */

export function HomeView() {
  const { language, setLanguage, openDetail } = useApp();
  const { playQueue, recent, current, playing } = usePlayer();
  const menu = useTrackMenu();
  const [data, setData] = useState<HomeData | null>(null);
  const [err, setErr] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let alive = true;
    setData(null);
    setErr(false);
    fetch(`/api/music/home?lang=${language}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: HomeData) => alive && setData(d))
      .catch(() => alive && setErr(true));
    return () => {
      alive = false;
    };
  }, [language, nonce]);

  const open = (c: Collection) =>
    openDetail({ type: "collection", kind: c.type, id: c.id, title: c.title, image: c.image });

  const hero = data?.charts.slice(0, 8) ?? [];
  const hours = new Date().getHours();
  const greeting = hours < 5 ? "Late night" : hours < 12 ? "Good morning" : hours < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="pb-8">
      <PageHeader title="Listen Now" sub={greeting} />

      <div className="hscroll no-scrollbar gap-2 px-5 pb-5 sm:px-8" role="tablist" aria-label="Language">
        {LANGUAGES.map((l) => (
          <button
            key={l}
            role="tab"
            aria-selected={language === l}
            onClick={() => setLanguage(l)}
            className={`press rounded-full px-4 py-2 text-[14px] font-semibold transition-colors ${
              language === l ? "bg-accent text-white" : "bg-surface text-fg hover:bg-surface2"
            }`}
          >
            {cap(l)}
          </button>
        ))}
      </div>

      {err && (
        <div className="mx-5 rounded-2xl bg-surface p-6 text-center sm:mx-8">
          <p className="text-muted">Couldn&apos;t load music right now.</p>
          <Button className="mt-4" onClick={() => setNonce((n) => n + 1)}>
            Try again
          </Button>
        </div>
      )}

      {!data && !err && (
        <div className="space-y-8">
          <CardSkeletons n={4} />
          <CardSkeletons n={6} />
          <RowSkeletons n={4} />
        </div>
      )}

      {data && (
        <div className="space-y-9">
          {hero.length > 0 && (
            <section>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {hero.map((c, i) => (
                  <button
                    key={c.id}
                    onClick={() => open(c)}
                    className="press group w-[78vw] max-w-[360px] text-left sm:w-[340px]"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-accent">
                      {i === 0 ? "Top chart" : "Featured"}
                    </div>
                    <div className="truncate text-[17px] font-semibold">{c.title}</div>
                    <div className="mb-2 truncate text-[13px] text-muted">{cap(c.language ?? language)} · Playlist</div>
                    <Artwork
                      src={c.image}
                      size={500}
                      priority={i < 2}
                      className="aspect-[4/3] w-full shadow-xl shadow-black/25"
                      rounded="rounded-2xl"
                    />
                  </button>
                ))}
              </div>
            </section>
          )}

          {recent.length > 0 && (
            <section>
              <SectionTitle>Recently Played</SectionTitle>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {recent.slice(0, 12).map((t, i) => (
                  <Card
                    key={t.id}
                    item={{ title: t.title, subtitle: t.artist, image: t.image }}
                    onOpen={() => playQueue(recent, i)}
                  />
                ))}
              </div>
            </section>
          )}

          {data.songs.length > 0 && (
            <section>
              <SectionTitle>New Songs</SectionTitle>
              <div
                className="hscroll gap-x-4 px-3 sm:px-6"
                style={{ display: "grid", gridAutoFlow: "column", gridTemplateRows: "repeat(4, auto)", gridAutoColumns: "min(88vw, 400px)", overflowX: "auto", scrollSnapType: "x proximity" }}
              >
                {data.songs.map((t, i) => (
                  <div key={t.id} className="min-w-0 snap-start border-b border-line/50">
                    <TrackRow
                      track={t}
                      active={current?.id === t.id}
                      playing={playing}
                      onPlay={() => playQueue(data.songs, i)}
                      onMenu={() => menu(t)}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.charts.length > 8 && (
            <section>
              <SectionTitle>More Charts</SectionTitle>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {data.charts.slice(8).map((c) => (
                  <Card key={c.id} item={c} onOpen={() => open(c)} />
                ))}
              </div>
            </section>
          )}

          {data.albums.length > 0 && (
            <section>
              <SectionTitle>New Albums</SectionTitle>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {data.albums.map((c) => (
                  <Card key={c.id} item={c} onOpen={() => open(c)} />
                ))}
              </div>
            </section>
          )}

          {data.featured.length > 0 && (
            <section>
              <SectionTitle>Playlists for you</SectionTitle>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {data.featured.map((c) => (
                  <Card key={c.id} item={c} onOpen={() => open(c)} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================== SEARCH ============================== */

const TILES: { label: string; q?: string; from: string; to: string }[] = [
  { label: "Malayalam", q: "malayalam", from: "#ff5f6d", to: "#c4113a" },
  { label: "Tamil", q: "tamil", from: "#f7971e", to: "#d35400" },
  { label: "Telugu", q: "telugu", from: "#7f5af0", to: "#3b2a99" },
  { label: "Kannada", q: "kannada", from: "#12c2e9", to: "#0a6fa8" },
  { label: "Hindi", q: "hindi", from: "#ee0979", to: "#8e0e4b" },
  { label: "English", q: "english", from: "#43cea2", to: "#185a9d" },
  { label: "Punjabi", q: "punjabi", from: "#f2c94c", to: "#b8860b" },
  { label: "Bengali", q: "bengali", from: "#56ab2f", to: "#1b6b2a" },
];
const MOODS = ["Love", "Party", "Workout", "Chill", "Sad", "Devotional", "Retro", "Romantic", "Folk", "Road trip"];

export function SearchView() {
  const { query, setQuery, openDetail, language } = useApp();
  const { playQueue, current, playing } = usePlayer();
  const menu = useTrackMenu();
  const [res, setRes] = useState<SearchData | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setRes(null);
      setBusy(false);
      return;
    }
    setBusy(true);
    let alive = true;
    const t = setTimeout(() => {
      fetch(`/api/music/search?q=${encodeURIComponent(q)}`)
        .then((r) => r.json())
        .then((d: SearchData) => alive && setRes(d))
        .catch(() => alive && setRes({ songs: [], albums: [], playlists: [], artists: [] }))
        .finally(() => alive && setBusy(false));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query]);

  const empty = res && !res.songs.length && !res.albums.length && !res.playlists.length && !res.artists.length;

  return (
    <div className="pb-8">
      <PageHeader title="Search" />
      <div className="sticky top-0 z-10 bg-bg/80 px-5 pb-3 pt-1 backdrop-blur-xl sm:px-8">
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
            <SearchIcon size={19} />
          </span>
          <TextInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Songs, artists, albums, lyrics…"
            className="!rounded-2xl !pl-11 !pr-10"
            aria-label="Search music"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
          />
          {busy && (
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted">
              <Spinner size={16} />
            </span>
          )}
        </div>
      </div>

      {!query.trim() && (
        <div className="space-y-8 pt-2">
          <section>
            <SectionTitle>Browse by language</SectionTitle>
            <div className="grid grid-cols-2 gap-3 px-5 sm:grid-cols-3 sm:px-8 lg:grid-cols-4">
              {TILES.map((t) => (
                <button
                  key={t.label}
                  onClick={() => setQuery(t.q ?? t.label)}
                  className="press relative aspect-[16/9] overflow-hidden rounded-2xl p-3 text-left text-white shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
                >
                  <span className="text-[18px] font-extrabold tracking-tight">{t.label}</span>
                  <span className="absolute -bottom-3 -right-3 grid h-16 w-16 rotate-[18deg] place-content-center rounded-xl bg-white/20 text-4xl">
                    ♪
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section>
            <SectionTitle>{`${cap(language)} moods`}</SectionTitle>
            <div className="flex flex-wrap gap-2 px-5 sm:px-8">
              {MOODS.map((m) => (
                <button
                  key={m}
                  onClick={() => setQuery(`${language} ${m.toLowerCase()}`)}
                  className="press rounded-full bg-surface px-4 py-2 text-[14px] font-medium hover:bg-surface2"
                >
                  {m}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {query.trim() && !res && <RowSkeletons n={6} />}

      {empty && (
        <p className="px-8 py-16 text-center text-muted">
          No results for “{query.trim()}”. Try a different spelling or search in English.
        </p>
      )}

      {res && !empty && (
        <div className="space-y-9 pt-3">
          {res.songs.length > 0 && (
            <section>
              <SectionTitle>Songs</SectionTitle>
              <div className="px-3 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-x-6">
                {res.songs.map((t, i) => (
                  <TrackRow
                    key={t.id}
                    track={t}
                    active={current?.id === t.id}
                    playing={playing}
                    onPlay={() => playQueue(res.songs, i)}
                    onMenu={() => menu(t)}
                  />
                ))}
              </div>
            </section>
          )}
          {res.artists.length > 0 && (
            <section>
              <SectionTitle>Artists</SectionTitle>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {res.artists.map((a) => (
                  <Card
                    key={a.id}
                    item={{ title: a.title, image: a.image }}
                    round
                    width="w-32 sm:w-36"
                    onOpen={() => openDetail({ type: "collection", kind: "artist", id: a.id, title: a.title, image: a.image })}
                  />
                ))}
              </div>
            </section>
          )}
          {res.albums.length > 0 && (
            <section>
              <SectionTitle>Albums</SectionTitle>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {res.albums.map((a) => (
                  <Card
                    key={a.id}
                    item={a}
                    onOpen={() => openDetail({ type: "collection", kind: "album", id: a.id, title: a.title, image: a.image })}
                  />
                ))}
              </div>
            </section>
          )}
          {res.playlists.length > 0 && (
            <section>
              <SectionTitle>Playlists</SectionTitle>
              <div className="hscroll gap-4 px-5 sm:px-8">
                {res.playlists.map((a) => (
                  <Card
                    key={a.id}
                    item={a}
                    onOpen={() => openDetail({ type: "collection", kind: "playlist", id: a.id, title: a.title, image: a.image })}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================== LIBRARY ============================== */

export function LibraryView() {
  const { user, authReady, openSheet, openDetail, likedTracks, playlists, refreshPlaylists, toast } = useApp();
  const { recent, playQueue } = usePlayer();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  const create = async () => {
    const n = name.trim();
    if (!n) return;
    const r = await fetch("/api/library/playlists", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: n }),
    });
    if (r.ok) {
      setName("");
      setCreating(false);
      await refreshPlaylists();
      toast("Playlist created");
    } else toast("Couldn't create playlist");
  };

  return (
    <div className="pb-8">
      <PageHeader title="Library" />
      {!authReady ? (
        <RowSkeletons n={4} />
      ) : !user ? (
        <div className="mx-5 mt-2 rounded-3xl bg-surface p-7 text-center sm:mx-8">
          <div className="mx-auto mb-4 grid h-16 w-16 place-content-center rounded-2xl bg-accent/15 text-accent">
            <HeartFillIcon size={30} />
          </div>
          <h2 className="text-xl font-bold">Your music, everywhere</h2>
          <p className="mx-auto mt-2 max-w-sm text-[15px] text-muted">
            Sign in to like songs, build playlists and import your YouTube Music playlists.
          </p>
          <Button className="mt-5" onClick={() => openSheet({ type: "account" })}>
            Sign in or create account
          </Button>
        </div>
      ) : (
        <div className="space-y-6 px-3 sm:px-6">
          <div className="space-y-1">
            <button
              onClick={() => openDetail({ type: "likes" })}
              className="press flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-surface"
            >
              <div className="grid h-14 w-14 place-content-center rounded-lg bg-gradient-to-br from-[#ff6b81] to-[#c4113a] text-white">
                <HeartFillIcon size={26} />
              </div>
              <div className="flex-1">
                <div className="text-[16px] font-semibold">Liked Songs</div>
                <div className="text-[13px] text-muted">{likedTracks.length} songs</div>
              </div>
              <ChevronRightIcon size={18} className="text-faint" />
            </button>
            {playlists.map((p) => (
              <button
                key={p.id}
                onClick={() => openDetail({ type: "userPlaylist", id: p.id, name: p.name })}
                className="press flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-surface"
              >
                <Artwork src={p.cover ?? undefined} className="h-14 w-14" size={150} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold">{p.name}</div>
                  <div className="text-[13px] text-muted">
                    {p.count} songs{p.source === "yt" ? " · YouTube Music" : ""}
                  </div>
                </div>
                <ChevronRightIcon size={18} className="text-faint" />
              </button>
            ))}
          </div>

          {creating ? (
            <div className="flex gap-2 px-2">
              <TextInput
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && create()}
                placeholder="Playlist name"
                maxLength={80}
              />
              <Button onClick={create}>Create</Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 px-2">
              <Button variant="soft" onClick={() => setCreating(true)}>
                <PlusIcon size={18} /> New playlist
              </Button>
              <Button variant="soft" onClick={() => openSheet({ type: "yt" })}>
                <YoutubeIcon size={18} /> Import from YouTube Music
              </Button>
            </div>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Recently Played</SectionTitle>
          <div className="hscroll gap-4 px-5 sm:px-8">
            {recent.map((t, i) => (
              <Card
                key={t.id}
                item={{ title: t.title, subtitle: t.artist, image: t.image }}
                onOpen={() => playQueue(recent, i)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ============================== COLLECTION ============================== */

export function CollectionView({ detail }: { detail: Detail }) {
  const { back, likedTracks, toast, refreshPlaylists, setTab } = useApp();
  const { playQueue, current, playing } = usePlayer();
  const menu = useTrackMenu();
  const [data, setData] = useState<CollectionDetail | null>(null);
  const [err, setErr] = useState(false);
  const [version, setVersion] = useState(0);

  const key = useMemo(() => JSON.stringify(detail), [detail]);

  useEffect(() => {
    if (detail.type === "likes") return;
    let alive = true;
    setData(null);
    setErr(false);
    const url =
      detail.type === "collection"
        ? `/api/music/collection?type=${detail.kind}&id=${encodeURIComponent(detail.id)}`
        : `/api/library/playlists/${detail.id}`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: CollectionDetail) => alive && setData(d))
      .catch(() => alive && setErr(true));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version]);

  const view: CollectionDetail | null =
    detail.type === "likes"
      ? {
          id: "likes",
          type: "playlist",
          title: "Liked Songs",
          subtitle: `${likedTracks.length} songs`,
          image: likedTracks[0]?.image ?? "",
          tracks: likedTracks,
        }
      : data;

  const tracks = view?.tracks ?? [];
  const title = view?.title ?? (detail.type === "collection" ? detail.title : detail.type === "userPlaylist" ? detail.name : "") ?? "";
  const image = view?.image || (detail.type === "collection" ? detail.image : "") || "";
  const isUserPl = detail.type === "userPlaylist";

  const del = async () => {
    if (detail.type !== "userPlaylist" || !confirm("Delete this playlist?")) return;
    const r = await fetch(`/api/library/playlists/${detail.id}`, { method: "DELETE" });
    if (r.ok) {
      toast("Playlist deleted");
      await refreshPlaylists();
      setTab("library");
    }
  };
  const rename = async () => {
    if (detail.type !== "userPlaylist") return;
    const n = prompt("Rename playlist", title);
    if (!n?.trim()) return;
    const r = await fetch(`/api/library/playlists/${detail.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: n }),
    });
    if (r.ok) {
      setVersion((v) => v + 1);
      refreshPlaylists();
    }
  };

  return (
    <div className="pb-8">
      <div className="sticky top-0 z-10 flex items-center px-3 pb-1 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6">
        <button
          onClick={back}
          className="press glass flex h-10 items-center gap-1 rounded-full border border-line pl-2 pr-4 text-[15px] font-medium text-accent"
        >
          <ChevronLeftIcon size={20} /> Back
        </button>
      </div>

      <div className="flex flex-col items-center gap-5 px-5 pt-3 text-center sm:flex-row sm:items-end sm:gap-7 sm:px-8 sm:text-left">
        {detail.type === "likes" ? (
          <div className="grid aspect-square w-56 place-content-center rounded-2xl bg-gradient-to-br from-[#ff6b81] to-[#a80020] text-white shadow-2xl sm:w-52">
            <HeartFillIcon size={80} />
          </div>
        ) : (
          <Artwork
            src={image}
            size={500}
            priority
            className="aspect-square w-56 shadow-2xl shadow-black/40 sm:w-52"
            rounded={detail.type === "collection" && detail.kind === "artist" ? "rounded-full" : "rounded-2xl"}
          />
        )}
        <div className="min-w-0">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-[34px]">{title}</h1>
          {view?.subtitle && <p className="mt-1 text-[15px] text-muted sm:max-w-lg">{view.subtitle}</p>}
          {view && <p className="mt-0.5 text-[13px] text-faint">{tracks.length} songs</p>}
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button disabled={!tracks.length} onClick={() => playQueue(tracks, 0)} className="min-w-28">
              <PlayIcon size={18} /> Play
            </Button>
            <Button
              variant="soft"
              disabled={!tracks.length}
              onClick={() => playQueue(tracks, 0, { shuffle: true })}
              className="min-w-28 !text-accent"
            >
              <ShuffleIcon size={18} /> Shuffle
            </Button>
            {isUserPl && (
              <>
                <Button variant="soft" onClick={rename}>
                  Rename
                </Button>
                <Button variant="danger" onClick={del} aria-label="Delete playlist">
                  <TrashIcon size={18} />
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 px-3 sm:px-6">
        {err && <p className="py-12 text-center text-muted">Couldn&apos;t load this one.</p>}
        {!view && !err && <RowSkeletons n={8} />}
        {view && !tracks.length && <p className="py-12 text-center text-muted">Nothing here yet.</p>}
        {tracks.map((t, i) => (
          <TrackRow
            key={`${t.id}-${i}`}
            track={t}
            index={i}
            showIndex
            active={current?.id === t.id}
            playing={playing}
            onPlay={() => playQueue(tracks, i)}
            onMenu={() =>
              menu(t, {
                playlistId: detail.type === "userPlaylist" ? detail.id : undefined,
                onRemoved: () => setVersion((v) => v + 1),
              })
            }
          />
        ))}
      </div>
    </div>
  );
}
