import { CSSProperties, useEffect, useState } from 'react';
import { useBolt } from '../state/BoltContext';
import { LightningEventDetail, onLightning, playLightningSound } from '../lib/lightningFx';
import { AppIconId } from '../types/bolt';

interface ArcSegment {
  d: string;
  width: number;
  opacity: number;
}

interface SparkRay {
  angleDeg: number;
  dist: number;
  len: number;
  width: number;
  delay: number;
  color: string;
}

interface SnowflakeItem {
  left: string;
  top: string;
  size: number;
  driftX: number;
  fallY: number;
  spin: number;
  delay: number;
  opacity: number;
}

interface ActiveFx {
  id: number;
  iconId: AppIconId;
  intensity: 'subtle' | 'full';
  originX: number;
  originY: number;
  mainPath: string;
  forks: ArcSegment[];
  sparks: SparkRay[];
  snowflakes: SnowflakeItem[];
}

interface Pt {
  x: number;
  y: number;
}

function subdivideBolt(start: Pt, end: Pt, generations: number, roughness: number): Pt[] {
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

function ptsToPath(pts: Pt[]): string {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function buildArc(start: Pt, end: Pt, forkCount: number, roughness = 0.18): { mainPath: string; forks: ArcSegment[] } {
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

function buildSparks(count: number, minDist: number, maxDist: number): SparkRay[] {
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

function buildSnowflakes(): SnowflakeItem[] {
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

const DURATION_MS: Record<AppIconId, number> = {
  0: 1700, // wip/v1437 centered blue thunder: zoom-in -> dwell/sparks -> lift-out dissolve
  1: 2300, // Bigger chubby chibi Pikachu: bounce-in -> 2 joyful rolls -> leap-out
  2: 2000, // Wizard wand: sweep-in & charge -> stroke-draw spell -> retract & lower-out
  3: 2400, // Frost: dark storm clouds + falling snow + Himalayan peaks + thick snow-ice thunderbolt
  4: 2100, // Neon: beam-in -> prism glint -> bolt surge from tail -> lift & dissolve-out
};

function SnowflakeGlyph({ size, className, style }: { size: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} style={style}>
      <g stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {[0, 60, 120].map((deg) => (
          <g key={deg} transform={`rotate(${deg} 20 20)`}>
            <line x1="20" y1="3.5" x2="20" y2="36.5" />
            <polyline points="15.8,8.5 20,12.5 24.2,8.5" />
            <polyline points="15.8,31.5 20,27.5 24.2,31.5" />
          </g>
        ))}
        <circle cx="20" cy="20" r="2.8" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1" />
      </g>
    </svg>
  );
}

export function LightningFxOverlay() {
  const { prefs } = useBolt();
  const [fx, setFx] = useState<ActiveFx | null>(null);

  useEffect(() => {
    let seq = 0;
    let clearTimer: number | undefined;

    const unsub = onLightning((detail: LightningEventDetail) => {
      const iconId = (detail.iconId ?? prefs.appIcon ?? 0) as AppIconId;
      if (prefs.lightningSound) {
        playLightningSound(iconId);
      }
      if (!prefs.lightningFx) return;

      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      const intensity = detail.intensity || 'full';
      const originX = detail.originX ?? 0.5;
      const originY = detail.originY ?? 0.3;

      const arc =
        iconId === 2
          ? buildArc({ x: 268, y: 705 }, { x: 905, y: 115 }, 4, 0.15)
          : buildArc(
              { x: Math.max(200, Math.min(800, originX * 1000)), y: 0 },
              { x: Math.max(200, Math.min(800, originX * 1000 + (Math.random() - 0.5) * 140)), y: 980 },
              3,
              0.17
            );

      const sparks = buildSparks(intensity === 'subtle' ? 8 : 16, intensity === 'subtle' ? 56 : 115, intensity === 'subtle' ? 110 : 255);
      const snowflakes = iconId === 3 ? buildSnowflakes() : [];

      seq += 1;
      setFx({ id: seq, iconId, intensity, originX, originY, ...arc, sparks, snowflakes });

      window.clearTimeout(clearTimer);
      const ms = intensity === 'subtle' ? 680 : DURATION_MS[iconId];
      clearTimer = window.setTimeout(() => setFx(null), ms);
    });

    return () => {
      unsub();
      window.clearTimeout(clearTimer);
    };
  }, [prefs.lightningFx, prefs.lightningSound, prefs.appIcon]);

  if (!fx) return null;

  const isSubtle = fx.intensity === 'subtle';

  return (
    <div
      key={fx.id}
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
      aria-hidden="true"
    >
      {/* 0 — BOLT (or subtle micro-interaction): zoom-in with tilt settle → dwell & sparks → lift-dissolve out */}
      {(fx.iconId === 0 || isSubtle) && (
        <div className="fixed inset-0 flex items-center justify-center">
          <div
            className={`${isSubtle ? 'bolt-center-veil-subtle' : 'bolt-center-veil'} absolute inset-0`}
            style={{
              background: isSubtle
                ? 'radial-gradient(45% 45% at 50% 50%, rgba(37,99,235,0.16) 0%, transparent 72%)'
                : 'radial-gradient(60% 55% at 50% 50%, rgba(56,189,248,0.24) 0%, rgba(37,99,235,0.12) 38%, rgba(8,13,26,0.40) 100%)',
            }}
          />

          <div
            className={`${isSubtle ? 'bolt-center-ring-subtle' : 'bolt-center-ring'} absolute rounded-full`}
            style={{
              width: isSubtle ? '140px' : '280px',
              height: isSubtle ? '140px' : '280px',
              border: '2px solid rgba(125, 211, 252, 0.58)',
              boxShadow: '0 0 38px rgba(37, 99, 235, 0.44), inset 0 0 28px rgba(56, 189, 248, 0.28)',
            }}
          />

          <div className="absolute inset-0 flex items-center justify-center">
            {fx.sparks.map((sp, i) => (
              <span
                key={i}
                className={isSubtle ? 'bolt-center-spark-subtle absolute block rounded-full' : 'bolt-center-spark absolute block rounded-full'}
                style={
                  {
                    width: `${sp.len}px`,
                    height: `${sp.width}px`,
                    background: `linear-gradient(90deg, transparent, ${sp.color})`,
                    boxShadow: `0 0 8px ${sp.color}`,
                    '--sp-angle': `${sp.angleDeg}deg`,
                    '--sp-dist': `${sp.dist}px`,
                    animationDelay: `${sp.delay}ms`,
                  } as CSSProperties
                }
              />
            ))}
          </div>

          <svg
            viewBox="0 0 64 64"
            className={isSubtle ? 'bolt-center-glyph-subtle relative h-28 w-28' : 'bolt-center-glyph relative h-52 w-52 sm:h-64 sm:w-64'}
            style={{ filter: 'drop-shadow(0 0 32px rgba(56, 189, 248, 0.7)) drop-shadow(0 0 68px rgba(37, 99, 235, 0.45))' }}
          >
            <defs>
              <linearGradient id={`center-bolt-g-${fx.id}`} x1="0.2" y1="0" x2="0.8" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="32%" stopColor="#7DD3FC" />
                <stop offset="72%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#2563EB" />
              </linearGradient>
            </defs>
            <path
              d="M22 7H47L36.5 26.5H50L21.5 57L27.5 33H14.5Z"
              fill={`url(#center-bolt-g-${fx.id})`}
              stroke="#E0F2FE"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* 1 — PIKA: bounce-in squash-stretch → 2 smooth chubby rolls → playful upward leap-out */}
      {!isSubtle && fx.iconId === 1 && (
        <div className="absolute inset-0">
          <div
            className="bolt-pika-glow absolute inset-x-0 bottom-[14%] h-36"
            style={{
              background: 'radial-gradient(65% 100% at 50% 62%, rgba(250,204,21,0.30) 0%, transparent 74%)',
            }}
          />
          <div className="bolt-pika-track absolute bottom-[15%] left-0 flex items-center">
            <svg viewBox="0 0 160 90" className="-mr-10 h-20 w-36 opacity-88">
              <path d="M12,24 L98,24 M34,46 L124,46 M6,68 L84,68" stroke="#FACC15" strokeWidth="4.2" strokeLinecap="round" />
              <path d="M52,35 L108,35 M46,57 L98,57" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" opacity="0.82" />
              <polygon points="74,10 77,17 84,20 77,23 74,30 71,23 64,20 71,17" fill="#FEF08A" />
              <polygon points="44,68 46.5,73 51.5,75.5 46.5,78 44,83 41.5,78 36.5,75.5 41.5,73" fill="#FDE047" />
            </svg>
            <svg
              viewBox="0 0 110 110"
              className="bolt-pika-spin h-36 w-36 sm:h-44 sm:w-44"
              style={{ filter: 'drop-shadow(0 12px 28px rgba(250,204,21,0.55))' }}
            >
              <path d="M6 68H24L19 52H31L27 40H12L15 52H4Z" fill="#FACC15" stroke="#292524" strokeWidth="3" strokeLinejoin="round" />
              <path d="M6 68H15L14 60H7Z" fill="#78350F" opacity="0.8" />
              <path d="M30 31L13 10L41 21Z" fill="#FACC15" stroke="#292524" strokeWidth="3" strokeLinejoin="round" />
              <path d="M13 10L21 21L27 15Z" fill="#292524" />
              <path d="M77 29L96 9L67 20Z" fill="#FACC15" stroke="#292524" strokeWidth="3" strokeLinejoin="round" />
              <path d="M96 9L88 20L82 14Z" fill="#292524" />
              <ellipse cx="55" cy="60" rx="40" ry="37" fill="#FDE047" stroke="#292524" strokeWidth="3.3" />
              <ellipse cx="45" cy="46" rx="19" ry="11" fill="#FEF9C3" opacity="0.72" transform="rotate(-14 45 46)" />
              <ellipse cx="57" cy="80" rx="22" ry="12" fill="#FEF08A" opacity="0.65" />
              <path d="M18 60Q25 55 32 60" stroke="#78350F" strokeWidth="5.2" strokeLinecap="round" fill="none" />
              <path d="M21 72Q28 68 35 72" stroke="#78350F" strokeWidth="4.6" strokeLinecap="round" fill="none" />
              <circle cx="44" cy="52" r="5.6" fill="#292524" />
              <circle cx="45.8" cy="49.8" r="2.2" fill="#FFFFFF" />
              <circle cx="42.4" cy="53.8" r="1.1" fill="#FFFFFF" opacity="0.85" />
              <circle cx="71" cy="52" r="5.6" fill="#292524" />
              <circle cx="72.8" cy="49.8" r="2.2" fill="#FFFFFF" />
              <circle cx="69.4" cy="53.8" r="1.1" fill="#FFFFFF" opacity="0.85" />
              <ellipse cx="31" cy="66" rx="8.4" ry="7" fill="#EF4444" opacity="0.92" />
              <ellipse cx="83" cy="66" rx="8.4" ry="7" fill="#EF4444" opacity="0.92" />
              <ellipse cx="29" cy="63.5" rx="2.6" ry="1.4" fill="#FCA5A5" opacity="0.8" />
              <ellipse cx="81" cy="63.5" rx="2.6" ry="1.4" fill="#FCA5A5" opacity="0.8" />
              <ellipse cx="57.5" cy="57.5" rx="2.1" ry="1.5" fill="#292524" />
              <path d="M49.5 62.5Q53.5 67.5 57.5 62.5Q61.5 67.5 65.5 62.5" fill="none" stroke="#292524" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              <ellipse cx="42" cy="87" rx="7.2" ry="5.2" fill="#FACC15" stroke="#292524" strokeWidth="2.5" />
              <ellipse cx="73" cy="87" rx="7.2" ry="5.2" fill="#FACC15" stroke="#292524" strokeWidth="2.5" />
            </svg>
          </div>
        </div>
      )}

      {/* 2 — WIZARD: wand sweeps in & charges → spell lightning draws out from tip → retracts & wand lowers */}
      {!isSubtle && fx.iconId === 2 && (
        <div className="absolute inset-0">
          <div
            className="bolt-wand-glow absolute inset-0"
            style={{
              background: 'radial-gradient(56% 52% at 32% 68%, rgba(251,191,36,0.24) 0%, rgba(76,29,149,0.16) 42%, transparent 74%)',
            }}
          />
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="bolt-wand-bolt absolute inset-0 h-full w-full">
            <defs>
              <filter id={`wiz-gl-${fx.id}`} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="9" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g filter={`url(#wiz-gl-${fx.id})`}>
              {fx.forks.map((f, i) => (
                <path
                  key={i}
                  d={f.d}
                  pathLength={1}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={f.width + 0.6}
                  strokeLinecap="round"
                  opacity={f.opacity}
                  className="bolt-stroke-draw-fork"
                />
              ))}
              <path
                d={fx.mainPath}
                pathLength={1}
                fill="none"
                stroke="#FBBF24"
                strokeWidth="10"
                strokeLinecap="round"
                opacity="0.52"
                className="bolt-stroke-draw"
              />
              <path
                d={fx.mainPath}
                pathLength={1}
                fill="none"
                stroke="#FFFBEB"
                strokeWidth="2.5"
                strokeLinecap="round"
                className="bolt-stroke-draw"
              />
            </g>
          </svg>
          <svg viewBox="0 0 360 360" className="bolt-wand-sweep absolute -bottom-12 -left-10 h-72 w-72 sm:h-80 sm:w-80">
            <defs>
              <linearGradient id={`wand-w-${fx.id}`} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#2B140C" />
                <stop offset="65%" stopColor="#7C3F23" />
                <stop offset="100%" stopColor="#C47A3C" />
              </linearGradient>
              <radialGradient id={`wand-orb-${fx.id}`}>
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="35%" stopColor="#FDE047" stopOpacity="0.92" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
            </defs>
            <line x1="20" y1="340" x2="210" y2="145" stroke="#180A06" strokeWidth="18" strokeLinecap="round" opacity="0.45" />
            <line x1="20" y1="340" x2="210" y2="145" stroke={`url(#wand-w-${fx.id})`} strokeWidth="13" strokeLinecap="round" />
            <line x1="68" y1="278" x2="82" y2="292" stroke="#F5BD42" strokeWidth="4" strokeLinecap="round" />
            <line x1="88" y1="258" x2="100" y2="270" stroke="#F5BD42" strokeWidth="3" strokeLinecap="round" />
            <g className="bolt-wand-orb">
              <circle cx="212" cy="143" r="52" fill={`url(#wand-orb-${fx.id})`} />
              <circle cx="212" cy="143" r="9.5" fill="#FFFFFF" />
            </g>
          </svg>
        </div>
      )}

      {/* 3 — FROST: Dark storm clouds, tumbling snowflakes, snowy Himalayan ridge & thick snow-ice thunderbolt */}
      {!isSubtle && fx.iconId === 3 && (
        <div className="fixed inset-0">
          {/* Stormy twilight arctic sky veil */}
          <div
            className="bolt-frost-sky absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,14,28,0.82) 0%, rgba(15,32,58,0.58) 42%, rgba(28,74,116,0.34) 76%, rgba(186,230,253,0.28) 100%)',
            }}
          />

          {/* Soft frosty lightning flash lighting up the storm cloud bellies */}
          <div
            className="bolt-frost-flash absolute inset-x-0 top-0 h-[55%]"
            style={{
              background:
                'radial-gradient(52% 85% at 50% 18%, rgba(224,242,254,0.52) 0%, rgba(56,189,248,0.24) 44%, transparent 78%)',
            }}
          />

          {/* Dark rolling winter storm clouds across the top */}
          <svg
            viewBox="0 0 1200 320"
            preserveAspectRatio="xMidYMin slice"
            className="bolt-frost-clouds absolute inset-x-0 top-0 h-[36vh] max-h-[300px] w-full"
          >
            <defs>
              <linearGradient id={`storm-dark-${fx.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#070C18" />
                <stop offset="68%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id={`storm-rim-${fx.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E293B" />
                <stop offset="72%" stopColor="#334155" />
                <stop offset="100%" stopColor="#64748B" />
              </linearGradient>
            </defs>
            {/* Back cloud bank */}
            <path
              d="M-60 0H1260V158C1210 205 1130 198 1075 162C1020 220 915 215 860 172C795 232 680 232 612 184C545 238 422 232 365 178C305 224 205 218 148 168C88 212 12 204 -60 156Z"
              fill={`url(#storm-rim-${fx.id})`}
              opacity="0.88"
            />
            {/* Front dark brooding cloud mass */}
            <path
              d="M-40 0H1240V116C1185 168 1098 162 1042 124C982 178 880 172 820 128C756 190 645 186 588 138C518 196 408 186 350 132C288 182 192 174 134 126C76 172 -2 162 -40 120Z"
              fill={`url(#storm-dark-${fx.id})`}
            />
            {/* Subtle silver-blue cloud underbelly glow */}
            <ellipse cx="600" cy="182" rx="310" ry="38" fill="#BAE6FD" opacity="0.22" />
          </svg>

          {/* Bottom Himalayan snowy mountain range scenery */}
          <svg
            viewBox="0 0 1200 320"
            preserveAspectRatio="xMidYMax slice"
            className="bolt-frost-peaks absolute inset-x-0 bottom-0 h-[34vh] max-h-[300px] w-full"
          >
            <defs>
              <linearGradient id={`him-far-${fx.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" />
                <stop offset="52%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#1E293B" />
              </linearGradient>
              <linearGradient id={`him-near-${fx.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="55%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id={`him-mist-${fx.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0" />
                <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.46" />
              </linearGradient>
            </defs>
            {/* Distant sweeping Himalayan skyline */}
            <path
              d="M0 320V212L86 164L142 184L238 112L318 158L406 126L502 178L588 64L668 128L744 96L846 168L954 92L1042 148L1136 118L1200 162V320Z"
              fill={`url(#him-far-${fx.id})`}
              opacity="0.9"
            />
            {/* Sunlit / moonlit snow ridge faces on distant peaks */}
            <path d="M238 112L284 156L242 152L218 170L188 154Z" fill="#F0F9FF" opacity="0.88" />
            <path d="M588 64L650 132L602 126L574 152L534 140Z" fill="#FFFFFF" opacity="0.94" />
            <path d="M744 96L794 150L752 142L726 158L704 142Z" fill="#E0F2FE" opacity="0.82" />
            <path d="M954 92L1012 148L968 138L936 156L902 138Z" fill="#F0F9FF" opacity="0.86" />
            {/* Foreground shadowed rock massif */}
            <path
              d="M0 320V238L112 188L204 224L322 176L442 232L560 198L692 246L824 172L956 226L1086 178L1200 220V320Z"
              fill={`url(#him-near-${fx.id})`}
            />
            {/* Crisp snow drapes hugging foreground ridges */}
            <path d="M112 188L162 218L124 214L96 226L74 212Z" fill="#BAE6FD" opacity="0.72" />
            <path d="M322 176L382 216L336 206L302 222L272 204Z" fill="#E0F2FE" opacity="0.78" />
            <path d="M824 172L888 214L842 206L806 224L774 202Z" fill="#E0F2FE" opacity="0.8" />
            <path d="M1086 178L1138 212L1096 204L1064 220L1038 202Z" fill="#BAE6FD" opacity="0.72" />
            {/* Soft valley mist hugging the base */}
            <rect x="0" y="210" width="1200" height="110" fill={`url(#him-mist-${fx.id})`} />
          </svg>

          {/* Drifting crystalline 6-arm snowflakes */}
          {fx.snowflakes.map((sf, i) => (
            <SnowflakeGlyph
              key={i}
              size={sf.size}
              className="bolt-snowflake-fall absolute"
              style={
                {
                  left: sf.left,
                  top: sf.top,
                  '--sf-dx': `${sf.driftX}px`,
                  '--sf-dy': `${sf.fallY}px`,
                  '--sf-rot': `${sf.spin}deg`,
                  '--sf-op': sf.opacity,
                  animationDelay: `${sf.delay}ms`,
                  filter: 'drop-shadow(0 0 8px rgba(186,230,253,0.85))',
                } as CSSProperties
              }
            />
          ))}

          {/* THICK monumental SNOW & ICE thunderbolt matching the Frost logo */}
          <div className="fixed inset-0 flex items-center justify-center">
            <svg
              viewBox="0 0 220 340"
              preserveAspectRatio="xMidYMid meet"
              className="bolt-frost-icebolt h-[66vh] max-h-[540px] w-auto"
              style={{
                filter: 'drop-shadow(0 0 26px rgba(125,211,252,0.85)) drop-shadow(0 0 60px rgba(56,189,248,0.48))',
              }}
            >
              <defs>
                <linearGradient id={`ice-strike-g-${fx.id}`} x1="0.2" y1="0" x2="0.8" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="30%" stopColor="#F0F9FF" />
                  <stop offset="68%" stopColor="#BAE6FD" />
                  <stop offset="100%" stopColor="#38BDF8" />
                </linearGradient>
              </defs>
              {/* Soft icy shadow backing */}
              <path
                d="M74 28H156L122 138H176L76 318L98 182H40Z"
                fill="#0284C7"
                opacity="0.42"
                transform="translate(4 6)"
              />
              {/* Main thick sculpted ice thunderbolt */}
              <path
                d="M74 28H156L122 138H176L76 318L98 182H40Z"
                fill={`url(#ice-strike-g-${fx.id})`}
                stroke="#FFFFFF"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Cut glacier facets inside the thick ice */}
              <polygon points="74,28 156,28 122,138 92,138" fill="#FFFFFF" opacity="0.82" />
              <polygon points="98,182 176,138 110,224" fill="#E0F2FE" opacity="0.78" />
              <polygon points="98,182 110,224 76,318" fill="#0EA5E9" opacity="0.34" />
              <polygon points="40,182 98,182 92,138" fill="#7DD3FC" opacity="0.52" />
              {/* Pillowy snow cap dusting on top & shoulder ledge */}
              <path
                d="M66 30Q92 16 116 26Q140 17 164 30Q158 44 134 42Q100 45 72 41Z"
                fill="#FFFFFF"
                opacity="0.98"
              />
              <path
                d="M122 136Q148 126 178 139Q170 150 144 148Q126 149 118 142Z"
                fill="#FFFFFF"
                opacity="0.95"
              />
            </svg>
          </div>
        </div>
      )}

      {/* 4 — NEON: Centered safe-frame SVG (xMidYMid meet) so the small tail prism is ALWAYS visible on screen! */}
      {!isSubtle && fx.iconId === 4 && (
        <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-8">
          <div
            className="bolt-prism-wash absolute inset-0"
            style={{
              background:
                'radial-gradient(60% 56% at 52% 48%, rgba(192,132,252,0.22) 0%, rgba(34,211,238,0.12) 42%, transparent 74%), radial-gradient(36% 32% at 28% 76%, rgba(255,255,255,0.22) 0%, rgba(34,211,238,0.16) 38%, transparent 70%)',
            }}
          />
          <svg
            viewBox="0 0 700 660"
            preserveAspectRatio="xMidYMid meet"
            className="relative h-full w-full max-h-[86vh] max-w-[92vw]"
          >
            <defs>
              <linearGradient id={`neon-bolt-g-${fx.id}`} x1="0.12" y1="0.92" x2="0.88" y2="0.06">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="28%" stopColor="#818CF8" />
                <stop offset="56%" stopColor="#E879F9" />
                <stop offset="80%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <filter id={`neon-bloom-${fx.id}`} x="-35%" y="-35%" width="170%" height="170%">
                <feGaussianBlur stdDeviation="14" result="b1" />
                <feGaussianBlur stdDeviation="4.5" result="b2" />
                <feMerge>
                  <feMergeNode in="b1" />
                  <feMergeNode in="b2" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Incoming pure-white beam entering the small prism — well inside safe viewport margins */}
            <g className="bolt-prism-beam">
              <line x1="18" y1="572" x2="128" y2="528" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" opacity="0.26" />
              <line x1="18" y1="572" x2="128" y2="528" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
            </g>

            {/* Soft dispersed fan widening gently right into the bolt tail */}
            <g className="bolt-prism-fan">
              <polygon points="178,518 355,280 295,392" fill="#22D3EE" opacity="0.22" />
              <polygon points="180,520 510,255 365,380" fill="#E879F9" opacity="0.19" />
              <polygon points="182,522 575,145 430,305" fill="#FDE047" opacity="0.13" />
            </g>

            {/* HUGE Hero Neon Spectrum Lightning Bolt surging up-right out of the prism's tail */}
            <g className="bolt-neon-hero" filter={`url(#neon-bloom-${fx.id})`}>
              <path
                d="M398 54H572L432 272H620L208 520L308 320H168Z"
                fill={`url(#neon-bolt-g-${fx.id})`}
              />
              <path
                d="M398 54H572L432 272H620L208 520L308 320H168Z"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeOpacity="0.82"
                strokeLinejoin="round"
              />
            </g>

            {/* Compact crystal prism anchored safely inside frame at the bolt tail (x=154, y=522) */}
            <g className="bolt-prism-body">
              <polygon
                points="152,470 202,558 102,558"
                fill="rgba(255,255,255,0.28)"
                stroke="#F8FAFC"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <line x1="126" y1="528" x2="178" y2="522" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.95" />
              <circle cx="192" cy="520" r="14" fill="#FFFFFF" opacity="0.7" />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}
