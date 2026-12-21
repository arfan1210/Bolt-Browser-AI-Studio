import { AppIconId } from '../types/bolt';
import { getIconThemeMeta } from '../lib/iconTheme';

interface ThemedProgressBarProps {
  iconId: AppIconId;
  progress: number;
  variant?: 'capsule' | 'rail';
}

function RunnerSprite({ iconId }: { iconId: AppIconId }) {
  if (iconId === 1) {
    // Tiny bouncing chibi Pikachu scooting along the loading bar!
    return (
      <svg
        viewBox="0 0 36 32"
        className="bolt-runner-pika h-[22px] w-[25px]"
        style={{ filter: 'drop-shadow(0 2px 5px rgba(250,204,21,0.75))' }}
        aria-hidden="true"
      >
        {/* Trailing little lightning tail */}
        <path d="M2 19H9L7 13H12L10 8H5L6 13H1Z" fill="#FACC15" stroke="#292524" strokeWidth="1.2" strokeLinejoin="round" />
        {/* Ears */}
        <path d="M14 11L9 2L19 7Z" fill="#FACC15" stroke="#292524" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M9 2L12.5 7L14.5 5Z" fill="#292524" />
        <path d="M25 10L30 2L22 7Z" fill="#FACC15" stroke="#292524" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M30 2L27 7L25 5Z" fill="#292524" />
        {/* Plump chubby body */}
        <ellipse cx="20" cy="18" rx="11.5" ry="10" fill="#FDE047" stroke="#292524" strokeWidth="1.4" />
        {/* Sparkling eyes + rosy cheeks */}
        <circle cx="22.5" cy="15.5" r="1.7" fill="#292524" />
        <circle cx="23" cy="14.9" r="0.65" fill="#FFFFFF" />
        <circle cx="27.8" cy="15.5" r="1.5" fill="#292524" />
        <circle cx="28.2" cy="14.9" r="0.55" fill="#FFFFFF" />
        <ellipse cx="19.5" cy="20" rx="2.6" ry="2.1" fill="#EF4444" opacity="0.92" />
        <ellipse cx="29.5" cy="20" rx="2" ry="1.7" fill="#EF4444" opacity="0.88" />
        {/* Cute tiny paws */}
        <ellipse cx="15" cy="27.5" rx="3" ry="2" fill="#FACC15" stroke="#292524" strokeWidth="1.2" className="bolt-runner-paw-a" />
        <ellipse cx="25" cy="27.5" rx="3" ry="2" fill="#FACC15" stroke="#292524" strokeWidth="1.2" className="bolt-runner-paw-b" />
      </svg>
    );
  }

  if (iconId === 2) {
    // Enchanted golden wand spark gliding across the rail
    return (
      <svg
        viewBox="0 0 24 24"
        className="bolt-runner-spin h-[18px] w-[18px]"
        style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.9))' }}
        aria-hidden="true"
      >
        <path
          d="M12 1.5L14.5 9.2L22.5 12L14.5 14.8L12 22.5L9.5 14.8L1.5 12L9.5 9.2Z"
          fill="#FEF08A"
          stroke="#F59E0B"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  if (iconId === 3) {
    // Spinning crystalline 6-arm snowflake sliding across the icy bar
    return (
      <svg
        viewBox="0 0 24 24"
        className="bolt-runner-spin h-[18px] w-[18px]"
        style={{ filter: 'drop-shadow(0 0 7px rgba(125,211,252,0.95))' }}
        aria-hidden="true"
      >
        <g stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none">
          {[0, 60, 120].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 12 12)`}>
              <line x1="12" y1="2" x2="12" y2="22" />
              <polyline points="9.5,5.2 12,7.5 14.5,5.2" />
              <polyline points="9.5,18.8 12,16.5 14.5,18.8" />
            </g>
          ))}
        </g>
        <circle cx="12" cy="12" r="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="0.9" />
      </svg>
    );
  }

  if (iconId === 4) {
    // Mini crystal prism glinting at the tip of the rainbow neon bar
    return (
      <svg
        viewBox="0 0 24 24"
        className="bolt-runner-pulse h-[18px] w-[18px]"
        style={{ filter: 'drop-shadow(0 0 8px rgba(232,121,249,0.9))' }}
        aria-hidden="true"
      >
        <polygon points="12,3 21,19 3,19" fill="rgba(255,255,255,0.45)" stroke="#FFFFFF" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="7" y1="13" x2="17" y2="13" stroke="#22D3EE" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // Default 0: crisp electric blue flat-top mini thunderbolt spark runner
  return (
    <svg
      viewBox="0 0 24 24"
      className="bolt-runner-pulse h-[18px] w-[18px]"
      style={{ filter: 'drop-shadow(0 0 7px rgba(56,189,248,0.9))' }}
      aria-hidden="true"
    >
      <path d="M9 2H17L13.5 10H18.5L7.5 22L10 12.5H5.5Z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Icon-themed loading progress bar with a miniature animated companion runner
 * (running chibi Pikachu for Pika, spinning snowflake for Frost, etc.).
 */
export function ThemedProgressBar({ iconId, progress, variant = 'rail' }: ThemedProgressBarProps) {
  const theme = getIconThemeMeta(iconId);
  const clamped = Math.max(4, Math.min(100, progress || 10));

  if (variant === 'capsule') {
    return (
      <div
        className="bolt-progress-sheen pointer-events-none absolute bottom-0 left-0 h-[2.5px] transition-all duration-300"
        style={{
          width: `${clamped}%`,
          background: theme.barGradient,
          boxShadow: theme.barGlow,
        }}
      />
    );
  }

  return (
    <div className="pointer-events-none relative h-[3.5px] w-full overflow-visible" aria-hidden="true">
      <div className="h-full w-full overflow-hidden rounded-full" style={{ backgroundColor: 'color-mix(in srgb, var(--bolt-outline) 70%, transparent)' }}>
        <div
          className="bolt-progress-sheen h-full rounded-full transition-[width] duration-300 ease-out"
          style={{
            width: `${clamped}%`,
            background: theme.barGradient,
            boxShadow: theme.barGlow,
          }}
        />
      </div>
      {/* Companion runner gliding smoothly right at the leading edge */}
      <div
        className="absolute top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-300 ease-out"
        style={{ left: `clamp(14px, ${clamped}%, calc(100% - 14px))` }}
      >
        <RunnerSprite iconId={iconId} />
      </div>
    </div>
  );
}
