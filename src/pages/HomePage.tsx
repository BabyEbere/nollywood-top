import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CinemaStill } from '../components/CinemaStill';
import { HeadMeta } from '../components/HeadMeta';
import { MovieCard } from '../components/MovieCard';
import { Link } from '../components/RouterContext';
import { formatRuntime, formatViews } from '../lib/seo.js';
import type { CastMember, Channel, CuratedList, Movie } from '../types';

interface HomePayload {
  leadMovie: Movie | null;
  secondaryFeatures: Movie[];
  recentMovies: Movie[];
  channels: Channel[];
  featuredCast: CastMember[];
  lists: CuratedList[];
  totals: {
    channels: number;
    movies: number;
    cast: number;
  };
}

export function HomePage() {
  const [data, setData] = useState<HomePayload | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/home')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load catalog');
        return res.json();
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <p className="text-sm text-[#9A3412]">Unable to load the movie index: {error}</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-md bg-[#F2EFE9]" />
      </main>
    );
  }

  const { leadMovie, secondaryFeatures, recentMovies, channels, featuredCast, lists, totals } = data;

  return (
    <>
      <HeadMeta
        title="Nollywood.top — Nollywood Movie Guides, Cast Index & Channel Hubs"
        description="Discover official Nollywood YouTube releases with full cast tables, plot synopses, ending explanations, and curated channel archives on Nollywood.top."
        canonicalPath="/"
      />

      <main className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:px-8">
        {/* Tier 1: Lead Editorial Feature Split */}
        {leadMovie && (
          <section aria-labelledby="lead-story-heading" className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <p className="font-sans text-xs font-medium uppercase tracking-widest text-[#854D0E]">
                  Featured Movie Guide · {leadMovie.part_info}
                </p>
                <h1
                  id="lead-story-heading"
                  className={`mt-3 font-serif font-semibold leading-[1.15] tracking-tight text-[#181615] ${
                    leadMovie.title.length > 48
                      ? 'text-2xl sm:text-3xl lg:text-[34px]'
                      : 'text-4xl sm:text-5xl'
                  }`}
                >
                  {leadMovie.title}
                </h1>
                <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C564F] tabular-nums">
                  <Link
                    to={`/channel/${leadMovie.channel_slug}`}
                    className="font-medium text-[#181615] hover:text-[#14532D] hover:underline underline-offset-4"
                  >
                    {leadMovie.channel_name}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span>{formatRuntime(leadMovie.duration_seconds)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatViews(leadMovie.views_snapshot)}</span>
                  {leadMovie.release_date && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{leadMovie.release_date}</span>
                    </>
                  )}
                </div>
                <p className="mt-4 line-clamp-4 text-base leading-relaxed text-[#3F3A35]">
                  {leadMovie.synopsis}
                </p>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-5">
                <Link
                  to={`/movie/${leadMovie.slug}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#14532D] px-5 py-2.5 text-sm font-medium text-[#FBF9F5] transition-colors duration-150 hover:bg-[#0F3F22] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
                >
                  Read Full Guide
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to={`/channel/${leadMovie.channel_slug}`}
                  className="text-sm font-medium text-[#181615] underline decoration-[#D6CEBE] underline-offset-4 hover:decoration-[#14532D] whitespace-nowrap shrink-0"
                >
                  Open {leadMovie.channel_name} Hub
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <Link
                to={`/movie/${leadMovie.slug}`}
                aria-label={`Open guide for ${leadMovie.title}`}
                className="group block overflow-hidden rounded-md border border-[#E6E1D8]"
              >
                <CinemaStill
                  src={leadMovie.thumbnail_url}
                  alt={`Film still from ${leadMovie.title}`}
                  title={leadMovie.title}
                  aspectClass="aspect-video"
                />
              </Link>
            </div>
          </section>
        )}

        {/* Full-Width Archival Index Strip */}
        <section
          aria-label="Archive summary"
          className="mt-10 grid grid-cols-1 gap-6 border-y border-[#E6E1D8] py-5 sm:grid-cols-3"
        >
          <div className="flex items-baseline justify-between sm:block">
            <p className="text-xs uppercase tracking-widest text-[#5C564F]">Active Channel Hubs</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#181615] tabular-nums">
              {totals.channels}
            </p>
          </div>
          <div className="flex items-baseline justify-between border-t border-[#E6E1D8] pt-4 sm:block sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
            <p className="text-xs uppercase tracking-widest text-[#5C564F]">Indexed Movie Guides</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#181615] tabular-nums">
              {totals.movies}
            </p>
          </div>
          <div className="flex items-baseline justify-between border-t border-[#E6E1D8] pt-4 sm:block sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
            <p className="text-xs uppercase tracking-widest text-[#5C564F]">Cast Archive Profiles</p>
            <p className="mt-1 font-mono text-2xl font-medium text-[#181615] tabular-nums">
              {totals.cast}
            </p>
          </div>
        </section>

        {/* Tier 2: Secondary Editorial Features */}
        <section aria-labelledby="editors-desk-heading" className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E6E1D8] pb-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#5C564F]">
                From the Editorial Desk
              </p>
              <h2 id="editors-desk-heading" className="mt-1 font-serif text-3xl font-semibold text-[#181615]">
                Essential Release Guides
              </h2>
            </div>
            <Link
              to="/lists/essential-dramas"
              className="text-sm font-medium text-[#14532D] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              View all curated lists
            </Link>
          </div>

          <div className="mt-8 grid gap-8 md:grid-cols-3">
            {secondaryFeatures.map((movie) => (
              <MovieCard key={movie.slug} movie={movie} />
            ))}
          </div>
        </section>

        {/* Tier 3: Asymmetric Archive Ledger + Active Channel Hubs */}
        <section className="mt-16 grid gap-12 border-t border-[#E6E1D8] pt-12 lg:grid-cols-12">
          {/* Recent Releases Archive (7 cols) */}
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between gap-4 pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#5C564F]">
                  Recent Index Entries
                </p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-[#181615]">
                  Latest YouTube Releases
                </h2>
              </div>
              <Link
                to="/search"
                className="text-sm font-medium text-[#14532D] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Search full index
              </Link>
            </div>

            <ol className="divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
              {recentMovies.map((movie, idx) => (
                <li key={movie.slug} className="py-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C564F] tabular-nums">
                        <span className="font-mono text-[#854D0E]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <Link
                          to={`/channel/${movie.channel_slug}`}
                          className="font-medium text-[#181615] hover:text-[#14532D] hover:underline underline-offset-4"
                        >
                          {movie.channel_name}
                        </Link>
                        <span aria-hidden="true">·</span>
                        <span>{movie.part_info}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRuntime(movie.duration_seconds)}</span>
                      </div>
                      <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#181615]">
                        <Link
                          to={`/movie/${movie.slug}`}
                          className="hover:text-[#14532D] transition-colors"
                        >
                          {movie.title}
                        </Link>
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#5C564F]">
                        {movie.synopsis}
                      </p>
                    </div>
                    <span className="hidden shrink-0 font-mono text-xs text-[#5C564F] tabular-nums sm:inline">
                      {formatViews(movie.views_snapshot)}
                    </span>
                  </div>
                </li>
              ))}
            </ol>

            {/* Curated Lists */}
            <div className="mt-12">
              <p className="text-xs font-medium uppercase tracking-widest text-[#5C564F]">
                Curated Collections
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-[#181615]">
                Editorial Reading Lists
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {lists.map((list) => (
                  <Link
                    key={list.slug}
                    to={`/lists/${list.slug}`}
                    className="group rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/55 p-5 transition-colors duration-150 hover:border-[#14532D]/40 hover:bg-[#F2EFE9]"
                  >
                    <h3 className="font-serif text-lg font-semibold text-[#181615] group-hover:text-[#14532D]">
                      {list.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5C564F]">
                      {list.subtitle}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Active Channel Hubs + Cast Index Sidebar (5 cols) */}
          <aside className="lg:col-span-5 lg:border-l lg:border-[#E6E1D8] lg:pl-10">
            <div>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-[#5C564F]">
                    Unofficial Fan Hubs
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-[#181615]">
                    Active YouTube Channels
                  </h2>
                </div>
                <Link
                  to="/channels"
                  className="text-sm font-medium text-[#14532D] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  All hubs
                </Link>
              </div>

              <ul className="mt-4 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
                {channels.map((channel) => (
                  <li key={channel.slug} className="py-3.5">
                    <Link
                      to={`/channel/${channel.slug}`}
                      className="group flex items-baseline justify-between gap-4"
                    >
                      <div>
                        <span className="font-serif text-lg font-medium text-[#181615] group-hover:text-[#14532D]">
                          {channel.name}
                        </span>
                        {channel.handle && (
                          <span className="ml-2 font-mono text-xs text-[#5C564F]">
                            {channel.handle}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-xs text-[#5C564F] tabular-nums shrink-0">
                        {channel.movie_count || 0} guides
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-12">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-[#5C564F]">
                    Filmography Index
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-[#181615]">
                    Featured Cast Profiles
                  </h2>
                </div>
                <Link
                  to="/cast"
                  className="text-sm font-medium text-[#14532D] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  All cast
                </Link>
              </div>

              <ul className="mt-4 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
                {featuredCast.map((person) => (
                  <li key={person.slug} className="py-3.5">
                    <Link
                      to={`/cast/${person.slug}`}
                      className="group flex items-baseline justify-between gap-4"
                    >
                      <span className="font-medium text-[#181615] group-hover:text-[#14532D]">
                        {person.name}
                      </span>
                      <span className="font-mono text-xs text-[#5C564F] tabular-nums shrink-0">
                        {person.credit_count || 0} credits
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </section>
      </main>
    </>
  );
}
