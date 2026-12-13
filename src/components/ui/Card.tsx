import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <section
      className={`bg-card border border-border rounded-[16px] shadow-[var(--shadow-panel)] p-5 ${className}`}
    >
      {children}
    </section>
  );
}
