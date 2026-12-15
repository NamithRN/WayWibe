import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegisterSW } from "@/components/register-sw";

export const metadata: Metadata = {
  title: "WayVibe — open-source, ad-free music",
  description:
    "WayVibe is a minimal, open-source and ad-free music player. Malayalam, Tamil, Telugu, Hindi and more — with synced lyrics, Listen Together and TV casting.",
  applicationName: "WayVibe",
  manifest: "/manifest.webmanifest",
  authors: [{ name: "Namith RN", url: "https://namithrn.vercel.app" }],
  creator: "Namith RN",
  keywords: ["music player", "open source", "ad free", "malayalam songs", "tamil songs", "lyrics", "PWA"],
  icons: {
    icon: [{ url: "/pwa-icon/192", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/pwa-icon/180", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: "WayVibe", statusBarStyle: "black-translucent" },
  openGraph: {
    title: "WayVibe",
    description: "Minimal. Open-source. Ad-free music.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  maximumScale: 1,
};

const themeScript = `(function(){try{var t=localStorage.getItem('wv_theme');if(!t){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.setAttribute('data-theme',t);var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',t==='light'?'#ffffff':'#0a0a0b')}catch(e){document.documentElement.setAttribute('data-theme','dark')}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
