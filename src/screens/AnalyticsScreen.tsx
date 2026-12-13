import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Phone } from 'lucide-react';
import { AnalyticsOutcomesDonut } from '../components/charts/AnalyticsOutcomesDonut';
import { AnalyticsVolumeChart } from '../components/charts/AnalyticsVolumeChart';
import { Card } from '../components/ui/Card';
import { KpiStatCard } from '../components/ui/KpiStatCard';
import type { CallRecord, LeadRecord, RangeDays } from '../types/domain';
import {
  computeCallOutcomes,
  computeDirectionSplit,
  computeKpis,
  computeTopIntents,
  computeTrends,
  getWindowCalls,
} from '../utils/dataHelpers';
import { formatCount, formatDurationMmSs } from '../utils/formatters';

interface AnalyticsScreenProps {
  calls: CallRecord[];
  leads: LeadRecord[];
}

export function AnalyticsScreen({ calls, leads }: AnalyticsScreenProps) {
  const [rangeDays, setRangeDays] = useState<RangeDays>(30);

  const kpiSummary = useMemo(
    () => computeKpis(calls, leads, rangeDays),
    [calls, leads, rangeDays]
  );

  const windowCalls = useMemo(
    () => getWindowCalls(calls, rangeDays),
    [calls, rangeDays]
  );

  const volumeTrends = useMemo(
    () => computeTrends(calls, leads, rangeDays),
    [calls, leads, rangeDays]
  );

  const topIntents = useMemo(
    () => computeTopIntents(windowCalls).slice(0, 5),
    [windowCalls]
  );

  const outcomes = useMemo(
    () => computeCallOutcomes(windowCalls),
    [windowCalls]
  );

  const directionSplit = useMemo(
    () => computeDirectionSplit(windowCalls),
    [windowCalls]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-heading">Analytics</h1>
          <p className="mt-1 text-[13px] text-muted">
            Call volume, top caller intents, outcomes, and inbound vs outbound mix.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics date range"
          className="inline-flex items-center p-1 bg-card border border-border rounded-[12px] shadow-[var(--shadow-panel)] self-start sm:self-auto"
        >
          {([7, 30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100 ${
                rangeDays === days
                  ? 'bg-brand-600 text-card'
                  : 'text-muted hover:text-heading hover:bg-hover-tint'
              }`}
            >
              {days} days
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiStatCard
          label="Calls"
          value={formatCount(kpiSummary.totalCalls)}
          delta={kpiSummary.deltas.totalCalls}
          icon={<Phone className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Answer Rate"
          value={`${kpiSummary.answerRate}%`}
          delta={kpiSummary.deltas.answerRate}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Avg. Duration"
          value={formatDurationMmSs(kpiSummary.avgDurationSec)}
          delta={kpiSummary.deltas.avgDurationSec}
          icon={<Clock className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Qualified Leads"
          value={formatCount(kpiSummary.qualifiedLeads)}
          delta={kpiSummary.deltas.qualifiedLeads}
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Full-width Call Volume Chart */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[15px] font-semibold text-heading">Call volume</h2>
            <p className="text-xs text-muted mt-0.5">
              Calls compared with qualified leads over the last {rangeDays} days
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-body">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-600" aria-hidden="true" />
              Calls
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-status-info" aria-hidden="true" />
              Qualified
            </span>
          </div>
        </div>
        <AnalyticsVolumeChart data={volumeTrends} />
      </Card>

      {/* 2-Column Row: Top Intents & Call Outcomes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <div className="mb-4">
            <h2 className="text-[15px] font-semibold text-heading">Top intents</h2>
            <p className="text-xs text-muted mt-0.5">
              Most frequent conversation topics in the selected window
            </p>
          </div>
          {topIntents.length === 0 ? (
            <p className="text-[13px] text-muted py-6 text-center">
              No calls recorded in the selected date range.
            </p>
          ) : (
            <ul className="space-y-3.5">
              {topIntents.map((item) => (
                <li key={item.intent} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-medium text-heading">{item.intent}</span>
                    <span className="font-mono text-xs text-muted tabular-nums">
                      {formatCount(item.count)} ({item.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-brand-50 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-500 transition-all duration-200"
                      style={{ width: `${Math.max(4, item.pct)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-4">
            <h2 className="text-[15px] font-semibold text-heading">Call outcomes</h2>
            <p className="text-xs text-muted mt-0.5">
              Completion vs missed and failed call breakdown
            </p>
          </div>
          <AnalyticsOutcomesDonut outcomes={outcomes} />
        </Card>
      </div>

      {/* Full-width Call Direction Split */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[15px] font-semibold text-heading">Call direction</h2>
            <p className="text-xs text-muted mt-0.5">
              Inbound vs outbound distribution across {formatCount(windowCalls.length)} calls
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-heading">
              <span className="h-2.5 w-2.5 rounded-full bg-brand-600" aria-hidden="true" />
              Inbound {directionSplit.inboundPct}% ({formatCount(directionSplit.inboundCount)})
            </span>
            <span className="inline-flex items-center gap-1.5 text-heading">
              <span className="h-2.5 w-2.5 rounded-full bg-status-info" aria-hidden="true" />
              Outbound {directionSplit.outboundPct}% ({formatCount(directionSplit.outboundCount)})
            </span>
          </div>
        </div>

        <div
          className="h-4 w-full rounded-full bg-status-neutral-bg overflow-hidden flex"
          role="img"
          aria-label={`Inbound ${directionSplit.inboundPct} percent, Outbound ${directionSplit.outboundPct} percent`}
        >
          <div
            className="h-full bg-brand-600 transition-all duration-200"
            style={{ width: `${directionSplit.inboundPct}%` }}
          />
          <div
            className="h-full bg-status-info transition-all duration-200"
            style={{ width: `${directionSplit.outboundPct}%` }}
          />
        </div>
      </Card>
    </div>
  );
}
