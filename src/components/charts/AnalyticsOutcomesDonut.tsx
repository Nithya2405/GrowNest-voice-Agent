import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCount } from '../../utils/formatters';

interface OutcomeItem {
  status: string;
  label: string;
  count: number;
  pct: number;
}

interface AnalyticsOutcomesDonutProps {
  outcomes: OutcomeItem[];
}

const COLOR_MAP: Record<string, { fill: string; dotClass: string }> = {
  completed: { fill: 'var(--color-status-success)', dotClass: 'bg-status-success' },
  failed: { fill: 'var(--color-status-danger)', dotClass: 'bg-status-danger' },
  missed: { fill: 'var(--color-status-warn)', dotClass: 'bg-status-warn' },
  no_answer: { fill: 'var(--color-status-neutral)', dotClass: 'bg-status-neutral' },
};

export function AnalyticsOutcomesDonut({ outcomes }: AnalyticsOutcomesDonutProps) {
  const nonZero = outcomes.filter((o) => o.count > 0);
  const chartData = nonZero.length > 0 ? nonZero : [{ status: 'completed', label: 'No calls', count: 1, pct: 0 }];

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="h-[180px] w-[180px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="count"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={76}
              paddingAngle={3}
              strokeWidth={0}
            >
              {chartData.map((item) => (
                <Cell
                  key={item.status}
                  fill={(COLOR_MAP[item.status] ?? COLOR_MAP.no_answer).fill}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value, name) => [`${value ?? 0} calls`, String(name ?? '')]}
              contentStyle={{
                backgroundColor: 'var(--color-card)',
                borderColor: 'var(--color-border)',
                borderRadius: '12px',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="w-full space-y-2.5 text-xs">
        {outcomes.map((item) => {
          const style = COLOR_MAP[item.status] ?? COLOR_MAP.no_answer;
          return (
            <li key={item.status} className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-body">
                <span className={`h-2.5 w-2.5 rounded-full ${style.dotClass}`} aria-hidden="true" />
                {item.label}
              </span>
              <span className="font-mono text-heading tabular-nums">
                {formatCount(item.count)} <span className="text-muted">({item.pct}%)</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
