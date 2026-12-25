import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from './utils';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  kind: ToastKind;
}

interface ToastContextValue {
  notify: (title: string, description?: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((title: string, description?: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems((prev) => [...prev, { id, title, description, kind }]);
    setTimeout(() => dismiss(id), 3800);
  }, [dismiss]);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 w-full max-w-sm pointer-events-none px-4 sm:px-0">
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto animate-fade-in flex items-start gap-3 rounded-md border border-line bg-surface p-3.5 shadow-popover text-ink'
            )}
          >
            {item.kind === 'success' && <CheckCircle2 className="w-4 h-4 text-success mt-0.5 shrink-0" />}
            {item.kind === 'error' && <AlertCircle className="w-4 h-4 text-danger mt-0.5 shrink-0" />}
            {item.kind === 'info' && <Info className="w-4 h-4 text-accent-text mt-0.5 shrink-0" />}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium leading-tight">{item.title}</p>
              {item.description && <p className="text-xs text-ink-2 mt-1 leading-relaxed">{item.description}</p>}
            </div>
            <button onClick={() => dismiss(item.id)} className="text-ink-muted hover:text-ink transition-colors" aria-label="Dismiss notification">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
