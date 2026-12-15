"use client";

import { useEffect, useRef, useState } from "react";
import { AppProvider, useApp, type Tab } from "./app-context";
import { PlayerProvider, usePlayer, useProgress } from "./player-context";
import { CollectionView, HomeView, LibraryView, SearchView } from "./views";
import { NowPlaying } from "./now-playing";
import { SheetHost } from "./sheets";
import { Artwork, Spinner } from "./ui";
import {
  CastIcon,
  GithubIcon,
  HeartFillIcon,
  HeartIcon,
  HomeIcon,
  LibraryIcon,
  Logo,
  MoonIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  SearchIcon,
  SunIcon,
  UsersIcon,
  VolumeIcon,
  VolumeOffIcon,
} from "./icons";

const TABS: { id: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { id: "home", label: "Listen Now", Icon: HomeIcon },
  { id: "search", label: "Search", Icon: SearchIcon },
  { id: "library", label: "Library", Icon: LibraryIcon },
];

function Sidebar() {
  const { tab, setTab, user, openSheet, theme, toggleTheme } = useApp();
  const { room } = usePlayer();
  return (
    <aside className="glass fixed inset-y-0 left-0 z-20 hidden w-[260px] flex-col border-r border-line px-4 pb-4 pt-6 lg:flex">
      <div className="mb-7 flex items-center gap-3 px-2">
        <Logo size={36} />
        <div>
          <div className="text-[19px] font-extrabold leading-none tracking-tight">WayVibe</div>
          <div className="mt-1 text-[11px] font-medium text-muted">Open-source · Ad-free</div>
        </div>
      </div>
      <nav className="space-y-1" aria-label="Main">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`press flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors ${
              tab === id ? "bg-surface2 text-accent" : "text-fg hover:bg-surface"
            }`}
          >
            <Icon size={22} /> {label}
          </button>
        ))}
      </nav>
      <div className="mb-2 mt-7 px-3 text-[11px] font-bold uppercase tracking-wider text-faint">Connect</div>
      <button onClick={() => openSheet({ type: "together" })} className="press flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold hover:bg-surface">
        <UsersIcon size={22} /> Listen Together
        {room?.kind === "party" && <span className="ml-auto h-2 w-2 rounded-full bg-accent" />}
      </button>
      <button onClick={() => openSheet({ type: "cast" })} className="press flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold hover:bg-surface">
        <CastIcon size={22} /> Cast to TV
        {room?.kind === "tv" && <span className="ml-auto h-2 w-2 rounded-full bg-accent" />}
      </button>

      <div className="mt-auto space-y-3">
        <button onClick={() => openSheet({ type: "account" })} className="press flex w-full items-center gap-3 rounded-xl bg-surface px-3 py-2.5 text-left">
          <span className="grid h-9 w-9 place-content-center rounded-full bg-accent text-sm font-bold text-white">
            {user ? user.name.slice(0, 1).toUpperCase() : "?"}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold">{user ? user.name : "Sign in"}</span>
            <span className="block truncate text-[12px] text-muted">{user ? user.email : "Save likes & playlists"}</span>
          </span>
        </button>
        <div className="flex items-center justify-between px-2 text-[12px] text-muted">
          <span>
            by{" "}
            <a href="https://namithrn.vercel.app" target="_blank" rel="noreferrer" className="font-semibold text-fg hover:text-accent">
              Namith RN
            </a>
          </span>
          <span className="flex items-center gap-1">
            <a href="https://github.com/NamithRN" target="_blank" rel="noreferrer" aria-label="GitHub" className="press grid h-8 w-8 place-content-center rounded-full hover:bg-surface">
              <GithubIcon size={16} />
            </a>
            <button onClick={toggleTheme} aria-label="Toggle appearance" className="press grid h-8 w-8 place-content-center rounded-full hover:bg-surface">
              {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            </button>
          </span>
        </div>
      </div>
    </aside>
  );
}

function TabBar() {
  const { tab, setTab } = useApp();
  return (
    <nav className="glass pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line lg:hidden" aria-label="Main">
      <div className="grid grid-cols-3">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`press flex h-14 flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold ${tab === id ? "text-accent" : "text-muted"}`}
          >
            <Icon size={24} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}

function MiniPlayer() {
  const { current, playing, loading, togglePlay, next, prev, room, volume, setVolume } = usePlayer();
  const { liked, toggleLike, openNP } = useApp();
  const { position, duration } = useProgress();
  if (!current) return null;
  const dur = duration || current.duration || 0;
  const pct = dur ? Math.min(100, (position / dur) * 100) : 0;
  const isLiked = liked.has(current.id);
  return (
    <div className="fixed inset-x-2 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.5rem)] z-30 lg:bottom-4 lg:left-[276px] lg:right-4">
      <div className="glass anim-pop relative overflow-hidden rounded-2xl border border-line shadow-2xl shadow-black/30">
        <div className="flex items-center gap-3 p-2 pr-3">
          <button onClick={openNP} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label="Open player">
            <Artwork src={current.image} className="h-11 w-11 shrink-0" rounded="rounded-lg" />
            <div className="min-w-0">
              <div className="truncate text-[14.5px] font-semibold leading-tight">{current.title}</div>
              <div className="truncate text-[12.5px] text-muted">
                {room ? (room.kind === "tv" ? "Casting to TV · " : "Together · ") : ""}
                {current.artist}
              </div>
            </div>
          </button>
          <button onClick={() => toggleLike(current)} className="press hidden h-10 w-10 place-content-center sm:grid" aria-label={isLiked ? "Unlike" : "Like"}>
            {isLiked ? <HeartFillIcon size={20} className="text-accent" /> : <HeartIcon size={20} className="text-muted" />}
          </button>
          <button onClick={prev} className="press hidden h-10 w-10 place-content-center sm:grid" aria-label="Previous">
            <PrevIcon size={22} />
          </button>
          <button onClick={togglePlay} className="press grid h-10 w-10 place-content-center" aria-label={playing ? "Pause" : "Play"}>
            {loading && !playing ? <Spinner size={20} /> : playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
          </button>
          <button onClick={next} className="press grid h-10 w-10 place-content-center" aria-label="Next">
            <NextIcon size={24} />
          </button>
          <div className="hidden w-28 items-center gap-2 lg:flex">
            <button onClick={() => setVolume(volume === 0 ? 1 : 0)} aria-label="Mute" className="text-muted">
              {volume === 0 ? <VolumeOffIcon size={18} /> : <VolumeIcon size={18} />}
            </button>
            <input
              type="range"
              className="wv-range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              aria-label="Volume"
              onChange={(e) => setVolume(Number(e.target.value))}
              style={{ ["--p" as string]: `${volume * 100}%`, ["--fill" as string]: "var(--fg)", ["--track" as string]: "var(--line)" }}
            />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-line">
          <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

function Main() {
  const { tab, stack } = useApp();
  const ref = useRef<HTMLElement>(null);
  const saved = useRef(0);
  const [visited, setVisited] = useState<Record<Tab, boolean>>({ home: true, search: false, library: false });
  const detail = stack[stack.length - 1];

  useEffect(() => {
    setVisited((v) => (v[tab] ? v : { ...v, [tab]: true }));
    ref.current?.scrollTo({ top: 0 });
  }, [tab]);

  const lastLen = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (stack.length > lastLen.current) el.scrollTo({ top: 0 });
    else if (stack.length === 0 && lastLen.current > 0) requestAnimationFrame(() => el.scrollTo({ top: saved.current }));
    else if (stack.length > 0) el.scrollTo({ top: 0 });
    lastLen.current = stack.length;
  }, [stack.length]);

  return (
    <main
      ref={ref}
      onScroll={(e) => {
        if (!stack.length) saved.current = e.currentTarget.scrollTop;
      }}
      className="thin-scroll h-full overflow-y-auto lg:pl-[260px]"
    >
      <div className="mx-auto max-w-6xl pb-[calc(10rem+env(safe-area-inset-bottom))] lg:pb-36">
        <div hidden={!!detail}>
          <div hidden={tab !== "home"}>{visited.home && <HomeView />}</div>
          <div hidden={tab !== "search"}>{visited.search && <SearchView />}</div>
          <div hidden={tab !== "library"}>{visited.library && <LibraryView />}</div>
        </div>
        {detail && <CollectionView key={JSON.stringify(detail) + stack.length} detail={detail} />}
      </div>
    </main>
  );
}

function Shell() {
  const { openSheet, setTab, back } = useApp();
  const { needsGesture, resumeAudio } = usePlayer();
  void back;

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const room = sp.get("room");
    const tab = sp.get("tab");
    if (room || tab) window.history.replaceState(null, "", "/");
    if (tab === "search" || tab === "library") setTab(tab);
    if (room) openSheet({ type: "together", code: room.toUpperCase() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-bg">
      <Sidebar />
      <Main />
      <MiniPlayer />
      <TabBar />
      <NowPlaying />
      <SheetHost />
      {needsGesture && (
        <button
          onClick={resumeAudio}
          className="anim-pop fixed left-1/2 top-16 z-[90] -translate-x-1/2 rounded-full bg-accent px-6 py-3 text-[15px] font-bold text-white shadow-2xl"
        >
          Tap to start listening
        </button>
      )}
    </div>
  );
}

export function AppRoot() {
  return (
    <AppProvider>
      <PlayerProvider>
        <Shell />
      </PlayerProvider>
    </AppProvider>
  );
}
