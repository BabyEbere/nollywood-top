import { Search } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { HeadMeta } from '../components/HeadMeta';
import { MovieCard } from '../components/MovieCard';
import { useRouter } from '../components/RouterContext';
import { shouldIndexSearchState } from '../lib/seo.js';
import type { Channel, Movie } from '../types';

export function SearchPage() {
  const { search, navigate } = useRouter();
  const params = new URLSearchParams(search);
  const initialQ = params.get('q') || '';
  const initialChannel = params.get('channel') || '';
  const initialPart = params.get('part') || '';

  const [queryInput, setQueryInput] = useState(initialQ);
  const [channelSlug, setChannelSlug] = useState(initialChannel);
  const [partFilter, setPartFilter] = useState(initialPart);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [results, setResults] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setQueryInput(initialQ);
    setChannelSlug(initialChannel);
    setPartFilter(initialPart);
  }, [initialQ, initialChannel, initialPart]);

  useEffect(() => {
    fetch('/api/channels')
      .then((res) => res.json())
      .then((payload) => setChannels(payload.channels || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    if (!initialQ && !initialChannel && !initialPart) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const qs = new URLSearchParams();
    if (initialQ) qs.set('q', initialQ);
    if (initialChannel) qs.set('channel', initialChannel);
    if (initialPart) qs.set('part', initialPart);

    fetch(`/api/search?${qs.toString()}`)
      .then((res) => res.json())
      .then((payload) => {
        if (active) {
          setResults(payload.results || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialQ, initialChannel, initialPart]);

  const applySearch = (nextQ: string, nextChannel: string, nextPart: string) => {
    const nextParams = new URLSearchParams();
    if (nextQ.trim()) nextParams.set('q', nextQ.trim());
    if (nextChannel) nextParams.set('channel', nextChannel);
    if (nextPart) nextParams.set('part', nextPart);
    const suffix = nextParams.toString();
    navigate(suffix ? `/search?${suffix}` : '/search');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    applySearch(queryInput, channelSlug, partFilter);
  };

  const indexable = shouldIndexSearchState({
    query: initialQ,
    channel: initialChannel,
    part: initialPart,
    resultCount: results.length,
  });

  const hasActiveCriteria = Boolean(initialQ || initialChannel || initialPart);

  return (
    <>
      <HeadMeta
        title={initialQ ? `Search: ${initialQ} | Nollywood.top` : 'Search Movie Guides | Nollywood.top'}
        description="Search indexed Nollywood movie guides, cast credits, plot synopses, and YouTube channel archives."
        canonicalPath="/search"
        robots={indexable ? 'index, follow' : 'noindex, follow'}
      />

      <main className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:px-8">
        <header className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-widest text-[#854D0E]">
            Archive Search
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-[#181615]">
            Search Movie Guides &amp; Cast
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5C564F]">
            Search across movie titles, plot synopses, and credited cast members. Empty and filtered views apply a{' '}
            <code className="font-mono text-xs text-[#181615]">noindex, follow</code> crawler guard automatically.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="mt-7 grid gap-4 border-y border-[#E6E1D8] py-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="archive-search-input" className="block text-xs font-medium text-[#5C564F]">
              Title, synopsis, or actor name
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C564F]"
                aria-hidden="true"
              />
              <input
                id="archive-search-input"
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="e.g. Ikoyi, Ruth Kadiri, Lekki"
                className="w-full rounded-md border border-[#E6E1D8] bg-[#FBF9F5] py-2.5 pr-3 pl-9 text-sm text-[#181615] placeholder:text-[#8A8279] focus-visible:outline-2 focus-visible:outline-[#14532D]"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="archive-channel-select" className="block text-xs font-medium text-[#5C564F]">
              Channel hub
            </label>
            <select
              id="archive-channel-select"
              value={channelSlug}
              onChange={(e) => {
                setChannelSlug(e.target.value);
                applySearch(queryInput, e.target.value, partFilter);
              }}
              className="mt-1.5 w-full rounded-md border border-[#E6E1D8] bg-[#FBF9F5] px-3 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
            >
              <option value="">All active channels</option>
              {channels.map((ch) => (
                <option key={ch.slug} value={ch.slug}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="archive-format-select" className="block text-xs font-medium text-[#5C564F]">
              Release format
            </label>
            <select
              id="archive-format-select"
              value={partFilter}
              onChange={(e) => {
                setPartFilter(e.target.value);
                applySearch(queryInput, channelSlug, e.target.value);
              }}
              className="mt-1.5 w-full rounded-md border border-[#E6E1D8] bg-[#FBF9F5] px-3 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
            >
              <option value="">All formats</option>
              <option value="full">Full Feature</option>
              <option value="multipart">Multi-Part</option>
            </select>
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              className="w-full min-h-10.5 rounded-md bg-[#14532D] px-4 py-2.5 text-sm font-medium text-[#FBF9F5] transition-colors hover:bg-[#0F3F22] whitespace-nowrap"
            >
              Search
            </button>
          </div>
        </form>

        {/* Results */}
        <section aria-live="polite" className="mt-8">
          {!hasActiveCriteria ? (
            <div className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/50 px-6 py-12 text-center">
              <p className="font-serif text-xl text-[#181615]">Enter a movie title, plot keyword, or actor name</p>
              <p className="mt-2 text-sm text-[#5C564F]">
                Try searching for{' '}
                <button
                  type="button"
                  onClick={() => applySearch('Ikoyi', '', '')}
                  className="font-medium text-[#14532D] underline underline-offset-4"
                >
                  Ikoyi
                </button>
                ,{' '}
                <button
                  type="button"
                  onClick={() => applySearch('Ruth Kadiri', '', '')}
                  className="font-medium text-[#14532D] underline underline-offset-4"
                >
                  Ruth Kadiri
                </button>
                , or{' '}
                <button
                  type="button"
                  onClick={() => applySearch('Lagos', '', '')}
                  className="font-medium text-[#14532D] underline underline-offset-4"
                >
                  Lagos
                </button>
                .
              </p>
            </div>
          ) : loading ? (
            <div className="grid gap-8 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-64 animate-pulse rounded-md bg-[#F2EFE9]" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/50 px-6 py-12 text-center">
              <p className="font-serif text-xl text-[#181615]">
                No indexed movie guides matched your query
              </p>
              <p className="mt-2 text-sm text-[#5C564F]">
                Clear active channel or format filters to widen your search across all seven Nollywood hubs.
              </p>
              <button
                type="button"
                onClick={() => applySearch('', '', '')}
                className="mt-4 text-sm font-medium text-[#14532D] underline underline-offset-4"
              >
                Reset search
              </button>
            </div>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C564F] tabular-nums">
                <span>
                  Showing <strong className="text-[#181615]">{results.length}</strong> matching guide
                  {results.length === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  onClick={() => applySearch('', '', '')}
                  className="font-medium text-[#14532D] hover:underline underline-offset-4"
                >
                  Clear filters
                </button>
              </div>
              <div className="grid gap-8 md:grid-cols-3">
                {results.map((movie) => (
                  <MovieCard key={movie.slug} movie={movie} />
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </>
  );
}
