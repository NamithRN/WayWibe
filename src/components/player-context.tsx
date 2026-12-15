"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useApp } from "./app-context";
import type { RoomSnapshot, Track } from "@/lib/types";

export type RoomInfo = {
  code: string;
  kind: "party" | "tv";
  role: "host" | "guest";
  hostName: string | null;
  hostActive: boolean;
  members: { name: string; role: string; clientId: string }[];
};

type Repeat = "off" | "all" | "one";

type PlayerCtx = {
  current: Track | null;
  queue: Track[];
  index: number;
  playing: boolean;
  loading: boolean;
  shuffle: boolean;
  repeat: Repeat;
  volume: number;
  room: RoomInfo | null;
  needsGesture: boolean;
  recent: Track[];
  playTrack: (t: Track) => void;
  playQueue: (tracks: Track[], start?: number, opts?: { shuffle?: boolean }) => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;
  jump: (i: number) => void;
  playNext: (t: Track) => void;
  enqueue: (t: Track) => void;
  removeAt: (i: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (v: number) => void;
  createRoom: () => Promise<string | null>;
  joinRoom: (code: string) => Promise<boolean>;
  leaveRoom: () => Promise<void>;
  connectTv: (code: string) => Promise<boolean>;
  resumeAudio: () => void;
};

type Progress = { position: number; duration: number };

const Ctx = createContext<PlayerCtx | null>(null);
const ProgressCtx = createContext<Progress>({ position: 0, duration: 0 });

export const usePlayer = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("usePlayer outside provider");
  return c;
};
export const useProgress = () => useContext(ProgressCtx);

const strip = (t: Track): Track => {
  const { url: _u, ...rest } = t;
  void _u;
  return rest;
};

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const { toast, clientId, displayName } = useApp();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [current, setCurrent] = useState<Track | null>(null);
  const [queue, setQueueState] = useState<Track[]>([]);
  const [index, setIndexState] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>("off");
  const [volume, setVolumeState] = useState(1);
  const [room, setRoomState] = useState<RoomInfo | null>(null);
  const [needsGesture, setNeedsGesture] = useState(false);
  const [recent, setRecent] = useState<Track[]>([]);
  const [progress, setProgress] = useState<Progress>({ position: 0, duration: 0 });

  // live mirror for callbacks / audio events
  const r = useRef({
    current: null as Track | null,
    queue: [] as Track[],
    index: -1,
    shuffle: false,
    repeat: "off" as Repeat,
    room: null as RoomInfo | null,
    clientId: "",
    name: "",
  });
  r.current.clientId = clientId;
  r.current.name = displayName;

  const loadToken = useRef(0);
  const pendingStart = useRef(0);
  const loadingTrack = useRef(false);
  const failStreak = useRef(0);
  const errRetry = useRef<string | null>(null);
  const resolveCache = useRef(new Map<string, Track>());
  const recvRef = useRef<{ state: NonNullable<RoomSnapshot["state"]>; serverNow: number; at: number } | null>(null);
  const lastMs = useRef(0);

  const setQ = useCallback((q: Track[], i: number) => {
    r.current.queue = q;
    r.current.index = i;
    setQueueState(q);
    setIndexState(i);
  }, []);

  const setRoom = useCallback((info: RoomInfo | null) => {
    r.current.room = info;
    setRoomState(info);
  }, []);

  /* ---------- resolve ---------- */
  const ensurePlayable = useCallback(async (t: Track): Promise<Track> => {
    if (t.url) return t;
    const hit = resolveCache.current.get(t.id);
    if (hit) return { ...hit };
    const qs = new URLSearchParams({
      id: t.id,
      title: t.title,
      artist: t.artist,
      duration: String(t.duration || 0),
    });
    const res = await fetch(`/api/music/song?${qs}`);
    if (!res.ok) throw new Error("unavailable");
    const full = (await res.json()) as Track;
    resolveCache.current.set(t.id, full);
    return { ...full };
  }, []);

  /* ---------- room push (host) ---------- */
  const pushRoom = useCallback(async () => {
    const room = r.current.room;
    const audio = audioRef.current;
    if (!room || room.role !== "host" || !audio || loadingTrack.current) return;
    const q = r.current.queue;
    const idx = r.current.index;
    const start = Math.max(0, idx - 3);
    const state = {
      track: r.current.current,
      queue: q.slice(start, start + 60),
      index: idx - start,
      playing: !audio.paused && !audio.ended,
      position: audio.currentTime || 0,
    };
    try {
      await fetch(`/api/rooms/${room.code}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "state", clientId: r.current.clientId, state }),
      });
    } catch {}
  }, []);

  /* ---------- core: start a track ---------- */
  const startTrack = useCallback(
    async (idx: number, opts: { startAt?: number; autoplay?: boolean } = {}) => {
      const audio = audioRef.current;
      const t = r.current.queue[idx];
      if (!audio || !t) return;
      const token = ++loadToken.current;
      r.current.index = idx;
      setIndexState(idx);
      r.current.current = t;
      setCurrent(t);
      setLoading(true);
      loadingTrack.current = true;
      setProgress({ position: opts.startAt ?? 0, duration: t.duration });

      let playable: Track;
      try {
        playable = await ensurePlayable(t);
      } catch {
        if (token !== loadToken.current) return;
        setLoading(false);
        loadingTrack.current = false;
        toast(`“${t.title}” isn't available right now`);
        const room = r.current.room;
        if (!(room && room.role === "guest") && failStreak.current++ < 4 && idx + 1 < r.current.queue.length) {
          startTrack(idx + 1, { autoplay: opts.autoplay });
        }
        return;
      }
      if (token !== loadToken.current) return;
      failStreak.current = 0;
      errRetry.current = null;

      if (playable !== t) {
        const nq = r.current.queue.slice();
        if (nq[idx]?.id === t.id) {
          nq[idx] = playable;
          r.current.queue = nq;
          setQueueState(nq);
        }
      }
      r.current.current = playable;
      setCurrent(playable);
      pendingStart.current = opts.startAt ?? 0;
      audio.src = playable.url!;
      audio.load();
      setRecent((prev) => {
        const next = [strip(playable), ...prev.filter((x) => x.id !== playable.id)].slice(0, 20);
        try {
          localStorage.setItem("wv_recent", JSON.stringify(next));
        } catch {}
        return next;
      });

      if (opts.autoplay !== false) {
        try {
          await audio.play();
          setNeedsGesture(false);
        } catch (e) {
          if ((e as Error).name === "NotAllowedError") setNeedsGesture(true);
        }
      }

      // warm the next track
      const nxt = r.current.queue[idx + 1];
      if (nxt && !nxt.url) ensurePlayable(nxt).catch(() => {});
    },
    [ensurePlayable, toast],
  );

  /* ---------- guest helpers ---------- */
  const guestExpected = useCallback((): number | null => {
    const rv = recvRef.current;
    if (!rv) return null;
    const s = rv.state;
    if (!s.playing) return s.position;
    return s.position + (rv.serverNow - s.updatedAt) / 1000 + (performance.now() - rv.at) / 1000;
  }, []);

  const applyRoomState = useCallback(
    (snap: RoomSnapshot) => {
      const s = snap.state;
      const audio = audioRef.current;
      if (!s || !audio) return;
      recvRef.current = { state: s, serverNow: snap.serverNow, at: performance.now() };
      const exp = guestExpected() ?? 0;

      if (s.track && r.current.current?.id !== s.track.id) {
        r.current.queue = s.queue;
        setQueueState(s.queue);
        r.current.index = s.index;
        setIndexState(s.index);
        const q = s.queue.slice();
        if (q[s.index]?.id !== s.track.id) {
          q.splice(Math.max(0, s.index), 0, s.track);
          r.current.queue = q;
          setQueueState(q);
        }
        startTrack(Math.max(0, r.current.queue.findIndex((x) => x.id === s.track!.id)), {
          startAt: exp,
          autoplay: s.playing,
        });
        return;
      }
      if (JSON.stringify(s.queue.map((x) => x.id)) !== JSON.stringify(r.current.queue.map((x) => x.id))) {
        r.current.queue = s.queue;
        setQueueState(s.queue);
        r.current.index = s.index;
        setIndexState(s.index);
      }
      if (loadingTrack.current) return;
      if (Math.abs(audio.currentTime - exp) > 1.4 && isFinite(audio.duration || NaN)) {
        audio.currentTime = Math.max(0, exp);
      }
      if (s.playing && audio.paused) {
        audio.play().then(
          () => setNeedsGesture(false),
          (e) => (e as Error).name === "NotAllowedError" && setNeedsGesture(true),
        );
      } else if (!s.playing && !audio.paused) audio.pause();
    },
    [guestExpected, startTrack],
  );

  const guard = useCallback(() => {
    const room = r.current.room;
    if (room && room.role === "guest") {
      toast("The host controls playback. Leave the session to play your own music.");
      return false;
    }
    return true;
  }, [toast]);

  /* ---------- transport ---------- */
  const playQueue = useCallback(
    (tracks: Track[], start = 0, opts: { shuffle?: boolean } = {}) => {
      if (!guard() || !tracks.length) return;
      let s = start;
      if (opts.shuffle) {
        r.current.shuffle = true;
        setShuffle(true);
        s = Math.floor(Math.random() * tracks.length);
      }
      setQ(tracks, s);
      startTrack(s);
    },
    [guard, setQ, startTrack],
  );

  const playTrack = useCallback((t: Track) => playQueue([t], 0), [playQueue]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !r.current.current || !guard()) return;
    if (!audio.src || audio.error) {
      startTrack(Math.max(0, r.current.index));
      return;
    }
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }, [guard, startTrack]);

  const next = useCallback(
    (auto = false) => {
      const audio = audioRef.current;
      const q = r.current.queue;
      const i = r.current.index;
      if (!audio || !q.length) return;
      if (auto && r.current.repeat === "one") {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      let ni = i + 1;
      if (r.current.shuffle && q.length > 1) {
        do ni = Math.floor(Math.random() * q.length);
        while (ni === i);
      }
      if (ni >= q.length) {
        if (r.current.repeat === "all" || !auto) ni = 0;
        else {
          audio.pause();
          audio.currentTime = 0;
          return;
        }
      }
      startTrack(ni);
    },
    [startTrack],
  );

  const nextPublic = useCallback(() => {
    if (guard()) next(false);
  }, [guard, next]);

  const prev = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !guard()) return;
    if (audio.currentTime > 3 || r.current.index <= 0) {
      audio.currentTime = 0;
      if (r.current.index <= 0 && audio.paused) audio.play().catch(() => {});
      return;
    }
    startTrack(r.current.index - 1);
  }, [guard, startTrack]);

  const seek = useCallback(
    (sec: number) => {
      const audio = audioRef.current;
      if (!audio || !guard()) return;
      audio.currentTime = sec;
      setProgress((p) => ({ ...p, position: sec }));
    },
    [guard],
  );

  const jump = useCallback(
    (i: number) => {
      if (guard()) startTrack(i);
    },
    [guard, startTrack],
  );

  const playNext = useCallback(
    (t: Track) => {
      if (!guard()) return;
      if (!r.current.queue.length) return playQueue([t], 0);
      const q = r.current.queue.slice();
      q.splice(r.current.index + 1, 0, t);
      setQ(q, r.current.index);
      toast("Playing next");
      pushRoom();
    },
    [guard, playQueue, setQ, toast, pushRoom],
  );

  const enqueue = useCallback(
    (t: Track) => {
      if (!guard()) return;
      if (!r.current.queue.length) return playQueue([t], 0);
      setQ([...r.current.queue, t], r.current.index);
      toast("Added to queue");
      pushRoom();
    },
    [guard, playQueue, setQ, toast, pushRoom],
  );

  const removeAt = useCallback(
    (i: number) => {
      if (!guard() || i === r.current.index) return;
      const q = r.current.queue.slice();
      q.splice(i, 1);
      setQ(q, i < r.current.index ? r.current.index - 1 : r.current.index);
      pushRoom();
    },
    [guard, setQ, pushRoom],
  );

  const toggleShuffle = useCallback(() => {
    r.current.shuffle = !r.current.shuffle;
    setShuffle(r.current.shuffle);
  }, []);

  const cycleRepeat = useCallback(() => {
    const n: Repeat = r.current.repeat === "off" ? "all" : r.current.repeat === "all" ? "one" : "off";
    r.current.repeat = n;
    setRepeat(n);
  }, []);

  const setVolume = useCallback((v: number) => {
    setVolumeState(v);
    if (audioRef.current) audioRef.current.volume = v;
    try {
      localStorage.setItem("wv_vol", String(v));
    } catch {}
  }, []);

  const resumeAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const exp = guestExpected();
    if (exp !== null && isFinite(audio.duration || NaN)) audio.currentTime = exp;
    audio.play().then(() => setNeedsGesture(false)).catch(() => {});
  }, [guestExpected]);

  /* ---------- rooms ---------- */
  const leaveLocal = useCallback(() => {
    const audio = audioRef.current;
    const was = r.current.room;
    setRoom(null);
    recvRef.current = null;
    if (audio) {
      audio.muted = false;
      if (was?.role === "guest") {
        audio.pause();
      }
    }
  }, [setRoom]);

  const createRoom = useCallback(async () => {
    if (r.current.room) return r.current.room.code;
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId: r.current.clientId, name: r.current.name, kind: "party" }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      setRoom({
        code: d.code,
        kind: "party",
        role: "host",
        hostName: r.current.name,
        hostActive: true,
        members: [{ name: r.current.name, role: "host", clientId: r.current.clientId }],
      });
      setTimeout(pushRoom, 300);
      return d.code as string;
    } catch {
      toast("Couldn't start the session. Try again.");
      return null;
    }
  }, [setRoom, pushRoom, toast]);

  const joinRoom = useCallback(
    async (codeRaw: string) => {
      const code = codeRaw.trim().toUpperCase();
      if (!code) return false;
      try {
        const qs = new URLSearchParams({ clientId: r.current.clientId, name: r.current.name, role: "guest" });
        const res = await fetch(`/api/rooms/${code}?${qs}`, { cache: "no-store" });
        if (res.status === 404) {
          toast("No session found with that code");
          return false;
        }
        const snap = (await res.json()) as RoomSnapshot;
        if (snap.kind === "tv") {
          toast("That's a TV code — use Cast to connect.");
          return false;
        }
        if (snap.hostClientId === r.current.clientId) {
          toast("You're the host of this session");
          return false;
        }
        const audio = audioRef.current;
        if (audio) audio.muted = false;
        setRoom({
          code,
          kind: "party",
          role: "guest",
          hostName: snap.hostName,
          hostActive: snap.hostActive,
          members: snap.members,
        });
        toast(`Joined ${snap.hostName ?? "session"}`);
        if (snap.state) applyRoomState(snap);
        return true;
      } catch {
        toast("Couldn't join the session");
        return false;
      }
    },
    [applyRoomState, setRoom, toast],
  );

  const connectTv = useCallback(
    async (codeRaw: string) => {
      const code = codeRaw.trim().toUpperCase();
      if (!/^\d{4}$/.test(code)) {
        toast("Enter the 4-digit code shown on your TV");
        return false;
      }
      try {
        const res = await fetch(`/api/rooms/${code}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "claim", clientId: r.current.clientId, name: r.current.name }),
        });
        if (res.status === 404) {
          toast("No TV found with that code");
          return false;
        }
        if (!res.ok) throw new Error();
        const snap = (await res.json()) as RoomSnapshot;
        if (snap.kind !== "tv") {
          toast("That isn't a TV code");
          return false;
        }
        const audio = audioRef.current;
        if (audio) audio.muted = true;
        setRoom({
          code,
          kind: "tv",
          role: "host",
          hostName: r.current.name,
          hostActive: true,
          members: snap.members,
        });
        toast("Connected to your TV");
        setTimeout(pushRoom, 250);
        return true;
      } catch {
        toast("Couldn't connect to the TV");
        return false;
      }
    },
    [pushRoom, setRoom, toast],
  );

  const leaveRoom = useCallback(async () => {
    const room = r.current.room;
    if (!room) return;
    const action = room.role === "host" && room.kind === "party" ? "end" : "leave";
    leaveLocal();
    try {
      await fetch(`/api/rooms/${room.code}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, clientId: r.current.clientId }),
      });
    } catch {}
  }, [leaveLocal]);

  // poll the room (guest: follow state; host: refresh members)
  const roomCode = room?.code;
  const roomRole = room?.role;
  useEffect(() => {
    if (!roomCode || !roomRole || !clientId) return;
    let alive = true;
    let v: number | null = null;
    const tick = async () => {
      try {
        const qs = new URLSearchParams({ clientId, name: displayName, role: "guest" });
        if (roomRole === "guest" && v !== null) qs.set("v", String(v));
        if (roomRole === "host") qs.set("slim", "1");
        const res = await fetch(`/api/rooms/${roomCode}?${qs}`, { cache: "no-store" });
        if (!alive) return;
        if (res.status === 404) {
          toast(roomRole === "guest" ? "The host ended the session" : "Session ended");
          leaveLocal();
          return;
        }
        if (!res.ok) return;
        const snap = (await res.json()) as RoomSnapshot;
        v = snap.version;
        const cur = r.current.room;
        if (cur && cur.code === snap.code) {
          const sig = (m: RoomInfo["members"]) => m.map((x) => x.clientId + x.role).sort().join();
          if (
            sig(cur.members) !== sig(snap.members) ||
            cur.hostActive !== snap.hostActive ||
            cur.hostName !== snap.hostName
          ) {
            setRoom({ ...cur, members: snap.members, hostActive: snap.hostActive, hostName: snap.hostName });
          }
        }
        if (roomRole === "guest" && snap.state) applyRoomState(snap);
        else if (roomRole === "guest" && snap.unchanged) {
          // keep drifting clock in sync with the extrapolated host position
          const audio = audioRef.current;
          const exp = guestExpected();
          if (audio && exp !== null && !loadingTrack.current && recvRef.current?.state.playing) {
            if (Math.abs(audio.currentTime - exp) > 2.5) audio.currentTime = exp;
          }
        }
        if (roomRole === "host" && snap.kind === "tv" && snap.hostClientId !== clientId) {
          toast("Another device took over the TV");
          leaveLocal();
        }
      } catch {}
    };
    tick();
    const id = setInterval(tick, roomRole === "guest" ? 1500 : 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [roomCode, roomRole, clientId, displayName, applyRoomState, guestExpected, leaveLocal, setRoom, toast]);

  // host heartbeat
  useEffect(() => {
    if (!roomCode || roomRole !== "host") return;
    const id = setInterval(pushRoom, 4000);
    return () => clearInterval(id);
  }, [roomCode, roomRole, pushRoom]);

  /* ---------- audio element events ---------- */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      const v = Number(localStorage.getItem("wv_vol") ?? "1");
      if (isFinite(v)) {
        audio.volume = Math.min(1, Math.max(0, v));
        setVolumeState(audio.volume);
      }
      const rec = JSON.parse(localStorage.getItem("wv_recent") ?? "[]");
      if (Array.isArray(rec)) setRecent(rec);
    } catch {}

    const onTime = () => {
      const d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : (r.current.current?.duration ?? 0);
      setProgress({ position: audio.currentTime, duration: d });
      const now = Date.now();
      if (now - lastMs.current > 1000 && "mediaSession" in navigator && d > 0) {
        lastMs.current = now;
        try {
          navigator.mediaSession.setPositionState({
            duration: d,
            position: Math.min(audio.currentTime, d),
            playbackRate: audio.playbackRate,
          });
        } catch {}
      }
      // warm the next track at 50%
      if (d && audio.currentTime / d > 0.5) {
        const nxt = r.current.queue[r.current.index + 1];
        if (nxt && !nxt.url && !resolveCache.current.has(nxt.id)) {
          resolveCache.current.set(nxt.id, nxt);
          fetch(
            `/api/music/song?${new URLSearchParams({ id: nxt.id, title: nxt.title, artist: nxt.artist, duration: String(nxt.duration || 0) })}`,
          )
            .then((x) => (x.ok ? x.json() : null))
            .then((full) => {
              if (full) resolveCache.current.set(nxt.id, full);
              else resolveCache.current.delete(nxt.id);
            })
            .catch(() => resolveCache.current.delete(nxt.id));
        }
      }
    };
    const onMeta = () => {
      const room = r.current.room;
      let target = pendingStart.current;
      if (room?.role === "guest") target = guestExpected() ?? target;
      if (target > 0 && isFinite(audio.duration) && target < audio.duration - 1) audio.currentTime = target;
      pendingStart.current = 0;
      setProgress({ position: audio.currentTime, duration: audio.duration || r.current.current?.duration || 0 });
    };
    const onPlaying = () => {
      setPlaying(true);
      setLoading(false);
      if (loadingTrack.current) {
        loadingTrack.current = false;
        pushRoom();
      } else pushRoom();
    };
    const onPause = () => {
      setPlaying(false);
      if (!audio.ended) pushRoom();
    };
    const onWaiting = () => setLoading(true);
    const onCanPlay = () => setLoading(false);
    const onSeeked = () => pushRoom();
    const onEnded = () => {
      const room = r.current.room;
      if (room?.role === "guest") return; // host drives the queue
      next(true);
    };
    const onError = async () => {
      const cur = r.current.current;
      if (!cur || !audio.getAttribute("src")) return;
      if (errRetry.current !== cur.id) {
        errRetry.current = cur.id;
        try {
          resolveCache.current.delete(cur.id);
          const qs = new URLSearchParams({ id: cur.id, title: cur.title, artist: cur.artist, duration: String(cur.duration || 0) });
          const res = await fetch(`/api/music/song?${qs}`);
          if (res.ok) {
            const fresh = (await res.json()) as Track;
            if (fresh.url) {
              const at = audio.currentTime;
              pendingStart.current = at;
              audio.src = fresh.url;
              audio.load();
              audio.play().catch(() => {});
              return;
            }
          }
        } catch {}
      }
      setLoading(false);
      loadingTrack.current = false;
      toast(`Couldn't play “${cur.title}”`);
      const room = r.current.room;
      if (!(room?.role === "guest") && failStreak.current++ < 4) next(true);
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onTime);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("seeked", onSeeked);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onTime);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("seeked", onSeeked);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, [next, pushRoom, toast, guestExpected]);

  /* ---------- media session ---------- */
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    if (current) {
      ms.metadata = new MediaMetadata({
        title: current.title,
        artist: current.artist,
        album: current.album ?? "",
        artwork: current.image
          ? [
              { src: current.image.replace(/(50x50|150x150)/, "150x150"), sizes: "150x150", type: "image/jpeg" },
              { src: current.image, sizes: "500x500", type: "image/jpeg" },
            ]
          : [],
      });
    }
    ms.playbackState = playing ? "playing" : current ? "paused" : "none";
  }, [current, playing]);

  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;
    const set = (a: MediaSessionAction, h: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(a, h);
      } catch {}
    };
    set("play", () => audioRef.current?.play().catch(() => {}));
    set("pause", () => audioRef.current?.pause());
    set("previoustrack", () => prev());
    set("nexttrack", () => nextPublic());
    set("seekto", (d) => d.seekTime != null && seek(d.seekTime));
    set("seekbackward", () => seek(Math.max(0, (audioRef.current?.currentTime ?? 0) - 10)));
    set("seekforward", () => seek((audioRef.current?.currentTime ?? 0) + 10));
  }, [prev, nextPublic, seek]);

  // keyboard
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.code === "Space" && !(el?.tagName === "BUTTON")) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [togglePlay]);

  // push queue changes made by host (shuffle etc. don't matter)
  useEffect(() => {
    if (room?.role === "host") pushRoom();
  }, [queue.length, room?.role, pushRoom]);

  const value = useMemo<PlayerCtx>(
    () => ({
      current,
      queue,
      index,
      playing,
      loading,
      shuffle,
      repeat,
      volume,
      room,
      needsGesture,
      recent,
      playTrack,
      playQueue,
      togglePlay,
      next: nextPublic,
      prev,
      seek,
      jump,
      playNext,
      enqueue,
      removeAt,
      toggleShuffle,
      cycleRepeat,
      setVolume,
      createRoom,
      joinRoom,
      leaveRoom,
      connectTv,
      resumeAudio,
    }),
    [
      current, queue, index, playing, loading, shuffle, repeat, volume, room, needsGesture, recent,
      playTrack, playQueue, togglePlay, nextPublic, prev, seek, jump, playNext, enqueue, removeAt,
      toggleShuffle, cycleRepeat, setVolume, createRoom, joinRoom, leaveRoom, connectTv, resumeAudio,
    ],
  );

  return (
    <Ctx.Provider value={value}>
      <ProgressCtx.Provider value={progress}>
        {children}
        <audio ref={audioRef} preload="auto" playsInline className="hidden" />
      </ProgressCtx.Provider>
    </Ctx.Provider>
  );
}
