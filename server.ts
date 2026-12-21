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

  // Safe in-memory storage/cookie/history shim injected BEFORE origin scripts so sites
  // like MyAnimeList/AniList don't crash with SecurityError inside the sandboxed iframe.
  const preShim = `<script id="bolt-env-shim">
(function(){
  function makeStore() {
    var m = Object.create(null);
    return {
      getItem: function(k){ return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
      setItem: function(k, v){ m[k] = String(v); },
      removeItem: function(k){ delete m[k]; },
      clear: function(){ m = Object.create(null); },
      key: function(i){ var ks = Object.keys(m); return i >= 0 && i < ks.length ? ks[i] : null; },
      get length(){ return Object.keys(m).length; }
    };
  }
  try { void window.localStorage; } catch (e) {
    try { Object.defineProperty(window, 'localStorage', { configurable: true, value: makeStore() }); } catch (e2) {}
  }
  try { void window.sessionStorage; } catch (e) {
    try { Object.defineProperty(window, 'sessionStorage', { configurable: true, value: makeStore() }); } catch (e2) {}
  }
  try { void document.cookie; } catch (e) {
    var _ck = '';
    try {
      Object.defineProperty(document, 'cookie', {
        configurable: true,
        get: function(){ return _ck; },
        set: function(v){
          var pair = String(v || '').split(';')[0];
          var eq = pair.indexOf('=');
          if (eq > 0) {
            var name = pair.slice(0, eq).trim();
            var parts = _ck ? _ck.split('; ').filter(function(p){ return p.indexOf(name + '=') !== 0; }) : [];
            parts.push(pair.trim());
            _ck = parts.join('; ');
          }
        }
      });
    } catch (e2) {}
  }
  try {
    var _ps = history.pushState.bind(history);
    history.pushState = function(){ try { return _ps.apply(history, arguments); } catch (e) {} };
    var _rs = history.replaceState.bind(history);
    history.replaceState = function(){ try { return _rs.apply(history, arguments); } catch (e) {} };
  } catch (e) {}
})();
</script>`;

  if ($('head').length > 0) {
    $('head').prepend(`${preShim}<base href="${safeBaseHref}" referrerpolicy="no-referrer">`);
  } else {
    $.root().prepend(`<head>${preShim}<base href="${safeBaseHref}" referrerpolicy="no-referrer"></head>`);
  }

  // Lightweight navigation bridge: keeps links, GET forms, and URL-valued <select> dropdowns
  // (like seasonal jump menus: Fall 2026 / Winter 2027) routed cleanly through Bolt's proxy.
  const bridge = `<script>
(function(){
  function sendNav(rawUrl) {
    try {
      var u = new URL(rawUrl, document.baseURI || location.href);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        window.parent.postMessage({ type: 'bolt-navigate', url: u.toString() }, '*');
        return true;
      }
    } catch (e) {}
    return false;
  }
  document.addEventListener('click', function(ev) {
    var el = ev.target;
    while (el && el.tagName !== 'A') el = el.parentElement;
    if (!el) return;
    // Allow interactive dropdown/menu toggles to open normally instead of hijacking clicks
    if (
      el.hasAttribute('data-bs-toggle') ||
      el.hasAttribute('data-toggle') ||
      el.hasAttribute('aria-haspopup') ||
      el.getAttribute('role') === 'button'
    ) {
      return;
    }
    var href = el.getAttribute('data-bolt-href') || el.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#') return;
    if (/^https?:\\/\\//i.test(href)) {
      ev.preventDefault();
      ev.stopPropagation();
      sendNav(href);
    }
  }, true);
  document.addEventListener('change', function(ev) {
    var el = ev.target;
    if (!el || el.tagName !== 'SELECT') return;
    var val = (el.value || '').trim();
    if (!val) return;
    if (/^https?:\\/\\//i.test(val)) {
      ev.preventDefault();
      ev.stopPropagation();
      sendNav(val);
    }
  }, true);
  function injectDropStyle() {
    if (document.getElementById('bolt-jump-dd-style')) return;
    var st = document.createElement('style');
    st.id = 'bolt-jump-dd-style';
    st.textContent =
      '.menu-dropdown, .js-dropdown-jump { overflow: visible !important; position: relative !important; z-index: 40; }' +
      '.bolt-dd-wrap { position: relative; display: inline-block; width: calc(100% - 16px); max-width: 420px; margin: 4px auto; text-align: left; font-family: inherit; z-index: 1000; }' +
      '.bolt-dd-btn { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid rgba(120,120,130,0.45); background: #FFFFFF; color: #1E293B; font-size: 15px; font-weight: 600; cursor: pointer; box-sizing: border-box; line-height: 1.25; }' +
      '.bolt-dd-btn:focus-visible { outline: 2px solid #2563EB; outline-offset: 2px; }' +
      '.bolt-dd-chev { width: 16px; height: 16px; flex-shrink: 0; transition: transform 180ms ease; }' +
      '.bolt-dd-wrap.open .bolt-dd-chev { transform: rotate(180deg); }' +
      '.bolt-dd-menu { display: none; position: absolute; left: 0; right: 0; top: calc(100% + 4px); margin: 0; padding: 6px; list-style: none; border-radius: 10px; border: 1px solid rgba(120,120,130,0.35); background: #FFFFFF; color: #0F172A; box-shadow: 0 12px 30px rgba(0,0,0,0.22); max-height: 300px; overflow-y: auto; z-index: 2147483000; }' +
      '.bolt-dd-wrap.open .bolt-dd-menu { display: block; }' +
      '.bolt-dd-opt { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; padding: 10px 12px; border: 0; border-radius: 6px; background: transparent; color: #0F172A; font-size: 14.5px; font-weight: 500; text-align: left; cursor: pointer; box-sizing: border-box; }' +
      '.bolt-dd-opt:hover, .bolt-dd-opt:focus { background: rgba(37,99,235,0.10); outline: none; }' +
      '.bolt-dd-opt.selected { background: rgba(37,99,235,0.14); color: #1D4ED8; font-weight: 700; }';
    (document.head || document.documentElement).appendChild(st);
  }
  function closeAllDrops(except) {
    var openOnes = document.querySelectorAll('.bolt-dd-wrap.open');
    for (var i = 0; i < openOnes.length; i++) {
      if (openOnes[i] !== except) {
        openOnes[i].classList.remove('open');
        var b = openOnes[i].querySelector('.bolt-dd-btn');
        if (b) b.setAttribute('aria-expanded', 'false');
      }
    }
  }
  function upgradeJumpSelects() {
    var selects = document.querySelectorAll('select');
    for (var i = 0; i < selects.length; i++) {
      var sel = selects[i];
      if (sel.getAttribute('data-bolt-dd') === '1') continue;
      var opts = sel.options;
      if (!opts || opts.length < 2) continue;
      var urlCount = 0;
      for (var k = 0; k < opts.length; k++) {
        if (/^https?:\\/\\//i.test((opts[k].value || '').trim())) urlCount++;
      }
      if (urlCount < 2) continue;
      sel.setAttribute('data-bolt-dd', '1');
      injectDropStyle();

      var wrap = document.createElement('div');
      wrap.className = 'bolt-dd-wrap';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bolt-dd-btn';
      btn.setAttribute('aria-haspopup', 'listbox');
      btn.setAttribute('aria-expanded', 'false');

      var curOpt = opts[sel.selectedIndex] || opts[0];
      var lbl = document.createElement('span');
      lbl.textContent = (curOpt && curOpt.textContent ? curOpt.textContent : 'Select').trim();
      btn.appendChild(lbl);

      var chev = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      chev.setAttribute('viewBox', '0 0 24 24');
      chev.setAttribute('fill', 'none');
      chev.setAttribute('stroke', 'currentColor');
      chev.setAttribute('stroke-width', '2.5');
      chev.setAttribute('stroke-linecap', 'round');
      chev.setAttribute('stroke-linejoin', 'round');
      chev.setAttribute('class', 'bolt-dd-chev');
      var poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      poly.setAttribute('points', '6 9 12 15 18 9');
      chev.appendChild(poly);
      btn.appendChild(chev);

      var menu = document.createElement('ul');
      menu.className = 'bolt-dd-menu';
      menu.setAttribute('role', 'listbox');

      for (var j = 0; j < opts.length; j++) {
        (function(opt) {
          var li = document.createElement('li');
          var ob = document.createElement('button');
          ob.type = 'button';
          ob.className = 'bolt-dd-opt' + (opt.selected ? ' selected' : '');
          ob.setAttribute('role', 'option');
          ob.setAttribute('aria-selected', opt.selected ? 'true' : 'false');
          var txt = (opt.textContent || '').trim();
          var spanT = document.createElement('span');
          spanT.textContent = txt;
          ob.appendChild(spanT);
          if (opt.selected) {
            var chk = document.createElement('span');
            chk.textContent = '✓';
            ob.appendChild(chk);
          }
          ob.addEventListener('click', function(ev) {
            ev.preventDefault();
            ev.stopPropagation();
            wrap.classList.remove('open');
            btn.setAttribute('aria-expanded', 'false');
            var targetUrl = (opt.value || '').trim();
            if (/^https?:\\/\\//i.test(targetUrl)) {
              lbl.textContent = txt;
              sendNav(targetUrl);
            }
          });
          li.appendChild(ob);
          menu.appendChild(li);
        })(opts[j]);
      }

      btn.addEventListener('click', function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var willOpen = !wrap.classList.contains('open');
        closeAllDrops(wrap);
        if (willOpen) {
          wrap.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        } else {
          wrap.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });

      wrap.appendChild(btn);
      wrap.appendChild(menu);
      sel.style.setProperty('display', 'none', 'important');
      if (sel.parentNode) sel.parentNode.insertBefore(wrap, sel.nextSibling);
    }
  }
  document.addEventListener('click', function(ev) {
    var t = ev.target;
    while (t && t !== document) {
      if (t.classList && t.classList.contains('bolt-dd-wrap')) return;
      t = t.parentNode;
    }
    closeAllDrops(null);
  });
  document.addEventListener('keydown', function(ev) {
    if (ev.key === 'Escape') closeAllDrops(null);
  });
  upgradeJumpSelects();
  document.addEventListener('DOMContentLoaded', upgradeJumpSelects);
  setTimeout(upgradeJumpSelects, 550);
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

  // Detect explicit native dark declarations in static HTML so we never double-invert
  const htmlClass = ($('html').attr('class') || '').toLowerCase();
  const bodyClass = ($('body').attr('class') || '').toLowerCase();
  const dataTheme = (
    $('html').attr('data-theme') ||
    $('html').attr('data-color-mode') ||
    $('body').attr('data-theme') ||
    ''
  ).toLowerCase();
  const metaScheme = ($('meta[name="color-scheme"]').attr('content') || '').toLowerCase();
  const staticNativeDark =
    /\bdark\b/.test(htmlClass) ||
    /\btheme-dark\b/.test(htmlClass) ||
    /\bdark-mode\b/.test(bodyClass) ||
    dataTheme === 'dark' ||
    metaScheme === 'dark';

  // Smart grounds-aware forced dark mode (wip/v1437 beta42–57 parity):
  // - Honors native dark pages & dynamic theme switches (~500ms settle round)
  // - Avoids double-inverting nested media (<picture><img>, background-image photos)
  // - Preserves true colors on images, videos, avatars, and colorful logos
  const darkStyle = opts.dark
    ? `<style id="bolt-web-dark">
:root { color-scheme: dark; }
html[data-bolt-dark="invert"] {
  background-color: #F4F4F5 !important;
  filter: invert(0.9) hue-rotate(180deg) contrast(1.03) brightness(0.97);
}
html[data-bolt-dark="invert"] body {
  background-color: transparent;
}
html[data-bolt-dark="invert"] img:not([src$=".svg"]),
html[data-bolt-dark="invert"] video,
html[data-bolt-dark="invert"] canvas,
html[data-bolt-dark="invert"] iframe,
html[data-bolt-dark="invert"] [style*="background-image"] {
  filter: invert(1) hue-rotate(180deg);
}
html[data-bolt-dark="invert"] picture > img {
  filter: invert(1) hue-rotate(180deg);
}
html[data-bolt-dark="invert"] picture > img[src$=".svg"] {
  filter: none;
}
/* Avoid double-inverting media inside an already re-inverted ancestor */
html[data-bolt-dark="invert"] [style*="background-image"] img,
html[data-bolt-dark="invert"] [style*="background-image"] video,
html[data-bolt-dark="invert"] [style*="background-image"] picture > img {
  filter: none !important;
}
/* Preserve true colors on multi-color SVG logos while letting monochrome icons adapt */
html[data-bolt-dark="invert"] svg[data-bolt-color="1"] {
  filter: invert(1) hue-rotate(180deg);
}
html[data-bolt-dark="invert"] ::selection {
  background: rgba(96, 165, 250, 0.35);
}
/* Keep native select menus & popovers crisp and tappable when inverted */
html[data-bolt-dark="invert"] select,
html[data-bolt-dark="invert"] select option {
  color-scheme: light;
}
select {
  pointer-events: auto !important;
}
</style>`
    : `<style id="bolt-select-fix">select { pointer-events: auto !important; }</style>`;

  const darkProbeScript = opts.dark && !opts.blockJs
    ? `<script id="bolt-dark-probe">
(function(){
  var STATIC_NATIVE_DARK = ${staticNativeDark ? 'true' : 'false'};
  function parseRgb(str) {
    if (!str) return null;
    var m = str.match(/rgba?\\(\\s*(\\d+)[,\\s]+(\\d+)[,\\s]+(\\d+)(?:[,/\\s]+([\\d.]+))?/i);
    if (!m) return null;
    var a = m[4] === undefined ? 1 : parseFloat(m[4]);
    if (a < 0.15) return null;
    return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
  }
  function lum(rgb) {
    var c = rgb.map(function(v){
      var s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function sampleGroundIsDark() {
    if (STATIC_NATIVE_DARK) return true;
    var root = document.documentElement;
    var body = document.body;
    var attrs = ((root.getAttribute('data-theme') || '') + ' ' + (root.getAttribute('data-color-mode') || '') + ' ' + (root.className || '')).toLowerCase();
    if (/\\bdark\\b|\\btheme-dark\\b/.test(attrs)) return true;
    var candidates = [body, root];
    if (body) {
      var mains = document.querySelectorAll('main, [role="main"], #root, #app, #__next');
      for (var i = 0; i < mains.length && i < 4; i++) candidates.push(mains[i]);
    }
    for (var j = 0; j < candidates.length; j++) {
      var el = candidates[j];
      if (!el) continue;
      var rgb = parseRgb(getComputedStyle(el).backgroundColor);
      if (rgb) return lum(rgb) < 0.26;
    }
    return false;
  }
  function tagColorSvgs() {
    var svgs = document.querySelectorAll('svg');
    for (var i = 0; i < svgs.length && i < 120; i++) {
      var svg = svgs[i];
      var rect = svg.getBoundingClientRect();
      if (rect.width < 18 || rect.height < 18) continue;
      var shapes = svg.querySelectorAll('path, circle, rect, polygon, ellipse');
      var colors = {};
      var count = 0;
      for (var k = 0; k < shapes.length && k < 24; k++) {
        var f = shapes[k].getAttribute('fill') || '';
        if (f && f !== 'none' && f !== 'currentColor' && !colors[f]) {
          colors[f] = 1;
          count++;
        }
      }
      if (count >= 2 || svg.querySelector('linearGradient, radialGradient')) {
        svg.setAttribute('data-bolt-color', '1');
      }
    }
  }
  function applyVerdict() {
    if (sampleGroundIsDark()) {
      document.documentElement.removeAttribute('data-bolt-dark');
    } else {
      document.documentElement.setAttribute('data-bolt-dark', 'invert');
      tagColorSvgs();
    }
  }
  // Immediate check? Wait briefly for JS-hydrated dark themes (~500ms settle round)
  if (!STATIC_NATIVE_DARK) {
    document.addEventListener('DOMContentLoaded', function() {
      setTimeout(applyVerdict, 500);
    });
    window.addEventListener('load', function() {
      setTimeout(applyVerdict, 520);
    });
  }
})();
</script>`
    : '';

  // Static fallback attribute when JS is blocked and page isn't declared native dark
  if (opts.dark && opts.blockJs && !staticNativeDark) {
    $('html').attr('data-bolt-dark', 'invert');
  }

  if (darkStyle && $('head').length > 0) $('head').append(darkStyle);
  if (darkProbeScript && $('head').length > 0) $('head').append(darkProbeScript);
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
        const rawHtml = body.toString('utf8');
        const isBotChallenge =
          (up.status === 403 || up.status === 503 || up.status === 429) &&
          /just a moment|cf-browser-verification|\/cdn-cgi\/challenge-platform|attention required! \| cloudflare|enable javascript and cookies to continue/i.test(
            rawHtml
          );

        if (isBotChallenge) {
          let host = finalUrl;
          try {
            host = new URL(finalUrl).hostname;
          } catch {
            // keep finalUrl
          }
          const safeHref = escapeHtml(finalUrl);
          const safeHost = escapeHtml(host);
          res
            .status(200)
            .setHeader('Content-Type', 'text/html; charset=utf-8')
            .send(`<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { font-family: "Plus Jakarta Sans", system-ui, sans-serif; background: #131315; color: #F2F1EE; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; padding:24px; text-align:center; }
  .card { max-width: 420px; background:#1C1C1F; border:1px solid rgba(255,255,255,.09); border-radius:20px; padding:28px 24px; }
  .badge { display:inline-flex; align-items:center; justify-content:center; width:44px; height:44px; border-radius:14px; background:rgba(232,132,107,0.14); color:#E8846B; margin-bottom:14px; font-size:20px; }
  h2 { margin:0 0 8px; font-size:18px; font-weight:600; }
  p { margin:0 0 18px; color:#9B9A97; font-size:13.5px; line-height:1.55; word-break:break-word; }
  a.btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; background:#E8846B; color:#131315; font-weight:600; font-size:13.5px; text-decoration:none; padding:11px 18px; border-radius:12px; }
  .host { display:block; margin-top:14px; font-family: ui-monospace, monospace; font-size:11px; color:#6B6A66; }
</style></head>
<body><div class="card">
  <div class="badge">&#x1F6E1;</div>
  <h2>${safeHost} blocked the web proxy</h2>
  <p>This site runs a bot-verification check (Cloudflare) that cannot complete inside a proxied preview frame. Open it directly in your browser tab to load it normally.</p>
  <a class="btn" href="${safeHref}" target="_blank" rel="noopener noreferrer">Open ${safeHost} directly</a>
  <span class="host">${safeHref}</span>
</div></body></html>`);
          return;
        }

        const html = rewriteHtmlForBolt(rawHtml, finalUrl, { blockJs, dark });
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
