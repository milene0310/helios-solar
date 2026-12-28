interface HeliosLogoProps {
  size?: number;
  showWordmark?: boolean;
  inverted?: boolean;
}

export function HeliosLogo({
  size = 26,
  showWordmark = true,
  inverted = false,
}: HeliosLogoProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M6.5 20.5a9.5 9.5 0 0 1 19 0" fill="#f59e0b" />
        <path
          d="M16 4.5v3M8.2 8.2l2.1 2.1M23.8 8.2l-2.1 2.1"
          stroke={inverted ? '#fbbf24' : '#d97706'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="4"
          y="21.5"
          width="24"
          height="2.4"
          rx="1.2"
          fill={inverted ? '#ffffff' : '#0f172a'}
        />
        <rect
          x="7.5"
          y="25.8"
          width="17"
          height="2"
          rx="1"
          fill={inverted ? '#94a3b8' : '#0284c7'}
        />
      </svg>
      {showWordmark && (
        <span
          className={`font-display text-lg font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-graphite'
          }`}
        >
          Helios Solar
        </span>
      )}
    </span>
  );
}