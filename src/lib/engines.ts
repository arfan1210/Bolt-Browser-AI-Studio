import { SearchEngine } from '../types/bolt';

export interface BuiltinEngine {
  name: string;
  url: string;
  icon: string;
}

export const BUILTIN_ENGINES: BuiltinEngine[] = [
  { name: 'Google', url: 'https://www.google.com/search?q=%s', icon: '/engines/ic_engine_google.png' },
  { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s', icon: '/engines/ic_engine_ddg.png' },
  { name: 'Bing', url: 'https://www.bing.com/search?q=%s', icon: '/engines/ic_engine_bing.png' },
  { name: 'Brave Search', url: 'https://search.brave.com/search?q=%s', icon: '/engines/ic_engine_brave.png' },
  { name: 'Startpage', url: 'https://www.startpage.com/sp/search?query=%s', icon: '/engines/ic_engine_startpage.png' },
];

export const UA_PRESETS = [
  { name: 'Default (mobile)', value: '' },
  { name: 'Chrome desktop', value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' },
  { name: 'Firefox desktop', value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:126.0) Gecko/20100101 Firefox/126.0' },
  { name: 'Safari iOS', value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1' },
  { name: 'Safari macOS', value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15' },
];

// Presets from Engines.kt
export const BANG_PRESETS: SearchEngine[] = [
  { name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=%s', bang: 'w' },
  { name: 'YouTube', url: 'https://www.youtube.com/results?search_query=%s', bang: 'yt' },
  { name: 'Google', url: 'https://www.google.com/search?q=%s', bang: 'g' },
  { name: 'GitHub', url: 'https://github.com/search?q=%s', bang: 'gh' },
  { name: 'Stack Overflow', url: 'https://stackoverflow.com/search?q=%s', bang: 'so' },
  { name: 'Amazon', url: 'https://www.amazon.com/s?k=%s', bang: 'a' },
  { name: 'Google Maps', url: 'https://www.google.com/maps/search/%s', bang: 'm' },
  { name: 'Google Images', url: 'https://www.google.com/search?tbm=isch&q=%s', bang: 'i' },
  { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s', bang: 'd' },
  { name: 'Google News', url: 'https://news.google.com/search?q=%s', bang: 'n' },
];

export function resolveBang(input: string, customEngines: SearchEngine[]): { url: string; engine: SearchEngine } | null {
  const q = input.trim();
  if (!q.startsWith('!')) return null;
  const sp = q.indexOf(' ');
  if (sp < 2) return null;
  const bang = q.slice(1, sp).toLowerCase();
  const rest = q.slice(sp + 1).trim();
  if (!rest) return null;
  const hit = customEngines.find((e) => e.bang.toLowerCase() === bang);
  if (!hit) return null;
  return {
    url: hit.url.replace('%s', encodeURIComponent(rest)),
    engine: hit,
  };
}

export function normalizeInputToUrl(
  raw: string,
  activeEngineIdx: number,
  customEngines: SearchEngine[]
): string {
  const s = raw.trim();
  if (!s) return 'bolt:home';
  if (s === 'bolt:home') return 'bolt:home';
  const bang = resolveBang(s, customEngines);
  if (bang) return bang.url;
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(s) && !s.includes(' ')) {
    return `https://${s}`;
  }
  const eng = BUILTIN_ENGINES[activeEngineIdx] ?? BUILTIN_ENGINES[0];
  return eng.url.replace('%s', encodeURIComponent(s));
}

export function queryOf(url: string, customEngines: SearchEngine[]): string | null {
  if (!url || !url.startsWith('http')) return null;
  const u = url.split('#')[0];
  const templates = [
    ...BUILTIN_ENGINES.map((e) => e.url),
    ...customEngines.map((e) => e.url),
  ];
  for (const tpl of templates) {
    const i = tpl.indexOf('%s');
    if (i < 0) continue;
    const pre = tpl.slice(0, i);
    const post = tpl.slice(i + 2);
    if (!u.startsWith(pre)) continue;
    const mid = post ? (u.endsWith(post) ? u.slice(pre.length, u.length - post.length) : null) : u.slice(pre.length);
    if (!mid) continue;
    try {
      const dec = decodeURIComponent(mid.split('&')[0].replace(/\+/g, ' ')).trim();
      if (dec) return dec;
    } catch {
      return mid;
    }
  }
  try {
    const parsed = new URL(u);
    for (const k of ['q', 'query', 'search_query', 'text', 'k']) {
      const v = parsed.searchParams.get(k);
      if (v && v.trim()) return v.trim();
    }
  } catch {
    return null;
  }
  return null;
}
