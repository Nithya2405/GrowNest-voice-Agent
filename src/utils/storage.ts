import type {
  AppSettings,
  AuthUser,
  CallRecord,
  Customer,
  LeadRecord,
  TranscriptEntry,
} from '../types/domain';

const STORAGE_KEY = 'grownest_workspace_v1';

export interface WorkspaceState {
  customers: Customer[];
  calls: CallRecord[];
  transcripts: TranscriptEntry[];
  leads: LeadRecord[];
  settings: AppSettings;
  authUser: AuthUser;
  readNotificationIds: string[];
}

export function mergeWorkspaceState(
  raw: unknown,
  defaults: WorkspaceState
): WorkspaceState {
  if (!raw || typeof raw !== 'object') return defaults;
  const obj = raw as Partial<WorkspaceState>;

  const defaultsById = new Map(defaults.transcripts.map((item) => [item.id, item]));
  const rawTranscripts = Array.isArray(obj.transcripts)
    ? obj.transcripts.map((entry) => {
        if (
          entry &&
          typeof entry === 'object' &&
          entry.language === 'ta' &&
          typeof entry.text === 'string' &&
          /[\u0B80-\u0BFF]/.test(entry.text)
        ) {
          const seeded = defaultsById.get(entry.id);
          if (seeded) return seeded;
        }
        return entry;
      })
    : defaults.transcripts;

  return {
    customers: Array.isArray(obj.customers) ? obj.customers : defaults.customers,
    calls: Array.isArray(obj.calls) ? obj.calls : defaults.calls,
    transcripts: rawTranscripts,
    leads: Array.isArray(obj.leads) ? obj.leads : defaults.leads,
    settings:
      obj.settings && typeof obj.settings === 'object'
        ? { ...defaults.settings, ...obj.settings }
        : defaults.settings,
    authUser:
      obj.authUser && typeof obj.authUser === 'object' && obj.authUser.name
        ? { ...defaults.authUser, ...obj.authUser }
        : defaults.authUser,
    readNotificationIds: Array.isArray(obj.readNotificationIds)
      ? obj.readNotificationIds
      : defaults.readNotificationIds,
  };
}

export function loadWorkspaceState(defaults: WorkspaceState): WorkspaceState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const serialized = window.localStorage.getItem(STORAGE_KEY);
    if (!serialized) return defaults;
    return mergeWorkspaceState(JSON.parse(serialized), defaults);
  } catch {
    return defaults;
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export function clearWorkspaceState(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}
