import { ActiveFx } from './types';

export function WizardCastFx({ fx }: { fx: ActiveFx }) {
  return (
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
  );
}
