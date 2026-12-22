import { AppIconId, WallpaperId } from '../../types/bolt';

export interface IconThemeMeta {
  id: AppIconId;
  accent: string;
  accentSoft: string;
  barGradient: string;
  barGlow: string;
  homeAura: string;
}

export interface AppIconAsset {
  id: AppIconId;
  slug: 'bolt' | 'pika' | 'wizard' | 'frost' | 'neon';
  name: string;
  note: string;
  svgPath: string;
  runnerSvgPath: string;
  matchedWallpaperId: Exclude<WallpaperId, 'none' | 'custom'>;
  bg: string;
  fg: string;
  accent: string;
  theme: IconThemeMeta;
}

export const APP_ICON_ASSETS: readonly AppIconAsset[] = [
  {
    id: 0,
    slug: 'bolt',
    name: 'Bolt (default)',
    note: 'Blue flat-top thunder · zoom & spark burst',
    svgPath: '/assets/app-icons/bolt.svg',
    runnerSvgPath: '/assets/runners/bolt.svg',
    matchedWallpaperId: 'volt',
    bg: '#2563EB',
    fg: '#FFFFFF',
    accent: '#38BDF8',
    theme: {
      id: 0,
      accent: '#2563EB',
      accentSoft: 'rgba(56, 189, 248, 0.16)',
      barGradient: 'linear-gradient(90deg, #1D4ED8 0%, #2563EB 50%, #38BDF8 100%)',
      barGlow: '0 0 10px rgba(56, 189, 248, 0.65)',
      homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(56, 189, 248, 0.22) 0%, rgba(37, 99, 235, 0.08) 45%, transparent 78%)',
    },
  },
  {
    id: 1,
    slug: 'pika',
    name: 'Pika',
    note: 'Stepped tail lightning · chubby rolling Pika',
    svgPath: '/assets/app-icons/pika.svg',
    runnerSvgPath: '/assets/runners/pika.svg',
    matchedWallpaperId: 'meadow',
    bg: '#FACC15',
    fg: '#292524',
    accent: '#78350F',
    theme: {
      id: 1,
      accent: '#EAB308',
      accentSoft: 'rgba(250, 204, 21, 0.20)',
      barGradient: 'linear-gradient(90deg, #F59E0B 0%, #FACC15 60%, #FEF08A 100%)',
      barGlow: '0 0 10px rgba(250, 204, 21, 0.72)',
      homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(250, 204, 21, 0.24) 0%, rgba(245, 158, 11, 0.07) 48%, transparent 78%)',
    },
  },
  {
    id: 2,
    slug: 'wizard',
    name: 'Wizard',
    note: 'Wand tip casting lightning · spell cast',
    svgPath: '/assets/app-icons/wizard.svg',
    runnerSvgPath: '/assets/runners/wizard.svg',
    matchedWallpaperId: 'arcane',
    bg: '#1E1138',
    fg: '#FDE68A',
    accent: '#F59E0B',
    theme: {
      id: 2,
      accent: '#F59E0B',
      accentSoft: 'rgba(245, 158, 11, 0.18)',
      barGradient: 'linear-gradient(90deg, #5B21B6 0%, #9333EA 45%, #F59E0B 82%, #FEF08A 100%)',
      barGlow: '0 0 10px rgba(251, 191, 36, 0.68)',
      homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(168, 85, 247, 0.20) 0%, rgba(245, 158, 11, 0.10) 44%, transparent 78%)',
    },
  },
  {
    id: 3,
    slug: 'frost',
    name: 'Frost',
    note: 'Jagged ice spire · storm clouds & Himalayan peaks',
    svgPath: '/assets/app-icons/frost.svg',
    runnerSvgPath: '/assets/runners/frost.svg',
    matchedWallpaperId: 'himalaya',
    bg: '#080E1C',
    fg: '#F0F9FF',
    accent: '#7DD3FC',
    theme: {
      id: 3,
      accent: '#38BDF8',
      accentSoft: 'rgba(125, 211, 252, 0.22)',
      barGradient: 'linear-gradient(90deg, #0284C7 0%, #38BDF8 52%, #E0F2FE 88%, #FFFFFF 100%)',
      barGlow: '0 0 12px rgba(125, 211, 252, 0.78)',
      homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(186, 230, 253, 0.28) 0%, rgba(56, 189, 248, 0.10) 45%, transparent 78%)',
    },
  },
  {
    id: 4,
    slug: 'neon',
    name: 'Neon',
    note: 'Small tail prism · bold neon spectrum bolt',
    svgPath: '/assets/app-icons/neon.svg',
    runnerSvgPath: '/assets/runners/neon.svg',
    matchedWallpaperId: 'prism',
    bg: '#070812',
    fg: '#22D3EE',
    accent: '#E879F9',
    theme: {
      id: 4,
      accent: '#E879F9',
      accentSoft: 'rgba(232, 121, 249, 0.20)',
      barGradient: 'linear-gradient(90deg, #22D3EE 0%, #818CF8 28%, #E879F9 56%, #F43F5E 80%, #FDE047 100%)',
      barGlow: '0 0 12px rgba(232, 121, 249, 0.72)',
      homeAura: 'radial-gradient(62% 100% at 50% 0%, rgba(34, 211, 238, 0.16) 0%, rgba(232, 121, 249, 0.12) 40%, rgba(244, 63, 94, 0.05) 62%, transparent 80%)',
    },
  },
] as const;

export function getAppIconAsset(iconId: AppIconId = 0): AppIconAsset {
  return APP_ICON_ASSETS.find((a) => a.id === iconId) ?? APP_ICON_ASSETS[0];
}

export function getIconThemeMeta(iconId?: AppIconId): IconThemeMeta {
  return getAppIconAsset((iconId ?? 0) as AppIconId).theme;
}

export const APP_ICONS = APP_ICON_ASSETS;
