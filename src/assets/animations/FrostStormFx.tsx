import { CSSProperties } from 'react';
import { ActiveFx } from './types';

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

export function FrostStormFx({ fx }: { fx: ActiveFx }) {
  return (
    <div className="fixed inset-0">
      <div
        className="bolt-frost-sky absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,14,28,0.82) 0%, rgba(15,32,58,0.58) 42%, rgba(28,74,116,0.34) 76%, rgba(186,230,253,0.28) 100%)',
        }}
      />

      <div
        className="bolt-frost-flash absolute inset-x-0 top-0 h-[55%]"
        style={{
          background:
            'radial-gradient(52% 85% at 50% 18%, rgba(224,242,254,0.52) 0%, rgba(56,189,248,0.24) 44%, transparent 78%)',
        }}
      />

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
        <path
          d="M-60 0H1260V158C1210 205 1130 198 1075 162C1020 220 915 215 860 172C795 232 680 232 612 184C545 238 422 232 365 178C305 224 205 218 148 168C88 212 12 204 -60 156Z"
          fill={`url(#storm-rim-${fx.id})`}
          opacity="0.88"
        />
        <path
          d="M-40 0H1240V116C1185 168 1098 162 1042 124C982 178 880 172 820 128C756 190 645 186 588 138C518 196 408 186 350 132C288 182 192 174 134 126C76 172 -2 162 -40 120Z"
          fill={`url(#storm-dark-${fx.id})`}
        />
        <ellipse cx="600" cy="182" rx="310" ry="38" fill="#BAE6FD" opacity="0.22" />
      </svg>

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
        <path
          d="M0 320V212L86 164L142 184L238 112L318 158L406 126L502 178L588 64L668 128L744 96L846 168L954 92L1042 148L1136 118L1200 162V320Z"
          fill={`url(#him-far-${fx.id})`}
          opacity="0.9"
        />
        <path d="M238 112L284 156L242 152L218 170L188 154Z" fill="#F0F9FF" opacity="0.88" />
        <path d="M588 64L650 132L602 126L574 152L534 140Z" fill="#FFFFFF" opacity="0.94" />
        <path d="M744 96L794 150L752 142L726 158L704 142Z" fill="#E0F2FE" opacity="0.82" />
        <path d="M954 92L1012 148L968 138L936 156L902 138Z" fill="#F0F9FF" opacity="0.86" />
        <path
          d="M0 320V238L112 188L204 224L322 176L442 232L560 198L692 246L824 172L956 226L1086 178L1200 220V320Z"
          fill={`url(#him-near-${fx.id})`}
        />
        <path d="M112 188L162 218L124 214L96 226L74 212Z" fill="#BAE6FD" opacity="0.72" />
        <path d="M322 176L382 216L336 206L302 222L272 204Z" fill="#E0F2FE" opacity="0.78" />
        <path d="M824 172L888 214L842 206L806 224L774 202Z" fill="#E0F2FE" opacity="0.8" />
        <path d="M1086 178L1138 212L1096 204L1064 220L1038 202Z" fill="#BAE6FD" opacity="0.72" />
        <rect x="0" y="210" width="1200" height="110" fill={`url(#him-mist-${fx.id})`} />
      </svg>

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
          <path d="M74 28H156L122 138H176L76 318L98 182H40Z" fill="#0284C7" opacity="0.42" transform="translate(4 6)" />
          <path
            d="M74 28H156L122 138H176L76 318L98 182H40Z"
            fill={`url(#ice-strike-g-${fx.id})`}
            stroke="#FFFFFF"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <polygon points="74,28 156,28 122,138 92,138" fill="#FFFFFF" opacity="0.82" />
          <polygon points="98,182 176,138 110,224" fill="#E0F2FE" opacity="0.78" />
          <polygon points="98,182 110,224 76,318" fill="#0EA5E9" opacity="0.34" />
          <polygon points="40,182 98,182 92,138" fill="#7DD3FC" opacity="0.52" />
          <path d="M66 30Q92 16 116 26Q140 17 164 30Q158 44 134 42Q100 45 72 41Z" fill="#FFFFFF" opacity="0.98" />
          <path d="M122 136Q148 126 178 139Q170 150 144 148Q126 149 118 142Z" fill="#FFFFFF" opacity="0.95" />
        </svg>
      </div>
    </div>
  );
}
