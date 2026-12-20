import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

interface ThemeToggleButtonProps {
  variant?: 'header' | 'portal';
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  variant = 'header',
}) => {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';

  if (variant === 'portal') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={label}
        title={label}
        className="min-h-[40px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer shrink-0 bg-[#0B252E]/8 hover:bg-[#0B252E]/14 border border-[#0B252E]/12 text-[#0B252E] dark:bg-white/10 dark:hover:bg-white/18 dark:border-white/15 dark:text-white backdrop-blur-md"
      >
        {isDark ? (
          <>
            <Sun className="w-4 h-4 text-[#FDE047]" />
            <span className="hidden sm:inline">Claro</span>
          </>
        ) : (
          <>
            <Moon className="w-4 h-4 text-[#0B8E9A]" />
            <span className="hidden sm:inline">Oscuro</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className="min-h-[42px] px-2.5 sm:px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#0B252E]/80 hover:bg-[#F2F7F8] border border-[#0B252E]/10 transition-colors cursor-pointer shrink-0"
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 text-[#FDE047]" />
          <span className="hidden sm:inline">Claro</span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-[#0B8E9A]" />
          <span className="hidden sm:inline">Oscuro</span>
        </>
      )}
    </button>
  );
};
