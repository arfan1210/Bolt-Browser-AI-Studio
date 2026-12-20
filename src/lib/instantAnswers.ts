// Port of com.bolt.browser.util.InstantAnswers (v1.3.39)

const LENGTH: Record<string, number> = {
  km: 1000, m: 1, cm: 0.01, mm: 0.001,
  mi: 1609.344, mile: 1609.344, miles: 1609.344,
  yd: 0.9144, ft: 0.3048, feet: 0.3048, foot: 0.3048,
  in: 0.0254, inch: 0.0254, inches: 0.0254,
  nm: 1852, nmi: 1852,
};

const MASS: Record<string, number> = {
  kg: 1, g: 0.001, mg: 1e-6, t: 1000, tonne: 1000,
  lb: 0.45359237, lbs: 0.45359237, pound: 0.45359237, pounds: 0.45359237,
  oz: 0.028349523125, ounce: 0.028349523125, ounces: 0.028349523125,
  st: 6.35029318, stone: 6.35029318,
};

const DATA: Record<string, number> = {
  b: 1, byte: 1, bytes: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12,
  kib: 1024, mib: 1024 * 1024, gib: 1024 * 1024 * 1024,
  k: 1e3, m: 1e6, g: 1e9,
};

const TIME: Record<string, number> = {
  s: 1, sec: 1, second: 1, seconds: 1,
  min: 60, minute: 60, minutes: 60,
  h: 3600, hr: 3600, hour: 3600, hours: 3600,
  d: 86400, day: 86400, days: 86400,
  wk: 604800, week: 604800, weeks: 604800,
  ms: 0.001,
};

const SPEED: Record<string, number> = {
  kmh: 1000 / 3600, kph: 1000 / 3600,
  mph: 1609.344 / 3600, ms: 1, 'm/s': 1, knots: 1852 / 3600,
};

const VOLUME: Record<string, number> = {
  l: 1, liter: 1, liters: 1, litre: 1, litres: 1,
  ml: 0.001, gal: 3.785411784, gallon: 3.785411784, gallons: 3.785411784,
  qt: 0.946352946, pt: 0.473176473, cup: 0.2365882365,
  floz: 0.0295735295625,
};

const AREA: Record<string, number> = {
  m2: 1, sqm: 1, km2: 1e6, sqkm: 1e6,
  ha: 10000, acre: 4046.8564224, acres: 4046.8564224,
  ft2: 0.09290304, sqft: 0.09290304, mi2: 2589988.110336,
};

const FAMILIES = [LENGTH, MASS, DATA, TIME, SPEED, VOLUME, AREA];
const TEMPS = new Set(['c', '°c', 'f', '°f', 'celsius', 'fahrenheit', 'k', 'kelvin', 'centigrade']);

function fmt(v: number): string {
  if (Math.abs(v - Math.floor(v)) === 0 && Math.abs(v) < 1e15) {
    return Math.round(v).toLocaleString('en-US');
  }
  let s = v.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
  if (s.length > 14) s = v.toPrecision(4);
  return s;
}

function convertTemp(v: number, fromRaw: string, toRaw: string): string | null {
  const from = fromRaw.replace(/°/g, '');
  const to = toRaw.replace(/°/g, '');
  if (!from || !to || !TEMPS.has(from) || !TEMPS.has(to)) return null;
  let c: number;
  if (from === 'c' || from === 'celsius' || from === 'centigrade') c = v;
  else if (from === 'f' || from === 'fahrenheit') c = (v - 32) / 1.8;
  else c = v - 273.15;

  let out: number;
  if (to === 'c' || to === 'celsius' || to === 'centigrade') out = c;
  else if (to === 'f' || to === 'fahrenheit') out = c * 1.8 + 32;
  else out = c + 273.15;

  const unit = to === 'f' || to === 'fahrenheit' ? '°F' : to === 'k' || to === 'kelvin' ? 'K' : '°C';
  return `${fmt(out)} ${unit}`;
}

function convert(srcRaw: string, target: string): string | null {
  const compact = srcRaw.replace(/\s+/g, '');
  const comp = compact.match(
    /^([0-9]+(?:\.[0-9]+)?)(h|hr|hour|hours|m|min|minutes|s|sec|seconds)(?:([0-9]+(?:\.[0-9]+)?)(m|min|minutes|s|sec|seconds))?(?:([0-9]+(?:\.[0-9]+)?)(s|sec|seconds))?$/
  );
  if (comp && target in TIME) {
    let secs = 0;
    const pairs: [string | undefined, string | undefined][] = [
      [comp[1], comp[2]],
      [comp[3], comp[4]],
      [comp[5], comp[6]],
    ];
    for (const [num, unit] of pairs) {
      if (!num || !unit) continue;
      const f = TIME[unit];
      if (!f) return null;
      secs += parseFloat(num) * f;
    }
    return `${fmt(secs / TIME[target])} ${target}`;
  }

  const simple = compact.match(/^(-?[0-9]+(?:\.[0-9]+)?)([a-z°/]+)$/);
  if (simple) {
    const v = parseFloat(simple[1]);
    const from = simple[2];
    if (TEMPS.has(from) || TEMPS.has(target)) return null;
    for (const fam of FAMILIES) {
      if (from in fam && target in fam) {
        const base = v * fam[from];
        return `${fmt(base / fam[target])} ${target}`;
      }
    }
  }
  return null;
}

class Parser {
  i = 0;
  constructor(private s: string) {}
  ws() {
    while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++;
  }
  expr(): number {
    let v = this.term();
    this.ws();
    while (this.i < this.s.length && (this.s[this.i] === '+' || this.s[this.i] === '-')) {
      const op = this.s[this.i++];
      const r = this.term();
      v = op === '+' ? v + r : v - r;
      this.ws();
    }
    return v;
  }
  term(): number {
    let v = this.pow();
    this.ws();
    while (this.i < this.s.length && (this.s[this.i] === '*' || this.s[this.i] === '/' || this.s[this.i] === '%')) {
      const op = this.s[this.i++];
      const r = this.pow();
      v = op === '*' ? v * r : op === '/' ? v / r : v % r;
      this.ws();
    }
    return v;
  }
  pow(): number {
    const base = this.unary();
    this.ws();
    if (this.i < this.s.length && this.s[this.i] === '^') {
      this.i++;
      return Math.pow(base, this.pow());
    }
    return base;
  }
  unary(): number {
    this.ws();
    if (this.i < this.s.length && this.s[this.i] === '-') {
      this.i++;
      return -this.unary();
    }
    return this.primary();
  }
  primary(): number {
    this.ws();
    if (this.i < this.s.length && this.s[this.i] === '(') {
      this.i++;
      const v = this.expr();
      this.ws();
      if (this.i < this.s.length && this.s[this.i] === ')') this.i++;
      return v;
    }
    const start = this.i;
    while (this.i < this.s.length && (/[0-9.]/.test(this.s[this.i]))) this.i++;
    if (start === this.i) throw new Error('not math');
    return parseFloat(this.s.slice(start, this.i));
  }
}

function tryEval(q: string): number | null {
  const cleaned = q.replace(/,/g, '');
  try {
    const p = new Parser(cleaned);
    const v = p.expr();
    p.ws();
    return p.i === cleaned.length ? v : null;
  } catch {
    return null;
  }
}

export function getInstantAnswer(raw: string): string | null {
  const q = raw.trim();
  if (!q || q.length > 60) return null;
  const lower = q.toLowerCase();

  // Percentage: "15% of 200"
  const pct = lower.match(/^([0-9]+(?:\.[0-9]+)?)\s*%\s*of\s*([0-9]+(?:\.[0-9]+)?)$/);
  if (pct) {
    return fmt((parseFloat(pct[1]) * parseFloat(pct[2])) / 100);
  }

  // Math functions
  const fn = lower.match(/^(sqrt|abs|round|floor|ceil)\s*\(?\s*(-?[0-9]+(?:\.[0-9]+)?)\s*\)?$/);
  if (fn) {
    const v = parseFloat(fn[2]);
    switch (fn[1]) {
      case 'sqrt': return v >= 0 ? fmt(Math.sqrt(v)) : null;
      case 'abs': return fmt(Math.abs(v));
      case 'round': return fmt(Math.round(v));
      case 'floor': return fmt(Math.floor(v));
      default: return fmt(Math.ceil(v));
    }
  }

  // Unit conversion
  const convMatch = lower.match(/^([0-9a-z°.,\s]+?)\s+(?:in|to|as)\s+([a-z°/]+)$/);
  if (convMatch) {
    const res = convert(convMatch[1].trim(), convMatch[2]);
    if (res) return res;
  }

  // Temperature conversion
  const tempMatch = lower.match(/^(-?[0-9]+(?:\.[0-9]+)?)\s*(°?[cfk])\s+(?:in|to|as)\s+°?([cfk])$/);
  if (tempMatch) {
    const res = convertTemp(parseFloat(tempMatch[1]), tempMatch[2], tempMatch[3]);
    if (res) return res;
  }

  // Plain math
  if (/[0-9]/.test(q) && /[+\-*/%^(]/.test(q)) {
    const v = tryEval(q);
    if (v !== null && !Number.isNaN(v) && Number.isFinite(v)) {
      return fmt(v);
    }
  }

  return null;
}
