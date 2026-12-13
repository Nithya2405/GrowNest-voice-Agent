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

interface AnalyticsVolumeChartProps {
  data: TrendPoint[];
}

function VolumeTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; dataKey: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-card border border-border rounded-[12px] shadow-[var(--shadow-panel)] px-3 py-2 text-xs space-y-1">
      <p className="font-semibold text-heading">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-muted flex items-center justify-between gap-4">
          <span>{entry.dataKey === 'calls' ? 'Total calls' : 'Qualified leads'}</span>
          <span className="font-mono font-semibold text-heading tabular-nums">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export function AnalyticsVolumeChart({ data }: AnalyticsVolumeChartProps) {
  return (
    <div className="h-[220px] sm:h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="analyticsCallsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-brand-500)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--color-brand-500)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="analyticsLeadsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-status-info)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--color-status-info)" stopOpacity={0} />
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
          <Tooltip content={<VolumeTooltip />} />
          <Area
            type="monotone"
            dataKey="calls"
            stroke="var(--color-brand-600)"
            strokeWidth={2.25}
            fill="url(#analyticsCallsFill)"
          />
          <Area
            type="monotone"
            dataKey="qualified"
            stroke="var(--color-status-info)"
            strokeWidth={2}
            fill="url(#analyticsLeadsFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
