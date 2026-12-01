import type { BrandConfig } from '@/data/schemas';

export function BrandCardMotif({
  brandId,
  accent
}: {
  brandId: BrandConfig['id'];
  accent: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width="110"
      height="72"
      viewBox="0 0 110 72"
      fill="none"
      className="pointer-events-none opacity-20"
    >
      {brandId === 'man-matters' && (
        <>
          <path
            d="M12 64 C28 18, 52 18, 68 64"
            stroke={accent}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M30 64 C46 24, 70 24, 86 64"
            stroke={accent}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M48 64 C64 30, 88 30, 102 64"
            stroke={accent}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </>
      )}
      {brandId === 'be-bodywise' && (
        <>
          <rect
            x="20"
            y="12"
            width="18"
            height="24"
            rx="8"
            fill={accent}
            transform="rotate(-12 20 12)"
          />
          <rect
            x="48"
            y="8"
            width="18"
            height="24"
            rx="8"
            fill={accent}
            transform="rotate(14 48 8)"
          />
          <rect
            x="72"
            y="24"
            width="18"
            height="24"
            rx="8"
            fill={accent}
            transform="rotate(32 72 24)"
          />
        </>
      )}
      {brandId === 'little-joys' && (
        <>
          <circle cx="32" cy="36" r="18" fill={accent} />
          <circle cx="66" cy="24" r="13" fill={accent} />
          <circle cx="84" cy="48" r="11" fill={accent} />
        </>
      )}
      {brandId === 'root-labs' && (
        <>
          <path
            d="M55 8 V48 M55 24 L32 46 M55 32 L78 52 M55 48 L42 66"
            stroke={accent}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
