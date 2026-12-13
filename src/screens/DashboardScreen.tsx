import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bot,
  Clock,
  Phone,
  TrendingUp,
} from 'lucide-react';
import { CallDetailDialog } from '../components/calls/CallDetailDialog';
import { CallRow } from '../components/calls/CallRow';
import { CallPerformanceChart } from '../components/charts/CallPerformanceChart';
import { LeadDonutChart } from '../components/charts/LeadDonutChart';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { KpiStatCard } from '../components/ui/KpiStatCard';
import { StatusPill } from '../components/ui/StatusPill';
import type {
  CallRecord,
  LeadRecord,
  NavPage,
  RangeDays,
  TranscriptEntry,
} from '../types/domain';
import {
  computeKpis,
  computeLeadBreakdown,
  computeTrends,
  getWindowLeads,
} from '../utils/dataHelpers';
import { formatCount, formatDurationMmSs } from '../utils/formatters';

interface DashboardScreenProps {
  userName: string;
  agentName: string;
  calls: CallRecord[];
  leads: LeadRecord[];
  transcripts: TranscriptEntry[];
  onNavigate: (page: NavPage) => void;
  onFollowUpCall: (call: CallRecord) => void;
  onQualifyCall: (callId: string) => Promise<void>;
}

export function DashboardScreen({
  userName,
  agentName,
  calls,
  leads,
  transcripts,
  onNavigate,
  onFollowUpCall,
  onQualifyCall,
}: DashboardScreenProps) {
  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);

  const firstName = userName.trim().split(/\s+/)[0] || 'Developer';

  const kpiSummary = useMemo(
    () => computeKpis(calls, leads, rangeDays),
    [calls, leads, rangeDays]
  );

  const trendSeries = useMemo(
    () => computeTrends(calls, leads, rangeDays),
    [calls, leads, rangeDays]
  );

  const leadBreakdown = useMemo(
    () => computeLeadBreakdown(getWindowLeads(leads, rangeDays)),
    [leads, rangeDays]
  );

  const recentCalls = useMemo(
    () =>
      [...calls]
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
        .slice(0, 5),
    [calls]
  );

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-heading">
            Good morning, {firstName}
          </h1>
          <p className="mt-1 text-[13px] text-muted">
            Here&apos;s how your AI voice agent is performing.
          </p>
        </div>

        <div
          role="group"
          aria-label="Dashboard date range"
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

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiStatCard
          label="Total Calls"
          value={formatCount(kpiSummary.totalCalls)}
          delta={kpiSummary.deltas.totalCalls}
          icon={<Phone className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Qualified Leads"
          value={formatCount(kpiSummary.qualifiedLeads)}
          delta={kpiSummary.deltas.qualifiedLeads}
          icon={<Award className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Avg. Call Duration"
          value={formatDurationMmSs(kpiSummary.avgDurationSec)}
          delta={kpiSummary.deltas.avgDurationSec}
          icon={<Clock className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Conversion Rate"
          value={`${kpiSummary.conversionRate}%`}
          delta={kpiSummary.deltas.conversionRate}
          icon={<TrendingUp className="h-5 w-5" />}
        />
      </div>

      {/* Charts Row: 2/3 + 1/3 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-[15px] font-semibold text-heading">Call Performance</h2>
              <p className="text-xs text-muted mt-0.5">
                Daily call volume across the last {rangeDays} days
              </p>
            </div>
            <span className="text-[11px] font-medium text-muted tabular-nums">
              {formatCount(kpiSummary.totalCalls)} calls
            </span>
          </div>
          <CallPerformanceChart data={trendSeries} />
        </Card>

        <Card>
          <div className="mb-4">
            <h2 className="text-[15px] font-semibold text-heading">Lead Qualification</h2>
            <p className="text-xs text-muted mt-0.5">
              Outcome mix for {leadBreakdown.total} tracked leads
            </p>
          </div>
          <LeadDonutChart
            qualified={leadBreakdown.qualified}
            interested={leadBreakdown.interested}
            notQualified={leadBreakdown.notQualified}
            qualifiedPct={leadBreakdown.qualifiedPct}
            interestedPct={leadBreakdown.interestedPct}
            notQualifiedPct={leadBreakdown.notQualifiedPct}
          />
        </Card>
      </div>

      {/* Agent Status Strip */}
      <Card className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-11 w-11 rounded-full bg-brand-50 border border-brand-200 text-brand-600 flex items-center justify-center shrink-0">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-heading truncate">{agentName}</h2>
            <p className="mt-0.5 flex items-center gap-2 text-xs text-muted">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-status-success" />
              </span>
              Ready to take calls
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <StatusPill label="Conversation" tone="success" dot />
          <StatusPill label="Speech" tone="success" dot />
          <StatusPill label="Telephony" tone="info" dot />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNavigate('live-call')}
            className="w-full sm:w-auto"
          >
            View live calls
          </Button>
        </div>
      </Card>

      {/* Recent Calls */}
      <Card>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[15px] font-semibold text-heading">Recent calls</h2>
            <p className="text-xs text-muted mt-0.5">
              Click any call row to inspect summary and transcript
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('call-history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 min-h-[40px] px-2 cursor-pointer rounded-[10px] hover:bg-hover-tint transition-colors"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentCalls.length === 0 ? (
          <EmptyState
            icon={<Phone className="h-5 w-5" />}
            title="No calls recorded yet"
            description="Launch a live voice or text session to record your first call."
            action={
              <Button size="sm" onClick={() => onNavigate('live-call')}>
                Open Live Call
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                    <th className="pb-3 px-4">Customer</th>
                    <th className="pb-3 px-4">Direction</th>
                    <th className="pb-3 px-4">Status</th>
                    <th className="pb-3 px-4">Duration</th>
                    <th className="pb-3 px-4">Started</th>
                    <th className="pb-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recentCalls.map((call) => (
                    <CallRow
                      key={call.id}
                      call={call}
                      onSelect={setSelectedCall}
                      variant="table"
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {recentCalls.map((call) => (
                <CallRow
                  key={call.id}
                  call={call}
                  onSelect={setSelectedCall}
                  variant="card"
                />
              ))}
            </div>
          </>
        )}
      </Card>

      <CallDetailDialog
        call={selectedCall}
        transcripts={transcripts}
        onClose={() => setSelectedCall(null)}
        onFollowUpCall={onFollowUpCall}
        onQualifyCall={onQualifyCall}
      />
    </div>
  );
}
