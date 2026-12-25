import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent' | 'ivory' | 'ghostLight';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-[#252628] text-[#F6F5F0] border border-[#252628] hover:bg-[#35373a] dark:bg-[#F6F5F0] dark:text-[#1C1D1F] dark:border-[#F6F5F0] dark:hover:bg-[#E4E3DC]',
    secondary:
      'bg-surface text-ink border border-line hover:bg-surface-2 hover:border-ink-muted',
    ghost:
      'bg-transparent text-ink-2 border border-transparent hover:bg-surface-2 hover:text-ink',
    danger:
      'bg-transparent text-danger border border-danger/40 hover:bg-danger/10',
    accent:
      'bg-[#83BD99] text-[#1C1D1F] border border-[#83BD99] hover:bg-[#73AD89]',
    ivory:
      'bg-[#F6F5F0] text-[#252628] border border-[#F6F5F0] hover:bg-[#E7E5DC]',
    ghostLight:
      'bg-transparent text-[#F6F5F0] border border-[#F6F5F0]/35 hover:bg-[#F6F5F0]/12 hover:text-[#F6F5F0]',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-9 px-4 text-sm gap-2',
    lg: 'h-11 px-6 text-sm gap-2',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-[5px] font-medium transition-colors duration-150 whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none select-none',
        variants[variant],
        sizes[size],
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
      {children}
    </button>
  );
}
