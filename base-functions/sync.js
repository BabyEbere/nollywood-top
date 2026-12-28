// Base Function: sync
// Endpoint: https://base.pookietech.com/fn/<project-slug>/sync
// Lightweight YouTube sync (Nov 1, 2026+, >=30 min) designed to fit Base Functions 4s/8s execution window.

async function baseQuery(fetchFn, env, payload) {
  const baseUrl = (env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
  const res = await fetchFn(`${baseUrl}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.BASE_API_KEY}` },
    body: JSON.stringify(payload),
  });
  return res.json();
}

function parseDuration(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(iso || ''));
  return m ? Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0) : 0;
}

export default async function handler(req, res, { env, fetch }) {
  try {
    const ytKey = (env.YOUTUBE_API_KEY || '').trim();
    if (!ytKey) return res.status(400).json({ error: 'YOUTUBE_API_KEY is not configured in Base.' });

    const dryRun = req.query?.route === 'dry-run';
    const sinceMs = Date.parse(env.YOUTUBE_SYNC_SINCE || '2026-11-01T00:00:00Z');
    const chData = await baseQuery(fetch, env, { table: 'channels', action: 'select', limit: 20 });
    const channels = (chData?.data || []).filter((c) => c.is_active !== false);

    let itemsImported = 0;
    for (const ch of channels.slice(0, 4)) {
      if (!ch.handle && !ch.youtube_channel_id) continue;
      const q = ch.youtube_channel_id
        ? `id=${encodeURIComponent(ch.youtube_channel_id)}`
        : `forHandle=${encodeURIComponent(ch.handle.replace(/^@/, ''))}`;
      const cRes = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=contentDetails&${q}&key=${ytKey}`);
      const cJson = await cRes.json();
      const uploads = cJson?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploads) continue;

      const pRes = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${uploads}&maxResults=10&key=${ytKey}`
      );
      const pJson = await pRes.json();
      const ids = (pJson?.items || []).map((i) => i.contentDetails?.videoId).filter(Boolean);
      if (!ids.length) continue;

      const vRes = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${ids.join(',')}&key=${ytKey}`
      );
      const vJson = await vRes.json();
      for (const v of vJson?.items || []) {
        const dur = parseDuration(v.contentDetails?.duration);
        const pubMs = Date.parse(v.snippet?.publishedAt || '');
        if (dur < 1800 || Number.isNaN(pubMs) || pubMs < sinceMs) continue;
        if (!dryRun) {
          const slug = `${String(v.snippet?.title || 'movie').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}-${v.id.toLowerCase()}`;
          await baseQuery(fetch, env, {
            table: 'movies',
            action: 'upsert',
            key: v.id,
            data: {
              youtube_video_id: v.id,
              channel_id: ch.id,
              slug,
              title: v.snippet?.title || 'Untitled',
              release_date: String(v.snippet?.publishedAt || '').slice(0, 10),
              duration_seconds: dur,
              thumbnail_url: v.snippet?.thumbnails?.high?.url || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
              views_snapshot: Number(v.statistics?.viewCount || 0),
              published_at: v.snippet?.publishedAt || null,
            },
          });
        }
        itemsImported += 1;
      }
    }

    return res.status(200).json({ ok: true, dryRun, itemsImported, channelsChecked: channels.length });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Sync function error' });
  }
}
