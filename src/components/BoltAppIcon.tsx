import { AppIconId } from '../types/bolt';

export interface BoltAppIconProps {
  iconId?: AppIconId;
  className?: string;
  onClick?: () => void;
  title?: string;
}

/**
 * Handcrafted theme-accurate SVG icons for Bolt Browser's 5 launcher icon styles:
 * 0 Bolt (clean blue lightning tile with crisp white flat-top thunderbolt),
 * 1 Pika (preserved: stepped Pikachu tail bolt + brown base + rosy cheek sparks),
 * 2 Wizard (wooden wand angled toward center with crackling golden lightning bursting from its glowing tip),
 * 3 Frost (elemental ice-shard crystalline lightning bolt on arctic glacier blue with frost facets & snowflake),
 * 4 Neon (small crystal prism at the tail refracting white light into a bold hero spectrum neon lightning bolt).
 */
export function BoltAppIcon({ iconId = 0, className = 'h-12 w-12', onClick, title }: BoltAppIconProps) {
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[22%] ${onClick ? 'bolt-logo-mark cursor-pointer' : ''} ${className}`}
      aria-label={title || 'Bolt'}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" role="img" aria-hidden="true">
        {iconId === 0 && (
          <>
            <defs>
              <linearGradient id="bi-bolt-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="48%" stopColor="#2563EB" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
              <radialGradient id="bi-bolt-glow" cx="30%" cy="18%" r="70%">
                <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="bi-bolt-glyph" x1="0.3" y1="0" x2="0.7" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="72%" stopColor="#E0F2FE" />
                <stop offset="100%" stopColor="#BAE6FD" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="url(#bi-bolt-bg)" />
            <rect width="64" height="64" rx="14" fill="url(#bi-bolt-glow)" />
            {/* Subtle crisp shadow backing */}
            <path
              d="M24 10H45.5L36.5 27.5H47.5L23.5 54.5L28.5 33.5H17.5Z"
              fill="#0F172A"
              opacity="0.18"
              transform="translate(0 1.6)"
            />
            {/* Clean simple flat-top thunderbolt */}
            <path
              d="M24 10H45.5L36.5 27.5H47.5L23.5 54.5L28.5 33.5H17.5Z"
              fill="url(#bi-bolt-glyph)"
              stroke="#FFFFFF"
              strokeWidth="0.6"
              strokeLinejoin="round"
            />
            <rect x="1.5" y="1.5" width="61" height="61" rx="12.5" fill="none" stroke="#BAE6FD" strokeOpacity="0.3" strokeWidth="1" />
          </>
        )}

        {iconId === 1 && (
          <>
            <defs>
              <linearGradient id="bi-pika-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#FACC15" />
                <stop offset="100%" stopColor="#EAB308" />
              </linearGradient>
              <linearGradient id="bi-pika-tail" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="68%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="url(#bi-pika-bg)" />
            <circle cx="12.5" cy="48.5" r="5" fill="#EF4444" opacity="0.24" />
            <circle cx="51.5" cy="48.5" r="5" fill="#EF4444" opacity="0.24" />
            <polygon points="8,8 19,11 11,19" fill="#292524" opacity="0.85" />
            <polygon points="56,8 45,11 53,19" fill="#292524" opacity="0.85" />
            <path
              d="M27 11H50L44 26H35L38 35H27L29 44H20L21 53H15L14 40H23L21 31H31L28 22H24Z"
              fill="#78350F"
              transform="translate(0 1.4)"
              opacity="0.22"
            />
            <path
              d="M27 11H50L44 26H35L38 35H27L29 44H20L21 53H15L14 40H23L21 31H31L28 22H24Z"
              fill="#292524"
            />
            <path
              d="M28.8 13.2H46.8L42.2 24H32.2L35.2 33H24.6L26.6 42H17.8L18 45.2H16.6L16.2 41.8H24.8L22.8 32.8H33L30 23.8H26.4Z"
              fill="url(#bi-pika-tail)"
            />
            <path d="M16.2 44.5L26 44.5L26.8 50.8L17.2 50.8Z" fill="#78350F" />
            <circle cx="51" cy="31" r="1.6" fill="#FFFFFF" />
            <circle cx="14.5" cy="24" r="1.3" fill="#FFFFFF" opacity="0.9" />
          </>
        )}

        {iconId === 2 && (
          <>
            <defs>
              <linearGradient id="bi-wiz-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#120C29" />
                <stop offset="55%" stopColor="#261346" />
                <stop offset="100%" stopColor="#3B1A4E" />
              </linearGradient>
              <radialGradient id="bi-wiz-tipglow" cx="56%" cy="38%" r="44%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.58" />
                <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="bi-wiz-wood" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#3B1E12" />
                <stop offset="60%" stopColor="#7C3F23" />
                <stop offset="100%" stopColor="#B86B35" />
              </linearGradient>
              <linearGradient id="bi-wiz-bolt" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#FFFBEB" />
                <stop offset="55%" stopColor="#FDE047" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="url(#bi-wiz-bg)" />
            <rect width="64" height="64" rx="14" fill="url(#bi-wiz-tipglow)" />
            {/* Tiny twilight stars */}
            <circle cx="15" cy="16" r="1.2" fill="#FEF3C7" opacity="0.7" />
            <circle cx="51" cy="50" r="1.1" fill="#FDE68A" opacity="0.55" />
            <circle cx="22" cy="27" r="0.9" fill="#FFFFFF" opacity="0.65" />
            {/* Hand-carved wizard wand angled from lower-left to center tip */}
            <path d="M9.5 54.5L32.5 32.5" stroke="#1E0E08" strokeWidth="7" strokeLinecap="round" opacity="0.55" />
            <path d="M9.5 54.5L32.5 32.5" stroke="url(#bi-wiz-wood)" strokeWidth="5.4" strokeLinecap="round" />
            {/* Turned brass handle grip rings */}
            <line x1="15.5" y1="45" x2="19.5" y2="49" stroke="#F5BD42" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="20.5" y1="40.5" x2="23.8" y2="43.8" stroke="#F5BD42" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
            {/* Wand wood tip tapering fine */}
            <path d="M31.5 33.5L37 28" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" />
            {/* Glowing orb spark right on the wand tip */}
            <circle cx="37.2" cy="27.8" r="5.2" fill="#FDE047" opacity="0.34" />
            <circle cx="37.2" cy="27.8" r="2.7" fill="#FFFBEB" />
            {/* Iconic lightning spell shooting out of the wand tip! */}
            <path
              d="M38 27L47.5 11.5L46.5 21.5L56.5 14L47 31.5L46.2 25.2L38 27Z"
              fill="url(#bi-wiz-bolt)"
            />
            <path
              d="M39.2 26.2L47 14.5M47 21.5L54.2 16"
              stroke="#FFFFFF"
              strokeWidth="1.15"
              strokeLinecap="round"
              opacity="0.9"
            />
            {/* Secondary delicate cast spark fork */}
            <path
              d="M37 26L33 13.5L37.5 19.5L40 9"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.8"
            />
            <circle cx="53.5" cy="28" r="1.4" fill="#FEF08A" />
            <circle cx="29" cy="18" r="1.1" fill="#FFFBEB" opacity="0.85" />
          </>
        )}

        {iconId === 3 && (
          <>
            <defs>
              <linearGradient id="bi-frost-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#080E1C" />
                <stop offset="36%" stopColor="#162E4D" />
                <stop offset="76%" stopColor="#0284C7" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
              <radialGradient id="bi-frost-glow" cx="52%" cy="50%" r="48%">
                <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.48" />
                <stop offset="52%" stopColor="#7DD3FC" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#080E1C" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="bi-ice-body" x1="0.15" y1="0" x2="0.85" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="30%" stopColor="#F0F9FF" />
                <stop offset="68%" stopColor="#BAE6FD" />
                <stop offset="100%" stopColor="#0EA5E9" />
              </linearGradient>
              <linearGradient id="bi-ice-shade" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="100%" stopColor="#0369A1" />
              </linearGradient>
            </defs>
            <rect width="64" height="64" rx="14" fill="url(#bi-frost-sky)" />
            <rect width="64" height="64" rx="14" fill="url(#bi-frost-glow)" />
            {/* Brooding dark storm clouds rolling across the top */}
            <path d="M-2 0H66V12C60 16 52 14 47 10C41 15 32 15 26 10C19 15 9 15 4 10L-2 12Z" fill="#070D19" opacity="0.78" />
            <path d="M-2 0H66V8C58 12 48 10 42 6.5C36 11 24 11 18 7.5C11 11 3 10 -2 7.5Z" fill="#1E293B" opacity="0.88" />
            {/* Layered distant Himalayan snowy ridge at bottom */}
            <path d="M0 64V55L10 49.5L18 54L30 46L41 53L51 48L64 55V64Z" fill="#0C4A6E" opacity="0.55" />
            <path d="M0 64V57L10 51L17 55.5L30 47.5L40 54.5L51 49.5L64 56.5V64Z" fill="#E0F2FE" opacity="0.34" />
            {/* Surrounding 6-arm snowflakes */}
            {[
              { x: 10.5, y: 24, r: 4.3, op: 0.94 },
              { x: 53.5, y: 20.5, r: 4, op: 0.92 },
              { x: 12.5, y: 44.5, r: 3.5, op: 0.86 },
              { x: 52, y: 43, r: 4.4, op: 0.94 },
              { x: 20, y: 15, r: 2.6, op: 0.78 },
            ].map((f, i) => (
              <g
                key={i}
                transform={`translate(${f.x} ${f.y})`}
                stroke="#FFFFFF"
                strokeWidth={f.r > 4 ? '0.95' : '0.8'}
                strokeLinecap="round"
                fill="none"
                opacity={f.op}
              >
                <line x1="0" y1={-f.r} x2="0" y2={f.r} />
                <line x1={-f.r * 0.86} y1={-f.r * 0.5} x2={f.r * 0.86} y2={f.r * 0.5} />
                <line x1={-f.r * 0.86} y1={f.r * 0.5} x2={f.r * 0.86} y2={-f.r * 0.5} />
                <circle cx="0" cy="0" r={f.r * 0.18} fill="#E0F2FE" stroke="none" />
              </g>
            ))}
            <circle cx="23" cy="51.5" r="1.15" fill="#FFFFFF" opacity="0.82" />
            <circle cx="44" cy="14" r="1.05" fill="#F0F9FF" opacity="0.8" />
            <circle cx="7.5" cy="34.5" r="0.95" fill="#E0F2FE" opacity="0.72" />
            <circle cx="56.5" cy="32.5" r="1.05" fill="#FFFFFF" opacity="0.78" />
            {/* Drop shadow of distinct jagged ice-spire bolt */}
            <path
              d="M36 7.5L40 19L48.5 22L38.5 31L46 35.5L26 56L28.5 37.5L17 34.5L27.5 25L22.5 18.5L31.5 19Z"
              fill="#023047"
              opacity="0.46"
              transform="translate(1.2 1.8)"
            />
            {/* Sharp jagged crystalline ice-spire silhouette (pointed crystal apex + asymmetric side spurs) */}
            <path
              d="M36 7.5L40 19L48.5 22L38.5 31L46 35.5L26 56L28.5 37.5L17 34.5L27.5 25L22.5 18.5L31.5 19Z"
              fill="url(#bi-ice-body)"
              stroke="#FFFFFF"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            {/* Sculpted crystalline glacier facets splitting left light / right deep ice */}
            <polygon points="36,7.5 31.5,19 27.5,25 34.5,24.5" fill="#FFFFFF" opacity="0.94" />
            <polygon points="36,7.5 40,19 34.5,24.5" fill="#BAE6FD" opacity="0.85" />
            <polygon points="48.5,22 34.5,24.5 38.5,31" fill="url(#bi-ice-shade)" opacity="0.58" />
            <polygon points="17,34.5 27.5,25 34.5,24.5 28.5,37.5" fill="#E0F2FE" opacity="0.88" />
            <polygon points="28.5,37.5 34.5,24.5 38.5,31 26,56" fill="#0284C7" opacity="0.34" />
            <polygon points="46,35.5 38.5,31 26,56" fill="#FFFFFF" opacity="0.7" />
            {/* Crisp center ice-spine glint running from apex to tip */}
            <path d="M36 8.5L34.2 25L31.8 34.5L26.6 54" fill="none" stroke="#FFFFFF" strokeWidth="1.05" strokeLinecap="round" opacity="0.92" />
            {/* Soft snow caps perched on the jagged upper spurs */}
            <path d="M22.5 18.5Q27 16.4 31.5 19Q28 20.5 24 20.2Z" fill="#FFFFFF" opacity="0.95" />
            <path d="M40 19Q44.5 18.8 48.5 22Q44.5 22.8 40.5 21.5Z" fill="#FFFFFF" opacity="0.96" />
            <rect x="1.5" y="1.5" width="61" height="61" rx="12.5" fill="none" stroke="#BAE6FD" strokeOpacity="0.48" strokeWidth="1.2" />
          </>
        )}

        {iconId === 4 && (
          <>
            <defs>
              <linearGradient id="bi-neon-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#050711" />
                <stop offset="100%" stopColor="#120926" />
              </linearGradient>
              <radialGradient id="bi-neon-source" cx="24%" cy="79%" r="36%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
                <stop offset="40%" stopColor="#22D3EE" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#050711" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="bi-prism-glass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.5" />
                <stop offset="55%" stopColor="#C4B5FD" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.34" />
              </linearGradient>
              <linearGradient id="bi-prism-bolt" x1="0.1" y1="0.9" x2="0.85" y2="0.08">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="28%" stopColor="#818CF8" />
                <stop offset="56%" stopColor="#E879F9" />
                <stop offset="80%" stopColor="#F43F5E" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
              <filter id="bi-neon-halo" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <rect width="64" height="64" rx="14" fill="url(#bi-neon-bg)" />
            <rect width="64" height="64" rx="14" fill="url(#bi-neon-source)" />
            {/* Tiny incoming pure-white ray entering the small prism at the tail */}
            <line x1="2.5" y1="54.5" x2="11.2" y2="50.8" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.26" />
            <line x1="2.5" y1="54.5" x2="11.2" y2="50.8" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" />
            {/* Soft dispersed fan emerging right into the bolt tail */}
            <path d="M18.5 49.5L32 29L24 44Z" fill="#22D3EE" opacity="0.26" />
            <path d="M18.5 49.5L47 26L30 42Z" fill="#E879F9" opacity="0.22" />
            {/* Hero neon spectrum lightning bolt — dominant centerpiece */}
            <g filter="url(#bi-neon-halo)">
              <path
                d="M36.5 7.5H49.5L38 24.5H52.5L22 49.5L30 30H18.5Z"
                fill="url(#bi-prism-bolt)"
              />
            </g>
            {/* Sharp glowing neon tube highlight core along the bolt */}
            <path
              d="M36.5 7.5H49.5L38 24.5H52.5L22 49.5L30 30H18.5Z"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.62"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
            {/* Compact crystal triangular prism acting as the source at the bolt tail */}
            <polygon
              points="14.5,44.5 22.5,56.5 8.5,56.5"
              fill="url(#bi-prism-glass)"
              stroke="#F1F5F9"
              strokeOpacity="0.9"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            {/* Tiny refraction core line inside prism feeding the tail */}
            <line x1="11.5" y1="50.8" x2="20" y2="50" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.92" />
            <circle cx="21.5" cy="49.5" r="2.2" fill="#FFFFFF" opacity="0.72" />
            <rect x="1.2" y="1.2" width="61.6" height="61.6" rx="13" fill="none" stroke="url(#bi-prism-bolt)" strokeOpacity="0.34" strokeWidth="1.1" />
          </>
        )}
      </svg>
    </Tag>
  );
}

/** Generates a crisp SVG data URL for syncing the browser favicon to the active app icon. */
export function appIconFaviconUrl(iconId: AppIconId): string {
  if (iconId === 1) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#FACC15"/><path d="M27 11H50L44 26H35L38 35H27L29 44H20L21 53H15L14 40H23L21 31H31L28 22H24Z" fill="#292524"/><path d="M28.8 13.2H46.8L42.2 24H32.2L35.2 33H24.6L26.6 42H17.8L18 45.2H16.6L16.2 41.8H24.8L22.8 32.8H33L30 23.8H26.4Z" fill="#FDE047"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  if (iconId === 2) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1E1138"/><path d="M10 54L34 31" stroke="#9A542A" stroke-width="5.5" stroke-linecap="round"/><path d="M38 27L47.5 11.5L46.5 21.5L56.5 14L47 31.5L46.2 25.2Z" fill="#FDE047"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  if (iconId === 3) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#080E1C"/><stop offset="60%" stop-color="#0284C7"/><stop offset="100%" stop-color="#38BDF8"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="url(#fg)"/><path d="M36 7.5L40 19L48.5 22L38.5 31L46 35.5L26 56L28.5 37.5L17 34.5L27.5 25L22.5 18.5L31.5 19Z" fill="#F0F9FF" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  if (iconId === 4) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0.1" y1="0.9" x2="0.85" y2="0.08"><stop offset="0%" stop-color="#22D3EE"/><stop offset="55%" stop-color="#E879F9"/><stop offset="100%" stop-color="#FDE047"/></linearGradient></defs><rect width="64" height="64" rx="14" fill="#070812"/><path d="M36.5 7.5H49.5L38 24.5H52.5L22 49.5L30 30H18.5Z" fill="url(#g)"/><polygon points="14.5,44.5 22.5,56.5 8.5,56.5" fill="#FFFFFF" fill-opacity="0.3" stroke="#FFFFFF" stroke-width="1.2"/></svg>`;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#2563EB"/><path d="M24 10H45.5L36.5 27.5H47.5L23.5 54.5L28.5 33.5H17.5Z" fill="#FFFFFF"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
