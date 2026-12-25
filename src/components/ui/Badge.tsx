import React from 'react';
import { cn } from '../../lib/utils';

type BadgeTone = 'neutral' | 'sage' | 'warning' | 'danger' | 'charcoal';

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    neutral: 'bg-surface-2 text-ink-2 border-line',
    sage: 'bg-[#83BD99]/15 text-accent-text border-[#83BD99]/40',
    warning: 'bg-[#A97A3F]/10 text-warning border-[#A97A3F]/30',
    danger: 'bg-[#B96F59]/10 text-danger border-[#B96F59]/30',
    charcoal: 'bg-[#252628] text-[#F6F5F0] border-[#252628] dark:bg-[#F6F5F0] dark:text-[#1C1D1F]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-[4px] border px-2 py-0.5 text-[11px] font-medium leading-tight whitespace-nowrap',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function stageTone(stage?: string): BadgeTone {
  switch (stage) {
    case 'Hired':
    case 'Active':
    case 'Open':
    case 'Completed':
    case 'Healthy':
    case 'Low Risk':
      return 'sage';
    case 'Offer':
    case 'Screening':
    case 'Interview':
    case 'Interviewing':
    case 'Paused':
    case 'Tight':
    case 'Moderate':
    case 'Partial':
      return 'warning';
    case 'Rejected':
    case 'Critical':
    case 'At Risk':
    case 'Failed':
      return 'danger';
    default:
      return 'neutral';
  }
}
