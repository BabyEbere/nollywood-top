import {
  BarChart3,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  LayoutDashboard,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import type { ControlRoute, IntegrationsInfo } from './types';

interface ControlSidebarProps {
  activeRoute: ControlRoute;
  onNavigateRoute: (route: ControlRoute) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  moviesCount: number;
  draftCount: number;
  castCount: number;
  inboxCount: number;
  runsCount: number;
  seoReadyCount: number;
  integrations: IntegrationsInfo | null;
  adminAccount: { name: string; email: string } | null;
  onFocusSearch: () => void;
  onNewMovie: () => void;
  onFilterDrafts: () => void;
  onOpenAi: () => void;
  onExportCatalog: () => void;
  onRunDrySync: () => void;
  onSignOut: () => void;
}

export function ControlSidebar({
  activeRoute,
  onNavigateRoute,
  collapsed,
  onToggleCollapse,
  moviesCount,
  draftCount,
  castCount,
  inboxCount,
  runsCount,
  seoReadyCount,
  integrations,
  adminAccount,
  onFocusSearch,
  onNewMovie,
  onFilterDrafts,
  onOpenAi,
  onExportCatalog,
  onRunDrySync,
  onSignOut,
}: ControlSidebarProps) {
  const [moviesExpanded, setMoviesExpanded] = useState(true);
  const adminFirstName = (adminAccount?.name || 'Editor').split(' ')[0];
  const sectionLabel =
    activeRoute === 'overview'
      ? 'OVERVIEW'
      : activeRoute === 'movies'
        ? 'MOVIES'
        : activeRoute === 'cast'
          ? 'CAST'
          : activeRoute === 'inbox'
            ? 'INBOX'
            : activeRoute === 'analytics'
              ? 'ANALYTICS'
              : 'SYSTEM';

  if (collapsed) {
    return (
      <aside className="shrink-0 lg:w-20">
        <div className="admin-v40-card sticky top-4 flex flex-row items-center justify-between gap-2 rounded-[26px] p-3 lg:min-h-[calc(100vh-2rem)] lg:flex-col">
          <button
            type="button"
            title="Expand sidebar"
            onClick={onToggleCollapse}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#F4EFF4] hover:bg-white/20"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="flex flex-row gap-2.5 lg:flex-col">
            <button
              type="button"
              title="Search (Ctrl K)"
              onClick={onFocusSearch}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/6 text-[#F4EFF4]/80 hover:bg-white/15"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            {[
              { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard, badge: 0 },
              { id: 'movies' as const, label: 'Movies & pSEO', icon: Film, badge: draftCount },
              { id: 'cast' as const, label: 'Cast Portraits', icon: Users, badge: castCount },
              { id: 'inbox' as const, label: 'Inbox', icon: Mail, badge: inboxCount },
              { id: 'analytics' as const, label: 'Analytics', icon: BarChart3, badge: 0 },
              { id: 'ops' as const, label: 'System & Sync', icon: Settings, badge: runsCount },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => onNavigateRoute(item.id)}
                  className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-all ${
                    isActive
                      ? 'bg-white text-[#141414] shadow-sm'
                      : 'bg-white/6 text-[#F4EFF4]/80 hover:bg-white/15'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.badge > 0 && !isActive && (
                    <span className="absolute -top-1 -right-1 rounded-full bg-[#F0B400] px-1 font-mono text-[9px] font-bold text-[#141414]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            title="Sign Out"
            onClick={onSignOut}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/6 text-[#F4EFF4]/75 hover:bg-white/15"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="shrink-0 lg:w-[296px]">
      <div className="admin-v40-card sticky top-4 flex overflow-hidden rounded-[26px] lg:min-h-[calc(100vh-2rem)]">
        {/* Main Dark Glass Sidebar */}
        <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div>
            {/* Brand Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 font-serif text-sm font-bold text-[#F4EFF4]">
                  N
                </div>
                <div>
                  <p className="font-serif text-base font-semibold leading-tight tracking-tight text-[#F4EFF4]">
                    Nollywood
                  </p>
                  <p className="text-[11px] text-[#F4EFF4]/55">Editorial control centre</p>
                </div>
              </div>
              <button
                type="button"
                title="Collapse sidebar"
                onClick={onToggleCollapse}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#F4EFF4]/75 hover:bg-white/15"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Search Trigger */}
            <button
              type="button"
              onClick={onFocusSearch}
              className="admin-v40-input mt-4 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs text-[#F4EFF4]/55 hover:border-white/25"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                Search movies, cast...
              </span>
              <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px]">Ctrl K</kbd>
            </button>

            {/* Primary Navigation */}
            <nav aria-label="Control studio navigation" className="mt-5 space-y-1">
              <button
                type="button"
                onClick={() => onNavigateRoute('overview')}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-medium transition-all ${
                  activeRoute === 'overview'
                    ? 'sm:-mr-5 sm:pr-5 rounded-xl sm:rounded-r-none bg-white text-[#141414] shadow-sm'
                    : 'rounded-xl text-[#F4EFF4]/75 hover:bg-white/8 hover:text-[#F4EFF4]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                  Overview
                </span>
              </button>

              {/* Expandable Movies & pSEO Group */}
              <div>
                <div
                  className={`flex w-full items-center justify-between px-3 py-2.5 text-xs font-medium transition-all ${
                    activeRoute === 'movies'
                      ? 'sm:-mr-5 sm:pr-5 rounded-xl sm:rounded-r-none bg-white text-[#141414] shadow-sm'
                      : 'rounded-xl text-[#F4EFF4]/75 hover:bg-white/8 hover:text-[#F4EFF4]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateRoute('movies')}
                    className="flex flex-1 items-center gap-2.5 text-left"
                  >
                    <Film className="h-3.5 w-3.5" aria-hidden="true" />
                    Movies &amp; pSEO
                  </button>
                  <div className="flex items-center gap-1.5">
                    {draftCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                          activeRoute === 'movies'
                            ? 'bg-[#141414]/12 text-[#141414]'
                            : 'bg-[#F0B400]/20 text-[#F0B400]'
                        }`}
                      >
                        {draftCount}
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Toggle Movies submenu"
                      onClick={() => setMoviesExpanded((v) => !v)}
                      className="rounded p-0.5 opacity-70 hover:opacity-100"
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${
                          moviesExpanded ? '' : '-rotate-90'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {moviesExpanded && (
                  <div className="mt-1 ml-6 space-y-0.5 border-l border-white/10 pl-3 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onNavigateRoute('movies')}
                      className="block w-full rounded-lg px-2 py-1.5 text-left text-[#F4EFF4]/70 hover:bg-white/8 hover:text-[#F4EFF4]"
                    >
                      All Guides ({moviesCount})
                    </button>
                    <button
                      type="button"
                      onClick={onFilterDrafts}
                      className="block w-full rounded-lg px-2 py-1.5 text-left text-[#F4EFF4]/70 hover:bg-white/8 hover:text-[#F4EFF4]"
                    >
                      Needs 1,000+ Words ({draftCount})
                    </button>
                    <button
                      type="button"
                      onClick={onNewMovie}
                      className="block w-full rounded-lg px-2 py-1.5 text-left text-[#F4EFF4]/70 hover:bg-white/8 hover:text-[#F4EFF4]"
                    >
                      + New Movie Guide
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigateRoute('cast')}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-medium transition-all ${
                  activeRoute === 'cast'
                    ? 'sm:-mr-5 sm:pr-5 rounded-xl sm:rounded-r-none bg-white text-[#141414] shadow-sm'
                    : 'rounded-xl text-[#F4EFF4]/75 hover:bg-white/8 hover:text-[#F4EFF4]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Cast Portraits
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    activeRoute === 'cast'
                      ? 'bg-[#141414]/12 text-[#141414]'
                      : 'bg-white/10 text-[#F4EFF4]/70'
                  }`}
                >
                  {castCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateRoute('inbox')}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-medium transition-all ${
                  activeRoute === 'inbox'
                    ? 'sm:-mr-5 sm:pr-5 rounded-xl sm:rounded-r-none bg-white text-[#141414] shadow-sm'
                    : 'rounded-xl text-[#F4EFF4]/75 hover:bg-white/8 hover:text-[#F4EFF4]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Inbox
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    activeRoute === 'inbox'
                      ? 'bg-[#141414]/12 text-[#141414]'
                      : inboxCount > 0
                        ? 'bg-[#F0B400]/20 text-[#F0B400]'
                        : 'bg-white/10 text-[#F4EFF4]/70'
                  }`}
                >
                  {inboxCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateRoute('analytics')}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-medium transition-all ${
                  activeRoute === 'analytics'
                    ? 'sm:-mr-5 sm:pr-5 rounded-xl sm:rounded-r-none bg-white text-[#141414] shadow-sm'
                    : 'rounded-xl text-[#F4EFF4]/75 hover:bg-white/8 hover:text-[#F4EFF4]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Analytics
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateRoute('ops')}
                className={`flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-medium transition-all ${
                  activeRoute === 'ops'
                    ? 'sm:-mr-5 sm:pr-5 rounded-xl sm:rounded-r-none bg-white text-[#141414] shadow-sm'
                    : 'rounded-xl text-[#F4EFF4]/75 hover:bg-white/8 hover:text-[#F4EFF4]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  System &amp; Sync
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                    activeRoute === 'ops'
                      ? 'bg-[#141414]/12 text-[#141414]'
                      : 'bg-white/10 text-[#F4EFF4]/70'
                  }`}
                >
                  {runsCount}
                </span>
              </button>
            </nav>
          </div>

          {/* Footer: Base DB Card + Profile */}
          <div className="mt-6 space-y-3 border-t border-white/10 pt-4">
            <div className="admin-v40-subcard rounded-2xl p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#F4EFF4]/80">Base DB Plan</span>
                <span className="rounded-full bg-[#F0B400]/20 px-2 py-0.5 font-mono text-[10px] text-[#F0B400]">
                  {integrations?.baseKeyType || 'preview'}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] text-[#F4EFF4]/50">
                {seoReadyCount} of {moviesCount} guides ready
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/5 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 font-mono text-xs font-semibold text-[#F4EFF4]">
                  {adminFirstName.slice(0, 2).toUpperCase()}
                  <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-[#160F15] bg-emerald-400" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#F4EFF4]">
                    {adminAccount?.name || 'Editorial Admin'}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[#F4EFF4]/55">
                    {adminAccount?.email || 'Authenticated'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                title="Sign Out"
                onClick={onSignOut}
                className="rounded-lg p-1.5 text-[#F4EFF4]/60 hover:bg-white/10 hover:text-[#F4EFF4]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Inverted White Vertical Action Rail */}
        <div className="hidden sm:flex w-11 shrink-0 flex-col items-center justify-between bg-white py-4 text-[#141414]">
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              title="New Movie Guide"
              onClick={onNewMovie}
              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/8"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              title="Ask AI Assistant"
              onClick={onOpenAi}
              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/8"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </button>
            {activeRoute === 'ops' ? (
              <button
                type="button"
                title="Run YouTube Dry-Run"
                onClick={onRunDrySync}
                className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/8"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                title="Export Catalog JSON"
                onClick={onExportCatalog}
                className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/8"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <span
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[#141414]/65"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            {sectionLabel}
          </span>
        </div>
      </div>
    </aside>
  );
}

