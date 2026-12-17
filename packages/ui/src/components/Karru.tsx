export type KarruPose =
  | 'waving'
  | 'waiting'
  | 'printing'
  | 'riding-scooter'
  | 'celebrating'
  | 'confused';

export interface KarruProps {
  pose: KarruPose;
  size?: number;
  label?: string;
}

/**
 * Karru — PrintKarr's original mascot (Master Prompt §4):
 * A folded A4 sheet with a small expressive face and a cobalt (#2440E6) folded corner.
 * Pure SVG with crisp Ink (#14161F) strokes, Paper (#FFFFFF) body, Mist (#F3F4F8) depth.
 */
export function Karru({ pose, size = 96, label }: KarruProps) {
  const height = Math.round(size * 0.92);

  if (pose === 'riding-scooter') {
    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 120 110"
        fill="none"
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        style={{ flexShrink: 0, display: 'block' }}
      >
        {/* Motion road lines */}
        <line x1="12" y1="96" x2="34" y2="96" stroke="#D9DCE5" strokeWidth="2.5" strokeLinecap="round" className="pk-anim-road" />
        <line x1="48" y1="96" x2="108" y2="96" stroke="#D9DCE5" strokeWidth="2.5" strokeLinecap="round" />

        <g className="pk-anim-scooter">
          {/* Scooter wheels */}
          <circle cx="34" cy="86" r="9" fill="#14161F" />
          <circle cx="34" cy="86" r="3.5" fill="#FFFFFF" />
          <circle cx="84" cy="86" r="9" fill="#14161F" />
          <circle cx="84" cy="86" r="3.5" fill="#FFFFFF" />

          {/* Scooter chassis */}
          <path d="M26 78 H68 L77 56 H86" stroke="#2440E6" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="20" y="64" width="22" height="14" rx="3" fill="#FFE14D" stroke="#14161F" strokeWidth="2" />
          <line x1="25" y1="69" x2="37" y2="69" stroke="#14161F" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="25" y1="73" x2="34" y2="73" stroke="#14161F" strokeWidth="1.5" strokeLinecap="round" />

          {/* Karru seated & steering */}
          <path d="M44 26 H66 L76 36 V68 H44 V26 Z" fill="#FFFFFF" stroke="#14161F" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Cobalt folded corner */}
          <path d="M66 26 V36 H76 Z" fill="#2440E6" stroke="#14161F" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Small cobalt helmet visor */}
          <path d="M45 26 C47 17, 67 17, 70 26 Z" fill="#2440E6" stroke="#14161F" strokeWidth="2" />
          {/* Face */}
          <circle cx="54" cy="45" r="2.2" fill="#14161F" />
          <circle cx="65" cy="45" r="2.2" fill="#14161F" />
          <path d="M56 52 Q60 56 64 52" stroke="#14161F" strokeWidth="2" strokeLinecap="round" />
          {/* Arm on handlebar */}
          <path d="M72 52 L80 56" stroke="#14161F" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (pose === 'printing') {
    return (
      <svg
        width={size}
        height={height}
        viewBox="0 0 120 110"
        fill="none"
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        style={{ flexShrink: 0, display: 'block' }}
      >
        {/* Top sheet feeding in */}
        <g className="pk-anim-feed">
          <rect x="38" y="8" width="44" height="32" rx="3" fill="#FFFFFF" stroke="#14161F" strokeWidth="2" />
          <path d="M72 8 V18 H82 Z" fill="#2440E6" stroke="#14161F" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="45" y1="22" x2="66" y2="22" stroke="#D9DCE5" strokeWidth="2" strokeLinecap="round" />
          <line x1="45" y1="29" x2="72" y2="29" stroke="#D9DCE5" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Printer body */}
        <rect x="18" y="38" width="84" height="36" rx="8" fill="#F3F4F8" stroke="#14161F" strokeWidth="2.2" />
        <rect x="28" y="45" width="64" height="5" rx="2.5" fill="#14161F" />
        <circle cx="90" cy="56" r="3.5" fill="#0B7A44" />
        <circle cx="80" cy="56" r="2.5" fill="#2440E6" />

        {/* Karru emerging crisp from output tray */}
        <path d="M36 62 H84 V98 H36 V62 Z" fill="#FFFFFF" stroke="#14161F" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M74 62 V72 H84 Z" fill="#2440E6" stroke="#14161F" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="52" cy="79" r="2.2" fill="#14161F" />
        <circle cx="68" cy="79" r="2.2" fill="#14161F" />
        <path d="M56 86 Q60 90 64 86" stroke="#14161F" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // Core upright A4 Karru sheet used for waving, waiting, celebrating, confused
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 120 110"
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ flexShrink: 0, display: 'block' }}
    >
      {/* Subtle ground shadow */}
      <ellipse cx="60" cy="100" rx="28" ry="4" fill="#EAEDF4" />

      <g className={pose === 'waiting' ? 'pk-anim-float' : undefined}>
        {/* Celebrating confetti accents (geometric print dots, zero emoji) */}
        {pose === 'celebrating' && (
          <>
            <rect x="18" y="18" width="7" height="7" rx="1.5" fill="#FFE14D" transform="rotate(-15 18 18)" />
            <circle cx="98" cy="22" r="4" fill="#2440E6" />
            <rect x="96" y="48" width="6" height="6" rx="1.5" fill="#0B7A44" transform="rotate(20 96 48)" />
            <circle cx="22" cy="52" r="3.5" fill="#2440E6" />
          </>
        )}

        {/* Confused question mark */}
        {pose === 'confused' && (
          <text x="90" y="30" fill="#2440E6" fontSize="20" fontWeight="700" fontFamily="Bricolage Grotesque, sans-serif">
            ?
          </text>
        )}

        {/* Left arm */}
        {pose === 'celebrating' ? (
          <path d="M32 58 Q20 44 24 34" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" />
        ) : pose === 'waiting' ? (
          <path d="M32 62 Q22 68 30 76" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" />
        ) : (
          <path d="M32 62 Q22 68 25 76" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" />
        )}

        {/* Right arm */}
        {pose === 'waving' ? (
          <path d="M88 58 Q102 44 98 32" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" className="pk-anim-wave" />
        ) : pose === 'celebrating' ? (
          <path d="M88 58 Q100 44 96 34" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" />
        ) : (
          <path d="M88 62 Q98 68 94 76" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" />
        )}

        {/* Folded A4 Sheet Body */}
        <g transform={pose === 'confused' ? 'rotate(-4 60 56)' : undefined}>
          <path
            d="M32 16 H72 L88 32 V92 H32 V16 Z"
            fill="#FFFFFF"
            stroke="#14161F"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Subtle paper inner rule line */}
          <line x1="40" y1="80" x2="78" y2="80" stroke="#F3F4F8" strokeWidth="3" strokeLinecap="round" />

          {/* Signature Cobalt Folded Corner */}
          <path
            d="M72 16 V32 H88 Z"
            fill="#2440E6"
            stroke="#14161F"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Eyes & Expression */}
          {pose === 'celebrating' ? (
            <>
              <path d="M46 52 Q50 47 54 52" stroke="#14161F" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M66 52 Q70 47 74 52" stroke="#14161F" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M53 60 Q60 68 67 60" stroke="#14161F" strokeWidth="2.2" strokeLinecap="round" fill="#FFE14D" />
            </>
          ) : pose === 'confused' ? (
            <>
              <circle cx="50" cy="52" r="2.6" fill="#14161F" />
              <circle cx="70" cy="50" r="2.6" fill="#14161F" />
              <path d="M65 44 L75 43" stroke="#14161F" strokeWidth="2" strokeLinecap="round" />
              <path d="M55 64 Q60 60 65 64" stroke="#14161F" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="50" cy="52" r="2.6" fill="#14161F" />
              <circle cx="70" cy="52" r="2.6" fill="#14161F" />
              {pose === 'waiting' ? (
                <path d="M55 62 Q60 64 65 62" stroke="#14161F" strokeWidth="2.1" strokeLinecap="round" />
              ) : (
                <path d="M54 61 Q60 67 66 61" stroke="#14161F" strokeWidth="2.2" strokeLinecap="round" />
              )}
            </>
          )}

          {/* Small blank sheet held by Karru in waiting / empty-cart pose */}
          {pose === 'waiting' && (
            <rect x="44" y="69" width="32" height="20" rx="2.5" fill="#F3F4F8" stroke="#14161F" strokeWidth="1.8" />
          )}
        </g>

        {/* Little feet */}
        <line x1="48" y1="92" x2="48" y2="98" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="72" y1="92" x2="72" y2="98" stroke="#14161F" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
