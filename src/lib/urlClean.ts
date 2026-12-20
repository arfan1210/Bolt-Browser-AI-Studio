// Port of com.bolt.browser.util.UrlClean (v1.3.40)

const KNOWN_TRACKERS = new Set([
  'fbclid',
  'gclid', 'gbraid', 'wbraid', 'dclid',
  'msclkid',
  'yclid',
  'ttclid', 'twclid', 'li_fat_id',
  'igshid', 'igsh',
  'mc_cid', 'mc_eid',
  'mkt_tok',
  '_ga', '_gl', '_ke',
  '_hsenc', '_hsmi',
  'cmpid', 'ocid', 'elqtrackid',
  'si',
  'spm', 'scm', 'vd_tc',
]);

export function isTrackerKey(key: string): boolean {
  if (!key) return false;
  const k = key.toLowerCase();
  return k.startsWith('utm_') || k === 'utm' || KNOWN_TRACKERS.has(k);
}

export function cleanUrl(url: string): string {
  if (!url) return '';
  const match = url.match(/^(https?:\/\/[^?#]*)([?][^#]*)?(#.*)?$/i);
  if (!match) return url;
  const [, base, query = '', frag = ''] = match;
  if (!query) return url;
  const kept = query
    .slice(1)
    .split('&')
    .filter((pair) => pair.length > 0 && !isTrackerKey(pair.split('=')[0]));
  return kept.length === 0 ? `${base}${frag}` : `${base}?${kept.join('&')}${frag}`;
}

export function countTrackers(url: string): number {
  if (!url) return 0;
  const match = url.match(/^[^?#]*[?]([^#]*)(#.*)?$/i);
  if (!match) return 0;
  return match[1]
    .split('&')
    .filter((pair) => pair.length > 0 && isTrackerKey(pair.split('=')[0])).length;
}
