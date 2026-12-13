export type NavPage =
  | 'dashboard'
  | 'live-call'
  | 'customers'
  | 'customer-detail'
  | 'call-history'
  | 'analytics'
  | 'leads'
  | 'lead-detail'
  | 'settings';

export type RangeDays = 7 | 30 | 90;

export type ConnectionMode = 'online' | 'demo' | 'connecting';

export type AuthMode = 'signin' | 'register' | 'reset';

export type CallDirection = 'inbound' | 'outbound';

export type CallStatus = 'completed' | 'active' | 'failed' | 'missed' | 'no_answer';

export type LeadStatus = 'qualified' | 'interested' | 'not_qualified';

export type SupportedLanguage = 'en' | 'ta';

export interface CustomerNote {
  id: string;
  text: string;
  createdAt: string;
  author: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  city: string;
  status: 'active' | 'vip' | 'lead' | 'inactive';
  lastContact: string;
  notes: CustomerNote[];
}

export interface CallRecord {
  id: string;
  customerId: string | null;
  customerName: string;
  phone: string;
  direction: CallDirection;
  status: CallStatus;
  durationSec: number;
  startedAt: string;
  intent: string;
  outcome: string;
  leadScore: number | null;
  summary: string;
  provider: string;
  language: SupportedLanguage;
}

export type VoicePersona = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export interface TranscriptEntry {
  id: string;
  callId: string;
  speaker: 'agent' | 'customer';
  text: string;
  spokenText?: string;
  timestamp: string;
  language: SupportedLanguage;
}

export interface LeadRecord {
  id: string;
  customerId: string;
  callId: string;
  name: string;
  phone: string;
  status: LeadStatus;
  score: number;
  intent: string;
  capturedDetails: string;
  budget: string;
  timeline: string;
  requirement: string;
  location: string;
  summary: string;
  notes: string;
  createdAt: string;
}

export interface TrendPoint {
  dateKey: string;
  label: string;
  calls: number;
  qualified: number;
}

export interface KpiSummary {
  totalCalls: number;
  qualifiedLeads: number;
  avgDurationSec: number;
  conversionRate: number;
  answerRate: number;
  deltas: {
    totalCalls: number;
    qualifiedLeads: number;
    avgDurationSec: number;
    conversionRate: number;
    answerRate: number;
  };
}

export interface AppSettings {
  agentName: string;
  defaultLanguage: SupportedLanguage;
  secondaryLanguage: SupportedLanguage;
  apiBaseUrl: string;
  businessType: string;
  customPrompt?: string;
  autoQualify?: boolean;
  voiceAutoSpeak?: boolean;
  voiceName?: VoicePersona;
}

export interface AuthUser {
  name: string;
  email: string;
  role: string;
}

export interface ToastNotice {
  id: string;
  tone: 'success' | 'info' | 'warn' | 'danger';
  message: string;
}
