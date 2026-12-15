import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function make(children: React.ReactNode, opts: { fill?: boolean; vb?: number } = {}) {
  const Icon = ({ size = 24, ...rest }: P) => (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${opts.vb ?? 24} ${opts.vb ?? 24}`}
      fill={opts.fill ? "currentColor" : "none"}
      stroke={opts.fill ? "none" : "currentColor"}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
  return Icon;
}

export const PlayIcon = make(<path d="M7 4.6v14.8a1 1 0 0 0 1.5.86l12-7.4a1 1 0 0 0 0-1.72l-12-7.4A1 1 0 0 0 7 4.6Z" />, { fill: true });
export const PauseIcon = make(
  <>
    <rect x="5.5" y="4" width="4.6" height="16" rx="1.4" />
    <rect x="13.9" y="4" width="4.6" height="16" rx="1.4" />
  </>,
  { fill: true },
);
export const NextIcon = make(
  <>
    <path d="M3.5 5.6v12.8a1 1 0 0 0 1.5.86l9-5.4a1 1 0 0 0 0-1.72L5 4.74a1 1 0 0 0-1.5.86Z" />
    <rect x="15.5" y="4.4" width="3.6" height="15.2" rx="1.2" />
  </>,
  { fill: true },
);
export const PrevIcon = make(
  <>
    <path d="M20.5 5.6v12.8a1 1 0 0 1-1.5.86l-9-5.4a1 1 0 0 1 0-1.72l9-5.4a1 1 0 0 1 1.5.86Z" />
    <rect x="4.9" y="4.4" width="3.6" height="15.2" rx="1.2" />
  </>,
  { fill: true },
);
export const ShuffleIcon = make(
  <>
    <path d="M16 3h5v5" />
    <path d="M4 20 21 3" />
    <path d="M21 16v5h-5" />
    <path d="m15 15 6 6" />
    <path d="m4 4 5 5" />
  </>,
);
export const RepeatIcon = make(
  <>
    <path d="m17 2 4 4-4 4" />
    <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
    <path d="m7 22-4-4 4-4" />
    <path d="M21 13v1a4 4 0 0 1-4 4H3" />
  </>,
);
export const RepeatOneIcon = make(
  <>
    <path d="m17 2 4 4-4 4" />
    <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
    <path d="m7 22-4-4 4-4" />
    <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    <path d="M11 10h1v4" />
  </>,
);
export const HeartIcon = make(
  <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.6 4.5 6.9 4.5c2 0 3.5 1 5.1 3 1.6-2 3.1-3 5.1-3 3.3 0 5.3 3.1 4.1 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z" />,
);
export const HeartFillIcon = make(
  <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.6 4.5 6.9 4.5c2 0 3.5 1 5.1 3 1.6-2 3.1-3 5.1-3 3.3 0 5.3 3.1 4.1 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z" />,
  { fill: true },
);
export const SearchIcon = make(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.8-3.8" />
  </>,
);
export const HomeIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M10 8.6v6.8a.6.6 0 0 0 .9.5l5.6-3.4a.6.6 0 0 0 0-1l-5.6-3.4a.6.6 0 0 0-.9.5Z" fill="currentColor" stroke="none" />
  </>,
);
export const LibraryIcon = make(
  <>
    <rect x="3" y="3" width="7" height="18" rx="1.6" />
    <path d="M14 5.5 17 4l4 15-3 1.2Z" />
    <path d="M14 4v16" opacity="0" />
  </>,
);
export const MoreIcon = make(
  <>
    <circle cx="5" cy="12" r="1.6" />
    <circle cx="12" cy="12" r="1.6" />
    <circle cx="19" cy="12" r="1.6" />
  </>,
  { fill: true },
);
export const QueueIcon = make(
  <>
    <path d="M3 6h14" />
    <path d="M3 12h14" />
    <path d="M3 18h8" />
    <path d="m17 15 4 3-4 3Z" fill="currentColor" />
  </>,
);
export const LyricsIcon = make(
  <>
    <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
    <path d="M7.5 9.5h9M7.5 13h5" />
  </>,
);
export const CastIcon = make(
  <>
    <path d="M3 8V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" />
    <path d="M3 12a9 9 0 0 1 9 9" />
    <path d="M3 16a5 5 0 0 1 5 5" />
    <circle cx="3.6" cy="20.4" r=".8" fill="currentColor" />
  </>,
);
export const UsersIcon = make(
  <>
    <circle cx="9" cy="8" r="3.4" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.8a3.4 3.4 0 0 1 0 6.4" />
    <path d="M18.5 14.2A6.5 6.5 0 0 1 21.5 20" />
  </>,
);
export const ChevronDownIcon = make(<path d="m5 9 7 7 7-7" />);
export const ChevronLeftIcon = make(<path d="m15 5-7 7 7 7" />);
export const ChevronRightIcon = make(<path d="m9 5 7 7-7 7" />);
export const CloseIcon = make(<path d="M6 6l12 12M18 6 6 18" />);
export const PlusIcon = make(<path d="M12 5v14M5 12h14" />);
export const CheckIcon = make(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const VolumeIcon = make(
  <>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
    <path d="M15.5 9a4 4 0 0 1 0 6" />
    <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
  </>,
);
export const VolumeLowIcon = make(
  <>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
    <path d="M15.5 9a4 4 0 0 1 0 6" />
  </>,
);
export const VolumeOffIcon = make(
  <>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
    <path d="m16 9.5 5 5M21 9.5l-5 5" />
  </>,
);
export const UserIcon = make(
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </>,
);
export const TrashIcon = make(
  <>
    <path d="M4 7h16" />
    <path d="M9 7V4h6v3" />
    <path d="m6 7 1 13h10l1-13" />
  </>,
);
export const DownloadIcon = make(
  <>
    <path d="M12 3v12" />
    <path d="m7 11 5 5 5-5" />
    <path d="M4 20h16" />
  </>,
);
export const SunIcon = make(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </>,
);
export const MoonIcon = make(<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />);
export const TvIcon = make(
  <>
    <rect x="2.5" y="4" width="19" height="13" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </>,
);
export const MusicIcon = make(
  <>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="17" cy="16" r="3" />
  </>,
);
export const LinkIcon = make(
  <>
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.4l1-1" />
  </>,
);
export const LogoutIcon = make(
  <>
    <path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
    <path d="m16 8 4 4-4 4M20 12H9" />
  </>,
);
export const GithubIcon = make(
  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />,
  { fill: true, vb: 16 },
);
export const GlobeIcon = make(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </>,
);
export const YoutubeIcon = make(
  <>
    <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
    <path d="m10.2 9.4 4.6 2.6-4.6 2.6Z" fill="currentColor" />
  </>,
);
export const RadioIcon = make(
  <>
    <circle cx="12" cy="12" r="2" fill="currentColor" />
    <path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
  </>,
);

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="WayVibe">
      <defs>
        <linearGradient id="wvg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff6b81" />
          <stop offset=".5" stopColor="#fa2d48" />
          <stop offset="1" stopColor="#a80020" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#wvg)" />
      {[
        [13, 24, 16],
        [20.5, 17, 30],
        [28, 11, 42],
        [35.5, 19, 26],
        [43, 14, 36],
        [50.5, 22, 20],
      ].map(([x, y, h]) => (
        <rect key={x} x={x - 2.4} y={y + 3} width="4.8" height={h} rx="2.4" fill="#fff" />
      ))}
    </svg>
  );
}
