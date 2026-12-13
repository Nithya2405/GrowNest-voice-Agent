import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TrendPoint } from '../../types/domain';

interface CallPerformanceChartProps {
  data: TrendPoint[];
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-card border border-border rounded-[12px] shadow-[var(--shadow-panel)] px-3 py-2 text-xs">
      <p className="font-semibold text-heading">{label}</p>
      <p className="mt-1 text-muted">
        Total calls:{' '}
        <span className="font-mono font-semibold text-brand-600 tabular-nums">
          {payload[0].value}
        </span>
      </p>
    </div>
  );
}

export function CallPerformanceChart({ data }: CallPerformanceChartProps) {
  return (
    <div className="h-[220px] sm:h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="emeraldAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-muted)', fontSize: 11 }}
            dy={8}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-muted)', fontSize: 11 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Area
            type="monotone"
            dataKey="calls"
            stroke="var(--color-brand-600)"
            strokeWidth={2.25}
            fill="url(#emeraldAreaFill)"
            activeDot={{ r: 5, fill: 'var(--color-brand-600)', stroke: 'var(--color-card)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
