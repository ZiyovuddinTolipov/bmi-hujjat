import { Sun, Moon, Monitor } from 'lucide-react';
import { clsx } from 'clsx';
import { useTheme } from '../hooks/useTheme';

const OPTIONS = [
  { key: 'light',  icon: Sun,     title: 'Yorug\' rejim' },
  { key: 'system', icon: Monitor, title: 'Tizim rejimi' },
  { key: 'dark',   icon: Moon,    title: 'Qorong\'u rejim' },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex items-center gap-0.5 p-1 rounded-xl"
      style={{ background: 'var(--bg-overlay)', border: '1px solid var(--border-subtle)' }}>
      {OPTIONS.map(({ key, icon: Icon, title }) => (
        <button
          key={key}
          onClick={() => setTheme(key)}
          title={title}
          className={clsx(
            'w-7 h-7 flex items-center justify-center rounded-lg transition-all duration-150',
            theme === key
              ? 'bg-accent text-white'
              : 'text-text-muted hover:text-text-secondary hover:bg-white/[0.06]'
          )}
        >
          <Icon className="w-3.5 h-3.5" />
        </button>
      ))}
    </div>
  );
}

export default ThemeToggle;
