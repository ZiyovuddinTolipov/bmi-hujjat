import { clsx } from 'clsx';

export function ProgressBar({ value, max = 100, className = '', showLabel = false, color = 'accent' }) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const getGradient = () => {
    if (color === 'auto') {
      if (percentage >= 90) return 'linear-gradient(90deg, #f43f5e, #e11d48)';
      if (percentage >= 70) return 'linear-gradient(90deg, #f59e0b, #d97706)';
      return 'linear-gradient(90deg, #6366f1, #8b5cf6)';
    }
    const gradients = {
      accent:  'linear-gradient(90deg, #6366f1, #8b5cf6)',
      success: 'linear-gradient(90deg, #10b981, #059669)',
      warning: 'linear-gradient(90deg, #f59e0b, #d97706)',
      danger:  'linear-gradient(90deg, #f43f5e, #e11d48)',
    };
    return gradients[color] || gradients.accent;
  };

  return (
    <div className={clsx('w-full', className)}>
      <div className="w-full bg-border-subtle rounded-full h-1.5 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${percentage}%`, background: getGradient() }}
        />
      </div>
      {showLabel && (
        <p className="mt-1 text-xs text-text-muted text-right">{percentage.toFixed(1)}%</p>
      )}
    </div>
  );
}

export default ProgressBar;
