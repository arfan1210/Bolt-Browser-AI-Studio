export const BOLT_VERSION = '1.4.37-beta1';
export const BOLT_BUILD = 204;
export const RELEASES_API = 'https://api.github.com/repos/arfan1210/bolt-browser-releases/releases/latest';
export const RELEASES_PAGE = 'https://github.com/arfan1210/bolt-browser-releases/releases';

export const CHANGELOG_ENTRIES: { version: string; summary: string }[] = [
  {
    version: '1.4.37-beta1',
    summary:
      'Parallel web release baseline aligned with wip/v1437 (1.4.37-beta57) layout, Lucide icon set, Plus Jakarta Sans / JetBrains Mono typography, and automated signed GitHub Releases.',
  },
  {
    version: '1.4.37-beta57',
    summary:
      'Dark-verdict settle round: sites that switch on their own dark theme just after load no longer double-invert into a bright page — dark decisions wait ~500ms before applying.',
  },
  {
    version: '1.4.37-beta56',
    summary:
      'Grounds-aware dark verdict: checks html/body canvas grounds before light-vetoing a viewport so bright content islands on dark sites stay dark.',
  },
  {
    version: '1.4.37-beta55',
    summary:
      'True-color logo preservation: colorful icons, favicons, and avatars render cleanly instead of losing saturation in dark mode.',
  },
  {
    version: '1.4.37-beta42',
    summary:
      'Dark-canvas round: loading surfaces and tab switch frames follow the destination page theme instead of flashing the browser skin behind light sites.',
  },
  {
    version: '1.4.37-beta22',
    summary:
      'Lightweight offline adblock floor (Peter Lowe) with opt-in AdGuard, HaGeZi PRO/Ultimate, Anti-Adblock Killer, and uBlock filter tiers.',
  },
  {
    version: '1.4.37-beta19',
    summary:
      'Desktop-style DevTools: four-tab Console (with level filters & live eval), Network filter verdicts, Elements inspector, and Page facts.',
  },
  {
    version: '1.4.37-beta18',
    summary:
      'Electric Zen Quick Settings 4×3 matrix (11 user tiles + pinned Customize button) with live state sub-labels and a position-locked 3-slot customizable dock.',
  },
  {
    version: '1.4.37-beta8',
    summary:
      'Global Motion speed tier (Off / Fast / Normal / Slow) scaling every sheet, tile, and transition across the app.',
  },
  {
    version: '1.4.37-beta7',
    summary:
      'Compact Menu Grid replaces long scrolling overflow lists with a centered, uniform square icon grid and staggered entrance.',
  },
  {
    version: '1.4.37-beta6',
    summary:
      'Electric Zen design tokens: warm neutral Zen skin (default), skin-matched surface families (canvas < card < elevated), 0dp elevation, and 1px hairlines.',
  },
  {
    version: '1.4.36',
    summary:
      'Exact-host-first site settings (subdomains stay independent while inheriting base domain defaults), faster QR decode, and smoother desktop navigation.',
  },
];

export function tagParts(tag: string | null | undefined): number[] | null {
  if (!tag) return null;
  const s = tag.trim().replace(/^[vV]/, '').split('-')[0];
  const parts = s.split('.');
  if (parts.length === 0) return null;
  const out: number[] = [];
  for (const p of parts) {
    const n = parseInt(p, 10);
    if (Number.isNaN(n)) return null;
    out.push(n);
  }
  return out;
}

export function isNewerVersion(candidate: number[] | null, current: number[] | null): boolean {
  if (!candidate || !current) return false;
  const n = Math.max(candidate.length, current.length);
  for (let i = 0; i < n; i++) {
    const c = candidate[i] ?? 0;
    const k = current[i] ?? 0;
    if (c !== k) return c > k;
  }
  return false;
}
