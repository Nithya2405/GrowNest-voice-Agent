import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Cpu,
  Database,
  Globe,
  Mic,
  Phone,
  RefreshCw,
  RotateCcw,
  Save,
  Square,
  Volume2,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusPill } from '../components/ui/StatusPill';
import type {
  AppSettings,
  ConnectionMode,
  SupportedLanguage,
  VoicePersona,
} from '../types/domain';
import { requestVoiceTts, type HealthStatusResponse } from '../utils/api';

interface SettingsScreenProps {
  settings: AppSettings;
  connectionMode: ConnectionMode;
  healthStatus: HealthStatusResponse | null;
  onSaveSettings: (next: AppSettings) => void;
  onTestConnection: () => Promise<void>;
  onResetDemoData: () => void;
}

type SettingsTab = 'general' | 'voice' | 'ai' | 'integrations';

const VOICE_PERSONAS: Array<{ value: VoicePersona; label: string }> = [
  { value: 'Zephyr', label: 'Zephyr — Bright, warm conversational' },
  { value: 'Kore', label: 'Kore — Clear, steady professional' },
  { value: 'Puck', label: 'Puck — Friendly, upbeat assistant' },
  { value: 'Charon', label: 'Charon — Calm, measured advisor' },
  { value: 'Fenrir', label: 'Fenrir — Deep, confident executive' },
];

export function SettingsScreen({
  settings,
  connectionMode,
  healthStatus,
  onSaveSettings,
  onTestConnection,
  onResetDemoData,
}: SettingsScreenProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [agentName, setAgentName] = useState(settings.agentName);
  const [defaultLanguage, setDefaultLanguage] = useState<SupportedLanguage>(
    settings.defaultLanguage
  );
  const [secondaryLanguage, setSecondaryLanguage] = useState<SupportedLanguage>(
    settings.secondaryLanguage
  );
  const [businessType, setBusinessType] = useState(settings.businessType);
  const [customPrompt, setCustomPrompt] = useState(settings.customPrompt ?? '');
  const [autoQualify, setAutoQualify] = useState(settings.autoQualify ?? true);
  const [voiceAutoSpeak, setVoiceAutoSpeak] = useState(settings.voiceAutoSpeak ?? true);
  const [voiceName, setVoiceName] = useState<VoicePersona>(settings.voiceName ?? 'Zephyr');
  const [saving, setSaving] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [runningHealth, setRunningHealth] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [previewingVoice, setPreviewingVoice] = useState(false);
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setAgentName(settings.agentName);
    setDefaultLanguage(settings.defaultLanguage);
    setSecondaryLanguage(settings.secondaryLanguage);
    setBusinessType(settings.businessType);
    setCustomPrompt(settings.customPrompt ?? '');
    setAutoQualify(settings.autoQualify ?? true);
    setVoiceAutoSpeak(settings.voiceAutoSpeak ?? true);
    setVoiceName(settings.voiceName ?? 'Zephyr');
  }, [settings]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const handleSave = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      onSaveSettings({
        ...settings,
        agentName: agentName.trim() || 'GrowNest AI Assistant',
        defaultLanguage,
        secondaryLanguage,
        businessType: businessType.trim() || 'Multi-city SMB & Enterprise',
        customPrompt: customPrompt.trim(),
        autoQualify,
        voiceAutoSpeak,
        voiceName,
      });
      setSaving(false);
    }, 180);
  };

  const handleTest = async () => {
    setTestingConn(true);
    try {
      await onTestConnection();
    } finally {
      setTestingConn(false);
    }
  };

  const handleRunHealthCheck = async () => {
    setRunningHealth(true);
    try {
      await onTestConnection();
    } finally {
      setRunningHealth(false);
    }
  };

  const handlePreviewVoice = async () => {
    if (previewPlaying && previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
      setPreviewPlaying(false);
      return;
    }

    setPreviewError(null);
    setPreviewingVoice(true);
    try {
      const sampleText =
        defaultLanguage === 'ta'
          ? `Vanakkam! Naan ${agentName.trim() || 'GrowNest AI'} pesuren. Ungalukku innaikku eppadi help panna mudiyum?`
          : `Hello! This is ${agentName.trim() || 'GrowNest AI'}. How can I help your team today?`;
      const sampleSpoken =
        defaultLanguage === 'ta'
          ? `வணக்கம்! நான் ${agentName.trim() || 'GrowNest AI'} பேசுகிறேன். உங்களுக்கு இன்னைக்கு எப்படி ஹெல்ப் பண்ண முடியும்?`
          : undefined;

      const { audioBase64, mimeType } = await requestVoiceTts({
        text: sampleText,
        spokenText: sampleSpoken,
        language: defaultLanguage,
        voiceName,
      });

      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
      }
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      previewAudioRef.current = audio;
      audio.onended = () => {
        setPreviewPlaying(false);
        previewAudioRef.current = null;
      };
      audio.onerror = () => {
        setPreviewPlaying(false);
        previewAudioRef.current = null;
        setPreviewError('Browser could not play generated audio.');
      };
      setPreviewPlaying(true);
      await audio.play();
    } catch (err) {
      setPreviewPlaying(false);
      setPreviewError(err instanceof Error ? err.message : 'Unable to preview voice.');
    } finally {
      setPreviewingVoice(false);
    }
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'general', label: 'General' },
    { id: 'voice', label: 'Voice & Language' },
    { id: 'ai', label: 'AI Configuration' },
    { id: 'integrations', label: 'Integrations' },
  ];

  const geminiReady = Boolean(healthStatus?.geminiConfigured);
  const serverOnline = Boolean(healthStatus?.ok);

  const integrations = [
    {
      name: 'Google Gemini API',
      description: 'Bilingual text conversation generation & structured lead extraction',
      status: geminiReady ? 'Connected' : serverOnline ? 'Key Missing' : 'Offline',
      tone: geminiReady ? ('success' as const) : ('warn' as const),
      icon: Cpu,
    },
    {
      name: 'Workspace Persistence',
      description: 'Customer CRM, call logs, transcripts, and lead qualification state',
      status: 'Active',
      tone: 'success' as const,
      icon: Database,
    },
    {
      name: 'Gemini Neural Voice & STT',
      description: 'Natural English & Tamil neural speech synthesis and Tanglish transcription',
      status: geminiReady ? 'Ready' : 'Key Missing',
      tone: geminiReady ? ('success' as const) : ('warn' as const),
      icon: Volume2,
    },
    {
      name: 'Calendar Booking',
      description: 'Automated callback slot scheduling',
      status: 'Available in prompt',
      tone: 'info' as const,
      icon: Calendar,
    },
    {
      name: 'SIP / PSTN Trunk',
      description: 'External carrier voice routing (Browser Mic/TTS active)',
      status: 'Browser audio',
      tone: 'neutral' as const,
      icon: Phone,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-heading">Settings</h1>
          <p className="mt-1 text-[13px] text-muted">
            Configure agent defaults, bilingual voice options, and live AI diagnostics.
          </p>
        </div>

        <Button
          onClick={() => handleSave()}
          loading={saving}
          icon={<Save className="h-4 w-4" aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          Save Changes
        </Button>
      </div>

      {/* 2/3 + 1/3 Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <Card className="lg:col-span-2 p-0 overflow-hidden">
          <div className="px-5 pt-3 border-b border-border overflow-x-auto">
            <div role="tablist" aria-label="Settings tabs" className="flex gap-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3 text-[13px] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'border-brand-600 text-brand-700'
                      : 'border-transparent text-muted hover:text-heading'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSave} className="p-5 space-y-5">
            {activeTab === 'general' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="settings-agent-name"
                      className="block text-xs font-semibold text-heading mb-1.5"
                    >
                      Agent Name
                    </label>
                    <input
                      id="settings-agent-name"
                      type="text"
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="settings-business-type"
                      className="block text-xs font-semibold text-heading mb-1.5"
                    >
                      Business Focus
                    </label>
                    <input
                      id="settings-business-type"
                      type="text"
                      value={businessType}
                      onChange={(e) => setBusinessType(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="settings-default-lang"
                      className="block text-xs font-semibold text-heading mb-1.5"
                    >
                      Default Language
                    </label>
                    <select
                      id="settings-default-lang"
                      value={defaultLanguage}
                      onChange={(e) => setDefaultLanguage(e.target.value as SupportedLanguage)}
                      className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    >
                      <option value="en">English</option>
                      <option value="ta">Tamil (Tanglish)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="settings-secondary-lang"
                      className="block text-xs font-semibold text-heading mb-1.5"
                    >
                      Secondary Language
                    </label>
                    <select
                      id="settings-secondary-lang"
                      value={secondaryLanguage}
                      onChange={(e) =>
                        setSecondaryLanguage(e.target.value as SupportedLanguage)
                      }
                      className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    >
                      <option value="ta">Tamil (Tanglish)</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </div>

                <div className="p-4 rounded-[14px] bg-brand-50 border border-brand-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold text-heading">
                      Server &amp; Gemini connection
                    </p>
                    <p className="text-xs text-body mt-0.5">
                      {connectionMode === 'online'
                        ? `Live Gemini backend active (${healthStatus?.model ?? 'gemini-4-hydrogen'})`
                        : 'Verify Express server and Gemini AI availability'}
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleTest()}
                    loading={testingConn}
                    className="w-full sm:w-auto"
                  >
                    Test connection
                  </Button>
                </div>
              </>
            )}

            {activeTab === 'voice' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(
                    [
                      {
                        code: 'en',
                        title: 'English',
                        subtitle: 'Warm Indian & neutral English neural voice conversation',
                      },
                      {
                        code: 'ta',
                        title: 'Tamil (Tanglish)',
                        subtitle: 'Readable Tanglish transcripts with natural South Indian neural voice',
                      },
                    ] as const
                  ).map((lang) => {
                    const selected = defaultLanguage === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setDefaultLanguage(lang.code)}
                        className={`text-left p-4 rounded-[14px] border transition-all cursor-pointer ${
                          selected
                            ? 'bg-brand-50 border-brand-200 ring-2 ring-brand-200'
                            : 'bg-card border-border hover:bg-hover-tint'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[15px] font-semibold text-heading">
                            {lang.title}
                          </span>
                          <Globe
                            className={`h-4 w-4 ${
                              selected ? 'text-brand-600' : 'text-muted'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-1.5 text-xs text-muted leading-relaxed">
                          {lang.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-[14px] bg-card border border-border space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <label
                        htmlFor="settings-voice-persona"
                        className="block text-xs font-semibold text-heading mb-1.5"
                      >
                        Neural Voice Persona
                      </label>
                      <select
                        id="settings-voice-persona"
                        value={voiceName}
                        onChange={(e) => setVoiceName(e.target.value as VoicePersona)}
                        className="w-full h-10 px-3.5 rounded-[12px] border border-border bg-card text-[13px] text-body focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                      >
                        {VOICE_PERSONAS.map((persona) => (
                          <option key={persona.value} value={persona.value}>
                            {persona.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={previewingVoice}
                      onClick={() => void handlePreviewVoice()}
                      icon={
                        !previewingVoice ? (
                          previewPlaying ? (
                            <Square className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          )
                        ) : undefined
                      }
                      className="w-full sm:w-auto h-10"
                    >
                      {previewPlaying ? 'Stop preview' : 'Preview voice'}
                    </Button>
                  </div>
                  {previewError && (
                    <p role="alert" className="text-xs font-medium text-status-danger">
                      {previewError}
                    </p>
                  )}
                </div>

                <label className="flex items-center justify-between gap-3 p-4 rounded-[14px] bg-page border border-border cursor-pointer">
                  <div>
                    <p className="text-[13px] font-semibold text-heading">
                      Speak AI responses aloud during voice calls
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      Streams natural Gemini neural voice audio (24kHz WAV) in English or Tamil when a call is active.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={voiceAutoSpeak}
                    onChange={(e) => setVoiceAutoSpeak(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand-600 cursor-pointer shrink-0"
                  />
                </label>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-4">
                <dl className="divide-y divide-border border border-border rounded-[14px] text-[13px]">
                  <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-muted">Conversation model</dt>
                    <dd className="font-mono font-medium text-heading">
                      {healthStatus?.model ?? 'gemini-4-hydrogen'}
                    </dd>
                  </div>
                  <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-muted">Neural voice &amp; STT</dt>
                    <dd className="font-mono text-xs text-heading">
                      {healthStatus?.ttsModel ?? 'gemini-3.8-flash-lite-tts'} ·{' '}
                      {healthStatus?.transcribeModel ?? 'gemini-3.5-transcribe'}
                    </dd>
                  </div>
                  <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-muted">Endpoints</dt>
                    <dd className="font-mono text-xs text-heading">
                      /api/conversations/* · /api/voice/tts · /api/voice/transcribe
                    </dd>
                  </div>
                  <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-muted">Supported languages</dt>
                    <dd className="font-medium text-heading">English (en), Tamil Tanglish (ta)</dd>
                  </div>
                </dl>

                <label className="flex items-center justify-between gap-3 p-4 rounded-[14px] bg-page border border-border cursor-pointer">
                  <div>
                    <p className="text-[13px] font-semibold text-heading">
                      Auto-qualify leads when a session ends
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      Automatically runs Gemini JSON extraction on call transcripts to score and log leads.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoQualify}
                    onChange={(e) => setAutoQualify(e.target.checked)}
                    className="h-4 w-4 rounded accent-brand-600 cursor-pointer shrink-0"
                  />
                </label>

                <div>
                  <label
                    htmlFor="settings-custom-prompt"
                    className="block text-xs font-semibold text-heading mb-1.5"
                  >
                    Additional Agent Instructions (optional)
                  </label>
                  <textarea
                    id="settings-custom-prompt"
                    rows={3}
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="e.g., Always mention 14-day pilot onboarding and offer callback slots between 10 AM and 6 PM IST."
                    className="w-full p-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>
            )}

            {activeTab === 'integrations' && (
              <div className="divide-y divide-border border border-border rounded-[14px]">
                {integrations.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.name}
                      className="p-4 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-[12px] bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                          <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-heading">{item.name}</p>
                          <p className="text-xs text-muted truncate">{item.description}</p>
                        </div>
                      </div>
                      <StatusPill label={item.status} tone={item.tone} />
                    </div>
                  );
                })}
              </div>
            )}
          </form>
        </Card>

        {/* Right Column (1/3) */}
        <div className="lg:col-span-1 space-y-5">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-heading">System status</h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleRunHealthCheck()}
                loading={runningHealth}
                icon={
                  !runningHealth ? (
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : undefined
                }
              >
                Run check
              </Button>
            </div>

            <ul className="divide-y divide-border text-[13px]">
              <li className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-body">Conversation API</span>
                <StatusPill
                  label={serverOnline ? 'Online' : 'Offline'}
                  tone={serverOnline ? 'success' : 'danger'}
                  dot
                />
              </li>
              <li className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-body">Gemini AI key</span>
                <StatusPill
                  label={geminiReady ? 'Ready' : 'Not set'}
                  tone={geminiReady ? 'success' : 'warn'}
                  dot
                />
              </li>
              <li className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-body">CRM storage</span>
                <StatusPill label="Persisted" tone="success" dot />
              </li>
              <li className="pt-2.5 flex items-center justify-between gap-2">
                <span className="text-body">Lead scoring</span>
                <StatusPill label={autoQualify ? 'Auto' : 'Manual'} tone="info" dot />
              </li>
            </ul>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-[12px] bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                <Mic className="h-4 w-4" aria-hidden="true" />
              </div>
              <h2 className="text-[15px] font-semibold text-heading">Workspace</h2>
            </div>

            <dl className="space-y-2.5 text-[13px] pt-2 border-t border-border">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Agent</dt>
                <dd className="font-medium text-heading text-right">{agentName}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Languages</dt>
                <dd className="font-medium text-heading">
                  {defaultLanguage === 'en' ? 'English' : 'Tamil (Tanglish)'} ·{' '}
                  {secondaryLanguage === 'ta' ? 'Tamil (Tanglish)' : 'English'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Voice persona</dt>
                <dd className="font-medium text-heading text-right">{voiceName}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted">Business type</dt>
                <dd className="font-medium text-heading text-right">{businessType}</dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-border">
              {!confirmReset ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                  icon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                  className="w-full"
                >
                  Reset demo data
                </Button>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted">
                    Restore all customers, calls, and leads to initial seeded data?
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetDemoData();
                      }}
                      className="flex-1"
                    >
                      Confirm reset
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
