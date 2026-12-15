# WayVibe

Minimal, open-source, **ad-free** music player inspired by Apple Music.

- Malayalam, Tamil, Telugu, Kannada, Hindi, English, Punjabi, Bengali… (unofficial JioSaavn API)
- Synced lyrics (LRCLIB, with JioSaavn fallback)
- Account login (email + password, scrypt-hashed, cookie sessions), likes & playlists
- YouTube Music: connect with Google device-code login or import any playlist link
- Listen Together: real-time shared sessions with 6-letter codes / invite links
- Cast to Android TV: open `/tv` on the TV, enter the 4-digit code on your phone
- Installable PWA with lock-screen / Media Session controls

## Develop

```bash
npm install
npx drizzle-kit push   # creates tables (needs DATABASE_URL)
npm run dev
```

## Credits

Developed by **Namith RN** — [GitHub](https://github.com/NamithRN) · [Portfolio](https://namithrn.vercel.app)

Music is streamed from unofficial public endpoints for personal / educational use. All music belongs to its respective owners.
