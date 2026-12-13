import React, { useState } from 'react';
import type { ConnectionMode, NavPage } from '../../types/domain';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import type { NotificationItem } from './TopBar';

interface AppShellProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (val: string) => void;
  connectionMode: ConnectionMode;
  userName: string;
  userRole: string;
  notifications: NotificationItem[];
  onMarkAllNotificationsRead: () => void;
  onOpenAuth: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  connectionMode,
  userName,
  userRole,
  notifications,
  onMarkAllNotificationsRead,
  onOpenAuth,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isLockedViewport = activePage === 'live-call';

  return (
    <div
      className={`min-h-screen bg-page text-body ${
        isLockedViewport ? 'lg:h-screen lg:overflow-hidden' : ''
      }`}
    >
      <Sidebar
        activePage={activePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onNavigate={onNavigate}
      />

      <div
        className={`lg:pl-[248px] min-h-screen flex flex-col ${
          isLockedViewport ? 'lg:h-full lg:min-h-0' : ''
        }`}
      >
        <TopBar
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          onSearchSubmit={onSearchSubmit}
          connectionMode={connectionMode}
          userName={userName}
          userRole={userRole}
          notifications={notifications}
          onMarkAllNotificationsRead={onMarkAllNotificationsRead}
          onOpenMenu={() => setMobileOpen(true)}
          onOpenAuth={onOpenAuth}
        />

        <main
          className={`flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 ${
            isLockedViewport
              ? 'lg:p-6 lg:min-h-0 lg:overflow-hidden lg:flex lg:flex-col'
              : 'lg:p-8 space-y-5'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
