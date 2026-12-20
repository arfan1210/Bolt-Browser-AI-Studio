// Port of com.bolt.browser.adblock.FilterEngine rule parser, matcher & wip/v1437 tier catalog

export interface ParsedRule {
  raw: string;
  allow: boolean;
  cosmetic: boolean;
  selector?: string;
  hostAnchor?: string;
  pattern: string;
  domains?: string[];
}

export interface FilterTierInfo {
  key: string;
  name: string;
  description: string;
  group: 'bundled' | 'catalog';
  url: string;
  defaultOn: boolean;
  sampleRules: string[];
}

/** Lightweight offline floor bundled in wip/v1437 assets/filters/peterlowe.txt */
export const SAMPLE_PETERLOWE_RULES = [
  '||1-1ads.com^',
  '||101com.com^',
  '||180hits.de^',
  '||1rx.io^',
  '||207.net^',
  '||247media.com^',
  '||admob.com^',
  '||adroll.com^',
  '||adsafeprotected.com^',
  '||serving-sys.com^',
  '||yieldmanager.com^',
];

export const SAMPLE_EASYLIST_RULES = [
  '||doubleclick.net^',
  '||googlesyndication.com^',
  '||googleadservices.com^',
  '||adservice.google.com^',
  '||amazon-adsystem.com^',
  '||taboola.com^',
  '||outbrain.com^',
  '||criteo.com^',
  '||adnxs.com^',
  '||pubmatic.com^',
  '||rubiconproject.com^',
  '##.ad-banner',
  '##.sponsored-content',
  '##[id^="google_ads_"]',
  '@@||github.com^',
];

export const SAMPLE_EASYPRIVACY_RULES = [
  '||google-analytics.com^',
  '||googletagmanager.com^',
  '||connect.facebook.net^',
  '||pixel.advertising.com^',
  '||scorecardresearch.com^',
  '||hotjar.com^',
  '||mixpanel.com^',
  '||segment.io^',
  '||clarity.ms^',
];

/** Exact filter list catalog from wip/v1437 FilterEngine.java */
export const FILTER_TIERS: FilterTierInfo[] = [
  {
    key: 'agmobile',
    name: 'AdGuard Mobile ads',
    description: 'Optimized mobile ad & interstitial blocking (11_optimized)',
    group: 'bundled',
    url: 'https://filters.adtidy.org/android/filters/11_optimized.txt',
    defaultOn: true,
    sampleRules: ['||applovin.com^', '||unityads.unity3d.com^', '||vungle.com^'],
  },
  {
    key: 'agurltrack',
    name: 'AdGuard URL tracking',
    description: 'Strips known click-ID and telemetry redirectors (17_optimized)',
    group: 'bundled',
    url: 'https://filters.adtidy.org/android/filters/17_optimized.txt',
    defaultOn: true,
    sampleRules: ['||analytics.tiktok.com^', '||tr.snapchat.com^', '||branch.io^'],
  },
  {
    key: 'agcookie',
    name: 'AdGuard Cookie notices',
    description: 'Hides intrusive GDPR & consent overlays (18_optimized)',
    group: 'bundled',
    url: 'https://filters.adtidy.org/android/filters/18_optimized.txt',
    defaultOn: true,
    sampleRules: ['||cookielaw.org^', '||onetrust.com^', '##.cookie-consent-banner'],
  },
  {
    key: 'hzpro',
    name: 'HaGeZi Multi PRO',
    description: 'DNS-grade multi-list blocking ads, trackers & telemetry',
    group: 'bundled',
    url: 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/adblock/pro.txt',
    defaultOn: true,
    sampleRules: ['||telemetry.microsoft.com^', '||events.data.microsoft.com^', '||metrics.icloud.com^'],
  },
  {
    key: 'antiafk',
    name: 'Anti-Adblock Killer',
    description: 'EasyList companion rules for sites blocking ad blockers',
    group: 'bundled',
    url: 'https://easylist-downloads.adblockplus.org/antiadblockfilters.txt',
    defaultOn: false,
    sampleRules: ['||blockadblock.com^', '||fuckadblock.com^'],
  },
  {
    key: 'ublockqf',
    name: 'uBlock filters — Quick fixes',
    description: 'Rapid breakage and anti-adblock fixes (opt-in)',
    group: 'catalog',
    url: 'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/quick-fixes.txt',
    defaultOn: false,
    sampleRules: ['||adrecover.com^'],
  },
  {
    key: 'ublockmain',
    name: 'uBlock filters — main',
    description: 'uBlock Origin core blocking rules (opt-in)',
    group: 'catalog',
    url: 'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/filters.txt',
    defaultOn: false,
    sampleRules: ['||pagead.l.google.com^', '||popads.net^'],
  },
  {
    key: 'ublockmobile',
    name: 'uBlock filters — Mobile',
    description: 'Mobile-specific annoyances and redirects (opt-in)',
    group: 'catalog',
    url: 'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/filters-mobile.txt',
    defaultOn: false,
    sampleRules: ['||smartbanner.js^'],
  },
  {
    key: 'ublockprivacy',
    name: 'uBlock filters — Privacy',
    description: 'Strict tracking & fingerprinting protections (opt-in)',
    group: 'catalog',
    url: 'https://raw.githubusercontent.com/uBlockOrigin/uAssets/master/filters/privacy.txt',
    defaultOn: false,
    sampleRules: ['||sentry-cdn.com^', '||amplitude.com^'],
  },
  {
    key: 'adguardbase',
    name: 'AdGuard Base (optimized)',
    description: 'Large AdGuard general filter set (opt-in)',
    group: 'catalog',
    url: 'https://filters.adtidy.org/android/filters/2_optimized.txt',
    defaultOn: false,
    sampleRules: ['||adform.net^', '||moatads.com^'],
  },
  {
    key: 'hageziult',
    name: 'HaGeZi Multi Ultimate (aggressive)',
    description: 'Power tier — aggressive blocking; may break some logins (opt-in)',
    group: 'catalog',
    url: 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/adblock/ultimate.txt',
    defaultOn: false,
    sampleRules: ['||graph.instagram.com^', '||ads-api.twitter.com^'],
  },
];

export function collectActiveRulesText(opts: {
  customRules: string;
  listPeterlowe: boolean;
  listEasylist: boolean;
  listEasyprivacy: boolean;
  filterTiers: Record<string, boolean>;
  customListRules: string[];
}): string {
  const parts: string[] = [opts.customRules];
  if (opts.listPeterlowe) parts.push(SAMPLE_PETERLOWE_RULES.join('\n'));
  if (opts.listEasylist) parts.push(SAMPLE_EASYLIST_RULES.join('\n'));
  if (opts.listEasyprivacy) parts.push(SAMPLE_EASYPRIVACY_RULES.join('\n'));
  for (const tier of FILTER_TIERS) {
    if (opts.filterTiers?.[tier.key]) {
      parts.push(tier.sampleRules.join('\n'));
    }
  }
  for (const c of opts.customListRules) {
    parts.push(c);
  }
  return parts.join('\n');
}

export function parseFilterLines(text: string): ParsedRule[] {
  const out: ParsedRule[] = [];
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('!') || line.startsWith('[')) continue;
    if (line.includes('##') || line.includes('#@#')) {
      const allow = line.includes('#@#');
      const sep = allow ? '#@#' : '##';
      const [domPart, selector] = line.split(sep);
      out.push({
        raw: line,
        allow,
        cosmetic: true,
        selector: selector?.trim(),
        pattern: selector?.trim() || '',
        domains: domPart ? domPart.split(',').map((d) => d.trim()).filter(Boolean) : undefined,
      });
      continue;
    }
    const allow = line.startsWith('@@');
    const body = allow ? line.slice(2) : line;
    const rulePart = body.split('$')[0];
    let hostAnchor: string | undefined;
    let pattern = rulePart;
    if (rulePart.startsWith('||')) {
      const after = rulePart.slice(2);
      const cut = after.search(/[/?^]/);
      hostAnchor = (cut >= 0 ? after.slice(0, cut) : after).toLowerCase();
      pattern = after;
    }
    out.push({ raw: line, allow, cosmetic: false, hostAnchor, pattern: pattern.toLowerCase() });
  }
  return out;
}

export function testUrlAgainstRules(
  url: string,
  rules: ParsedRule[]
): { blocked: boolean; matchedRule: string | null } {
  const lower = url.toLowerCase();
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    host = lower;
  }
  let matchedBlock: string | null = null;
  for (const r of rules) {
    if (r.cosmetic) continue;
    let hit = false;
    if (r.hostAnchor) {
      hit = host === r.hostAnchor || host.endsWith(`.${r.hostAnchor}`);
    } else if (r.pattern) {
      const needle = r.pattern.replace(/\^/g, '').replace(/\*/g, '');
      hit = needle.length > 0 && lower.includes(needle);
    }
    if (hit) {
      if (r.allow) return { blocked: false, matchedRule: r.raw };
      if (!matchedBlock) matchedBlock = r.raw;
    }
  }
  return { blocked: matchedBlock !== null, matchedRule: matchedBlock };
}
