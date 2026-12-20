import { WallpaperId } from '../types/bolt';

export interface BuiltinWallpaper {
  id: Exclude<WallpaperId, 'none' | 'custom'>;
  name: string;
  dark: { a: string; b: string; accent: string; accent2: string };
  light: { a: string; b: string; accent: string; accent2: string };
}

/**
 * Port of com.bolt.browser.util.DefaultWallpapers (wip/v1437 warm harmonization)
 */
export const BUILTIN_WALLPAPERS: BuiltinWallpaper[] = [
  {
    id: 'dawn',
    name: 'Dawn',
    dark: { a: '#221A3E', b: '#0B0B12', accent: '#E8846B', accent2: '#9A7BFF' },
    light: { a: '#F6E7FF', b: '#EDE6FA', accent: '#D4644A', accent2: '#7B5CFF' },
  },
  {
    id: 'tide',
    name: 'Tide',
    dark: { a: '#0E2A33', b: '#08131A', accent: '#E8846B', accent2: '#38BDF8' },
    light: { a: '#DDF3F7', b: '#E8F1F6', accent: '#D4644A', accent2: '#0EA5E9' },
  },
  {
    id: 'orbit',
    name: 'Orbit',
    dark: { a: '#251436', b: '#0D0A1A', accent: '#A78BFA', accent2: '#E8846B' },
    light: { a: '#FDE9F2', b: '#F0E8F8', accent: '#7B5CFF', accent2: '#D4644A' },
  },
  {
    id: 'grid',
    name: 'Grid',
    dark: { a: '#152318', b: '#0A0F0B', accent: '#E8846B', accent2: '#4ADE80' },
    light: { a: '#E9F4E6', b: '#EFF4EC', accent: '#D4644A', accent2: '#22C55E' },
  },
  {
    id: 'shards',
    name: 'Shards',
    dark: { a: '#301B18', b: '#120908', accent: '#E8846B', accent2: '#F59E0B' },
    light: { a: '#FBEADF', b: '#F4E7DC', accent: '#D4644A', accent2: '#D97706' },
  },
];

export function wallpaperDataCss(id: WallpaperId, isDark: boolean, customUrl = ''): string | undefined {
  if (id === 'none') return undefined;
  if (id === 'custom' && customUrl) {
    return `url("${customUrl}")`;
  }
  const wp = BUILTIN_WALLPAPERS.find((w) => w.id === id);
  if (!wp) return undefined;
  const p = isDark ? wp.dark : wp.light;
  switch (id) {
    case 'dawn':
      return `radial-gradient(60% 50% at 22% 28%, ${p.accent}38 0%, transparent 70%), radial-gradient(55% 45% at 78% 72%, ${p.accent2}33 0%, transparent 70%), linear-gradient(155deg, ${p.a}, ${p.b})`;
    case 'tide':
      return `radial-gradient(90% 42% at 50% 92%, ${p.accent2}30 0%, transparent 70%), radial-gradient(70% 35% at 20% 60%, ${p.accent}24 0%, transparent 65%), linear-gradient(165deg, ${p.a}, ${p.b})`;
    case 'orbit':
      return `repeating-radial-gradient(circle at 72% 28%, transparent 0px, transparent 54px, ${p.accent}22 55px, transparent 57px), radial-gradient(50% 50% at 72% 28%, ${p.accent2}30 0%, transparent 65%), linear-gradient(160deg, ${p.a}, ${p.b})`;
    case 'grid':
      return `radial-gradient(${p.accent}38 1.5px, transparent 1.5px) 0 0 / 28px 28px, linear-gradient(155deg, ${p.a}, ${p.b})`;
    case 'shards':
      return `linear-gradient(124deg, ${p.accent}26 0%, transparent 38%), linear-gradient(218deg, ${p.accent2}24 0%, transparent 45%), linear-gradient(160deg, ${p.a}, ${p.b})`;
    default:
      return undefined;
  }
}

export const APP_ICONS = [
  { id: 0, name: 'Bolt (default)', bg: '#111113', fg: '#F5F5F7', accent: '#E8846B' },
  { id: 1, name: 'Pika', bg: '#FACC15', fg: '#1C1917', accent: '#78350F' },
  { id: 2, name: 'Wizard', bg: '#172554', fg: '#FDE047', accent: '#F59E0B' },
  { id: 3, name: 'Volt', bg: 'linear-gradient(135deg, #2563EB, #7C3AED)', fg: '#FFFFFF', accent: '#38BDF8' },
  { id: 4, name: 'Neon', bg: '#09090F', fg: '#22D3EE', accent: '#E879F9' },
] as const;
