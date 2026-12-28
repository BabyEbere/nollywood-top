import { ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AdSlot } from '../components/AdSlot';
import { CastAvatar } from '../components/CastAvatar';
import { HeadMeta } from '../components/HeadMeta';
import { MovieCard } from '../components/MovieCard';
import { MovieEmbed } from '../components/MovieEmbed';
import { Link } from '../components/RouterContext';
import {
  buildMovieFaqs,
  buildMovieJsonLd,
  buildOfficialChannelUrl,
  formatRuntime,
  formatViews,
} from '../lib/seo.js';
import type { AdConfigMap, Movie } from '../types';

interface MoviePageProps {
  slug: string;
  adConfig: AdConfigMap | null;
}

export function MoviePage({ slug, adConfig }: MoviePageProps) {
  const [movie, setMovie] = useState<Movie | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setMovie(null);
    setNotFound(false);

    fetch(`/api/movies/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error('Failed to load movie guide');
        return res.json();
      })
      .then((payload) => {
        if (active && payload?.movie) {
          setMovie(payload.movie);
        }
      })
      .catch(() => {
        // Keep indexable state on transient network errors instead of stamping noindex
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const jsonLd = useMemo(() => (movie ? buildMovieJsonLd(movie) : []), [movie]);
  const faqs = useMemo(() => (movie ? buildMovieFaqs(movie) : []), [movie]);

  if (notFound) {
    return (
      <>
        <HeadMeta
          title="Movie Guide Not Found | Nollywood.top"
          description="The requested Nollywood movie guide could not be found."
          canonicalPath={`/movie/${slug}`}
          robots="noindex, follow"
        />
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="font-serif text-3xl font-semibold text-[#181615]">Movie Guide Not Found</h1>
          <p className="mt-3 text-sm text-[#5C564F]">
            This title is not indexed in the current archive. Browse active channel hubs or search the directory.
          </p>
          <div className="mt-6 flex gap-4">
            <Link to="/" className="text-sm font-medium text-[#14532D] underline underline-offset-4">
              Return to Front Page
            </Link>
            <Link to="/search" className="text-sm font-medium text-[#181615] underline underline-offset-4">
              Search Movie Guides
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (!movie) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[420px] animate-pulse rounded-md bg-[#F2EFE9]" />
      </main>
    );
  }

  const officialChannelUrl = buildOfficialChannelUrl({
    handle: movie.channel_handle,
    youtube_channel_id: movie.youtube_channel_id,
  });

  return (
    <>
      <HeadMeta
        title={`${movie.title} — Cast, Synopsis & Ending Explained | Nollywood.top`}
        description={movie.synopsis.slice(0, 158)}
        canonicalPath={`/movie/${movie.slug}`}
        robots="index, follow"
        jsonLd={jsonLd}
      />

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:px-6 lg:px-8">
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
                to={`/channel/${movie.channel_slug}`}
                className="hover:text-[#181615] hover:underline underline-offset-4"
              >
                {movie.channel_name}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#181615] font-medium">
              {movie.title}
            </li>
          </ol>
        </nav>

        {/* Title & Metadata Header */}
        <header className="max-w-4xl">
          <p className="text-xs font-medium uppercase tracking-widest text-[#854D0E]">
            Editorial Movie Guide · {movie.part_info || 'Full Feature'}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#181615] sm:text-5xl">
            {movie.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#5C564F] tabular-nums">
            <Link
              to={`/channel/${movie.channel_slug}`}
              className="font-medium text-[#181615] hover:text-[#14532D] hover:underline underline-offset-4"
            >
              {movie.channel_name}
            </Link>
            <span aria-hidden="true">·</span>
            <span>Runtime {formatRuntime(movie.duration_seconds)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatViews(movie.views_snapshot)}</span>
            {movie.release_date && (
              <>
                <span aria-hidden="true">·</span>
                <span>Released {movie.release_date}</span>
              </>
            )}
          </div>
        </header>

        {/* Official YouTube Embed */}
        <section aria-label="Official YouTube video player" className="mt-7">
          <MovieEmbed
            youtubeVideoId={movie.youtube_video_id}
            title={movie.title}
            channelName={movie.channel_name}
            thumbnailUrl={movie.thumbnail_url}
            durationSeconds={movie.duration_seconds}
          />
        </section>

        {/* Asymmetric Editorial Reading Canvas (70% Body / 30% Accession Ledger) */}
        <div className="mt-12 grid gap-12 border-t border-[#E6E1D8] pt-10 lg:grid-cols-12">
          <article className="lg:col-span-8 max-w-prose">
            {/* Plot Synopsis */}
            <section id="synopsis" aria-labelledby="synopsis-heading">
              <h2 id="synopsis-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                Plot Synopsis
              </h2>
              <div className="mt-4 space-y-4 text-base leading-[1.8] text-[#292524]">
                {String(movie.synopsis || '')
                  .split(/\n{2,}/)
                  .filter(Boolean)
                  .map((para, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0
                          ? 'first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:font-semibold first-letter:leading-none first-letter:text-[#14532D]'
                          : ''
                      }
                    >
                      {para}
                    </p>
                  ))}
              </div>
            </section>

            {/* Monetag In-Page Push slot (only renders when enabled with a zone ID) */}
            <AdSlot format="inPagePush" adConfig={adConfig} />

            {/* Director, Writers, Producer & Crew Credits */}
            {(movie.pseo?.crew?.director ||
              movie.pseo?.crew?.story_writer ||
              movie.pseo?.crew?.script_writer ||
              movie.pseo?.crew?.producer) && (
              <section id="crew-credits" aria-labelledby="crew-heading" className="mt-10">
                <div className="glass-card rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="crew-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                      Director, Writers &amp; Crew
                    </h2>
                    <Link
                      to={`/movie/${movie.slug}/crew`}
                      className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4"
                    >
                      Full Crew Guide →
                    </Link>
                  </div>
                  <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
                    {movie.pseo.crew.director && (
                      <div>
                        <dt className="text-xs uppercase tracking-widest text-[#5C564F]">Director</dt>
                        <dd className="mt-0.5 font-medium text-[#181615]">{movie.pseo.crew.director}</dd>
                      </div>
                    )}
                    {movie.pseo.crew.story_writer && (
                      <div>
                        <dt className="text-xs uppercase tracking-widest text-[#5C564F]">Story Writer</dt>
                        <dd className="mt-0.5 font-medium text-[#181615]">{movie.pseo.crew.story_writer}</dd>
                      </div>
                    )}
                    {movie.pseo.crew.script_writer && (
                      <div>
                        <dt className="text-xs uppercase tracking-widest text-[#5C564F]">Script Writer</dt>
                        <dd className="mt-0.5 font-medium text-[#181615]">{movie.pseo.crew.script_writer}</dd>
                      </div>
                    )}
                    {movie.pseo.crew.producer && (
                      <div>
                        <dt className="text-xs uppercase tracking-widest text-[#5C564F]">Producer</dt>
                        <dd className="mt-0.5 font-medium text-[#181615]">{movie.pseo.crew.producer}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </section>
            )}

            {/* Cast and Crew Table with Reusable Portraits + Portrayal Guide Links */}
            <section id="cast-credits" aria-labelledby="cast-heading" className="mt-12">
              <h2 id="cast-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                Cast, Characters &amp; What Each Actor Portrayed
              </h2>
              <p className="mt-2 text-sm text-[#5C564F]">
                Select any credited actor for their full Nollywood filmography or open their character breakdown for
                this movie.
              </p>

              {movie.cast && movie.cast.length > 0 ? (
                <div className="mt-5 overflow-x-auto border-y border-[#E6E1D8]">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E6E1D8] text-xs uppercase tracking-widest text-[#5C564F]">
                        <th className="py-3 pr-4 font-medium">Billing</th>
                        <th className="py-3 pr-4 font-medium">Actor</th>
                        <th className="py-3 pr-4 font-medium">Character / Role</th>
                        <th className="py-3 text-right font-medium">Role Guide</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E1D8]/70">
                      {movie.cast.map((member) => (
                        <tr key={String(member.id)}>
                          <td className="py-3.5 pr-4 font-mono text-xs text-[#5C564F] tabular-nums">
                            {String(member.credit_order).padStart(2, '0')}
                          </td>
                          <td className="py-3.5 pr-4 font-medium text-[#181615]">
                            <Link
                              to={`/cast/${member.slug}`}
                              className="inline-flex items-center gap-3 text-[#14532D] hover:underline underline-offset-4"
                            >
                              <CastAvatar name={member.name} avatarUrl={member.avatar_url} size="sm" />
                              <span>{member.name}</span>
                            </Link>
                          </td>
                          <td className="py-3.5 pr-4 text-[#3F3A35]">{member.character_name}</td>
                          <td className="py-3.5 text-right text-xs">
                            <Link
                              to={`/movie/${movie.slug}/cast/${member.slug}`}
                              className="font-medium text-[#14532D] hover:underline underline-offset-4 whitespace-nowrap"
                            >
                              Portrayal Guide
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-4 text-sm text-[#5C564F]">
                  Cast billing for this release is currently under editorial verification.
                </p>
              )}

              {movie.pseo?.cast_portrayals && movie.pseo.cast_portrayals.length > 0 && (
                <div className="mt-6 space-y-4">
                  {movie.pseo.cast_portrayals.map((cp, idx) => (
                    <div key={idx} className="rounded-md border border-[#E6E1D8] bg-[#FBF9F5] p-4">
                      <h3 className="font-serif text-lg font-semibold text-[#181615]">
                        What {cp.actor_name} Portrayed ({cp.character_name})
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#292524]">{cp.role_summary}</p>
                      {cp.performance_notes && (
                        <p className="mt-2 text-sm leading-relaxed text-[#5C564F]">{cp.performance_notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* What to Learn from (Movie) */}
            {(movie.pseo?.lessons_intro || (movie.pseo?.lessons && movie.pseo.lessons.length > 0)) && (
              <section id="lessons" aria-labelledby="lessons-heading" className="mt-12">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="lessons-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                    What to Learn from {movie.title}
                  </h2>
                  <Link
                    to={`/movie/${movie.slug}/lessons`}
                    className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4"
                  >
                    Open Full Lessons Guide
                  </Link>
                </div>
                {movie.pseo.lessons_intro && (
                  <p className="mt-3 text-base leading-[1.8] text-[#292524] whitespace-pre-line">
                    {movie.pseo.lessons_intro}
                  </p>
                )}
                {movie.pseo.lessons.length > 0 && (
                  <ol className="mt-5 space-y-4">
                    {movie.pseo.lessons.map((lesson, idx) => (
                      <li key={idx} className="border-l-2 border-[#14532D] pl-4">
                        <h3 className="font-serif text-lg font-semibold text-[#181615]">
                          {lesson.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-[#292524]">{lesson.takeaway}</p>
                        {lesson.scene_context && (
                          <p className="mt-1 text-xs leading-relaxed text-[#5C564F]">
                            {lesson.scene_context}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            )}

            {/* Character Names & Cultural Word Meanings */}
            {movie.pseo?.term_meanings && movie.pseo.term_meanings.length > 0 && (
              <section id="term-meanings" aria-labelledby="meanings-heading" className="mt-12">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="meanings-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                    Character Names &amp; Cultural Word Meanings
                  </h2>
                  <Link
                    to={`/movie/${movie.slug}/meaning`}
                    className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4"
                  >
                    Open Full Meaning Glossary
                  </Link>
                </div>
                <dl className="mt-4 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
                  {movie.pseo.term_meanings.map((item, idx) => (
                    <div key={idx} className="py-4">
                      <dt className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-serif text-lg font-semibold text-[#181615]">
                          What &ldquo;{item.term}&rdquo; Means
                        </span>
                        <span className="font-mono text-xs text-[#854D0E]">
                          {item.category} · {item.language_origin}
                        </span>
                      </dt>
                      <dd className="mt-1.5 text-sm leading-relaxed text-[#3F3A35]">
                        <span className="font-medium text-[#181615]">Literal meaning: </span>
                        {item.literal_meaning}
                      </dd>
                      <dd className="mt-1.5 text-sm leading-relaxed text-[#292524]">
                        {item.movie_meaning}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Ending Explained & Moral Breakdown */}
            <section id="ending-explained" aria-labelledby="ending-heading" className="mt-12">
              <h2 id="ending-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                Ending Explained and Thematic Breakdown
              </h2>
              <div className="mt-5 border-y border-[#E6E1D8] bg-[#F2EFE9]/55 px-6 py-6 space-y-4">
                {String(movie.ending_explained || '')
                  .split(/\n{2,}/)
                  .filter(Boolean)
                  .map((para, idx) => (
                    <p key={idx} className="text-base leading-[1.8] text-[#292524]">
                      {para}
                    </p>
                  ))}
              </div>
            </section>

            {/* Other Movie Stories Related to (Movie) */}
            {movie.pseo?.related_stories_intro && (
              <section id="related-stories" aria-labelledby="related-stories-heading" className="mt-12">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="related-stories-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                    Other Movie Stories Related to {movie.title}
                  </h2>
                  <Link
                    to={`/movie/${movie.slug}/related`}
                    className="text-xs font-medium text-[#14532D] hover:underline underline-offset-4"
                  >
                    Compare Related Stories
                  </Link>
                </div>
                <p className="mt-3 text-base leading-[1.8] text-[#292524] whitespace-pre-line">
                  {movie.pseo.related_stories_intro}
                </p>
              </section>
            )}

            {/* FAQ Section matching FAQPage JSON-LD */}
            <section id="release-faq" aria-labelledby="faq-heading" className="mt-12">
              <h2 id="faq-heading" className="font-serif text-2xl font-semibold text-[#181615]">
                Release Notes and Questions
              </h2>
              <div className="mt-4 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
                {faqs.map((item) => (
                  <details key={item.question} className="group py-4" open>
                    <summary className="cursor-pointer list-none font-medium text-[#181615] flex items-center justify-between gap-4">
                      <span>{item.question}</span>
                    </summary>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5C564F]">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          </article>

          {/* Release Accession Ledger Sidebar (30%) */}
          <aside className="lg:col-span-4 lg:border-l lg:border-[#E6E1D8] lg:pl-8">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
              Catalog Record
            </h2>
            <dl className="mt-4 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8] text-sm">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#5C564F]">Official Channel</dt>
                <dd className="text-right font-medium text-[#181615]">
                  <Link to={`/channel/${movie.channel_slug}`} className="hover:text-[#14532D] hover:underline">
                    {movie.channel_name}
                  </Link>
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#5C564F]">Release Date</dt>
                <dd className="font-mono text-xs text-[#181615] tabular-nums">
                  {movie.release_date || 'Pending'}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#5C564F]">Format</dt>
                <dd className="text-[#181615]">{movie.part_info || 'Full Feature'}</dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#5C564F]">Runtime</dt>
                <dd className="font-mono text-xs text-[#181615] tabular-nums">
                  {formatRuntime(movie.duration_seconds)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#5C564F]">Views Snapshot</dt>
                <dd className="font-mono text-xs text-[#181615] tabular-nums">
                  {Number(movie.views_snapshot || 0).toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-[#5C564F]">YouTube Video ID</dt>
                <dd className="font-mono text-xs text-[#181615]">{movie.youtube_video_id}</dd>
              </div>
            </dl>

            {/* Deep-Dive pSEO Spoke Directory */}
            <div className="mt-6">
              <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
                Deep-Dive Study Guides
              </h3>
              <ul className="mt-3 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8] text-sm">
                <li className="py-2.5">
                  <Link
                    to={`/movie/${movie.slug}/lessons`}
                    className="font-medium text-[#14532D] hover:underline underline-offset-4"
                  >
                    What to learn from this movie
                  </Link>
                </li>
                <li className="py-2.5">
                  <Link
                    to={`/movie/${movie.slug}/meaning`}
                    className="font-medium text-[#14532D] hover:underline underline-offset-4"
                  >
                    Character names &amp; word meanings
                  </Link>
                </li>
                <li className="py-2.5">
                  <Link
                    to={`/movie/${movie.slug}/related`}
                    className="font-medium text-[#14532D] hover:underline underline-offset-4"
                  >
                    Other movie stories related to this film
                  </Link>
                </li>
                {(movie.cast || []).slice(0, 3).map((actor) => (
                  <li key={actor.slug} className="py-2.5">
                    <Link
                      to={`/movie/${movie.slug}/cast/${actor.slug}`}
                      className="font-medium text-[#181615] hover:text-[#14532D] hover:underline underline-offset-4"
                    >
                      What {actor.name} portrayed ({actor.character_name})
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/55 p-5">
              <p className="text-xs font-medium uppercase tracking-widest text-[#5C564F]">
                Unofficial Fan Guide Notice
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#5C564F]">
                This editorial guide is independently compiled on Nollywood.top and is not affiliated with{' '}
                {movie.channel_name}. Support creators by subscribing on their official YouTube channel.
              </p>
              <a
                href={officialChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D] hover:underline underline-offset-4"
              >
                Visit {movie.channel_name} on YouTube
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <AdSlot format="vignette" adConfig={adConfig} />
          </aside>
        </div>

        {/* Related Releases */}
        {movie.related && movie.related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-16 border-t border-[#E6E1D8] pt-12">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-widest text-[#5C564F]">
                  Continue Exploring
                </p>
                <h2 id="related-heading" className="mt-1 font-serif text-2xl font-semibold text-[#181615]">
                  Related Nollywood Guides
                </h2>
              </div>
              <Link
                to={`/channel/${movie.channel_slug}`}
                className="text-sm font-medium text-[#14532D] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                More from {movie.channel_name}
              </Link>
            </div>
            <div className="mt-7 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {movie.related.map((item) => (
                <MovieCard key={item.slug} movie={item} showSynopsis={false} />
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
