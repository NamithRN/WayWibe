"use client";

import { useEffect, useRef, useState } from "react";
import { thumb, type Collection, type Track } from "@/lib/types";
import { CloseIcon, MoreIcon, MusicIcon } from "./icons";

export function Artwork({
  src,
  size = 150,
  alt = "",
  className = "",
  rounded = "rounded-lg",
  priority = false,
}: {
  src?: string;
  size?: 50 | 150 | 500;
  alt?: string;
  className?: string;
  rounded?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const url = src ? thumb(src, size) : "";
  useEffect(() => setFailed(false), [url]);
  return (
    <div className={`relative overflow-hidden bg-surface2 ${rounded} ${className}`}>
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="grid h-full w-full place-content-center text-faint">
          <MusicIcon size={28} />
        </div>
      )}
    </div>
  );
}

export function EqBars({ playing = true, className = "" }: { playing?: boolean; className?: string }) {
  return (
    <span className={`flex h-4 items-end gap-[2px] ${className}`} aria-hidden>
      {[0, 0.25, 0.5, 0.12].map((d, i) => (
        <span
          key={i}
          className="eq-bar block h-full w-[3px] rounded-full bg-accent"
          style={{ animationDelay: `${d}s`, animationPlayState: playing ? "running" : "paused" }}
        />
      ))}
    </span>
  );
}

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <span
      className="inline-block rounded-full border-2 border-current border-t-transparent"
      style={{ width: size, height: size, animation: "spin .7s linear infinite" }}
      role="status"
      aria-label="Loading"
    />
  );
}

export function TrackRow({
  track,
  index,
  active,
  playing,
  onPlay,
  onMenu,
  showIndex,
  right,
}: {
  track: Track;
  index?: number;
  active?: boolean;
  playing?: boolean;
  onPlay: () => void;
  onMenu?: () => void;
  showIndex?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <div
      className={`group flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-surface ${active ? "bg-surface/70" : ""}`}
    >
      <button
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`Play ${track.title}`}
      >
        {showIndex && (
          <span className="hidden w-6 shrink-0 text-center text-sm text-muted tabular-nums sm:block">
            {active ? <EqBars playing={!!playing} className="mx-auto w-4 justify-center" /> : (index ?? 0) + 1}
          </span>
        )}
        <div className="relative shrink-0">
          <Artwork src={track.image} size={150} className="h-12 w-12" rounded="rounded-md" />
          {active && (
            <div className={`absolute inset-0 grid place-content-center bg-black/45 ${showIndex ? "sm:hidden" : ""}`}>
              <EqBars playing={!!playing} />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className={`truncate text-[15px] font-medium leading-tight ${active ? "text-accent" : ""}`}>
            {track.title}
          </div>
          <div className="mt-0.5 truncate text-[13px] text-muted">
            {track.artist}
            {track.album && track.album !== track.title ? ` · ${track.album}` : ""}
          </div>
        </div>
      </button>
      {right}
      {onMenu && (
        <button
          onClick={onMenu}
          className="press grid h-9 w-9 shrink-0 place-content-center rounded-full text-muted hover:text-fg"
          aria-label="More options"
        >
          <MoreIcon size={20} />
        </button>
      )}
    </div>
  );
}

export function Card({
  item,
  onOpen,
  round = false,
  width = "w-40 sm:w-44",
}: {
  item: Pick<Collection, "title" | "subtitle" | "image">;
  onOpen: () => void;
  round?: boolean;
  width?: string;
}) {
  return (
    <button onClick={onOpen} className={`press group text-left ${width}`}>
      <Artwork
        src={item.image}
        size={500}
        className="aspect-square w-full shadow-lg shadow-black/20 transition-transform duration-300 group-hover:scale-[1.02]"
        rounded={round ? "rounded-full" : "rounded-xl"}
      />
      <div className={`mt-2 truncate text-[14px] font-medium ${round ? "text-center" : ""}`}>{item.title}</div>
      {item.subtitle && (
        <div className={`truncate text-[13px] text-muted ${round ? "text-center" : ""}`}>{item.subtitle}</div>
      )}
    </button>
  );
}

export function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between px-5 sm:px-8">
      <h2 className="text-[22px] font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function CardSkeletons({ n = 6 }: { n?: number }) {
  return (
    <div className="hscroll gap-4 px-5 sm:px-8">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="w-40 sm:w-44">
          <div className="shimmer aspect-square w-full rounded-xl" />
          <div className="shimmer mt-2 h-3 w-3/4 rounded" />
          <div className="shimmer mt-1.5 h-3 w-1/2 rounded" />
        </div>
      ))}
    </div>
  );
}

export function RowSkeletons({ n = 6 }: { n?: number }) {
  return (
    <div className="space-y-2 px-3 sm:px-6">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-1.5">
          <div className="shimmer h-12 w-12 rounded-md" />
          <div className="flex-1 space-y-2">
            <div className="shimmer h-3 w-2/3 rounded" />
            <div className="shimmer h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  tall = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  tall?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center">
      <div className="anim-fade absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        className={`anim-slide-up relative flex w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:max-w-md sm:rounded-3xl ${tall ? "h-[88dvh] sm:h-[78dvh]" : "max-h-[88dvh]"}`}
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="min-w-0 flex-1 text-lg font-bold tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            className="press ml-3 grid h-8 w-8 shrink-0 place-content-center rounded-full bg-surface2 text-muted"
            aria-label="Close"
          >
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="thin-scroll pb-safe min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
      </div>
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "soft" | "ghost" | "danger" }) {
  const v = {
    primary: "bg-accent text-white",
    soft: "bg-surface2 text-fg",
    ghost: "text-accent",
    danger: "bg-red-500/15 text-red-500",
  }[variant];
  return (
    <button
      {...rest}
      className={`press inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-semibold disabled:opacity-50 ${v} ${className}`}
    >
      {children}
    </button>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-transparent bg-surface2 px-4 py-3 text-[15px] outline-none transition placeholder:text-faint focus:border-accent ${props.className ?? ""}`}
    />
  );
}

export function RangeBar({
  value,
  max,
  onChange,
  onCommit,
  label,
  fill = "#fff",
  track = "rgba(255,255,255,0.25)",
  disabled,
}: {
  value: number;
  max: number;
  onChange?: (v: number) => void;
  onCommit: (v: number) => void;
  label: string;
  fill?: string;
  track?: string;
  disabled?: boolean;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const v = drag ?? value;
  const p = max > 0 ? Math.min(100, (v / max) * 100) : 0;
  return (
    <input
      type="range"
      className="wv-range"
      aria-label={label}
      min={0}
      max={max || 1}
      step={0.1}
      value={v}
      disabled={disabled}
      style={{ ["--p" as string]: `${p}%`, ["--fill" as string]: fill, ["--track" as string]: track }}
      onChange={(e) => {
        const n = Number(e.target.value);
        setDrag(n);
        onChange?.(n);
      }}
      onPointerUp={() => {
        if (drag !== null) onCommit(drag);
        setDrag(null);
      }}
      onKeyUp={() => {
        if (drag !== null) onCommit(drag);
        setDrag(null);
      }}
      onBlur={() => setDrag(null)}
    />
  );
}
