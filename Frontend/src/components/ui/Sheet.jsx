import React, { createContext, useContext, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const SheetContext = createContext({
  open: false,
  onOpenChange: () => {},
});

export function Sheet({ children, open, onOpenChange }) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onOpenChange?.(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onOpenChange]);

  return (
    <SheetContext.Provider value={{ open, onOpenChange }}>
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            aria-hidden={!open}
            onClick={() => onOpenChange?.(false)}
            className={`fixed inset-0 z-[190] bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300 ease-out ${
              open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          />,
          document.body
        )}
      {children}
    </SheetContext.Provider>
  );
}

export function SheetTrigger({ children, asChild, ...props }) {
  if (asChild) {
    return React.cloneElement(children, props);
  }
  return (
    <button type="button" {...props}>
      {children}
    </button>
  );
}

export function SheetContent({ children, side = 'right', className = '', open: openProp, ...props }) {
  const ctx = useContext(SheetContext);
  const isOpen = openProp !== undefined ? openProp : ctx.open;

  if (typeof document === 'undefined') return null;

  const slideClosedClass = side === 'left' ? '-translate-x-full' : 'translate-x-full';
  const sidePosClass =
    side === 'left'
      ? 'left-0 top-0 h-[100dvh] border-r border-slate-200/80'
      : 'right-0 top-0 h-[100dvh] border-l border-slate-200/80';

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
      className={`fixed z-[200] bg-white shadow-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${sidePosClass} ${
        isOpen
          ? 'translate-x-0 opacity-100 pointer-events-auto visible'
          : `${slideClosedClass} opacity-0 pointer-events-none invisible`
      } ${className}`}
      {...props}
    >
      {children}
    </div>,
    document.body
  );
}

export function SheetHeader({ children, className = '', ...props }) {
  const layoutClass = className.includes('flex-row')
    ? 'flex flex-row items-center'
    : 'flex flex-col space-y-2';

  return (
    <div className={`${layoutClass} ${className}`} {...props}>
      {children}
    </div>
  );
}

export function SheetTitle({ children, asChild, ...props }) {
  if (asChild) {
    return React.cloneElement(children, props);
  }
  return (
    <h2 className="text-lg font-semibold" {...props}>
      {children}
    </h2>
  );
}

export function SheetClose({ children, asChild, className = '', ...props }) {
  const { onOpenChange } = useContext(SheetContext);

  if (asChild) {
    return React.cloneElement(children, {
      ...props,
      onClick: (e) => {
        children.props?.onClick?.(e);
        onOpenChange?.(false);
      },
    });
  }

  return (
    <button
      type="button"
      onClick={() => onOpenChange?.(false)}
      className={`rounded-xl p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors ${className}`}
      {...props}
    >
      {children || <X className="h-5 w-5" />}
    </button>
  );
}
