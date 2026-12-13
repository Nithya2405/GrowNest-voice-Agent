import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { CallRecord } from '../../types/domain';
import { formatDurationMmSs, formatShortDateTime } from '../../utils/formatters';
import { StatusPill } from '../ui/StatusPill';

interface CallRowProps {
  call: CallRecord;
  onSelect: (call: CallRecord) => void;
  variant?: 'table' | 'card';
}

const STATUS_LABELS: Record<CallRecord['status'], string> = {
  completed: 'Completed',
  active: 'Active',
  failed: 'Failed',
  missed: 'Missed',
  no_answer: 'No answer',
};

export function CallRow({ call, onSelect, variant = 'table' }: CallRowProps) {
  if (variant === 'card') {
    return (
      <button
        type="button"
        onClick={() => onSelect(call)}
        className="w-full text-left p-4 bg-card border border-border rounded-[14px] hover:bg-brand-50/40 transition-colors cursor-pointer space-y-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-heading truncate">
              {call.customerName}
            </p>
            <p className="text-xs font-mono text-muted tabular-nums">{call.phone}</p>
          </div>
          <StatusPill label={STATUS_LABELS[call.status]} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted pt-1 border-t border-border">
          <StatusPill label={call.direction === 'inbound' ? 'Inbound' : 'Outbound'} />
          <span className="font-mono text-heading tabular-nums">
            {formatDurationMmSs(call.durationSec)}
          </span>
          <span className="tabular-nums">{formatShortDateTime(call.startedAt)}</span>
        </div>
      </button>
    );
  }

  return (
    <tr
      onClick={() => onSelect(call)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(call);
        }
      }}
      tabIndex={0}
      className="hover:bg-brand-50/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-brand-50/60"
    >
      <td className="py-3.5 px-4">
        <p className="text-[13px] font-semibold text-heading">{call.customerName}</p>
        <p className="text-xs font-mono text-muted tabular-nums">{call.phone}</p>
      </td>
      <td className="py-3.5 px-4">
        <StatusPill label={call.direction === 'inbound' ? 'Inbound' : 'Outbound'} />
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
      <td className="py-3.5 px-4 text-right">
        <ChevronRight className="h-4 w-4 text-faint inline-block" aria-hidden="true" />
      </td>
    </tr>
  );
}
