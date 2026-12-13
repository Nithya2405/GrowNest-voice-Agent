import React, { useEffect, useRef, useState } from 'react';
import { Award, Bot, Loader2, PhoneCall, Square, User, Volume2 } from 'lucide-react';
import type { CallRecord, TranscriptEntry } from '../../types/domain';
import { requestVoiceTts } from '../../utils/api';
import { formatDurationMmSs, formatShortDateTime } from '../../utils/formatters';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { StatusPill } from '../ui/StatusPill';

interface CallDetailDialogProps {
  call: CallRecord | null;
  transcripts: TranscriptEntry[];
  onClose: () => void;
  onFollowUpCall?: (call: CallRecord) => void;
  onQualifyCall?: (callId: string) => Promise<void>;
}

const STATUS_LABELS: Record<CallRecord['status'], string> = {
  completed: 'Completed',
  active: 'Active',
  failed: 'Failed',
  missed: 'Missed',
  no_answer: 'No answer',
};

export function CallDetailDialog({
  call,
  transcripts,
  onClose,
  onFollowUpCall,
  onQualifyCall,
}: CallDetailDialogProps) {
  const [qualifying, setQualifying] = useState(false);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const callTranscripts = call
    ? transcripts.filter((entry) => entry.callId === call.id)
    : [];

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [call?.id]);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setLoadingAudioId(null);
    setPlayingId(null);
  };

  const handlePlayMessage = async (entry: TranscriptEntry) => {
    if (playingId === entry.id && audioRef.current) {
      stopAudio();
      return;
    }

    stopAudio();
    setAudioError(null);
    setLoadingAudioId(entry.id);
    try {
      const { audioBase64, mimeType } = await requestVoiceTts({
        text: entry.text,
        spokenText: entry.spokenText,
        language: entry.language,
      });
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      setLoadingAudioId(null);
      setPlayingId(entry.id);
      audio.onended = () => {
        if (audioRef.current === audio) audioRef.current = null;
        setPlayingId(null);
      };
      audio.onerror = () => {
        if (audioRef.current === audio) audioRef.current = null;
        setPlayingId(null);
      };
      await audio.play();
    } catch (err) {
      setLoadingAudioId(null);
      setPlayingId(null);
      setAudioError(err instanceof Error ? err.message : 'Unable to play voice audio.');
    }
  };

  const handleQualify = async () => {
    if (!call || !onQualifyCall) return;
    setQualifying(true);
    try {
      await onQualifyCall(call.id);
    } finally {
      setQualifying(false);
    }
  };

  return (
    <Dialog
      open={call !== null}
      onClose={onClose}
      title={call ? call.customerName : 'Call details'}
      subtitle={call ? `${call.phone} · ${call.id}` : undefined}
      maxWidthClass="max-w-2xl"
    >
      {call && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
            <div className="flex items-center gap-2">
              <StatusPill label={STATUS_LABELS[call.status]} />
              <StatusPill label={call.direction === 'inbound' ? 'Inbound' : 'Outbound'} />
            </div>
            <span className="text-xs font-mono text-muted tabular-nums">
              {call.provider}
            </span>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-[13px]">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Direction</dt>
              <dd className="mt-1 font-medium text-heading capitalize">{call.direction}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Duration</dt>
              <dd className="mt-1 font-mono font-medium text-heading tabular-nums">
                {formatDurationMmSs(call.durationSec)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Started</dt>
              <dd className="mt-1 font-medium text-heading tabular-nums">
                {formatShortDateTime(call.startedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Intent</dt>
              <dd className="mt-1 font-medium text-heading">{call.intent}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Outcome</dt>
              <dd className="mt-1 font-medium text-heading">{call.outcome}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Lead score</dt>
              <dd className="mt-1 font-mono font-semibold text-brand-600 tabular-nums">
                {call.leadScore !== null ? `${call.leadScore}/100` : '—'}
              </dd>
            </div>
          </dl>

          {call.summary && (
            <div className="p-4 rounded-[14px] bg-page border border-border">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                Call summary
              </p>
              <p className="mt-1.5 text-[13px] text-body leading-relaxed">{call.summary}</p>
            </div>
          )}

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted mb-3">
              Transcript ({callTranscripts.length} messages)
            </p>
            {callTranscripts.length === 0 ? (
              <p className="text-[13px] text-muted py-4 text-center border border-dashed border-border rounded-[12px]">
                No verbatim transcript lines recorded for this call outcome.
              </p>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {callTranscripts.map((item) => {
                  const isAgent = item.speaker === 'agent';
                  return (
                    <div
                      key={item.id}
                      className={`flex items-start gap-2.5 ${
                        isAgent ? '' : 'flex-row-reverse'
                      }`}
                    >
                      <div
                        className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${
                          isAgent
                            ? 'bg-brand-50 text-brand-600 border border-brand-200'
                            : 'bg-brand-600 text-card'
                        }`}
                        aria-hidden="true"
                      >
                        {isAgent ? (
                          <Bot className="h-3.5 w-3.5" />
                        ) : (
                          <User className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div
                        className={`max-w-[82%] rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                          isAgent
                            ? 'bg-card border border-border text-body'
                            : 'bg-brand-50 border border-brand-100 text-heading'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 text-[11px] text-muted mb-1">
                          <span className="font-semibold text-heading">
                            {isAgent ? 'GrowNest AI' : call.customerName}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums">
                              {formatShortDateTime(item.timestamp)}
                            </span>
                            {isAgent && (
                              <button
                                type="button"
                                onClick={() => void handlePlayMessage(item)}
                                aria-label={
                                  playingId === item.id ? 'Stop voice audio' : 'Listen to voice audio'
                                }
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[8px] border border-border bg-page text-[10px] font-medium text-brand-700 hover:bg-brand-50 cursor-pointer"
                              >
                                {loadingAudioId === item.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                ) : playingId === item.id ? (
                                  <Square className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  <Volume2 className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span>{playingId === item.id ? 'Stop' : 'Listen'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <p>{item.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {audioError && (
              <p role="alert" className="mt-2 text-xs font-medium text-status-danger">
                {audioError}
              </p>
            )}
          </div>

          {(onFollowUpCall || (onQualifyCall && callTranscripts.length > 0)) && (
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-border">
              {onQualifyCall && callTranscripts.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={qualifying}
                  onClick={() => void handleQualify()}
                  icon={<Award className="h-4 w-4" aria-hidden="true" />}
                  className="w-full sm:w-auto"
                >
                  Qualify with AI
                </Button>
              )}
              {onFollowUpCall && (
                <Button
                  size="sm"
                  onClick={() => {
                    onClose();
                    onFollowUpCall(call);
                  }}
                  icon={<PhoneCall className="h-4 w-4" aria-hidden="true" />}
                  className="w-full sm:w-auto"
                >
                  Follow up in Live Call
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
