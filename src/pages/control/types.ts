import type { Movie, MoviePseoData } from '../../types';
import { emptyPseoData, parsePseoData } from '../../lib/seo.js';

export type ControlRoute = 'overview' | 'movies' | 'cast' | 'inbox' | 'analytics' | 'ops';

export interface AnalyticsSummary {
  totals: {
    uniqueVisitors: number;
    totalHumanViews: number;
    totalBotCrawls: number;
    totalExternalReferrals: number;
    countriesCount: number;
  };
  topPages: Array<{
    path: string;
    humanViews: number;
    uniqueVisitors: number;
    botCrawls: number;
    referralViews: number;
    topReferrer: string;
  }>;
  pagesWithHighestReferrers: Array<{
    path: string;
    referralViews: number;
    humanViews: number;
    referrersSummary: string;
  }>;
  biggestReferrers: Array<{
    host: string;
    visits: number;
    uniqueVisitors: number;
    topPage: string;
  }>;
  bots: Array<{
    name: string;
    crawls: number;
    lastPath: string;
    lastSeen: string;
  }>;
  countries: Array<{
    code: string;
    name: string;
    flag: string;
    uniqueVisitors: number;
    views: number;
  }>;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
}
export type AccentTheme = 'plum' | 'burgundy' | 'crimson' | 'sunset' | 'emerald';
export type SkyMode = 'stars' | 'aurora' | 'still';

export interface IntegrationsInfo {
  baseConfigured: boolean;
  baseKeyType?: string;
  baseUrl: string;
  youtubeConfigured: boolean;
  geminiConfigured?: boolean;
  siteUrl: string;
}

export interface EditableCastCredit {
  name: string;
  slug: string;
  character_name: string;
  avatar_url?: string;
}

export interface EditableMovieDraft {
  id?: number | string;
  youtube_video_id: string;
  channel_id: string;
  slug: string;
  title: string;
  release_date: string;
  duration_seconds: number;
  thumbnail_url: string;
  synopsis: string;
  ending_explained: string;
  part_info: string;
  views_snapshot: number;
  editorial_locked: boolean;
  cast: EditableCastCredit[];
  pseo: MoviePseoData;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface AccentConfig {
  label: string;
  bg: string;
  text: string;
  bar: string;
  swatch: string;
}

export const ACCENT_MAP: Record<AccentTheme, AccentConfig> = {
  plum: {
    label: 'Plum',
    bg: 'bg-[#E898C8] text-[#140D12] hover:bg-[#F2A7D4]',
    text: 'text-[#F2A7D4]',
    bar: 'from-[#E898C8] to-[#F0B400]',
    swatch: '#E898C8',
  },
  burgundy: {
    label: 'Burgundy',
    bg: 'bg-[#E15F80] text-[#140A0E] hover:bg-[#EC7593]',
    text: 'text-[#F48FA9]',
    bar: 'from-[#E15F80] to-[#F0B400]',
    swatch: '#E15F80',
  },
  crimson: {
    label: 'Crimson',
    bg: 'bg-[#F87171] text-[#14090A] hover:bg-[#FCA5A5]',
    text: 'text-[#FCA5A5]',
    bar: 'from-[#F87171] to-[#F59E0B]',
    swatch: '#F87171',
  },
  sunset: {
    label: 'Sunset',
    bg: 'bg-[#FB923C] text-[#140D09] hover:bg-[#FDBA74]',
    text: 'text-[#FDBA74]',
    bar: 'from-[#FB923C] to-[#EC4899]',
    swatch: '#FB923C',
  },
  emerald: {
    label: 'Emerald',
    bg: 'bg-[#34D399] text-[#08130E] hover:bg-[#6EE7B7]',
    text: 'text-[#6EE7B7]',
    bar: 'from-[#34D399] to-[#F0B400]',
    swatch: '#34D399',
  },
};

export function slugifyClient(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

export function movieToDraft(movie: Movie): EditableMovieDraft {
  return {
    id: movie.id,
    youtube_video_id: movie.youtube_video_id || '',
    channel_id: String(movie.channel_id || ''),
    slug: movie.slug || '',
    title: movie.title || '',
    release_date: movie.release_date || '',
    duration_seconds: Number(movie.duration_seconds || 0),
    thumbnail_url: movie.thumbnail_url || '',
    synopsis: movie.synopsis || '',
    ending_explained: movie.ending_explained || '',
    part_info: movie.part_info || 'Full Feature',
    views_snapshot: Number(movie.views_snapshot || 0),
    editorial_locked: movie.editorial_locked !== false,
    cast: (movie.cast || []).map((c) => ({
      name: c.name,
      slug: c.slug,
      character_name: c.character_name || 'Credited Cast',
      avatar_url: c.avatar_url || '',
    })),
    pseo: parsePseoData(movie),
  };
}

export function createBlankDraft(defaultChannelId: string): EditableMovieDraft {
  return {
    youtube_video_id: '',
    channel_id: defaultChannelId,
    slug: '',
    title: '',
    release_date: new Date().toISOString().slice(0, 10),
    duration_seconds: 5400,
    thumbnail_url: '',
    synopsis: '',
    ending_explained: '',
    part_info: 'Full Feature',
    views_snapshot: 0,
    editorial_locked: true,
    cast: [],
    pseo: emptyPseoData(),
  };
}

