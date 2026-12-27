import { ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HeadMeta } from '../components/HeadMeta';
import { MovieCard } from '../components/MovieCard';
import { Link } from '../components/RouterContext';
import { buildChannelJsonLd, buildOfficialChannelUrl } from '../lib/seo.js';
import type { Channel } from '../types';

export function ChannelsIndexPage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/channels')
      .then((res) => res.json())
      .then((payload) => {
        if (active) {
          setChannels(payload.channels || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <HeadMeta
        title="Nollywood YouTube Channel Hubs | Nollywood.top"
        description="Explore unofficial fan guides and complete release archives for Ruth Kadiri TV, Omoni Oboli TV, Maurice Sam TV, Bimbo Ademoye TV, and more."
        canonicalPath="/channels"
      />
      <main className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:px-8">
        <header className="border-b border-[#E6E1D8] pb-8">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-[#854D0E]">
              Unofficial Fan Hubs
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-[#181615]">
              Indexed Nollywood YouTube Channels
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#5C564F]">
              Every hub below is an independent editorial guide hosted on Nollywood.top, linking directly to official
              creator YouTube channels and official video embeds.
            </p>
          </div>
        </header>

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-44 animate-pulse rounded-md bg-[#F2EFE9]" />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {channels.map((channel) => {
              const officialUrl = buildOfficialChannelUrl(channel);
              return (
                <article
                  key={channel.slug}
                  className="flex flex-col justify-between rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/45 p-6"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                        <Link
                          to={`/channel/${channel.slug}`}
                          className="hover:text-[#14532D] transition-colors"
                        >
                          {channel.name}
                        </Link>
                      </h2>
                      <span className="font-mono text-xs text-[#5C564F] tabular-nums shrink-0">
                        {channel.movie_count || 0} guides
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#5C564F]">
                      Unofficial Fan Guide · {channel.handle || 'Official YouTube Creator'}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#3F3A35]">
                      {channel.description}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E1D8] pt-4 text-sm">
                    <Link
                      to={`/channel/${channel.slug}`}
                      className="font-medium text-[#14532D] hover:underline underline-offset-4"
                    >
                      Open Release Archive
                    </Link>
                    <a
                      href={officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#5C564F] hover:text-[#181615]"
                    >
                      Official YouTube
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}

export function ChannelDetailPage({ slug }: { slug: string }) {
  const [channel, setChannel] = useState<Channel | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [formatFilter, setFormatFilter] = useState<'all' | 'full' | 'multipart'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'views'>('recent');

  useEffect(() => {
    let active = true;
    setChannel(null);
    setNotFound(false);

    fetch(`/api/channels/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        return res.json();
      })
      .then((payload) => {
        if (active && payload?.channel) setChannel(payload.channel);
      })
      .catch(() => {
        if (active) setNotFound(true);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const jsonLd = useMemo(() => (channel ? buildChannelJsonLd(channel) : []), [channel]);

  const filteredMovies = useMemo(() => {
    const base = channel?.movies || [];
    const subset = base.filter((movie) => {
      if (formatFilter === 'full') return /full/i.test(movie.part_info || '');
      if (formatFilter === 'multipart') return /part/i.test(movie.part_info || '');
      return true;
    });
    return [...subset].sort((a, b) => {
      if (sortBy === 'views') return Number(b.views_snapshot || 0) - Number(a.views_snapshot || 0);
      return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
    });
  }, [channel, formatFilter, sortBy]);

  if (notFound) {
    return (
      <>
        <HeadMeta
          title="Channel Hub Not Found | Nollywood.top"
          description="Requested Nollywood channel hub was not found."
          canonicalPath={`/channel/${slug}`}
          robots="noindex, follow"
        />
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="font-serif text-3xl font-semibold text-[#181615]">Channel Hub Not Found</h1>
          <Link to="/channels" className="mt-4 inline-block text-sm font-medium text-[#14532D] underline">
            Browse all active channel hubs
          </Link>
        </main>
      </>
    );
  }

  if (!channel) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-md bg-[#F2EFE9]" />
      </main>
    );
  }

  const officialUrl = buildOfficialChannelUrl(channel);

  return (
    <>
      <HeadMeta
        title={`${channel.name} — Unofficial Fan Guide & Movie Index | Nollywood.top`}
        description={channel.description.slice(0, 158)}
        canonicalPath={`/channel/${channel.slug}`}
        jsonLd={jsonLd}
      />
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-[#5C564F]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#181615] hover:underline underline-offset-4">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/channels" className="hover:text-[#181615] hover:underline underline-offset-4">
                Channels
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#181615] font-medium">
              {channel.name}
            </li>
          </ol>
        </nav>

        <header className="border-b border-[#E6E1D8] pb-8">
          <p className="text-xs font-medium tracking-wide text-[#854D0E]">
            Unofficial Fan Guide · {channel.handle || 'YouTube Channel Hub'}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#181615]">
            {channel.name}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#3F3A35]">
            {channel.description}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <a
              href={officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#14532D] hover:underline underline-offset-4"
            >
              Visit Official YouTube Channel ({channel.handle || channel.name})
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <span className="font-mono text-xs text-[#5C564F] tabular-nums">
              {channel.movies?.length || 0} indexed movie guides
            </span>
          </div>
        </header>

        {/* Interactive Filter & Sort Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Filter releases by format"
            className="inline-flex items-center gap-1 rounded-md border border-[#E6E1D8] bg-[#F2EFE9] p-1"
          >
            {[
              { id: 'all', label: 'All Releases' },
              { id: 'full', label: 'Full Features' },
              { id: 'multipart', label: 'Multi-Part' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFormatFilter(tab.id as 'all' | 'full' | 'multipart')}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  formatFilter === tab.id
                    ? 'bg-[#FBF9F5] text-[#181615] shadow-xs'
                    : 'text-[#5C564F] hover:text-[#181615]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-sm">
            <label htmlFor="channel-sort" className="text-xs text-[#5C564F]">
              Sort by
            </label>
            <select
              id="channel-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'views')}
              className="rounded-md border border-[#E6E1D8] bg-[#FBF9F5] px-3 py-1.5 text-xs font-medium text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
            >
              <option value="recent">Latest Published</option>
              <option value="views">Most Viewed</option>
            </select>
          </div>
        </div>

        {filteredMovies.length === 0 ? (
          <div className="mt-10 rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/50 px-6 py-10 text-center">
            <p className="text-sm text-[#5C564F]">
              No indexed releases match this format filter on {channel.name}.
            </p>
            <button
              type="button"
              onClick={() => setFormatFilter('all')}
              className="mt-3 text-sm font-medium text-[#14532D] underline underline-offset-4"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {filteredMovies.map((movie) => (
              <MovieCard key={movie.slug} movie={movie} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
