import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Clock,
  Pencil,
  Phone,
  PhoneCall,
  Trash2,
} from 'lucide-react';
import { CallDetailDialog } from '../components/calls/CallDetailDialog';
import { CallRow } from '../components/calls/CallRow';
import { EditCustomerDialog } from '../components/customers/EditCustomerDialog';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { KpiStatCard } from '../components/ui/KpiStatCard';
import { StatusPill } from '../components/ui/StatusPill';
import type {
  CallRecord,
  Customer,
  LeadRecord,
  TranscriptEntry,
} from '../types/domain';
import { getCustomerStats } from '../utils/dataHelpers';
import {
  formatCount,
  formatDurationMmSs,
  formatShortDateTime,
  getInitials,
} from '../utils/formatters';

interface CustomerDetailScreenProps {
  customer: Customer | null;
  calls: CallRecord[];
  leads: LeadRecord[];
  transcripts: TranscriptEntry[];
  onBack: () => void;
  onStartCall: (customerId: string) => void;
  onFollowUpCall: (call: CallRecord) => void;
  onQualifyCall: (callId: string) => Promise<void>;
  onUpdateCustomer: (updated: Customer) => void;
  onAddNote: (customerId: string, noteText: string) => void;
  onDeleteNote: (customerId: string, noteId: string) => void;
}

const STATUS_LABELS: Record<Customer['status'], string> = {
  vip: 'VIP',
  active: 'Active',
  lead: 'Lead',
  inactive: 'Inactive',
};

export function CustomerDetailScreen({
  customer,
  calls,
  leads,
  transcripts,
  onBack,
  onStartCall,
  onFollowUpCall,
  onQualifyCall,
  onUpdateCustomer,
  onAddNote,
  onDeleteNote,
}: CustomerDetailScreenProps) {
  const [editOpen, setEditOpen] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null);

  const customerCalls = useMemo(() => {
    if (!customer) return [];
    return calls
      .filter((c) => c.customerId === customer.id)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
  }, [customer, calls]);

  const stats = useMemo(() => {
    if (!customer) {
      return { totalCalls: 0, avgDurationSec: 0, lastCallAt: null, qualifiedLeads: 0 };
    }
    return getCustomerStats(customer.id, calls, leads);
  }, [customer, calls, leads]);

  if (!customer) {
    return (
      <EmptyState
        icon={<Phone className="h-5 w-5" />}
        title="Customer not found"
        description="This customer record may have been removed."
        action={
          <Button variant="secondary" size="sm" onClick={onBack}>
            Back to customers
          </Button>
        }
      />
    );
  }

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    onAddNote(customer.id, noteInput.trim());
    setNoteInput('');
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-brand-600 hover:text-brand-700 min-h-[40px] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to customers
      </button>

      {/* Header Card */}
      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="h-14 w-14 rounded-full bg-brand-100 text-brand-800 font-display text-lg font-bold flex items-center justify-center shrink-0">
            {getInitials(customer.name)}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] font-bold text-heading truncate">
                {customer.name}
              </h1>
              <StatusPill label={STATUS_LABELS[customer.status]} />
            </div>
            <p className="mt-1 text-[13px] text-muted truncate">
              {customer.company} · {customer.city} ·{' '}
              <span className="font-mono tabular-nums">{customer.phone}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 shrink-0">
          <Button
            variant="secondary"
            onClick={() => onStartCall(customer.id)}
            icon={<PhoneCall className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Call
          </Button>
          <Button
            variant="secondary"
            onClick={() => setEditOpen(true)}
            icon={<Pencil className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Edit
          </Button>
        </div>
      </Card>

      {/* 4-up Stat Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiStatCard
          label="Total calls"
          value={formatCount(stats.totalCalls)}
          icon={<Phone className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Avg. duration"
          value={formatDurationMmSs(stats.avgDurationSec)}
          icon={<Clock className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Last call"
          value={stats.lastCallAt ? formatShortDateTime(stats.lastCallAt) : '—'}
          icon={<PhoneCall className="h-5 w-5" />}
        />
        <KpiStatCard
          label="Qualified leads"
          value={formatCount(stats.qualifiedLeads)}
          icon={<Award className="h-5 w-5" />}
        />
      </div>

      {/* Customer Calls & Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <Card className="lg:col-span-2">
          <h2 className="text-[15px] font-semibold text-heading mb-4">
            Call history ({customerCalls.length})
          </h2>

          {customerCalls.length === 0 ? (
            <EmptyState
              icon={<Phone className="h-5 w-5" />}
              title="No calls recorded"
              description="Place a call to this customer to log transcripts and qualification results."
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
                    {customerCalls.map((call) => (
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
                {customerCalls.map((call) => (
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

        <Card className="lg:col-span-1 space-y-4">
          <h2 className="text-[15px] font-semibold text-heading">Notes</h2>

          <form onSubmit={handleSaveNote} className="space-y-3">
            <label htmlFor="customer-note-input" className="sr-only">
              Add customer note
            </label>
            <textarea
              id="customer-note-input"
              rows={3}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Write a timestamped account note…"
              className="w-full p-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
            <Button type="submit" disabled={!noteInput.trim()} className="w-full">
              Save note
            </Button>
          </form>

          {customer.notes.length === 0 ? (
            <p className="text-xs text-muted pt-2 border-t border-border">
              No saved notes yet.
            </p>
          ) : (
            <ul className="space-y-3 pt-3 border-t border-border">
              {customer.notes.map((note) => (
                <li
                  key={note.id}
                  className="p-3 rounded-[12px] bg-page border border-border text-xs space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-body leading-relaxed">{note.text}</p>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(customer.id, note.id)}
                      aria-label="Delete note"
                      className="text-muted hover:text-status-danger p-1 rounded cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-[11px] text-muted tabular-nums">
                    {note.author} · {formatShortDateTime(note.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <EditCustomerDialog
        customer={editOpen ? customer : null}
        onClose={() => setEditOpen(false)}
        onSave={onUpdateCustomer}
      />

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
