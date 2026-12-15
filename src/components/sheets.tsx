"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Track } from "@/lib/types";
import { useApp } from "./app-context";
import { usePlayer } from "./player-context";
import { Artwork, Button, Sheet, Spinner, TextInput } from "./ui";
import {
  CastIcon,
  CheckIcon,
  DownloadIcon,
  GithubIcon,
  GlobeIcon,
  HeartFillIcon,
  HeartIcon,
  LinkIcon,
  LogoutIcon,
  MoonIcon,
  PlusIcon,
  QueueIcon,
  SunIcon,
  TrashIcon,
  TvIcon,
  UsersIcon,
  YoutubeIcon,
  PlayIcon,
  ChevronRightIcon,
  Logo,
} from "./icons";

/* ---------------------------------------------------------------- */

function Row({
  icon,
  label,
  sub,
  onClick,
  danger,
  right,
}: {
  icon: React.ReactNode;
  label: string;
  sub?: string;
  onClick?: () => void;
  danger?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`press flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left hover:bg-surface2 ${danger ? "text-red-500" : ""}`}
    >
      <span className={`grid h-9 w-9 place-content-center rounded-full ${danger ? "bg-red-500/15" : "bg-surface2"}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{label}</span>
        {sub && <span className="block truncate text-[12.5px] text-muted">{sub}</span>}
      </span>
      {right}
    </button>
  );
}

/* ============================== Account ============================== */

function AccountSheet() {
  const { user, setUser, back, toast, openSheet, theme, toggleTheme, canInstall, install } = useApp();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: mode, name, email, password }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Something went wrong");
      setUser(d.user);
      toast(mode === "signup" ? `Welcome to WayVibe, ${d.user.name}` : `Welcome back, ${d.user.name}`);
      back();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
    setUser(null);
    toast("Signed out");
    back();
  };

  const isIOS = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

  return (
    <Sheet open onClose={back} title={user ? "Account" : mode === "login" ? "Sign in" : "Create account"}>
      {user ? (
        <div className="space-y-1">
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-surface2 p-4">
            <div className="grid h-12 w-12 place-content-center rounded-full bg-accent text-lg font-bold text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate font-semibold">{user.name}</div>
              <div className="truncate text-sm text-muted">{user.email}</div>
            </div>
          </div>
          <Row icon={<YoutubeIcon size={18} />} label="YouTube Music" sub="Connect & import your playlists" onClick={() => openSheet({ type: "yt" })} right={<ChevronRightIcon size={16} className="text-faint" />} />
          <Row icon={<UsersIcon size={18} />} label="Listen Together" sub="Sync playback with friends" onClick={() => openSheet({ type: "together" })} right={<ChevronRightIcon size={16} className="text-faint" />} />
          <Row icon={<TvIcon size={18} />} label="Cast to TV" sub="Apple Music–style TV display" onClick={() => openSheet({ type: "cast" })} right={<ChevronRightIcon size={16} className="text-faint" />} />
          <Row icon={theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />} label={theme === "dark" ? "Light appearance" : "Dark appearance"} onClick={toggleTheme} />
          {canInstall && <Row icon={<DownloadIcon size={18} />} label="Install WayVibe" sub="Add to your home screen" onClick={install} />}
          {isIOS && !canInstall && <Row icon={<DownloadIcon size={18} />} label="Install on iPhone" sub="Share → Add to Home Screen" />}
          <Row icon={<GlobeIcon size={18} />} label="About WayVibe" onClick={() => openSheet({ type: "about" })} />
          <Row icon={<LogoutIcon size={18} />} label="Sign out" danger onClick={logout} />
        </div>
      ) : (
        <div>
          <div className="mb-4 grid grid-cols-2 rounded-xl bg-surface2 p-1 text-sm font-semibold">
            {(["login", "signup"] as const).map((m) => (
              <button key={m} onClick={() => { setMode(m); setError(""); }} className={`rounded-lg py-2 transition ${mode === m ? "bg-bg shadow" : "text-muted"}`}>
                {m === "login" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="space-y-3">
            {mode === "signup" && <TextInput placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={40} />}
            <TextInput type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            <TextInput type="password" placeholder="Password (min 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={6} />
            {error && <p className="text-sm text-red-500" role="alert">{error}</p>}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? <Spinner size={16} /> : mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>
          <p className="mt-4 text-center text-[13px] text-muted">
            WayVibe is free and ad-free. An account lets you save likes, playlists and YouTube Music imports.
          </p>
          <div className="mt-4 flex justify-center gap-4 text-[13px] font-medium text-accent">
            <button onClick={() => openSheet({ type: "about" })}>About</button>
            <button onClick={toggleTheme}>{theme === "dark" ? "Light mode" : "Dark mode"}</button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/* ============================== YouTube Music ============================== */

type YtPl = { id: string; title: string; count: string; image: string };

function YtSheet() {
  const { user, back, toast, refreshPlaylists, openSheet } = useApp();
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [pls, setPls] = useState<YtPl[]>([]);
  const [libErr, setLibErr] = useState("");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [flow, setFlow] = useState<{ flowId: string; url: string; code: string } | null>(null);
  const [starting, setStarting] = useState(false);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/yt");
      const d = await r.json();
      setConnected(!!d.connected);
      setPls(d.playlists ?? []);
      setLibErr(d.error ?? "");
    } catch {
      setLibErr("Couldn't reach YouTube Music");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
    else setLoading(false);
    return () => {
      if (poll.current) clearInterval(poll.current);
    };
  }, [user, load]);

  const post = async (body: object) => {
    const r = await fetch("/api/yt", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error ?? "Request failed");
    return d;
  };

  const connect = async () => {
    setStarting(true);
    try {
      const f = await post({ action: "start" });
      setFlow(f);
      if (poll.current) clearInterval(poll.current);
      poll.current = setInterval(async () => {
        try {
          const s = await post({ action: "poll", flowId: f.flowId });
          if (s.status === "ok") {
            clearInterval(poll.current!);
            setFlow(null);
            toast("YouTube Music connected");
            load();
          } else if (s.status === "error") {
            clearInterval(poll.current!);
            setFlow(null);
            toast(s.error ?? "Sign-in failed");
          }
        } catch {}
      }, 4000);
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setStarting(false);
    }
  };

  const disconnect = async () => {
    await post({ action: "disconnect" }).catch(() => {});
    setConnected(false);
    setPls([]);
    toast("Disconnected");
  };

  const doImport = async (input: string, key: string, name?: string) => {
    setBusy(key);
    try {
      const d = await post({ action: "import", input, name });
      toast(`Imported “${d.name}” · ${d.count} songs`);
      await refreshPlaylists();
      if (key === "link") setLink("");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!user) {
    return (
      <Sheet open onClose={back} title="YouTube Music">
        <p className="text-[15px] text-muted">Sign in to WayVibe first, then connect YouTube Music to import your playlists.</p>
        <Button className="mt-4 w-full" onClick={() => openSheet({ type: "account" })}>Sign in</Button>
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={back} title="YouTube Music" tall>
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted">Import from a link</h3>
          <div className="flex gap-2">
            <TextInput value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste a playlist link" inputMode="url" />
            <Button disabled={!link.trim() || busy === "link"} onClick={() => doImport(link, "link")}>
              {busy === "link" ? <Spinner size={16} /> : "Import"}
            </Button>
          </div>
          <p className="mt-2 text-[12.5px] text-muted">Works with public or unlisted playlists from music.youtube.com or youtube.com.</p>
        </section>

        <section>
          <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted">Your account</h3>
          {loading ? (
            <div className="py-6 text-center text-muted"><Spinner /></div>
          ) : flow ? (
            <div className="rounded-2xl bg-surface2 p-4 text-center">
              <p className="text-sm text-muted">1. Open this page on any device</p>
              <a href={flow.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-semibold text-accent">
                <LinkIcon size={15} /> {flow.url.replace("https://", "")}
              </a>
              <p className="mt-3 text-sm text-muted">2. Enter this code</p>
              <button onClick={() => navigator.clipboard?.writeText(flow.code).then(() => toast("Code copied"))} className="mt-1 rounded-xl bg-bg px-5 py-2 font-mono text-2xl font-bold tracking-[0.18em]">
                {flow.code}
              </button>
              <p className="mt-3 flex items-center justify-center gap-2 text-[13px] text-muted"><Spinner size={13} /> Waiting for you to approve…</p>
            </div>
          ) : connected ? (
            <div>
              {libErr && <p className="mb-2 text-sm text-red-500">{libErr}</p>}
              <div className="space-y-1">
                {pls.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                    <Artwork src={p.image} className="h-11 w-11 shrink-0" rounded="rounded-md" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-medium">{p.title}</div>
                      {p.count && <div className="text-[12.5px] text-muted">{p.count}</div>}
                    </div>
                    <Button variant="soft" className="!px-3 !py-1.5 !text-sm" disabled={busy === p.id} onClick={() => doImport(p.id, p.id, p.title)}>
                      {busy === p.id ? <Spinner size={14} /> : "Import"}
                    </Button>
                  </div>
                ))}
              </div>
              <Button variant="ghost" className="mt-2 !text-red-500" onClick={disconnect}>Disconnect YouTube Music</Button>
            </div>
          ) : (
            <div className="rounded-2xl bg-surface2 p-4">
              <p className="text-[14px] text-muted">
                Sign in with Google using a secure device code to browse your own playlists and Liked Music. Your password never touches WayVibe.
              </p>
              <Button className="mt-3 w-full" onClick={connect} disabled={starting}>
                {starting ? <Spinner size={16} /> : <><YoutubeIcon size={18} /> Connect YouTube Music</>}
              </Button>
            </div>
          )}
        </section>
        <p className="text-[12.5px] text-muted">Imported songs are matched to playable tracks automatically when you press play.</p>
      </div>
    </Sheet>
  );
}

/* ============================== Listen Together ============================== */

function TogetherSheet({ presetCode }: { presetCode?: string }) {
  const { back, toast } = useApp();
  const p = usePlayer();
  const [code, setCode] = useState(presetCode ?? "");
  const [busy, setBusy] = useState(false);
  const room = p.room?.kind === "party" ? p.room : null;
  const link = room && typeof location !== "undefined" ? `${location.origin}/?room=${room.code}` : "";

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Listen with me on WayVibe", text: `Join my WayVibe session: ${room!.code}`, url: link });
      else {
        await navigator.clipboard.writeText(link);
        toast("Invite link copied");
      }
    } catch {}
  };

  return (
    <Sheet open onClose={back} title="Listen Together">
      {room ? (
        <div className="space-y-5">
          <div className="rounded-2xl bg-surface2 p-5 text-center">
            <div className="text-[12px] font-semibold uppercase tracking-wider text-muted">Session code</div>
            <div className="mt-1 font-mono text-4xl font-extrabold tracking-[0.2em]">{room.code}</div>
            <div className="mt-3 flex justify-center gap-2">
              <Button variant="soft" onClick={share}><LinkIcon size={16} /> Share invite</Button>
              <Button variant="soft" onClick={() => navigator.clipboard?.writeText(room.code).then(() => toast("Code copied"))}>Copy code</Button>
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-muted">
              {room.members.length} listening
            </h3>
            <ul className="space-y-1">
              {room.members.map((m) => (
                <li key={m.clientId} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                  <span className="grid h-9 w-9 place-content-center rounded-full bg-accent/15 font-semibold text-accent">{m.name.slice(0, 1).toUpperCase()}</span>
                  <span className="flex-1 truncate font-medium">{m.name}</span>
                  {m.role === "host" && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">HOST</span>}
                </li>
              ))}
            </ul>
          </div>
          {room.role === "guest" && !room.hostActive && (
            <p className="rounded-xl bg-yellow-500/15 p-3 text-sm text-yellow-600">The host seems to be offline. Playback resumes when they return.</p>
          )}
          <p className="text-[13px] text-muted">
            {room.role === "host"
              ? "You control playback — everyone hears the same song at the same moment."
              : "The host controls playback. You'll stay perfectly in sync."}
          </p>
          <Button variant="danger" className="w-full" onClick={async () => { await p.leaveRoom(); back(); }}>
            {room.role === "host" ? "End session" : "Leave session"}
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          <p className="text-[15px] text-muted">Start a session and invite friends. Everyone hears the same song at the same time — play, pause and skip stay in sync.</p>
          <Button className="w-full" disabled={busy} onClick={async () => { setBusy(true); await p.createRoom(); setBusy(false); }}>
            {busy ? <Spinner size={16} /> : <><UsersIcon size={18} /> Start a session</>}
          </Button>
          <div className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-wider text-faint"><span className="h-px flex-1 bg-line" /> or join <span className="h-px flex-1 bg-line" /></div>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const ok = await p.joinRoom(code);
              setBusy(false);
              if (ok) back();
            }}
          >
            <TextInput value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Enter code" maxLength={6} className="text-center font-mono text-lg tracking-[0.25em]" autoCapitalize="characters" aria-label="Session code" />
            <Button type="submit" disabled={busy || code.length < 4}>Join</Button>
          </form>
        </div>
      )}
    </Sheet>
  );
}

/* ============================== Cast ============================== */

function CastSheet() {
  const { back } = useApp();
  const p = usePlayer();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const tv = p.room?.kind === "tv" ? p.room : null;
  const tvUrl = typeof location !== "undefined" ? `${location.host}/tv` : "wayvibe/tv";
  const tvOnline = !!tv?.members.some((m) => m.role === "tv");

  return (
    <Sheet open onClose={back} title="Cast to TV">
      {tv ? (
        <div className="space-y-5 text-center">
          <div className={`mx-auto grid h-20 w-20 place-content-center rounded-3xl ${tvOnline ? "bg-accent text-white" : "bg-surface2 text-muted"}`}>
            <TvIcon size={38} />
          </div>
          <div>
            <h3 className="text-xl font-bold">{tvOnline ? "Casting to your TV" : "Waiting for the TV…"}</h3>
            <p className="mt-1 text-sm text-muted">Code {tv.code} · Audio plays on the TV, controls stay here.</p>
          </div>
          <Button variant="danger" className="w-full" onClick={async () => { await p.leaveRoom(); back(); }}>
            Disconnect
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <ol className="space-y-3 text-[15px]">
            {[
              <>On your Android TV (or Google TV / any smart TV browser), open <b className="font-semibold text-accent">{tvUrl}</b></>,
              <>The TV shows a <b className="font-semibold">4-digit code</b> on an Apple Music–style screen.</>,
              <>Enter the code below — songs, synced lyrics and artwork appear on the big screen.</>,
            ].map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-6 w-6 shrink-0 place-content-center rounded-full bg-accent text-[13px] font-bold text-white">{i + 1}</span>
                <span className="text-muted [&_b]:text-fg">{s}</span>
              </li>
            ))}
          </ol>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const ok = await p.connectTv(code);
              setBusy(false);
              if (ok) back();
            }}
          >
            <TextInput value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="0000" inputMode="numeric" className="text-center font-mono text-2xl tracking-[0.4em]" aria-label="TV code" />
            <Button type="submit" disabled={busy || code.length !== 4}>{busy ? <Spinner size={16} /> : <><CastIcon size={18} /> Connect</>}</Button>
          </form>
          <p className="text-[12.5px] text-muted">
            Tip: you can also cast the TV page from Chrome (⋮ → Cast) to a Chromecast, or open it in the Silk/Puffin/Chrome browser on Android TV.
          </p>
        </div>
      )}
    </Sheet>
  );
}

/* ============================== Track menu ============================== */

function MenuSheet({ track, playlistId, onRemoved }: { track: Track; playlistId?: number; onRemoved?: () => void }) {
  const { back, liked, toggleLike, openSheet, toast, refreshPlaylists, openDetail } = useApp();
  const p = usePlayer();
  const isLiked = liked.has(track.id);

  return (
    <Sheet
      open
      onClose={back}
      title={
        <div className="flex min-w-0 items-center gap-3">
          <Artwork src={track.image} className="h-12 w-12 shrink-0" />
          <div className="min-w-0">
            <div className="truncate text-[16px] font-bold leading-tight">{track.title}</div>
            <div className="truncate text-[13px] font-normal text-muted">{track.artist}</div>
          </div>
        </div>
      }
    >
      <div>
        <Row icon={<PlayIcon size={16} />} label="Play" onClick={() => { back(); p.playTrack(track); }} />
        <Row icon={<ChevronRightIcon size={16} />} label="Play next" onClick={() => { p.playNext(track); back(); }} />
        <Row icon={<QueueIcon size={18} />} label="Add to queue" onClick={() => { p.enqueue(track); back(); }} />
        <Row icon={isLiked ? <HeartFillIcon size={18} className="text-accent" /> : <HeartIcon size={18} />} label={isLiked ? "Remove from Liked Songs" : "Add to Liked Songs"} onClick={() => { toggleLike(track); back(); }} />
        <Row icon={<PlusIcon size={18} />} label="Add to playlist…" onClick={() => openSheet({ type: "addToPlaylist", track })} />
        {track.artist && (
          <Row
            icon={<UsersIcon size={18} />}
            label={`More from ${track.artist.split(",")[0]}`}
            onClick={() => {
              back();
              openDetailArtist(track, openDetail);
            }}
          />
        )}
        {playlistId !== undefined && (
          <Row
            icon={<TrashIcon size={18} />}
            danger
            label="Remove from this playlist"
            onClick={async () => {
              const r = await fetch(`/api/library/playlists/${playlistId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "remove", trackId: track.id }) });
              if (r.ok) {
                toast("Removed from playlist");
                refreshPlaylists();
                onRemoved?.();
              }
              back();
            }}
          />
        )}
      </div>
    </Sheet>
  );
}

function openDetailArtist(track: Track, openDetail: (d: import("./app-context").Detail) => void) {
  // jump to a search for this artist via a pseudo collection (search-based)
  fetch(`/api/music/search?q=${encodeURIComponent(track.artist.split(",")[0])}`)
    .then((r) => r.json())
    .then((d) => {
      const a = d.artists?.[0];
      if (a) openDetail({ type: "collection", kind: "artist", id: a.id, title: a.title, image: a.image });
    })
    .catch(() => {});
}

function AddToPlaylistSheet({ track }: { track: Track }) {
  const { user, back, playlists, refreshPlaylists, toast, openSheet } = useApp();
  const [name, setName] = useState("");

  if (!user) {
    return (
      <Sheet open onClose={back} title="Add to playlist">
        <p className="text-muted">Sign in to create playlists.</p>
        <Button className="mt-4 w-full" onClick={() => openSheet({ type: "account" })}>Sign in</Button>
      </Sheet>
    );
  }

  const add = async (id: number, pname: string) => {
    const r = await fetch(`/api/library/playlists/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "add", track }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) {
      toast(d.duplicate ? `Already in ${pname}` : `Added to ${pname}`);
      refreshPlaylists();
      back();
    } else toast("Couldn't add song");
  };
  const create = async () => {
    const n = name.trim();
    if (!n) return;
    const r = await fetch("/api/library/playlists", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: n, track }) });
    if (r.ok) {
      toast(`Created “${n}”`);
      refreshPlaylists();
      back();
    }
  };

  return (
    <Sheet open onClose={back} title="Add to playlist">
      <div className="flex gap-2">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" maxLength={80} onKeyDown={(e) => e.key === "Enter" && create()} />
        <Button onClick={create} disabled={!name.trim()}><PlusIcon size={18} /></Button>
      </div>
      <div className="mt-3 space-y-1">
        {playlists.filter((p) => p.source === "local" || p.source === "yt").map((pl) => (
          <button key={pl.id} onClick={() => add(pl.id, pl.name)} className="press flex w-full items-center gap-3 rounded-xl px-1 py-2 text-left hover:bg-surface2">
            <Artwork src={pl.cover ?? undefined} className="h-11 w-11" rounded="rounded-md" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{pl.name}</div>
              <div className="text-[12.5px] text-muted">{pl.count} songs</div>
            </div>
            <CheckIcon size={16} className="text-transparent" />
          </button>
        ))}
        {!playlists.length && <p className="py-6 text-center text-sm text-muted">No playlists yet — create your first one above.</p>}
      </div>
    </Sheet>
  );
}

/* ============================== About ============================== */

function AboutSheet() {
  const { back, canInstall, install } = useApp();
  return (
    <Sheet open onClose={back} title="About">
      <div className="text-center">
        <div className="mx-auto w-fit drop-shadow-xl"><Logo size={72} /></div>
        <h3 className="mt-3 text-2xl font-extrabold tracking-tight">WayVibe</h3>
        <p className="mt-1 text-[14px] text-muted">Minimal. Open-source. Ad-free.</p>
      </div>
      <ul className="mx-auto mt-5 max-w-xs space-y-2 text-[14px] text-muted">
        {[
          "Malayalam, Tamil, Telugu, Kannada, Hindi & more",
          "Synced lyrics, beautifully set",
          "Listen Together — real-time shared sessions",
          "Cast to Android TV with an Apple Music–style display",
          "YouTube Music playlist import",
          "Installable PWA with lock-screen controls",
        ].map((f) => (
          <li key={f} className="flex gap-2"><CheckIcon size={16} className="mt-0.5 shrink-0 text-accent" />{f}</li>
        ))}
      </ul>
      {canInstall && <Button className="mt-5 w-full" onClick={install}><DownloadIcon size={18} /> Install app</Button>}
      <div className="mt-6 rounded-2xl bg-surface2 p-4 text-center">
        <div className="text-[12px] font-semibold uppercase tracking-wider text-muted">Developed by</div>
        <div className="mt-0.5 text-lg font-bold">Namith RN</div>
        <div className="mt-3 flex justify-center gap-2">
          <a href="https://github.com/NamithRN" target="_blank" rel="noreferrer" className="press inline-flex items-center gap-2 rounded-full bg-bg px-4 py-2 text-sm font-semibold"><GithubIcon size={16} /> GitHub</a>
          <a href="https://namithrn.vercel.app" target="_blank" rel="noreferrer" className="press inline-flex items-center gap-2 rounded-full bg-bg px-4 py-2 text-sm font-semibold"><GlobeIcon size={16} /> Portfolio</a>
        </div>
      </div>
      <p className="mt-4 text-center text-[12px] leading-relaxed text-faint">
        WayVibe uses unofficial public music APIs and LRCLIB for lyrics, for personal and educational use. All music belongs to its respective owners.
      </p>
    </Sheet>
  );
}

/* ============================== Host ============================== */

export function SheetHost() {
  const { sheet } = useApp();
  if (!sheet) return null;
  switch (sheet.type) {
    case "account":
      return <AccountSheet />;
    case "yt":
      return <YtSheet />;
    case "together":
      return <TogetherSheet presetCode={sheet.code} />;
    case "cast":
      return <CastSheet />;
    case "menu":
      return <MenuSheet track={sheet.track} playlistId={sheet.playlistId} onRemoved={sheet.onRemoved} />;
    case "addToPlaylist":
      return <AddToPlaylistSheet track={sheet.track} />;
    case "about":
      return <AboutSheet />;
  }
}
