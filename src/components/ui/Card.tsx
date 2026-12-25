import React from 'react';
import { cn } from '../../lib/utils';

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-[6px] border border-line bg-surface shadow-subtle', className)}
      {...props}
    >
      {children}
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  trend?: string;
  trendPositive?: boolean;
  icon?: React.ReactNode;
  sparkData?: number[];
}

export function KpiCard({ label, value, sublabel, trend, trendPositive = true, icon, sparkData }: KpiCardProps) {
  const renderSparkline = () => {
    if (!sparkData || sparkData.length < 2) return null;
    const max = Math.max(...sparkData, 1);
    const min = Math.min(...sparkData, 0);
    const span = Math.max(1, max - min);
    const w = 72;
    const h = 24;
    const points = sparkData
      .map((v, i) => {
        const x = (i / (sparkData.length - 1)) * w;
        const y = h - 3 - ((v - min) / span) * (h - 6);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden="true">
        <polyline
          fill="none"
          stroke="#83BD99"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    );
  };

  return (
    <Card className="p-4 sm:p-5 flex flex-col justify-start gap-3 hover:border-ink-muted/70 transition-colors">
      <div className="flex items-start justify-between gap-2 min-h-[28px]">
        <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-ink-2 leading-snug">
          {label}
        </span>
        {icon && <span className="text-ink-muted shrink-0">{icon}</span>}
      </div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[28px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums">
            {value}
          </p>
          {(trend || sublabel) && (
            <div className="flex items-center gap-x-2 gap-y-0.5 mt-2 flex-wrap">
              {trend && (
                <span
                  className={cn(
                    'text-[11px] font-medium tabular-nums whitespace-nowrap',
                    trendPositive ? 'text-accent-text' : 'text-warning'
                  )}
                >
                  {trend}
                </span>
              )}
              {sublabel && <span className="text-[11px] text-ink-muted whitespace-nowrap">{sublabel}</span>}
            </div>
          )}
        </div>
        {renderSparkline()}
      </div>
    </Card>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-line mb-6">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-accent-text mb-1.5">
            {eyebrow}
          </p>
        )}
        <h1 className="font-serif text-[34px] sm:text-[40px] leading-[1.05] font-medium tracking-[-0.02em] text-ink">
          {title}
        </h1>
        {description && <p className="text-sm text-ink-2 mt-1.5 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}
