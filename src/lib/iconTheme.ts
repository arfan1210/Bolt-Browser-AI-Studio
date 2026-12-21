import { AppIconId } from '../types/bolt';

export interface IconThemeMeta {
  id: AppIconId;
  accent: string;
  accentSoft: string;
  barGradient: string;
  barGlow: string;
  homeAura: string;
}

const THEMES: Record<AppIconId, IconThemeMeta> = {
  0: {
    id: 0,
    accent: '#2563EB',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    barGradient: 'linear-gradient(90deg, #1D4ED8 0%, #2563EB 50%, #38BDF8 100%)',
    barGlow: '0 0 10px rgba(56, 189, 248, 0.65)',
    homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(56, 189, 248, 0.22) 0%, rgba(37, 99, 235, 0.08) 45%, transparent 78%)',
  },
  1: {
    id: 1,
    accent: '#EAB308',
    accentSoft: 'rgba(250, 204, 21, 0.20)',
    barGradient: 'linear-gradient(90deg, #F59E0B 0%, #FACC15 60%, #FEF08A 100%)',
    barGlow: '0 0 10px rgba(250, 204, 21, 0.72)',
    homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(250, 204, 21, 0.24) 0%, rgba(245, 158, 11, 0.07) 48%, transparent 78%)',
  },
  2: {
    id: 2,
    accent: '#F59E0B',
    accentSoft: 'rgba(245, 158, 11, 0.18)',
    barGradient: 'linear-gradient(90deg, #5B21B6 0%, #9333EA 45%, #F59E0B 82%, #FEF08A 100%)',
    barGlow: '0 0 10px rgba(251, 191, 36, 0.68)',
    homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(168, 85, 247, 0.20) 0%, rgba(245, 158, 11, 0.10) 44%, transparent 78%)',
  },
  3: {
    id: 3,
    accent: '#38BDF8',
    accentSoft: 'rgba(125, 211, 252, 0.22)',
    barGradient: 'linear-gradient(90deg, #0284C7 0%, #38BDF8 52%, #E0F2FE 88%, #FFFFFF 100%)',
    barGlow: '0 0 12px rgba(125, 211, 252, 0.78)',
    homeAura: 'radial-gradient(60% 100% at 50% 0%, rgba(186, 230, 253, 0.28) 0%, rgba(56, 189, 248, 0.10) 45%, transparent 78%)',
  },
  4: {
    id: 4,
    accent: '#E879F9',
    accentSoft: 'rgba(232, 121, 249, 0.20)',
    barGradient: 'linear-gradient(90deg, #22D3EE 0%, #818CF8 28%, #E879F9 56%, #F43F5E 80%, #FDE047 100%)',
    barGlow: '0 0 12px rgba(232, 121, 249, 0.72)',
    homeAura: 'radial-gradient(62% 100% at 50% 0%, rgba(34, 211, 238, 0.16) 0%, rgba(232, 121, 249, 0.12) 40%, rgba(244, 63, 94, 0.05) 62%, transparent 80%)',
  },
};

export function getIconThemeMeta(iconId?: AppIconId): IconThemeMeta {
  return THEMES[(iconId ?? 0) as AppIconId] ?? THEMES[0];
}
