import { Moon, Sun } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  lightLabel: string;
  darkLabel: string;
  showLabel?: boolean;
}

export function ThemeToggle({
  theme,
  onToggle,
  lightLabel,
  darkLabel,
  showLabel = false,
}: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? lightLabel : darkLabel}
      onClick={onToggle}
      className="inline-flex items-center gap-2.5 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E1306C] rounded-full shrink-0"
    >
      {showLabel && (
        <span className="text-xs font-medium text-[#5C6472] dark:text-[#9CA3B2] group-hover:text-[#111216] dark:group-hover:text-white transition-colors whitespace-nowrap">
          {isDark ? darkLabel : lightLabel}
        </span>
      )}
      <span
        className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors ${
          isDark
            ? 'bg-[#1E222D] border-[#343A4B]'
            : 'bg-[#E9EBF0] border-[#D7DBE4]'
        }`}
      >
        <Sun className="absolute left-1.5 w-3.5 h-3.5 text-[#F58529] pointer-events-none" />
        <Moon className="absolute right-1.5 w-3.5 h-3.5 text-[#8134AF] pointer-events-none" />
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white dark:bg-[#0B0C10] shadow-xs transition-transform duration-200 ease-out ${
            isDark ? 'translate-x-[23px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}
