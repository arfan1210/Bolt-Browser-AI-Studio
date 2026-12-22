import { AppIconId } from '../types/bolt';
import { getIconThemeMeta } from '../assets/icons/registry';
import { RunnerSprite } from '../assets/runners';

interface ThemedProgressBarProps {
  iconId: AppIconId;
  progress: number;
  variant?: 'capsule' | 'rail';
}

/**
 * Icon-themed loading progress bar with a miniature animated companion runner.
 * Runner sprites live in /src/assets/runners/ (standalone SVGs in /public/assets/runners/).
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
      <div
        className="h-full w-full overflow-hidden rounded-full"
        style={{ backgroundColor: 'color-mix(in srgb, var(--bolt-outline) 70%, transparent)' }}
      >
        <div
          className="bolt-progress-sheen h-full rounded-full transition-[width] duration-300 ease-out"
          style={{
            width: `${clamped}%`,
            background: theme.barGradient,
            boxShadow: theme.barGlow,
          }}
        />
      </div>
      <div
        className="absolute top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-300 ease-out"
        style={{ left: `clamp(14px, ${clamped}%, calc(100% - 14px))` }}
      >
        <RunnerSprite iconId={iconId} />
      </div>
    </div>
  );
}
