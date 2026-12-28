import { formatRuntime, formatViews } from '../lib/seo.js';
import type { Movie } from '../types';
import { CinemaStill } from './CinemaStill';
import { Link } from './RouterContext';

interface MovieCardProps {
  movie: Movie;
  showSynopsis?: boolean;
  rankIndex?: number;
}

export function MovieCard({ movie, showSynopsis = true, rankIndex }: MovieCardProps) {
  return (
    <article className="glass-card group flex flex-col rounded-2xl p-3.5">
      <Link
        to={`/movie/${movie.slug}`}
        className="relative block overflow-hidden rounded-xl border border-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
      >
        <CinemaStill
          src={movie.thumbnail_url}
          alt={`Film still from ${movie.title}`}
          title={movie.title}
        />
        {rankIndex !== undefined && (
          <span className="glass-pill absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 font-mono text-xs font-medium text-[#181615]">
            {String(rankIndex).padStart(2, '0')}
          </span>
        )}
      </Link>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C564F] tabular-nums">
        <Link
          to={`/channel/${movie.channel_slug}`}
          className="glass-pill rounded-full px-2.5 py-0.5 font-medium text-[#181615] hover:text-[#14532D] transition-colors"
        >
          {movie.channel_name}
        </Link>
        <span>{formatRuntime(movie.duration_seconds)}</span>
        <span aria-hidden="true">·</span>
        <span>{formatViews(movie.views_snapshot)}</span>
      </div>

      <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#181615]">
        <Link
          to={`/movie/${movie.slug}`}
          className="hover:text-[#14532D] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
        >
          {movie.title}
        </Link>
      </h3>

      {showSynopsis && (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#5C564F]">
          {movie.synopsis}
        </p>
      )}
    </article>
  );
}
