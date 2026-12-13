import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCount } from '../../utils/formatters';

interface LeadDonutChartProps {
  qualified: number;
  interested: number;
  notQualified: number;
  qualifiedPct: number;
  interestedPct: number;
  notQualifiedPct: number;
}

export function LeadDonutChart({
  qualified,
  interested,
  notQualified,
  qualifiedPct,
  interestedPct,
  notQualifiedPct,
}: LeadDonutChartProps) {
  const segments = [
    {
      name: 'Qualified',
      value: qualified,
      pct: qualifiedPct,
      fill: 'var(--color-status-success)',
      dotClass: 'bg-status-success',
    },
    {
      name: 'Interested',
      value: interested,
      pct: interestedPct,
      fill: 'var(--color-status-info)',
      dotClass: 'bg-status-info',
    },
    {
      name: 'Not qualified',
      value: notQualified,
      pct: notQualifiedPct,
      fill: 'var(--color-status-danger)',
      dotClass: 'bg-status-danger',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-between gap-4">
      <div className="relative h-[180px] w-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={segments}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={3}
              strokeWidth={0}
            >
              {segments.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${value ?? 0} leads`, String(name ?? '')]}
              contentStyle={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                borderRadius: '12px',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-display text-2xl font-bold text-heading tabular-nums">
            {qualifiedPct}%
          </span>
          <span className="text-[11px] text-muted">Qualified</span>
        </div>
      </div>

      <ul className="w-full space-y-2 text-xs">
        {segments.map((seg) => (
          <li key={seg.name} className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-body">
              <span className={`h-2.5 w-2.5 rounded-full ${seg.dotClass}`} aria-hidden="true" />
              {seg.name}
            </span>
            <span className="font-mono text-heading tabular-nums">
              {formatCount(seg.value)}{' '}
              <span className="text-muted">({seg.pct}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
