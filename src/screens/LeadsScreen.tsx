import React, { useEffect, useMemo, useState } from 'react';
import { Award, ChevronRight, Search } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingSkeleton } from '../components/ui/LoadingSkeleton';
import { Pagination } from '../components/ui/Pagination';
import { ScoreRing } from '../components/ui/ScoreRing';
import { StatusPill } from '../components/ui/StatusPill';
import type { LeadRecord } from '../types/domain';
import { computeLeadBreakdown, filterLeads } from '../utils/dataHelpers';
import { formatCount, formatShortDateTime } from '../utils/formatters';

interface LeadsScreenProps {
  leads: LeadRecord[];
  onSelectLead: (leadId: string) => void;
}

const PAGE_SIZE = 10;

const STATUS_LABELS: Record<LeadRecord['status'], string> = {
  qualified: 'Qualified',
  interested: 'Interested',
  not_qualified: 'Not qualified',
};

export function LeadsScreen({ leads, onSelectLead }: LeadsScreenProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | LeadRecord['status']>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 180);
    return () => clearTimeout(timer);
  }, []);

  const counts = useMemo(() => computeLeadBreakdown(leads), [leads]);

  const filtered = useMemo(
    () => filterLeads(leads, statusFilter, search),
    [leads, statusFilter, search]
  );

  useEffect(() => {
    setPage(1);
  }, [statusFilter, search]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const chips: Array<{ id: 'all' | LeadRecord['status']; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.total },
    { id: 'qualified', label: 'Qualified', count: counts.qualified },
    { id: 'interested', label: 'Interested', count: counts.interested },
    { id: 'not_qualified', label: 'Not qualified', count: counts.notQualified },
  ];

  return (
    <div className="space-y-5">
      {/* Header + Counts */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-heading">Leads</h1>
          <p className="mt-1 text-[13px] text-muted">
            Qualification scores, captured buyer requirements, and follow-up readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <StatusPill label={`${formatCount(counts.qualified)} Qualified`} tone="success" />
          <StatusPill label={`${formatCount(counts.interested)} Interested`} tone="info" />
          <StatusPill label={`${formatCount(counts.notQualified)} Not qualified`} tone="danger" />
        </div>
      </div>

      {/* Filter Bar */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter leads by status"
            className="flex flex-wrap items-center gap-2"
          >
            {chips.map((chip) => {
              const active = statusFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setStatusFilter(chip.id)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100 ${
                    active
                      ? 'bg-brand-600 text-card'
                      : 'bg-page border border-border text-body hover:bg-hover-tint'
                  }`}
                >
                  {chip.label} ({formatCount(chip.count)})
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads…"
              aria-label="Search leads"
              className="w-full h-10 pl-10 pr-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
        </div>
      </Card>

      {/* Table / Mobile Cards */}
      <Card>
        {loading ? (
          <LoadingSkeleton rows={6} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Award className="h-5 w-5" />}
            title="No leads match"
            description="Adjust your status chip or search term to view tracked leads."
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStatusFilter('all');
                  setSearch('');
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                    <th className="pb-3 px-4">Lead</th>
                    <th className="pb-3 px-4">Status</th>
                    <th className="pb-3 px-4">Score</th>
                    <th className="pb-3 px-4">Intent</th>
                    <th className="pb-3 px-4">Captured details</th>
                    <th className="pb-3 px-4">Created</th>
                    <th className="pb-3 px-4 text-right">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[13px]">
                  {paginated.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => onSelectLead(lead.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectLead(lead.id);
                        }
                      }}
                      tabIndex={0}
                      className="hover:bg-brand-50/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-heading">{lead.name}</p>
                        <p className="text-xs font-mono text-muted tabular-nums">
                          {lead.phone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusPill label={STATUS_LABELS[lead.status]} />
                      </td>
                      <td className="py-3.5 px-4">
                        <ScoreRing score={lead.score} size={44} />
                      </td>
                      <td className="py-3.5 px-4 font-medium text-heading">{lead.intent}</td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-body truncate">{lead.capturedDetails}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted tabular-nums whitespace-nowrap">
                        {formatShortDateTime(lead.createdAt)}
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
              {paginated.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => onSelectLead(lead.id)}
                  className="w-full text-left p-4 bg-card border border-border rounded-[14px] hover:bg-brand-50/40 transition-colors cursor-pointer space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-heading truncate">
                        {lead.name}
                      </p>
                      <p className="text-xs font-mono text-muted tabular-nums">
                        {lead.phone}
                      </p>
                    </div>
                    <ScoreRing score={lead.score} size={44} />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                    <StatusPill label={STATUS_LABELS[lead.status]} />
                    <span className="text-xs text-muted tabular-nums">
                      {formatShortDateTime(lead.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-body truncate">{lead.capturedDetails}</p>
                </button>
              ))}
            </div>

            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={filtered.length}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>
    </div>
  );
}
