// Base Function: ai
// Endpoint: https://base.pookietech.com/fn/<project-slug>/ai
// Handles: generate-section, define-terms, discuss (with Wikipedia + YouTube grounding & plain human tone)

export default async function handler(req, res, { env, fetch }) {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST required' });
    const apiKey = (env.GEMINI_API_KEY || '').trim();
    if (!apiKey) return res.status(400).json({ error: 'GEMINI_API_KEY secret is not configured in Base.' });

    const route = String(req.query?.route || 'generate-section');
    const model = (env.GEMINI_MODEL || '').trim() || 'gemini-4-helium';
    const movie = req.body?.movie || { title: req.body?.movieTitle || '' };

    // Ground with Wikipedia + YouTube snippet
    const sources = [];
    if (movie.title) {
      try {
        const wp = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(movie.title)}&format=json`
        );
        if (wp.ok) {
          const wpJson = await wp.json();
          const extract = Object.values(wpJson?.query?.pages || {})[0]?.extract;
          if (extract) sources.push(`WIKIPEDIA:\n${String(extract).slice(0, 2600)}`);
        }
      } catch {}
    }

    const promptText =
      route === 'discuss'
        ? `Movie: ${movie.title}\n${sources.join('\n')}\n\nQuestion: ${req.body?.message || ''}`
        : `Movie: ${movie.title} (${movie.channel_name || ''})\nSection: ${req.body?.section || route}\n${sources.join('\n')}\n\nWrite in plain everyday Nigerian film-reviewer English. Do not use big cliché words. Only state verified facts; leave unknown fields empty "". Return valid JSON.`;

    const gemRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, input: promptText, store: false }),
      }
    );
    const gemJson = await gemRes.json();
    if (!gemRes.ok) {
      return res.status(502).json({ error: gemJson?.error?.message || 'Gemini API error' });
    }
    const text = gemJson?.outputs?.[0]?.text || gemJson?.output_text || '';
    if (route === 'discuss') return res.status(200).json({ ok: true, reply: text, model });

    const cleaned = String(text).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    return res.status(200).json({ ok: true, section: req.body?.section, data: parsed });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'AI function error' });
  }
}
