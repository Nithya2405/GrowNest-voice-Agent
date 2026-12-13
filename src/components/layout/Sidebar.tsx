import React from 'react';
import {
  Award,
  BarChart3,
  History,
  LayoutDashboard,
  Leaf,
  PhoneCall,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { NavPage } from '../../types/domain';

interface SidebarProps {
  activePage: NavPage;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (page: NavPage) => void;
}

const NAV_ITEMS: Array<{
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'live-call', label: 'Live Call', icon: PhoneCall },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'call-history', label: 'Call History', icon: History },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'leads', label: 'Leads', icon: Award },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  mobileOpen,
  onCloseMobile,
  onNavigate,
}: SidebarProps) {
  const isItemActive = (itemId: NavPage) => {
    if (itemId === 'customers' && activePage === 'customer-detail') return true;
    if (itemId === 'leads' && activePage === 'lead-detail') return true;
    return activePage === itemId;
  };

  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-heading/40 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-[248px] bg-sidebar-gradient text-white flex flex-col justify-between transition-transform duration-200 ease-out lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-5 pt-5 pb-6">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-[12px] bg-white/12 ring-1 ring-white/15 flex items-center justify-center shrink-0">
                <Leaf className="h-4.5 w-4.5 text-brand-300" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-bold leading-tight text-white">
                  GrowNest AI
                </p>
                <p className="text-[9px] uppercase tracking-[0.1em] text-white/45 mt-0.5">
                  VOICE AGENT PLATFORM
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden h-10 w-10 -mr-2 rounded-[12px] flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Main navigation" className="px-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full h-10 px-3 rounded-[12px] flex items-center gap-3 text-[13px] font-medium transition-colors duration-150 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300/60 ${
                    active
                      ? 'bg-white/14 text-white'
                      : 'text-white/65 hover:bg-white/7 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-brand-300' : 'text-white/50'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="relative px-5 pb-6 pt-8 overflow-hidden select-none">
          <Leaf
            className="h-28 w-28 text-white/6 absolute -right-4 -bottom-3 pointer-events-none rotate-12"
            aria-hidden="true"
          />
          <div className="relative">
            <p className="text-[13px] font-semibold text-white/80 leading-snug">
              Grow Smarter.
            </p>
            <p className="text-[13px] font-semibold text-white/80 leading-snug">
              Automate Better.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
