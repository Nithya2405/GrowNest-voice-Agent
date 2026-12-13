import React, { useEffect, useRef, useState } from 'react';
import { Bell, LogOut, Menu, Search } from 'lucide-react';
import type { ConnectionMode } from '../../types/domain';
import { getInitials } from '../../utils/formatters';
import { StatusPill } from '../ui/StatusPill';

export interface NotificationItem {
  id: string;
  title: string;
  subtitle: string;
  unread: boolean;
  onClick: () => void;
}

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (val: string) => void;
  connectionMode: ConnectionMode;
  userName: string;
  userRole: string;
  notifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  onOpenMenu: () => void;
  onOpenAuth: () => void;
}

export function TopBar({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  connectionMode,
  userName,
  userRole,
  notifications,
  onMarkAllNotificationsRead,
  onOpenMenu,
  onOpenAuth,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const accountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const statusConfig: Record<ConnectionMode, { label: string; tone: 'success' | 'warn' | 'neutral' }> = {
    online: { label: 'AI Online', tone: 'success' },
    demo: { label: 'Local mode', tone: 'warn' },
    connecting: { label: 'Checking', tone: 'neutral' },
  };

  const activeStatus = statusConfig[connectionMode];
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="sticky top-0 z-30 h-16 bg-page/85 backdrop-blur-md border-b border-border px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="lg:hidden h-10 w-10 rounded-[12px] border border-border bg-card flex items-center justify-center text-body hover:bg-hover-tint cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
        >
          <Menu className="h-4.5 w-4.5" aria-hidden="true" />
        </button>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit(searchQuery);
          }}
          className="hidden md:block w-full max-w-[384px]"
        >
          <div className="relative">
            <Search
              className="h-4 w-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search customers…"
              aria-label="Search customers"
              className="w-full h-10 pl-10 pr-3.5 rounded-[12px] border border-border bg-card text-[13px] text-heading placeholder:text-faint focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 transition-colors"
            />
          </div>
        </form>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <StatusPill label={activeStatus.label} tone={activeStatus.tone} dot />

        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
            aria-expanded={notifOpen}
            className="relative h-9 w-9 min-h-[40px] min-w-[40px] rounded-[12px] border border-border bg-card flex items-center justify-center text-body hover:bg-hover-tint cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                className="absolute top-2 right-2 h-2 w-2 rounded-full bg-brand-500"
                aria-hidden="true"
              />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-card border border-border rounded-[14px] shadow-[var(--shadow-panel)] p-3 z-40">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
                <p className="text-xs font-semibold text-heading">
                  Recent activity
                </p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted">
                  No recent activity yet.
                </p>
              ) : (
                <ul className="divide-y divide-border text-xs max-h-72 overflow-y-auto">
                  {notifications.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          item.onClick();
                        }}
                        className="w-full text-left py-2.5 px-1.5 rounded-[8px] hover:bg-hover-tint transition-colors cursor-pointer flex items-start gap-2"
                      >
                        <span
                          className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${
                            item.unread ? 'bg-brand-500' : 'bg-transparent'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="block font-medium text-heading truncate">
                            {item.title}
                          </span>
                          <span className="block text-muted mt-0.5 truncate">
                            {item.subtitle}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div ref={accountRef} className="relative">
          <button
            type="button"
            onClick={() => setAccountOpen((prev) => !prev)}
            aria-label="Account menu"
            aria-expanded={accountOpen}
            className="flex items-center gap-2.5 min-h-[40px] pl-1 pr-1 sm:pr-2 rounded-full hover:bg-hover-tint transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-100"
          >
            <span className="h-9 w-9 rounded-full bg-brand-100 text-brand-800 text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(userName)}
            </span>
            <span className="hidden sm:inline text-[13px] font-medium text-heading whitespace-nowrap">
              {userName}
            </span>
          </button>

          {accountOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-[14px] shadow-[var(--shadow-panel)] p-1.5 z-40">
              <div className="px-3 py-2 border-b border-border">
                <p className="text-xs font-semibold text-heading truncate">{userName}</p>
                <p className="text-[11px] text-muted truncate">{userRole}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  onOpenAuth();
                }}
                className="w-full mt-1 px-3 py-2 rounded-[10px] text-xs font-medium text-body hover:bg-hover-tint flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                Sign out / Switch user
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
