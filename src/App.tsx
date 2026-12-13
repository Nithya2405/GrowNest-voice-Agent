import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/layout/AppShell';
import type { NotificationItem } from './components/layout/TopBar';
import { ToastStack } from './components/ui/ToastStack';
import {
  calls as seededCalls,
  customers as seededCustomers,
  leads as seededLeads,
  transcripts as seededTranscripts,
} from './data/mock.js';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { AuthScreen } from './screens/AuthScreen';
import { CallHistoryScreen } from './screens/CallHistoryScreen';
import { CustomerDetailScreen } from './screens/CustomerDetailScreen';
import { CustomersScreen } from './screens/CustomersScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { LeadDetailScreen } from './screens/LeadDetailScreen';
import { LeadsScreen } from './screens/LeadsScreen';
import { LiveCallScreen } from './screens/LiveCallScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import type {
  AppSettings,
  AuthUser,
  CallRecord,
  ConnectionMode,
  Customer,
  LeadRecord,
  LeadStatus,
  NavPage,
  ToastNotice,
  TranscriptEntry,
} from './types/domain';
import {
  fetchHealthStatus,
  requestCallQualification,
  type HealthStatusResponse,
} from './utils/api';
import { formatShortDateTime } from './utils/formatters';
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
  type WorkspaceState,
} from './utils/storage';

const DEFAULT_SETTINGS: AppSettings = {
  agentName: 'GrowNest AI Assistant',
  defaultLanguage: 'en',
  secondaryLanguage: 'ta',
  apiBaseUrl: '/api',
  businessType: 'Multi-city SMB & Enterprise',
  customPrompt: '',
  autoQualify: true,
  voiceAutoSpeak: true,
  voiceName: 'Zephyr',
};

const DEFAULT_USER: AuthUser = {
  name: 'Nithya Sundari',
  email: 'nithya@grownest.ai',
  role: 'Voice Ops Lead',
};

function getInitialWorkspace(): WorkspaceState {
  return loadWorkspaceState({
    customers: seededCustomers,
    calls: seededCalls,
    transcripts: seededTranscripts,
    leads: seededLeads,
    settings: DEFAULT_SETTINGS,
    authUser: DEFAULT_USER,
    readNotificationIds: [],
  });
}

export default function App() {
  const initialState = useMemo(() => getInitialWorkspace(), []);

  const [showAuth, setShowAuth] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser>(initialState.authUser);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('connecting');
  const [healthStatus, setHealthStatus] = useState<HealthStatusResponse | null>(null);

  const [customers, setCustomers] = useState<Customer[]>(initialState.customers);
  const [calls, setCalls] = useState<CallRecord[]>(initialState.calls);
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>(initialState.transcripts);
  const [leads, setLeads] = useState<LeadRecord[]>(initialState.leads);
  const [settings, setSettings] = useState<AppSettings>(initialState.settings);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(
    initialState.readNotificationIds
  );

  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    initialState.customers[0]?.id ?? null
  );
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(
    initialState.leads[0]?.id ?? null
  );
  const [liveCallCustomerId, setLiveCallCustomerId] = useState<string | null>(null);
  const [liveCallId, setLiveCallId] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const notify = useCallback(
    (tone: ToastNotice['tone'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, tone, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    saveWorkspaceState({
      customers,
      calls,
      transcripts,
      leads,
      settings,
      authUser,
      readNotificationIds,
    });
  }, [customers, calls, transcripts, leads, settings, authUser, readNotificationIds]);

  const checkHealth = useCallback(
    async (showToast = false) => {
      setConnectionMode('connecting');
      try {
        const health = await fetchHealthStatus();
        setHealthStatus(health);
        setConnectionMode(health.ok && health.geminiConfigured ? 'online' : 'demo');
        if (showToast) {
          notify(
            health.geminiConfigured ? 'success' : 'warn',
            health.geminiConfigured
              ? `Connected to ${health.model}.`
              : 'Server online, but GEMINI_API_KEY is not configured.'
          );
        }
      } catch (err) {
        setHealthStatus(null);
        setConnectionMode('demo');
        if (showToast) {
          notify(
            'danger',
            err instanceof Error ? err.message : 'Unable to reach backend health endpoint.'
          );
        }
      }
    },
    [notify]
  );

  useEffect(() => {
    void checkHealth(false);
  }, [checkHealth]);

  const handleGlobalCustomerSearch = (query: string) => {
    setCustomerSearchQuery(query);
    setActivePage('customers');
  };

  const handleAddCustomer = (
    payload: Omit<Customer, 'id' | 'lastContact' | 'notes'>
  ) => {
    const newCustomer: Customer = {
      ...payload,
      id: `cust-${Date.now().toString().slice(-4)}`,
      lastContact: new Date().toISOString(),
      notes: [],
    };
    setCustomers((prev) => [newCustomer, ...prev]);
    notify('success', `Added ${newCustomer.name} to customers.`);
  };

  const handleDeleteCustomer = (customerId: string) => {
    const target = customers.find((c) => c.id === customerId);
    setCustomers((prev) => prev.filter((c) => c.id !== customerId));
    if (selectedCustomerId === customerId) {
      setSelectedCustomerId(null);
      if (activePage === 'customer-detail') setActivePage('customers');
    }
    notify('info', `Removed ${target?.name ?? 'customer'}.`);
  };

  const handleBulkDeleteCustomers = (customerIds: string[]) => {
    const idSet = new Set(customerIds);
    setCustomers((prev) => prev.filter((c) => !idSet.has(c.id)));
    if (selectedCustomerId && idSet.has(selectedCustomerId)) {
      setSelectedCustomerId(null);
      if (activePage === 'customer-detail') setActivePage('customers');
    }
    notify('info', `Removed ${customerIds.length} selected customer(s).`);
  };

  const handleUpdateCustomer = (updated: Customer) => {
    setCustomers((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    notify('success', `Updated profile for ${updated.name}.`);
  };

  const handleAddCustomerNote = (customerId: string, noteText: string) => {
    const note = {
      id: `note-${Date.now()}`,
      text: noteText,
      createdAt: new Date().toISOString(),
      author: authUser.name,
    };
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId ? { ...c, notes: [note, ...c.notes] } : c
      )
    );
    notify('success', 'Customer note saved.');
  };

  const handleDeleteCustomerNote = (customerId: string, noteId: string) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? { ...c, notes: c.notes.filter((n) => n.id !== noteId) }
          : c
      )
    );
    notify('info', 'Note deleted.');
  };

  const handleAddCall = (call: CallRecord) => {
    setCalls((prev) => [call, ...prev]);
    if (call.customerId) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === call.customerId ? { ...c, lastContact: call.startedAt } : c
        )
      );
    }
  };

  const handleUpdateCall = (callId: string, patch: Partial<CallRecord>) => {
    setCalls((prev) => prev.map((c) => (c.id === callId ? { ...c, ...patch } : c)));
  };

  const handleAppendTranscript = (entry: TranscriptEntry) => {
    setTranscripts((prev) => [...prev, entry]);
  };

  const handleQualifyCall = useCallback(
    async (callId: string, silent = false) => {
      const targetCall = calls.find((c) => c.id === callId);
      if (!targetCall) return;
      const callTranscript = transcripts.filter((t) => t.callId === callId);
      if (callTranscript.length === 0) {
        if (!silent) {
          notify('warn', 'No transcript messages available to qualify.');
        }
        return;
      }

      const linkedCustomer = targetCall.customerId
        ? customers.find((c) => c.id === targetCall.customerId)
        : customers.find(
            (c) => c.phone.replace(/\s+/g, '') === targetCall.phone.replace(/\s+/g, '')
          );

      try {
        const q = await requestCallQualification({
          customerName: targetCall.customerName,
          phone: targetCall.phone,
          city: linkedCustomer?.city,
          language: targetCall.language,
          transcript: callTranscript.map((m) => ({
            speaker: m.speaker,
            text: m.text,
          })),
        });

        setCalls((prev) =>
          prev.map((c) =>
            c.id === callId
              ? {
                  ...c,
                  intent: q.intent,
                  outcome: q.outcome,
                  summary: q.summary,
                  leadScore: q.score,
                }
              : c
          )
        );

        setLeads((prev) => {
          const existing = prev.find((l) => l.callId === callId);
          if (existing) {
            return prev.map((l) =>
              l.callId === callId
                ? {
                    ...l,
                    status: q.status,
                    score: q.score,
                    intent: q.intent,
                    capturedDetails: q.capturedDetails,
                    budget: q.budget,
                    timeline: q.timeline,
                    requirement: q.requirement,
                    location: q.location,
                    summary: q.summary,
                  }
                : l
            );
          }

          const newLead: LeadRecord = {
            id: `lead-${Date.now().toString().slice(-4)}`,
            customerId: linkedCustomer?.id ?? '',
            callId,
            name: targetCall.customerName,
            phone: targetCall.phone,
            status: q.status,
            score: q.score,
            intent: q.intent,
            capturedDetails: q.capturedDetails,
            budget: q.budget,
            timeline: q.timeline,
            requirement: q.requirement,
            location: q.location,
            summary: q.summary,
            notes: '',
            createdAt: new Date().toISOString(),
          };
          return [newLead, ...prev];
        });

        notify(
          'success',
          `Lead qualified (${q.score}% · ${q.intent}) for ${targetCall.customerName}.`
        );
      } catch (err) {
        notify(
          'danger',
          err instanceof Error ? err.message : 'Unable to qualify call transcript.'
        );
      }
    },
    [calls, transcripts, customers, notify]
  );

  const handleFollowUpCall = (call: CallRecord) => {
    setLiveCallCustomerId(call.customerId);
    setLiveCallId(call.id);
    setActivePage('live-call');
  };

  const handleUpdateLeadStatus = (leadId: string, status: LeadStatus) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));
    notify('success', 'Lead qualification status updated.');
  };

  const handleSaveLeadNote = (leadId: string, notes: string) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, notes } : l)));
    notify('success', 'Lead note saved.');
  };

  const handleDeleteLead = (leadId: string) => {
    const target = leads.find((l) => l.id === leadId);
    setLeads((prev) => prev.filter((l) => l.id !== leadId));
    setSelectedLeadId(null);
    setActivePage('leads');
    notify('info', `Removed lead for ${target?.name ?? 'contact'}.`);
  };

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    notify('success', 'Settings saved.');
  };

  const handleResetDemoData = () => {
    clearWorkspaceState();
    setCustomers(seededCustomers);
    setCalls(seededCalls);
    setTranscripts(seededTranscripts);
    setLeads(seededLeads);
    setSettings(DEFAULT_SETTINGS);
    setAuthUser(DEFAULT_USER);
    setReadNotificationIds([]);
    setSelectedCustomerId(seededCustomers[0]?.id ?? null);
    setSelectedLeadId(seededLeads[0]?.id ?? null);
    notify('info', 'Workspace restored to seeded demo data.');
  };

  const notifications = useMemo<NotificationItem[]>(() => {
    const readSet = new Set(readNotificationIds);
    const items: NotificationItem[] = [];

    const latestLeads = [...leads]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 2);

    for (const lead of latestLeads) {
      const id = `notif-lead-${lead.id}`;
      items.push({
        id,
        title: `${lead.name} · ${lead.score}% (${lead.intent})`,
        subtitle: `${lead.capturedDetails} · ${formatShortDateTime(lead.createdAt)}`,
        unread: !readSet.has(id),
        onClick: () => {
          setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
          setSelectedLeadId(lead.id);
          setActivePage('lead-detail');
        },
      });
    }

    const attentionCall = calls.find(
      (c) => c.status === 'failed' || c.status === 'missed' || c.status === 'no_answer'
    );
    if (attentionCall) {
      const id = `notif-call-${attentionCall.id}`;
      items.push({
        id,
        title: `Follow up: ${attentionCall.customerName}`,
        subtitle: `${attentionCall.outcome} · ${formatShortDateTime(attentionCall.startedAt)}`,
        unread: !readSet.has(id),
        onClick: () => {
          setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
          handleFollowUpCall(attentionCall);
        },
      });
    }

    return items;
  }, [leads, calls, readNotificationIds]);

  const handleMarkAllNotificationsRead = () => {
    setReadNotificationIds(notifications.map((n) => n.id));
  };

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId]
  );

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  const selectedLeadCall = useMemo(() => {
    if (!selectedLead) return null;
    return calls.find((c) => c.id === selectedLead.callId) ?? null;
  }, [calls, selectedLead]);

  if (showAuth) {
    return (
      <>
        <AuthScreen
          initialUser={authUser}
          onCompleteAuth={(user) => {
            setAuthUser(user);
            setShowAuth(false);
            notify('success', `Signed in as ${user.name}.`);
          }}
          onCancel={() => setShowAuth(false)}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={setActivePage}
        searchQuery={customerSearchQuery}
        onSearchChange={setCustomerSearchQuery}
        onSearchSubmit={handleGlobalCustomerSearch}
        connectionMode={connectionMode}
        userName={authUser.name}
        userRole={authUser.role}
        notifications={notifications}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onOpenAuth={() => setShowAuth(true)}
      >
        {activePage === 'dashboard' && (
          <DashboardScreen
            userName={authUser.name}
            agentName={settings.agentName}
            calls={calls}
            leads={leads}
            transcripts={transcripts}
            onNavigate={setActivePage}
            onFollowUpCall={handleFollowUpCall}
            onQualifyCall={(callId) => handleQualifyCall(callId, false)}
          />
        )}

        {activePage === 'live-call' && (
          <LiveCallScreen
            customers={customers}
            calls={calls}
            transcripts={transcripts}
            settings={settings}
            preselectedCustomerId={liveCallCustomerId}
            preselectedCallId={liveCallId}
            onAddCall={handleAddCall}
            onUpdateCall={handleUpdateCall}
            onAppendTranscript={handleAppendTranscript}
            onQualifyCall={handleQualifyCall}
            onNotify={notify}
          />
        )}

        {activePage === 'customers' && (
          <CustomersScreen
            customers={customers}
            calls={calls}
            searchQuery={customerSearchQuery}
            onSearchChange={setCustomerSearchQuery}
            onAddCustomer={handleAddCustomer}
            onUpdateCustomer={handleUpdateCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onBulkDeleteCustomers={handleBulkDeleteCustomers}
            onSelectCustomer={(id) => {
              setSelectedCustomerId(id);
              setActivePage('customer-detail');
            }}
            onCallCustomer={(id) => {
              setLiveCallCustomerId(id);
              setLiveCallId(null);
              setActivePage('live-call');
            }}
            onNotify={notify}
          />
        )}

        {activePage === 'customer-detail' && (
          <CustomerDetailScreen
            customer={selectedCustomer}
            calls={calls}
            leads={leads}
            transcripts={transcripts}
            onBack={() => setActivePage('customers')}
            onStartCall={(customerId) => {
              setLiveCallCustomerId(customerId);
              setLiveCallId(null);
              setActivePage('live-call');
            }}
            onFollowUpCall={handleFollowUpCall}
            onQualifyCall={(callId) => handleQualifyCall(callId, false)}
            onUpdateCustomer={handleUpdateCustomer}
            onAddNote={handleAddCustomerNote}
            onDeleteNote={handleDeleteCustomerNote}
          />
        )}

        {activePage === 'call-history' && (
          <CallHistoryScreen
            calls={calls}
            transcripts={transcripts}
            onFollowUpCall={handleFollowUpCall}
            onQualifyCall={(callId) => handleQualifyCall(callId, false)}
            onNotify={notify}
          />
        )}

        {activePage === 'analytics' && (
          <AnalyticsScreen calls={calls} leads={leads} />
        )}

        {activePage === 'leads' && (
          <LeadsScreen
            leads={leads}
            onSelectLead={(id) => {
              setSelectedLeadId(id);
              setActivePage('lead-detail');
            }}
          />
        )}

        {activePage === 'lead-detail' && (
          <LeadDetailScreen
            lead={selectedLead}
            relatedCall={selectedLeadCall}
            transcripts={transcripts}
            onBack={() => setActivePage('leads')}
            onOpenCustomer={(customerId) => {
              setSelectedCustomerId(customerId);
              setActivePage('customer-detail');
            }}
            onStartCall={(customerId, callId) => {
              setLiveCallCustomerId(customerId || null);
              setLiveCallId(callId ?? null);
              setActivePage('live-call');
            }}
            onFollowUpCall={handleFollowUpCall}
            onQualifyCall={(callId) => handleQualifyCall(callId, false)}
            onUpdateLeadStatus={handleUpdateLeadStatus}
            onSaveLeadNote={handleSaveLeadNote}
            onDeleteLead={handleDeleteLead}
          />
        )}

        {activePage === 'settings' && (
          <SettingsScreen
            settings={settings}
            connectionMode={connectionMode}
            healthStatus={healthStatus}
            onSaveSettings={handleSaveSettings}
            onTestConnection={() => checkHealth(true)}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </AppShell>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
