import { ArcSegment, SnowflakeItem, SparkRay } from './types';

export interface Pt {
  x: number;
  y: number;
}

/** Midpoint-displacement recursive lightning generator. */
export function subdivideBolt(start: Pt, end: Pt, generations: number, roughness: number): Pt[] {
  let pts: Pt[] = [start, end];
  let disp = Math.hypot(end.x - start.x, end.y - start.y) * roughness;
  for (let g = 0; g < generations; g++) {
    const next: Pt[] = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const offset = (Math.random() - 0.5) * 2 * disp;
      next.push({ x: mx + (-dy / len) * offset, y: my + (dx / len) * offset });
      next.push(b);
    }
    pts = next;
    disp *= 0.54;
  }
  return pts;
}

export function ptsToPath(pts: Pt[]): string {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function buildArc(start: Pt, end: Pt, forkCount: number, roughness = 0.18): { mainPath: string; forks: ArcSegment[] } {
  const mainPts = subdivideBolt(start, end, 5, roughness);
  const forks: ArcSegment[] = [];
  for (let i = 0; i < forkCount; i++) {
    const idx = Math.floor(mainPts.length * (0.18 + Math.random() * 0.62));
    const root = mainPts[idx];
    if (!root) continue;
    const side = i % 2 === 0 ? -1 : 1;
    const forkPts = subdivideBolt(
      root,
      { x: root.x + side * (80 + Math.random() * 150), y: root.y + (Math.random() - 0.35) * 210 },
      3,
      0.23
    );
    forks.push({ d: ptsToPath(forkPts), width: 1.5 + Math.random() * 1.4, opacity: 0.45 + Math.random() * 0.3 });
  }
  return { mainPath: ptsToPath(mainPts), forks };
}

export function buildSparks(count: number, minDist: number, maxDist: number): SparkRay[] {
  const palette = ['#FFFFFF', '#BAE6FD', '#38BDF8', '#60A5FA'];
  const list: SparkRay[] = [];
  for (let i = 0; i < count; i++) {
    const base = (360 / count) * i;
    const angleDeg = base + (Math.random() - 0.5) * 18;
    list.push({
      angleDeg,
      dist: minDist + Math.random() * (maxDist - minDist),
      len: 14 + Math.random() * 22,
      width: 2 + Math.random() * 1.8,
      delay: Math.round(Math.random() * 120),
      color: palette[i % palette.length],
    });
  }
  return list;
}

export function buildSnowflakes(): SnowflakeItem[] {
  return [
    { left: '6%', top: '8%', size: 28, driftX: 24, fallY: 220, spin: 120, delay: 0, opacity: 0.9 },
    { left: '16%', top: '2%', size: 20, driftX: -18, fallY: 260, spin: -135, delay: 90, opacity: 0.8 },
    { left: '26%', top: '12%', size: 34, driftX: 30, fallY: 240, spin: 95, delay: 40, opacity: 0.92 },
    { left: '36%', top: '4%', size: 18, driftX: -20, fallY: 270, spin: -165, delay: 140, opacity: 0.78 },
    { left: '46%', top: '10%', size: 26, driftX: 16, fallY: 230, spin: 130, delay: 60, opacity: 0.86 },
    { left: '58%', top: '6%', size: 36, driftX: -28, fallY: 255, spin: -110, delay: 20, opacity: 0.92 },
    { left: '68%', top: '14%', size: 22, driftX: 22, fallY: 220, spin: 150, delay: 110, opacity: 0.82 },
    { left: '78%', top: '4%', size: 30, driftX: -26, fallY: 250, spin: -125, delay: 70, opacity: 0.88 },
    { left: '89%', top: '12%', size: 26, driftX: -18, fallY: 215, spin: 145, delay: 50, opacity: 0.86 },
    { left: '12%', top: '36%', size: 24, driftX: 26, fallY: 190, spin: -125, delay: 120, opacity: 0.78 },
    { left: '31%', top: '42%', size: 20, driftX: -16, fallY: 185, spin: 135, delay: 160, opacity: 0.74 },
    { left: '64%', top: '38%', size: 24, driftX: 20, fallY: 195, spin: -140, delay: 100, opacity: 0.78 },
    { left: '83%', top: '40%', size: 22, driftX: -24, fallY: 180, spin: 125, delay: 130, opacity: 0.8 },
    { left: '49%', top: '30%', size: 16, driftX: 14, fallY: 210, spin: 160, delay: 180, opacity: 0.72 },
  ];
}
