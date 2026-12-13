import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatCount } from '../../utils/formatters';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border text-xs text-muted">
      <span className="tabular-nums">
        Showing {formatCount(start)}–{formatCount(end)} of {formatCount(totalItems)}
      </span>
      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="min-h-[40px] px-3 rounded-[12px] border border-border bg-card text-body font-medium inline-flex items-center gap-1 hover:bg-hover-tint disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="min-h-[40px] px-3 rounded-[12px] border border-border bg-card text-body font-medium inline-flex items-center gap-1 hover:bg-hover-tint disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
