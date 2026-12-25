import React from 'react';
import { cn } from '../../lib/utils';

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  active: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center gap-1 border-b border-line overflow-x-auto', className)} role="tablist">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
              isActive ? 'text-ink' : 'text-ink-2 hover:text-ink'
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="ml-1.5 text-[11px] tabular-nums text-ink-muted">({tab.count})</span>
            )}
            {isActive && (
              <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-[#252628] dark:bg-[#83BD99]" />
            )}
          </button>
        );
      })}
    </div>
  );
}
