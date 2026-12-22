import { ActiveFx } from './types';

export function NeonPrismFx({ fx }: { fx: ActiveFx }) {
  return (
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

        <g className="bolt-prism-beam">
          <line x1="18" y1="572" x2="128" y2="528" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" opacity="0.26" />
          <line x1="18" y1="572" x2="128" y2="528" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        </g>

        <g className="bolt-prism-fan">
          <polygon points="178,518 355,280 295,392" fill="#22D3EE" opacity="0.22" />
          <polygon points="180,520 510,255 365,380" fill="#E879F9" opacity="0.19" />
          <polygon points="182,522 575,145 430,305" fill="#FDE047" opacity="0.13" />
        </g>

        <g className="bolt-neon-hero" filter={`url(#neon-bloom-${fx.id})`}>
          <path d="M398 54H572L432 272H620L208 520L308 320H168Z" fill={`url(#neon-bolt-g-${fx.id})`} />
          <path
            d="M398 54H572L432 272H620L208 520L308 320H168Z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeOpacity="0.82"
            strokeLinejoin="round"
          />
        </g>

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
  );
}
