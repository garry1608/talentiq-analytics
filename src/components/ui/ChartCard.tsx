import React from 'react';
import { Card } from './Card';
import { cn } from '../../lib/utils';

export function ChartCard({
  title,
  subtitle,
  action,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={cn('p-5 flex flex-col', className)}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="font-sans text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h3>
          {subtitle && <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className="flex-1 min-h-[240px]">{children}</div>
    </Card>
  );
}

export function ChartTooltip({ active, payload, label, formatter }: any) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-[5px] border border-line bg-surface px-3 py-2 shadow-popover text-xs">
      {label !== undefined && label !== '' && (
        <p className="font-medium text-ink mb-1.5 border-b border-line pb-1">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((entry: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-ink-2">
              <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ backgroundColor: entry.color || '#252628' }} />
              {entry.name}
            </span>
            <span className="font-semibold text-ink tabular-nums">
              {formatter ? formatter(entry.value, entry.name) : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
