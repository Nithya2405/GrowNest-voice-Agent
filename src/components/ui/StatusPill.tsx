import React from 'react';

type PillTone = 'success' | 'info' | 'warn' | 'danger' | 'neutral';

interface StatusPillProps {
  label: string;
  tone?: PillTone;
  dot?: boolean;
  className?: string;
}

const TONE_MAP: Record<PillTone, string> = {
  success: 'bg-status-success-bg text-status-success',
  info: 'bg-status-info-bg text-status-info',
  warn: 'bg-status-warn-bg text-status-warn',
  danger: 'bg-status-danger-bg text-status-danger',
  neutral: 'bg-status-neutral-bg text-status-neutral',
};

const DOT_MAP: Record<PillTone, string> = {
  success: 'bg-status-success',
  info: 'bg-status-info',
  warn: 'bg-status-warn',
  danger: 'bg-status-danger',
  neutral: 'bg-status-neutral',
};

export function inferStatusTone(label: string): PillTone {
  const s = label.trim().toLowerCase();
  if (
    s.includes('qualified') && !s.includes('not') ||
    s === 'completed' ||
    s === 'connected' ||
    s === 'online' ||
    s === 'active' ||
    s === 'vip' ||
    s === 'ready'
  ) {
    return 'success';
  }
  if (s === 'interested' || s === 'inbound' || s === 'lead') {
    return 'info';
  }
  if (
    s.includes('pending') ||
    s.includes('no_answer') ||
    s.includes('no answer') ||
    s.includes('demo') ||
    s === 'outbound'
  ) {
    return 'warn';
  }
  if (s.includes('not_qualified') || s.includes('not qualified') || s === 'failed' || s === 'missed') {
    return 'danger';
  }
  return 'neutral';
}

export function StatusPill({
  label,
  tone,
  dot = false,
  className = '',
}: StatusPillProps) {
  const resolved = tone ?? inferStatusTone(label);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${TONE_MAP[resolved]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[resolved]}`}
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  );
}
