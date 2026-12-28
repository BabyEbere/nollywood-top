async function selectTable(table: string, limit = 500): Promise<any[]> {
  const baseUrl = (process.env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
  const apiKey = (process.env.BASE_API_KEY || '').trim();
  if (!apiKey) return [];
  const res = await fetch(`${baseUrl}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ table, action: 'select', limit }),
  });
  const json: any = await res.json().catch(() => ({}));
  return Array.isArray(json?.data) ? json.data : [];
}

function escapeXml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export default async function handler(_req: any, res: any) {
  const siteUrl = (process.env.SITE_URL || 'https://nollywood.top').trim().replace(/\/+$/, '');
  const [movies, channels, cast] = await Promise.all([
    selectTable('movies', 500).catch(() => []),
    selectTable('channels', 100).catch(() => []),
    selectTable('cast_members', 500).catch(() => []),
  ]);

  const staticPaths = [
    '/',
    '/channels',
    '/cast',
    '/lists',
    '/lists/trending-this-week',
    '/lists/most-viewed',
    '/lists/essential-dramas',
    '/lists/multi-part-sagas',
    '/about',
    '/contact',
    '/privacy',
    '/terms',
    '/sitemap',
  ];

  const urls: Array<{ loc: string; lastmod?: string }> = staticPaths.map((p) => ({ loc: `${siteUrl}${p}` }));

  for (const ch of channels.filter((c) => c.is_active !== false && c.slug)) {
    urls.push({ loc: `${siteUrl}/channel/${encodeURIComponent(ch.slug)}`, lastmod: ch.updated_at || undefined });
  }
  for (const p of cast.filter((c) => c.slug)) {
    urls.push({ loc: `${siteUrl}/cast/${encodeURIComponent(p.slug)}`, lastmod: p.updated_at || undefined });
  }
  for (const m of movies.filter((mv) => mv.slug)) {
    const encoded = encodeURIComponent(m.slug);
    urls.push({ loc: `${siteUrl}/movie/${encoded}`, lastmod: m.updated_at || m.release_date || undefined });
    urls.push({ loc: `${siteUrl}/movie/${encoded}/lessons`, lastmod: m.updated_at || undefined });
    urls.push({ loc: `${siteUrl}/movie/${encoded}/meaning`, lastmod: m.updated_at || undefined });
    urls.push({ loc: `${siteUrl}/movie/${encoded}/crew`, lastmod: m.updated_at || undefined });
    urls.push({ loc: `${siteUrl}/movie/${encoded}/related`, lastmod: m.updated_at || undefined });
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => {
      const lm = u.lastmod ? `<lastmod>${escapeXml(String(u.lastmod).slice(0, 10))}</lastmod>` : '';
      return `  <url><loc>${escapeXml(u.loc)}</loc>${lm}</url>`;
    }),
    '</urlset>',
  ].join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=900');
  return res.status(200).send(xml);
}

