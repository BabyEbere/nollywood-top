// Base Function: public
// Endpoint: https://base.pookietech.com/fn/<project-slug>/public
// Handles: contact form submissions & session-deduplicated analytics hits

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
  return res.json();
}

export default async function handler(req, res, { env, fetch }) {
  try {
    const route = String(req.query?.route || '').replace(/^\/+|\/+$/g, '');

    if (route === 'contact' && req.method === 'POST') {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim();
      const topic = String(req.body?.topic || 'General Feedback').trim();
      const message = String(req.body?.message || '').trim();
      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
        return res.status(400).json({ error: 'Please complete all required contact fields.' });
      }
      const id = `contact_msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await baseQuery(fetch, env, {
        table: 'admin_settings',
        action: 'insert',
        key: id,
        data: {
          setting_key: id,
          setting_value: JSON.stringify({ id, name, email, topic, message, createdAt: new Date().toISOString() }),
          updated_at: new Date().toISOString(),
        },
      });
      return res.status(200).json({ ok: true, id });
    }

    if (route === 'analytics/hit' && req.method === 'POST') {
      const path = String(req.body?.path || '/').split('?')[0] || '/';
      const visitorId = String(req.body?.visitorId || '').trim() || `anon_${Date.now()}`;
      const referrer = String(req.body?.referrer || '');
      const countryCode = String(req.headers?.['cf-ipcountry'] || 'XX').toUpperCase();

      const existing = await baseQuery(fetch, env, {
        table: 'admin_settings',
        action: 'select',
        filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
        limit: 1,
      });

      const row = existing?.data?.[0];
      let store = { totalHumanViews: 0, totalBotCrawls: 0, visitors: {}, pages: {}, referrers: {}, bots: {}, countries: {} };
      if (row?.setting_value) {
        try { store = { ...store, ...JSON.parse(row.setting_value) }; } catch {}
      }

      const now = new Date().toISOString();
      store.totalHumanViews += 1;
      if (!store.pages[path]) store.pages[path] = { humanViews: 0, visitorIds: [], botCrawls: 0, referralViews: 0, referrers: {} };
      store.pages[path].humanViews += 1;
      if (!store.pages[path].visitorIds.includes(visitorId)) store.pages[path].visitorIds.push(visitorId);
      if (!store.visitors[visitorId]) store.visitors[visitorId] = { firstSeen: now, lastSeen: now, countryCode, views: 0 };
      store.visitors[visitorId].lastSeen = now;
      store.visitors[visitorId].views += 1;

      if (referrer) {
        try {
          const host = new URL(referrer).hostname.replace(/^www\./i, '').toLowerCase();
          if (host && host !== 'nollywood.top' && host !== 'localhost') {
            store.pages[path].referralViews += 1;
            store.pages[path].referrers[host] = (store.pages[path].referrers[host] || 0) + 1;
            if (!store.referrers[host]) store.referrers[host] = { visits: 0, visitorIds: [], topPages: {} };
            store.referrers[host].visits += 1;
            if (!store.referrers[host].visitorIds.includes(visitorId)) store.referrers[host].visitorIds.push(visitorId);
            store.referrers[host].topPages[path] = (store.referrers[host].topPages[path] || 0) + 1;
          }
        } catch {}
      }

      const payload = { setting_key: 'site_analytics_v1', setting_value: JSON.stringify(store), updated_at: now };
      if (row) {
        await baseQuery(fetch, env, {
          table: 'admin_settings',
          action: 'update',
          filters: [{ field: 'setting_key', op: 'eq', value: 'site_analytics_v1' }],
          data: payload,
        });
      } else {
        await baseQuery(fetch, env, { table: 'admin_settings', action: 'insert', key: 'site_analytics_v1', data: payload });
      }

      return res.status(200).json({ ok: true, kind: 'human' });
    }

    return res.status(404).json({ error: 'Unknown public route' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Public function error' });
  }
}
