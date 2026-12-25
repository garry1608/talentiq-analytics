import React from 'react';
import { cn } from '../lib/utils';

interface BrandProps {
  variant?: 'light' | 'dark' | 'auto';
  size?: 'sm' | 'md' | 'lg';
  showDescriptor?: boolean;
  className?: string;
}

export function BrandMark({ className, light = false }: { className?: string; light?: boolean }) {
  const stroke = light ? '#F6F5F0' : 'currentColor';
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={cn('w-6 h-6 shrink-0', className)}
      aria-hidden="true"
    >
      <rect x="2.5" y="2.5" width="23" height="23" rx="5" stroke={stroke} strokeWidth="1.25" strokeOpacity="0.45" />
      <path d="M8 19L13.5 13.5L17 16.5L21 9.5" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="8" cy="19" r="1.6" fill={stroke} />
      <circle cx="13.5" cy="13.5" r="1.6" fill="#83BD99" />
      <circle cx="17" cy="16.5" r="1.5" fill={stroke} />
      <circle cx="21" cy="9.5" r="2" fill="#83BD99" />
    </svg>
  );
}

export function BrandWordmark({ variant = 'auto', size = 'md', showDescriptor = false, className }: BrandProps) {
  const textColor =
    variant === 'light'
      ? 'text-[#F6F5F0]'
      : variant === 'dark'
      ? 'text-[#252628]'
      : 'text-ink';
  const sizeClass =
    size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-[26px]';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <BrandMark light={variant === 'light'} className={size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6'} />
      <div className="leading-none">
        <span className={cn('font-serif font-semibold tracking-[-0.02em]', sizeClass, textColor)}>
          TalentIQ<span className="text-[#83BD99]">.</span>
        </span>
        {showDescriptor && (
          <p className={cn('font-sans text-[10px] uppercase tracking-[0.14em] mt-1', variant === 'light' ? 'text-[#C0C0B9]' : 'text-ink-muted')}>
            Recruitment &amp; Workforce Intelligence
          </p>
        )}
      </div>
    </div>
  );
}
