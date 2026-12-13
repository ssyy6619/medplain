import type { PillVisual } from '../types/med'

interface PillIconProps {
  visual: PillVisual
  dose?: number
  size?: 'sm' | 'md' | 'lg'
  highContrast?: boolean
}

function SinglePillSvg({
  visual,
  isHalf,
  px,
  stroke,
}: {
  visual: PillVisual
  isHalf: boolean
  px: number
  stroke: string
}) {
  const { shape, colorPrimary, colorSecondary } = visual

  if (shape === 'capsule') {
    return (
      <svg
        width={px * 1.35}
        height={px}
        viewBox="0 0 54 40"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`cap-left-${colorPrimary.replace('#', '')}`}>
            <rect x="0" y="0" width="27" height="40" />
          </clipPath>
          <clipPath id={`cap-right-${colorPrimary.replace('#', '')}`}>
            <rect x="27" y="0" width="27" height="40" />
          </clipPath>
        </defs>
        <rect
          x="3"
          y="9"
          width="48"
          height="22"
          rx="11"
          fill={colorPrimary}
          clipPath={`url(#cap-left-${colorPrimary.replace('#', '')})`}
        />
        <rect
          x="3"
          y="9"
          width="48"
          height="22"
          rx="11"
          fill={colorSecondary ?? '#FFFFFF'}
          clipPath={`url(#cap-right-${colorPrimary.replace('#', '')})`}
        />
        <rect
          x="3"
          y="9"
          width="48"
          height="22"
          rx="11"
          stroke={stroke}
          strokeWidth="2.2"
        />
        <line x1="27" y1="9" x2="27" y2="31" stroke={stroke} strokeWidth="2" />
        <path
          d="M12 14.5 H23"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (shape === 'oval') {
    return (
      <svg
        width={px * 1.3}
        height={px}
        viewBox="0 0 52 40"
        fill="none"
        aria-hidden="true"
      >
        {isHalf ? (
          <>
            <path
              d="M26 10 H14 C8.477 10 4 14.477 4 20 C4 25.523 8.477 30 14 30 H26 L24 25 L27 20 L24.5 15 Z"
              fill={colorPrimary}
              stroke={stroke}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <>
            <rect
              x="4"
              y="10"
              width="44"
              height="20"
              rx="10"
              fill={colorPrimary}
              stroke={stroke}
              strokeWidth="2.2"
            />
            <path
              d="M14 15 H32"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    )
  }

  if (shape === 'sachet') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="6"
          y="4"
          width="28"
          height="32"
          rx="4"
          fill={colorSecondary ?? '#F8E7C8'}
          stroke={colorPrimary}
          strokeWidth="2.2"
        />
        <rect x="6" y="11" width="28" height="8" fill={colorPrimary} />
        <line
          x1="12"
          y1="26"
          x2="28"
          y2="26"
          stroke={colorPrimary}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (shape === 'vial') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="14"
          y="4"
          width="12"
          height="7"
          rx="2"
          fill={colorSecondary ?? '#D8B594'}
          stroke={stroke}
          strokeWidth="2"
        />
        <rect
          x="10"
          y="11"
          width="20"
          height="25"
          rx="5"
          fill={colorPrimary}
          stroke={stroke}
          strokeWidth="2.2"
        />
        <rect
          x="14"
          y="18"
          width="12"
          height="10"
          rx="1.5"
          fill="rgba(255,255,255,0.8)"
        />
      </svg>
    )
  }

  if (shape === 'drop-pill') {
    return (
      <svg
        width={px}
        height={px}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="14" cy="14" r="5" fill={colorPrimary} stroke={stroke} strokeWidth="1.5" />
        <circle cx="26" cy="15" r="5" fill={colorPrimary} stroke={stroke} strokeWidth="1.5" />
        <circle cx="19" cy="25" r="5" fill={colorPrimary} stroke={stroke} strokeWidth="1.5" />
        <circle cx="29" cy="26" r="4.5" fill={colorSecondary ?? colorPrimary} stroke={stroke} strokeWidth="1.5" />
      </svg>
    )
  }

  if (shape === 'softgel') {
    return (
      <svg
        width={px * 1.15}
        height={px}
        viewBox="0 0 46 40"
        fill="none"
        aria-hidden="true"
      >
        <ellipse
          cx="23"
          cy="20"
          rx="17"
          ry="11"
          fill={colorPrimary}
          stroke={stroke}
          strokeWidth="2.2"
        />
        <ellipse
          cx="18"
          cy="16"
          rx="6"
          ry="2.8"
          fill={colorSecondary ?? 'rgba(255,255,255,0.6)'}
        />
      </svg>
    )
  }

  // round & scored-round
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      {isHalf ? (
        <>
          <path
            d="M21 6 A14 14 0 0 0 21 34 L19 27 L22 20 L19.5 13 Z"
            fill={colorPrimary}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M25 14 L29 14 M25 20 L31 20 M25 26 L29 26"
            stroke="#C84B31"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="2 2"
          />
        </>
      ) : (
        <>
          <circle
            cx="20"
            cy="20"
            r="14"
            fill={colorPrimary}
            stroke={stroke}
            strokeWidth="2.2"
          />
          {shape === 'scored-round' && (
            <line
              x1="9"
              y1="20"
              x2="31"
              y2="20"
              stroke={colorSecondary ?? '#9BA8A2'}
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
          <path
            d="M13 13.5 A9 9 0 0 1 22 10.5"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  )
}

export function PillIcon({
  visual,
  dose = 1,
  size = 'md',
  highContrast = false,
}: PillIconProps) {
  const px = size === 'sm' ? 28 : size === 'lg' ? 48 : 36
  const stroke = highContrast ? '#FFD93D' : '#3E4F48'

  const wholeCount = Math.floor(dose)
  const hasHalf = dose % 1 !== 0
  const showSingleCount = wholeCount > 3

  return (
    <div
      className="inline-flex items-center gap-0.5 select-none shrink-0"
      title={`${visual.label}`}
    >
      {showSingleCount ? (
        <div className="relative inline-flex items-center">
          <SinglePillSvg visual={visual} isHalf={false} px={px} stroke={stroke} />
          <span
            className={`ml-1 font-extrabold tabular-nums ${
              size === 'lg' ? 'text-xl' : 'text-sm'
            } ${highContrast ? 'text-[#FFD93D]' : 'text-[#1F5B4D]'}`}
          >
            ×{dose}
          </span>
        </div>
      ) : (
        <>
          {Array.from({ length: wholeCount }).map((_, idx) => (
            <SinglePillSvg
              key={`w-${idx}`}
              visual={visual}
              isHalf={false}
              px={px}
              stroke={stroke}
            />
          ))}
          {hasHalf && (
            <SinglePillSvg visual={visual} isHalf={true} px={px} stroke={stroke} />
          )}
        </>
      )}
    </div>
  )
}
