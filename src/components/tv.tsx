"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fmtTime, type RoomSnapshot, type Track } from "@/lib/types";
import { LyricsView } from "./now-playing";
import { Logo } from "./icons";
import { Artwork } from "./ui";

const NAME = "Android TV";

export function TvScreen() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [code, setCode] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [needsStart, setNeedsStart] = useState(false);
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [members, setMembers] = useState<RoomSnapshot["members"]>([]);
  const [hostActive, setHostActive] = useState(false);
  const [bad, setBad] = useState(false);

  const clientId = useRef("");
  const trackRef = useRef<Track | null>(null);
  const pendingStart = useRef(0);
  const loadToken = useRef(0);
  const recv = useRef<{ s: NonNullable<RoomSnapshot["state"]>; now: number; at: number } | null>(null);
  const startedRef = useRef(false);

  const expected = useCallback(() => {
    const r = recv.current;
    if (!r) return 0;
    return r.s.playing ? r.s.position + (r.now - r.s.updatedAt) / 1000 + (performance.now() - r.at) / 1000 : r.s.position;
  }, []);

  const tryPlay = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    a.play().then(
      () => setNeedsStart(false),
      (e) => (e as Error).name === "NotAllowedError" && setNeedsStart(true),
    );
  }, []);

  const loadTrack = useCallback(
    async (t: Track, play: boolean) => {
      const a = audioRef.current;
      if (!a) return;
      const token = ++loadToken.current;
      trackRef.current = t;
      setTrack(t);
      setDuration(t.duration);
      let url = t.url;
      if (!url) {
        try {
          const qs = new URLSearchParams({ id: t.id, title: t.title, artist: t.artist, duration: String(t.duration || 0) });
          const r = await fetch(`/api/music/song?${qs}`);
          if (r.ok) url = ((await r.json()) as Track).url;
        } catch {}
      }
      if (token !== loadToken.current || !url) return;
      pendingStart.current = expected();
      a.src = url;
      a.load();
      if (play) tryPlay();
    },
    [expected, tryPlay],
  );

  const apply = useCallback(
    (snap: RoomSnapshot) => {
      const s = snap.state;
      const a = audioRef.current;
      if (!s || !a) return;
      recv.current = { s, now: snap.serverNow, at: performance.now() };
      if (!s.track) {
        a.pause();
        trackRef.current = null;
        setTrack(null);
        return;
      }
      if (trackRef.current?.id !== s.track.id) {
        loadTrack(s.track, s.playing);
        return;
      }
      setPlaying(s.playing);
      const exp = expected();
      if (isFinite(a.duration) && Math.abs(a.currentTime - exp) > 1.4) a.currentTime = Math.max(0, exp);
      if (s.playing && a.paused) tryPlay();
      else if (!s.playing && !a.paused) a.pause();
    },
    [expected, loadTrack, tryPlay],
  );

  // create / restore the TV room
  useEffect(() => {
    let id = localStorage.getItem("wv_tv_client");
    if (!id) {
      id = crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
      localStorage.setItem("wv_tv_client", id);
    }
    clientId.current = id;
    let alive = true;
    (async () => {
      const saved = localStorage.getItem("wv_tv_code");
      if (saved) {
        const r = await fetch(`/api/rooms/${saved}?clientId=${id}&role=tv&name=${encodeURIComponent(NAME)}`).catch(() => null);
        if (r?.ok && alive) {
          const snap = (await r.json()) as RoomSnapshot;
          if (snap.kind === "tv") return setCode(saved);
        }
      }
      const r = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId: id, name: NAME, kind: "tv" }),
      }).catch(() => null);
      if (!r?.ok) return alive && setBad(true);
      const d = await r.json();
      localStorage.setItem("wv_tv_code", d.code);
      if (alive) setCode(d.code);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // poll
  useEffect(() => {
    if (!code) return;
    let alive = true;
    let v: number | null = null;
    const tick = async () => {
      try {
        const qs = new URLSearchParams({ clientId: clientId.current, name: NAME, role: "tv" });
        if (v !== null) qs.set("v", String(v));
        const res = await fetch(`/api/rooms/${code}?${qs}`, { cache: "no-store" });
        if (!alive) return;
        if (res.status === 404) {
          localStorage.removeItem("wv_tv_code");
          location.reload();
          return;
        }
        const snap = (await res.json()) as RoomSnapshot;
        v = snap.version;
        setMembers(snap.members);
        setHostActive(snap.hostActive);
        if (snap.state) apply(snap);
        else if (snap.unchanged && recv.current?.s.playing) {
          const a = audioRef.current;
          if (a && isFinite(a.duration) && Math.abs(a.currentTime - expected()) > 2.5) a.currentTime = expected();
        }
      } catch {}
    };
    tick();
    const id = setInterval(tick, 1200);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [code, apply, expected]);

  // audio events
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setPosition(a.currentTime);
    const onMeta = () => {
      const t = recv.current ? expected() : pendingStart.current;
      if (t > 0 && isFinite(a.duration) && t < a.duration - 1) a.currentTime = t;
      setDuration(a.duration || trackRef.current?.duration || 0);
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("playing", onPlay);
    a.addEventListener("pause", onPause);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("playing", onPlay);
      a.removeEventListener("pause", onPause);
    };
  }, [expected]);

  // keep the TV awake while visible
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const req = async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        lock = await (navigator as any).wakeLock?.request("screen");
      } catch {}
    };
    if (started) req();
    return () => {
      lock?.release().catch(() => {});
    };
  }, [started]);

  const start = () => {
    startedRef.current = true;
    setStarted(true);
    setNeedsStart(false);
    const a = audioRef.current;
    if (a && trackRef.current && recv.current?.s.playing) {
      if (!a.src) loadTrack(trackRef.current, true);
      else a.play().catch(() => {});
    } else if (a) {
      // unlock audio with a user gesture
      a.muted = false;
    }
  };

  const phone = members.find((m) => m.role === "host");
  const dur = duration || track?.duration || 0;
  const pct = dur ? Math.min(100, (position / dur) * 100) : 0;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-white" style={{ colorScheme: "dark" }}>
      <audio ref={audioRef} preload="auto" playsInline />
      {track?.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={track.image} alt="" referrerPolicy="no-referrer" className="anim-drift absolute inset-0 h-full w-full object-cover opacity-80 blur-[90px] saturate-[1.9]" />
      ) : (
        <div className="anim-drift absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,#fa2d48_0%,transparent_45%),radial-gradient(circle_at_80%_80%,#7f2bff_0%,transparent_45%)] opacity-50 blur-3xl" />
      )}
      <div className="absolute inset-0 bg-gradient-to-br from-black/45 via-black/30 to-black/60" />

      {/* status */}
      <div className="absolute right-[3vw] top-[3vh] z-10 flex items-center gap-[1vw] rounded-full bg-white/10 px-[1.6vw] py-[1vh] text-[1.3vw] font-semibold backdrop-blur-xl">
        <span className={`h-[0.9vw] w-[0.9vw] rounded-full ${hostActive ? "bg-green-400" : "bg-yellow-400"}`} />
        {hostActive ? `Connected · ${phone?.name ?? "phone"}` : code ? `Code ${code}` : "Starting…"}
      </div>

      {!track ? (
        <div className="relative z-10 grid h-full place-content-center text-center">
          <div className="mx-auto mb-[3vh] aspect-square w-[7vw] [&>svg]:h-full [&>svg]:w-full"><Logo size={96} /></div>
          <h1 className="text-[4vw] font-extrabold tracking-tight">WayVibe TV</h1>
          <p className="mt-[1vh] text-[1.8vw] text-white/70">On your phone: Now Playing → Cast → enter this code</p>
          <div className="mt-[5vh] flex justify-center gap-[1.4vw]">
            {(code ?? "····").split("").map((c, i) => (
              <div key={i} className="grid h-[13vw] w-[10vw] place-content-center rounded-[1.6vw] bg-white/12 text-[8vw] font-extrabold tabular-nums shadow-2xl backdrop-blur-xl">
                {c}
              </div>
            ))}
          </div>
          {bad && <p className="mt-6 text-[1.6vw] text-red-300">Couldn&apos;t reach WayVibe. Check your connection.</p>}
          {!started && (
            <button
              autoFocus
              onClick={start}
              className="mx-auto mt-[6vh] rounded-full bg-white px-[3vw] py-[1.8vh] text-[1.8vw] font-bold text-black outline-none ring-white/40 focus:ring-8"
            >
              Press OK to enable sound
            </button>
          )}
          {started && <p className="mt-[6vh] text-[1.5vw] text-white/60">Waiting for your phone…</p>}
        </div>
      ) : (
        <div className="relative z-10 grid h-full grid-cols-[44%_1fr] items-center gap-[4vw] px-[5vw]">
          <div className="flex flex-col">
            <Artwork
              src={track.image}
              size={500}
              priority
              rounded="rounded-[1.8vw]"
              className={`aspect-square w-[32vw] shadow-[0_3vw_8vw_rgba(0,0,0,0.6)] transition-transform duration-700 ${playing ? "scale-100" : "scale-[0.9]"}`}
            />
            <div className="mt-[4vh] min-w-0">
              <div className="truncate text-[2.8vw] font-extrabold leading-tight tracking-tight">{track.title}</div>
              <div className="truncate text-[1.9vw] text-white/65">{track.artist}</div>
            </div>
            <div className="mt-[3vh] w-[32vw]">
              <div className="h-[0.5vw] overflow-hidden rounded-full bg-white/25">
                <div className="h-full rounded-full bg-white transition-[width] duration-300 ease-linear" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-[0.8vh] flex justify-between text-[1.2vw] font-medium tabular-nums text-white/60">
                <span>{fmtTime(position)}</span>
                <span>-{fmtTime(Math.max(0, dur - position))}</span>
              </div>
            </div>
          </div>
          <div className="h-[84vh]">
            <LyricsView track={track} position={position} sizeClass="text-[3.3vw] leading-[1.14]" />
          </div>
        </div>
      )}

      {track && needsStart && (
        <div className="absolute inset-0 z-20 grid place-content-center bg-black/60 backdrop-blur-md">
          <button
            autoFocus
            onClick={start}
            className="rounded-full bg-white px-[4vw] py-[2.4vh] text-[2.4vw] font-bold text-black outline-none ring-white/40 focus:ring-8"
          >
            Press OK to start playback
          </button>
        </div>
      )}
      {track && !started && !needsStart && (
        <button onClick={start} className="absolute bottom-[3vh] left-1/2 z-10 -translate-x-1/2 rounded-full bg-white/15 px-[2vw] py-[1vh] text-[1.2vw] font-semibold backdrop-blur-xl" autoFocus>
          Press OK to enable sound
        </button>
      )}
      {code && track && (
        <div className="absolute bottom-[3vh] left-[3vw] z-10 text-[1.1vw] font-medium text-white/50">WayVibe TV · {code}</div>
      )}
    </div>
  );
}
