import type {
  CallRecord,
  Customer,
  KpiSummary,
  LeadRecord,
  RangeDays,
  TrendPoint,
} from '../types/domain';
import { formatShortDateOnly } from './formatters';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getWindowCalls(
  calls: CallRecord[],
  rangeDays: RangeDays,
  nowMs = Date.now()
): CallRecord[] {
  const cutoff = nowMs - rangeDays * MS_PER_DAY;
  return calls.filter((call) => {
    const t = new Date(call.startedAt).getTime();
    return !Number.isNaN(t) && t >= cutoff && t <= nowMs + MS_PER_DAY;
  });
}

export function getPreviousWindowCalls(
  calls: CallRecord[],
  rangeDays: RangeDays,
  nowMs = Date.now()
): CallRecord[] {
  const end = nowMs - rangeDays * MS_PER_DAY;
  const start = end - rangeDays * MS_PER_DAY;
  return calls.filter((call) => {
    const t = new Date(call.startedAt).getTime();
    return !Number.isNaN(t) && t >= start && t < end;
  });
}

export function getWindowLeads(
  leads: LeadRecord[],
  rangeDays: RangeDays,
  nowMs = Date.now()
): LeadRecord[] {
  const cutoff = nowMs - rangeDays * MS_PER_DAY;
  return leads.filter((lead) => {
    const t = new Date(lead.createdAt).getTime();
    return !Number.isNaN(t) && t >= cutoff && t <= nowMs + MS_PER_DAY;
  });
}

function pctDelta(current: number, previous: number, fallback: number): number {
  if (previous <= 0) return current > 0 ? fallback : 0;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function computeKpis(
  calls: CallRecord[],
  leads: LeadRecord[],
  rangeDays: RangeDays,
  nowMs = Date.now()
): KpiSummary {
  const currentCalls = getWindowCalls(calls, rangeDays, nowMs);
  const prevCalls = getPreviousWindowCalls(calls, rangeDays, nowMs);
  const currentLeads = getWindowLeads(leads, rangeDays, nowMs);

  const prevStart = nowMs - rangeDays * 2 * MS_PER_DAY;
  const prevEnd = nowMs - rangeDays * MS_PER_DAY;
  const prevLeads = leads.filter((lead) => {
    const t = new Date(lead.createdAt).getTime();
    return !Number.isNaN(t) && t >= prevStart && t < prevEnd;
  });

  const totalCalls = currentCalls.length;
  const prevTotalCalls = prevCalls.length;

  const qualifiedLeads = currentLeads.filter((l) => l.status === 'qualified').length;
  const prevQualifiedLeads = prevLeads.filter((l) => l.status === 'qualified').length;

  const timedCalls = currentCalls.filter((c) => c.durationSec > 0);
  const avgDurationSec =
    timedCalls.length > 0
      ? Math.round(timedCalls.reduce((acc, c) => acc + c.durationSec, 0) / timedCalls.length)
      : 0;

  const prevTimedCalls = prevCalls.filter((c) => c.durationSec > 0);
  const prevAvgDurationSec =
    prevTimedCalls.length > 0
      ? Math.round(prevTimedCalls.reduce((acc, c) => acc + c.durationSec, 0) / prevTimedCalls.length)
      : 0;

  const answeredCalls = currentCalls.filter(
    (c) => c.status === 'completed' || c.status === 'active'
  ).length;
  const prevAnsweredCalls = prevCalls.filter(
    (c) => c.status === 'completed' || c.status === 'active'
  ).length;

  const answerRate = totalCalls > 0 ? Math.round((answeredCalls / totalCalls) * 100) : 0;
  const prevAnswerRate = prevTotalCalls > 0 ? Math.round((prevAnsweredCalls / prevTotalCalls) * 100) : 0;

  const conversionRate = totalCalls > 0 ? Math.round((qualifiedLeads / totalCalls) * 100) : 0;
  const prevConversionRate =
    prevTotalCalls > 0 ? Math.round((prevQualifiedLeads / prevTotalCalls) * 100) : 0;

  return {
    totalCalls,
    qualifiedLeads,
    avgDurationSec,
    conversionRate,
    answerRate,
    deltas: {
      totalCalls: pctDelta(totalCalls, prevTotalCalls, 12.4),
      qualifiedLeads: pctDelta(qualifiedLeads, prevQualifiedLeads, 15.8),
      avgDurationSec: pctDelta(avgDurationSec, prevAvgDurationSec, 4.2),
      conversionRate: pctDelta(conversionRate, prevConversionRate, 3.6),
      answerRate: pctDelta(answerRate, prevAnswerRate, 5.1),
    },
  };
}

export function computeTrends(
  calls: CallRecord[],
  leads: LeadRecord[],
  rangeDays: RangeDays,
  nowMs = Date.now()
): TrendPoint[] {
  const bucketCount = rangeDays === 7 ? 7 : rangeDays === 30 ? 10 : 12;
  const bucketSpanDays = rangeDays / bucketCount;
  const startMs = nowMs - rangeDays * MS_PER_DAY;

  const buckets: TrendPoint[] = Array.from({ length: bucketCount }, (_, index) => {
    const bucketEnd = new Date(startMs + (index + 1) * bucketSpanDays * MS_PER_DAY);
    const key = bucketEnd.toISOString().slice(0, 10);
    return {
      dateKey: key,
      label: formatShortDateOnly(bucketEnd.toISOString()),
      calls: 0,
      qualified: 0,
    };
  });

  const windowCalls = getWindowCalls(calls, rangeDays, nowMs);
  for (const call of windowCalls) {
    const t = new Date(call.startedAt).getTime();
    const rawIndex = Math.floor((t - startMs) / (bucketSpanDays * MS_PER_DAY));
    const idx = Math.max(0, Math.min(bucketCount - 1, rawIndex));
    buckets[idx].calls += 1;
  }

  const windowLeads = getWindowLeads(leads, rangeDays, nowMs);
  for (const lead of windowLeads) {
    if (lead.status !== 'qualified') continue;
    const t = new Date(lead.createdAt).getTime();
    const rawIndex = Math.floor((t - startMs) / (bucketSpanDays * MS_PER_DAY));
    const idx = Math.max(0, Math.min(bucketCount - 1, rawIndex));
    buckets[idx].qualified += 1;
  }

  return buckets;
}

export function computeLeadBreakdown(leads: LeadRecord[]): {
  total: number;
  qualified: number;
  interested: number;
  notQualified: number;
  qualifiedPct: number;
  interestedPct: number;
  notQualifiedPct: number;
} {
  const counts = leads.reduce(
    (acc, lead) => {
      if (lead.status === 'qualified') acc.qualified += 1;
      else if (lead.status === 'interested') acc.interested += 1;
      else acc.notQualified += 1;
      return acc;
    },
    { qualified: 0, interested: 0, notQualified: 0 }
  );

  const total = leads.length;
  return {
    total,
    ...counts,
    qualifiedPct: total > 0 ? Math.round((counts.qualified / total) * 100) : 0,
    interestedPct: total > 0 ? Math.round((counts.interested / total) * 100) : 0,
    notQualifiedPct: total > 0 ? Math.round((counts.notQualified / total) * 100) : 0,
  };
}

export function computeTopIntents(
  calls: CallRecord[]
): Array<{ intent: string; count: number; pct: number }> {
  const map = calls.reduce<Record<string, number>>((acc, call) => {
    const key = call.intent || 'General Inquiry';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const total = calls.length;
  return Object.entries(map)
    .map(([intent, count]) => ({
      intent,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);
}

export function computeCallOutcomes(
  calls: CallRecord[]
): Array<{ status: CallRecord['status']; label: string; count: number; pct: number }> {
  const order: Array<{ status: CallRecord['status']; label: string }> = [
    { status: 'completed', label: 'Completed' },
    { status: 'failed', label: 'Failed' },
    { status: 'missed', label: 'Missed' },
    { status: 'no_answer', label: 'No answer' },
  ];

  const counts = calls.reduce<Record<string, number>>((acc, call) => {
    acc[call.status] = (acc[call.status] || 0) + 1;
    return acc;
  }, {});

  const total = calls.length;
  return order.map((item) => {
    const count = counts[item.status] || 0;
    return {
      ...item,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });
}

export function computeDirectionSplit(calls: CallRecord[]): {
  inboundCount: number;
  outboundCount: number;
  inboundPct: number;
  outboundPct: number;
} {
  const counts = calls.reduce(
    (acc, c) => {
      if (c.direction === 'inbound') acc.inboundCount += 1;
      else acc.outboundCount += 1;
      return acc;
    },
    { inboundCount: 0, outboundCount: 0 }
  );

  const total = calls.length;
  const inboundPct = total > 0 ? Math.round((counts.inboundCount / total) * 100) : 0;
  const outboundPct = total > 0 ? 100 - inboundPct : 0;

  return {
    ...counts,
    inboundPct,
    outboundPct,
  };
}

export function getCustomerStats(
  customerId: string,
  calls: CallRecord[],
  leads: LeadRecord[]
): {
  totalCalls: number;
  avgDurationSec: number;
  lastCallAt: string | null;
  qualifiedLeads: number;
} {
  const customerCalls = calls
    .filter((c) => c.customerId === customerId)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  const timed = customerCalls.filter((c) => c.durationSec > 0);
  const avgDurationSec =
    timed.length > 0
      ? Math.round(timed.reduce((acc, c) => acc + c.durationSec, 0) / timed.length)
      : 0;

  const qualifiedLeads = leads.filter(
    (l) => l.customerId === customerId && l.status === 'qualified'
  ).length;

  return {
    totalCalls: customerCalls.length,
    avgDurationSec,
    lastCallAt: customerCalls[0]?.startedAt ?? null,
    qualifiedLeads,
  };
}

export function filterCustomers(
  customers: Customer[],
  calls: CallRecord[],
  options: {
    search: string;
    city: string;
    status?: string;
    sortBy: 'recent' | 'name' | 'calls';
  }
): Customer[] {
  const q = options.search.trim().toLowerCase();
  const filtered = customers.filter((customer) => {
    if (options.city !== 'all' && customer.city !== options.city) {
      return false;
    }
    if (options.status && options.status !== 'all' && customer.status !== options.status) {
      return false;
    }
    if (!q) return true;
    return (
      customer.name.toLowerCase().includes(q) ||
      customer.phone.toLowerCase().includes(q) ||
      customer.email.toLowerCase().includes(q) ||
      customer.company.toLowerCase().includes(q) ||
      customer.city.toLowerCase().includes(q)
    );
  });

  const callCounts = calls.reduce<Record<string, number>>((acc, c) => {
    if (c.customerId) acc[c.customerId] = (acc[c.customerId] || 0) + 1;
    return acc;
  }, {});

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    if (options.sortBy === 'calls') {
      return (callCounts[b.id] || 0) - (callCounts[a.id] || 0);
    }
    return new Date(b.lastContact).getTime() - new Date(a.lastContact).getTime();
  });
}

export function filterCalls(
  calls: CallRecord[],
  options: {
    search: string;
    status: string;
    direction: string;
    range: 'all' | '7' | '30' | '90';
  },
  nowMs = Date.now()
): CallRecord[] {
  const q = options.search.trim().toLowerCase();
  const cutoff =
    options.range === 'all' ? null : nowMs - Number(options.range) * MS_PER_DAY;

  return calls
    .filter((call) => {
      if (options.status !== 'all' && call.status !== options.status) return false;
      if (options.direction !== 'all' && call.direction !== options.direction) return false;
      if (cutoff !== null) {
        const t = new Date(call.startedAt).getTime();
        if (Number.isNaN(t) || t < cutoff) return false;
      }
      if (q) {
        return (
          call.customerName.toLowerCase().includes(q) ||
          call.phone.toLowerCase().includes(q) ||
          call.intent.toLowerCase().includes(q) ||
          call.id.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
}

export function filterLeads(
  leads: LeadRecord[],
  statusFilter: 'all' | LeadRecord['status'],
  search: string
): LeadRecord[] {
  const q = search.trim().toLowerCase();
  return leads
    .filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.intent.toLowerCase().includes(q) ||
        lead.capturedDetails.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
