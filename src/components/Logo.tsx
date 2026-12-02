/** TableTap mark: a serving cloche with QR pixels, on a paprika tile. */
export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={`flex-none ${className}`} role="img" aria-label="TableTap">
      <rect width="100" height="100" rx="24" fill="#D7263D" />
      <circle cx="50" cy="25" r="5" fill="#fff" />
      <path d="M21 66a29 29 0 0 1 58 0z" fill="#fff" />
      <rect x="16" y="70" width="68" height="8" rx="4" fill="#fff" />
      <g fill="#D7263D">
        <rect x="37" y="44" width="7" height="7" rx="1.2" />
        <rect x="51" y="44" width="7" height="7" rx="1.2" />
        <rect x="44" y="51" width="7" height="7" rx="1.2" />
        <rect x="58" y="51" width="7" height="7" rx="1.2" />
        <rect x="37" y="58" width="7" height="6" rx="1.2" />
        <rect x="51" y="58" width="7" height="6" rx="1.2" />
      </g>
    </svg>
  );
}
