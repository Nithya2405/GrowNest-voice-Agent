import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-12 border border-dashed border-border rounded-[14px] bg-card">
      <div className="h-11 w-11 rounded-[12px] bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-[15px] font-semibold text-heading">{title}</h3>
      <p className="mt-1 text-[13px] text-muted max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
