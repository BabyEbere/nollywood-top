import { ArrowLeft, BookOpen } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CastAvatar } from '../components/CastAvatar';
import { CinemaStill } from '../components/CinemaStill';
import { HeadMeta } from '../components/HeadMeta';
import { MovieCard } from '../components/MovieCard';
import { Link } from '../components/RouterContext';
import { buildPseoSpokeJsonLd, formatRuntime, formatViews, parsePseoData } from '../lib/seo.js';
import type { Movie, MoviePseoData } from '../types';

export type PseoSpokeType = 'lessons' | 'meaning' | 'cast-role' | 'related' | 'crew';

interface PseoGuidePageProps {
  movieSlug: string;
  spokeType: PseoSpokeType;
  actorSlug?: string;
}

export function PseoGuidePage({ movieSlug, spokeType, actorSlug }: PseoGuidePageProps) {
  const [movie, setMovie] = useState<Movie | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setMovie(null);
    setNotFound(false);
    fetch(`/api/movies/${encodeURIComponent(movieSlug)}`)
      .then((res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error('Unable to load movie');
        return res.json();
      })
      .then((payload) => {
        if (active && payload?.movie) setMovie(payload.movie);
      })
      .catch(() => {
        // Keep indexable state on transient network errors instead of stamping noindex
      });
    return () => {
      active = false;
    };
  }, [movieSlug]);

  const pseo = useMemo<MoviePseoData | null>(
    () => (movie ? (parsePseoData(movie) as MoviePseoData) : null),
    [movie]
  );

  const matchedActor = useMemo(() => {
    if (!movie || spokeType !== 'cast-role' || !actorSlug) return null;
    return (movie.cast || []).find((c) => c.slug === actorSlug) || null;
  }, [movie, spokeType, actorSlug]);

  const matchedPortrayal = useMemo(() => {
    if (!pseo || !matchedActor) return null;
    return (
      pseo.cast_portrayals.find(
        (p) =>
          p.actor_slug === matchedActor.slug ||
          p.actor_name.toLowerCase() === matchedActor.name.toLowerCase()
      ) || null
    );
  }, [pseo, matchedActor]);

  if (notFound || (movie && spokeType === 'cast-role' && !matchedActor)) {
    return (
      <>
        <HeadMeta
          title="Editorial Guide Not Found | Nollywood.top"
          description="Requested Nollywood editorial guide was not found."
          canonicalPath={`/movie/${movieSlug}`}
          robots="noindex, follow"
        />
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="font-serif text-3xl font-semibold text-[#181615]">Guide Not Found</h1>
          <Link to="/" className="mt-4 inline-block text-sm font-medium text-[#14532D] underline">
            Return to Nollywood.top
          </Link>
        </main>
      </>
    );
  }

  if (!movie || !pseo) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-72 animate-pulse rounded-md bg-[#F2EFE9]" />
      </main>
    );
  }

  const canonicalPath =
    spokeType === 'lessons'
      ? `/movie/${movie.slug}/lessons`
      : spokeType === 'meaning'
        ? `/movie/${movie.slug}/meaning`
        : spokeType === 'crew'
          ? `/movie/${movie.slug}/crew`
          : spokeType === 'cast-role' && matchedActor
            ? `/movie/${movie.slug}/cast/${matchedActor.slug}`
            : `/movie/${movie.slug}/related`;

  const primaryTerm = pseo.term_meanings[0]?.term;
  const pageHeading =
    spokeType === 'lessons'
      ? `What to Learn from ${movie.title}`
      : spokeType === 'meaning'
        ? primaryTerm
          ? `What ${primaryTerm} & Character Names Mean in ${movie.title}`
          : `Character Names & Cultural Word Meanings in ${movie.title}`
        : spokeType === 'crew'
          ? `${movie.title} Director, Writers, Producer & Crew`
          : spokeType === 'cast-role' && matchedActor
            ? `What ${matchedActor.name} Portrayed (${matchedPortrayal?.character_name || matchedActor.character_name}) in ${movie.title}`
            : `Other Movie Stories Related to ${movie.title}`;

  const crew = pseo.crew;
  const metaDescription =
    spokeType === 'lessons'
      ? (pseo.lessons_intro || movie.synopsis).slice(0, 158)
      : spokeType === 'meaning'
        ? `Discover what character names, title phrases, and Nigerian cultural words mean in ${movie.title} on ${movie.channel_name}.`
        : spokeType === 'crew'
          ? [
              crew?.director ? `Directed by ${crew.director}.` : '',
              crew?.story_writer ? `Story by ${crew.story_writer}.` : '',
              crew?.script_writer ? `Script by ${crew.script_writer}.` : '',
              crew?.producer ? `Produced by ${crew.producer}.` : '',
            ]
              .filter(Boolean)
              .join(' ') ||
            `Production credits, director, writers, and producer for ${movie.title} on ${movie.channel_name}.`
          : spokeType === 'cast-role' && matchedActor
            ? `Explore how ${matchedActor.name} portrayed ${matchedPortrayal?.character_name || matchedActor.character_name} in ${movie.title} (${movie.channel_name}).`
            : (pseo.related_stories_intro || movie.synopsis).slice(0, 158);

  const jsonLd = buildPseoSpokeJsonLd({
    movie,
    spokeType,
    headline: pageHeading,
    description: metaDescription,
    canonicalPath,
    actor: matchedActor || undefined,
  });

  return (
    <>
      <HeadMeta
        title={`${pageHeading} | Nollywood.top`}
        description={metaDescription}
        canonicalPath={canonicalPath}
        robots="index, follow"
        jsonLd={jsonLd}
      />

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-10 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-[#5C564F]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#181615] hover:underline underline-offset-4">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link
                to={`/movie/${movie.slug}`}
                className="hover:text-[#181615] hover:underline underline-offset-4"
              >
                {movie.title}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-[#181615]">
              {spokeType === 'lessons'
                ? 'Lessons'
                : spokeType === 'meaning'
                  ? 'Names & Word Meanings'
                  : spokeType === 'crew'
                    ? 'Director & Crew'
                    : spokeType === 'cast-role' && matchedActor
                      ? matchedActor.name
                      : 'Related Stories'}
            </li>
          </ol>
        </nav>

        <header className="grid gap-8 border-b border-[#E6E1D8] pb-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium uppercase tracking-widest text-[#854D0E]">
              {spokeType === 'lessons'
                ? 'Moral & Thematic Study Guide'
                : spokeType === 'meaning'
                  ? 'Character Names & Cultural Glossary'
                  : spokeType === 'cast-role'
                    ? 'Actor & Character Portrayal Breakdown'
                    : 'Connected Nollywood Stories'}
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#181615] sm:text-4xl">
              {pageHeading}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C564F] tabular-nums">
              <Link
                to={`/channel/${movie.channel_slug}`}
                className="font-medium text-[#181615] hover:text-[#14532D] hover:underline"
              >
                {movie.channel_name}
              </Link>
              <span aria-hidden="true">·</span>
              <span>{formatRuntime(movie.duration_seconds)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatViews(movie.views_snapshot)}</span>
            </div>
            <div className="mt-5">
              <Link
                to={`/movie/${movie.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D] hover:underline underline-offset-4"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Watch Official Embed &amp; Read Full Movie Guide
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4">
            <Link
              to={`/movie/${movie.slug}`}
              className="block overflow-hidden rounded-md border border-[#E6E1D8]"
            >
              <CinemaStill
                src={movie.thumbnail_url}
                alt={movie.title}
                title={movie.title}
                aspectClass="aspect-video"
              />
            </Link>
          </div>
        </header>

        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          <article className="lg:col-span-8 space-y-10">
            {/* SPOKE 1: WHAT TO LEARN FROM (MOVIE) */}
            {spokeType === 'lessons' && (
              <>
                <section>
                  <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                    Key Takeaways from {movie.title}
                  </h2>
                  <p className="mt-4 text-base leading-[1.85] text-[#292524] whitespace-pre-line">
                    {pseo.lessons_intro ||
                      `${movie.title} (${movie.channel_name}) explores contemporary Nigerian family expectations, loyalty, and personal accountability. Below is our structured breakdown of what audiences can learn from the film's central conflict and resolution.`}
                  </p>
                </section>

                {pseo.lessons.length > 0 ? (
                  <section className="space-y-5">
                    {pseo.lessons.map((lesson, idx) => (
                      <div
                        key={idx}
                        className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/45 p-6"
                      >
                        <p className="font-mono text-xs uppercase tracking-widest text-[#854D0E]">
                          Lesson {String(idx + 1).padStart(2, '0')}
                        </p>
                        <h3 className="mt-1 font-serif text-xl font-semibold text-[#181615]">
                          {lesson.title}
                        </h3>
                        <p className="mt-3 text-base leading-relaxed text-[#292524]">
                          {lesson.takeaway}
                        </p>
                        {lesson.scene_context && (
                          <p className="mt-3 border-t border-[#E6E1D8] pt-3 text-sm leading-relaxed text-[#5C564F]">
                            <strong className="font-medium text-[#181615]">In the story: </strong>
                            {lesson.scene_context}
                          </p>
                        )}
                      </div>
                    ))}
                  </section>
                ) : (
                  <section className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/45 p-6">
                    <h3 className="font-serif text-xl font-semibold text-[#181615]">
                      Ending &amp; Moral Resolution
                    </h3>
                    <p className="mt-3 text-base leading-relaxed text-[#292524]">
                      {movie.ending_explained || movie.synopsis}
                    </p>
                  </section>
                )}
              </>
            )}

            {/* SPOKE 2: WHAT CHARACTER NAMES & WORDS MEAN IN (MOVIE) */}
            {spokeType === 'meaning' && (
              <>
                <section>
                  <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                    Names, Cultural Phrases &amp; Title Symbolism
                  </h2>
                  <p className="mt-3 text-base leading-[1.85] text-[#292524]">
                    Nollywood storytelling frequently embeds moral foreshadowing inside character names,
                    Igbo and Yoruba proverbs, and idiomatic titles. Here is what the key names and words
                    mean in <strong>{movie.title}</strong>.
                  </p>
                </section>

                {pseo.term_meanings.length > 0 ? (
                  <section className="divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
                    {pseo.term_meanings.map((item, idx) => (
                      <div key={idx} className="py-6">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-serif text-2xl font-semibold text-[#181615]">
                            What &ldquo;{item.term}&rdquo; Means in {movie.title}
                          </h3>
                          <span className="font-mono text-xs text-[#854D0E]">
                            {item.category} · {item.language_origin}
                          </span>
                        </div>
                        <p className="mt-3 text-sm text-[#5C564F]">
                          <strong className="font-semibold text-[#181615]">Literal &amp; Cultural Meaning: </strong>
                          {item.literal_meaning}
                        </p>
                        <p className="mt-2.5 text-base leading-[1.8] text-[#292524]">
                          {item.movie_meaning}
                        </p>
                      </div>
                    ))}
                  </section>
                ) : (
                  <section className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/45 p-6">
                    <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-[#854D0E]">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      <span>Glossary Context</span>
                    </div>
                    <p className="mt-3 text-base leading-relaxed text-[#292524]">
                      {movie.synopsis}
                    </p>
                  </section>
                )}
              </>
            )}

            {/* SPOKE 3: WHAT (ACTOR) PORTRAYED (CHARACTER) IN (MOVIE) */}
            {spokeType === 'cast-role' && matchedActor && (
              <>
                <section className="flex flex-col gap-6 rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/45 p-6 sm:flex-row sm:items-center">
                  <CastAvatar
                    name={matchedActor.name}
                    avatarUrl={matchedActor.avatar_url}
                    size="xl"
                  />
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-[#854D0E]">
                      Credited Billing #{String(matchedActor.credit_order).padStart(2, '0')}
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-semibold text-[#181615]">
                      {matchedActor.name} as{' '}
                      {matchedPortrayal?.character_name || matchedActor.character_name}
                    </h2>
                    <p className="mt-2 text-sm text-[#5C564F]">
                      View full cross-channel filmography on{' '}
                      <Link
                        to={`/cast/${matchedActor.slug}`}
                        className="font-medium text-[#14532D] hover:underline"
                      >
                        {matchedActor.name}&apos;s Cast Profile
                      </Link>
                      .
                    </p>
                  </div>
                </section>

                <section className="space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                    Character Role &amp; Narrative Arc
                  </h2>
                  <p className="text-base leading-[1.85] text-[#292524] whitespace-pre-line">
                    {matchedPortrayal?.role_summary ||
                      `In ${movie.title} (${movie.channel_name}), ${matchedActor.name} portrays ${matchedActor.character_name}, anchoring key dramatic turns throughout the film's ${formatRuntime(movie.duration_seconds)} runtime.`}
                  </p>
                </section>

                <section className="space-y-4 border-t border-[#E6E1D8] pt-8">
                  <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                    Performance Notes &amp; Screen Presence
                  </h2>
                  <p className="text-base leading-[1.85] text-[#292524] whitespace-pre-line">
                    {matchedPortrayal?.performance_notes ||
                      `${matchedActor.name}'s screen chemistry with fellow cast members shapes the emotional stakes of ${movie.title}. See the full plot synopsis and ending analysis on the primary movie guide.`}
                  </p>
                </section>
              </>
            )}

            {/* SPOKE 4: OTHER MOVIE STORIES RELATED TO (MOVIE) */}
            {spokeType === 'related' && (
              <>
                <section>
                  <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                    Similar Nollywood Stories &amp; Thematic Companions
                  </h2>
                  <p className="mt-4 text-base leading-[1.85] text-[#292524] whitespace-pre-line">
                    {pseo.related_stories_intro ||
                      `Viewers who enjoyed ${movie.title} on ${movie.channel_name} often look for other full-length Nollywood releases with similar family dilemmas, romance arcs, and overlapping ensemble casts.`}
                  </p>
                </section>

                {pseo.related_story_links.length > 0 && (
                  <section className="space-y-4">
                    <h3 className="font-serif text-xl font-semibold text-[#181615]">
                      Story-by-Story Editorial Connections
                    </h3>
                    <div className="divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
                      {pseo.related_story_links.map((item, idx) => (
                        <div key={idx} className="py-4">
                          <Link
                            to={`/movie/${item.movie_slug}`}
                            className="font-serif text-lg font-semibold text-[#14532D] hover:underline"
                          >
                            {item.title}
                          </Link>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#3F3A35]">
                            {item.connection}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {movie.related && movie.related.length > 0 && (
                  <section>
                    <h3 className="font-serif text-xl font-semibold text-[#181615]">
                      Watch Next in the Archive
                    </h3>
                    <div className="mt-5 grid gap-6 sm:grid-cols-2">
                      {movie.related.map((rel) => (
                        <MovieCard key={rel.slug} movie={rel} showSynopsis={false} />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            {/* SPOKE 5: DIRECTOR, WRITERS, PRODUCER & CREW */}
            {spokeType === 'crew' && (
              <section className="space-y-6">
                <div className="glass-card rounded-2xl p-6">
                  <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                    Production Credits &amp; Crew
                  </h2>
                  <p className="mt-2 text-sm text-[#5C564F]">
                    Verified behind-the-camera credits for {movie.title} ({movie.channel_name}). Unverified roles
                    are left unlisted rather than guessed.
                  </p>
                  <dl className="mt-5 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8] text-sm">
                    {[
                      { role: 'Director', value: crew?.director },
                      { role: 'Story Writer', value: crew?.story_writer },
                      { role: 'Script Writer / Screenplay', value: crew?.script_writer },
                      { role: 'Producer', value: crew?.producer },
                    ].map((row) => (
                      <div key={row.role} className="flex flex-wrap items-baseline justify-between gap-2 py-3.5">
                        <dt className="text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
                          {row.role}
                        </dt>
                        <dd className="font-medium text-[#181615]">
                          {row.value || <span className="text-[#8A8279]">Not listed in source</span>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {crew?.crew_notes && (
                    <p className="mt-4 text-sm leading-relaxed text-[#3F3A35]">{crew.crew_notes}</p>
                  )}
                </div>
              </section>
            )}
          </article>

          {/* Right Rail: Sibling pSEO Guide Spokes */}
          <aside className="lg:col-span-4 lg:border-l lg:border-[#E6E1D8] lg:pl-8">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
              Complete Guide Series for This Film
            </h2>
            <ul className="mt-4 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8] text-sm">
              <li className="py-3">
                <Link
                  to={`/movie/${movie.slug}`}
                  className="font-medium text-[#181615] hover:text-[#14532D] hover:underline"
                >
                  Full Movie Guide, Embed &amp; Ending Explained
                </Link>
              </li>
              <li className="py-3">
                <Link
                  to={`/movie/${movie.slug}/lessons`}
                  className={`hover:underline ${
                    spokeType === 'lessons'
                      ? 'font-semibold text-[#14532D]'
                      : 'text-[#181615] hover:text-[#14532D]'
                  }`}
                >
                  What to Learn from {movie.title}
                </Link>
              </li>
              <li className="py-3">
                <Link
                  to={`/movie/${movie.slug}/meaning`}
                  className={`hover:underline ${
                    spokeType === 'meaning'
                      ? 'font-semibold text-[#14532D]'
                      : 'text-[#181615] hover:text-[#14532D]'
                  }`}
                >
                  Character Names &amp; Story Word Meanings
                </Link>
              </li>
              <li className="py-3">
                <Link
                  to={`/movie/${movie.slug}/crew`}
                  className={`hover:underline ${
                    spokeType === 'crew'
                      ? 'font-semibold text-[#14532D]'
                      : 'text-[#181615] hover:text-[#14532D]'
                  }`}
                >
                  Director, Writers, Producer &amp; Crew
                </Link>
              </li>
              <li className="py-3">
                <Link
                  to={`/movie/${movie.slug}/related`}
                  className={`hover:underline ${
                    spokeType === 'related'
                      ? 'font-semibold text-[#14532D]'
                      : 'text-[#181615] hover:text-[#14532D]'
                  }`}
                >
                  Other Movie Stories Related to This Film
                </Link>
              </li>
            </ul>

            {movie.cast && movie.cast.length > 0 && (
              <div className="mt-8">
                <h3 className="text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
                  Cast Portrayal Guides
                </h3>
                <ul className="mt-3 space-y-3">
                  {movie.cast.map((actor) => (
                    <li key={actor.slug} className="flex items-center gap-3">
                      <CastAvatar name={actor.name} avatarUrl={actor.avatar_url} size="sm" />
                      <div className="min-w-0">
                        <Link
                          to={`/movie/${movie.slug}/cast/${actor.slug}`}
                          className={`block truncate text-sm hover:underline ${
                            spokeType === 'cast-role' && actor.slug === actorSlug
                              ? 'font-semibold text-[#14532D]'
                              : 'font-medium text-[#181615] hover:text-[#14532D]'
                          }`}
                        >
                          {actor.name}
                        </Link>
                        <p className="truncate text-xs text-[#5C564F]">as {actor.character_name}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </main>
    </>
  );
}
