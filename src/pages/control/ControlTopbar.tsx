import { Bell, Palette, Search, Sparkles } from 'lucide-react';
import { type RefObject } from 'react';
import type { CastMember, Movie } from '../../types';
import type { AccentConfig, ControlRoute } from './types';

interface SearchHit {
  type: 'movie' | 'cast';
  label: string;
  sub: string;
  movie?: Movie;
  cast?: CastMember;
}

interface AlertItem {
  id: string;
  title: string;
  detail: string;
  action: () => void;
}

interface ControlTopbarProps {
  activeRoute: ControlRoute;
  accentStyle: AccentConfig;
  searchInputRef: RefObject<HTMLInputElement | null>;
  globalQuery: string;
  onGlobalQueryChange: (q: string) => void;
  globalSearchMatches: SearchHit[];
  onSelectSearchHit: (hit: SearchHit) => void;
  onOpenColourSky: () => void;
  onToggleAi: () => void;
  notificationsOpen: boolean;
  onToggleNotifications: () => void;
  onCloseNotifications: () => void;
  editorialAlerts: AlertItem[];
}

export function ControlTopbar({
  activeRoute,
  accentStyle,
  searchInputRef,
  globalQuery,
  onGlobalQueryChange,
  globalSearchMatches,
  onSelectSearchHit,
  onOpenColourSky,
  onToggleAi,
  notificationsOpen,
  onToggleNotifications,
  onCloseNotifications,
  editorialAlerts,
}: ControlTopbarProps) {
  const sectionName =
    activeRoute === 'overview'
      ? 'Overview'
      : activeRoute === 'movies'
        ? 'Movies & pSEO'
        : activeRoute === 'cast'
          ? 'Cast Portraits'
          : activeRoute === 'inbox'
            ? 'Inbox'
            : activeRoute === 'analytics'
              ? 'Analytics'
              : 'System & Sync';

  return (
    <header className="admin-v40-card relative z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 sm:px-5">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-medium text-[#F4EFF4]/55">Nollywood.top</span>
        <span className="text-[#F4EFF4]/35">›</span>
        <span className="font-semibold text-[#F4EFF4]">{sectionName}</span>
      </div>

      {/* Ctrl+K Search Combobox */}
      <div className="relative flex-1 max-w-sm min-w-[200px]">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#F4EFF4]/45"
          aria-hidden="true"
        />
        <input
          ref={searchInputRef}
          type="search"
          value={globalQuery}
          onChange={(e) => onGlobalQueryChange(e.target.value)}
          placeholder="Search movies, cast, channels..."
          aria-label="Global admin search"
          className="w-full rounded-full border border-white/12 bg-white/6 py-1.5 pr-14 pl-8 text-xs text-[#F4EFF4]"
        />
        <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#F4EFF4]/60">
          Ctrl K
        </kbd>

        {globalSearchMatches.length > 0 && (
          <div className="admin-v40-card absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl p-1.5">
            {globalSearchMatches.map((hit, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectSearchHit(hit)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-white/10"
              >
                <span className="truncate font-medium text-[#F4EFF4]">{hit.label}</span>
                <span className="ml-2 shrink-0 font-mono text-[10px] text-[#F4EFF4]/55">
                  {hit.sub}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenColourSky}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#F4EFF4] hover:bg-white/12"
        >
          <Palette className="h-3.5 w-3.5" aria-hidden="true" />
          Colour &amp; sky
        </button>

        <button
          type="button"
          onClick={onToggleAi}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${accentStyle.bg}`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          AI assistant
        </button>

        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={onToggleNotifications}
            className="relative flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/6 text-[#F4EFF4] hover:bg-white/12"
          >
            <Bell className="h-3.5 w-3.5" aria-hidden="true" />
            {editorialAlerts.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F0B400] font-mono text-[9px] font-bold text-[#141414]">
                {editorialAlerts.length}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="admin-v40-card absolute top-full right-0 z-50 mt-2 w-80 rounded-2xl p-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-semibold text-[#F4EFF4]">Notifications</span>
                <button
                  type="button"
                  onClick={onCloseNotifications}
                  className="text-[11px] text-[#F4EFF4]/60 hover:text-[#F4EFF4]"
                >
                  Close
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {editorialAlerts.length === 0 ? (
                  <p className="text-xs text-[#F4EFF4]/60">All systems and guides look healthy.</p>
                ) : (
                  editorialAlerts.map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      onClick={al.action}
                      className="admin-v40-subcard block w-full rounded-xl p-2.5 text-left hover:bg-white/8"
                    >
                      <p className="text-xs font-medium text-[#F4EFF4]">{al.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#F4EFF4]/60">{al.detail}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

