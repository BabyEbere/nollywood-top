import { useEffect, useMemo, useState } from 'react';
import { CastAvatar } from '../components/CastAvatar';
import { HeadMeta } from '../components/HeadMeta';
import { Link } from '../components/RouterContext';
import { buildCastJsonLd, formatRuntime, formatViews } from '../lib/seo.js';
import type { CastMember } from '../types';

export function CastIndexPage() {
  const [cast, setCast] = useState<CastMember[]>([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/cast')
      .then((res) => res.json())
      .then((payload) => {
        if (active) setCast(payload.cast || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const visibleCast = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return cast;
    return cast.filter(
      (p) => p.name.toLowerCase().includes(q) || p.role_notes.toLowerCase().includes(q)
    );
  }, [cast, filter]);

  return (
    <>
      <HeadMeta
        title="Nollywood Cast Index & Actor Filmographies | Nollywood.top"
        description="Browse Nollywood actors, character credits, and cross-channel YouTube filmographies indexed on Nollywood.top."
        canonicalPath="/cast"
      />
      <main className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-6 border-b border-[#E6E1D8] pb-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-widest text-[#854D0E]">
              Cast Archive
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-[#181615]">
              Credited Nollywood Cast
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#5C564F]">
              Cross-channel filmography archive connecting performers across official Nollywood YouTube hubs.
            </p>
          </div>

          <div className="w-full md:w-72">
            <label htmlFor="cast-filter" className="block text-xs font-medium text-[#5C564F]">
              Filter cast directory
            </label>
            <input
              id="cast-filter"
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Actor name or role notes"
              className="mt-1.5 w-full rounded-md border border-[#E6E1D8] bg-[#FBF9F5] px-3.5 py-2 text-sm text-[#181615] placeholder:text-[#8A8279] focus-visible:outline-2 focus-visible:outline-[#14532D]"
            />
          </div>
        </header>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {visibleCast.map((person) => (
            <article
              key={person.slug}
              className="flex flex-col justify-between rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/45 p-6"
            >
              <div>
                <div className="flex items-center gap-3.5">
                  <CastAvatar name={person.name} avatarUrl={person.avatar_url} size="md" />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-serif text-xl font-semibold text-[#181615]">
                      <Link
                        to={`/cast/${person.slug}`}
                        className="hover:text-[#14532D] transition-colors"
                      >
                        {person.name}
                      </Link>
                    </h2>
                    <span className="font-mono text-xs text-[#5C564F] tabular-nums">
                      {person.credit_count || 0} indexed credits
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#5C564F]">
                  {person.role_notes || 'Credited Nollywood performer indexed across official YouTube releases.'}
                </p>
              </div>
              <Link
                to={`/cast/${person.slug}`}
                className="mt-5 inline-block text-sm font-medium text-[#14532D] hover:underline underline-offset-4"
              >
                View Filmography
              </Link>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}

export function CastDetailPage({ slug }: { slug: string }) {
  const [person, setPerson] = useState<CastMember | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setPerson(null);
    setNotFound(false);

    fetch(`/api/cast/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        return res.json();
      })
      .then((payload) => {
        if (active && payload?.person) setPerson(payload.person);
      })
      .catch(() => {
        if (active) setNotFound(true);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const jsonLd = useMemo(() => (person ? buildCastJsonLd(person) : []), [person]);

  if (notFound) {
    return (
      <>
        <HeadMeta
          title="Cast Profile Not Found | Nollywood.top"
          description="Requested cast profile was not found."
          canonicalPath={`/cast/${slug}`}
          robots="noindex, follow"
        />
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="font-serif text-3xl font-semibold text-[#181615]">Cast Profile Not Found</h1>
          <Link to="/cast" className="mt-4 inline-block text-sm font-medium text-[#14532D] underline">
            Return to Cast Directory
          </Link>
        </main>
      </>
    );
  }

  if (!person) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-md bg-[#F2EFE9]" />
      </main>
    );
  }

  return (
    <>
      <HeadMeta
        title={`${person.name} — Nollywood Filmography & Credits | Nollywood.top`}
        description={person.role_notes.slice(0, 158)}
        canonicalPath={`/cast/${person.slug}`}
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
              <Link to="/cast" className="hover:text-[#181615] hover:underline underline-offset-4">
                Cast Archive
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#181615] font-medium">
              {person.name}
            </li>
          </ol>
        </nav>

        <header className="flex flex-col gap-6 border-b border-[#E6E1D8] pb-8 sm:flex-row sm:items-center">
          <CastAvatar name={person.name} avatarUrl={person.avatar_url} size="xl" />
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-[#854D0E]">
              Cast Archive Profile · {person.credits?.length || 0} Indexed Releases
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-[#181615]">{person.name}</h1>
            <p className="mt-3 text-base leading-relaxed text-[#3F3A35]">
              {person.role_notes || 'Credited Nollywood performer indexed across official YouTube channel releases.'}
            </p>
          </div>
        </header>

        <section aria-labelledby="filmography-heading" className="mt-10">
          <h2 id="filmography-heading" className="font-serif text-2xl font-semibold text-[#181615]">
            Indexed Filmography
          </h2>

          {person.credits && person.credits.length > 0 ? (
            <div className="mt-5 overflow-x-auto border-y border-[#E6E1D8]">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E6E1D8] text-xs uppercase tracking-widest text-[#5C564F]">
                    <th className="py-3 pr-4 font-medium">Release Date</th>
                    <th className="py-3 pr-4 font-medium">Movie Guide</th>
                    <th className="py-3 pr-4 font-medium">Character</th>
                    <th className="py-3 pr-4 font-medium">Channel Hub</th>
                    <th className="py-3 text-right font-medium">Runtime / Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E1D8]/70">
                  {person.credits.map((credit) => (
                    <tr key={`${credit.slug}-${credit.character_name}`}>
                      <td className="py-4 pr-4 font-mono text-xs text-[#5C564F] tabular-nums whitespace-nowrap">
                        {credit.release_date || 'Recent'}
                      </td>
                      <td className="py-4 pr-4 font-serif text-base font-semibold text-[#181615]">
                        <Link
                          to={`/movie/${credit.slug}`}
                          className="hover:text-[#14532D] hover:underline underline-offset-4"
                        >
                          {credit.title}
                        </Link>
                      </td>
                      <td className="py-4 pr-4 text-[#3F3A35]">
                        <Link
                          to={`/movie/${credit.slug}/cast/${person.slug}`}
                          className="hover:text-[#14532D] hover:underline underline-offset-4"
                        >
                          {credit.character_name}
                        </Link>
                      </td>
                      <td className="py-4 pr-4">
                        <Link
                          to={`/channel/${credit.channel_slug}`}
                          className="text-sm text-[#14532D] hover:underline underline-offset-4"
                        >
                          {credit.channel_name}
                        </Link>
                      </td>
                      <td className="py-4 text-right font-mono text-xs text-[#5C564F] tabular-nums whitespace-nowrap">
                        {formatRuntime(credit.duration_seconds)} · {formatViews(credit.views_snapshot)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#5C564F]">No indexed movie credits available yet.</p>
          )}
        </section>
      </main>
    </>
  );
}
