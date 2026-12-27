-- Base by PookieTech PostgreSQL Schema (https://base.pookietech.com)
-- Execute inside your Base project's isolated schema via SQL Studio or setup API.

CREATE TABLE IF NOT EXISTS channels (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  youtube_channel_id TEXT UNIQUE,
  handle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS movies (
  id SERIAL PRIMARY KEY,
  youtube_video_id TEXT NOT NULL UNIQUE,
  channel_id INTEGER NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  release_date DATE,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  thumbnail_url TEXT NOT NULL DEFAULT '',
  synopsis TEXT NOT NULL DEFAULT '',
  ending_explained TEXT NOT NULL DEFAULT '',
  part_info TEXT NOT NULL DEFAULT 'Full Feature',
  views_snapshot BIGINT NOT NULL DEFAULT 0,
  published_at TIMESTAMPTZ,
  editorial_locked BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_movies_channel_id ON movies(channel_id);
CREATE INDEX IF NOT EXISTS idx_movies_published_at ON movies(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_movies_views_snapshot ON movies(views_snapshot DESC);

CREATE TABLE IF NOT EXISTS cast_members (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role_notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS movie_cast (
  id SERIAL PRIMARY KEY,
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  cast_member_id INTEGER NOT NULL REFERENCES cast_members(id) ON DELETE CASCADE,
  character_name TEXT NOT NULL DEFAULT '',
  credit_order INTEGER NOT NULL DEFAULT 1,
  UNIQUE (movie_id, cast_member_id)
);

CREATE INDEX IF NOT EXISTS idx_movie_cast_movie_id ON movie_cast(movie_id);
CREATE INDEX IF NOT EXISTS idx_movie_cast_member_id ON movie_cast(cast_member_id);

CREATE TABLE IF NOT EXISTS sync_runs (
  id SERIAL PRIMARY KEY,
  source TEXT NOT NULL,
  status TEXT NOT NULL,
  items_imported INTEGER NOT NULL DEFAULT 0,
  error_message TEXT NOT NULL DEFAULT '',
  ran_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
