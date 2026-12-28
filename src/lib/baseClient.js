// Official Base by PookieTech persistence client for Nollywood.top.
// Uses the zero-dependency `base-pookietech` SDK (https://base.pookietech.com/integrations),
// authenticating with a server-side Secret Key (`BASE_API_KEY="pkdb_sec_..."`) against
// POST https://base.pookietech.com/query.
//
// When BASE_API_KEY is not configured yet (e.g. local preview before provisioning), the module
// serves from a deterministic seeded catalog store while preserving the exact same interface.

import { createClient } from 'base-pookietech';
import { auditMovieSeo, parsePseoData } from './seo.js';
import {
  CURATED_LISTS,
  INITIAL_CAST_MEMBERS,
  INITIAL_CHANNELS,
  INITIAL_MOVIES,
  INITIAL_MOVIE_CAST,
  INITIAL_SYNC_RUNS,
} from './seedData.js';

export const BASE_TABLE_SCHEMAS = [
  {
    table: 'channels',
    description: 'Active Nollywood YouTube channel hubs (unofficial fan guides)',
    columns: [
      { name: 'slug', type: 'text', required: true },
      { name: 'name', type: 'text', required: true },
      { name: 'youtube_channel_id', type: 'text', required: false },
      { name: 'handle', type: 'text', required: false },
      { name: 'description', type: 'text', required: false },
      { name: 'is_active', type: 'boolean', required: true },
      { name: 'updated_at', type: 'timestamptz', required: false },
    ],
  },
  {
    table: 'movies',
    description: 'Indexed Nollywood YouTube feature movie guides with editorial metadata',
    columns: [
      { name: 'youtube_video_id', type: 'text', required: true },
      { name: 'channel_id', type: 'text', required: true },
      { name: 'slug', type: 'text', required: true },
      { name: 'title', type: 'text', required: true },
      { name: 'release_date', type: 'date', required: false },
      { name: 'duration_seconds', type: 'integer', required: false },
      { name: 'thumbnail_url', type: 'text', required: false },
      { name: 'synopsis', type: 'text', required: false },
      { name: 'ending_explained', type: 'text', required: false },
      { name: 'part_info', type: 'text', required: false },
      { name: 'views_snapshot', type: 'bigint', required: false },
      { name: 'published_at', type: 'timestamptz', required: false },
      { name: 'editorial_locked', type: 'boolean', required: false },
      { name: 'pseo_json', type: 'text', required: false },
      { name: 'updated_at', type: 'timestamptz', required: false },
    ],
  },
  {
    table: 'cast_members',
    description: 'Nollywood cast directory, performer notes, and reusable portrait images',
    columns: [
      { name: 'slug', type: 'text', required: true },
      { name: 'name', type: 'text', required: true },
      { name: 'role_notes', type: 'text', required: false },
      { name: 'avatar_url', type: 'text', required: false },
    ],
  },
  {
    table: 'movie_cast',
    description: 'Join table linking movies to credited cast members and characters',
    columns: [
      { name: 'movie_id', type: 'text', required: true },
      { name: 'cast_member_id', type: 'text', required: true },
      { name: 'character_name', type: 'text', required: false },
      { name: 'credit_order', type: 'integer', required: false },
    ],
  },
  {
    table: 'sync_runs',
    description: 'Execution history and metrics for YouTube ingestion runs',
    columns: [
      { name: 'source', type: 'text', required: true },
      { name: 'status', type: 'text', required: true },
      { name: 'items_imported', type: 'integer', required: false },
      { name: 'error_message', type: 'text', required: false },
      { name: 'ran_at', type: 'timestamptz', required: false },
    ],
  },
];

let cachedClient = null;
let cachedClientSignature = '';

function getConfig() {
  return {
    apiUrl: (process.env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/$/, ''),
    apiKey: (process.env.BASE_API_KEY || '').trim(),
  };
}

export function isBaseConfigured() {
  const { apiKey } = getConfig();
  return Boolean(
    apiKey &&
      !apiKey.startsWith('<') &&
      apiKey !== 'pkdb_sec_your_secret_key_here'
  );
}

export function getBaseKeyType() {
  const { apiKey } = getConfig();
  if (!isBaseConfigured()) return 'unconfigured';
  if (apiKey.startsWith('pkdb_sec_')) return 'secret';
  if (apiKey.startsWith('pkdb_pub_')) return 'publishable';
  return 'custom';
}

/**
 * Uploads an image/file buffer directly to Base by PookieTech Storage (`POST /storage`)
 * and returns the permanent hosted URL (`https://base.pookietech.com/uploads/base/...`).
 */
export async function uploadFileToBaseStorage({ buffer, filename, mimeType = 'image/jpeg' }) {
  const { apiUrl, apiKey } = getConfig();
  if (!isBaseConfigured()) {
    throw new Error('BASE_API_KEY is not configured');
  }
  const storageUrl = `${apiUrl.replace(/\/query$/, '')}/storage`;
  const formData = new FormData();
  const blob = new Blob([buffer], { type: mimeType });
  formData.append('file', blob, filename || 'upload.jpg');

  const res = await fetch(storageUrl, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: formData,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    throw new Error(`Base Storage upload failed (${res.status}): ${await res.text()}`);
  }
  const json = await res.json();
  const url = json?.file?.url || json?.url || '';
  if (!url) {
    throw new Error('Base Storage did not return a file URL');
  }
  return url;
}

/**
 * Returns a configured `base-pookietech` admin client using the server-only BASE_API_KEY (`pkdb_sec_*`).
 * Pass `customFetch` in unit tests to intercept outbound Query API calls.
 */
export function getBaseAdminClient(customFetch) {
  const { apiUrl, apiKey } = getConfig();
  if (!isBaseConfigured()) {
    throw new Error('BASE_API_KEY (pkdb_sec_*) is not configured');
  }

  if (customFetch) {
    return createClient(apiKey, { baseUrl: apiUrl, fetch: customFetch });
  }

  const signature = `${apiUrl}|${apiKey}`;
  if (!cachedClient || cachedClientSignature !== signature) {
    cachedClient = createClient(apiKey, { baseUrl: apiUrl });
    cachedClientSignature = signature;
  }
  return cachedClient;
}

function assertBaseOk(result, context) {
  if (result?.error) {
    const code = result.error.code || 'BASE_ERROR';
    const message = result.error.message || 'Unknown Base query error';
    throw new Error(`Base ${context} failed [${code}]: ${message}`);
  }
  return result?.data ?? null;
}

function asArray(data) {
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
}

function firstRow(data) {
  if (Array.isArray(data)) return data[0] ?? null;
  return data ?? null;
}

function sameId(a, b) {
  return String(a ?? '') !== '' && String(a ?? '') === String(b ?? '');
}

// Deterministic in-memory preview catalog used when BASE_API_KEY is unset.
const fallbackStore = {
  channels: INITIAL_CHANNELS.map((c) => ({ ...c })),
  movies: INITIAL_MOVIES.map((m) => ({ ...m })),
  cast_members: INITIAL_CAST_MEMBERS.map((c) => ({ ...c })),
  movie_cast: INITIAL_MOVIE_CAST.map((mc) => ({ ...mc })),
  sync_runs: INITIAL_SYNC_RUNS.map((r) => ({ ...r })),
};

/**
 * List existing tables inside the Base project schema.
 */
export async function listBaseTables(customFetch) {
  if (!isBaseConfigured()) {
    return BASE_TABLE_SCHEMAS.map((s) => s.table);
  }
  const base = getBaseAdminClient(customFetch);
  const existingResult = await base.tables.list();
  if (existingResult.error) {
    return { error: existingResult.error, tables: [] };
  }
  return asArray(existingResult.data)
    .map((t) => (typeof t === 'string' ? t : t?.name || t?.table || ''))
    .filter(Boolean);
}

/**
 * Provision all 5 required tables inside your isolated Base schema (`base_proj_*`)
 * using the official `create_table` Query API action (requires a `pkdb_sec_*` Secret Key).
 */
export async function initBaseTables(customFetch) {
  if (!isBaseConfigured()) {
    return {
      ok: true,
      mode: 'preview_fallback',
      tables: BASE_TABLE_SCHEMAS.map((s) => ({ table: s.table, status: 'preview_ready' })),
    };
  }

  const base = getBaseAdminClient(customFetch);
  const existingResult = await base.tables.list();
  const existingTables = new Set(
    asArray(existingResult.data)
      .map((t) => (typeof t === 'string' ? t : t?.name || t?.table || ''))
      .filter(Boolean)
  );

  const results = [];
  for (const schema of BASE_TABLE_SCHEMAS) {
    if (existingTables.has(schema.table)) {
      results.push({ table: schema.table, status: 'already_exists' });
      continue;
    }

    const created = await base.query({
      action: 'create_table',
      table: schema.table,
      description: schema.description,
      columns: schema.columns,
    });
    if (created?.error) {
      const { apiUrl, apiKey } = getConfig();
      const queryEndpoint = apiUrl.endsWith('/query') ? apiUrl : `${apiUrl}/query`;
      let detail = created.error.message;
      let isAdminScopeLimit = created.error.code === 'HTTP_403';
      if (!customFetch) {
        try {
          const probe = await fetch(queryEndpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              action: 'create_table',
              table: schema.table,
              description: schema.description,
            }),
          });
          const bodyText = await probe.text();
          if (probe.ok) {
            results.push({ table: schema.table, status: 'created' });
            continue;
          }
          if (probe.status === 403 && /admin/i.test(bodyText)) {
            isAdminScopeLimit = true;
          }
          detail = `${created.error.message} — ${bodyText.slice(0, 300)}`;
        } catch {
          // ignore probe error
        }
      }
      if (isAdminScopeLimit) {
        results.push({ table: schema.table, status: 'auto_create_on_insert' });
        continue;
      }
      throw new Error(`Base create_table(${schema.table}) failed [${created.error.code}]: ${detail}`);
    }
    results.push({ table: schema.table, status: 'created' });
  }

  return { ok: true, mode: 'base_live', tables: results };
}

export async function checkBaseHealth() {
  const { apiUrl } = getConfig();
  try {
    const res = await fetch(`${apiUrl}/api/base/health`);
    const body = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, body };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : 'Health check failed' };
  }
}

const CACHE_TTL_MS = 45_000;
const tableCache = new Map();
const inFlightFetches = new Map();

export function invalidateBaseCache(tableName) {
  if (tableName) {
    tableCache.delete(tableName);
  } else {
    tableCache.clear();
  }
}

async function fetchTableSnapshot(tableName, customFetch, { orderColumn, ascending = true, limit = 500 } = {}) {
  if (!customFetch) {
    const cached = tableCache.get(tableName);
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return cached.rows;
    }
    const existingPromise = inFlightFetches.get(tableName);
    if (existingPromise) {
      return existingPromise;
    }
  }

  const run = async () => {
    const base = getBaseAdminClient(customFetch);
    let query = base.from(tableName).select('*');
    if (orderColumn) {
      query = query.order(orderColumn, { ascending });
    }
    const res = await query.limit(limit);
    const rows = asArray(assertBaseOk(res, `select(${tableName})`));
    if (!customFetch) {
      tableCache.set(tableName, { rows, fetchedAt: Date.now() });
    }
    return rows;
  };

  if (customFetch) {
    return run();
  }

  const promise = run().finally(() => {
    inFlightFetches.delete(tableName);
  });
  inFlightFetches.set(tableName, promise);
  return promise;
}

function upsertInCache(tableName, row, matchFn) {
  const cached = tableCache.get(tableName);
  if (!cached || !row) return;
  const idx = cached.rows.findIndex(matchFn);
  if (idx >= 0) {
    cached.rows[idx] = { ...cached.rows[idx], ...row };
  } else {
    cached.rows.unshift(row);
  }
  cached.fetchedAt = Date.now();
}

async function fetchOptionalTable(tableName, customFetch, options = {}) {
  try {
    return await fetchTableSnapshot(tableName, customFetch, options);
  } catch {
    if (!customFetch) {
      tableCache.set(tableName, { rows: [], fetchedAt: Date.now() });
    }
    return [];
  }
}

async function saveMoviePseoRow(movieSlug, pseoJson, customFetch) {
  const now = new Date().toISOString();
  const base = getBaseAdminClient(customFetch);
  const existingRows = await fetchOptionalTable('movie_pseo', customFetch, { limit: 500 });
  const existing = existingRows.find((r) => r.movie_slug === movieSlug);
  const payload = { movie_slug: movieSlug, pseo_json: pseoJson, updated_at: now };

  if (existing) {
    const res = await base
      .from('movie_pseo')
      .update({ pseo_json: pseoJson, updated_at: now })
      .eq('movie_slug', movieSlug);
    assertBaseOk(res, 'update(movie_pseo)');
    upsertInCache('movie_pseo', { ...existing, ...payload }, (r) => r.movie_slug === movieSlug);
    return payload;
  }

  const res = await base.from('movie_pseo').insert(payload, { key: movieSlug });
  const saved = firstRow(assertBaseOk(res, 'insert(movie_pseo)')) || payload;
  upsertInCache('movie_pseo', saved, (r) => r.movie_slug === movieSlug);
  return saved;
}

async function saveCastAvatarRow(castSlug, avatarUrl, customFetch) {
  const now = new Date().toISOString();
  const base = getBaseAdminClient(customFetch);
  const existingRows = await fetchOptionalTable('cast_avatars', customFetch, { limit: 500 });
  const existing = existingRows.find((r) => r.cast_slug === castSlug);
  const payload = { cast_slug: castSlug, avatar_url: String(avatarUrl || ''), updated_at: now };

  if (existing) {
    const res = await base
      .from('cast_avatars')
      .update({ avatar_url: payload.avatar_url, updated_at: now })
      .eq('cast_slug', castSlug);
    assertBaseOk(res, 'update(cast_avatars)');
    upsertInCache('cast_avatars', { ...existing, ...payload }, (r) => r.cast_slug === castSlug);
    return payload;
  }

  const res = await base.from('cast_avatars').insert(payload, { key: castSlug });
  const saved = firstRow(assertBaseOk(res, 'insert(cast_avatars)')) || payload;
  upsertInCache('cast_avatars', saved, (r) => r.cast_slug === castSlug);
  return saved;
}

function enrichMovieWithRelations(
  movie,
  channels,
  movieCastRows,
  castMembers,
  moviePseoRows = [],
  castAvatarRows = []
) {
  const channel = channels.find(
    (c) => sameId(c.id, movie.channel_id) || sameId(c.slug, movie.channel_id)
  );
  const credits = movieCastRows
    .filter((mc) => sameId(mc.movie_id, movie.id))
    .sort((a, b) => Number(a.credit_order || 99) - Number(b.credit_order || 99))
    .map((mc) => {
      const person = castMembers.find((cm) => sameId(cm.id, mc.cast_member_id));
      if (!person) return null;
      const avatarRow = castAvatarRows.find((a) => a.cast_slug === person.slug);
      return {
        id: person.id,
        slug: person.slug,
        name: person.name,
        avatar_url: avatarRow?.avatar_url || person.avatar_url || '',
        character_name: mc.character_name || 'Credited Cast',
        credit_order: Number(mc.credit_order || 1),
      };
    })
    .filter(Boolean);

  const pseoRow = moviePseoRows.find((r) => r.movie_slug === movie.slug);
  const effectivePseoJson = pseoRow?.pseo_json || movie.pseo_json || '';
  const pseo = parsePseoData(effectivePseoJson ? { pseo_json: effectivePseoJson } : movie);
  const baseEnriched = {
    ...movie,
    pseo_json: effectivePseoJson,
    duration_seconds: Number(movie.duration_seconds || 0),
    views_snapshot: Number(movie.views_snapshot || 0),
    channel_name: channel?.name || 'Nollywood Channel',
    channel_slug: channel?.slug || 'unknown',
    channel_handle: channel?.handle || '',
    youtube_channel_id: channel?.youtube_channel_id || '',
    cast: credits,
    pseo,
  };
  const seoAudit = auditMovieSeo(baseEnriched);
  return {
    ...baseEnriched,
    word_count: seoAudit.totalWords,
  };
}

export async function getActiveChannels(customFetch) {
  if (!isBaseConfigured()) {
    return fallbackStore.channels
      .filter((c) => c.is_active)
      .map((c) => ({
        ...c,
        movie_count: fallbackStore.movies.filter((m) => sameId(m.channel_id, c.id)).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  const [channelsRaw, movies] = await Promise.all([
    fetchTableSnapshot('channels', customFetch, { orderColumn: 'name', ascending: true, limit: 200 }),
    fetchTableSnapshot('movies', customFetch, { orderColumn: 'published_at', ascending: false, limit: 500 }),
  ]);

  const channels = channelsRaw.filter((c) => c.is_active !== false && c.is_active !== 'false');

  return channels
    .map((c) => ({
      ...c,
      movie_count: movies.filter((m) => sameId(m.channel_id, c.id) || sameId(m.channel_id, c.slug)).length,
    }))
    .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

export async function getChannelBySlug(slug, customFetch) {
  if (!isBaseConfigured()) {
    const channel = fallbackStore.channels.find((c) => c.slug === slug);
    if (!channel) return null;
    const movies = fallbackStore.movies
      .filter((m) => sameId(m.channel_id, channel.id))
      .sort((a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime())
      .map((m) =>
        enrichMovieWithRelations(
          m,
          fallbackStore.channels,
          fallbackStore.movie_cast,
          fallbackStore.cast_members
        )
      );
    return { ...channel, movie_count: movies.length, movies };
  }

  const [channels, moviesRaw, movieCast, castMembers, moviePseoRows, castAvatarRows] = await Promise.all([
    fetchTableSnapshot('channels', customFetch, { orderColumn: 'name', ascending: true, limit: 200 }),
    fetchTableSnapshot('movies', customFetch, { orderColumn: 'published_at', ascending: false, limit: 500 }),
    fetchTableSnapshot('movie_cast', customFetch, { limit: 500 }),
    fetchTableSnapshot('cast_members', customFetch, { orderColumn: 'name', ascending: true, limit: 500 }),
    fetchOptionalTable('movie_pseo', customFetch, { limit: 500 }),
    fetchOptionalTable('cast_avatars', customFetch, { limit: 500 }),
  ]);

  const channel = channels.find((c) => c.slug === slug);
  if (!channel) return null;

  const movies = moviesRaw
    .filter((m) => sameId(m.channel_id, channel.id) || sameId(m.channel_id, channel.slug))
    .sort((a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime())
    .slice(0, 50)
    .map((m) => enrichMovieWithRelations(m, channels, movieCast, castMembers, moviePseoRows, castAvatarRows));

  return { ...channel, movie_count: movies.length, movies };
}

export async function upsertChannel(channel, customFetch) {
  const now = new Date().toISOString();

  if (!isBaseConfigured()) {
    const existing = fallbackStore.channels.find((c) => c.slug === channel.slug);
    if (existing) {
      existing.name = channel.name || existing.name;
      existing.youtube_channel_id = channel.youtube_channel_id || existing.youtube_channel_id;
      existing.handle = channel.handle || existing.handle;
      if (!existing.description && channel.description) {
        existing.description = channel.description;
      }
      existing.is_active = channel.is_active !== false;
      existing.updated_at = now;
      return { ...existing };
    }
    const created = {
      id: fallbackStore.channels.length + 1,
      slug: channel.slug,
      name: channel.name,
      youtube_channel_id: channel.youtube_channel_id || '',
      handle: channel.handle || '',
      description: channel.description || '',
      is_active: channel.is_active !== false,
      updated_at: now,
    };
    fallbackStore.channels.push(created);
    return { ...created };
  }

  const base = getBaseAdminClient(customFetch);
  let existing = null;
  if (customFetch) {
    const existingRes = await base.from('channels').select('*').eq('slug', channel.slug).limit(1).single();
    existing = assertBaseOk(existingRes, 'select(channels existing)');
  } else {
    const allChannels = await fetchTableSnapshot('channels', null, { orderColumn: 'name', ascending: true, limit: 200 });
    existing = allChannels.find((c) => c.slug === channel.slug) || null;
  }

  if (existing) {
    const patch = {
      name: channel.name || existing.name,
      youtube_channel_id: channel.youtube_channel_id || existing.youtube_channel_id || '',
      handle: channel.handle || existing.handle || '',
      description: existing.description || channel.description || '',
      is_active: channel.is_active !== false,
      updated_at: now,
    };
    const updatedRes = await base.from('channels').update(patch).eq('slug', channel.slug);
    const updatedRows = asArray(assertBaseOk(updatedRes, 'update(channels)'));
    const saved = updatedRows[0] || { ...existing, ...patch };
    upsertInCache('channels', saved, (c) => c.slug === channel.slug);
    return saved;
  }

  const record = {
    slug: channel.slug,
    name: channel.name,
    youtube_channel_id: channel.youtube_channel_id || '',
    handle: channel.handle || '',
    description: channel.description || '',
    is_active: channel.is_active !== false,
    updated_at: now,
  };
  const insertedRes = await base.from('channels').insert(record, { key: channel.slug });
  const saved = firstRow(assertBaseOk(insertedRes, 'insert(channels)')) || record;
  upsertInCache('channels', saved, (c) => c.slug === channel.slug);
  return saved;
}

export async function getAllMovies(limit = 50, customFetch) {
  if (!isBaseConfigured()) {
    return fallbackStore.movies
      .slice()
      .sort((a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime())
      .slice(0, limit)
      .map((m) =>
        enrichMovieWithRelations(
          m,
          fallbackStore.channels,
          fallbackStore.movie_cast,
          fallbackStore.cast_members
        )
      );
  }

  const [movies, channels, movieCast, castMembers, moviePseoRows, castAvatarRows] = await Promise.all([
    fetchTableSnapshot('movies', customFetch, { orderColumn: 'published_at', ascending: false, limit: 500 }),
    fetchTableSnapshot('channels', customFetch, { orderColumn: 'name', ascending: true, limit: 200 }),
    fetchTableSnapshot('movie_cast', customFetch, { limit: 500 }),
    fetchTableSnapshot('cast_members', customFetch, { orderColumn: 'name', ascending: true, limit: 500 }),
    fetchOptionalTable('movie_pseo', customFetch, { limit: 500 }),
    fetchOptionalTable('cast_avatars', customFetch, { limit: 500 }),
  ]);

  return movies
    .slice()
    .sort((a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime())
    .slice(0, limit)
    .map((m) => enrichMovieWithRelations(m, channels, movieCast, castMembers, moviePseoRows, castAvatarRows));
}

export async function getMoviesByChannel(channelId, limit = 30, customFetch) {
  if (!isBaseConfigured()) {
    return fallbackStore.movies
      .filter((m) => sameId(m.channel_id, channelId))
      .sort((a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime())
      .slice(0, limit)
      .map((m) =>
        enrichMovieWithRelations(
          m,
          fallbackStore.channels,
          fallbackStore.movie_cast,
          fallbackStore.cast_members
        )
      );
  }

  const [movies, channels, movieCast, castMembers, moviePseoRows, castAvatarRows] = await Promise.all([
    fetchTableSnapshot('movies', customFetch, { orderColumn: 'published_at', ascending: false, limit: 500 }),
    fetchTableSnapshot('channels', customFetch, { orderColumn: 'name', ascending: true, limit: 200 }),
    fetchTableSnapshot('movie_cast', customFetch, { limit: 500 }),
    fetchTableSnapshot('cast_members', customFetch, { orderColumn: 'name', ascending: true, limit: 500 }),
    fetchOptionalTable('movie_pseo', customFetch, { limit: 500 }),
    fetchOptionalTable('cast_avatars', customFetch, { limit: 500 }),
  ]);

  return movies
    .filter((m) => sameId(m.channel_id, channelId))
    .sort((a, b) => new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime())
    .slice(0, limit)
    .map((m) => enrichMovieWithRelations(m, channels, movieCast, castMembers, moviePseoRows, castAvatarRows));
}

export async function getMovieBySlug(slug, customFetch) {
  if (!isBaseConfigured()) {
    const movie = fallbackStore.movies.find((m) => m.slug === slug);
    if (!movie) return null;
    const enriched = enrichMovieWithRelations(
      movie,
      fallbackStore.channels,
      fallbackStore.movie_cast,
      fallbackStore.cast_members
    );
    const sameChannel = fallbackStore.movies
      .filter((m) => sameId(m.channel_id, movie.channel_id) && !sameId(m.id, movie.id))
      .map((m) =>
        enrichMovieWithRelations(
          m,
          fallbackStore.channels,
          fallbackStore.movie_cast,
          fallbackStore.cast_members
        )
      );
    const others = fallbackStore.movies
      .filter((m) => !sameId(m.channel_id, movie.channel_id) && !sameId(m.id, movie.id))
      .sort((a, b) => Number(b.views_snapshot || 0) - Number(a.views_snapshot || 0))
      .map((m) =>
        enrichMovieWithRelations(
          m,
          fallbackStore.channels,
          fallbackStore.movie_cast,
          fallbackStore.cast_members
        )
      );
    return { ...enriched, related: [...sameChannel, ...others].slice(0, 4) };
  }

  const [movies, channels, movieCast, castMembers, moviePseoRows, castAvatarRows] = await Promise.all([
    fetchTableSnapshot('movies', customFetch, { orderColumn: 'published_at', ascending: false, limit: 500 }),
    fetchTableSnapshot('channels', customFetch, { orderColumn: 'name', ascending: true, limit: 200 }),
    fetchTableSnapshot('movie_cast', customFetch, { limit: 500 }),
    fetchTableSnapshot('cast_members', customFetch, { orderColumn: 'name', ascending: true, limit: 500 }),
    fetchOptionalTable('movie_pseo', customFetch, { limit: 500 }),
    fetchOptionalTable('cast_avatars', customFetch, { limit: 500 }),
  ]);

  const movie = movies.find((m) => m.slug === slug);
  if (!movie) return null;

  const enriched = enrichMovieWithRelations(movie, channels, movieCast, castMembers, moviePseoRows, castAvatarRows);
  const sameChannel = movies
    .filter((m) => sameId(m.channel_id, movie.channel_id) && !sameId(m.id, movie.id))
    .map((m) => enrichMovieWithRelations(m, channels, movieCast, castMembers, moviePseoRows, castAvatarRows));
  const others = movies
    .filter((m) => !sameId(m.channel_id, movie.channel_id) && !sameId(m.id, movie.id))
    .map((m) => enrichMovieWithRelations(m, channels, movieCast, castMembers, moviePseoRows, castAvatarRows));

  return { ...enriched, related: [...sameChannel, ...others].slice(0, 4) };
}

export async function upsertMoviePreserveEditorial(movie, customFetch) {
  const now = new Date().toISOString();

  if (!isBaseConfigured()) {
    const existing = fallbackStore.movies.find((m) => m.youtube_video_id === movie.youtube_video_id);
    if (existing) {
      if (!existing.editorial_locked) {
        existing.title = movie.title || existing.title;
        if (!existing.part_info && movie.part_info) existing.part_info = movie.part_info;
        if (!existing.synopsis && movie.synopsis) existing.synopsis = movie.synopsis;
        if (!existing.ending_explained && movie.ending_explained) {
          existing.ending_explained = movie.ending_explained;
        }
      }
      existing.duration_seconds = movie.duration_seconds || existing.duration_seconds;
      existing.thumbnail_url = movie.thumbnail_url || existing.thumbnail_url;
      existing.views_snapshot = movie.views_snapshot ?? existing.views_snapshot;
      existing.updated_at = now;
      return { id: existing.id, slug: existing.slug, editorial_locked: existing.editorial_locked };
    }

    const created = {
      id: fallbackStore.movies.length + 1,
      youtube_video_id: movie.youtube_video_id,
      channel_id: movie.channel_id,
      slug: movie.slug,
      title: movie.title,
      release_date: movie.release_date || null,
      duration_seconds: movie.duration_seconds || 0,
      thumbnail_url: movie.thumbnail_url || '',
      synopsis: movie.synopsis || '',
      ending_explained: movie.ending_explained || '',
      part_info: movie.part_info || 'Full Feature',
      views_snapshot: movie.views_snapshot || 0,
      published_at: movie.published_at || now,
      editorial_locked: false,
      updated_at: now,
    };
    fallbackStore.movies.push(created);
    return { id: created.id, slug: created.slug, editorial_locked: created.editorial_locked };
  }

  const base = getBaseAdminClient(customFetch);
  let existing = null;
  if (customFetch) {
    const existingRes = await base
      .from('movies')
      .select('*')
      .eq('youtube_video_id', movie.youtube_video_id)
      .limit(1)
      .single();
    existing = assertBaseOk(existingRes, 'select(movies by youtube_video_id)');
  } else {
    const allMovies = await fetchTableSnapshot('movies', null, { orderColumn: 'published_at', ascending: false, limit: 500 });
    existing = allMovies.find((m) => m.youtube_video_id === movie.youtube_video_id) || null;
  }

  if (existing) {
    const locked = Boolean(existing.editorial_locked);
    const patch = {
      title: locked ? existing.title : movie.title || existing.title,
      duration_seconds: movie.duration_seconds || existing.duration_seconds || 0,
      thumbnail_url: movie.thumbnail_url || existing.thumbnail_url || '',
      views_snapshot: movie.views_snapshot ?? existing.views_snapshot ?? 0,
      part_info: !locked && !existing.part_info ? movie.part_info || 'Full Feature' : existing.part_info,
      synopsis: !locked && !existing.synopsis ? movie.synopsis || '' : existing.synopsis,
      ending_explained:
        !locked && !existing.ending_explained ? movie.ending_explained || '' : existing.ending_explained,
      updated_at: now,
    };

    const updatedRes = await base
      .from('movies')
      .update(patch)
      .eq('youtube_video_id', movie.youtube_video_id);
    assertBaseOk(updatedRes, 'update(movies)');
    upsertInCache('movies', { ...existing, ...patch }, (m) => m.youtube_video_id === movie.youtube_video_id);
    return { id: existing.id, slug: existing.slug, editorial_locked: locked };
  }

  const record = {
    youtube_video_id: movie.youtube_video_id,
    channel_id: String(movie.channel_id),
    slug: movie.slug,
    title: movie.title,
    release_date: movie.release_date || null,
    duration_seconds: Number(movie.duration_seconds || 0),
    thumbnail_url: movie.thumbnail_url || '',
    synopsis: movie.synopsis || '',
    ending_explained: movie.ending_explained || '',
    part_info: movie.part_info || 'Full Feature',
    views_snapshot: Number(movie.views_snapshot || 0),
    published_at: movie.published_at || now,
    editorial_locked: false,
    updated_at: now,
  };
  const insertedRes = await base
    .from('movies')
    .insert(record, { key: movie.youtube_video_id });
  const inserted = firstRow(assertBaseOk(insertedRes, 'insert(movies)')) || record;
  upsertInCache('movies', inserted, (m) => m.youtube_video_id === movie.youtube_video_id);
  return {
    id: inserted?.id ?? movie.youtube_video_id,
    slug: inserted?.slug ?? movie.slug,
    editorial_locked: false,
  };
}

export async function getAllCastMembers(customFetch) {
  if (!isBaseConfigured()) {
    return fallbackStore.cast_members
      .map((cm) => ({
        ...cm,
        credit_count: fallbackStore.movie_cast.filter((mc) => sameId(mc.cast_member_id, cm.id)).length,
      }))
      .sort((a, b) => b.credit_count - a.credit_count || a.name.localeCompare(b.name));
  }

  const [castMembers, movieCast, castAvatarRows] = await Promise.all([
    fetchTableSnapshot('cast_members', customFetch, { orderColumn: 'name', ascending: true, limit: 500 }),
    fetchTableSnapshot('movie_cast', customFetch, { limit: 500 }),
    fetchOptionalTable('cast_avatars', customFetch, { limit: 500 }),
  ]);

  return castMembers
    .map((cm) => {
      const avatarRow = castAvatarRows.find((a) => a.cast_slug === cm.slug);
      return {
        ...cm,
        avatar_url: avatarRow?.avatar_url || cm.avatar_url || '',
        credit_count: movieCast.filter((mc) => sameId(mc.cast_member_id, cm.id)).length,
      };
    })
    .sort((a, b) => b.credit_count - a.credit_count || String(a.name || '').localeCompare(String(b.name || '')));
}

export async function getCastBySlug(slug, customFetch) {
  if (!isBaseConfigured()) {
    const person = fallbackStore.cast_members.find((cm) => cm.slug === slug);
    if (!person) return null;
    const credits = fallbackStore.movie_cast
      .filter((mc) => sameId(mc.cast_member_id, person.id))
      .map((mc) => {
        const movie = fallbackStore.movies.find((m) => sameId(m.id, mc.movie_id));
        if (!movie) return null;
        const channel = fallbackStore.channels.find((c) => sameId(c.id, movie.channel_id));
        return {
          slug: movie.slug,
          title: movie.title,
          thumbnail_url: movie.thumbnail_url,
          release_date: movie.release_date,
          duration_seconds: movie.duration_seconds,
          views_snapshot: movie.views_snapshot,
          part_info: movie.part_info,
          character_name: mc.character_name,
          credit_order: mc.credit_order,
          channel_name: channel?.name || '',
          channel_slug: channel?.slug || '',
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.release_date || '').localeCompare(a.release_date || ''));
    return { ...person, credits };
  }

  const [castMembers, movieCast, movies, channels, castAvatarRows] = await Promise.all([
    fetchTableSnapshot('cast_members', customFetch, { orderColumn: 'name', ascending: true, limit: 500 }),
    fetchTableSnapshot('movie_cast', customFetch, { limit: 500 }),
    fetchTableSnapshot('movies', customFetch, { orderColumn: 'published_at', ascending: false, limit: 500 }),
    fetchTableSnapshot('channels', customFetch, { orderColumn: 'name', ascending: true, limit: 200 }),
    fetchOptionalTable('cast_avatars', customFetch, { limit: 500 }),
  ]);

  const rawPerson = castMembers.find((cm) => cm.slug === slug);
  if (!rawPerson) return null;
  const avatarRow = castAvatarRows.find((a) => a.cast_slug === rawPerson.slug);
  const person = { ...rawPerson, avatar_url: avatarRow?.avatar_url || rawPerson.avatar_url || '' };

  const credits = movieCast
    .filter((mc) => sameId(mc.cast_member_id, person.id))
    .map((mc) => {
      const movie = movies.find((m) => sameId(m.id, mc.movie_id));
      if (!movie) return null;
      const channel = channels.find(
        (c) => sameId(c.id, movie.channel_id) || sameId(c.slug, movie.channel_id)
      );
      return {
        slug: movie.slug,
        title: movie.title,
        thumbnail_url: movie.thumbnail_url,
        release_date: movie.release_date,
        duration_seconds: Number(movie.duration_seconds || 0),
        views_snapshot: Number(movie.views_snapshot || 0),
        part_info: movie.part_info || 'Full Feature',
        character_name: mc.character_name || 'Credited Cast',
        credit_order: Number(mc.credit_order || 1),
        channel_name: channel?.name || '',
        channel_slug: channel?.slug || '',
      };
    })
    .filter(Boolean)
    .sort((a, b) => String(b.release_date || '').localeCompare(String(a.release_date || '')));

  return { ...person, credits };
}

export async function upsertCastMember(name, slug, roleNotes = '', customFetch) {
  if (!isBaseConfigured()) {
    const existing = fallbackStore.cast_members.find((cm) => cm.slug === slug);
    if (existing) return existing;
    const created = {
      id: fallbackStore.cast_members.length + 1,
      slug,
      name,
      role_notes: roleNotes,
    };
    fallbackStore.cast_members.push(created);
    return created;
  }

  const base = getBaseAdminClient(customFetch);
  let existing = null;
  if (customFetch) {
    const existingRes = await base.from('cast_members').select('*').eq('slug', slug).limit(1).single();
    existing = assertBaseOk(existingRes, 'select(cast_members existing)');
  } else {
    const allCast = await fetchTableSnapshot('cast_members', null, { orderColumn: 'name', ascending: true, limit: 500 });
    existing = allCast.find((cm) => cm.slug === slug) || null;
  }
  if (existing) return existing;

  const insertedRes = await base
    .from('cast_members')
    .insert({ slug, name, role_notes: roleNotes }, { key: slug });
  const saved = firstRow(assertBaseOk(insertedRes, 'insert(cast_members)'));
  upsertInCache('cast_members', saved, (cm) => cm.slug === slug);
  return saved;
}

export async function linkMovieCastIfEmpty(movieId, castList, customFetch) {
  if (!isBaseConfigured()) {
    const hasExisting = fallbackStore.movie_cast.some((mc) => sameId(mc.movie_id, movieId));
    if (hasExisting) return;
    for (let i = 0; i < castList.length; i += 1) {
      const member = castList[i];
      const castRow = await upsertCastMember(member.name, member.slug);
      fallbackStore.movie_cast.push({
        id: fallbackStore.movie_cast.length + 1,
        movie_id: movieId,
        cast_member_id: castRow.id,
        character_name: member.character_name || 'Credited Cast',
        credit_order: i + 1,
      });
    }
    return;
  }

  const base = getBaseAdminClient(customFetch);
  let hasExisting = false;
  if (customFetch) {
    const existingRes = await base.from('movie_cast').select('*').eq('movie_id', String(movieId)).limit(1);
    hasExisting = asArray(assertBaseOk(existingRes, 'select(movie_cast check)')).length > 0;
  } else {
    const allMovieCast = await fetchTableSnapshot('movie_cast', null, { limit: 500 });
    hasExisting = allMovieCast.some((mc) => sameId(mc.movie_id, movieId));
  }
  if (hasExisting) return;

  for (let i = 0; i < castList.length; i += 1) {
    const member = castList[i];
    const castRow = await upsertCastMember(member.name, member.slug, '', customFetch);
    const linkKey = `${movieId}:${castRow.id}`;
    const rowData = {
      movie_id: String(movieId),
      cast_member_id: String(castRow.id),
      character_name: member.character_name || 'Credited Cast',
      credit_order: i + 1,
    };
    const insertRes = await base.from('movie_cast').insert(rowData, { key: linkKey, upsert: true });
    const saved = firstRow(assertBaseOk(insertRes, 'insert(movie_cast)')) || rowData;
    upsertInCache(
      'movie_cast',
      saved,
      (mc) => sameId(mc.movie_id, movieId) && sameId(mc.cast_member_id, castRow.id)
    );
  }
}

export async function searchMovies(query = '', channelSlug = '', partFilter = '', customFetch) {
  const cleanQ = String(query || '').trim().toLowerCase();
  const cleanChannel = String(channelSlug || '').trim();
  const cleanPart = String(partFilter || '').trim().toLowerCase();

  const allMovies = await getAllMovies(200, customFetch);
  return allMovies.filter((movie) => {
    if (cleanChannel && movie.channel_slug !== cleanChannel) return false;
    if (cleanPart === 'multipart' && !/part/i.test(movie.part_info || '')) return false;
    if (cleanPart === 'full' && !/full/i.test(movie.part_info || '')) return false;
    if (!cleanQ) return Boolean(cleanChannel || cleanPart);
    const castMatch = (movie.cast || []).some((c) => c.name.toLowerCase().includes(cleanQ));
    return (
      String(movie.title || '').toLowerCase().includes(cleanQ) ||
      String(movie.synopsis || '').toLowerCase().includes(cleanQ) ||
      String(movie.channel_name || '').toLowerCase().includes(cleanQ) ||
      castMatch
    );
  });
}

export async function getCuratedLists() {
  return CURATED_LISTS;
}

export async function getListBySlug(slug, customFetch) {
  const listMeta = CURATED_LISTS.find((l) => l.slug === slug);
  if (!listMeta) return null;

  const all = await getAllMovies(100, customFetch);
  let movies = all;
  if (listMeta.criteria === 'views') {
    movies = [...all].sort((a, b) => Number(b.views_snapshot || 0) - Number(a.views_snapshot || 0));
  } else if (listMeta.criteria === 'multipart') {
    movies = all.filter((m) => /part/i.test(m.part_info || ''));
  } else if (listMeta.criteria === 'editorial') {
    movies = all.filter(
      (m) => String(m.synopsis || '').length > 180 && String(m.ending_explained || '').length > 120
    );
  }
  return { ...listMeta, movies };
}

export async function getSyncRuns(limit = 20, customFetch) {
  if (!isBaseConfigured()) {
    return fallbackStore.sync_runs
      .slice()
      .sort((a, b) => new Date(b.ran_at).getTime() - new Date(a.ran_at).getTime())
      .slice(0, limit);
  }

  const runs = await fetchTableSnapshot('sync_runs', customFetch, {
    orderColumn: 'ran_at',
    ascending: false,
    limit: 100,
  });
  return runs
    .slice()
    .sort((a, b) => new Date(b.ran_at || 0).getTime() - new Date(a.ran_at || 0).getTime())
    .slice(0, limit);
}

export async function logSyncRun({ source, status, itemsImported, errorMessage = '' }, customFetch) {
  const ranAt = new Date().toISOString();

  if (!isBaseConfigured()) {
    const entry = {
      id: fallbackStore.sync_runs.length + 1,
      source,
      status,
      items_imported: itemsImported,
      error_message: errorMessage,
      ran_at: ranAt,
    };
    fallbackStore.sync_runs.unshift(entry);
    return entry;
  }

  const base = getBaseAdminClient(customFetch);
  const res = await base.from('sync_runs').insert({
    source,
    status,
    items_imported: Number(itemsImported || 0),
    error_message: String(errorMessage || ''),
    ran_at: ranAt,
  });
  const saved = firstRow(assertBaseOk(res, 'insert(sync_runs)'));
  if (saved) {
    upsertInCache('sync_runs', saved, (r) => sameId(r.id, saved.id));
  } else {
    invalidateBaseCache('sync_runs');
  }
  return saved;
}

export async function saveEditorialMovie(payload, customFetch) {
  const now = new Date().toISOString();
  const pseoNormalized = parsePseoData(payload.pseo || payload.pseo_json);
  const pseoJson = JSON.stringify(pseoNormalized);
  const slug = String(payload.slug || '').trim();
  const title = String(payload.title || '').trim();
  if (!slug || !title) {
    throw new Error('Movie title and slug are required.');
  }

  const recordData = {
    youtube_video_id: String(payload.youtube_video_id || '').trim(),
    channel_id: String(payload.channel_id || ''),
    slug,
    title,
    release_date: payload.release_date || null,
    duration_seconds: Number(payload.duration_seconds || 0),
    thumbnail_url: String(payload.thumbnail_url || '').trim(),
    synopsis: String(payload.synopsis || '').trim(),
    ending_explained: String(payload.ending_explained || '').trim(),
    part_info: String(payload.part_info || 'Full Feature').trim(),
    views_snapshot: Number(payload.views_snapshot || 0),
    published_at: payload.published_at || now,
    editorial_locked: payload.editorial_locked !== false,
    pseo_json: pseoJson,
    updated_at: now,
  };

  let savedMovieId = payload.id;

  if (!isBaseConfigured()) {
    const existing = fallbackStore.movies.find(
      (m) => sameId(m.id, payload.id) || m.slug === slug
    );
    if (existing) {
      Object.assign(existing, recordData);
      savedMovieId = existing.id;
    } else {
      const created = { id: fallbackStore.movies.length + 1, ...recordData };
      fallbackStore.movies.unshift(created);
      savedMovieId = created.id;
    }

    if (Array.isArray(payload.cast)) {
      fallbackStore.movie_cast = fallbackStore.movie_cast.filter(
        (mc) => !sameId(mc.movie_id, savedMovieId)
      );
      for (let i = 0; i < payload.cast.length; i += 1) {
        const entry = payload.cast[i];
        if (!entry?.name || !entry?.slug) continue;
        const castRow = await upsertCastMember(entry.name, entry.slug, entry.role_notes || '');
        if (entry.avatar_url !== undefined) {
          castRow.avatar_url = entry.avatar_url;
        }
        fallbackStore.movie_cast.push({
          id: fallbackStore.movie_cast.length + 1,
          movie_id: savedMovieId,
          cast_member_id: castRow.id,
          character_name: entry.character_name || 'Credited Cast',
          credit_order: i + 1,
        });
      }
    }

    return getMovieBySlug(slug);
  }

  const base = getBaseAdminClient(customFetch);
  const allMovies = await fetchTableSnapshot('movies', customFetch, {
    orderColumn: 'published_at',
    ascending: false,
    limit: 500,
  });
  const existing = allMovies.find(
    (m) => (payload.id && sameId(m.id, payload.id)) || m.slug === slug
  );

  // Persist structured pSEO fields in dedicated auto-created table `movie_pseo`
  // so existing Base tables without a `pseo_json` column still save 100% durably.
  const movieCoreRecord = { ...recordData };
  delete movieCoreRecord.pseo_json;

  if (existing) {
    const updateRes = await base.from('movies').update(movieCoreRecord).eq('slug', existing.slug);
    assertBaseOk(updateRes, 'update(movies editorial)');
    savedMovieId = existing.id;
    upsertInCache('movies', { ...existing, ...recordData }, (m) => sameId(m.id, existing.id));
  } else {
    const key = recordData.youtube_video_id || slug;
    const insertRes = await base.from('movies').insert(movieCoreRecord, { key });
    const inserted = firstRow(assertBaseOk(insertRes, 'insert(movies editorial)')) || movieCoreRecord;
    savedMovieId = inserted?.id ?? key;
    upsertInCache('movies', { ...inserted, pseo_json: pseoJson }, (m) => m.slug === slug);
  }

  await saveMoviePseoRow(existing ? existing.slug : slug, pseoJson, customFetch);

  if (Array.isArray(payload.cast)) {
    const existingMovieCast = await fetchTableSnapshot('movie_cast', customFetch, { limit: 500 });
    const hasOldLinks = existingMovieCast.some((mc) => sameId(mc.movie_id, savedMovieId));
    if (hasOldLinks) {
      await base.from('movie_cast').delete().eq('movie_id', String(savedMovieId));
      invalidateBaseCache('movie_cast');
    }

    for (let i = 0; i < payload.cast.length; i += 1) {
      const entry = payload.cast[i];
      if (!entry?.name || !entry?.slug) continue;
      const castRow = await upsertCastMember(entry.name, entry.slug, entry.role_notes || '', customFetch);
      const linkKey = `${savedMovieId}:${castRow.id}`;
      const rowData = {
        movie_id: String(savedMovieId),
        cast_member_id: String(castRow.id),
        character_name: entry.character_name || 'Credited Cast',
        credit_order: i + 1,
      };
      const linkRes = await base.from('movie_cast').insert(rowData, { key: linkKey, upsert: true });
      const savedLink = firstRow(assertBaseOk(linkRes, 'insert(movie_cast editorial)')) || rowData;
      upsertInCache(
        'movie_cast',
        savedLink,
        (mc) => sameId(mc.movie_id, savedMovieId) && sameId(mc.cast_member_id, castRow.id)
      );
    }
  }

  return getMovieBySlug(slug, customFetch);
}

export async function deleteMovieById(slugOrId, customFetch) {
  if (!isBaseConfigured()) {
    const target = fallbackStore.movies.find(
      (m) => sameId(m.id, slugOrId) || m.slug === slugOrId
    );
    if (!target) return { deleted: false };
    fallbackStore.movies = fallbackStore.movies.filter((m) => !sameId(m.id, target.id));
    fallbackStore.movie_cast = fallbackStore.movie_cast.filter((mc) => !sameId(mc.movie_id, target.id));
    return { deleted: true, slug: target.slug };
  }

  const base = getBaseAdminClient(customFetch);
  const allMovies = await fetchTableSnapshot('movies', customFetch, { limit: 500 });
  const target = allMovies.find((m) => sameId(m.id, slugOrId) || m.slug === slugOrId);
  if (!target) return { deleted: false };

  await base.from('movie_cast').delete().eq('movie_id', String(target.id)).catch(() => {});
  const delRes = await base.from('movies').delete().eq('slug', target.slug);
  assertBaseOk(delRes, 'delete(movies)');
  invalidateBaseCache('movies');
  invalidateBaseCache('movie_cast');
  return { deleted: true, slug: target.slug };
}

export async function updateCastMemberProfile({ slug, name, role_notes, avatar_url }, customFetch) {
  const cleanSlug = String(slug || '').trim();
  const cleanName = String(name || '').trim();
  if (!cleanSlug || !cleanName) {
    throw new Error('Cast member name and slug are required.');
  }

  if (!isBaseConfigured()) {
    const existing = fallbackStore.cast_members.find((cm) => cm.slug === cleanSlug);
    if (existing) {
      existing.name = cleanName;
      existing.role_notes = String(role_notes ?? existing.role_notes ?? '');
      if (avatar_url !== undefined) existing.avatar_url = String(avatar_url || '');
      return { ...existing };
    }
    const created = {
      id: fallbackStore.cast_members.length + 1,
      slug: cleanSlug,
      name: cleanName,
      role_notes: String(role_notes || ''),
      avatar_url: String(avatar_url || ''),
    };
    fallbackStore.cast_members.push(created);
    return { ...created };
  }

  const base = getBaseAdminClient(customFetch);
  const allCast = await fetchTableSnapshot('cast_members', customFetch, {
    orderColumn: 'name',
    ascending: true,
    limit: 500,
  });
  const existing = allCast.find((cm) => cm.slug === cleanSlug);

  if (existing) {
    const patch = {
      name: cleanName,
      role_notes: String(role_notes ?? existing.role_notes ?? ''),
    };
    const res = await base.from('cast_members').update(patch).eq('slug', cleanSlug);
    const updatedRows = asArray(assertBaseOk(res, 'update(cast_members)'));
    const nextAvatar = avatar_url !== undefined ? String(avatar_url || '') : String(existing.avatar_url || '');
    if (avatar_url !== undefined) {
      await saveCastAvatarRow(cleanSlug, nextAvatar, customFetch);
    }
    const saved = { ...(updatedRows[0] || existing), ...patch, avatar_url: nextAvatar };
    upsertInCache('cast_members', saved, (cm) => cm.slug === cleanSlug);
    return saved;
  }

  const record = {
    slug: cleanSlug,
    name: cleanName,
    role_notes: String(role_notes || ''),
  };
  const res = await base.from('cast_members').insert(record, { key: cleanSlug });
  const inserted = firstRow(assertBaseOk(res, 'insert(cast_members)')) || record;
  const nextAvatar = String(avatar_url || '');
  if (nextAvatar) {
    await saveCastAvatarRow(cleanSlug, nextAvatar, customFetch);
  }
  const saved = { ...inserted, avatar_url: nextAvatar };
  upsertInCache('cast_members', saved, (cm) => cm.slug === cleanSlug);
  return saved;
}

const fallbackAdminSettings = new Map();

export async function getAdminSetting(settingKey, customFetch) {
  if (!isBaseConfigured()) {
    return fallbackAdminSettings.get(settingKey) || null;
  }
  try {
    const rows = await fetchTableSnapshot('admin_settings', customFetch, { limit: 50 });
    return rows.find((r) => r.setting_key === settingKey) || null;
  } catch {
    return null;
  }
}

export async function saveAdminSetting(settingKey, value, customFetch) {
  const now = new Date().toISOString();
  const payload = { setting_key: settingKey, setting_value: String(value || ''), updated_at: now };

  if (!isBaseConfigured()) {
    fallbackAdminSettings.set(settingKey, payload);
    return payload;
  }

  const base = getBaseAdminClient(customFetch);
  const existing = await getAdminSetting(settingKey, customFetch);
  if (existing) {
    const res = await base
      .from('admin_settings')
      .update({ setting_value: payload.setting_value, updated_at: now })
      .eq('setting_key', settingKey);
    assertBaseOk(res, 'update(admin_settings)');
    upsertInCache('admin_settings', { ...existing, ...payload }, (r) => r.setting_key === settingKey);
    return { ...existing, ...payload };
  }

  const res = await base.from('admin_settings').insert(payload, { key: settingKey });
  const saved = firstRow(assertBaseOk(res, 'insert(admin_settings)')) || payload;
  upsertInCache('admin_settings', saved, (r) => r.setting_key === settingKey);
  return saved;
}

export async function deleteAdminSetting(settingKey, customFetch) {
  if (!isBaseConfigured()) {
    fallbackAdminSettings.delete(settingKey);
    return { deleted: true };
  }
  await saveAdminSetting(settingKey, '', customFetch);
  invalidateBaseCache('admin_settings');
  return { deleted: true };
}

const fallbackContactMessages = [];

export async function saveContactMessage({ name, email, topic, message }, customFetch) {
  const entry = {
    id: `contact_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: String(name || '').trim(),
    email: String(email || '').trim(),
    topic: String(topic || 'General Feedback').trim(),
    message: String(message || '').trim(),
    createdAt: new Date().toISOString(),
  };
  fallbackContactMessages.unshift(entry);
  if (isBaseConfigured()) {
    await saveAdminSetting(entry.id, JSON.stringify(entry), customFetch).catch(() => {});
  }
  return entry;
}

export async function getContactMessages(customFetch) {
  if (!isBaseConfigured()) {
    return [...fallbackContactMessages];
  }
  try {
    const rows = await fetchTableSnapshot('admin_settings', customFetch, { limit: 200 });
    const fromBase = rows
      .filter((r) => String(r.setting_key || '').startsWith('contact_msg_') && r.setting_value)
      .map((r) => {
        try {
          return JSON.parse(r.setting_value);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    const merged = new Map();
    [...fallbackContactMessages, ...fromBase].forEach((m) => {
      if (m?.id) merged.set(m.id, m);
    });
    return Array.from(merged.values()).sort(
      (a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '')
    );
  } catch {
    return [...fallbackContactMessages];
  }
}

export async function getSitemapEntities(type, customFetch) {
  if (type === 'pages') {
    const now = '2026-12-28T00:00:00Z';
    return [
      { path: '', updated_at: now },
      { path: 'channels', updated_at: now },
      { path: 'cast', updated_at: now },
      { path: 'lists', updated_at: now },
      { path: 'about', updated_at: now },
      { path: 'contact', updated_at: now },
      { path: 'privacy', updated_at: now },
      { path: 'terms', updated_at: now },
    ];
  }

  if (type === 'lists') {
    return CURATED_LISTS.map((l) => ({ slug: l.slug, updated_at: '2026-12-26T00:00:00Z' }));
  }

  if (type === 'guides') {
    const movies = await getAllMovies(200, customFetch);
    const urls = [];
    for (const m of movies) {
      const lastmod = m.updated_at || m.published_at || undefined;
      urls.push({ path: `movie/${m.slug}/lessons`, updated_at: lastmod });
      urls.push({ path: `movie/${m.slug}/meaning`, updated_at: lastmod });
      urls.push({ path: `movie/${m.slug}/related`, updated_at: lastmod });
      urls.push({ path: `movie/${m.slug}/crew`, updated_at: lastmod });
      for (const actor of (m.cast || []).slice(0, 4)) {
        urls.push({ path: `movie/${m.slug}/cast/${actor.slug}`, updated_at: lastmod });
      }
    }
    return urls;
  }

  if (!isBaseConfigured()) {
    if (type === 'channels') {
      return fallbackStore.channels
        .filter((c) => c.is_active)
        .map((c) => ({ slug: c.slug, updated_at: c.updated_at }));
    }
    if (type === 'movies') {
      return fallbackStore.movies.map((m) => ({ slug: m.slug, updated_at: m.updated_at }));
    }
    if (type === 'cast') {
      return fallbackStore.cast_members.map((cm) => ({
        slug: cm.slug,
        updated_at: '2026-12-26T00:00:00Z',
      }));
    }
    return [];
  }

  if (type === 'channels') {
    const channels = await fetchTableSnapshot('channels', customFetch, {
      orderColumn: 'name',
      ascending: true,
      limit: 200,
    });
    return channels
      .filter((c) => c.is_active !== false && c.is_active !== 'false')
      .map((c) => ({
        slug: c.slug,
        updated_at: c.updated_at,
      }));
  }
  if (type === 'movies') {
    const movies = await fetchTableSnapshot('movies', customFetch, {
      orderColumn: 'published_at',
      ascending: false,
      limit: 500,
    });
    return movies.map((m) => ({
      slug: m.slug,
      updated_at: m.updated_at || m.published_at,
    }));
  }
  if (type === 'cast') {
    const castMembers = await fetchTableSnapshot('cast_members', customFetch, {
      orderColumn: 'name',
      ascending: true,
      limit: 500,
    });
    return castMembers.map((cm) => ({
      slug: cm.slug,
    }));
  }
  return [];
}
