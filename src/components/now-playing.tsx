"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fmtTime, type LyricsData, type Track } from "@/lib/types";
import { useApp } from "./app-context";
import { usePlayer, useProgress } from "./player-context";
import { Artwork, EqBars, RangeBar, Spinner } from "./ui";
import {
  CastIcon,
  ChevronDownIcon,
  HeartFillIcon,
  HeartIcon,
  LyricsIcon,
  MoreIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  QueueIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  UsersIcon,
  VolumeIcon,
  VolumeLowIcon,
  VolumeOffIcon,
  CloseIcon,
} from "./icons";

const lyricsCache = new Map<string, LyricsData>();

export function useLyrics(track: Track | null) {
  const [data, setData] = useState<LyricsData | null>(null);
  const [loading, setLoading] = useState(false);
  const id = track?.id;
  useEffect(() => {
    if (!track) return;
    const hit = lyricsCache.get(track.id);
    if (hit) {
      setData(hit);
      setLoading(false);
      return;
    }
    let alive = true;
    setData(null);
    setLoading(true);
    const qs = new URLSearchParams({
      id: track.id,
      title: track.title,
      artist: track.artist,
      album: track.album ?? "",
      duration: String(track.duration || 0),
    });
    fetch(`/api/music/lyrics?${qs}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: LyricsData) => {
        lyricsCache.set(track.id, d);
        if (alive) setData(d);
      })
      .catch(() => alive && setData({ synced: null, plain: null }))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return { data, loading };
}

export function LyricsPanel({ track, big = false }: { track: Track; big?: boolean }) {
  const { position } = useProgress();
  const { seek } = usePlayer();
  return <LyricsView track={track} position={position} onSeek={seek} big={big} />;
}

export function LyricsView({
  track,
  position,
  onSeek,
  big = false,
  sizeClass,
}: {
  track: Track;
  position: number;
  onSeek?: (t: number) => void;
  big?: boolean;
  sizeClass?: string;
}) {
  const { data, loading } = useLyrics(track);
  const box = useRef<HTMLDivElement>(null);
  const lines = useRef<(HTMLButtonElement | null)[]>([]);
  const synced = data?.synced;

  const active = useMemo(() => {
    if (!synced) return -1;
    let lo = 0;
    let hi = synced.length - 1;
    let ans = -1;
    const p = position + 0.3;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (synced[mid].t <= p) {
        ans = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return ans;
  }, [synced, position]);

  useEffect(() => {
    const el = lines.current[active];
    const c = box.current;
    if (!el || !c || c.offsetParent === null) return;
    c.scrollTo({ top: el.offsetTop - c.clientHeight * 0.32, behavior: "smooth" });
  }, [active]);

  useEffect(() => {
    box.current?.scrollTo({ top: 0 });
  }, [track.id]);

  const mask = { maskImage: "linear-gradient(to bottom, transparent 0, #000 9%, #000 88%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 9%, #000 88%, transparent 100%)" };
  const size = sizeClass ?? (big ? "text-[44px] leading-[1.15]" : "text-[26px] leading-[1.2] sm:text-[32px]");

  if (loading || (!data && track)) {
    return (
      <div className="grid h-full place-content-center text-white/60">
        <Spinner size={26} />
      </div>
    );
  }
  if (!data || (!synced && !data.plain)) {
    return (
      <div className="grid h-full place-content-center px-6 text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-content-center rounded-2xl bg-white/10 text-white/70">
          <LyricsIcon size={26} />
        </div>
        <p className="text-lg font-semibold">No lyrics yet</p>
        <p className="mt-1 text-sm text-white/60">We couldn&apos;t find lyrics for this song.</p>
      </div>
    );
  }

  if (synced) {
    return (
      <div ref={box} className="no-scrollbar h-full overflow-y-auto px-1 py-[30vh]" style={mask}>
        {synced.map((l, i) => {
          const d = Math.abs(i - active);
          const isActive = i === active;
          return (
            <button
              key={i}
              ref={(el) => {
                lines.current[i] = el;
              }}
              onClick={() => onSeek?.(l.t)}
              className={`block w-full origin-left py-2 text-left font-extrabold tracking-tight transition-all duration-500 ease-out ${size} ${
                isActive ? "scale-100 text-white opacity-100" : "scale-[0.96] text-white opacity-30 hover:opacity-60"
              }`}
              style={{ filter: isActive ? "none" : `blur(${Math.min(d * 0.45, 1.6)}px)` }}
            >
              {l.text || "♪"}
            </button>
          );
        })}
        <p className="pt-10 text-xs text-white/40">Synced lyrics · {data.source}</p>
      </div>
    );
  }

  return (
    <div ref={box} className="no-scrollbar h-full overflow-y-auto px-1 py-6" style={mask}>
      <p className={`whitespace-pre-wrap font-bold tracking-tight text-white/90 ${sizeClass ?? (big ? "text-[32px] leading-snug" : "text-[22px] leading-snug sm:text-[26px]")}`}>
        {data.plain}
      </p>
      <p className="pt-8 text-xs text-white/40">Lyrics · {data.source}</p>
    </div>
  );
}

function QueuePanel() {
  const { queue, index, jump, removeAt, playing, shuffle, repeat, room } = usePlayer();
  const cur = useRef<HTMLDivElement>(null);
  useEffect(() => {
    cur.current?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <div className="no-scrollbar h-full overflow-y-auto py-2">
      <div className="mb-2 flex items-center justify-between px-1">
        <h3 className="text-[22px] font-bold">{room?.role === "guest" ? "Host's queue" : "Up Next"}</h3>
        <span className="text-xs font-medium text-white/60">
          {shuffle ? "Shuffle · " : ""}
          {repeat === "off" ? "" : repeat === "all" ? "Repeat all · " : "Repeat one · "}
          {queue.length} songs
        </span>
      </div>
      {queue.map((t, i) => (
        <div
          key={`${t.id}-${i}`}
          ref={i === index ? cur : undefined}
          className={`group flex items-center gap-3 rounded-xl px-2 py-1.5 ${i === index ? "bg-white/10" : "hover:bg-white/5"}`}
        >
          <button onClick={() => jump(i)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
            <div className="relative">
              <Artwork src={t.image} className="h-11 w-11" rounded="rounded-md" />
              {i === index && (
                <div className="absolute inset-0 grid place-content-center bg-black/50">
                  <EqBars playing={playing} />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[15px] font-medium">{t.title}</div>
              <div className="truncate text-[13px] text-white/60">{t.artist}</div>
            </div>
          </button>
          {i !== index && room?.role !== "guest" && (
            <button
              onClick={() => removeAt(i)}
              className="press grid h-8 w-8 place-content-center rounded-full text-white/50 hover:text-white"
              aria-label={`Remove ${t.title}`}
            >
              <CloseIcon size={16} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function NowPlaying() {
  const { npOpen, back, liked, toggleLike, openSheet } = useApp();
  const p = usePlayer();
  const { position, duration } = useProgress();
  const [panel, setPanel] = useState<"art" | "lyrics" | "queue">("art");
  const t = p.current;

  useEffect(() => {
    if (!npOpen) setPanel("art");
  }, [npOpen]);

  if (!npOpen || !t) return null;

  const isLiked = liked.has(t.id);
  const guest = p.room?.role === "guest";
  const dur = duration || t.duration || 0;
  const VolIcon = p.volume === 0 ? VolumeOffIcon : p.volume < 0.5 ? VolumeLowIcon : VolumeIcon;

  const pill = (on: boolean) =>
    `press grid h-11 w-11 place-content-center rounded-full transition-colors ${on ? "bg-white text-black" : "text-white/80 hover:text-white"}`;

  return (
    <div className="anim-slide-up fixed inset-0 z-[60] overflow-hidden bg-[#111] text-white" role="dialog" aria-label="Now playing">
      {/* ambient background */}
      {t.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={t.image}
          alt=""
          referrerPolicy="no-referrer"
          className="anim-drift pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 blur-[70px] saturate-[1.8]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/25 to-black/60" />

      <div className="pt-safe pb-safe relative mx-auto flex h-full max-w-6xl flex-col px-6 sm:px-10">
        {/* top bar */}
        <div className="flex items-center justify-between pb-1 pt-3">
          <button onClick={back} className="press grid h-10 w-10 place-content-center rounded-full bg-white/15 backdrop-blur" aria-label="Close player">
            <ChevronDownIcon size={22} />
          </button>
          <div className="min-w-0 px-2 text-center text-[12px] font-semibold uppercase tracking-wider text-white/70">
            {p.room ? (
              p.room.kind === "tv" ? (
                <span>Casting to TV</span>
              ) : p.room.role === "guest" ? (
                <span>Listening with {p.room.hostName ?? "host"}</span>
              ) : (
                <span>Hosting · {p.room.members.length} listening</span>
              )
            ) : (
              <span className="mx-auto block h-1 w-10 rounded-full bg-white/30" />
            )}
          </div>
          <button
            onClick={() => openSheet({ type: "menu", track: t })}
            className="press grid h-10 w-10 place-content-center rounded-full bg-white/15 backdrop-blur"
            aria-label="More"
          >
            <MoreIcon size={20} />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(320px,420px)_1fr] lg:content-center lg:items-center lg:gap-x-20">
          {/* artwork */}
          <div
            className={`${
              panel === "art" ? "flex min-h-0 flex-1 items-center justify-center py-4" : "hidden"
            } lg:col-start-1 lg:row-start-1 lg:flex lg:flex-none lg:py-0`}
          >
            <Artwork
              src={t.image}
              size={500}
              priority
              className={`aspect-square w-full max-w-[min(100%,44dvh)] shadow-2xl shadow-black/50 transition-transform duration-500 lg:max-w-none ${
                p.playing ? "scale-100" : "scale-[0.88]"
              }`}
              rounded="rounded-2xl"
            />
          </div>

          {/* compact header (mobile, lyrics/queue panels) */}
          <div className={`${panel === "art" ? "hidden" : "flex"} items-center gap-3 py-3 lg:hidden`}>
            <Artwork src={t.image} className="h-14 w-14 shrink-0" rounded="rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[17px] font-bold">{t.title}</div>
              <div className="truncate text-[15px] text-white/65">{t.artist}</div>
            </div>
            <button onClick={() => toggleLike(t)} className="press grid h-10 w-10 place-content-center" aria-label={isLiked ? "Unlike" : "Like"}>
              {isLiked ? <HeartFillIcon size={22} className="text-accent" /> : <HeartIcon size={22} />}
            </button>
          </div>

          {/* lyrics / queue panel */}
          <div
            className={`${
              panel === "art" ? "hidden" : "block min-h-0 flex-1"
            } lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:block lg:h-[74dvh]`}
          >
            {panel === "queue" ? <QueuePanel /> : <LyricsPanel track={t} big />}
          </div>

          {/* controls */}
          <div className="shrink-0 pb-4 lg:col-start-1 lg:row-start-2 lg:pt-6">
            <div className={`${panel === "art" ? "flex" : "hidden"} items-center gap-3 pb-2 lg:flex`}>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[22px] font-bold leading-tight">{t.title}</div>
                <div className="truncate text-[18px] text-white/65">{t.artist}</div>
              </div>
              <button onClick={() => toggleLike(t)} className="press grid h-11 w-11 place-content-center rounded-full bg-white/15" aria-label={isLiked ? "Unlike" : "Like"}>
                {isLiked ? <HeartFillIcon size={22} className="text-accent" /> : <HeartIcon size={22} />}
              </button>
            </div>

            <RangeBar
              value={position}
              max={dur}
              onCommit={p.seek}
              label="Seek"
              disabled={guest}
              track="rgba(255,255,255,0.25)"
            />
            <div className="-mt-1 flex justify-between text-[12px] font-medium tabular-nums text-white/55">
              <span>{fmtTime(position)}</span>
              <span>{p.loading ? <Spinner size={11} /> : `-${fmtTime(Math.max(0, dur - position))}`}</span>
            </div>

            <div className="mt-2 flex items-center justify-between sm:px-6 lg:px-2">
              <button onClick={p.toggleShuffle} className={pill(p.shuffle)} aria-label="Shuffle" aria-pressed={p.shuffle}>
                <ShuffleIcon size={20} />
              </button>
              <button onClick={p.prev} className="press grid h-14 w-14 place-content-center" aria-label="Previous">
                <PrevIcon size={34} />
              </button>
              <button
                onClick={p.togglePlay}
                className="press grid h-[72px] w-[72px] place-content-center rounded-full bg-white text-black shadow-xl"
                aria-label={p.playing ? "Pause" : "Play"}
              >
                {p.loading && !p.playing ? <Spinner size={28} /> : p.playing ? <PauseIcon size={34} /> : <PlayIcon size={34} className="translate-x-[2px]" />}
              </button>
              <button onClick={p.next} className="press grid h-14 w-14 place-content-center" aria-label="Next">
                <NextIcon size={34} />
              </button>
              <button onClick={p.cycleRepeat} className={pill(p.repeat !== "off")} aria-label={`Repeat ${p.repeat}`}>
                {p.repeat === "one" ? <RepeatOneIcon size={20} /> : <RepeatIcon size={20} />}
              </button>
            </div>

            <div className="mt-3 hidden items-center gap-3 px-2 lg:flex">
              <VolIcon size={18} className="text-white/60" />
              <RangeBar value={p.volume} max={1} onChange={p.setVolume} onCommit={p.setVolume} label="Volume" />
            </div>

            <div className="mt-3 flex items-center justify-center gap-3 sm:gap-6">
              <button onClick={() => setPanel(panel === "lyrics" ? "art" : "lyrics")} className={`${pill(panel === "lyrics")} lg:hidden`} aria-label="Lyrics" aria-pressed={panel === "lyrics"}>
                <LyricsIcon size={22} />
              </button>
              <button onClick={() => openSheet({ type: "cast" })} className={pill(p.room?.kind === "tv")} aria-label="Cast to TV">
                <CastIcon size={22} />
              </button>
              <button onClick={() => openSheet({ type: "together" })} className={pill(p.room?.kind === "party")} aria-label="Listen together">
                <UsersIcon size={22} />
              </button>
              <button onClick={() => setPanel(panel === "queue" ? "art" : "queue")} className={pill(panel === "queue")} aria-label="Queue" aria-pressed={panel === "queue"}>
                <QueueIcon size={22} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
