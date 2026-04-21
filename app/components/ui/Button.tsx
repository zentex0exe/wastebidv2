"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'emerald';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, leftIcon, rightIcon, asChild, children, ...props }, ref) => {
    
    const Comp = asChild ? motion.div : motion.button;
    
    const variants = {
      primary: 'bg-slate-950 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:text-slate-950 dark:hover:bg-emerald-500 shadow-lg shadow-slate-900/10 dark:shadow-none',
      secondary: 'bg-slate-100 text-slate-900 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700',
      outline: 'bg-transparent border border-slate-200 text-slate-900 hover:bg-slate-50 dark:border-slate-800 dark:text-white dark:hover:bg-slate-900',
      ghost: 'bg-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
      danger: 'bg-rose-500 text-white hover:bg-rose-600 shadow-lg shadow-rose-500/20',
      emerald: 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-600/20',
    };

    const sizes = {
      sm: 'px-4 py-2 text-xs rounded-xl',
      md: 'px-6 py-3 text-sm rounded-2xl',
      lg: 'px-8 py-4 text-base rounded-3xl',
      xl: 'px-8 py-5 text-lg rounded-[32px]',
    };

    return (
      <Comp
        ref={ref as any}
        whileTap={{ scale: 0.98 }}
        className={cn(
          'inline-flex items-center justify-center font-bold uppercase tracking-widest transition-all disabled:opacity-50 disabled:pointer-events-none gap-2 cursor-pointer',
          variants[variant],
          sizes[size],
          className
        )}
        disabled={loading || (props as any).disabled}
        {...props as any}
      >
        {loading ? <Loader2 className="animate-spin" size={18} /> : leftIcon}
        {!loading && children}
        {!loading && rightIcon}
      </Comp>
    );
  }
);

Button.displayName = 'Button';
