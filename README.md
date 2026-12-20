# Bolt Browser (Web — `wip/v1437`)

React + TypeScript + Vite + Tailwind CSS v4 rewrite of **Bolt Browser** from the **`wip/v1437` branch** (`1.4.37-beta57`, build `204`) of `arfan1210/bolt-browser`.

## What's included from `wip/v1437`
- **Electric Zen design system** — Warm neutral **Zen** skin (default) plus skin-matched Zen surface families for Classic, Aura, Mono, Origins, and Pulse, 0dp elevation, 1px hairlines, and 24px sheets.
- **Quick Settings 4×3 matrix (3-bar button)** — 11 customizable tiles plus a pinned Customize tile, live state sub-labels (`Light / Dark / System`, `Off / Fast / Normal / Slow`, `Top / Bottom`), and a 3-slot position-locked customizable bottom dock.
- **Compact Menu Grid (3-dot button)** — 5-action quick strip (`Share`, `Copy`, `Bookmark`, `Find`, `Translate`) over a centered 4×2 uniform icon grid with Motion-scaled staggered entrance.
- **Motion speed tiers** — Global `Off / Fast / Normal / Slow` animation scaling (`0x / 0.65x / 1.0x / 1.5x`) and **Adaptive glass** toggle.
- **Night Screen overlay** — Warm amber blue-light veil and brightness dimming across all screens and sheets when enabled.
- **DevTools** — Four-tab Console (level filters & local eval prompt), Network (real navigation & filter verdicts), Elements summary, and Page facts.
- **Filter Lists (`Peter Lowe` offline floor + tiers)** — Lightweight Peter Lowe floor alongside EasyList, EasyPrivacy, AdGuard Mobile / URL tracking / Cookie notices, HaGeZi Multi PRO, Anti-Adblock Killer, and opt-in uBlock / AdGuard Base / HaGeZi Ultimate catalog toggles.
- **Core features preserved** — Tabs, groups, 7-day trash, workspaces, bookmarks, history, watch later, downloads, offline pages, TOTP 2FA authenticator, AES-256-GCM password vault, userscripts, custom search engines & `!bangs`, instant math/unit answers, tracker stripping, exact-host-first site overrides, backup export/import, and Bolt Dash (7-tap version).

## Omitted native/AI features
- **Bolt AI** (`BoltAi.kt`) is omitted in this web rewrite.
- Native Android-only capabilities (CameraX QR scanner, WebView local proxy tunnel, offline WASM Whisper voice recognition, system autofill/passkey bridges) cannot run identically inside a standard browser sandbox.
