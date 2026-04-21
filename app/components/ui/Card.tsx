"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  animate?: boolean;
}

export const Card = ({ children, className, animate = true }: CardProps) => {
  const content = (
    <div className={cn(
      "bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none p-6 rounded-[32px] transition-all duration-500",
      className
    )}>
      {children}
    </div>
  );

  if (!animate) return content;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -5 }}
      transition={{ type: "spring", stiffness: 100, damping: 15 }}
    >
      {content}
    </motion.div>
  );
};

export const PremiumCard = ({ children, className }: CardProps) => {
  return (
    <div className={cn(
      "bg-slate-950 rounded-[40px] p-10 text-white relative overflow-hidden shadow-xl",
      className
    )}>
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};
