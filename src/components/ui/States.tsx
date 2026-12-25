import React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';
import { Button } from './Button';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-[4px] bg-surface-2 ${className}`} />;
}

export function LoadingGrid() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-[6px] border border-line bg-surface p-5 space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-[6px] border border-line bg-surface p-5">
          <Skeleton className="h-4 w-40 mb-4" />
          <Skeleton className="h-56 w-full" />
        </div>
        <div className="rounded-[6px] border border-line bg-surface p-5">
          <Skeleton className="h-4 w-40 mb-4" />
          <Skeleton className="h-56 w-full" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6 rounded-[6px] border border-dashed border-line bg-surface/50">
      <div className="w-10 h-10 rounded-[5px] border border-line bg-surface flex items-center justify-center text-ink-muted mb-3">
        {icon || <Inbox className="w-4 h-4" />}
      </div>
      <h3 className="font-serif text-xl font-medium text-ink">{title}</h3>
      <p className="text-sm text-ink-2 mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-[6px] border border-danger/30 bg-danger/5">
      <AlertCircle className="w-5 h-5 text-danger mb-2" />
      <h3 className="text-sm font-semibold text-ink">Unable to load data</h3>
      <p className="text-xs text-ink-2 mt-1 max-w-md">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-4">
          Retry
        </Button>
      )}
    </div>
  );
}
