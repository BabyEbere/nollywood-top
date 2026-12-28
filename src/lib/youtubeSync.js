// Idempotent YouTube Data API v3 ingestion pipeline for Nollywood.top.
// Uses low-quota channels.list + playlistItems.list + videos.list calls, upserts movies keyed on
// youtube_video_id without overwriting manually edited synopses, and logs runs to sync_runs.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getActiveChannels,
  getAllMovies,
  linkMovieCastIfEmpty,
  logSyncRun,
  upsertChannel,
  upsertMoviePreserveEditorial,
} from './baseClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const THUMBS_UPLOAD_DIR = path.resolve(__dirname, '..', '..', 'public', 'uploads', 'thumbs');

export async function downloadThumbnailLocally(videoId, remoteUrl) {
  const cleanId = String(videoId || '').trim();
  if (!/^[a-zA-Z0-9_-]{11}$/.test(cleanId) || !remoteUrl) return remoteUrl || '';
  try {
    const filename = `${cleanId}.jpg`;
    const targetPath = path.resolve(THUMBS_UPLOAD_DIR, filename);
    if (!targetPath.startsWith(THUMBS_UPLOAD_DIR + path.sep)) return remoteUrl;
    if (fs.existsSync(targetPath)) return `/uploads/thumbs/${filename}`;

    const res = await fetch(remoteUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return remoteUrl;
    const arrayBuf = await res.arrayBuffer();
    const buf = Buffer.from(arrayBuf);
    if (buf.length < 512 || buf.length > 4 * 1024 * 1024) return remoteUrl;

    fs.mkdirSync(THUMBS_UPLOAD_DIR, { recursive: true });
    fs.writeFileSync(targetPath, buf);
    return `/uploads/thumbs/${filename}`;
  } catch {
    return remoteUrl;
  }
}

const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';
export const DEFAULT_SYNC_SINCE = '2026-11-01T00:00:00Z';
export const DEFAULT_MIN_DURATION_SECONDS = 1800; // 30 minutes: excludes Shorts, trailers, and short clips

const SHORT_CLIP_TITLE_PATTERN =
  /(?:^|\s)#shorts?\b|\b(?:short\s*clip|official\s*trailer|teaser|sneak\s*peek|behind\s*the\s*scenes)\b/i;

export function getSyncSinceIso(override) {
  const raw = String(override || process.env.YOUTUBE_SYNC_SINCE || DEFAULT_SYNC_SINCE).trim();
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? DEFAULT_SYNC_SINCE : new Date(parsed).toISOString();
}

export function getMinDurationSeconds(override) {
  const num = Number(override ?? process.env.YOUTUBE_MIN_DURATION_SECONDS ?? DEFAULT_MIN_DURATION_SECONDS);
  return Number.isFinite(num) && num >= 60 ? num : DEFAULT_MIN_DURATION_SECONDS;
}

export function isEligibleFeatureVideo(video, { sinceIso = DEFAULT_SYNC_SINCE, minDurationSeconds = DEFAULT_MIN_DURATION_SECONDS } = {}) {
  const broadcast = video?.snippet?.liveBroadcastContent;
  if (broadcast === 'upcoming' || broadcast === 'live') {
    return { eligible: false, reason: 'not_vod' };
  }

  const publishedAt = video?.snippet?.publishedAt || '';
  const publishedMs = Date.parse(publishedAt);
  const cutoffMs = Date.parse(sinceIso);
  if (Number.isNaN(publishedMs) || (!Number.isNaN(cutoffMs) && publishedMs < cutoffMs)) {
    return { eligible: false, reason: 'before_cutoff' };
  }

  const durationSeconds = parseIsoDuration(video?.contentDetails?.duration);
  if (durationSeconds < minDurationSeconds) {
    return { eligible: false, reason: 'short_duration' };
  }

  const title = decodeHtmlEntities(video?.snippet?.title || '');
  if (SHORT_CLIP_TITLE_PATTERN.test(title)) {
    return { eligible: false, reason: 'clip_or_promo' };
  }

  return { eligible: true, durationSeconds, publishedAt };
}

export function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function parseIsoDuration(iso) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(iso || ''));
  if (!match) return 0;
  const hours = Number(match[1] || 0);
  const minutes = Number(match[2] || 0);
  const seconds = Number(match[3] || 0);
  return hours * 3600 + minutes * 60 + seconds;
}

export function extractPartInfo(title) {
  const match = /\b(part\s*\d+(?:\s*&\s*\d+)?|episode\s*\d+|concluding\s*part|final\s*episode)\b/i.exec(
    String(title || '')
  );
  return match ? match[1].trim() : 'Full Feature';
}

export function decodeHtmlEntities(input) {
  return String(input || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)));
}

function toTitleCaseName(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word) return '';
      if (word === word.toUpperCase() && word.length > 1) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      return word;
    })
    .join(' ');
}

const CAST_STOPWORDS =
  /\b(full|movie|movies|latest|nigerian|nollywood|official|trending|romance|romantic|drama|comedy|action|thriller|episode|part|season|trailer|youtube|tv|new|best|blockbuster|african|cinema|hd|4k|film|films|watch|free|premiere)\b/i;

export function extractDraftCast(title) {
  const decoded = decodeHtmlEntities(title);
  const parts = decoded.split(/\s[-|–—]\s|\s\|\s/);
  if (parts.length < 2) return [];
  const candidateSegment = parts
    .slice(1)
    .join(', ')
    .replace(/latest.*$/i, '')
    .replace(/nigerian.*$/i, '')
    .replace(/nollywood.*$/i, '')
    .replace(/full\s+movie.*$/i, '')
    .replace(/20\d{2}.*$/i, '');

  const seen = new Set();
  return candidateSegment
    .split(/,|\/|&|\band\b/i)
    .map((name) => name.replace(/^[\s.,:;()[\]]+|[\s.,:;()[\]]+$/g, '').trim())
    .filter((name) => {
      if (name.length < 4 || name.length > 38) return false;
      if (!/^[a-z\s.'-]+$/i.test(name)) return false;
      if (CAST_STOPWORDS.test(name)) return false;
      const wordCount = name.split(/\s+/).length;
      return wordCount >= 2 && wordCount <= 3;
    })
    .map((name) => toTitleCaseName(name))
    .filter((name) => {
      const slug = slugify(name);
      if (!slug || seen.has(slug)) return false;
      seen.add(slug);
      return true;
    })
    .slice(0, 6)
    .map((name) => ({ name, slug: slugify(name), character_name: 'Credited Cast' }));
}

function buildCleanSynopsis(rawDescription, title, channelName, castNamesText) {
  const cleanedLines = decodeHtmlEntities(rawDescription)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => {
      if (!line) return false;
      if (/^#/.test(line)) return false;
      if (/^https?:\/\//i.test(line)) return false;
      if (/subscribe|click\s+here|follow\s+us|watch\s+more|turn\s+on\s+notifications|copyright|all\s+rights/i.test(line)) {
        return false;
      }
      return true;
    })
    .map((line) => line.replace(/#\w+/g, '').replace(/https?:\/\/\S+/gi, '').trim())
    .filter((line) => line.length >= 25);

  const joined = cleanedLines.join(' ').replace(/\s+/g, ' ').trim();
  if (joined.length >= 60) {
    return joined.slice(0, 720);
  }
  return `${title} is an official Nollywood feature release from ${channelName}${castNamesText ? ` featuring ${castNamesText}` : ''}. Stream the full official YouTube release above while our editorial desk expands scene-by-scene character and plot annotations.`;
}

export function mergeMoviePreservingEditorial(existing, incoming) {
  if (!existing) return { ...incoming, editorial_locked: false };
  const locked = Boolean(existing.editorial_locked);
  return {
    ...existing,
    title: locked ? existing.title : incoming.title || existing.title,
    duration_seconds: incoming.duration_seconds || existing.duration_seconds,
    thumbnail_url: incoming.thumbnail_url || existing.thumbnail_url,
    views_snapshot: incoming.views_snapshot ?? existing.views_snapshot,
    part_info: !locked && !existing.part_info ? incoming.part_info : existing.part_info,
    synopsis: !locked && !existing.synopsis ? incoming.synopsis : existing.synopsis,
    ending_explained:
      !locked && !existing.ending_explained ? incoming.ending_explained : existing.ending_explained,
  };
}

async function fetchYoutubeJson(endpoint, params) {
  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
  if (!apiKey || apiKey.startsWith('<')) {
    throw new Error('YOUTUBE_API_KEY is not configured');
  }

  const url = new URL(`${YT_API_BASE}/${endpoint}`);
  Object.entries({ ...params, key: apiKey }).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`YouTube API ${endpoint} failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

async function resolveChannelDetails(channel) {
  if (channel.youtube_channel_id && /^UC[a-zA-Z0-9_-]{22}$/.test(channel.youtube_channel_id)) {
    const data = await fetchYoutubeJson('channels', {
      part: 'snippet,contentDetails',
      id: channel.youtube_channel_id,
    });
    if (data.items?.[0]) return data.items[0];
  }
  if (channel.handle) {
    const data = await fetchYoutubeJson('channels', {
      part: 'snippet,contentDetails',
      forHandle: channel.handle.replace(/^@/, ''),
    });
    if (data.items?.[0]) return data.items[0];
  }
  if (channel.name) {
    const search = await fetchYoutubeJson('search', {
      part: 'snippet',
      type: 'channel',
      q: channel.name,
      maxResults: 1,
    });
    const foundId = search.items?.[0]?.snippet?.channelId || search.items?.[0]?.id?.channelId;
    if (foundId) {
      const data = await fetchYoutubeJson('channels', {
        part: 'snippet,contentDetails',
        id: foundId,
      });
      if (data.items?.[0]) return data.items[0];
    }
  }
  return null;
}

export function hasYoutubeApiKey() {
  const key = (process.env.YOUTUBE_API_KEY || '').trim();
  return Boolean(key && !key.startsWith('<'));
}

export async function runYoutubeSync({
  dryRun = false,
  maxPerChannel = 50,
  since,
  minDurationSeconds,
  source = 'cli',
} = {}) {
  const sinceIso = getSyncSinceIso(since);
  const minDuration = getMinDurationSeconds(minDurationSeconds);
  const cutoffMs = Date.parse(sinceIso);
  const channels = await getActiveChannels();
  const summary = [];
  let importedCount = 0;

  // Deterministic preview dry-run when YOUTUBE_API_KEY is not configured yet.
  if (!hasYoutubeApiKey()) {
    const existingMovies = await getAllMovies(50);
    for (const channel of channels) {
      const channelMovies = existingMovies.filter((m) => m.channel_slug === channel.slug);
      summary.push({
        channel: channel.slug,
        channel_name: channel.name,
        handle: channel.handle || 'Unresolved',
        status: 'preview_dry_run',
        matched_features: channelMovies.length,
        editorial_locked_preserved: channelMovies.filter((m) => m.editorial_locked).length,
      });
      importedCount += channelMovies.length;
    }

    const logEntry = await logSyncRun({
      source: `${source}${dryRun ? '_dry_run' : ''}`,
      status: 'dry_run_preview',
      itemsImported: importedCount,
      errorMessage: 'YOUTUBE_API_KEY not configured; executed local catalog validation pass.',
    });

    return {
      ok: true,
      mode: 'preview_dry_run',
      dryRun: true,
      itemsImported: importedCount,
      channelsChecked: channels.length,
      summary,
      run: logEntry,
    };
  }

  try {
    for (const channel of channels) {
      const ytChannel = await resolveChannelDetails(channel);
      if (!ytChannel) {
        summary.push({ channel: channel.slug, channel_name: channel.name, status: 'skipped_unresolved' });
        continue;
      }

      if (!channel.youtube_channel_id && !dryRun) {
        await upsertChannel({
          ...channel,
          youtube_channel_id: ytChannel.id,
          handle: ytChannel.snippet?.customUrl || channel.handle,
        });
      }

      const uploadsPlaylistId = ytChannel.contentDetails?.relatedPlaylists?.uploads;
      if (!uploadsPlaylistId) continue;

      const candidateIds = [];
      let pageToken = '';
      let reachedCutoff = false;
      let pagesFetched = 0;
      const maxPages = 4;

      while (!reachedCutoff && pagesFetched < maxPages && candidateIds.length < maxPerChannel) {
        const playlistData = await fetchYoutubeJson('playlistItems', {
          part: 'contentDetails,snippet',
          playlistId: uploadsPlaylistId,
          maxResults: 50,
          pageToken,
        });
        pagesFetched += 1;

        const items = playlistData.items || [];
        if (items.length === 0) break;

        for (const item of items) {
          const videoId = item.contentDetails?.videoId;
          if (!videoId) continue;
          const itemPublished = item.contentDetails?.videoPublishedAt || item.snippet?.publishedAt;
          const itemMs = itemPublished ? Date.parse(itemPublished) : NaN;
          if (!Number.isNaN(itemMs) && !Number.isNaN(cutoffMs) && itemMs < cutoffMs) {
            reachedCutoff = true;
            break;
          }
          candidateIds.push(videoId);
          if (candidateIds.length >= maxPerChannel) break;
        }

        pageToken = playlistData.nextPageToken || '';
        if (!pageToken) break;
      }

      if (candidateIds.length === 0) {
        summary.push({
          channel: channel.slug,
          channel_name: channel.name,
          handle: ytChannel.snippet?.customUrl || channel.handle,
          status: dryRun ? 'dry_run_ready' : 'synced',
          matched_features: 0,
          skipped_short_clips: 0,
          skipped_before_cutoff: reachedCutoff ? 1 : 0,
        });
        continue;
      }

      const videos = [];
      for (let i = 0; i < candidateIds.length; i += 50) {
        const chunk = candidateIds.slice(i, i + 50);
        const videosData = await fetchYoutubeJson('videos', {
          part: 'snippet,contentDetails,statistics',
          id: chunk.join(','),
        });
        videos.push(...(videosData.items || []));
      }

      let channelAdded = 0;
      let skippedShortClips = 0;
      let skippedBeforeCutoff = 0;

      for (const video of videos) {
        const check = isEligibleFeatureVideo(video, {
          sinceIso,
          minDurationSeconds: minDuration,
        });
        if (!check.eligible) {
          if (check.reason === 'before_cutoff') skippedBeforeCutoff += 1;
          else skippedShortClips += 1;
          continue;
        }

        const durationSeconds = check.durationSeconds;
        const rawTitle = decodeHtmlEntities(video.snippet?.title || 'Untitled Nollywood Feature').trim();
        const title = rawTitle || 'Untitled Nollywood Feature';
        const publishedAt = check.publishedAt || null;
        const releaseDate = publishedAt ? publishedAt.slice(0, 10) : null;
        const partInfo = extractPartInfo(title);
        const draftCast = extractDraftCast(title);
        const castNamesText = draftCast.map((c) => c.name).join(', ');

        const remoteThumb =
          video.snippet?.thumbnails?.maxres?.url ||
          video.snippet?.thumbnails?.high?.url ||
          `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
        const localThumb = dryRun ? remoteThumb : await downloadThumbnailLocally(video.id, remoteThumb);

        const movieRecord = {
          youtube_video_id: video.id,
          channel_id: channel.id,
          slug: `${slugify(title)}-${video.id.toLowerCase()}`,
          title,
          release_date: releaseDate,
          duration_seconds: durationSeconds,
          thumbnail_url: localThumb,
          synopsis: buildCleanSynopsis(video.snippet?.description || '', title, channel.name, castNamesText),
          ending_explained: `Thematic and ending notes for ${title} are queued for editorial completion while the official YouTube release remains accessible above.`,
          part_info: partInfo,
          views_snapshot: Number(video.statistics?.viewCount || 0),
          published_at: publishedAt,
        };

        if (!dryRun) {
          const savedMovie = await upsertMoviePreserveEditorial(movieRecord);
          if (draftCast.length > 0) {
            await linkMovieCastIfEmpty(savedMovie.id, draftCast);
          }
        }
        channelAdded += 1;
        importedCount += 1;
      }

      summary.push({
        channel: channel.slug,
        channel_name: channel.name,
        handle: ytChannel.snippet?.customUrl || channel.handle,
        status: dryRun ? 'dry_run_ready' : 'synced',
        matched_features: channelAdded,
        skipped_short_clips: skippedShortClips,
        skipped_before_cutoff: skippedBeforeCutoff,
      });
    }

    const run = await logSyncRun({
      source: dryRun ? `${source}_dry_run` : source,
      status: dryRun ? 'dry_run_success' : 'success',
      itemsImported: importedCount,
    });

    return {
      ok: true,
      mode: dryRun ? 'live_dry_run' : 'live_sync',
      dryRun,
      itemsImported: importedCount,
      channelsChecked: channels.length,
      summary,
      run,
    };
  } catch (error) {
    await logSyncRun({
      source,
      status: 'error',
      itemsImported: importedCount,
      errorMessage: error.message,
    }).catch(() => {});
    throw error;
  }
}
