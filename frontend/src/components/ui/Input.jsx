import { forwardRef } from 'react';
import { clsx } from 'clsx';

const Input = forwardRef(function Input(
  {
    label,
    error,
    hint,
    icon: Icon,
    rightElement,
    className = '',
    ...props
  },
  ref
) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
          {label}
        </label>
      )}
      <div className="relative group">
        {Icon && (
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none transition-colors duration-200 group-focus-within:text-accent">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          ref={ref}
          className={clsx(
            'w-full bg-bg-elevated text-text-primary placeholder-text-muted',
            'rounded-xl px-4 py-3 text-sm',
            'border transition-all duration-200',
            'focus:outline-none',
            Icon && 'pl-10',
            rightElement && 'pr-10',
            error
              ? [
                  'border-rose/50 bg-rose-muted/30',
                  'focus:border-rose focus:ring-2 focus:ring-rose/20',
                ].join(' ')
              : [
                  'border-border-default',
                  'focus:border-border-focus focus:ring-2 focus:ring-accent/15',
                  'hover:border-border-strong',
                ].join(' '),
            className
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p className="mt-2 text-xs text-rose flex items-center gap-1">
          <span className="inline-block w-1 h-1 rounded-full bg-rose shrink-0" />
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="mt-2 text-xs text-text-muted">{hint}</p>
      )}
    </div>
  );
});

export default Input;
