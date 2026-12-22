# Bolt Browser Visual Assets Catalog

This repository organizes all visual assets—launcher icons, wallpapers, search engine icons, loading-bar runners, full-screen animations, and color skins—into standalone, single-purpose files so another engineer or AI can clone or port them cleanly (including into Android `bolt-browser` VectorDrawables / AnimatedVectorDrawables / Compose).

Machine-readable index: [`src/assets/manifest.json`](./src/assets/manifest.json)

---

## 1. App Icons (`public/assets/app-icons/`)
Pure standalone `64×64` SVGs — safe to import directly into **Android Studio → Vector Asset** or copy verbatim. No duplicate JSX wrappers.

| ID | Slug | File | Description | Matched Wallpaper |
| --- | --- | --- | --- | --- |
| `0` | `bolt` | `public/assets/app-icons/bolt.svg` | Electric blue rounded tile + clean white flat-top thunderbolt | `volt` |
| `1` | `pika` | `public/assets/app-icons/pika.svg` | Stepped yellow lightning tail with brown base, ear tips & rosy cheeks | `meadow` |
| `2` | `wizard` | `public/assets/app-icons/wizard.svg` | Wooden wand casting a golden lightning spell on twilight purple | `arcane` |
| `3` | `frost` | `public/assets/app-icons/frost.svg` | Jagged crystalline ice-spire bolt, storm clouds, snowflakes & Himalayan peaks | `himalaya` |
| `4` | `neon` | `public/assets/app-icons/neon.svg` | Small crystal prism at the tail refracting a spectrum neon bolt | `prism` |

Registry & icon-matched UI colors (progress bar gradients, home ambient glow):
- `src/assets/icons/registry.ts`
- Runtime wrapper: `src/components/BoltAppIcon.tsx`

---

## 2. Wallpapers
### Theme/Icon-Matched Standalone SVGs (`public/assets/wallpapers/`)
Each wallpaper ships as separate `800×1200` dark and light SVGs (`preserveAspectRatio="xMidYMid slice"`).

| Wallpaper ID | Theme Match | Dark SVG | Light SVG |
| --- | --- | --- | --- |
| `volt` | Bolt (`0`) | `public/assets/wallpapers/volt-dark.svg` | `public/assets/wallpapers/volt-light.svg` |
| `meadow` | Pika (`1`) | `public/assets/wallpapers/meadow-dark.svg` | `public/assets/wallpapers/meadow-light.svg` |
| `arcane` | Wizard (`2`) | `public/assets/wallpapers/arcane-dark.svg` | `public/assets/wallpapers/arcane-light.svg` |
| `himalaya` | Frost (`3`) | `public/assets/wallpapers/himalaya-dark.svg` | `public/assets/wallpapers/himalaya-light.svg` |
| `prism` | Neon (`4`) | `public/assets/wallpapers/prism-dark.svg` | `public/assets/wallpapers/prism-light.svg` |

### Classic Gradient Recipes
- `src/assets/wallpapers/classic.ts` (`dawn`, `tide`, `orbit`, `grid`, `shards`)
- Unified lookup & `iconWallpaperId(iconId)`: `src/assets/wallpapers/index.ts`

---

## 3. Search Engine Icons (`public/engines/`)
Color-accurate standalone SVGs (legacy PNGs removed):
- `public/engines/ic_engine_google.svg`
- `public/engines/ic_engine_ddg.svg`
- `public/engines/ic_engine_bing.svg`
- `public/engines/ic_engine_brave.svg`
- `public/engines/ic_engine_startpage.svg`

Engine metadata: `src/lib/engines.ts`

---

## 4. Full-Screen Theme Animations (`src/assets/animations/`)
One self-contained component per theme, plus machine-readable timing/easing/palette specs for porting to Android `ObjectAnimator` / `ValueAnimator` / Compose:

- **Timing & Easing Spec**: `src/assets/animations/specs.json`
- **Shared Types & Durations**: `src/assets/animations/types.ts`
- **Procedural Helpers** (midpoint-displacement bolt, spark rays, snowflake layout): `src/assets/animations/helpers.ts`
- **CSS Keyframes**: `src/index.css` (search `bolt-center-`, `bolt-pika-`, `bolt-wand-`, `bolt-frost-`, `bolt-prism-`, `bolt-neon-hero`)

| ID | Component | Duration | Highlights |
| --- | --- | --- | --- |
| `0` | `src/assets/animations/BoltStrikeFx.tsx` | `1700ms` | Centered zoom-in (`0.26 → 1.02`, `-8° → 0°`), ring pulse, 16 sparks, lift-out dissolve |
| `1` | `src/assets/animations/PikaRollFx.tsx` | `2300ms` | Squash-stretch bounce-in, 2 joyful rolling hops across screen, leap-out |
| `2` | `src/assets/animations/WizardCastFx.tsx` | `2000ms` | Wand sweep-in & orb charge, stroke-drawn golden forked bolt, retract-out |
| `3` | `src/assets/animations/FrostStormFx.tsx` | `2400ms` | Rolling storm clouds, Himalayan peaks, 14 falling snowflakes, thick snow-ice bolt |
| `4` | `src/assets/animations/NeonPrismFx.tsx` | `2100ms` | Safe-framed tail prism (`700×660`), incoming beam, dispersed fan, hero neon bolt |

Runtime triggers: automatic playback fires only on **new foreground tab** (`src/state/BoltContext.tsx`) and **typed search submission** (`src/components/OmniboxModal.tsx`), plus manual preview buttons in Settings → Appearance & Motion.

---

## 5. Loading Bar Companion Runners
Standalone static SVGs in `public/assets/runners/` and animated React components in `src/assets/runners/`:
- `BoltRunner.tsx` / `public/assets/runners/bolt.svg`
- `PikaRunner.tsx` / `public/assets/runners/pika.svg` (animated hopping body + alternating paws)
- `WizardRunner.tsx` / `public/assets/runners/wizard.svg` (spinning star spark)
- `FrostRunner.tsx` / `public/assets/runners/frost.svg` (spinning 6-arm snowflake)
- `NeonRunner.tsx` / `public/assets/runners/neon.svg` (pulsing crystal prism)

Runtime bar component: `src/components/ThemedProgressBar.tsx`

---

## 6. UI Color Skins & Palettes
- `src/assets/skins/palettes.ts` — `SKINS` (Zen, Classic, Aura, Mono, Origins, Pulse), `ACCENT_SWATCHES`, and `GROUP_COLORS` (both light and dark token sets).

---

## Android Porting Notes
- **Icons & Wallpapers**: Import SVGs from `public/assets/app-icons/` and `public/assets/wallpapers/` directly as VectorDrawables (`<vector>`). Note that `neon.svg` uses `<feGaussianBlur>` for halo glow—on Android, mimic with a layered semi-transparent outer stroke or `RenderEffect.createBlurEffect` on API 31+.
- **Animations**: Read exact `durationMs`, `easing` cubic-beziers, `palette` hex stops, and `phases` from `src/assets/animations/specs.json` to mirror in `AnimatedVectorDrawable`, `PathMeasure` (Wizard stroke draw), or Jetpack Compose `Canvas` + `Animatable`.
- **Wallpapers in Light Mode**: Entries with `"alwaysLightLabel": true` in `src/assets/manifest.json` have dark skies even in Light mode—render white home text over them.
