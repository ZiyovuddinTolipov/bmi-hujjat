import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { clsx } from 'clsx';

// Track whether the pointer went down on the overlay itself so that a click
// which started inside the modal (e.g. the button that opened it) but whose
// mouseup lands on the overlay does NOT close the modal.
function useOverlayClickGuard(overlayRef, onClose) {
  const mouseDownOnOverlay = useRef(false);

  const handleMouseDown = (e) => {
    mouseDownOnOverlay.current = e.target === overlayRef.current;
  };

  const handleClick = (e) => {
    if (mouseDownOnOverlay.current && e.target === overlayRef.current) {
      onClose();
    }
    mouseDownOnOverlay.current = false;
  };

  return { handleMouseDown, handleClick };
}

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
};

export function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  const overlayRef = useRef(null);
  const { handleMouseDown, handleClick } = useOverlayClickGuard(overlayRef, onClose);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" />

      {/* Modal */}
      <div
        className={clsx(
          'relative w-full rounded-2xl shadow-modal animate-slide-up overflow-hidden',
          'bg-bg-elevated border border-border-subtle',
          sizes[size] || sizes.md
        )}
      >
        {/* Gradient top border */}
        <div
          className="absolute top-0 left-0 right-0 h-px"
          style={{ background: 'linear-gradient(90deg, transparent 0%, #6366f1 40%, #8b5cf6 60%, transparent 100%)' }}
        />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5">
          <h2 className="text-base font-semibold text-text-primary">{title}</h2>
          <button
            onClick={onClose}
            className={clsx(
              'p-1.5 rounded-lg text-text-muted',
              'hover:text-text-primary hover:bg-white/[0.06]',
              'transition-all duration-150',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
            )}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Divider */}
        <div className="h-px bg-border-subtle mx-6" />

        {/* Content */}
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export default Modal;
