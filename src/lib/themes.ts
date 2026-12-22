import { MotionSpeed, SkinId, ThemeMode } from '../types/bolt';
import {
  ACCENT_SWATCHES,
  GROUP_COLORS,
  SKINS,
  SkinMeta,
  SkinPalette,
} from '../assets/skins/palettes';

export { ACCENT_SWATCHES, GROUP_COLORS, SKINS };
export type { SkinMeta, SkinPalette };

export const MOTION_LABELS: Record<MotionSpeed, string> = {
  0: 'Off',
  1: 'Fast',
  2: 'Normal',
  3: 'Slow',
};

export const MOTION_SCALES: Record<MotionSpeed, number> = {
  0: 0,
  1: 0.65,
  2: 1.0,
  3: 1.5,
};

export function motionMs(speed: MotionSpeed, baseNormalMs: number): number {
  return Math.round(baseNormalMs * (MOTION_SCALES[speed] ?? 1));
}

export function skinById(id: SkinId): SkinMeta {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 2) {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return mode === 1;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function contrastFg(hex: string): string {
  if (!hex.startsWith('#') || hex.length < 7) return '#FFFFFF';
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#0A0A0A' : '#FFFFFF';
}

export function applySkin(
  skinId: SkinId,
  mode: ThemeMode,
  accentIdx: number,
  animSpeed: MotionSpeed = 2,
  glassAdapt = true
): boolean {
  const skin = skinById(skinId);
  const isDark = resolveIsDark(mode);
  const pal = isDark ? skin.dark : skin.light;
  const accent = accentIdx >= 0 && accentIdx < ACCENT_SWATCHES.length
    ? ACCENT_SWATCHES[accentIdx].hex
    : pal.accent;
  const [ar, ag, ab] = hexToRgb(accent);
  const accentSoft = accentIdx >= 0
    ? `rgba(${ar},${ag},${ab},${isDark ? 0.18 : 0.13})`
    : pal.accentSoft;

  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.setProperty('--bolt-bg', pal.bg);
  root.style.setProperty('--bolt-surface', pal.surface);
  root.style.setProperty('--bolt-surface2', pal.surface2);
  root.style.setProperty('--bolt-text', pal.text);
  root.style.setProperty('--bolt-text-dim', pal.textDim);
  root.style.setProperty('--bolt-outline', pal.outline);
  root.style.setProperty('--bolt-tint', pal.tint);
  root.style.setProperty('--bolt-accent', accent);
  root.style.setProperty('--bolt-accent-fg', contrastFg(accent));
  root.style.setProperty('--bolt-accent-soft', accentSoft);
  root.style.setProperty('--bolt-incognito-accent', '#A78BFA');
  root.style.setProperty('--bolt-bar', glassAdapt ? pal.glass : pal.surface);
  root.style.setProperty('--bolt-blur', glassAdapt ? pal.blur : '0px');
  root.style.setProperty('--bolt-shadow', 'none'); // Electric Zen: 0dp elevation law
  root.style.setProperty('--bolt-radius', `${skin.radius}px`);
  root.style.setProperty('--bolt-radius-sm', `${skin.radiusSm}px`);
  root.style.setProperty('--bolt-motion-scale', String(MOTION_SCALES[animSpeed] ?? 1));

  return isDark;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function baseDomain(host: string): string {
  const h = host.toLowerCase().replace(/^www\./, '');
  const parts = h.split('.');
  if (parts.length <= 2) return h;
  const sld = parts[parts.length - 2];
  const tld = parts[parts.length - 1];
  if (tld.length === 2 && ['co', 'com', 'org', 'net', 'ac', 'gov', 'edu'].includes(sld) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatRelativeTime(ts: number): string {
  if (!ts) return '';
  const diff = Date.now() - ts;
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}
