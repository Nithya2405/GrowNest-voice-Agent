import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Download, History, Search } from 'lucide-react';
import { CallDetailDialog } from '../components/calls/CallDetailDialog';
import { CallRow } from '../components/calls/CallRow';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { Pagination } from '../components/ui/Pagination';
import { StatusPill } from '../components/ui/StatusPill';
import type { CallRecord, TranscriptEntry } from '../types/domain';
import { filterCalls } from '../utils/dataHelpers';
import {
  buildCallsCsv,
  formatCount,
  formatDurationMmSs,
  formatShortDateTime,
} from '../utils/formatters';

interface CallHistoryScreenProps {
  calls: CallRecord[];
  transcripts: TranscriptEntry[];
  onFollowUpCall: (call: CallRecord) => void;
  onQualifyCall: (callId: string) => Promise<void>;
  onNotify: (tone: 'success' | 'info' | 'warn' | 'danger', message: string) => void;
}

const STATUS_LABELS: Record<CallRecord['status'], string> = {
  completed: 'Completed',
  active: 'Active',
  failed: 'Failed',
  missed: 'Missed',
  no_answer: 'No answer',
};

const PAGE_SIZE = 10;

export function CallHistoryScreen({
  calls,
  transcripts,
  onFollowUpCall,
  onQualifyCall,
  onNotify,
}: CallHistoryScreenProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [directionFilter, setDirectionFilter] = useState('all');
  const [rangeFilter, setRangeFilter] = useState<'all' | '7' | '30' | '90'>('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 180);
    return () => clearTimeout(timer);
  }, []);

  const filteredCalls = useMemo(
    () =>
      filterCalls(calls, {
        search,
        status: statusFilter,
        direction: directionFilter,
        range: rangeFilter,
      }),
    [calls, search, statusFilter, directionFilter, rangeFilter]
  );

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, directionFilter, rangeFilter]);

  const paginatedCalls = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredCalls.slice(start, start + PAGE_SIZE);
  }, [filteredCalls, page]);

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    directionFilter !== 'all' ||
    rangeFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setDirectionFilter('all');
    setRangeFilter('all');
  };

  const handleExportCsv = () => {
    if (filteredCalls.length === 0) {
      onNotify('warn', 'No filtered call rows available to export.');
      return;
    }
    const csv = buildCallsCsv(filteredCalls);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grownest-calls-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('success', `Exported ${formatCount(filteredCalls.length)} calls to CSV.`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-heading">Call History</h1>
          <p className="mt-1 text-[13px] text-muted">
            Browse every voice and text session, filter outcomes, and export logs.
          </p>
        </div>

        <Button
          variant="secondary"
          onClick={handleExportCsv}
          icon={<Download className="h-4 w-4" aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          Export CSV
        </Button>
      </div>

      {/* Filters Row */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-4 relative">
            <Search
              className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, phone, or intent…"
              aria-label="Search call history"
              className="w-full h-10 pl-10 pr-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="all">All statuses</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="missed">Missed</option>
              <option value="no_answer">No answer</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by direction"
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="all">All directions</option>
              <option value="inbound">Inbound</option>
              <option value="outbound">Outbound</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by date range"
              value={rangeFilter}
              onChange={(e) => setRangeFilter(e.target.value as 'all' | '7' | '30' | '90')}
              className="w-full h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            >
              <option value="all">All dates</option>
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-3 text-xs">
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
              >
                Clear
              </button>
            )}
            <span className="text-muted tabular-nums">
              {formatCount(filteredCalls.length)} results
            </span>
          </div>
        </div>
      </Card>

      {/* Results */}
      <Card>
        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : filteredCalls.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No matching calls"
            description="Adjust your search query or filters to see call records."
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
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
                    <th className="pb-3 px-4">Outcome / intent</th>
                    <th className="pb-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedCalls.map((call) => (
                    <tr
                      key={call.id}
                      onClick={() => setSelectedCall(call)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedCall(call);
                        }
                      }}
                      tabIndex={0}
                      className="hover:bg-brand-50/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <p className="text-[13px] font-semibold text-heading">
                          {call.customerName}
                        </p>
                        <p className="text-xs font-mono text-muted tabular-nums">
                          {call.phone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusPill
                          label={call.direction === 'inbound' ? 'Inbound' : 'Outbound'}
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusPill label={STATUS_LABELS[call.status]} />
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[13px] text-heading tabular-nums">
                        {formatDurationMmSs(call.durationSec)}
                      </td>
                      <td className="py-3.5 px-4 text-[13px] text-muted tabular-nums whitespace-nowrap">
                        {formatShortDateTime(call.startedAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[13px] font-medium text-heading">{call.outcome}</p>
                        <p className="text-xs text-muted">{call.intent}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <ChevronRight className="h-4 w-4 text-faint inline-block" aria-hidden="true" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {paginatedCalls.map((call) => (
                <CallRow
                  key={call.id}
                  call={call}
                  onSelect={setSelectedCall}
                  variant="card"
                />
              ))}
            </div>

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={filteredCalls.length}
              onPageChange={setPage}
            />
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
