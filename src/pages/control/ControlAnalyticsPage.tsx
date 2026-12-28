import { Bot, Globe, RefreshCw, Users } from 'lucide-react';
import { Link } from '../../components/RouterContext';
import type { AccentConfig, AnalyticsSummary } from './types';

interface ControlAnalyticsPageProps {
  accentStyle: AccentConfig;
  analytics: AnalyticsSummary | null;
  loading: boolean;
  onRefresh: () => void;
}

export function ControlAnalyticsPage({
  accentStyle,
  analytics,
  loading,
  onRefresh,
}: ControlAnalyticsPageProps) {
  const totals = analytics?.totals || {
    uniqueVisitors: 0,
    totalHumanViews: 0,
    totalBotCrawls: 0,
    totalExternalReferrals: 0,
    countriesCount: 0,
  };

  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">
            Session-Deduplicated Traffic &amp; Crawler Intelligence
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#F4EFF4]">
            Visitors, Referrers &amp; Bots
          </h1>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={onRefresh}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60 ${accentStyle.bg}`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          {loading ? 'Refreshing...' : 'Refresh Analytics'}
        </button>
      </section>

      {/* 4 KPI Cards: Human Visitors vs Page Views vs Bots vs Countries */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="admin-v40-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[#F4EFF4]/60">
            <span>Unique Human Visitors</span>
            <Users className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#F4EFF4] tabular-nums">
            {totals.uniqueVisitors.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[11px] text-emerald-300">
            Deduplicated per visitor session
          </p>
        </div>

        <div className="admin-v40-card rounded-2xl p-5">
          <p className="text-xs text-[#F4EFF4]/60">Human Page Views</p>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#F4EFF4] tabular-nums">
            {totals.totalHumanViews.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#F4EFF4]/55">
            {totals.totalExternalReferrals.toLocaleString()} from external referrers
          </p>
        </div>

        <div className="admin-v40-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[#F4EFF4]/60">
            <span>Bots &amp; Crawlers</span>
            <Bot className="h-4 w-4 text-[#F0B400]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#F0B400] tabular-nums">
            {totals.totalBotCrawls.toLocaleString()}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#F4EFF4]/55">
            Excluded from human visitor counts
          </p>
        </div>

        <div className="admin-v40-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[#F4EFF4]/60">
            <span>Countries</span>
            <Globe className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-serif text-3xl font-semibold text-[#F4EFF4] tabular-nums">
            {totals.countriesCount}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#F4EFF4]/55">Geo-detected regions</p>
        </div>
      </section>

      {/* Countries with Flags + Biggest Referrers */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="admin-v40-card rounded-[24px] p-6 lg:col-span-6">
          <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">
            Visitor Countries &amp; Flags
          </h2>
          <div className="mt-4 divide-y divide-white/10">
            {!analytics || analytics.countries.length === 0 ? (
              <p className="py-6 text-xs text-[#F4EFF4]/55">
                No visitor country data recorded yet. Browse public pages to record live traffic.
              </p>
            ) : (
              analytics.countries.map((c) => (
                <div key={c.code} className="flex items-center justify-between py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-xl" aria-hidden="true">
                      {c.flag}
                    </span>
                    <div>
                      <p className="font-medium text-[#F4EFF4]">{c.name}</p>
                      <p className="font-mono text-[10px] text-[#F4EFF4]/50">{c.code}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums">
                    <p className={`font-semibold ${accentStyle.text}`}>{c.uniqueVisitors} visitors</p>
                    <p className="text-[#F4EFF4]/55">{c.views} views</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="admin-v40-card rounded-[24px] p-6 lg:col-span-6">
          <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">Biggest Referrers</h2>
          <div className="mt-4 divide-y divide-white/10">
            {!analytics || analytics.biggestReferrers.length === 0 ? (
              <p className="py-6 text-xs text-[#F4EFF4]/55">
                No external referrers recorded yet (direct visits are excluded from external referrers).
              </p>
            ) : (
              analytics.biggestReferrers.map((r) => (
                <div key={r.host} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F4EFF4]">{r.host}</p>
                    <p className="truncate font-mono text-[11px] text-[#F4EFF4]/55">
                      Top landing: {r.topPage}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <p className={`font-semibold ${accentStyle.text}`}>{r.visits} visits</p>
                    <p className="text-[#F4EFF4]/55">{r.uniqueVisitors} unique</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Top Accessed Pages */}
      <section className="admin-v40-card rounded-[24px] p-6">
        <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">Top Accessed Pages</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase tracking-widest text-[#F4EFF4]/55">
                <th className="py-3 pr-4 font-medium">Page Path</th>
                <th className="py-3 pr-4 font-medium">Human Views</th>
                <th className="py-3 pr-4 font-medium">Unique Visitors</th>
                <th className="py-3 pr-4 font-medium">Bot Crawls</th>
                <th className="py-3 font-medium">Top Referrer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {!analytics || analytics.topPages.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#F4EFF4]/55">
                    No page views recorded yet.
                  </td>
                </tr>
              ) : (
                analytics.topPages.map((p) => (
                  <tr key={p.path}>
                    <td className="py-3 pr-4 font-mono">
                      <Link to={p.path} className={`hover:underline ${accentStyle.text}`}>
                        {p.path}
                      </Link>
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-[#F4EFF4]">{p.humanViews}</td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-emerald-300">
                      {p.uniqueVisitors}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums text-[#F0B400]">{p.botCrawls}</td>
                    <td className="py-3 font-mono text-[#F4EFF4]/65">{p.topReferrer}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pages with Highest Referrers + Bots & Crawlers */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="admin-v40-card rounded-[24px] p-6 lg:col-span-6">
          <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">
            Pages with Highest Referrers
          </h2>
          <div className="mt-4 divide-y divide-white/10">
            {!analytics || analytics.pagesWithHighestReferrers.length === 0 ? (
              <p className="py-6 text-xs text-[#F4EFF4]/55">No referred pages recorded yet.</p>
            ) : (
              analytics.pagesWithHighestReferrers.map((p) => (
                <div key={p.path} className="py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono font-medium text-[#F4EFF4]">{p.path}</span>
                    <span className={`shrink-0 font-mono font-semibold ${accentStyle.text}`}>
                      {p.referralViews} referrals
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#F4EFF4]/55">{p.referrersSummary}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="admin-v40-card rounded-[24px] p-6 lg:col-span-6">
          <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">
            Bots &amp; Search Crawlers
          </h2>
          <div className="mt-4 divide-y divide-white/10">
            {!analytics || analytics.bots.length === 0 ? (
              <p className="py-6 text-xs text-[#F4EFF4]/55">
                No search bots or crawlers detected yet.
              </p>
            ) : (
              analytics.bots.map((b) => (
                <div key={b.name} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#F0B400]">{b.name}</p>
                    <p className="truncate font-mono text-[11px] text-[#F4EFF4]/55">
                      Last crawled: {b.lastPath}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono tabular-nums">
                    <p className="font-semibold text-[#F4EFF4]">{b.crawls} crawls</p>
                    <p className="text-[10px] text-[#F4EFF4]/50">
                      {b.lastSeen ? new Date(b.lastSeen).toLocaleTimeString() : ''}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

