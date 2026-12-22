import { AppIconId } from '../types/bolt';
import { getAppIconAsset } from '../assets/icons/registry';

export interface BoltAppIconProps {
  iconId?: AppIconId;
  className?: string;
  onClick?: () => void;
  title?: string;
}

/**
 * Renders the active Bolt launcher icon from its standalone vector SVG in /public/assets/app-icons/.
 * Single source of truth for live UI, favicon syncing, and direct repo asset cloning.
 */
export function BoltAppIcon({ iconId = 0, className = 'h-12 w-12', onClick, title }: BoltAppIconProps) {
  const asset = getAppIconAsset(iconId);
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[22%] ${onClick ? 'bolt-logo-mark cursor-pointer' : ''} ${className}`}
      aria-label={title || asset.name}
    >
      <img
        src={asset.svgPath}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="h-full w-full object-contain"
      />
    </Tag>
  );
}

/** Returns the standalone SVG path for syncing the browser favicon to the active app icon. */
export function appIconFaviconUrl(iconId: AppIconId): string {
  return getAppIconAsset(iconId).svgPath;
}
