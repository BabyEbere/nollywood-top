// Base Function: catalog
// Endpoint: https://base.pookietech.com/fn/<project-slug>/catalog
// Handles: home, channels, channels/:slug, movies, movies/:slug, cast, cast/:slug, lists, lists/:slug, search, ad-config

async function baseQuery(fetchFn, env, payload) {
  const baseUrl = (env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
  const res = await fetchFn(`${baseUrl}/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.BASE_API_KEY}`,
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok || json.error) {
    throw new Error(json?.error?.message || `Base query error (${res.status})`);
  }
  return json.data || [];
}

function hydrateMovie(movie, channelMap, castLinks, castMap) {
  const ch = channelMap.get(String(movie.channel_id)) || {};
  let pseo = {};
  try {
    pseo = movie.pseo_json ? JSON.parse(movie.pseo_json) : {};
  } catch {
    pseo = {};
  }
  const credits = castLinks
    .filter((mc) => String(mc.movie_id) === String(movie.id))
    .sort((a, b) => Number(a.credit_order || 1) - Number(b.credit_order || 1))
    .map((mc) => {
      const person = castMap.get(String(mc.cast_member_id)) || {};
      return {
        id: person.id || mc.cast_member_id,
        slug: person.slug || '',
        name: person.name || '',
        avatar_url: person.avatar_url || '',
        character_name: mc.character_name || 'Credited Cast',
        credit_order: mc.credit_order || 1,
      };
    })
    .filter((c) => c.slug);

  return {
    ...movie,
    channel_name: ch.name || 'Nollywood Channel',
    channel_slug: ch.slug || '',
    channel_handle: ch.handle || '',
    youtube_channel_id: ch.youtube_channel_id || '',
    cast: credits,
    pseo,
  };
}

export default async function handler(req, res, { env, fetch }) {
  try {
    const route = String(req.query?.route || 'home').replace(/^\/+|\/+$/g, '');

    if (route === 'ad-config') {
      return res.status(200).json({
        slots: {
          inPagePush: { key: 'inPagePush', label: 'In-Page Push', enabled: env.AD_IN_PAGE_PUSH === 'true', zoneId: env.MONETAG_IN_PAGE_ZONE || '' },
          vignette: { key: 'vignette', label: 'Vignette Banner', enabled: env.AD_VIGNETTE === 'true', zoneId: env.MONETAG_VIGNETTE_ZONE || '' },
          pushNotifications: { key: 'pushNotifications', label: 'Push Notifications', enabled: env.AD_PUSH_NOTIFICATIONS === 'true', zoneId: env.MONETAG_PUSH_ZONE || '' },
          popunder: { key: 'popunder', label: 'Popunder', enabled: false, zoneId: '' },
          smartLink: { key: 'smartLink', label: 'SmartLink', enabled: false, zoneId: '' },
        },
      });
    }

    const [channels, moviesRaw, castMembers, movieCast] = await Promise.all([
      baseQuery(fetch, env, { table: 'channels', action: 'select', limit: 100 }),
      baseQuery(fetch, env, { table: 'movies', action: 'select', limit: 250, order: { column: 'published_at', ascending: false } }),
      baseQuery(fetch, env, { table: 'cast_members', action: 'select', limit: 500 }),
      baseQuery(fetch, env, { table: 'movie_cast', action: 'select', limit: 1000 }),
    ]);

    const activeChannels = channels.filter((c) => c.is_active !== false);
    const channelMap = new Map(activeChannels.map((c) => [String(c.id), c]));
    const castMap = new Map(castMembers.map((c) => [String(c.id), c]));
    const movies = moviesRaw.map((m) => hydrateMovie(m, channelMap, movieCast, castMap));

    const lists = [
      { slug: 'trending-this-week', title: 'Trending Nollywood Releases', subtitle: 'Recent official YouTube premieres across our active channel hubs.', criteria: 'recent' },
      { slug: 'most-viewed', title: 'Most-Viewed YouTube Features', subtitle: 'Full-length Nollywood releases ranked by YouTube view snapshots.', criteria: 'views' },
      { slug: 'essential-dramas', title: 'Essential Lagos & Family Dramas', subtitle: 'Editorial picks with cast tables, plot breakdowns, and ending analyses.', criteria: 'editorial' },
      { slug: 'multi-part-sagas', title: 'Multi-Part Sagas & Complete Editions', subtitle: 'Extended two-part family epics and complete editions.', criteria: 'multipart' },
    ];

    if (route === 'home') {
      return res.status(200).json({
        leadMovie: movies[0] || null,
        secondaryFeatures: movies.slice(1, 4),
        recentMovies: movies.slice(4, 10),
        channels: activeChannels.map((c) => ({ ...c, movie_count: movies.filter((m) => m.channel_slug === c.slug).length })),
        featuredCast: castMembers.slice(0, 6),
        lists,
        totals: { channels: activeChannels.length, movies: movies.length, cast: castMembers.length },
      });
    }

    if (route === 'channels') {
      return res.status(200).json({
        channels: activeChannels.map((c) => ({ ...c, movie_count: movies.filter((m) => m.channel_slug === c.slug).length })),
      });
    }

    if (route.startsWith('channels/')) {
      const slug = decodeURIComponent(route.slice('channels/'.length));
      const channel = activeChannels.find((c) => c.slug === slug);
      if (!channel) return res.status(404).json({ error: 'Channel hub not found' });
      return res.status(200).json({ channel: { ...channel, movies: movies.filter((m) => m.channel_slug === slug) } });
    }

    if (route === 'movies') return res.status(200).json({ movies });

    if (route.startsWith('movies/')) {
      const slug = decodeURIComponent(route.slice('movies/'.length));
      const movie = movies.find((m) => m.slug === slug);
      if (!movie) return res.status(404).json({ error: 'Movie guide not found' });
      const related = movies.filter((m) => m.slug !== slug).slice(0, 4);
      return res.status(200).json({ movie: { ...movie, related } });
    }

    if (route === 'cast') {
      return res.status(200).json({
        cast: castMembers.map((p) => ({
          ...p,
          credit_count: movieCast.filter((mc) => String(mc.cast_member_id) === String(p.id)).length,
        })),
      });
    }

    if (route.startsWith('cast/')) {
      const slug = decodeURIComponent(route.slice('cast/'.length));
      const person = castMembers.find((p) => p.slug === slug);
      if (!person) return res.status(404).json({ error: 'Cast member not found' });
      const credits = movieCast
        .filter((mc) => String(mc.cast_member_id) === String(person.id))
        .map((mc) => {
          const m = movies.find((mv) => String(mv.id) === String(mc.movie_id));
          return m ? { ...m, character_name: mc.character_name, credit_order: mc.credit_order } : null;
        })
        .filter(Boolean);
      return res.status(200).json({ person: { ...person, credits } });
    }

    if (route === 'lists') return res.status(200).json({ lists });

    if (route.startsWith('lists/')) {
      const slug = decodeURIComponent(route.slice('lists/'.length));
      const list = lists.find((l) => l.slug === slug);
      if (!list) return res.status(404).json({ error: 'Curated list not found' });
      const sorted =
        list.criteria === 'views'
          ? [...movies].sort((a, b) => Number(b.views_snapshot || 0) - Number(a.views_snapshot || 0))
          : movies;
      return res.status(200).json({ list: { ...list, movies: sorted.slice(0, 12) } });
    }

    if (route === 'search') {
      const q = String(req.query?.q || '').trim().toLowerCase();
      const ch = String(req.query?.channel || '').trim();
      const results = movies.filter((m) => {
        if (ch && m.channel_slug !== ch) return false;
        if (!q) return true;
        return m.title.toLowerCase().includes(q) || m.synopsis.toLowerCase().includes(q);
      });
      return res.status(200).json({ query: q, channel: ch, indexable: Boolean(q && results.length > 0), results });
    }

    return res.status(404).json({ error: 'Unknown catalog route' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Catalog function error' });
  }
}
