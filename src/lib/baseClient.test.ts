import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_TABLE_SCHEMAS,
  initBaseTables,
  upsertChannel,
  upsertMoviePreserveEditorial,
} from './baseClient.js';

function createMockBaseFetch(handlers: Array<(body: Record<string, unknown>, init: RequestInit) => unknown>) {
  const calls: Array<{ url: string; auth: string; body: Record<string, unknown> }> = [];
  const mockFetch = async (url: string | URL | Request, init: RequestInit = {}) => {
    const body = JSON.parse(String(init.body || '{}'));
    const headers = (init.headers || {}) as Record<string, string>;
    calls.push({
      url: String(url),
      auth: headers.Authorization || headers.authorization || '',
      body,
    });
    const handler = handlers.shift();
    const responsePayload = handler ? handler(body, init) : { data: [], error: null };
    return new Response(JSON.stringify(responsePayload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return { mockFetch, calls };
}

test('initBaseTables uses base-pookietech create_table actions with Bearer pkdb_sec_* auth', async () => {
  const prevKey = process.env.BASE_API_KEY;
  process.env.BASE_API_KEY = 'pkdb_sec_test_key_123456';

  try {
    const { mockFetch, calls } = createMockBaseFetch([
      // tables.list() -> returns one already existing table ("channels")
      () => ({ data: [{ name: 'channels' }], error: null }),
      // create_table for remaining 4 tables
      () => ({ data: { name: 'movies' }, error: null }),
      () => ({ data: { name: 'cast_members' }, error: null }),
      () => ({ data: { name: 'movie_cast' }, error: null }),
      () => ({ data: { name: 'sync_runs' }, error: null }),
    ]);

    const result = await initBaseTables(mockFetch);
    assert.equal(result.mode, 'base_live');
    assert.equal(result.tables.length, BASE_TABLE_SCHEMAS.length);
    assert.equal(result.tables[0].status, 'already_exists');
    assert.equal(result.tables[1].status, 'created');

    assert.equal(calls.length, 5);
    assert.equal(calls[0].url, 'https://base.pookietech.com/query');
    assert.equal(calls[0].auth, 'Bearer pkdb_sec_test_key_123456');
    assert.equal(calls[0].body.action, 'tables');
    assert.equal(calls[1].body.action, 'create_table');
    assert.equal(calls[1].body.table, 'movies');
    assert.ok(Array.isArray(calls[1].body.columns));
  } finally {
    if (prevKey === undefined) delete process.env.BASE_API_KEY;
    else process.env.BASE_API_KEY = prevKey;
  }
});

test('upsertMoviePreserveEditorial sends filtered update preserving editorial_locked fields via SDK', async () => {
  const prevKey = process.env.BASE_API_KEY;
  process.env.BASE_API_KEY = 'pkdb_sec_test_key_123456';

  try {
    const { mockFetch, calls } = createMockBaseFetch([
      // 1. select existing movie by youtube_video_id
      () => ({
        data: [
          {
            id: 'mov_1',
            youtube_video_id: 'dQw4w9WgXcQ',
            slug: 'lanterns-over-victoria-island',
            title: 'Curated Title',
            synopsis: 'Manually edited synopsis.',
            ending_explained: 'Manually edited ending.',
            part_info: 'Full Feature',
            editorial_locked: true,
          },
        ],
        error: null,
      }),
      // 2. filtered update response
      () => ({ data: [{ id: 'mov_1' }], error: null }),
    ]);

    const res = await upsertMoviePreserveEditorial(
      {
        youtube_video_id: 'dQw4w9WgXcQ',
        channel_id: 'ch_1',
        slug: 'raw-youtube-slug',
        title: 'RAW ALL CAPS YOUTUBE TITLE',
        synopsis: 'Raw auto-imported description.',
        ending_explained: 'Auto placeholder.',
        duration_seconds: 6500,
        views_snapshot: 3100000,
        thumbnail_url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
      },
      mockFetch
    );

    assert.equal(res.editorial_locked, true);
    assert.equal(calls.length, 2);
    assert.equal(calls[0].body.action, 'select');
    assert.equal(calls[1].body.action, 'update');
    assert.deepEqual(calls[1].body.filters, [
      { field: 'youtube_video_id', op: 'eq', value: 'dQw4w9WgXcQ' },
    ]);
    const updatedData = calls[1].body.data as Record<string, unknown>;
    assert.equal(updatedData.title, 'Curated Title');
    assert.equal(updatedData.synopsis, 'Manually edited synopsis.');
    assert.equal(updatedData.ending_explained, 'Manually edited ending.');
    assert.equal(updatedData.views_snapshot, 3100000);
  } finally {
    if (prevKey === undefined) delete process.env.BASE_API_KEY;
    else process.env.BASE_API_KEY = prevKey;
  }
});

test('upsertChannel inserts new channel keyed on slug when missing', async () => {
  const prevKey = process.env.BASE_API_KEY;
  process.env.BASE_API_KEY = 'pkdb_sec_test_key_123456';

  try {
    const { mockFetch, calls } = createMockBaseFetch([
      () => ({ data: [], error: null }),
      () => ({ data: { id: 'ch_1', slug: 'ruth-kadiri-tv', name: 'Ruth Kadiri TV' }, error: null }),
    ]);

    const created = await upsertChannel(
      {
        slug: 'ruth-kadiri-tv',
        name: 'Ruth Kadiri TV',
        handle: '@RuthKadiri247',
        description: 'Unofficial fan guide.',
      },
      mockFetch
    );

    assert.equal(created.slug, 'ruth-kadiri-tv');
    assert.equal(calls[1].body.action, 'insert');
    assert.equal(calls[1].body.key, 'ruth-kadiri-tv');
  } finally {
    if (prevKey === undefined) delete process.env.BASE_API_KEY;
    else process.env.BASE_API_KEY = prevKey;
  }
});
