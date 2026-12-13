import React, { useEffect, useState } from 'react';
import { ArrowLeft, Award, PhoneCall, Trash2, User } from 'lucide-react';
import { CallDetailDialog } from '../components/calls/CallDetailDialog';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { ScoreRing } from '../components/ui/ScoreRing';
import { StatusPill } from '../components/ui/StatusPill';
import type { CallRecord, LeadRecord, LeadStatus, TranscriptEntry } from '../types/domain';
import { formatShortDateTime } from '../utils/formatters';

interface LeadDetailScreenProps {
  lead: LeadRecord | null;
  relatedCall: CallRecord | null;
  transcripts: TranscriptEntry[];
  onBack: () => void;
  onOpenCustomer: (customerId: string) => void;
  onStartCall: (customerId: string, callId?: string) => void;
  onFollowUpCall: (call: CallRecord) => void;
  onQualifyCall: (callId: string) => Promise<void>;
  onUpdateLeadStatus: (leadId: string, status: LeadStatus) => void;
  onSaveLeadNote: (leadId: string, notes: string) => void;
  onDeleteLead: (leadId: string) => void;
}

const STATUS_LABELS: Record<LeadRecord['status'], string> = {
  qualified: 'Qualified',
  interested: 'Interested',
  not_qualified: 'Not qualified',
};

const STATUS_OPTIONS: Array<{ id: LeadStatus; label: string }> = [
  { id: 'qualified', label: 'Qualified' },
  { id: 'interested', label: 'Interested' },
  { id: 'not_qualified', label: 'Not qualified' },
];

export function LeadDetailScreen({
  lead,
  relatedCall,
  transcripts,
  onBack,
  onOpenCustomer,
  onStartCall,
  onFollowUpCall,
  onQualifyCall,
  onUpdateLeadStatus,
  onSaveLeadNote,
  onDeleteLead,
}: LeadDetailScreenProps) {
  const [noteDraft, setNoteDraft] = useState(lead?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [callDialogOpen, setCallDialogOpen] = useState(false);

  useEffect(() => {
    setNoteDraft(lead?.notes ?? '');
  }, [lead]);

  if (!lead) {
    return (
      <EmptyState
        icon={<Award className="h-5 w-5" />}
        title="Lead not found"
        description="The requested lead record could not be located."
        action={
          <Button variant="secondary" size="sm" onClick={onBack}>
            Back to leads
          </Button>
        }
      />
    );
  }

  const handleSaveNotes = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      onSaveLeadNote(lead.id, noteDraft.trim());
      setSaving(false);
    }, 150);
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-[13px] font-semibold text-brand-600 hover:text-brand-700 min-h-[40px] cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to leads
      </button>

      {/* Header Card */}
      <Card className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4">
          <ScoreRing score={lead.score} size={76} />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] font-bold text-heading">{lead.name}</h1>
              <StatusPill label={STATUS_LABELS[lead.status]} />
            </div>
            <p className="mt-1 text-[13px] text-muted">
              <span className="font-mono tabular-nums">{lead.phone}</span> · {lead.intent} ·{' '}
              <span className="tabular-nums">{formatShortDateTime(lead.createdAt)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
          {lead.customerId && (
            <Button
              variant="secondary"
              onClick={() => onOpenCustomer(lead.customerId)}
              icon={<User className="h-4 w-4" aria-hidden="true" />}
              className="w-full sm:w-auto"
            >
              View customer
            </Button>
          )}
          {relatedCall && (
            <Button
              variant="secondary"
              onClick={() => setCallDialogOpen(true)}
              icon={<PhoneCall className="h-4 w-4" aria-hidden="true" />}
              className="w-full sm:w-auto"
            >
              Inspect call
            </Button>
          )}
          <Button
            onClick={() => onStartCall(lead.customerId, lead.callId)}
            icon={<PhoneCall className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Call lead
          </Button>
          <Button
            variant="danger"
            onClick={() => onDeleteLead(lead.id)}
            icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
            className="w-full sm:w-auto"
          >
            Delete
          </Button>
        </div>
      </Card>

      {/* Status Switcher */}
      <Card className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-[14px] font-semibold text-heading">Qualification stage</h2>
          <p className="text-xs text-muted mt-0.5">
            Update status to reflect sales review or post-call follow-up.
          </p>
        </div>

        <div
          role="group"
          aria-label="Update lead status"
          className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-page border border-border rounded-[12px]"
        >
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onUpdateLeadStatus(lead.id, opt.id)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                lead.status === opt.id
                  ? 'bg-brand-600 text-card'
                  : 'text-muted hover:text-heading hover:bg-hover-tint'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Detail Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <h2 className="text-[15px] font-semibold text-heading pb-3 border-b border-border">
            Qualification details
          </h2>
          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Budget</dt>
              <dd className="mt-1 font-semibold text-heading">{lead.budget}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Timeline</dt>
              <dd className="mt-1 font-semibold text-heading">{lead.timeline}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">
                Requirement
              </dt>
              <dd className="mt-1 text-body">{lead.requirement}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Location</dt>
              <dd className="mt-1 text-body">{lead.location}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h2 className="text-[15px] font-semibold text-heading pb-3 border-b border-border">
            Conversation summary
          </h2>
          <p className="mt-4 text-[13px] text-body leading-relaxed">{lead.summary}</p>
        </Card>
      </div>

      {/* Notes */}
      <Card>
        <h2 className="text-[15px] font-semibold text-heading mb-3">Notes</h2>
        <form onSubmit={handleSaveNotes} className="space-y-3">
          <label htmlFor="lead-notes-textarea" className="sr-only">
            Lead qualification notes
          </label>
          <textarea
            id="lead-notes-textarea"
            rows={3}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Add follow-up context or sales handoff notes…"
            className="w-full p-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          <div className="flex justify-end">
            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              Save note
            </Button>
          </div>
        </form>
      </Card>

      <CallDetailDialog
        call={callDialogOpen ? relatedCall : null}
        transcripts={transcripts}
        onClose={() => setCallDialogOpen(false)}
        onFollowUpCall={onFollowUpCall}
        onQualifyCall={onQualifyCall}
      />
    </div>
  );
}
