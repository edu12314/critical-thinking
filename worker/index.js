/* ct-reviews — stores site reviews as JSON files in the GitHub repo.
   Secrets to set in the Worker dashboard:
     GH_TOKEN  a fine-grained token with Contents: Read and write on the repo only
     REPO      edu12314/critical-thinking
   Optional: BRANCH (default main), ALLOW_ORIGIN (default *) */
export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOW_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };
    const json = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

    const branch = env.BRANCH || 'main';
    const api = `https://api.github.com/repos/${env.REPO}/contents/reviews`;
    const gh = {
      Authorization: `Bearer ${env.GH_TOKEN}`,
      'User-Agent': 'ct-reviews',
      Accept: 'application/vnd.github+json'
    };

    if (req.method === 'GET') {
      const r = await fetch(`${api}?ref=${branch}`, { headers: gh });
      if (r.status === 404) return json([]);
      if (!r.ok) return json({ error: 'github ' + r.status }, 502);
      const list = await r.json();
      const files = (Array.isArray(list) ? list : []).filter(f => f.name.endsWith('.json')).slice(-400);
      const out = await Promise.all(files.map(async f => {
        const c = await fetch(f.url, { headers: gh });
        if (!c.ok) return null;
        try {
          const j = await c.json();
          const bin = atob((j.content || '').replace(/\s/g, ''));
          const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
          return JSON.parse(new TextDecoder().decode(bytes));
        } catch (e) { return null; }
      }));
      return json(out.filter(Boolean));
    }

    if (req.method === 'POST') {
      let b;
      try { b = await req.json(); } catch (e) { return json({ ok: false, error: 'json' }, 400); }
      const name = String(b.name || '').trim().slice(0, 24);
      if (name.length < 2) return json({ ok: false, error: 'name' }, 400);

      const rec = {
        name,
        stars: Math.max(0, Math.min(5, parseInt(b.stars, 10) || 0)),
        text: String(b.text || '').trim().slice(0, 500),
        av: (typeof b.av === 'number' && b.av >= -1 && b.av < 6) ? b.av : -1,
        at: Date.now()
      };
      const id = `${rec.at}-${Math.random().toString(36).slice(2, 8)}`;
      const bytes = new TextEncoder().encode(JSON.stringify(rec, null, 2));
      let bin = '';
      for (const byte of bytes) bin += String.fromCharCode(byte);
      const content = btoa(bin);

      const put = await fetch(`${api}/${id}.json`, {
        method: 'PUT',
        headers: { ...gh, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: `review from ${name}`, content, branch })
      });
      if (!put.ok) return json({ ok: false, error: 'github ' + put.status }, 502);
      return json({ ok: true, id });
    }

    return new Response('method not allowed', { status: 405, headers: cors });
  }
};
