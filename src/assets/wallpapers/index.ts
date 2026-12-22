import { AppIconId, WallpaperId } from '../../types/bolt';
import { getAppIconAsset } from '../icons/registry';
import { CLASSIC_WALLPAPERS, classicWallpaperCss } from './classic';

export interface BuiltinWallpaper {
  id: Exclude<WallpaperId, 'none' | 'custom'>;
  name: string;
  iconId?: AppIconId;
  alwaysLightLabel?: boolean;
  /** Standalone SVG file paths (dark & light) for icon-matched illustrated wallpapers. */
  svg?: { dark: string; light: string };
  dark: { a: string; b: string; accent: string; accent2: string };
  light: { a: string; b: string; accent: string; accent2: string };
}

/**
 * Handcrafted theme/icon-matched wallpapers backed by standalone SVGs in /public/assets/wallpapers/.
 */
export const THEMED_WALLPAPERS: BuiltinWallpaper[] = [
  {
    id: 'volt',
    name: 'Volt',
    iconId: 0,
    alwaysLightLabel: true,
    svg: {
      dark: '/assets/wallpapers/volt-dark.svg',
      light: '/assets/wallpapers/volt-light.svg',
    },
    dark: { a: '#0A1C45', b: '#060B1E', accent: '#38BDF8', accent2: '#2563EB' },
    light: { a: '#1D4ED8', b: '#2563EB', accent: '#E0F2FE', accent2: '#38BDF8' },
  },
  {
    id: 'meadow',
    name: 'Pika',
    iconId: 1,
    svg: {
      dark: '/assets/wallpapers/meadow-dark.svg',
      light: '/assets/wallpapers/meadow-light.svg',
    },
    dark: { a: '#423007', b: '#181104', accent: '#FACC15', accent2: '#EF4444' },
    light: { a: '#FEF08A', b: '#FDE047', accent: '#FFFFFF', accent2: '#F59E0B' },
  },
  {
    id: 'arcane',
    name: 'Wizard',
    iconId: 2,
    alwaysLightLabel: true,
    svg: {
      dark: '/assets/wallpapers/arcane-dark.svg',
      light: '/assets/wallpapers/arcane-light.svg',
    },
    dark: { a: '#1E1138', b: '#0C071B', accent: '#FDE047', accent2: '#9333EA' },
    light: { a: '#3B1E6D', b: '#1E1138', accent: '#FEF08A', accent2: '#A855F7' },
  },
  {
    id: 'himalaya',
    name: 'Frost',
    iconId: 3,
    alwaysLightLabel: true,
    svg: {
      dark: '/assets/wallpapers/himalaya-dark.svg',
      light: '/assets/wallpapers/himalaya-light.svg',
    },
    dark: { a: '#081226', b: '#0D2B4C', accent: '#E0F2FE', accent2: '#38BDF8' },
    light: { a: '#16355B', b: '#38BDF8', accent: '#FFFFFF', accent2: '#BAE6FD' },
  },
  {
    id: 'prism',
    name: 'Neon',
    iconId: 4,
    alwaysLightLabel: true,
    svg: {
      dark: '/assets/wallpapers/prism-dark.svg',
      light: '/assets/wallpapers/prism-light.svg',
    },
    dark: { a: '#050712', b: '#120926', accent: '#22D3EE', accent2: '#E879F9' },
    light: { a: '#0B0F24', b: '#1D1138', accent: '#22D3EE', accent2: '#F43F5E' },
  },
];

export const BUILTIN_WALLPAPERS: BuiltinWallpaper[] = [...THEMED_WALLPAPERS, ...CLASSIC_WALLPAPERS];

export function iconWallpaperId(iconId: AppIconId = 0): Exclude<WallpaperId, 'none' | 'custom'> {
  return getAppIconAsset(iconId).matchedWallpaperId;
}

export function wallpaperDataCss(id: WallpaperId, isDark: boolean, customUrl = ''): string | undefined {
  if (id === 'none') return undefined;
  if (id === 'custom' && customUrl) {
    return `url("${customUrl}")`;
  }
  const wp = BUILTIN_WALLPAPERS.find((w) => w.id === id);
  if (!wp) return undefined;
  if (wp.svg) {
    return `url("${isDark ? wp.svg.dark : wp.svg.light}")`;
  }
  return classicWallpaperCss(wp, isDark);
}
