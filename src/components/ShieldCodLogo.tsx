interface ShieldCodLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 28,
  md: 34,
  lg: 42,
};

export function ShieldCodLogo({
  size = 'md',
  showWordmark = false,
  className = '',
}: ShieldCodLogoProps) {
  const px = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Architectural Obsidian Shield Base */}
        <path
          d="M20 3L34 8.2V19.6C34 27.9 28.05 34.95 20 37.5C11.95 34.95 6 27.9 6 19.6V8.2L20 3Z"
          fill="#0F172A"
        />
        {/* Inner Precision Bevel */}
        <path
          d="M20 5.6L31.4 9.85V19.5C31.4 26.45 26.55 32.35 20 34.65C13.45 32.35 8.6 26.45 8.6 19.5V9.85L20 5.6Z"
          stroke="#334155"
          strokeWidth="1.2"
        />
        {/* Isometric Parcel Cube Top & Center Seam */}
        <path
          d="M20 11.2L26.8 14.9V22.4L20 26.1L13.2 22.4V14.9L20 11.2Z"
          stroke="#F8FAFC"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M13.6 15.1L20 18.6L26.4 15.1M20 18.6V25.9"
          stroke="#94A3B8"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Emerald Verification Seal */}
        <circle cx="29.5" cy="29.5" r="7.5" fill="#10B981" stroke="#FFFFFF" strokeWidth="2" />
        <path
          d="M26.5 29.6L28.6 31.7L32.7 27.6"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Shield<span className="text-emerald-700">COD</span>
        </span>
      )}
    </span>
  );
}
