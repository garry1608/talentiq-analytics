import React from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className, id, ...props }: InputProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-2 mb-1.5">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full h-9 rounded-[5px] border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors',
          'hover:border-ink-muted focus:border-[#252628] dark:focus:border-[#83BD99] focus:outline-none',
          error && 'border-danger',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, className, id, ...props }: TextareaProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-2 mb-1.5">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn(
          'w-full rounded-[5px] border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted transition-colors resize-y',
          'hover:border-ink-muted focus:border-[#252628] dark:focus:border-[#83BD99] focus:outline-none',
          error && 'border-danger',
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: Array<{ label: string; value: string | number }>;
}

export function Select({ label, options, className, id, ...props }: SelectProps) {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="block text-[11px] font-medium uppercase tracking-[0.08em] text-ink-2 mb-1.5">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          'w-full h-9 rounded-[5px] border border-line bg-surface px-3 text-sm text-ink transition-colors cursor-pointer',
          'hover:border-ink-muted focus:border-[#252628] dark:focus:border-[#83BD99] focus:outline-none',
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={String(opt.value)} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
