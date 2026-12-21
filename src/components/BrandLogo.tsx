import { useState } from 'react';
import { GOLINE_BRAND } from '../data/rachGiaData';

export interface BrandLogoProps {
  variant?: 'emblem' | 'svg' | 'full';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  subtitle?: string;
  className?: string;
  glow?: boolean;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'h-8 w-8 rounded-lg',
  sm: 'h-10 w-10 rounded-xl',
  md: 'h-14 w-14 rounded-2xl',
  lg: 'h-24 w-24 rounded-2xl sm:h-28 sm:w-28',
  xl: 'h-56 w-56 rounded-3xl sm:h-64 sm:w-64',
};

const TEXT_SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'text-sm',
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

export function InlineGoLineSvg({ className = 'h-full w-full' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      fill="none"
      role="img"
      aria-label="GoLine Shipper"
      className={className}
    >
      <defs>
        <linearGradient id="brand-gl-stroke" x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#86FF2E" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
        <linearGradient id="brand-gl-bolt" x1="36" y1="24" x2="104" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#7CFF2B" />
          <stop offset="100%" stopColor="#39FF14" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="120"
        height="120"
        rx="28"
        fill="#040805"
        stroke="url(#brand-gl-stroke)"
        strokeWidth="5"
      />
      <path
        d="M18 52H36M14 64H30M20 76H34"
        stroke="#39FF14"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M88 41C81.8 34.4 73 30.5 63.2 30.5C44.4 30.5 29.5 45.4 29.5 64C29.5 82.6 44.4 97.5 63.2 97.5C80.8 97.5 94.8 84.5 96.5 67.6H66.5"
        stroke="url(#brand-gl-bolt)"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M77 56L93 67.5L77 79"
        stroke="#FFFFFF"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Reusable GoLine Shipper brand logo supporting:
 * - "emblem": Official high-res icon PNG with automatic inline SVG fallback on error.
 * - "svg": Pure inline vector mark (zero network dependencies).
 * - "full": Emblem + GoLine Shipper wordmark + optional subtitle.
 */
export function BrandLogo({
  variant = 'emblem',
  size = 'sm',
  subtitle,
  className = '',
  glow = false,
}: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const emblemBox = (
    <span
      onContextMenu={(e) => e.preventDefault()}
      className={`relative inline-flex shrink-0 overflow-hidden border border-brand/60 bg-[#040805] select-none ${
        SIZE_MAP[size]
      } ${glow ? 'cyber-glow' : ''}`}
    >
      {variant === 'svg' || imgFailed ? (
        <InlineGoLineSvg className="h-full w-full" />
      ) : (
        <img
          src={GOLINE_BRAND.logoSrc}
          alt="Logo GoLine Shipper"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  );

  if (variant !== 'full') {
    return <span className={`inline-flex items-center ${className}`}>{emblemBox}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {emblemBox}
      <span className="flex flex-col text-left leading-tight">
        <span className={`font-display font-bold tracking-wide text-brand ${TEXT_SIZE_MAP[size]}`}>
          {GOLINE_BRAND.name}
        </span>
        {subtitle && <span className="text-[11px] font-medium text-muted">{subtitle}</span>}
      </span>
    </span>
  );
}
