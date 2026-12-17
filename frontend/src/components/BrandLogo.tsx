import { useId } from 'react';
import { cn } from '@/lib/format';

export const BRAND_NAME = 'TriLedger';
export const BRAND_TAGLINE = '3-Source TDS Engine';

export function BrandLogo({
  size = 36,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId();
  const goldId = `${uid}-gold`;
  const indigoId = `${uid}-indigo`;
  const tealId = `${uid}-teal`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#0F1426" />
      <rect
        x="1.25"
        y="1.25"
        width="61.5"
        height="61.5"
        rx="14.75"
        stroke="#D4A24C"
        strokeOpacity="0.32"
        strokeWidth="1.5"
      />
      <path d="M13 21.5L17.2 14.5H41L36.8 21.5H24.6L32.8 35.8L28.6 43L13 21.5Z" fill={`url(#${goldId})`} />
      <path d="M21 14.5H46.8L51 21.5L38.2 43.8L34 36.6L42.2 21.5H25.2L21 14.5Z" fill={`url(#${indigoId})`} />
      <path d="M51 21.5L35.4 49.5H27.2L19.4 35.8L23.6 28.6L31.3 42.2L44.2 19.6L51 21.5Z" fill={`url(#${tealId})`} />
      <defs>
        <linearGradient id={goldId} x1="13" y1="14.5" x2="36" y2="43" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2C86B" />
          <stop offset="1" stopColor="#B8862F" />
        </linearGradient>
        <linearGradient id={indigoId} x1="21" y1="14.5" x2="49" y2="41" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8098F9" />
          <stop offset="1" stopColor="#444CE7" />
        </linearGradient>
        <linearGradient id={tealId} x1="21" y1="30" x2="48" y2="49" gradientUnits="userSpaceOnUse">
          <stop stopColor="#2DD4BF" />
          <stop offset="1" stopColor="#0E7490" />
        </linearGradient>
      </defs>
    </svg>
  );
}
