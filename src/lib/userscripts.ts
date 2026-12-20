import { Userscript } from '../types/bolt';

// Port of com.bolt.browser.scripts.UserscriptEngine metadata parser & @match evaluator

export function parseUserscript(code: string, fallbackName = 'Custom Script'): Userscript {
  const script: Userscript = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
    name: fallbackName,
    namespace: '',
    version: '1.0',
    description: '',
    author: '',
    code,
    matches: [],
    includes: [],
    excludes: [],
    runAt: 'document-idle',
    grants: [],
    noframes: false,
    enabled: true,
  };

  const a = code.indexOf('==UserScript==');
  const b = code.indexOf('==/UserScript==');
  if (a >= 0 && b > a) {
    const header = code.slice(a, b);
    for (const raw of header.split('\n')) {
      let line = raw.trim();
      if (line.startsWith('//')) line = line.slice(2).trim();
      if (!line.startsWith('@')) continue;
      const body = line.slice(1).trim();
      const sp = body.indexOf(' ');
      const key = sp > 0 ? body.slice(0, sp) : body;
      const val = sp > 0 ? body.slice(sp + 1).trim() : '';
      switch (key) {
        case 'name': if (val) script.name = val; break;
        case 'namespace': script.namespace = val; break;
        case 'version': script.version = val; break;
        case 'description': script.description = val; break;
        case 'author': script.author = val; break;
        case 'match': if (val) script.matches.push(val); break;
        case 'include': if (val) script.includes.push(val); break;
        case 'exclude':
        case 'exclude-match': if (val) script.excludes.push(val); break;
        case 'grant': if (val && !script.grants.includes(val)) script.grants.push(val); break;
        case 'noframes': script.noframes = true; break;
        case 'run-at':
          if (val.startsWith('document-start')) script.runAt = 'document-start';
          else if (val.startsWith('document-end') || val.startsWith('document-body')) script.runAt = 'document-end';
          else script.runAt = 'document-idle';
          break;
      }
    }
  }
  return script;
}

export function matchPattern(pattern: string, url: string): boolean {
  if (!pattern || !url) return false;
  if (pattern === '*' || pattern === '<all_urls>') return /^https?:\/\//i.test(url);
  try {
    const esc = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp(`^${esc}$`, 'i').test(url);
  } catch {
    return false;
  }
}

export function scriptMatchesUrl(script: Userscript, url: string): boolean {
  if (!script.enabled) return false;
  if (script.excludes.some((p) => matchPattern(p, url))) return false;
  if (script.matches.length === 0 && script.includes.length === 0) return false;
  return (
    script.matches.some((p) => matchPattern(p, url)) ||
    script.includes.some((p) => matchPattern(p, url))
  );
}
