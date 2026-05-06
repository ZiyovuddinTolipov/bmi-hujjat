import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

const variants = {
  primary: [
    'bg-gradient-accent text-white shadow-glow-accent-sm',
    'hover:opacity-90 hover:shadow-glow-accent',
    'active:scale-95 active:opacity-80',
    'border border-transparent',
  ].join(' '),

  secondary: [
    'glass text-text-primary',
    'hover:bg-white/[0.06] hover:border-border-default',
    'active:scale-95',
    'border border-border-subtle',
  ].join(' '),

  ghost: [
    'bg-transparent text-text-secondary',
    'hover:text-text-primary hover:bg-white/[0.04]',
    'active:scale-95',
    'border border-transparent',
  ].join(' '),

  danger: [
    'bg-rose-muted text-rose border border-rose/20',
    'hover:bg-rose/20 hover:border-rose/40',
    'active:scale-95',
  ].join(' '),

  outline: [
    'bg-transparent text-accent border border-accent/40',
    'hover:border-accent hover:bg-accent-muted',
    'active:scale-95',
  ].join(' '),
};

const sizes = {
  sm:   'px-3 py-1.5 text-xs rounded-md gap-1.5',
  md:   'px-4 py-2.5 text-sm rounded-lg gap-2',
  lg:   'px-6 py-3 text-sm rounded-xl gap-2',
  icon: 'p-2.5 rounded-lg',
};

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    isLoading = false,
    disabled = false,
    className = '',
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      className={clsx(
        'inline-flex items-center justify-center font-medium',
        'transition-all duration-200',
        'focus:outline-none focus-visible:glow-ring',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none',
        'select-none',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : null}
      {children}
    </button>
  );
});

export default Button;
