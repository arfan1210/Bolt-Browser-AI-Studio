import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import * as cheerio from 'cheerio';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const MAX_BODY_BYTES = 8 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 12_000;

const DESKTOP_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isBlockedIp(ip: string): boolean {
  const addr = ip.trim().toLowerCase();
  if (!addr) return true;
  if (addr.startsWith('::ffff:')) {
    return isBlockedIp(addr.slice(7));
  }
  if (net.isIPv4(addr)) {
    const parts = addr.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (net.isIPv6(addr)) {
    if (addr === '::' || addr === '::1') return true;
    if (addr.startsWith('fc') || addr.startsWith('fd')) return true; // ULA
    if (addr.startsWith('fe8') || addr.startsWith('fe9') || addr.startsWith('fea') || addr.startsWith('feb')) return true; // link-local
    if (addr.startsWith('ff')) return true; // multicast
    return false;
  }
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https URLs are supported');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Blocked host');
  }
  const bareHost = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (net.isIP(bareHost)) {
    if (isBlockedIp(bareHost)) throw new Error('Blocked IP address');
    return parsed;
  }
  const records = await dns.lookup(bareHost, { all: true });
  if (!records.length || records.some((r) => isBlockedIp(r.address))) {
    throw new Error('Blocked destination address');
  }
  return parsed;
}

async function fetchSafe(
  rawUrl: string,
  opts: { ua?: string; accept?: string; acceptLanguage?: string } = {}
): Promise<{ res: globalThis.Response; finalUrl: string }> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const safeUrl = await assertSafeExternalUrl(currentUrl);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    let res: globalThis.Response;
    try {
      res = await fetch(safeUrl.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': opts.ua || MOBILE_UA,
          Accept: opts.accept || 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': opts.acceptLanguage || 'en-US,en;q=0.9',
        },
      });
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) return { res, finalUrl: safeUrl.toString() };
      currentUrl = new URL(loc, safeUrl).toString();
      continue;
    }
    return { res, finalUrl: safeUrl.toString() };
  }
  throw new Error('Too many redirects');
}

async function readBodyCapped(res: globalThis.Response): Promise<Buffer> {
  const lenHeader = Number(res.headers.get('content-length') || 0);
  if (lenHeader > MAX_BODY_BYTES) {
    throw new Error('Response exceeds size limit');
  }
  const reader = res.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        reader.cancel().catch(() => {});
        throw new Error('Response exceeds size limit');
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks);
}

function decodeDdgRedirect(href: string): string {
  try {
    const u = new URL(href, 'https://duckduckgo.com');
    const uddg = u.searchParams.get('uddg');
    if (uddg && /^https?:\/\//i.test(uddg)) return uddg;
    if (href.startsWith('//')) return `https:${href}`;
    return u.toString();
  } catch {
    return href;
  }
}

function rewriteHtmlForBolt(
  html: string,
  finalUrl: string,
  opts: { blockJs: boolean; dark: boolean }
): string {
  const $ = cheerio.load(html);
  const base = new URL(finalUrl);

  // Remove frame-blocking meta tags and integrity/CSP meta restrictions
  $('meta[http-equiv]').each((_, el) => {
    const eq = ($(el).attr('http-equiv') || '').toLowerCase();
    if (eq === 'content-security-policy' || eq === 'x-frame-options' || eq === 'refresh') {
      $(el).remove();
    }
  });

  if (opts.blockJs) {
    $('script').remove();
  }

  // Normalize anchors so navigation stays cleanly inside Bolt via postMessage bridge
  $('a[href]').each((_, el) => {
    const raw = $(el).attr('href') || '';
    if (!raw || raw.startsWith('#') || /^(javascript:|data:|vbscript:)/i.test(raw.trim())) {
      if (/^(javascript:|vbscript:)/i.test(raw.trim())) $(el).removeAttr('href');
      return;
    }
    try {
      const abs = new URL(raw, base).toString();
      $(el).attr('href', abs);
      $(el).attr('data-bolt-href', abs);
      $(el).removeAttr('target');
    } catch {
      // ignore malformed href
    }
  });

  // Resolve forms to absolute URLs and prevent escaping sandbox
  $('form[action]').each((_, el) => {
    const raw = $(el).attr('action') || '';
    try {
      $(el).attr('action', new URL(raw, base).toString());
    } catch {
      // ignore
    }
  });

  // Resolve base href so relative images/CSS/fonts resolve cleanly to the origin site
  $('base').remove();
  const safeBaseHref = escapeHtml(base.toString());
  if ($('head').length > 0) {
    $('head').prepend(`<base href="${safeBaseHref}" referrerpolicy="no-referrer">`);
  } else {
    $.root().prepend(`<head><base href="${safeBaseHref}" referrerpolicy="no-referrer"></head>`);
  }

  // Lightweight navigation bridge + grounds-aware subtle dark mode CSS
  const bridge = `<script>
(function(){
  document.addEventListener('click', function(ev) {
    var el = ev.target;
    while (el && el.tagName !== 'A') el = el.parentElement;
    if (!el) return;
    var href = el.getAttribute('data-bolt-href') || el.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#') return;
    if (/^https?:\\/\\//i.test(href)) {
      ev.preventDefault();
      ev.stopPropagation();
      try { window.parent.postMessage({ type: 'bolt-navigate', url: href }, '*'); } catch (e) {}
    }
  }, true);
  document.addEventListener('submit', function(ev) {
    var form = ev.target;
    if (!form || (form.method && form.method.toLowerCase() !== 'get')) return;
    var action = form.getAttribute('action') || location.href;
    if (/^https?:\\/\\//i.test(action)) {
      ev.preventDefault();
      try {
        var u = new URL(action);
        var fd = new FormData(form);
        fd.forEach(function(v, k){ if (typeof v === 'string') u.searchParams.set(k, v); });
        window.parent.postMessage({ type: 'bolt-navigate', url: u.toString() }, '*');
      } catch (e) {}
    }
  }, true);
})();
</script>`;

  const darkStyle = opts.dark
    ? `<style id="bolt-web-dark">
html { background: #141417 !important; filter: invert(0.9) hue-rotate(180deg); }
img, video, picture, canvas, svg { filter: invert(1) hue-rotate(180deg); }
</style>`
    : '';

  if (darkStyle && $('head').length > 0) $('head').append(darkStyle);
  if ($('body').length > 0) {
    $('body').append(bridge);
  } else {
    $.root().append(bridge);
  }

  return $.html();
}

interface SearchResultItem {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
  source: string;
}

async function runWebSearch(query: string): Promise<{ results: SearchResultItem[]; provider: string; abstract?: { heading: string; text: string; url: string } }> {
  const results: SearchResultItem[] = [];
  let provider = 'duckduckgo';
  let abstract: { heading: string; text: string; url: string } | undefined;

  // 1) Try DuckDuckGo HTML endpoint
  try {
    const ddgUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const { res } = await fetchSafe(ddgUrl, { ua: DESKTOP_UA });
    if (res.ok) {
      const html = (await readBodyCapped(res)).toString('utf8');
      const $ = cheerio.load(html);
      $('.result').each((_, el) => {
        if (results.length >= 16) return;
        const link = $(el).find('a.result__a').first();
        const title = link.text().trim();
        const rawHref = link.attr('href') || '';
        const url = decodeDdgRedirect(rawHref);
        if (!title || !/^https?:\/\//i.test(url)) return;
        const snippet = $(el).find('.result__snippet').first().text().trim();
        let displayUrl = $(el).find('.result__url').first().text().trim();
        if (!displayUrl) {
          try {
            displayUrl = new URL(url).hostname;
          } catch {
            displayUrl = url;
          }
        }
        results.push({ title, url, displayUrl, snippet, source: 'Web' });
      });
    }
  } catch {
    // fall through to Wikipedia / DDG instant answer
  }

  // 2) Try DuckDuckGo Instant Answer API for quick summary card
  try {
    const iaUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const { res } = await fetchSafe(iaUrl, { accept: 'application/json', ua: DESKTOP_UA });
    if (res.ok) {
      const data = JSON.parse((await readBodyCapped(res)).toString('utf8'));
      if (data.AbstractText && data.AbstractURL) {
        abstract = {
          heading: String(data.Heading || query),
          text: String(data.AbstractText),
          url: String(data.AbstractURL),
        };
      }
      if (results.length === 0 && Array.isArray(data.RelatedTopics)) {
        for (const t of data.RelatedTopics) {
          if (results.length >= 12) break;
          if (t && t.FirstURL && t.Text) {
            results.push({
              title: String(t.Text).split(' - ')[0].slice(0, 90),
              url: String(t.FirstURL),
              displayUrl: String(t.FirstURL).replace(/^https?:\/\//, '').slice(0, 60),
              snippet: String(t.Text),
              source: 'DuckDuckGo',
            });
          }
        }
      }
    }
  } catch {
    // ignore
  }

  // 3) Wikipedia fallback if still sparse (real live encyclopedia results)
  if (results.length < 4) {
    try {
      const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=1&format=json&srlimit=10`;
      const { res } = await fetchSafe(wikiUrl, { accept: 'application/json', ua: 'BoltBrowserWeb/1.4.37' });
      if (res.ok) {
        const data = JSON.parse((await readBodyCapped(res)).toString('utf8'));
        const items = data?.query?.search || [];
        if (results.length === 0) provider = 'wikipedia';
        for (const item of items) {
          const title = String(item.title || '');
          if (!title) continue;
          const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;
          if (results.some((r) => r.url === url)) continue;
          const cleanSnippet = cheerio.load(String(item.snippet || '')).text().trim();
          results.push({
            title,
            url,
            displayUrl: 'en.wikipedia.org',
            snippet: cleanSnippet,
            source: 'Wikipedia',
          });
        }
      }
    } catch {
      // ignore
    }
  }

  return { results, provider, abstract };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Live web search endpoint
  app.get('/api/search', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim();
    if (!q || q.length > 300) {
      res.status(400).json({ error: 'Search query must be 1–300 characters' });
      return;
    }
    try {
      const data = await runWebSearch(q);
      res.json({ query: q, ...data });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Search failed', results: [] });
    }
  });

  // Live omnibox autocomplete suggestions
  app.get('/api/suggest', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim();
    if (!q || q.length > 120) {
      res.json([]);
      return;
    }
    try {
      const url = `https://duckduckgo.com/ac/?q=${encodeURIComponent(q)}&type=list`;
      const { res: up } = await fetchSafe(url, { accept: 'application/json', ua: DESKTOP_UA });
      if (!up.ok) {
        res.json([]);
        return;
      }
      const data = JSON.parse((await readBodyCapped(up)).toString('utf8'));
      const list = Array.isArray(data?.[1]) ? data[1].slice(0, 6).map(String) : [];
      res.json(list);
    } catch {
      res.json([]);
    }
  });

  // Real Reader Mode article extractor (returns structured JSON — zero raw HTML injection)
  app.get('/api/reader', async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) {
      res.status(400).json({ error: 'Missing url parameter' });
      return;
    }
    try {
      const { res: up, finalUrl } = await fetchSafe(rawUrl, { ua: DESKTOP_UA });
      if (!up.ok) {
        res.status(up.status).json({ error: `Upstream returned HTTP ${up.status}` });
        return;
      }
      const buf = await readBodyCapped(up);
      const $ = cheerio.load(buf.toString('utf8'));
      $('script, style, nav, footer, aside, noscript, iframe, svg, form, header').remove();
      const title =
        $('meta[property="og:title"]').attr('content')?.trim() ||
        $('h1').first().text().trim() ||
        $('title').text().trim() ||
        new URL(finalUrl).hostname;
      const byline =
        $('meta[name="author"]').attr('content')?.trim() ||
        $('[rel="author"]').first().text().trim() ||
        '';
      const root = $('article').first().length
        ? $('article').first()
        : $('main').first().length
          ? $('main').first()
          : $('[role="main"]').first().length
            ? $('[role="main"]').first()
            : $('body');

      const blocks: { type: 'h1' | 'h2' | 'h3' | 'p' | 'li'; text: string }[] = [];
      root.find('h1, h2, h3, p, li').each((_, el) => {
        if (blocks.length >= 160) return;
        const tag = (el.tagName || 'p').toLowerCase() as 'h1' | 'h2' | 'h3' | 'p' | 'li';
        const text = $(el).text().replace(/\s+/g, ' ').trim();
        if (text.length < (tag === 'p' ? 25 : 4)) return;
        blocks.push({ type: tag, text });
      });

      res.json({
        title,
        byline,
        url: finalUrl,
        host: new URL(finalUrl).hostname,
        blocks,
      });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to extract article' });
    }
  });

  // Safe HTTP(S) page proxy — strips X-Frame-Options/CSP so real sites render inside Bolt
  app.get('/api/proxy', async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url || '').trim();
    const isDesktop = req.query.ua === 'desktop';
    const blockJs = req.query.blockJs === '1';
    const dark = req.query.dark === '1';
    if (!rawUrl) {
      res.status(400).send('Missing url parameter');
      return;
    }
    try {
      const { res: up, finalUrl } = await fetchSafe(rawUrl, { ua: isDesktop ? DESKTOP_UA : MOBILE_UA });
      const contentType = (up.headers.get('content-type') || 'application/octet-stream').toLowerCase();
      const body = await readBodyCapped(up);

      res.setHeader('X-Bolt-Final-Url', finalUrl);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Referrer-Policy', 'no-referrer');

      if (contentType.includes('text/html') || contentType.includes('application/xhtml+xml')) {
        const html = rewriteHtmlForBolt(body.toString('utf8'), finalUrl, { blockJs, dark });
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.status(up.status).send(html);
        return;
      }

      if (contentType.includes('text/css') || contentType.startsWith('image/') || contentType.startsWith('font/')) {
        res.setHeader('Content-Type', contentType);
        res.status(up.status).send(body);
        return;
      }

      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.status(up.status).send(body.toString('utf8'));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load page';
      const escapedUrl = escapeHtml(rawUrl);
      const escapedMsg = escapeHtml(msg);
      res.status(502).setHeader('Content-Type', 'text/html; charset=utf-8').send(`<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { font-family: system-ui, sans-serif; background: #131315; color: #F2F1EE; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:24px; text-align:center; }
  .card { max-width: 420px; background:#1C1C1F; border:1px solid rgba(255,255,255,.09); border-radius:18px; padding:24px; }
  h2 { margin:0 0 8px; font-size:18px; }
  p { margin:0 0 12px; color:#9B9A97; font-size:13px; line-height:1.5; word-break:break-word; }
  .url { font-family: ui-monospace, monospace; font-size:11px; color:#E8846B; }
</style></head>
<body><div class="card">
  <h2>Couldn't load this page</h2>
  <p>${escapedMsg}</p>
  <p class="url">${escapedUrl}</p>
</div></body></html>`);
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: PORT },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bolt Browser server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Bolt server:', err);
  process.exit(1);
});
