import { CSSProperties } from 'react';
import { ActiveFx } from './types';

export function BoltStrikeFx({ fx }: { fx: ActiveFx }) {
  const isSubtle = fx.intensity === 'subtle';
  return (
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
  );
}
