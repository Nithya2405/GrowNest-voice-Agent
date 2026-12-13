import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Grid,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneForwarded,
  PhoneOff,
  Play,
  Send,
  Square,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import type {
  AppSettings,
  CallRecord,
  Customer,
  SupportedLanguage,
  TranscriptEntry,
} from '../types/domain';
import {
  requestAgentReply,
  requestVoiceTranscribe,
  requestVoiceTts,
} from '../utils/api';
import { formatDurationMmSs, formatShortDateTime } from '../utils/formatters';

interface LiveCallScreenProps {
  customers: Customer[];
  calls: CallRecord[];
  transcripts: TranscriptEntry[];
  settings: AppSettings;
  preselectedCustomerId: string | null;
  preselectedCallId?: string | null;
  onAddCall: (call: CallRecord) => void;
  onUpdateCall: (callId: string, patch: Partial<CallRecord>) => void;
  onAppendTranscript: (entry: TranscriptEntry) => void;
  onQualifyCall: (callId: string, silent?: boolean) => Promise<void>;
  onNotify: (tone: 'success' | 'info' | 'warn' | 'danger', message: string) => void;
}

const WAVEFORM_HEIGHTS = [
  14, 22, 30, 18, 36, 26, 40, 20, 32, 24, 38, 16,
  28, 36, 22, 34, 18, 30, 24, 38, 20, 28, 16, 22,
];

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function LiveCallScreen({
  customers,
  calls,
  transcripts,
  settings,
  preselectedCustomerId,
  preselectedCallId,
  onAddCall,
  onUpdateCall,
  onAppendTranscript,
  onQualifyCall,
  onNotify,
}: LiveCallScreenProps) {
  const [mode, setMode] = useState<'idle' | 'voice' | 'text'>('idle');
  const [dialInput, setDialInput] = useState('+91 98401 44210');
  const [activeNumber, setActiveNumber] = useState('+91 98401 44210');
  const [activeCallId, setActiveCallId] = useState<string>(calls[0]?.id ?? 'call-9024');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [onHold, setOnHold] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [dtmfDigits, setDtmfDigits] = useState('');
  const [transferTarget, setTransferTarget] = useState('');
  const [controlError, setControlError] = useState<string | null>(null);

  const [rightTab, setRightTab] = useState<'transcript' | 'customer'>('transcript');
  const [language, setLanguage] = useState<SupportedLanguage>(settings.defaultLanguage);
  const [messageText, setMessageText] = useState('');
  const [generating, setGenerating] = useState(false);
  const [qualifying, setQualifying] = useState(false);
  const [voiceSpeakEnabled, setVoiceSpeakEnabled] = useState(
    settings.voiceAutoSpeak ?? true
  );
  const [listeningMic, setListeningMic] = useState(false);
  const [transcribingMic, setTranscribingMic] = useState(false);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playbackSeqRef = useRef(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    setLanguage(settings.defaultLanguage);
  }, [settings.defaultLanguage]);

  useEffect(() => {
    if (preselectedCallId) {
      const targetCall = calls.find((c) => c.id === preselectedCallId);
      if (targetCall) {
        setActiveCallId(targetCall.id);
        setDialInput(targetCall.phone);
        setActiveNumber(targetCall.phone);
        setLanguage(targetCall.language);
        return;
      }
    }
    if (!preselectedCustomerId) return;
    const customer = customers.find((c) => c.id === preselectedCustomerId);
    if (!customer) return;
    setDialInput(customer.phone);
    setActiveNumber(customer.phone);
    const latest = calls.find((c) => c.customerId === customer.id);
    if (latest) {
      setActiveCallId(latest.id);
    }
  }, [preselectedCustomerId, preselectedCallId, customers, calls]);

  useEffect(() => {
    if (mode !== 'voice' || onHold) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [mode, onHold]);

  const stopAudioPlayback = useCallback(() => {
    playbackSeqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setLoadingAudioId(null);
    setPlayingMessageId(null);
  }, []);

  const stopMicRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore recorder stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setListeningMic(false);
  }, []);

  const stopSpeech = useCallback(() => {
    stopAudioPlayback();
    stopMicRecording();
  }, [stopAudioPlayback, stopMicRecording]);

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  const playNaturalVoice = useCallback(
    async (
      text: string,
      lang: SupportedLanguage,
      spokenText: string | undefined,
      messageId: string,
      forcePlay = false
    ) => {
      if (!forcePlay && (!voiceSpeakEnabled || mode !== 'voice' || onHold)) {
        return;
      }

      if (playingMessageId === messageId && audioRef.current) {
        stopAudioPlayback();
        return;
      }

      stopAudioPlayback();
      const seq = playbackSeqRef.current;
      setLoadingAudioId(messageId);

      try {
        const { audioBase64, mimeType } = await requestVoiceTts({
          text,
          spokenText,
          language: lang,
          voiceName: settings.voiceName ?? 'Zephyr',
        });

        if (seq !== playbackSeqRef.current) return;

        const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
        audioRef.current = audio;
        setLoadingAudioId(null);
        setPlayingMessageId(messageId);

        audio.onended = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
          }
          setPlayingMessageId((curr) => (curr === messageId ? null : curr));
        };
        audio.onerror = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
          }
          setPlayingMessageId((curr) => (curr === messageId ? null : curr));
        };

        await audio.play().catch(() => {
          setPlayingMessageId(null);
        });
      } catch (err) {
        if (seq !== playbackSeqRef.current) return;
        setLoadingAudioId(null);
        setPlayingMessageId(null);
        if (forcePlay) {
          onNotify(
            'warn',
            err instanceof Error ? err.message : 'Unable to generate voice audio.'
          );
        }
      }
    },
    [
      voiceSpeakEnabled,
      mode,
      onHold,
      playingMessageId,
      stopAudioPlayback,
      settings.voiceName,
      onNotify,
    ]
  );

  const activeCall = useMemo(
    () => calls.find((c) => c.id === activeCallId) ?? null,
    [calls, activeCallId]
  );

  const linkedCustomer = useMemo(() => {
    if (activeCall?.customerId) {
      return customers.find((c) => c.id === activeCall.customerId) ?? null;
    }
    const clean = activeNumber.replace(/\s+/g, '');
    return customers.find((c) => c.phone.replace(/\s+/g, '') === clean) ?? null;
  }, [activeCall, activeNumber, customers]);

  const activeMessages = useMemo(
    () => transcripts.filter((t) => t.callId === activeCallId),
    [transcripts, activeCallId]
  );

  useEffect(() => {
    const el = messagesContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeMessages.length, generating]);

  const startSession = (nextMode: 'voice' | 'text', phoneValue: string) => {
    const cleanPhone = phoneValue.trim();
    if (nextMode === 'voice' && cleanPhone.replace(/\D/g, '').length < 7) {
      setControlError('Enter a valid phone number before dialing.');
      return;
    }

    stopSpeech();
    setControlError(null);
    setMuted(false);
    setOnHold(false);
    setTransferOpen(false);
    setKeypadOpen(false);
    setDtmfDigits('');
    setElapsedSec(0);
    setMode(nextMode);

    const matched = customers.find(
      (c) => c.phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, '')
    );

    const newCallId = `call-${Date.now().toString().slice(-4)}`;
    const nowIso = new Date().toISOString();
    const firstName = matched ? ` ${matched.name.split(' ')[0]}` : '';
    const greeting =
      language === 'ta'
        ? `Vanakkam${firstName}! Naan ${settings.agentName} pesuren. Ungalukku innaikku eppadi help panna mudiyum?`
        : `Hello${firstName}! This is ${settings.agentName}. How can I assist you today?`;
    const greetingSpoken =
      language === 'ta'
        ? `வணக்கம்${firstName}! நான் ${settings.agentName} பேசுகிறேன். உங்களுக்கு இன்னைக்கு எப்படி ஹெல்ப் பண்ண முடியும்?`
        : undefined;

    const newCall: CallRecord = {
      id: newCallId,
      customerId: matched?.id ?? null,
      customerName: matched?.name ?? (cleanPhone || 'Guest Caller'),
      phone: cleanPhone || '+91 98000 00000',
      direction: nextMode === 'voice' ? 'outbound' : 'inbound',
      status: 'active',
      durationSec: 0,
      startedAt: nowIso,
      intent: nextMode === 'voice' ? 'Outbound Follow-up' : 'Text Testing',
      outcome: 'In Progress',
      leadScore: null,
      summary:
        nextMode === 'voice'
          ? 'Active live voice session.'
          : 'Live bilingual conversation session.',
      provider: 'Gemini Neural Voice',
      language,
    };

    const greetingMsgId = `tr-${Date.now()}`;
    onAddCall(newCall);
    onAppendTranscript({
      id: greetingMsgId,
      callId: newCallId,
      speaker: 'agent',
      text: greeting,
      spokenText: greetingSpoken,
      timestamp: nowIso,
      language,
    });
    setActiveNumber(newCall.phone);
    setActiveCallId(newCallId);

    if (nextMode === 'voice' && voiceSpeakEnabled) {
      void playNaturalVoice(greeting, language, greetingSpoken, greetingMsgId, true);
    }
  };

  const handleDial = (e: React.FormEvent) => {
    e.preventDefault();
    startSession('voice', dialInput);
  };

  const finalizeSession = async (reason: 'ended' | 'transferred', transferDest?: string) => {
    stopSpeech();
    const finalDuration = mode === 'voice' ? Math.max(elapsedSec, 1) : Math.max(activeMessages.length * 18, 12);
    const currentId = activeCallId;

    onUpdateCall(currentId, {
      status: 'completed',
      durationSec: finalDuration,
      outcome:
        reason === 'transferred' && transferDest
          ? `Transferred to ${transferDest}`
          : 'Completed',
    });

    setMode('idle');
    setMuted(false);
    setOnHold(false);
    setTransferOpen(false);
    setKeypadOpen(false);
    setControlError(null);

    if (reason === 'transferred' && transferDest) {
      onNotify('success', `Call transferred to ${transferDest}.`);
    } else {
      onNotify('info', `Session ended (${formatDurationMmSs(finalDuration)}).`);
    }

    if ((settings.autoQualify ?? true) && activeMessages.some((m) => m.speaker === 'customer')) {
      setQualifying(true);
      try {
        await onQualifyCall(currentId, true);
      } finally {
        setQualifying(false);
      }
    }
  };

  const handleHangUp = () => {
    void finalizeSession('ended');
  };

  const handleTransferSend = (e: React.FormEvent) => {
    e.preventDefault();
    const target = transferTarget.trim();
    if (target.replace(/\D/g, '').length < 7) {
      setControlError('Transfer failed: enter a valid destination number.');
      return;
    }
    setTransferTarget('');
    void finalizeSession('transferred', target);
  };

  const handleToggleTextSession = () => {
    if (mode === 'text') {
      void finalizeSession('ended');
    } else {
      startSession('text', dialInput);
    }
  };

  const sendMessageText = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || generating) return;

      let targetCallId = activeCallId;
      let currentHistory = activeMessages;

      if (mode === 'idle' && !activeCall) {
        const newCallId = `call-${Date.now().toString().slice(-4)}`;
        const nowIso = new Date().toISOString();
        onAddCall({
          id: newCallId,
          customerId: linkedCustomer?.id ?? null,
          customerName: linkedCustomer?.name ?? (dialInput.trim() || 'Guest Caller'),
          phone: dialInput.trim() || '+91 98000 00000',
          direction: 'inbound',
          status: 'active',
          durationSec: 0,
          startedAt: nowIso,
          intent: 'Text Testing',
          outcome: 'In Progress',
          leadScore: null,
          summary: 'Live bilingual conversation session.',
          provider: 'Gemini Neural Voice',
          language,
        });
        targetCallId = newCallId;
        setActiveCallId(newCallId);
        currentHistory = [];
      }

      if (mode === 'idle') {
        setMode('text');
      }

      setControlError(null);
      const userEntry: TranscriptEntry = {
        id: `tr-u-${Date.now()}`,
        callId: targetCallId,
        speaker: 'customer',
        text,
        timestamp: new Date().toISOString(),
        language,
      };
      onAppendTranscript(userEntry);
      setMessageText('');
      setGenerating(true);

      try {
        const { reply, spokenText } = await requestAgentReply({
          message: text,
          language,
          agentName: settings.agentName,
          businessType: settings.businessType,
          customPrompt: settings.customPrompt,
          customerContext: linkedCustomer
            ? {
                name: linkedCustomer.name,
                company: linkedCustomer.company,
                city: linkedCustomer.city,
                status: linkedCustomer.status,
              }
            : null,
          history: currentHistory.map((m) => ({
            speaker: m.speaker,
            text: m.text,
          })),
        });

        const agentMsgId = `tr-a-${Date.now()}`;
        onAppendTranscript({
          id: agentMsgId,
          callId: targetCallId,
          speaker: 'agent',
          text: reply,
          spokenText,
          timestamp: new Date().toISOString(),
          language,
        });

        if (mode === 'voice' && voiceSpeakEnabled && !onHold) {
          void playNaturalVoice(reply, language, spokenText, agentMsgId, true);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach Gemini AI.';
        setControlError(msg);
        onNotify('danger', msg);
      } finally {
        setGenerating(false);
      }
    },
    [
      generating,
      activeCallId,
      activeMessages,
      mode,
      activeCall,
      linkedCustomer,
      dialInput,
      language,
      settings.agentName,
      settings.businessType,
      settings.customPrompt,
      voiceSpeakEnabled,
      onHold,
      onAddCall,
      onAppendTranscript,
      playNaturalVoice,
      onNotify,
    ]
  );

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageText(messageText);
  };

  const handleToggleMicDictation = async () => {
    if (muted) {
      setControlError('Unmute microphone to record your voice.');
      return;
    }

    if (listeningMic) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setListeningMic(false);
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setControlError('Microphone audio recording is unavailable in this browser.');
      return;
    }

    setControlError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
      ];
      const supportedMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((track) => track.stop());
          mediaStreamRef.current = null;
        }
        mediaRecorderRef.current = null;
        setListeningMic(false);

        const recordedMime = recorder.mimeType || supportedMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: recordedMime });
        audioChunksRef.current = [];
        if (blob.size < 256) return;

        setTranscribingMic(true);
        try {
          const audioBase64 = await blobToBase64(blob);
          const { transcript } = await requestVoiceTranscribe({
            audioBase64,
            mimeType: recordedMime.split(';')[0],
            language,
          });
          const cleaned = transcript.trim();
          if (cleaned) {
            await sendMessageText(cleaned);
          } else {
            setControlError('No clear speech detected. Please try speaking again.');
          }
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : 'Unable to transcribe microphone audio.';
          setControlError(msg);
          onNotify('danger', msg);
        } finally {
          setTranscribingMic(false);
        }
      };

      recorder.onerror = () => {
        stopMicRecording();
        setControlError('Microphone recording encountered an error.');
      };

      recorder.start();
      setListeningMic(true);
    } catch {
      stopMicRecording();
      setControlError('Microphone permission denied or no microphone device found.');
    }
  };

  const handleManualQualify = async () => {
    if (!activeCallId || activeMessages.length === 0) {
      setControlError('Send at least one conversation message before qualifying.');
      return;
    }
    setQualifying(true);
    setControlError(null);
    try {
      await onQualifyCall(activeCallId, false);
    } finally {
      setQualifying(false);
    }
  };

  const isSessionActive = mode !== 'idle';
  const callStateTitle = transcribingMic
    ? 'Transcribing voice…'
    : listeningMic
      ? 'Recording voice…'
      : mode === 'voice'
        ? onHold
          ? 'Call on hold'
          : muted
            ? 'Microphone muted'
            : playingMessageId
              ? 'Speaking…'
              : 'Call connected'
        : mode === 'text'
          ? 'Text session active'
          : 'Ready to connect';

  const callSubtitle =
    mode === 'voice'
      ? `Voice call · ${formatDurationMmSs(elapsedSec)}`
      : mode === 'text'
        ? 'Gemini bilingual text session'
        : 'Select a customer or dial a number';

  return (
    <div className="flex flex-col gap-4 lg:h-full lg:min-h-0 lg:overflow-hidden">
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-heading">Live Call</h1>
          <p className="mt-1 text-[13px] text-muted">
            Place a live neural voice call, speak via mic, or test English &amp; Tamil (Tanglish) replies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setVoiceSpeakEnabled((prev) => {
                if (prev) {
                  stopAudioPlayback();
                }
                return !prev;
              });
            }}
            className="min-h-[40px] px-3 rounded-[12px] border border-border bg-card text-xs font-medium text-body hover:bg-hover-tint inline-flex items-center gap-2 cursor-pointer"
          >
            {voiceSpeakEnabled ? (
              <Volume2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-muted" aria-hidden="true" />
            )}
            <span>{voiceSpeakEnabled ? 'Voice audio on' : 'Voice audio off'}</span>
          </button>

          <Button
            variant="secondary"
            size="sm"
            loading={qualifying}
            disabled={activeMessages.length === 0}
            onClick={() => void handleManualQualify()}
            icon={<Award className="h-4 w-4" aria-hidden="true" />}
          >
            Qualify with AI
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:flex-1 lg:min-h-0 lg:items-stretch">
        {/* Left Control Panel (1/3) */}
        <Card className="lg:col-span-1 flex flex-col justify-between gap-3.5 lg:p-4 lg:h-full lg:min-h-0 lg:overflow-y-auto border-panel-edge">
          <div className="flex flex-col items-center text-center pt-1">
            {/* Concentric Circles scaled cleanly for single-frame desktop fit */}
            <div className="h-[196px] w-[196px] lg:h-[156px] lg:w-[156px] rounded-full bg-brand-50 flex items-center justify-center">
              <div className="h-[150px] w-[150px] lg:h-[120px] lg:w-[120px] rounded-full bg-brand-100/70 flex items-center justify-center">
                <div className="h-[110px] w-[110px] lg:h-[90px] lg:w-[90px] rounded-full bg-brand-100 flex items-center justify-center">
                  <button
                    type="button"
                    disabled={transcribingMic}
                    onClick={() => void handleToggleMicDictation()}
                    aria-label={listeningMic ? 'Stop voice recording' : 'Speak into microphone'}
                    className={`h-[80px] w-[80px] lg:h-[66px] lg:w-[66px] rounded-full bg-mic-gradient shadow-[var(--shadow-mic-glow)] flex items-center justify-center text-card cursor-pointer transition-transform hover:scale-105 disabled:opacity-70 ${
                      listeningMic ? 'ring-4 ring-brand-200' : ''
                    }`}
                  >
                    {transcribingMic ? (
                      <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                    ) : muted ? (
                      <MicOff className="h-7 w-7" aria-hidden="true" />
                    ) : listeningMic ? (
                      <Square className="h-6 w-6" aria-hidden="true" />
                    ) : (
                      <Mic className="h-7 w-7" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <h2 className="mt-3 text-[16px] font-semibold text-heading">{callStateTitle}</h2>
            <p className="mt-0.5 text-xs text-muted font-mono tabular-nums">{callSubtitle}</p>

            {/* Decorative 24-bar waveform */}
            <div
              className="mt-2.5 h-8 flex items-center justify-center gap-1"
              aria-hidden="true"
            >
              {WAVEFORM_HEIGHTS.map((height, idx) => (
                <span
                  key={idx}
                  className={`w-1 rounded-full transition-colors duration-200 ${
                    (isSessionActive && !onHold) || listeningMic || playingMessageId
                      ? 'bg-brand-400/70 animate-wave-bar'
                      : 'bg-border'
                  }`}
                  style={{
                    height: `${Math.round(height * 0.78)}px`,
                    animationDelay: `${(idx % 6) * 120}ms`,
                  }}
                />
              ))}
            </div>
            <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-faint">
              {listeningMic ? 'Tap square to send voice' : 'Tap mic to speak · Waveform is decorative'}
            </p>
          </div>

          {/* Dial Block + Customer Quick-Select */}
          <form onSubmit={handleDial} className="space-y-2.5 pt-3 border-t border-border">
            <div>
              <label
                htmlFor="live-customer-select"
                className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted mb-1"
              >
                CRM contact
              </label>
              <select
                id="live-customer-select"
                value={linkedCustomer?.id ?? ''}
                onChange={(e) => {
                  const chosen = customers.find((c) => c.id === e.target.value);
                  if (chosen) {
                    setDialInput(chosen.phone);
                    setActiveNumber(chosen.phone);
                  }
                }}
                className="w-full h-9 px-3 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              >
                <option value="">Custom number…</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dial-number-input"
                className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-muted mb-1"
              >
                Dial number
              </label>
              <div className="flex gap-2">
                <input
                  id="dial-number-input"
                  type="tel"
                  value={dialInput}
                  onChange={(e) => setDialInput(e.target.value)}
                  placeholder="+91 98401 44210"
                  className="flex-1 min-w-0 h-9 px-3.5 rounded-[12px] border border-border bg-card font-mono text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                />
                <Button
                  type="submit"
                  size="sm"
                  icon={<Phone className="h-4 w-4" aria-hidden="true" />}
                >
                  Call
                </Button>
              </div>
            </div>
          </form>

          {/* In-call Controls */}
          {mode === 'voice' && (
            <div className="space-y-2.5 pt-3 border-t border-border">
              <div className="flex items-center justify-between px-3 py-1.5 rounded-[12px] bg-page border border-border text-xs">
                <span className="font-medium text-heading">
                  Gemini Neural ({settings.voiceName ?? 'Zephyr'})
                </span>
                <span className="font-mono text-muted tabular-nums">{activeNumber}</span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMuted((prev) => {
                      if (!prev && listeningMic) {
                        stopMicRecording();
                      }
                      return !prev;
                    });
                  }}
                  className={`min-h-[52px] rounded-[12px] border border-border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    muted
                      ? 'bg-brand-50 text-brand-700 border-brand-200'
                      : 'bg-card text-body hover:bg-hover-tint'
                  }`}
                >
                  {muted ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="text-[11px] font-medium">
                    {muted ? 'Unmute' : 'Mute'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnHold((prev) => {
                      if (!prev) {
                        stopAudioPlayback();
                      }
                      return !prev;
                    });
                  }}
                  className={`min-h-[52px] rounded-[12px] border border-border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    onHold
                      ? 'bg-status-warn-bg text-status-warn border-status-warn/30'
                      : 'bg-card text-body hover:bg-hover-tint'
                  }`}
                >
                  {onHold ? (
                    <Play className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span className="text-[11px] font-medium">
                    {onHold ? 'Resume' : 'Hold'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTransferOpen((prev) => !prev);
                    setKeypadOpen(false);
                    setControlError(null);
                  }}
                  className={`min-h-[52px] rounded-[12px] border border-border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    transferOpen
                      ? 'bg-brand-50 text-brand-700 border-brand-200'
                      : 'bg-card text-body hover:bg-hover-tint'
                  }`}
                >
                  <PhoneForwarded className="h-4 w-4" aria-hidden="true" />
                  <span className="text-[11px] font-medium">Transfer</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setKeypadOpen((prev) => !prev);
                    setTransferOpen(false);
                  }}
                  className={`min-h-[52px] rounded-[12px] border border-border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    keypadOpen
                      ? 'bg-brand-50 text-brand-700 border-brand-200'
                      : 'bg-card text-body hover:bg-hover-tint'
                  }`}
                >
                  <Grid className="h-4 w-4" aria-hidden="true" />
                  <span className="text-[11px] font-medium">Keypad</span>
                </button>
              </div>

              {transferOpen && (
                <form onSubmit={handleTransferSend} className="flex gap-2">
                  <input
                    type="tel"
                    value={transferTarget}
                    onChange={(e) => setTransferTarget(e.target.value)}
                    placeholder="Transfer number…"
                    aria-label="Transfer destination number"
                    className="flex-1 min-w-0 h-9 px-3 rounded-[12px] border border-border bg-card text-xs font-mono text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                  <Button type="submit" size="sm">
                    Send
                  </Button>
                </form>
              )}

              {keypadOpen && (
                <div className="p-2.5 rounded-[12px] bg-page border border-border space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted">DTMF tones</span>
                    <span className="font-mono font-semibold text-heading">
                      {dtmfDigits || '—'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {KEYPAD_KEYS.map((digit) => (
                      <button
                        key={digit}
                        type="button"
                        onClick={() => setDtmfDigits((prev) => `${prev}${digit}`.slice(-12))}
                        className="h-8 rounded-[10px] border border-border bg-card text-xs font-mono font-semibold text-heading hover:bg-hover-tint cursor-pointer"
                      >
                        {digit}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Button
                variant="danger"
                size="sm"
                onClick={handleHangUp}
                icon={<PhoneOff className="h-4 w-4" aria-hidden="true" />}
                className="w-full"
              >
                Hang up
              </Button>
            </div>
          )}

          {controlError && (
            <p role="alert" className="text-xs font-medium text-status-danger">
              {controlError}
            </p>
          )}

          <div className="pt-2.5 border-t border-border">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleToggleTextSession}
              className="w-full"
            >
              {mode === 'text' ? 'End text session' : 'Start text session'}
            </Button>
          </div>
        </Card>

        {/* Right Panel: Transcript | Customer (2/3) */}
        <Card className="lg:col-span-2 flex flex-col p-0 overflow-hidden h-[540px] lg:h-full lg:min-h-0">
          <div className="shrink-0 px-5 pt-3 border-b border-border flex items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'transcript'}
                onClick={() => setRightTab('transcript')}
                className={`pb-3 text-[13px] font-semibold border-b-2 transition-colors cursor-pointer ${
                  rightTab === 'transcript'
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-muted hover:text-heading'
                }`}
              >
                Transcript
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'customer'}
                onClick={() => setRightTab('customer')}
                className={`pb-3 text-[13px] font-semibold border-b-2 transition-colors cursor-pointer ${
                  rightTab === 'customer'
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-muted hover:text-heading'
                }`}
              >
                Customer
              </button>
            </div>

            {activeCall && (
              <span className="pb-2 text-[11px] font-mono text-muted">
                {activeCall.id}
              </span>
            )}
          </div>

          {rightTab === 'transcript' ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div
                ref={messagesContainerRef}
                className="flex-1 min-h-0 overflow-y-auto p-5 space-y-3.5"
              >
                {activeMessages.length === 0 ? (
                  <EmptyState
                    icon={<Mic className="h-5 w-5" />}
                    title="No transcript messages yet"
                    description="Start a voice call or send a message below to talk with GrowNest AI."
                  />
                ) : (
                  activeMessages.map((msg) => {
                    const isAgent = msg.speaker === 'agent';
                    const isPlaying = playingMessageId === msg.id;
                    const isLoadingAudio = loadingAudioId === msg.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isAgent ? 'items-start' : 'items-end'
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-[14px] px-4 py-2.5 text-[13px] leading-relaxed ${
                            isAgent
                              ? 'bg-card border border-border text-body'
                              : 'bg-brand-50 border border-brand-100 text-heading'
                          }`}
                        >
                          <p>{msg.text}</p>
                        </div>
                        <div className="mt-1 px-1 flex items-center gap-2 text-[11px] text-muted tabular-nums">
                          <span>
                            {isAgent ? settings.agentName : linkedCustomer?.name ?? 'Customer'} ·{' '}
                            {formatShortDateTime(msg.timestamp)}
                          </span>
                          {isAgent && (
                            <button
                              type="button"
                              onClick={() =>
                                void playNaturalVoice(
                                  msg.text,
                                  msg.language,
                                  msg.spokenText,
                                  msg.id,
                                  true
                                )
                              }
                              aria-label={isPlaying ? 'Stop agent audio' : 'Play natural AI voice'}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[8px] border border-border bg-card text-[11px] font-medium text-brand-700 hover:bg-brand-50 cursor-pointer"
                            >
                              {isLoadingAudio ? (
                                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                              ) : isPlaying ? (
                                <Square className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Volume2 className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>
                                {isLoadingAudio ? 'Loading' : isPlaying ? 'Stop' : 'Listen'}
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {generating && (
                  <div className="flex items-start" aria-label="AI is typing">
                    <div className="rounded-[14px] px-4 py-3 bg-card border border-border inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-500 animate-pulse" />
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-brand-500 animate-pulse"
                        style={{ animationDelay: '150ms' }}
                      />
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-brand-500 animate-pulse"
                        style={{ animationDelay: '300ms' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="shrink-0 p-4 border-t border-border bg-page flex flex-col sm:flex-row gap-2.5"
              >
                <label htmlFor="live-lang-select" className="sr-only">
                  Conversation language
                </label>
                <select
                  id="live-lang-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                  className="sm:w-44 h-10 px-3 rounded-[12px] border border-border bg-card text-[13px] font-medium text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                >
                  <option value="en">English</option>
                  <option value="ta">Tamil (Tanglish)</option>
                </select>

                <div className="flex-1 flex gap-2">
                  <label htmlFor="live-message-input" className="sr-only">
                    Type a customer message
                  </label>
                  <input
                    id="live-message-input"
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    disabled={generating}
                    placeholder={
                      language === 'ta'
                        ? 'Tanglish-la message type pannunga…'
                        : 'Type a customer message…'
                    }
                    className="flex-1 min-w-0 h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60"
                  />
                  <Button
                    type="submit"
                    disabled={generating || !messageText.trim()}
                    icon={<Send className="h-4 w-4" aria-hidden="true" />}
                  >
                    Send
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <div className="p-5 flex-1 min-h-0 overflow-y-auto">
              {!linkedCustomer ? (
                <EmptyState
                  icon={<User className="h-5 w-5" />}
                  title="No customer linked"
                  description="Pick a customer from the CRM contact selector or dial a known phone number."
                />
              ) : (
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-[13px]">
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Name</dt>
                    <dd className="mt-1 font-semibold text-heading">{linkedCustomer.name}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Phone</dt>
                    <dd className="mt-1 font-mono text-heading tabular-nums">
                      {linkedCustomer.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Email</dt>
                    <dd className="mt-1 text-body">{linkedCustomer.email}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">Company</dt>
                    <dd className="mt-1 text-body">{linkedCustomer.company}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">City</dt>
                    <dd className="mt-1 text-body">{linkedCustomer.city}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] uppercase tracking-[0.06em] text-muted">
                      Last contact
                    </dt>
                    <dd className="mt-1 text-body tabular-nums">
                      {formatShortDateTime(linkedCustomer.lastContact)}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
