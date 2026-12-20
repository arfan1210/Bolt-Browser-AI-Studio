// Port of com.bolt.browser.util.Totp (RFC 6238 / RFC 4226) using Web Crypto API

const B32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function normalizeSecret(s: string): string {
  return (s || '').replace(/[\s\-=\n\r\t]/g, '').toUpperCase();
}

export function base32Decode(s: string): Uint8Array | null {
  const clean = normalizeSecret(s);
  if (!clean) return null;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (!((c >= 'A' && c <= 'Z') || (c >= '2' && c <= '7'))) return null;
  }
  const outLen = Math.floor((clean.length * 5) / 8);
  if (outLen <= 0) return null;
  const out = new Uint8Array(outLen);
  let buffer = 0;
  let bits = 0;
  let o = 0;
  for (let i = 0; i < clean.length; i++) {
    const idx = B32_CHARS.indexOf(clean[i]);
    if (idx < 0) return null;
    buffer = (buffer << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      if (o < outLen) out[o++] = (buffer >> bits) & 0xff;
    }
  }
  return out;
}

export function looksLikeSecret(s: string): boolean {
  const decoded = base32Decode(s);
  return decoded !== null && decoded.length >= 5;
}

export function secondsLeft(periodSec = 30, nowMs = Date.now()): number {
  const p = Math.max(1, periodSec);
  return p - (Math.floor(nowMs / 1000) % p);
}

export function formatCode(code: string | null): string {
  if (!code) return '------';
  if (code.length === 6) return `${code.slice(0, 3)} ${code.slice(3)}`;
  if (code.length === 8) return `${code.slice(0, 4)} ${code.slice(4)}`;
  return code;
}

export async function generateTotp(
  normalizedSecret: string,
  algorithm: 'SHA1' | 'SHA256' | 'SHA512' = 'SHA1',
  digits = 6,
  periodSec = 30,
  nowMs = Date.now()
): Promise<string | null> {
  try {
    const keyBytes = base32Decode(normalizedSecret);
    if (!keyBytes) return null;
    const hashName = algorithm === 'SHA256' ? 'SHA-256' : algorithm === 'SHA512' ? 'SHA-512' : 'SHA-1';
    const counter = Math.floor(nowMs / 1000 / Math.max(1, periodSec));
    const msg = new Uint8Array(8);
    let c = counter;
    for (let i = 7; i >= 0; i--) {
      msg[i] = c & 0xff;
      c = Math.floor(c / 256);
    }
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyBytes.buffer as ArrayBuffer,
      { name: 'HMAC', hash: hashName },
      false,
      ['sign']
    );
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, msg.buffer as ArrayBuffer));
    const offset = sig[sig.length - 1] & 0x0f;
    const binary =
      ((sig[offset] & 0x7f) << 24) |
      ((sig[offset + 1] & 0xff) << 16) |
      ((sig[offset + 2] & 0xff) << 8) |
      (sig[offset + 3] & 0xff);
    const mod = Math.pow(10, digits);
    return (binary % mod).toString().padStart(digits, '0');
  } catch {
    return null;
  }
}

export interface ParsedOtpAuth {
  issuer: string;
  account: string;
  secret: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: number;
  period: number;
}

export function parseOtpAuth(uri: string): ParsedOtpAuth | null {
  try {
    const trimmed = uri.trim();
    if (!trimmed.toLowerCase().startsWith('otpauth://totp/')) return null;
    const rest = trimmed.slice('otpauth://totp/'.length);
    const qIdx = rest.indexOf('?');
    const labelRaw = qIdx >= 0 ? rest.slice(0, qIdx) : rest;
    const query = qIdx >= 0 ? rest.slice(qIdx + 1) : '';
    const label = decodeURIComponent(labelRaw.replace(/\+/g, '%2B'));
    let issuer = '';
    let account = label.trim();
    const colon = label.indexOf(':');
    if (colon > 0) {
      issuer = label.slice(0, colon).trim();
      account = label.slice(colon + 1).trim();
    }
    let secret = '';
    let algorithm: 'SHA1' | 'SHA256' | 'SHA512' = 'SHA1';
    let digits = 6;
    let period = 30;
    for (const pair of query.split('&')) {
      const eq = pair.indexOf('=');
      if (eq <= 0) continue;
      const k = pair.slice(0, eq).toLowerCase();
      const v = decodeURIComponent(pair.slice(eq + 1).replace(/\+/g, '%2B'));
      if (k === 'secret') secret = normalizeSecret(v);
      else if (k === 'issuer' && v.trim()) issuer = v.trim();
      else if (k === 'algorithm') {
        const up = v.trim().toUpperCase();
        if (up === 'SHA256' || up === 'SHA512') algorithm = up;
        else algorithm = 'SHA1';
      } else if (k === 'digits') {
        const n = parseInt(v, 10);
        if (n >= 6 && n <= 8) digits = n;
      } else if (k === 'period') {
        const n = parseInt(v, 10);
        if (n >= 5 && n <= 120) period = n;
      }
    }
    if (!looksLikeSecret(secret)) return null;
    return { issuer, account, secret, algorithm, digits, period };
  } catch {
    return null;
  }
}

export function toOtpAuthUri(o: ParsedOtpAuth): string {
  const iss = o.issuer.trim();
  const acc = o.account.trim();
  const label = `${iss ? encodeURIComponent(iss) + ':' : ''}${encodeURIComponent(acc)}`;
  const params = new URLSearchParams({
    secret: o.secret,
    ...(iss ? { issuer: iss } : {}),
    algorithm: o.algorithm,
    digits: String(o.digits),
    period: String(o.period),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
