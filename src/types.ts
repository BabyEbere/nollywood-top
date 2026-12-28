export interface Channel {
  id: number | string;
  slug: string;
  name: string;
  youtube_channel_id: string;
  handle: string;
  description: string;
  is_active: boolean;
  updated_at: string;
  movie_count?: number;
  movies?: Movie[];
}

export interface CastCredit {
  id: number | string;
  slug: string;
  name: string;
  character_name: string;
  credit_order: number;
  avatar_url?: string;
}

export interface PseoLesson {
  title: string;
  takeaway: string;
  scene_context: string;
}

export interface PseoTermMeaning {
  term: string;
  category: string;
  language_origin: string;
  literal_meaning: string;
  movie_meaning: string;
}

export interface PseoCastPortrayal {
  actor_slug?: string;
  actor_name: string;
  character_name: string;
  role_summary: string;
  performance_notes: string;
}

export interface PseoRelatedStory {
  movie_slug: string;
  title: string;
  connection: string;
}

export interface MovieCrewCredits {
  director: string;
  story_writer: string;
  script_writer: string;
  producer: string;
  crew_notes: string;
}

export interface MoviePseoData {
  lessons_intro: string;
  lessons: PseoLesson[];
  cast_portrayals: PseoCastPortrayal[];
  term_meanings: PseoTermMeaning[];
  related_stories_intro: string;
  related_story_links: PseoRelatedStory[];
  crew?: MovieCrewCredits;
}

export interface Movie {
  id: number | string;
  youtube_video_id: string;
  channel_id: number | string;
  slug: string;
  title: string;
  release_date: string | null;
  duration_seconds: number;
  thumbnail_url: string;
  synopsis: string;
  ending_explained: string;
  part_info: string;
  views_snapshot: number;
  published_at: string | null;
  editorial_locked?: boolean;
  updated_at?: string;
  channel_name: string;
  channel_slug: string;
  channel_handle?: string;
  youtube_channel_id?: string;
  cast?: CastCredit[];
  related?: Movie[];
  pseo_json?: string;
  pseo?: MoviePseoData;
  word_count?: number;
}

export interface CastMember {
  id: number | string;
  slug: string;
  name: string;
  role_notes: string;
  avatar_url?: string;
  credit_count?: number;
  credits?: Array<{
    slug: string;
    title: string;
    thumbnail_url: string;
    release_date: string | null;
    duration_seconds: number;
    views_snapshot: number;
    part_info: string;
    character_name: string;
    credit_order: number;
    channel_name: string;
    channel_slug: string;
  }>;
}

export interface CuratedList {
  slug: string;
  title: string;
  subtitle: string;
  criteria: string;
  movies?: Movie[];
}

export interface SyncRun {
  id: number | string;
  source: string;
  status: string;
  items_imported: number;
  error_message: string;
  ran_at: string;
}

export interface AdSlotSetting {
  key: 'inPagePush' | 'vignette' | 'pushNotifications' | 'popunder' | 'smartLink';
  label: string;
  description: string;
  recommendedForLaunch: boolean;
  enabled: boolean;
  zoneId: string;
}

export type AdConfigMap = Record<AdSlotSetting['key'], AdSlotSetting>;
