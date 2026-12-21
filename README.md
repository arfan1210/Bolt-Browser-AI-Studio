# Bolt Browser (Web — `wip/v1437`)

React + TypeScript + Vite + Tailwind CSS v4 rewrite of **Bolt Browser** versioned at **`1.4.37-beta1`** (parallel to **`wip/v1437` / `1.4.37-beta57`**, build `204` of `arfan1210/bolt-browser`).

## What's included from `wip/v1437`
- **Electric Zen design system** — Warm neutral **Zen** skin (default) plus skin-matched Zen surface families for Classic, Aura, Mono, Origins, and Pulse, 0dp elevation, 1px hairlines, and 24px sheets.
- **Quick Settings 4×3 matrix (3-bar button)** — 11 customizable tiles plus a pinned Customize tile, live state sub-labels (`Light / Dark / System`, `Off / Fast / Normal / Slow`, `Top / Bottom`), and a 3-slot position-locked customizable bottom dock.
- **Compact Menu Grid (3-dot button)** — 5-action quick strip (`Share`, `Copy`, `Bookmark`, `Find`, `Translate`) over a centered 4×2 uniform icon grid with Motion-scaled staggered entrance.
- **Motion speed tiers** — Global `Off / Fast / Normal / Slow` animation scaling (`0x / 0.65x / 1.0x / 1.5x`) and **Adaptive glass** toggle.
- **Night Screen overlay** — Warm amber blue-light veil and brightness dimming across all screens and sheets when enabled.
- **DevTools** — Four-tab Console (level filters & local eval prompt), Network (real navigation & filter verdicts), Elements summary, and Page facts.
- **Filter Lists (`Peter Lowe` offline floor + tiers)** — Lightweight Peter Lowe floor alongside EasyList, EasyPrivacy, AdGuard Mobile / URL tracking / Cookie notices, HaGeZi Multi PRO, Anti-Adblock Killer, and opt-in uBlock / AdGuard Base / HaGeZi Ultimate catalog toggles.
- **Core features preserved** — Tabs, groups, 7-day trash, workspaces, bookmarks, history, watch later, downloads, offline pages, TOTP 2FA authenticator, AES-256-GCM password vault, userscripts, custom search engines & `!bangs`, instant math/unit answers, tracker stripping, exact-host-first site overrides, backup export/import, and Bolt Dash (7-tap version).

## Automated signed releases (GitHub Actions)
Pushes to `main` or `ai-studio-test` (non-docs changes) automatically type-check, build, package `bolt-browser-web-v<version>.tar.gz`, generate a `.sha256` checksum, sign the release automatically with **keyless GitHub build provenance attestations** (no computer, key file, or password required on public repos), and publish/update the pre-release tagged from `package.json` (`v1.4.37-beta1`).

### Optional: Custom GPG key signing
Never commit signing keys or passwords to the repo. If you later want your own GPG `.asc` signature in addition to GitHub's built-in attestation, add two encrypted secrets under **Settings → Secrets and variables → Actions → New repository secret**:
- **`SIGNING_PRIVATE_KEY`** — output of `gpg --armor --export-secret-keys <your-key-id>`
- **`SIGNING_PASSPHRASE`** — the password protecting that key

If those secrets aren't added, the workflow still builds, attests, checksums, and publishes every release cleanly.

## Omitted native/AI features
- **Bolt AI** (`BoltAi.kt`) is omitted in this web rewrite.
- Native Android-only capabilities (CameraX QR scanner, WebView local proxy tunnel, offline WASM Whisper voice recognition, system autofill/passkey bridges) cannot run identically inside a standard browser sandbox.
