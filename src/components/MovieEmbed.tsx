import { ExternalLink, Play } from 'lucide-react';
import { useState } from 'react';
import { buildOfficialYoutubeEmbedUrl, buildOfficialYoutubeWatchUrl, formatRuntime } from '../lib/seo.js';
import { CinemaStill } from './CinemaStill';

interface MovieEmbedProps {
  youtubeVideoId: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  durationSeconds: number;
}

export function MovieEmbed({
  youtubeVideoId,
  title,
  channelName,
  thumbnailUrl,
  durationSeconds,
}: MovieEmbedProps) {
  const [playerActive, setPlayerActive] = useState(false);
  const embedUrl = buildOfficialYoutubeEmbedUrl(youtubeVideoId);
  const watchUrl = buildOfficialYoutubeWatchUrl(youtubeVideoId);

  return (
    <figure className="w-full">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-[#E6E1D8] bg-[#181615]">
        {playerActive && embedUrl ? (
          <iframe
            className="h-full w-full"
            src={`${embedUrl}&autoplay=1`}
            title={`${title} — Official YouTube Player`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="relative h-full w-full">
            <CinemaStill
              src={thumbnailUrl}
              alt={`Film still from ${title}`}
              title={title}
              aspectClass="h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15" />
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <button
                type="button"
                onClick={() => setPlayerActive(true)}
                className="inline-flex min-h-12 items-center gap-3 rounded-md bg-[#FBF9F5] px-6 py-3 text-sm font-semibold text-[#181615] shadow-sm transition-colors duration-150 hover:bg-[#EBE6DF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF9F5]"
              >
                <Play className="h-4 w-4 fill-current text-[#14532D]" aria-hidden="true" />
                Play Official YouTube Embed
              </button>
              <p className="mt-3 text-xs text-[#FBF9F5]/90 tabular-nums">
                Official {channelName} release · Runtime {formatRuntime(durationSeconds)}
              </p>
            </div>
          </div>
        )}
      </div>

      <figcaption className="mt-3 flex flex-col gap-1.5 text-xs text-[#5C564F] sm:flex-row sm:items-center sm:justify-between">
        <span>
          Unofficial fan guide. Video streams directly from the official YouTube embed with no re-hosting.
        </span>
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[#14532D] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
        >
          Watch directly on YouTube
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </figcaption>
    </figure>
  );
}
