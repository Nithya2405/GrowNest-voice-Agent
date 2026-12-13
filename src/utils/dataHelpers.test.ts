import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calls, customers, kpis, leads, transcripts, trends } from '../data/mock.js';
import {
  computeCallOutcomes,
  computeDirectionSplit,
  computeKpis,
  computeLeadBreakdown,
  computeTopIntents,
  filterCalls,
  filterCustomers,
  filterLeads,
  getCustomerStats,
} from './dataHelpers.ts';
import {
  buildCallsCsv,
  buildCustomersCsv,
  formatCount,
  formatDurationMmSs,
  formatShortDateTime,
  getInitials,
} from './formatters.ts';
import { mergeWorkspaceState } from './storage.ts';

describe('formatters', () => {
  it('formats mm:ss durations and thousands counts accurately', () => {
    assert.equal(formatDurationMmSs(234), '03:54');
    assert.equal(formatDurationMmSs(0), '00:00');
    assert.equal(formatDurationMmSs(null), '00:00');
    assert.equal(formatCount(2847), '2,847');
    assert.equal(getInitials('Priya Sharma'), 'PS');
  });

  it('formats short dates as "12 Dec, 10:24" style', () => {
    const sample = new Date(2026, 11, 12, 10, 24, 0).toISOString();
    assert.equal(formatShortDateTime(sample), '12 Dec, 10:24');
  });

  it('exports valid CSV with escaped commas and quotes', () => {
    const csv = buildCallsCsv([
      {
        ...calls[0],
        customerName: 'Sharma, "Priya"',
      },
    ]);
    assert.ok(csv.includes('"Sharma, ""Priya"""'));
    assert.ok(csv.startsWith('Call ID,Customer,Phone,Direction'));

    const custCsv = buildCustomersCsv([customers[0]], { [customers[0].id]: 3 });
    assert.ok(custCsv.startsWith('Customer ID,Name,Phone,Email'));
    assert.ok(custCsv.includes(',3,'));
  });
});

describe('mock data and reduce/filter helpers', () => {
  it('exposes populated mock collections and derived KPI/trend windows', () => {
    assert.ok(customers.length >= 10);
    assert.ok(calls.length >= 20);
    assert.ok(leads.length >= 10);
    assert.ok(kpis[90].totalCalls >= kpis[30].totalCalls);
    assert.ok(kpis[30].totalCalls >= kpis[7].totalCalls);
    assert.equal(trends[7].length, 7);
    assert.equal(trends[30].length, 10);
    assert.equal(trends[90].length, 12);
  });

  it('stores Tamil call transcripts in readable Tanglish without Tamil Unicode script', () => {
    const tamilEntries = transcripts.filter((entry) => entry.language === 'ta');
    assert.ok(tamilEntries.length >= 3);
    for (const entry of tamilEntries) {
      assert.equal(/[\u0B80-\u0BFF]/.test(entry.text), false);
    }
  });

  it('computes KPIs dynamically when underlying calls/leads change', () => {
    const now = Date.now();
    const base = computeKpis(calls, leads, 7, now);
    const extraCall = {
      ...calls[0],
      id: 'call-extra',
      startedAt: new Date(now - 60_000).toISOString(),
      durationSec: 120,
    };
    const updated = computeKpis([extraCall, ...calls], leads, 7, now);
    assert.equal(updated.totalCalls, base.totalCalls + 1);
  });

  it('computes lead breakdown, intents, outcomes, and direction split summing cleanly', () => {
    const breakdown = computeLeadBreakdown(leads);
    assert.equal(
      breakdown.qualified + breakdown.interested + breakdown.notQualified,
      breakdown.total
    );

    const intents = computeTopIntents(calls);
    assert.ok(intents.length > 0);
    assert.equal(
      intents.reduce((sum, item) => sum + item.count, 0),
      calls.length
    );

    const outcomes = computeCallOutcomes(calls);
    assert.equal(outcomes.length, 4);

    const split = computeDirectionSplit(calls);
    assert.equal(split.inboundCount + split.outboundCount, calls.length);
    assert.equal(split.inboundPct + split.outboundPct, 100);
  });

  it('filters customers, calls, and leads accurately and computes customer stats', () => {
    const chennai = filterCustomers(customers, calls, {
      search: '',
      city: 'Chennai',
      status: 'vip',
      sortBy: 'name',
    });
    assert.ok(chennai.every((c) => c.city === 'Chennai' && c.status === 'vip'));

    const failedCalls = filterCalls(calls, {
      search: '',
      status: 'failed',
      direction: 'all',
      range: 'all',
    });
    assert.ok(failedCalls.every((c) => c.status === 'failed'));

    const qualifiedLeads = filterLeads(leads, 'qualified', '');
    assert.ok(qualifiedLeads.every((l) => l.status === 'qualified'));

    const stats = getCustomerStats('cust-101', calls, leads);
    assert.ok(stats.totalCalls >= 2);
    assert.ok(stats.avgDurationSec > 0);
  });

  it('safely merges partial stored workspace state with seeded defaults', () => {
    const defaults = {
      customers,
      calls,
      transcripts: [],
      leads,
      settings: {
        agentName: 'GrowNest AI Assistant',
        defaultLanguage: 'en' as const,
        secondaryLanguage: 'ta' as const,
        apiBaseUrl: '/api',
        businessType: 'Multi-city SMB & Enterprise',
      },
      authUser: { name: 'Nithya Sundari', email: 'nithya@grownest.ai', role: 'Voice Ops Lead' },
      readNotificationIds: [],
    };
    const merged = mergeWorkspaceState(
      { settings: { agentName: 'Custom Agent' }, readNotificationIds: ['n1'] },
      defaults
    );
    assert.equal(merged.settings.agentName, 'Custom Agent');
    assert.equal(merged.settings.defaultLanguage, 'en');
    assert.deepEqual(merged.readNotificationIds, ['n1']);
    assert.equal(merged.customers.length, customers.length);
  });
});
