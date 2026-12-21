import { AppIconId, WallpaperId } from '../types/bolt';

export interface BuiltinWallpaper {
  id: Exclude<WallpaperId, 'none' | 'custom'>;
  name: string;
  iconId?: AppIconId;
  alwaysLightLabel?: boolean;
  dark: { a: string; b: string; accent: string; accent2: string };
  light: { a: string; b: string; accent: string; accent2: string };
}

/**
 * Port of com.bolt.browser.util.DefaultWallpapers (wip/v1437 warm harmonization)
 * plus 5 handcrafted wallpapers matching Bolt's app icons & themes.
 */
export const BUILTIN_WALLPAPERS: BuiltinWallpaper[] = [
  {
    id: 'volt',
    name: 'Volt',
    iconId: 0,
    alwaysLightLabel: true,
    dark: { a: '#0A1C45', b: '#060B1E', accent: '#38BDF8', accent2: '#2563EB' },
    light: { a: '#1D4ED8', b: '#2563EB', accent: '#E0F2FE', accent2: '#38BDF8' },
  },
  {
    id: 'meadow',
    name: 'Pika',
    iconId: 1,
    dark: { a: '#423007', b: '#181104', accent: '#FACC15', accent2: '#EF4444' },
    light: { a: '#FEF08A', b: '#FDE047', accent: '#FFFFFF', accent2: '#F59E0B' },
  },
  {
    id: 'arcane',
    name: 'Wizard',
    iconId: 2,
    alwaysLightLabel: true,
    dark: { a: '#1E1138', b: '#0C071B', accent: '#FDE047', accent2: '#9333EA' },
    light: { a: '#3B1E6D', b: '#1E1138', accent: '#FEF08A', accent2: '#A855F7' },
  },
  {
    id: 'himalaya',
    name: 'Frost',
    iconId: 3,
    alwaysLightLabel: true,
    dark: { a: '#081226', b: '#0D2B4C', accent: '#E0F2FE', accent2: '#38BDF8' },
    light: { a: '#16355B', b: '#38BDF8', accent: '#FFFFFF', accent2: '#BAE6FD' },
  },
  {
    id: 'prism',
    name: 'Neon',
    iconId: 4,
    alwaysLightLabel: true,
    dark: { a: '#050712', b: '#120926', accent: '#22D3EE', accent2: '#E879F9' },
    light: { a: '#0B0F24', b: '#1D1138', accent: '#22D3EE', accent2: '#F43F5E' },
  },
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

const ICON_TO_WALLPAPER: Record<AppIconId, Exclude<WallpaperId, 'none' | 'custom'>> = {
  0: 'volt',
  1: 'meadow',
  2: 'arcane',
  3: 'himalaya',
  4: 'prism',
};

export function iconWallpaperId(iconId: AppIconId = 0): Exclude<WallpaperId, 'none' | 'custom'> {
  return ICON_TO_WALLPAPER[iconId] ?? 'volt';
}

function svgBg(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function wallpaperDataCss(id: WallpaperId, isDark: boolean, customUrl = ''): string | undefined {
  if (id === 'none') return undefined;
  if (id === 'custom' && customUrl) {
    return `url("${customUrl}")`;
  }
  const wp = BUILTIN_WALLPAPERS.find((w) => w.id === id);
  if (!wp) return undefined;
  const p = isDark ? wp.dark : wp.light;
  switch (id) {
    case 'volt': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${p.a}"/><stop offset="100%" stop-color="${p.b}"/></linearGradient><radialGradient id="g1" cx="68%" cy="24%" r="55%"><stop offset="0%" stop-color="${p.accent}" stop-opacity="0.38"/><stop offset="100%" stop-color="${p.b}" stop-opacity="0"/></radialGradient><radialGradient id="g2" cx="25%" cy="80%" r="50%"><stop offset="0%" stop-color="${p.accent2}" stop-opacity="0.32"/><stop offset="100%" stop-color="${p.b}" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1200" fill="url(#bg)"/><rect width="800" height="1200" fill="url(#g1)"/><rect width="800" height="1200" fill="url(#g2)"/><path d="M510 -20L360 410L475 410L295 820L340 490L245 490Z" fill="#FFFFFF" opacity="0.06"/><path d="M-20 840L240 620L420 740L820 430" fill="none" stroke="${p.accent}" stroke-width="2" opacity="0.18"/><path d="M-10 910L290 700L470 810L810 540" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity="0.1"/></svg>`;
      return svgBg(svg);
    }
    case 'meadow': {
      const dotOp = isDark ? '0.16' : '0.24';
      const boltFill = isDark ? '#FACC15' : '#FFFFFF';
      const boltOp = isDark ? '0.12' : '0.26';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="bg" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0%" stop-color="${p.a}"/><stop offset="100%" stop-color="${p.b}"/></linearGradient><radialGradient id="sun" cx="50%" cy="22%" r="55%"><stop offset="0%" stop-color="${p.accent}" stop-opacity="${isDark ? '0.28' : '0.52'}"/><stop offset="100%" stop-color="${p.b}" stop-opacity="0"/></radialGradient><radialGradient id="cheek1" cx="12%" cy="82%" r="28%"><stop offset="0%" stop-color="#EF4444" stop-opacity="${dotOp}"/><stop offset="100%" stop-color="#EF4444" stop-opacity="0"/></radialGradient><radialGradient id="cheek2" cx="88%" cy="82%" r="28%"><stop offset="0%" stop-color="#EF4444" stop-opacity="${dotOp}"/><stop offset="100%" stop-color="#EF4444" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1200" fill="url(#bg)"/><rect width="800" height="1200" fill="url(#sun)"/><rect width="800" height="1200" fill="url(#cheek1)"/><rect width="800" height="1200" fill="url(#cheek2)"/><path d="M480 260H640L598 370H530L554 445H465L480 520H410L418 590H365L356 485H426L410 415H488L464 345H435Z" fill="${boltFill}" opacity="${boltOp}"/><circle cx="150" cy="240" r="95" fill="none" stroke="${boltFill}" stroke-width="2" opacity="${isDark ? '0.12' : '0.25'}"/><circle cx="660" cy="910" r="130" fill="none" stroke="${boltFill}" stroke-width="2" opacity="${isDark ? '0.1' : '0.22'}"/><circle cx="190" cy="540" r="8" fill="${boltFill}" opacity="0.35"/><circle cx="650" cy="210" r="6" fill="${boltFill}" opacity="0.35"/><circle cx="610" cy="680" r="10" fill="${boltFill}" opacity="0.28"/></svg>`;
      return svgBg(svg);
    }
    case 'arcane': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="bg" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0%" stop-color="${p.b}"/><stop offset="52%" stop-color="${p.a}"/><stop offset="100%" stop-color="#140A2B"/></linearGradient><radialGradient id="orb" cx="62%" cy="32%" r="45%"><stop offset="0%" stop-color="#FEF08A" stop-opacity="0.28"/><stop offset="40%" stop-color="${p.accent2}" stop-opacity="0.22"/><stop offset="100%" stop-color="${p.b}" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1200" fill="url(#bg)"/><rect width="800" height="1200" fill="url(#orb)"/><g fill="none" stroke="#FDE68A" stroke-opacity="0.16" stroke-width="1.5"><path d="M120 260L260 190L390 290L500 180L640 250"/><path d="M190 920L330 820L470 880L620 750"/><circle cx="500" cy="380" r="160" stroke-dasharray="6 10" stroke-opacity="0.14"/><circle cx="500" cy="380" r="240" stroke-opacity="0.08"/></g><g fill="#FEF3C7"><circle cx="120" cy="260" r="3" opacity="0.8"/><circle cx="260" cy="190" r="2.2" opacity="0.65"/><circle cx="390" cy="290" r="2.6" opacity="0.72"/><circle cx="500" cy="180" r="3.4" opacity="0.85"/><circle cx="640" cy="250" r="2.4" opacity="0.7"/><circle cx="160" cy="480" r="1.8" opacity="0.55"/><circle cx="710" cy="510" r="2.2" opacity="0.6"/><circle cx="280" cy="650" r="1.6" opacity="0.5"/><circle cx="620" cy="750" r="2.8" opacity="0.72"/><circle cx="190" cy="920" r="2.4" opacity="0.68"/><circle cx="470" cy="880" r="2" opacity="0.6"/><circle cx="340" cy="1040" r="1.8" opacity="0.5"/><path d="M498 355L502 376L523 380L502 384L498 405L494 384L473 380L494 376Z" fill="#FEF08A" opacity="0.48"/></g></svg>`;
      return svgBg(svg);
    }
    case 'himalaya': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#060B18"/><stop offset="35%" stop-color="#102542"/><stop offset="68%" stop-color="#0369A1"/><stop offset="100%" stop-color="#7DD3FC"/></linearGradient><radialGradient id="mist" cx="50%" cy="62%" r="48%"><stop offset="0%" stop-color="#E0F2FE" stop-opacity="0.34"/><stop offset="100%" stop-color="#060B18" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1200" fill="url(#sky)"/><rect width="800" height="1200" fill="url(#mist)"/><path d="M-20 0H820V190C740 245 645 235 585 180C510 240 400 245 325 180C240 250 105 245 30 185L-20 210Z" fill="#070D1B" opacity="0.76"/><path d="M-20 0H820V135C720 185 600 175 530 125C445 185 305 180 230 130C140 185 45 170 -20 130Z" fill="#1E293B" opacity="0.78"/><path d="M0 1200V875L110 785L205 845L335 720L455 835L575 745L690 825L800 765V1200Z" fill="#0C2D52" opacity="0.62"/><path d="M0 1200V955L95 855L190 925L330 785L430 895L545 815L665 900L800 825V1200Z" fill="#1E4B7A" opacity="0.78"/><path d="M330 785L378 860L335 848L302 868L278 842Z" fill="#FFFFFF" opacity="0.86"/><path d="M545 815L588 878L550 866L518 880L500 858Z" fill="#E0F2FE" opacity="0.82"/><path d="M95 855L132 908L98 898L68 912Z" fill="#E0F2FE" opacity="0.78"/><path d="M0 1200V1045L145 945L265 1015L415 885L565 1005L685 925L800 1000V1200Z" fill="#0A192F" opacity="0.92"/><path d="M415 885L475 965L428 948L388 972L358 938Z" fill="#F0F9FF" opacity="0.92"/><path d="M685 925L735 988L688 974L650 990Z" fill="#E0F2FE" opacity="0.82"/><g fill="#FFFFFF"><circle cx="120" cy="340" r="3" opacity="0.7"/><circle cx="240" cy="460" r="2.2" opacity="0.55"/><circle cx="380" cy="310" r="2.5" opacity="0.65"/><circle cx="520" cy="420" r="3.4" opacity="0.72"/><circle cx="670" cy="330" r="2.4" opacity="0.6"/><circle cx="170" cy="610" r="2" opacity="0.5"/><circle cx="610" cy="590" r="2.6" opacity="0.65"/><circle cx="440" cy="560" r="1.8" opacity="0.55"/><circle cx="720" cy="510" r="2.2" opacity="0.58"/><circle cx="90" cy="500" r="2.6" opacity="0.6"/></g><g stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.55" transform="translate(210 310)"><line x1="0" y1="-12" x2="0" y2="12"/><line x1="-10.4" y1="-6" x2="10.4" y2="6"/><line x1="-10.4" y1="6" x2="10.4" y2="-6"/></g><g stroke="#E0F2FE" stroke-width="1.4" stroke-linecap="round" opacity="0.5" transform="translate(610 430)"><line x1="0" y1="-10" x2="0" y2="10"/><line x1="-8.6" y1="-5" x2="8.6" y2="5"/><line x1="-8.6" y1="5" x2="8.6" y2="-5"/></g></svg>`;
      return svgBg(svg);
    }
    case 'prism': {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${p.a}"/><stop offset="100%" stop-color="${p.b}"/></linearGradient><linearGradient id="spec" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#22D3EE" stop-opacity="0.55"/><stop offset="28%" stop-color="#818CF8" stop-opacity="0.45"/><stop offset="56%" stop-color="#E879F9" stop-opacity="0.45"/><stop offset="80%" stop-color="#F43F5E" stop-opacity="0.38"/><stop offset="100%" stop-color="#FDE047" stop-opacity="0.3"/></linearGradient><radialGradient id="src" cx="20%" cy="74%" r="36%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.22"/><stop offset="45%" stop-color="#22D3EE" stop-opacity="0.16"/><stop offset="100%" stop-color="#050712" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1200" fill="url(#bg)"/><rect width="800" height="1200" fill="url(#src)"/><polygon points="180,875 820,260 820,560 220,900" fill="url(#spec)" opacity="0.55"/><polygon points="190,885 820,420 820,480" fill="#22D3EE" opacity="0.18"/><polygon points="190,885 820,330 820,385" fill="#E879F9" opacity="0.18"/><polygon points="190,885 820,260 820,305" fill="#FDE047" opacity="0.14"/><line x1="-10" y1="955" x2="132" y2="892" stroke="#FFFFFF" stroke-width="2.6" opacity="0.72"/><polygon points="165,830 230,938 100,938" fill="#FFFFFF" fill-opacity="0.1" stroke="#F8FAFC" stroke-opacity="0.5" stroke-width="2.2" stroke-linejoin="round"/><line x1="130" y1="892" x2="200" y2="885" stroke="#FFFFFF" stroke-width="1.8" opacity="0.65"/></svg>`;
      return svgBg(svg);
    }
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
  { id: 0, name: 'Bolt (default)', note: 'Blue flat-top thunder · zoom & spark burst', bg: '#2563EB', fg: '#FFFFFF', accent: '#38BDF8' },
  { id: 1, name: 'Pika', note: 'Stepped tail lightning · chubby rolling Pika', bg: '#FACC15', fg: '#292524', accent: '#78350F' },
  { id: 2, name: 'Wizard', note: 'Wand tip casting lightning · spell cast', bg: '#1E1138', fg: '#FDE68A', accent: '#F59E0B' },
  { id: 3, name: 'Frost', note: 'Jagged ice spire · storm clouds & Himalayan peaks', bg: '#080E1C', fg: '#F0F9FF', accent: '#7DD3FC' },
  { id: 4, name: 'Neon', note: 'Small tail prism · bold neon spectrum bolt', bg: '#070812', fg: '#22D3EE', accent: '#E879F9' },
] as const;
