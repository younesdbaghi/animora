import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Compass, ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { LanguageDropdown } from '../../components/LanguageDropdown';

export interface NavTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardLayoutProps {
  title: string;
  subtitle: string;
  tabs: NavTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  onRelaunchGuide?: () => void;
  children: React.ReactNode;
}

export function DashboardLayout({
  title,
  subtitle,
  tabs,
  activeTab,
  onTabChange,
  onRelaunchGuide,
  children,
}: DashboardLayoutProps) {
  const { user, unreadCount, socketConnected, logout } = useAuth();
  const { t, trRole } = useI18n();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-deep text-ivory w-64 shrink-0 border-r border-gold/15">
      <div className="p-6 border-b border-white/10 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-ivory p-0.5 ring-1 ring-gold/60 overflow-hidden shrink-0">
            <img
              src="/assets/aistudio/image_ee91f9ef.png"
              alt="ANIMORA"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <span className="font-serif text-lg tracking-[0.14em]">ANIMORA</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 text-ivory/70"
          aria-label={t.common.close}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-6 py-4 border-b border-white/10 space-y-1">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
          {user ? trRole(user.role) : ''}
        </div>
        <div className="text-sm font-semibold truncate">{user?.name}</div>
        <div className="text-xs text-ivory/60 truncate">{user?.email}</div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                onTabChange(tab.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                active
                  ? 'bg-forest text-gold border border-gold/30 shadow-xs'
                  : 'text-ivory/80 hover:bg-forest/60 hover:text-ivory'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-gold text-deep text-[10px] font-mono font-bold tabular-nums">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-2 text-xs">
        <div className="flex items-center justify-between text-ivory/60 px-2">
          <span>{t.dashboard.realtimeSocket}</span>
          <span className={socketConnected ? 'text-sage font-mono' : 'text-amber-300 font-mono'}>
            {socketConnected ? t.dashboard.connected : t.dashboard.connecting}
          </span>
        </div>

        {onRelaunchGuide && (
          <button
            type="button"
            onClick={() => {
              onRelaunchGuide();
              setSidebarOpen(false);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-gold hover:bg-forest transition"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{t.guide.resumeBadge} (01 / 05)</span>
          </button>
        )}

        <Link
          to="/experiences"
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-ivory/80 hover:bg-forest transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{t.dashboard.publicCatalog}</span>
        </Link>

        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-ivory/80 hover:bg-red-950/60 hover:text-red-200 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t.dashboard.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory text-charcoal">
      <aside className="hidden lg:block sticky top-0 h-screen">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-ivory/94 backdrop-blur-md border-b border-forest/10 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Menu"
              className="lg:hidden p-2 rounded-lg border border-forest/15 bg-offwhite"
            >
              <Menu className="w-5 h-5 text-forest" />
            </button>
            <div className="min-w-0">
              <h1 className="font-serif text-xl sm:text-2xl text-forest truncate">{title}</h1>
              <p className="text-xs text-charcoal/65 truncate">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageDropdown variant="light" compact />

            <button
              type="button"
              onClick={() => onTabChange('notifications')}
              className="relative p-2 rounded-[10px] bg-offwhite border border-forest/15 text-forest hover:bg-sand/50 shrink-0 transition"
              aria-label={t.dashboard.notifications}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
