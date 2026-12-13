import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { formatDeltaLabel } from '../../utils/formatters';
import { Card } from './Card';

interface KpiStatCardProps {
  label: string;
  value: string;
  delta?: number;
  icon: React.ReactNode;
}

export function KpiStatCard({ label, value, delta, icon }: KpiStatCardProps) {
  const isPositive = (delta ?? 0) >= 0;

  return (
    <Card className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
          {label}
        </p>
        <p className="mt-2 font-display text-[28px] font-bold leading-tight text-heading tabular-nums">
          {value}
        </p>
        {delta !== undefined && (
          <p
            className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${
              isPositive ? 'text-status-success' : 'text-status-danger'
            }`}
          >
            {isPositive ? (
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="tabular-nums">{formatDeltaLabel(delta)}</span>
          </p>
        )}
      </div>

      <div
        className="h-11 w-11 rounded-[14px] bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        {icon}
      </div>
    </Card>
  );
}
