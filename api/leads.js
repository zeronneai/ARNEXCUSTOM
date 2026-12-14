// Quote requests store for the ARNEX demo portal.
// Uses Upstash Redis (Vercel Marketplace) when its env vars exist; otherwise
// keeps leads in this function's memory, which only lasts while it is warm.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'arnex:leads';
const mem = globalThis.__arnexLeads || (globalThis.__arnexLeads = new Map());

const redis = async (...cmd) => {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd)
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return (await r.json()).result;
};

const store = {
  persistent: Boolean(URL_ && TOKEN),
  async all() {
    if (!this.persistent) return [...mem.values()];
    const flat = (await redis('HGETALL', KEY)) || [];
    const out = [];
    for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch (e) {} }
    return out;
  },
  async get(id) {
    if (!this.persistent) return mem.get(id) || null;
    const v = await redis('HGET', KEY, id);
    return v ? JSON.parse(v) : null;
  },
  async put(lead) {
    if (!this.persistent) { mem.set(lead.id, lead); return; }
    await redis('HSET', KEY, lead.id, JSON.stringify(lead));
  }
};

const STR = (v, n = 200) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const STATUSES = ['new', 'contacted', 'quoted', 'won', 'lost'];

const clean = (b, req) => {
  const s = b.source || {};
  const c = b.config || {};
  return {
    id: `L${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    status: 'new',
    name: STR(b.name, 120),
    phone: STR(b.phone, 40),
    email: STR(b.email, 160),
    location: STR(b.location, 120),
    stalls: Math.max(0, Math.min(999, parseInt(b.stalls, 10) || 0)),
    type: STR(b.type, 60),
    door: STR(b.door, 30),
    timeline: STR(b.timeline, 60),
    stage: STR(b.stage, 60),
    details: STR(b.details, 2000),
    config: { w: STR(String(c.w || ''), 4), door: STR(c.door, 10), finish: STR(c.finish, 12), feed: STR(c.feed, 4), touched: Boolean(c.touched) },
    source: {
      cta: STR(s.cta, 60),
      section: STR(s.section, 60),
      page: STR(s.page, 300),
      landing: STR(s.landing, 300),
      referrer: STR(s.referrer, 300),
      utm_source: STR(s.utm_source, 80),
      utm_medium: STR(s.utm_medium, 80),
      utm_campaign: STR(s.utm_campaign, 120),
      device: STR(s.device, 20),
      channel: STR(s.channel, 40)
    },
    geo: {
      city: STR(decodeURIComponent(req.headers['x-vercel-ip-city'] || ''), 80),
      region: STR(req.headers['x-vercel-ip-country-region'] || '', 20),
      country: STR(req.headers['x-vercel-ip-country'] || '', 4)
    },
    notes: ''
  };
};

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  try {
    if (req.method === 'GET') {
      const leads = (await store.all()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return res.status(200).json({ persistent: store.persistent, leads });
    }
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if (req.method === 'POST') {
      if (body.website) return res.status(200).json({ ok: true }); // honeypot
      const lead = clean(body, req);
      if (!lead.name || !(lead.phone || lead.email)) return res.status(400).json({ error: 'Name and a phone or email are required.' });
      await store.put(lead);
      return res.status(201).json({ ok: true, id: lead.id, persistent: store.persistent });
    }
    if (req.method === 'PATCH') {
      const lead = await store.get(STR(body.id, 40));
      if (!lead) return res.status(404).json({ error: 'Not found' });
      if (STATUSES.includes(body.status)) lead.status = body.status;
      if (typeof body.notes === 'string') lead.notes = STR(body.notes, 2000);
      await store.put(lead);
      return res.status(200).json({ ok: true, lead });
    }
    res.setHeader('Allow', 'GET, POST, PATCH');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: 'Server error' });
  }
};
