interface BrandMarkProps {
  size?: 'sm' | 'md';
}

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  const dimension = size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-8 h-8 rounded-[9px]';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-[18px] h-[18px]';

  return (
    <span
      aria-hidden="true"
      className={`${dimension} brand-gradient inline-flex items-center justify-center shrink-0 shadow-xs`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={`${iconSize} text-white`}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 4v10" />
        <path d="m7.5 10.5 4.5 4.5 4.5-4.5" />
        <path d="M5 19h14" />
      </svg>
    </span>
  );
}
