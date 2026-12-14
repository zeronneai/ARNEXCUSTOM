(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STATUSES = [
    ['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['won', 'Won'], ['lost', 'Lost']
  ];
  const FIN = { black: ['#1d1f22', 'Black powder coat'], navy: ['#182D46', 'ARNEX navy'], green: ['#2f4a3a', 'Hunter green'], galv: ['#8d949b', 'Galvanized'] };

  /* -------- Sample leads (clearly flagged) -------- */
  const ago = (d, h = 0, m = 0) => new Date(Date.now() - ((d * 24 + h) * 60 + m) * 60000).toISOString();
  const SAMPLES = [
    { id: 's1', createdAt: ago(0, 0, 38), status: 'new', name: 'Megan Thorson', phone: '515-555-0142', email: 'megan.t@example.com', location: 'Ames, IA', stalls: 8, type: 'New barn', door: 'Sliding', timeline: '1 to 3 months', stage: 'Barn is under construction', details: 'Building a 40x72 barn with a 12 ft aisle. Want 8 stalls, 4 on each side, sliding doors with feed doors. Two of them for big warmbloods.', config: { w: '12', door: 'slide', finish: 'black', feed: 'on', touched: true }, source: { channel: 'Organic search', referrer: 'https://www.google.com/', landing: '/', cta: 'Configurator: Start with a sketch', section: 'stalls', device: 'Mobile' }, geo: { city: 'Ames', region: 'IA', country: 'US' } },
    { id: 's2', createdAt: ago(0, 5, 12), status: 'new', name: 'Dale Kruse', phone: '402-555-0188', email: '', location: 'Columbus, NE', stalls: 4, type: 'Replacing old stalls', door: 'Swing', timeline: 'As soon as possible', stage: 'Barn is finished', details: 'Old wood stalls are chewed up. Need 4 fronts to fit existing openings, about 11 ft 6 in.', config: { w: '12', door: 'swing', finish: 'galv', feed: 'off', touched: true }, source: { channel: 'Paid ads', utm_source: 'facebook', utm_medium: 'paid_social', utm_campaign: 'stall_fronts_winter', landing: '/?utm_source=facebook&utm_medium=paid_social&utm_campaign=stall_fronts_winter', cta: 'Hero: Plan your stalls', section: 'top', device: 'Mobile' }, geo: { city: 'Columbus', region: 'NE', country: 'US' } },
    { id: 's3', createdAt: ago(1, 3), status: 'contacted', name: 'Rachel Ostrander', phone: '319-555-0110', email: 'rachel@example.com', location: 'Cedar Falls, IA', stalls: 12, type: 'New barn', door: 'Sliding', timeline: '3 to 6 months', stage: 'Barn is designed', details: 'Boarding facility. Plans attached by email. Interested in navy powder coat to match the trim.', config: { w: '12', door: 'slide', finish: 'navy', feed: 'on', touched: true }, source: { channel: 'Referral', referrer: 'https://www.horseforum.com/', landing: '/', cta: 'Floating button', section: 'floating', device: 'Desktop' }, geo: { city: 'Cedar Falls', region: 'IA', country: 'US' } },
    { id: 's4', createdAt: ago(2, 6), status: 'quoted', name: 'Tom Vandermeer', phone: '712-555-0167', email: 'tvdm@example.com', location: 'Sioux Center, IA', stalls: 6, type: 'Livestock penning', door: 'Not sure', timeline: '1 to 3 months', stage: 'Barn is finished', details: 'Cattle show barn, need pens and two horse stalls on the end.', config: { w: '10', door: 'slide', finish: 'black', feed: 'off', touched: false }, source: { channel: 'Direct', landing: '/', cta: 'Closing: Plan your stalls', section: 'closing', device: 'Desktop' }, geo: { city: 'Sioux Center', region: 'IA', country: 'US' } },
    { id: 's5', createdAt: ago(4, 2), status: 'won', name: 'Kelsey Brandt', phone: '563-555-0193', email: 'kbrandt@example.com', location: 'Decorah, IA', stalls: 5, type: 'Existing barn', door: 'Sliding', timeline: 'As soon as possible', stage: 'Barn is finished', details: 'Converting a machine shed into a 5-stall barn.', config: { w: '12', door: 'slide', finish: 'green', feed: 'on', touched: true }, source: { channel: 'Organic search', referrer: 'https://www.bing.com/', landing: '/', cta: 'Iowa band: Get a quote', section: 'iowa', device: 'Tablet' }, geo: { city: 'Decorah', region: 'IA', country: 'US' } },
    { id: 's6', createdAt: ago(6, 1), status: 'contacted', name: 'Luis Herrera', phone: '608-555-0121', email: 'lherrera@example.com', location: 'Janesville, WI', stalls: 10, type: 'New barn', door: 'Sliding', timeline: '3 to 6 months', stage: 'Idea / early planning', details: 'Early planning, want a ballpark for 10 stalls with delivery to Wisconsin.', config: { w: '12', door: 'slide', finish: 'black', feed: 'on', touched: false }, source: { channel: 'Social', referrer: 'https://www.instagram.com/', landing: '/', cta: 'Hero: Plan your stalls', section: 'top', device: 'Mobile' }, geo: { city: 'Janesville', region: 'WI', country: 'US' } },
    { id: 's7', createdAt: ago(9, 4), status: 'lost', name: 'Brenda Collier', phone: '', email: 'bcollier@example.com', location: 'Joplin, MO', stalls: 2, type: 'Existing barn', door: 'Swing', timeline: 'Just planning', stage: 'Barn is finished', details: 'Just two stalls for retired horses.', config: { w: '10', door: 'swing', finish: 'black', feed: 'off', touched: true }, source: { channel: 'Organic search', referrer: 'https://www.google.com/', landing: '/', cta: 'Floating button', section: 'floating', device: 'Desktop' }, geo: { city: 'Joplin', region: 'MO', country: 'US' } }
  ].map(l => ({ ...l, sample: true }));

  /* -------- State -------- */
  let leads = [];
  let persistent = false;
  let filter = { status: 'all', channel: '', q: '' };
  let current = null;
  const emptyHTML = document.querySelector('#detail').innerHTML;
  const closeDetail = () => { current = null; const d = $('#detail'); d.classList.remove('open'); d.innerHTML = emptyHTML; render(); };
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const overrides = read('arnex-lead-overrides', {});

  const load = async () => {
    let server = [];
    try {
      const r = await fetch('/api/leads', { cache: 'no-store' });
      if (r.ok) { const j = await r.json(); server = j.leads || []; persistent = !!j.persistent; }
    } catch (e) {}
    const ids = new Set(server.map(l => l.id));
    const local = read('arnex-leads', []).filter(l => !ids.has(l.id));
    const showSamples = $('#showSamples').checked;
    leads = [...server, ...local, ...(showSamples ? SAMPLES : [])]
      .map(l => ({ ...l, ...(overrides[l.id] || {}) }))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const note = $('#storeNote');
    note.hidden = persistent;
    note.textContent = 'Demo storage: new requests show up here, but without a database they are only kept for a short time. Connect Upstash Redis in the Vercel project (Storage tab) to keep them for good.';
    render();
  };

  /* -------- Helpers -------- */
  const when = iso => {
    const d = new Date(iso), m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m} min ago`;
    if (m < 1440) return `${Math.round(m / 60)} h ago`;
    if (m < 10080) return `${Math.round(m / 1440)} d ago`;
    return d.toLocaleDateString();
  };
  const channelOf = l => (l.source && l.source.channel) || 'Direct';
  const statusColor = s => `var(--s-${s || 'new'})`;
  const doorLabel = d => d === 'slide' ? 'Sliding' : d === 'swing' ? 'Swing' : d;

  const miniStall = c => {
    const col = (FIN[c.finish] || FIN.black)[0];
    const slide = c.door !== 'swing';
    return `<svg viewBox="0 0 240 140" aria-hidden="true">
      ${slide ? `<rect x="14" y="10" width="212" height="5" rx="2" fill="${col}"/>` : ''}
      <g fill="none" stroke="${col}">
        <rect x="20" y="20" width="200" height="110" stroke-width="5"/>
        <line x1="20" y1="72" x2="220" y2="72" stroke-width="4"/>
        <line x1="128" y1="20" x2="128" y2="130" stroke-width="4"/>
        ${Array.from({ length: 16 }, (_, i) => `<line x1="${28 + i * 12}" y1="22" x2="${28 + i * 12}" y2="70" stroke-width="1.6" opacity=".7"/>`).join('')}
        ${c.feed === 'on' ? `<rect x="140" y="30" width="36" height="34" stroke-width="3"/>` : ''}
      </g>
      <rect x="23" y="75" width="194" height="52" fill="#c89c6d"/>
      <line x1="128" y1="72" x2="128" y2="130" stroke="${col}" stroke-width="4"/>
    </svg>`;
  };

  /* -------- Render -------- */
  const visible = () => leads.filter(l =>
    (filter.status === 'all' || (l.status || 'new') === filter.status) &&
    (!filter.channel || channelOf(l) === filter.channel) &&
    (!filter.q || [l.name, l.location, l.details, l.email, l.phone, l.type].join(' ').toLowerCase().includes(filter.q))
  );

  const render = () => {
    // KPIs
    const week = Date.now() - 7 * 864e5;
    const byCh = {};
    leads.forEach(l => { byCh[channelOf(l)] = (byCh[channelOf(l)] || 0) + 1; });
    const chs = Object.entries(byCh).sort((a, b) => b[1] - a[1]);
    $('#kNew').textContent = leads.filter(l => (l.status || 'new') === 'new').length;
    $('#kWeek').textContent = leads.filter(l => new Date(l.createdAt) > week).length;
    $('#kStalls').textContent = leads.reduce((s, l) => s + (Number(l.stalls) || 0), 0);
    $('#kTop').textContent = chs[0] ? chs[0][0] : '–';
    const max = chs[0] ? chs[0][1] : 1;
    $('#chBars').innerHTML = chs.map(([c, n]) => `<div class="bar"><span>${esc(c)}</span><i><em style="width:${(n / max) * 100}%"></em></i><b>${n}</b></div>`).join('') || '<p class="sub">No requests yet.</p>';

    // channel filter options
    const sel = $('#fChannel');
    const keep = sel.value;
    sel.innerHTML = '<option value="">All channels</option>' + chs.map(([c]) => `<option${c === keep ? ' selected' : ''}>${esc(c)}</option>`).join('');

    // tabs
    const count = s => s === 'all' ? leads.length : leads.filter(l => (l.status || 'new') === s).length;
    $('#tabs').innerHTML = [['all', 'All'], ...STATUSES].map(([k, t]) =>
      `<button type="button" role="tab" data-s="${k}" aria-selected="${filter.status === k}">${t}<b>${count(k)}</b></button>`).join('');

    // list
    const v = visible();
    $('#empty').hidden = v.length > 0;
    $('#list').innerHTML = v.map(l => `
      <li><button class="lead" type="button" data-id="${esc(l.id)}" aria-current="${current === l.id}">
        <span class="lead-name"><span class="dot" style="background:${statusColor(l.status)}"></span>${esc(l.name || 'No name')}${l.sample ? ' <span class="tag sample">Sample</span>' : ''}</span>
        <span class="lead-time">${when(l.createdAt)}</span>
        <span class="lead-meta"><span>${esc(l.location || (l.geo && l.geo.city) || 'Location not given')}</span><span>${l.stalls ? esc(l.stalls) + ' stalls' : 'Stalls not given'}</span><span class="tag">${esc(channelOf(l))}</span></span>
      </button></li>`).join('');

    if (current) renderDetail(leads.find(l => l.id === current));
  };

  const renderDetail = l => {
    const el = $('#detail');
    if (!l) { el.classList.remove('open'); return; }
    const s = l.source || {}, g = l.geo || {}, c = l.config || {};
    const src = [
      ['Channel', channelOf(l)],
      ['Button they clicked', s.cta || '–'],
      ['Came from', s.referrer ? s.referrer.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : 'Typed the address or a bookmark'],
      ['Landing page', s.landing || '/'],
      ['Campaign', [s.utm_source, s.utm_medium, s.utm_campaign].filter(Boolean).join(' / ') || '–'],
      ['Device', s.device || '–'],
      ['Detected location', [g.city, g.region, g.country].filter(Boolean).join(', ') || '–'],
      ['Received', new Date(l.createdAt).toLocaleString()]
    ];
    el.innerHTML = `
      <div class="d-head">
        <div class="d-top">
          <div>
            <h2>${esc(l.name || 'No name')}</h2>
            <p class="d-when">${esc(l.location || 'Location not given')} · ${when(l.createdAt)}${l.sample ? ' · sample lead' : ''}</p>
          </div>
          <button class="d-close" type="button" aria-label="Close">&times;</button>
        </div>
        <div class="d-contact">
          ${l.phone ? `<a class="call" href="tel:${esc(l.phone.replace(/[^\d+]/g, ''))}">Call ${esc(l.phone)}</a>` : ''}
          ${l.email ? `<a href="mailto:${esc(l.email)}?subject=${encodeURIComponent('Your ARNEX stall quote')}">${esc(l.email)}</a>` : ''}
        </div>
        <div class="d-status" role="group" aria-label="Lead status">
          ${STATUSES.map(([k, t]) => `<button type="button" data-status="${k}" aria-pressed="${(l.status || 'new') === k}" style="color:${statusColor(k)}"><span class="dot" style="background:${statusColor(k)}"></span><span style="color:var(--ink)">${t}</span></button>`).join('')}
        </div>
      </div>
      <div class="d-body">
        <div class="d-sec">
          <h3>What they want</h3>
          <div class="d-want">
            <div><span>Stalls</span><b>${esc(l.stalls || '–')}</b></div>
            <div><span>Project</span><b>${esc(l.type || '–')}</b></div>
            <div><span>Door</span><b>${esc(l.door || '–')}</b></div>
            <div><span>Timeline</span><b>${esc(l.timeline || '–')}</b></div>
            <div><span>Stage</span><b>${esc(l.stage || '–')}</b></div>
            <div><span>Location</span><b>${esc(l.location || '–')}</b></div>
          </div>
          ${l.details ? `<p class="d-msg">${esc(l.details)}</p>` : ''}
          ${c.touched ? `<div class="cfg">${miniStall(c)}<div><b>Built it in the configurator</b><br>${esc(c.w)}' front, ${esc(doorLabel(c.door))} door, ${esc((FIN[c.finish] || ['', c.finish])[1])}${c.feed === 'on' ? ', feed door' : ''}</div></div>` : ''}
        </div>
        <div class="d-sec">
          <h3>How they found you</h3>
          <div class="kv">${src.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
        </div>
        <div class="d-sec d-notes">
          <h3>Notes</h3>
          <textarea id="notes" placeholder="Call notes, measurements, next step…">${esc(l.notes || '')}</textarea>
          <div class="row"><span id="saved"></span><button class="btn dark" type="button" id="saveNotes">Save note</button></div>
        </div>
      </div>`;
    el.classList.add('open');
  };

  /* -------- Updates -------- */
  const update = async (l, patch) => {
    Object.assign(l, patch);
    if (!l.sample && !l.local && !String(l.id).startsWith('local-')) {
      try { await fetch('/api/leads', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: l.id, ...patch }) }); } catch (e) {}
    }
    overrides[l.id] = { ...(overrides[l.id] || {}), ...patch };
    write('arnex-lead-overrides', overrides);
    render();
  };

  /* -------- Events -------- */
  $('#list').addEventListener('click', e => {
    const b = e.target.closest('.lead');
    if (!b) return;
    current = b.dataset.id;
    render();
  });
  $('#detail').addEventListener('click', e => {
    const l = leads.find(x => x.id === current);
    if (!l) return;
    const sb = e.target.closest('[data-status]');
    if (sb) return update(l, { status: sb.dataset.status });
    if (e.target.closest('.d-close')) closeDetail();
    if (e.target.closest('#saveNotes')) {
      update(l, { notes: $('#notes').value }).then(() => { const s = $('#saved'); s && (s.textContent = 'Saved'); });
    }
  });
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { filter.status = b.dataset.s; render(); } });
  $('#fChannel').addEventListener('change', e => { filter.channel = e.target.value; render(); });
  $('#q').addEventListener('input', e => { filter.q = e.target.value.trim().toLowerCase(); render(); });
  $('#showSamples').addEventListener('change', load);
  $('#refresh').addEventListener('click', load);
  $('#export').addEventListener('click', () => {
    const cols = ['createdAt', 'status', 'name', 'phone', 'email', 'location', 'stalls', 'type', 'door', 'timeline', 'stage', 'details', 'channel', 'cta', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'device', 'notes'];
    const row = l => cols.map(k => {
      const v = ['channel'].includes(k) ? channelOf(l) : ['cta', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'device'].includes(k) ? (l.source || {})[k] : l[k];
      return `"${String(v ?? '').replace(/"/g, '""')}"`;
    }).join(',');
    const csv = [cols.join(','), ...visible().map(row)].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `arnex-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && current) closeDetail(); });
  setInterval(load, 30000);
  load();
})();
