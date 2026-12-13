import type { LeadStatus, SupportedLanguage, VoicePersona } from '../types/domain';

export interface HealthStatusResponse {
  ok: boolean;
  geminiConfigured: boolean;
  model: string;
  ttsModel?: string;
  transcribeModel?: string;
  timestamp: string;
}

export interface ConversationTurn {
  speaker: 'agent' | 'customer';
  text: string;
}

export interface QualificationResult {
  intent: string;
  outcome: string;
  summary: string;
  score: number;
  status: LeadStatus;
  budget: string;
  timeline: string;
  requirement: string;
  location: string;
  capturedDetails: string;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // Fallback to text/status
  }
  return `${fallback} (HTTP ${res.status})`;
}

export async function fetchHealthStatus(): Promise<HealthStatusResponse> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(await parseError(res, 'Health check failed'));
  }
  return (await res.json()) as HealthStatusResponse;
}

export async function requestAgentReply(payload: {
  message: string;
  language: SupportedLanguage;
  agentName: string;
  businessType: string;
  customPrompt?: string;
  customerContext?: {
    name: string;
    company: string;
    city: string;
    status: string;
  } | null;
  history: ConversationTurn[];
}): Promise<{ reply: string; spokenText?: string; model: string }> {
  const res = await fetch('/api/conversations/reply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'AI reply request failed'));
  }
  return (await res.json()) as { reply: string; spokenText?: string; model: string };
}

export async function requestVoiceTts(payload: {
  text: string;
  spokenText?: string;
  language: SupportedLanguage;
  voiceName?: VoicePersona;
}): Promise<{ audioBase64: string; mimeType: string; voiceName: string }> {
  const res = await fetch('/api/voice/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Natural voice synthesis failed'));
  }
  return (await res.json()) as { audioBase64: string; mimeType: string; voiceName: string };
}

export async function requestVoiceTranscribe(payload: {
  audioBase64: string;
  mimeType: string;
  language: SupportedLanguage;
}): Promise<{ transcript: string }> {
  const res = await fetch('/api/voice/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Audio transcription failed'));
  }
  return (await res.json()) as { transcript: string };
}

export async function requestCallQualification(payload: {
  customerName: string;
  phone: string;
  city?: string;
  language: SupportedLanguage;
  transcript: ConversationTurn[];
}): Promise<QualificationResult> {
  const res = await fetch('/api/conversations/qualify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseError(res, 'Lead qualification failed'));
  }
  const data = (await res.json()) as { qualification: QualificationResult };
  return data.qualification;
}
