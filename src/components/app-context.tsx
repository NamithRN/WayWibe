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
import type { Language, PlaylistSummary, Track, User } from "@/lib/types";

export type Tab = "home" | "search" | "library";

export type Detail =
  | { type: "collection"; kind: "playlist" | "album" | "artist"; id: string; title?: string; image?: string }
  | { type: "likes" }
  | { type: "userPlaylist"; id: number; name?: string };

export type SheetState =
  | { type: "account" }
  | { type: "together"; code?: string }
  | { type: "cast" }
  | { type: "about" }
  | { type: "yt" }
  | { type: "menu"; track: Track; playlistId?: number; onRemoved?: () => void }
  | { type: "addToPlaylist"; track: Track }
  | null;

type Toast = { id: number; msg: string };

type AppCtx = {
  user: User | null;
  authReady: boolean;
  setUser: (u: User | null) => void;
  liked: Set<string>;
  likedTracks: Track[];
  toggleLike: (t: Track) => Promise<void>;
  refreshLikes: () => Promise<void>;
  playlists: PlaylistSummary[];
  refreshPlaylists: () => Promise<void>;
  toast: (msg: string) => void;
  tab: Tab;
  setTab: (t: Tab) => void;
  stack: Detail[];
  openDetail: (d: Detail) => void;
  sheet: SheetState;
  openSheet: (s: NonNullable<SheetState>) => void;
  npOpen: boolean;
  openNP: () => void;
  back: () => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  language: Language;
  setLanguage: (l: Language) => void;
  query: string;
  setQuery: (q: string) => void;
  canInstall: boolean;
  install: () => Promise<void>;
  clientId: string;
  displayName: string;
};

const Ctx = createContext<AppCtx | null>(null);
export const useApp = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside provider");
  return c;
};

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [tab, setTabState] = useState<Tab>("home");
  const [stack, setStack] = useState<Detail[]>([]);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [npOpen, setNpOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [language, setLang] = useState<Language>("malayalam");
  const [query, setQuery] = useState("");
  const [clientId, setClientId] = useState("");
  const [guestName, setGuestName] = useState("Guest");
  const [installEvt, setInstallEvt] = useState<BIPEvent | null>(null);

  const depth = useRef(0);
  const closeTopRef = useRef<() => void>(() => {});
  const toastId = useRef(0);

  const sheetOpenRef = useRef(false);
  const npOpenRef = useRef(false);
  closeTopRef.current = () => {
    if (sheet) {
      sheetOpenRef.current = false;
      setSheet(null);
    } else if (npOpen) {
      npOpenRef.current = false;
      setNpOpen(false);
    }
    else if (stack.length) setStack((s) => s.slice(0, -1));
  };

  // boot: theme, language, client id, auth
  useEffect(() => {
    const t = document.documentElement.getAttribute("data-theme");
    setTheme(t === "light" ? "light" : "dark");
    try {
      const l = localStorage.getItem("wv_lang") as Language | null;
      if (l) setLang(l);
      let id = localStorage.getItem("wv_client");
      if (!id) {
        id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));
        localStorage.setItem("wv_client", id);
      }
      setClientId(id);
      let gn = localStorage.getItem("wv_guest");
      if (!gn) {
        gn = "Guest " + Math.floor(100 + Math.random() * 900);
        localStorage.setItem("wv_guest", gn);
      }
      setGuestName(gn);
    } catch {}
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d) => setUserState(d.user ?? null))
      .catch(() => {})
      .finally(() => setAuthReady(true));
    const onBip = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", () => setInstallEvt(null));
    const onPop = () => {
      depth.current = Math.max(0, depth.current - 1);
      closeTopRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  const toast = useCallback((msg: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  const refreshLikes = useCallback(async () => {
    const r = await fetch("/api/library/likes");
    if (r.ok) setLikedTracks((await r.json()).tracks ?? []);
  }, []);
  const refreshPlaylists = useCallback(async () => {
    const r = await fetch("/api/library/playlists");
    if (r.ok) setPlaylists((await r.json()).playlists ?? []);
  }, []);

  useEffect(() => {
    if (user) {
      refreshLikes().catch(() => {});
      refreshPlaylists().catch(() => {});
    } else {
      setLikedTracks([]);
      setPlaylists([]);
    }
  }, [user, refreshLikes, refreshPlaylists]);

  const liked = useMemo(() => new Set(likedTracks.map((t) => t.id)), [likedTracks]);

  const back = useCallback(() => {
    if (depth.current > 0) window.history.back();
    else closeTopRef.current();
  }, []);

  const openSheet = useCallback((s: NonNullable<SheetState>) => {
    if (!sheetOpenRef.current) {
      window.history.pushState({ wv: 1 }, "");
      depth.current++;
    }
    sheetOpenRef.current = true;
    setSheet(s);
  }, []);

  const openNP = useCallback(() => {
    if (!npOpenRef.current) {
      window.history.pushState({ wv: 1 }, "");
      depth.current++;
    }
    npOpenRef.current = true;
    setNpOpen(true);
  }, []);

  const openDetail = useCallback((d: Detail) => {
    npOpenRef.current = false;
    setNpOpen(false);
    window.history.pushState({ wv: 1 }, "");
    depth.current++;
    setStack((s) => [...s, d]);
  }, []);

  const setTab = useCallback((t: Tab) => {
    setTabState(t);
    setStack([]);
  }, []);

  const toggleLike = useCallback(
    async (t: Track) => {
      if (!user) {
        toast("Sign in to like songs");
        openSheet({ type: "account" });
        return;
      }
      const isLiked = liked.has(t.id);
      setLikedTracks((l) => (isLiked ? l.filter((x) => x.id !== t.id) : [{ ...t, url: undefined }, ...l]));
      const r = await fetch("/api/library/likes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ track: t }),
      });
      if (!r.ok) {
        toast("Couldn't update your likes");
        refreshLikes().catch(() => {});
      } else toast(isLiked ? "Removed from Liked Songs" : "Added to Liked Songs");
    },
    [user, liked, toast, openSheet, refreshLikes],
  );

  const setUser = useCallback((u: User | null) => setUserState(u), []);

  const setLanguage = useCallback((l: Language) => {
    setLang(l);
    try {
      localStorage.setItem("wv_lang", l);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    document.querySelector("meta[name=theme-color]")?.setAttribute("content", next === "light" ? "#ffffff" : "#0a0a0b");
    try {
      localStorage.setItem("wv_theme", next);
    } catch {}
  }, [theme]);

  const install = useCallback(async () => {
    if (!installEvt) return;
    await installEvt.prompt();
    await installEvt.userChoice.catch(() => {});
    setInstallEvt(null);
  }, [installEvt]);

  const value: AppCtx = {
    user,
    authReady,
    setUser,
    liked,
    likedTracks,
    toggleLike,
    refreshLikes,
    playlists,
    refreshPlaylists,
    toast,
    tab,
    setTab,
    stack,
    openDetail,
    sheet,
    openSheet,
    npOpen,
    openNP,
    back,
    theme,
    toggleTheme,
    language,
    setLanguage,
    query,
    setQuery,
    canInstall: !!installEvt,
    install,
    clientId,
    displayName: user?.name ?? guestName,
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-center gap-2 px-4 pt-safe">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="anim-pop glass mt-3 max-w-sm rounded-full border border-line px-4 py-2.5 text-sm font-medium shadow-xl"
            role="status"
          >
            {t.msg}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
