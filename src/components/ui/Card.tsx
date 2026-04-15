import React from 'react';
import { cn } from '../../lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  key?: React.Key;
}

export const Card = ({ children, className, title, subtitle }: CardProps) => (
  <div className={cn("glass panel-accent rounded-[28px] p-6 flex flex-col gap-4", className)}>
    {(title || subtitle) && (
      <div className="flex flex-col gap-1">
        {subtitle && <p className="section-kicker">{subtitle}</p>}
        {title && <h3 className="text-lg font-bold tracking-tight">{title}</h3>}
      </div>
    )}
    {children}
  </div>
);
