import type { ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  Home,
  LayoutDashboard,
  User,
} from 'lucide-react';
import type { AppTab, UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  user: UserProfile;
  isAdmin: boolean;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  noticeCount: number;
  children: ReactNode;
}

export function AppShell({
  user,
  isAdmin,
  activeTab,
  onSelectTab,
  noticeCount,
  children,
}: AppShellProps) {
  const navItems: { id: AppTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'notices', label: 'Notices', icon: Bell },
    ...(isAdmin ? [{ id: 'admin' as AppTab, label: 'Admin', icon: LayoutDashboard }] : []),
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex">
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E5E7EB] z-30">
        <div className="h-16 px-6 flex items-center border-b border-[#E5E7EB]">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="font-display text-xl font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap cursor-pointer"
          >
            KARTIK SIR
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Main navigation">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => onSelectTab(nav.id)}
                className={`w-full flex items-center justify-between gap-3 h-11 px-3.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  <span>{nav.label}</span>
                </span>
                {nav.id === 'notices' && noticeCount > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#64748B]">
                    {noticeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5E7EB] space-y-3">
          <PWAInstallButton variant="full" label="Install App" />
          <div className="px-1">
            <p className="text-sm font-semibold text-[#0F172A] truncate">{user.displayName}</p>
            <p className="text-xs text-[#64748B]">{isAdmin ? 'Admin account' : 'Student account'}</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        {/* Compact Mobile Sticky Header (52px) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="font-display text-lg font-extrabold tracking-tight text-[#0F172A] whitespace-nowrap cursor-pointer"
          >
            KARTIK SIR
          </button>
          <PWAInstallButton variant="subtle" label="Install" />
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-8">
          {children}
        </main>
      </div>

      {/* Fixed Mobile Bottom Thumb-Zone Navigation (60px -> total sticky 112px / 844px = 13.2% < 15%) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-[#E5E7EB] pb-safe"
      >
        <div
          className={`h-full grid items-center ${
            navItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => onSelectTab(nav.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'text-[#1D4ED8]' : 'text-[#64748B]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                <span className="text-[11px] font-medium leading-none">{nav.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
