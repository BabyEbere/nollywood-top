import { ArrowRight, Plus, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AdSlotSetting, CastMember, Channel, Movie, SyncRun } from '../../types';
import type { AccentConfig, IntegrationsInfo } from './types';

interface ControlOverviewPageProps {
  adminFirstName: string;
  todayLabel: string;
  accentStyle: AccentConfig;
  movies: Movie[];
  channels: Channel[];
  castDirectory: CastMember[];
  runs: SyncRun[];
  slotsList: AdSlotSetting[];
  integrations: IntegrationsInfo | null;
  dryRunning: boolean;
  onRunDrySync: () => void;
  onNewMovie: () => void;
  onEditMovie: (movie: Movie) => void;
}

export function ControlOverviewPage({
  adminFirstName,
  todayLabel,
  accentStyle,
  movies,
  channels,
  castDirectory,
  runs,
  slotsList,
  integrations,
  dryRunning,
  onRunDrySync,
  onNewMovie,
  onEditMovie,
}: ControlOverviewPageProps) {
  const [metric, setMetric] = useState<'guides' | 'views'>('guides');
  const [channelFilter, setChannelFilter] = useState<string>('all');

  const seoReadyCount = movies.filter((m) => (m.word_count || 0) >= 1000).length;
  const seoPct = movies.length > 0 ? Math.round((seoReadyCount / movies.length) * 100) : 0;
  const activeMonetagCount = slotsList.filter((s) => s.enabled).length;

  const filteredMovies = useMemo(() => {
    if (channelFilter === 'all') return movies;
    return movies.filter((m) => m.channel_slug === channelFilter);
  }, [movies, channelFilter]);

  const totalViews = useMemo(
    () => filteredMovies.reduce((sum, m) => sum + Number(m.views_snapshot || 0), 0),
    [filteredMovies]
  );

  const needsAttention = useMemo(
    () => movies.filter((m) => (m.word_count || 0) < 1000).slice(0, 5),
    [movies]
  );

  return (
    <div className="space-y-5">
      {/* Greeting Header */}
      <section className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F4EFF4]/55">
            {todayLabel}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#F4EFF4] sm:text-4xl">
            Good day, {adminFirstName}
          </h1>
          <p className="mt-1.5 text-sm text-[#F4EFF4]/65">
            {movies.length} movie guides indexed, {seoReadyCount} meeting the 1,000+ word SEO target, and{' '}
            {runs.length} sync runs logged.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={dryRunning}
            onClick={onRunDrySync}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-[#F4EFF4] hover:bg-white/14 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${dryRunning ? 'animate-spin' : ''}`} />
            {dryRunning ? 'Checking...' : 'YouTube Dry-Run'}
          </button>
          <button
            type="button"
            onClick={onNewMovie}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-sm ${accentStyle.bg}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Movie Guide
          </button>
        </div>
      </section>

      {/* Primary 2:1 Row */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="admin-v40-card rounded-[24px] p-6 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">
                {metric === 'guides'
                  ? 'Catalog Coverage · Active Channels'
                  : 'YouTube Views Snapshot · Active Channels'}
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-serif text-4xl font-semibold text-[#F4EFF4] tabular-nums">
                  {metric === 'guides'
                    ? `${filteredMovies.length} Guides`
                    : `${(totalViews / 1_000_000).toFixed(1)}M Views`}
                </span>
                <span className={`font-mono text-xs ${accentStyle.text}`}>
                  {channelFilter === 'all'
                    ? `${channels.length} active YouTube hubs`
                    : channels.find((c) => c.slug === channelFilter)?.name || 'Filtered'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/6 p-1">
              <button
                type="button"
                onClick={() => setMetric('guides')}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  metric === 'guides' ? accentStyle.bg : 'text-[#F4EFF4]/75 hover:text-[#F4EFF4]'
                }`}
              >
                Guides
              </button>
              <button
                type="button"
                onClick={() => setMetric('views')}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  metric === 'views' ? accentStyle.bg : 'text-[#F4EFF4]/75 hover:text-[#F4EFF4]'
                }`}
              >
                Views
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setChannelFilter('all')}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                channelFilter === 'all'
                  ? accentStyle.bg
                  : 'border border-white/12 bg-white/5 text-[#F4EFF4]/70 hover:bg-white/10'
              }`}
            >
              All channels
            </button>
            {channels.slice(0, 6).map((ch) => (
              <button
                key={ch.slug}
                type="button"
                onClick={() => setChannelFilter(ch.slug)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  channelFilter === ch.slug
                    ? accentStyle.bg
                    : 'border border-white/12 bg-white/5 text-[#F4EFF4]/70 hover:bg-white/10'
                }`}
              >
                {ch.name}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {channels
              .filter((c) => channelFilter === 'all' || c.slug === channelFilter)
              .slice(0, 7)
              .map((ch) => {
                const chMovies = movies.filter((m) => m.channel_slug === ch.slug);
                const chReady = chMovies.filter((m) => (m.word_count || 0) >= 1000).length;
                const pct = chMovies.length > 0 ? Math.round((chReady / chMovies.length) * 100) : 0;
                const chViews = chMovies.reduce((s, m) => s + Number(m.views_snapshot || 0), 0);
                return (
                  <div key={ch.slug} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F4EFF4]">{ch.name}</span>
                      <span className="font-mono text-[11px] text-[#F4EFF4]/65 tabular-nums">
                        {metric === 'guides'
                          ? `${chReady}/${chMovies.length} ready (${pct}%)`
                          : `${(chViews / 1_000_000).toFixed(2)}M views`}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/8">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${accentStyle.bar}`}
                        style={{
                          width: `${Math.max(
                            metric === 'guides'
                              ? pct
                              : totalViews > 0
                                ? Math.round((chViews / Math.max(totalViews, 1)) * 100)
                                : 0,
                            chMovies.length > 0 ? 8 : 0
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Semi-Circular Editorial Target Gauge */}
        <div className="admin-v40-card flex flex-col justify-between rounded-[24px] p-6 lg:col-span-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">
              Monthly SEO Target
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold text-[#F4EFF4]">
              1,000+ Word Readiness
            </h2>
          </div>

          <div className="my-4 flex flex-col items-center">
            <svg viewBox="0 0 200 115" className="w-48 overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="v40GaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={accentStyle.swatch} />
                  <stop offset="100%" stopColor="#F0B400" />
                </linearGradient>
              </defs>
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M 20 100 A 80 80 0 0 1 180 100"
                fill="none"
                stroke="url(#v40GaugeGrad)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${(seoPct / 100) * 251.3} 251.3`}
              />
            </svg>
            <p className="-mt-8 font-serif text-4xl font-semibold text-[#F4EFF4] tabular-nums">
              {seoPct}%
            </p>
            <span className="mt-2 rounded-full border border-[#F0B400]/30 bg-[#F0B400]/12 px-3 py-1 font-mono text-[11px] text-[#F0B400]">
              {movies.length - seoReadyCount} guides left to enrich
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2">
            <div className="admin-v40-subcard rounded-xl p-2.5 text-center">
              <p className="font-serif text-lg font-semibold text-[#F4EFF4] tabular-nums">
                {seoReadyCount}
              </p>
              <p className="text-[10px] text-[#F4EFF4]/55">Ready</p>
            </div>
            <div className="admin-v40-subcard rounded-xl p-2.5 text-center">
              <p className="font-serif text-lg font-semibold text-[#F4EFF4] tabular-nums">
                {movies.length - seoReadyCount}
              </p>
              <p className="text-[10px] text-[#F4EFF4]/55">Drafts</p>
            </div>
            <div className="admin-v40-subcard rounded-xl p-2.5 text-center">
              <p className="font-serif text-lg font-semibold text-[#F4EFF4] tabular-nums">
                1,000w
              </p>
              <p className="text-[10px] text-[#F4EFF4]/55">Goal</p>
            </div>
          </div>
        </div>
      </section>

      {/* KPI Bento Strip */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="admin-v40-card rounded-2xl p-5">
          <p className="text-xs text-[#F4EFF4]/60">Cast Archive Profiles</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#F4EFF4] tabular-nums">
            {castDirectory.length}
          </p>
          <p className="mt-1 font-mono text-[11px] text-emerald-300">Reusable across films</p>
        </div>
        <div className="admin-v40-card rounded-2xl p-5">
          <p className="text-xs text-[#F4EFF4]/60">YouTube Sync Runs</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#F4EFF4] tabular-nums">
            {runs.length}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#F4EFF4]/55">Nov 1, 2026+ filter</p>
        </div>
        <div className="admin-v40-card rounded-2xl p-5">
          <p className="text-xs text-[#F4EFF4]/60">Monetag Active Slots</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#F4EFF4] tabular-nums">
            {activeMonetagCount} / {slotsList.length}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#F0B400]">Popunder locked off</p>
        </div>
        <div className="admin-v40-card rounded-2xl p-5">
          <p className="text-xs text-[#F4EFF4]/60">System Health</p>
          <p className="mt-2 font-serif text-2xl font-semibold text-emerald-300">
            {integrations?.youtubeConfigured && integrations?.geminiConfigured
              ? 'Operational'
              : 'Check Keys'}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#F4EFF4]/55">
            YT: {integrations?.youtubeConfigured ? 'OK' : 'Off'} · AI:{' '}
            {integrations?.geminiConfigured ? 'OK' : 'Off'}
          </p>
        </div>
      </section>

      {/* Needs Attention Queue */}
      {needsAttention.length > 0 && (
        <section className="admin-v40-card rounded-[24px] p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">
                Editorial Queue
              </p>
              <h2 className="mt-1 font-serif text-xl font-semibold text-[#F4EFF4]">
                Guides Under 1,000 Words
              </h2>
            </div>
          </div>
          <div className="mt-3 divide-y divide-white/8">
            {needsAttention.map((m) => (
              <div key={m.slug} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#F4EFF4]">{m.title}</p>
                  <p className="font-mono text-[11px] text-[#F4EFF4]/55">
                    {m.channel_name} · {m.word_count || 0} words
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onEditMovie(m)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-medium text-[#F4EFF4] hover:bg-white/15"
                >
                  Open in Editor
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

