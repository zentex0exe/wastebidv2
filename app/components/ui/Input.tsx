"use client";

import React from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: React.ReactNode;
  error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, icon, error, ...props }, ref) => {
    return (
      <div className="space-y-2 w-full">
        {label && (
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest pl-1">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-4 transition-all outline-none",
              "focus:bg-white dark:focus:bg-slate-800 focus:ring-4 ring-emerald-50 dark:ring-emerald-900/30 focus:border-emerald-500",
              "text-slate-900 dark:text-white font-medium placeholder:text-slate-400 dark:placeholder:text-slate-600",
              icon ? "pl-12 pr-4" : "px-4",
              error && "border-rose-500 ring-rose-50",
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest pl-1">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';

export const TextArea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; icon?: React.ReactNode; error?: string }>(
  ({ className, label, icon, error, ...props }, ref) => {
    return (
      <div className="space-y-2 w-full">
        {label && (
          <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest pl-1">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-4 top-4 text-slate-400">
              {icon}
            </div>
          )}
          <textarea
            ref={ref}
            className={cn(
              "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-4 transition-all outline-none resize-none",
              "focus:bg-white dark:focus:bg-slate-800 focus:ring-4 ring-emerald-50 dark:ring-emerald-900/30 focus:border-emerald-500",
              "text-slate-900 dark:text-white font-medium placeholder:text-slate-400 dark:placeholder:text-slate-600",
              icon ? "pl-12 pr-4" : "px-4",
              error && "border-rose-500 ring-rose-50",
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-[10px] font-bold text-rose-500 uppercase tracking-widest pl-1">{error}</p>}
      </div>
    );
  }
);

TextArea.displayName = 'TextArea';
