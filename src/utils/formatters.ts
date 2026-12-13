import type { CallRecord, Customer } from '../types/domain';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDurationMmSs(totalSeconds: number | null | undefined): string {
  if (totalSeconds === null || totalSeconds === undefined || Number.isNaN(totalSeconds) || totalSeconds < 0) {
    return '00:00';
  }
  const rounded = Math.round(totalSeconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDateTime(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  const day = date.getDate();
  const month = MONTHS[date.getMonth()];
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month}, ${hours}:${mins}`;
}

export function formatShortDateOnly(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatDeltaLabel(delta: number): string {
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toFixed(1)}% vs previous period`;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildCallsCsv(calls: CallRecord[]): string {
  const header = [
    'Call ID',
    'Customer',
    'Phone',
    'Direction',
    'Status',
    'Duration (mm:ss)',
    'Started At',
    'Intent',
    'Outcome',
    'Lead Score',
  ];
  const rows = calls.map((call) => [
    call.id,
    call.customerName,
    call.phone,
    call.direction,
    call.status,
    formatDurationMmSs(call.durationSec),
    formatShortDateTime(call.startedAt),
    call.intent,
    call.outcome,
    call.leadScore !== null ? `${call.leadScore}%` : '',
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function buildCustomersCsv(
  customers: Customer[],
  callCounts: Record<string, number>
): string {
  const header = ['Customer ID', 'Name', 'Phone', 'Email', 'Company', 'City', 'Status', 'Total Calls', 'Last Contact'];
  const rows = customers.map((c) => [
    c.id,
    c.name,
    c.phone,
    c.email,
    c.company,
    c.city,
    c.status,
    callCounts[c.id] || 0,
    formatShortDateTime(c.lastContact),
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
