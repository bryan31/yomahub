import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { currentTheme, followSystemTheme, switchTheme, Theme } from '../lib/theme';

/** Sun / moon button. The new theme spreads out from the button itself. */
const ThemeToggle: React.FC = () => {
  const [theme, setTheme] = useState<Theme>(() => currentTheme());

  useEffect(() => followSystemTheme(setTheme), []);

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    switchTheme(next, r.left + r.width / 2, r.top + r.height / 2, () => setTheme(next));
  };

  const label = theme === 'dark' ? '切换到浅色模式' : '切换到深色模式';

  return (
    <button type="button" className="nav-icon theme-toggle" onClick={onClick} aria-label={label} title={label}>
      <Sun size={18} className="theme-sun" aria-hidden="true" />
      <Moon size={18} className="theme-moon" aria-hidden="true" />
    </button>
  );
};

export default ThemeToggle;
