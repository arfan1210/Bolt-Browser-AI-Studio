import { SkinId } from '../../types/bolt';

export interface SkinPalette {
  bg: string;
  surface: string;
  surface2: string;
  text: string;
  textDim: string;
  outline: string;
  tint: string;
  accent: string;
  accentSoft: string;
  bar: string;
  glass: string;
  blur: string;
  shadow: string;
}

export interface SkinMeta {
  id: SkinId;
  name: string;
  tagline: string;
  radius: number;
  radiusSm: number;
  light: SkinPalette;
  dark: SkinPalette;
}

export const ACCENT_SWATCHES = [
  { name: 'Purple', hex: '#7C4DFF' },
  { name: 'Blue', hex: '#3E8BFF' },
  { name: 'Green', hex: '#22C55E' },
  { name: 'Pink', hex: '#EC4899' },
  { name: 'Orange', hex: '#F97316' },
  { name: 'Monochrome', hex: '#9E9E9E' },
] as const;

export const GROUP_COLORS = [
  { name: 'Red', hex: '#EF5350' },
  { name: 'Orange', hex: '#FFA726' },
  { name: 'Yellow', hex: '#FFCA28' },
  { name: 'Green', hex: '#66BB6A' },
  { name: 'Teal', hex: '#26A69A' },
  { name: 'Blue', hex: '#42A5F5' },
  { name: 'Purple', hex: '#AB47BC' },
  { name: 'Pink', hex: '#EC407A' },
] as const;

/**
 * Exact Zen surface families ported from com.bolt.browser.util.ZenTokens (wip/v1437).
 * Order matches AppearanceActivity.SKIN_IDS: Zen (5) first, then Classic (0)..Pulse (4).
 */
export const SKINS: SkinMeta[] = [
  {
    id: 5,
    name: 'Zen',
    tagline: 'Warm neutrals, calm terracotta accent, floating capsule',
    radius: 16,
    radiusSm: 12,
    light: {
      bg: '#F6F5F2',
      surface: '#FFFFFF',
      surface2: '#ECEAE4',
      text: '#1A1A1C',
      textDim: '#6B6A66',
      outline: 'rgba(0,0,0,0.08)',
      tint: '#4A4946',
      accent: '#D4644A',
      accentSoft: 'rgba(212,100,74,0.13)',
      bar: 'rgba(246,245,242,0.84)',
      glass: 'rgba(246,245,242,0.80)',
      blur: '18px',
      shadow: 'none',
    },
    dark: {
      bg: '#131315',
      surface: '#1C1C1F',
      surface2: '#252529',
      text: '#F2F1EE',
      textDim: '#9B9A97',
      outline: 'rgba(255,255,255,0.09)',
      tint: '#D4D3CF',
      accent: '#E8846B',
      accentSoft: 'rgba(232,132,107,0.16)',
      bar: 'rgba(28,28,31,0.82)',
      glass: 'rgba(28,28,31,0.80)',
      blur: '18px',
      shadow: 'none',
    },
  },
  {
    id: 0,
    name: 'Classic',
    tagline: 'Cool neutrals — clean light, dark, or follow system',
    radius: 16,
    radiusSm: 10,
    light: {
      bg: '#FAFAFD',
      surface: '#FFFFFF',
      surface2: '#EDEDF4',
      text: '#1B1B20',
      textDim: '#6E6E7A',
      outline: 'rgba(0,0,0,0.08)',
      tint: '#5A5A66',
      accent: '#3E8BFF',
      accentSoft: 'rgba(62,139,255,0.14)',
      bar: 'rgba(250,250,253,0.88)',
      glass: 'rgba(250,250,253,0.80)',
      blur: '12px',
      shadow: 'none',
    },
    dark: {
      bg: '#0E0E13',
      surface: '#1A1A22',
      surface2: '#26262F',
      text: '#EDEDF2',
      textDim: '#9A9AA8',
      outline: 'rgba(255,255,255,0.11)',
      tint: '#CFCFD8',
      accent: '#3E8BFF',
      accentSoft: 'rgba(62,139,255,0.18)',
      bar: 'rgba(26,26,34,0.84)',
      glass: 'rgba(26,26,34,0.80)',
      blur: '12px',
      shadow: 'none',
    },
  },
  {
    id: 1,
    name: 'Aura',
    tagline: 'Violet glass — smoked indigo or frosted lilac',
    radius: 16,
    radiusSm: 12,
    light: {
      bg: '#F4F1FD',
      surface: '#FFFFFF',
      surface2: '#ECE9F9',
      text: '#221A3E',
      textDim: '#6F6793',
      outline: 'rgba(34,26,62,0.08)',
      tint: '#55506F',
      accent: '#7B5CFF',
      accentSoft: 'rgba(123,92,255,0.15)',
      bar: 'rgba(244,241,253,0.82)',
      glass: 'rgba(244,241,253,0.80)',
      blur: '20px',
      shadow: 'none',
    },
    dark: {
      bg: '#0C0A1E',
      surface: '#16122B',
      surface2: '#1E1A38',
      text: '#F2EFFF',
      textDim: '#C6B9F5',
      outline: 'rgba(255,255,255,0.11)',
      tint: '#FFFFFF',
      accent: '#9A7BFF',
      accentSoft: 'rgba(154,123,255,0.20)',
      bar: 'rgba(22,18,43,0.80)',
      glass: 'rgba(22,18,43,0.80)',
      blur: '22px',
      shadow: 'none',
    },
  },
  {
    id: 2,
    name: 'Mono',
    tagline: 'True-black flat minimal with ink contrast',
    radius: 12,
    radiusSm: 8,
    light: {
      bg: '#FFFFFF',
      surface: '#FFFFFF',
      surface2: '#F1F1F1',
      text: '#0A0A0A',
      textDim: '#767676',
      outline: 'rgba(0,0,0,0.08)',
      tint: '#2B2B2B',
      accent: '#111111',
      accentSoft: 'rgba(17,17,17,0.10)',
      bar: 'rgba(255,255,255,0.92)',
      glass: 'rgba(255,255,255,0.80)',
      blur: '0px',
      shadow: 'none',
    },
    dark: {
      bg: '#000000',
      surface: '#0A0A0A',
      surface2: '#181818',
      text: '#FFFFFF',
      textDim: '#8F8F8F',
      outline: 'rgba(255,255,255,0.12)',
      tint: '#EDEDED',
      accent: '#EDEDED',
      accentSoft: 'rgba(237,237,237,0.18)',
      bar: 'rgba(10,10,10,0.88)',
      glass: 'rgba(10,10,10,0.80)',
      blur: '0px',
      shadow: 'none',
    },
  },
  {
    id: 3,
    name: 'Origins',
    tagline: 'Warm cream & umber with tactile terracotta',
    radius: 18,
    radiusSm: 12,
    light: {
      bg: '#F0E9DB',
      surface: '#FAF5EA',
      surface2: '#E5DCC8',
      text: '#3D3223',
      textDim: '#8C7F65',
      outline: 'rgba(61,50,35,0.08)',
      tint: '#6B5D44',
      accent: '#C96F4A',
      accentSoft: 'rgba(201,111,74,0.15)',
      bar: 'rgba(240,233,219,0.86)',
      glass: 'rgba(240,233,219,0.80)',
      blur: '10px',
      shadow: 'none',
    },
    dark: {
      bg: '#1B150E',
      surface: '#281F15',
      surface2: '#362A1C',
      text: '#F2E8D6',
      textDim: '#B09C77',
      outline: 'rgba(255,255,255,0.11)',
      tint: '#E0CFA9',
      accent: '#F0A05A',
      accentSoft: 'rgba(240,160,90,0.18)',
      bar: 'rgba(40,31,21,0.84)',
      glass: 'rgba(40,31,21,0.80)',
      blur: '10px',
      shadow: 'none',
    },
  },
  {
    id: 4,
    name: 'Pulse',
    tagline: 'Deep indigo & electric teal daylight',
    radius: 16,
    radiusSm: 11,
    light: {
      bg: '#F1EFFE',
      surface: '#FFFFFF',
      surface2: '#E6E2FF',
      text: '#221B47',
      textDim: '#6F6A9C',
      outline: 'rgba(34,27,71,0.08)',
      tint: '#5A5484',
      accent: '#00A878',
      accentSoft: 'rgba(0,168,120,0.15)',
      bar: 'rgba(241,239,254,0.86)',
      glass: 'rgba(241,239,254,0.80)',
      blur: '14px',
      shadow: 'none',
    },
    dark: {
      bg: '#131033',
      surface: '#201B4E',
      surface2: '#322A66',
      text: '#F0EDFF',
      textDim: '#9B93E8',
      outline: 'rgba(255,255,255,0.11)',
      tint: '#D4CCFF',
      accent: '#00E5C0',
      accentSoft: 'rgba(0,229,192,0.18)',
      bar: 'rgba(32,27,78,0.84)',
      glass: 'rgba(32,27,78,0.80)',
      blur: '14px',
      shadow: 'none',
    },
  },
];
