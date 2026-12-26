import type { AppLocale } from '../../shared/types.ts';

interface FlagIconProps {
  locale: AppLocale;
  className?: string;
}

export function FlagIcon({ locale, className = 'w-5 h-3.5' }: FlagIconProps) {
  if (locale === 'pt-BR') {
    return (
      <svg
        viewBox="0 0 28 20"
        className={`${className} rounded-[3px] shrink-0 block shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
        aria-hidden="true"
      >
        <rect width="28" height="20" fill="#009B3A" />
        <polygon points="14,2.2 25,10 14,17.8 3,10" fill="#FEDF00" />
        <circle cx="14" cy="10" r="4.2" fill="#002776" />
        <path
          d="M10 9.4c2.3-1 5.6-.7 8 1"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (locale === 'en') {
    return (
      <svg
        viewBox="0 0 28 20"
        className={`${className} rounded-[3px] shrink-0 block shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
        aria-hidden="true"
      >
        <rect width="28" height="20" fill="#FFFFFF" />
        <rect y="0" width="28" height="2" fill="#B22234" />
        <rect y="4" width="28" height="2" fill="#B22234" />
        <rect y="8" width="28" height="2" fill="#B22234" />
        <rect y="12" width="28" height="2" fill="#B22234" />
        <rect y="16" width="28" height="2" fill="#B22234" />
        <rect y="18" width="28" height="2" fill="#B22234" />
        <rect width="12.5" height="10" fill="#3C3B6E" />
        <g fill="#FFFFFF">
          <circle cx="2.5" cy="2.3" r="0.65" />
          <circle cx="5.2" cy="2.3" r="0.65" />
          <circle cx="7.9" cy="2.3" r="0.65" />
          <circle cx="10.4" cy="2.3" r="0.65" />
          <circle cx="3.8" cy="4.9" r="0.65" />
          <circle cx="6.5" cy="4.9" r="0.65" />
          <circle cx="9.2" cy="4.9" r="0.65" />
          <circle cx="2.5" cy="7.5" r="0.65" />
          <circle cx="5.2" cy="7.5" r="0.65" />
          <circle cx="7.9" cy="7.5" r="0.65" />
          <circle cx="10.4" cy="7.5" r="0.65" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 28 20"
      className={`${className} rounded-[3px] shrink-0 block shadow-[0_0_0_1px_rgba(0,0,0,0.08)]`}
      aria-hidden="true"
    >
      <rect width="28" height="20" fill="#AA151B" />
      <rect y="5" width="28" height="10" fill="#F1BF00" />
      <rect x="6.5" y="7.5" width="3.2" height="5" rx="1" fill="#AA151B" opacity="0.85" />
      <rect x="7.1" y="8.2" width="2" height="2" rx="0.4" fill="#F1BF00" />
    </svg>
  );
}
