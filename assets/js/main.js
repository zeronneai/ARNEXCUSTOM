(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ---------------- Loader ---------------- */
  body.classList.add('is-loading');
  const loader = $('#loader');
  const pctEl = $('#loadPct');
  const heroVideo = $('#heroVideo');
  let seen = false;
  try { seen = sessionStorage.getItem('arnex-intro') === '1'; } catch (e) {}
  const minTime = reduce ? 300 : seen ? 1300 : 2700;
  const maxTime = 6000;
  const t0 = performance.now();
  let assetsReady = false;
  let shown = 0;

  const markReady = () => { assetsReady = true; };
  if (heroVideo) {
    if (heroVideo.readyState >= 3) markReady();
    heroVideo.addEventListener('canplay', markReady, { once: true });
    heroVideo.addEventListener('error', markReady, { once: true });
  } else markReady();

  const tick = () => {
    const el = performance.now() - t0;
    const timeP = clamp(el / minTime);
    // count toward 90 on time, last 10 once the hero video can play
    const target = assetsReady || el > maxTime ? 100 * timeP : Math.min(90, 100 * timeP);
    shown += (target - shown) * 0.12;
    if (target === 100 && 100 - shown < 0.6) shown = 100;
    pctEl.textContent = Math.round(shown);
    if (shown >= 100) return finish();
    requestAnimationFrame(tick);
  };
  const finish = () => {
    try { sessionStorage.setItem('arnex-intro', '1'); } catch (e) {}
    loader.classList.add('is-out');
    body.classList.remove('is-loading');
    setTimeout(() => root.classList.add('is-ready'), 250);
    setTimeout(() => loader.classList.add('is-gone'), 1300);
    // iOS only buffers a video once it has played: prime the film, then hold it for scroll
    if (heroVideo) { const pr = heroVideo.play(); pr && pr.then(() => { if (scrollY < 4) { heroVideo.pause(); heroVideo.currentTime = 0; } else heroVideo.pause(); }).catch(() => {}); }
  };
  requestAnimationFrame(tick);

  /* ---------------- Words reveal prep ---------------- */
  const words = $('[data-words]');
  let wordEls = [];
  if (words) {
    const hl = new Set(['better', 'fit', 'your', 'barn.']);
    let i = 0;
    words.innerHTML = words.textContent.trim().split(/\s+/).map(w => {
      const isHl = i++ < 5 && hl.has(w.toLowerCase());
      return `<span class="w${isHl ? ' hl' : ''}">${w}</span>`;
    }).join(' ');
    wordEls = $$('.w', words);
  }

  /* ---------------- Stall drawing ---------------- */
  const svg = $('#stall');
  const state = { w: 12, door: 'slide', finish: 'black', feed: 'on' };
  const finishes = {
    black: ['#1d1f22', 'Black powder coat'],
    navy: ['#182D46', 'ARNEX navy powder coat'],
    green: ['#2f4a3a', 'Hunter green powder coat'],
    galv: ['#8d949b', 'Galvanized']
  };
  let doorOpen = false;

  const draw = () => {
    if (!svg) return;
    const W = state.w * 95;
    const x0 = (1300 - W) / 2;
    const top = 110, mid = 430, bot = 740;
    const dw = Math.round(W * 0.42);
    const dx = x0 + W - dw;
    const boards = (x, w) => {
      let s = `<rect class="board" x="${x}" y="${mid}" width="${w}" height="${bot - mid}"/>`;
      for (let bx = x + 34; bx < x + w - 6; bx += 34) s += `<line class="board-l" x1="${bx}" y1="${mid}" x2="${bx}" y2="${bot}"/>`;
      return s;
    };
    const frame = (x, w) => `
      <rect class="steel" x="${x}" y="${top}" width="${w}" height="${bot - top}" fill="none" stroke-width="16"/>
      <line class="steel" x1="${x}" y1="${mid}" x2="${x + w}" y2="${mid}" stroke-width="14"/>`;
    const grille = (x, w) => `<rect x="${x + 8}" y="${top + 8}" width="${w - 16}" height="${mid - top - 15}" fill="url(#mesh)"/>`;
    const feedW = 170, feedH = 190;
    const fx = dx + 36, fy = top + 70;
    const slide = state.door === 'slide';

    svg.innerHTML = `
      <title id="stallDesc">Drawing of a ${state.w}-foot ARNEX welded-wire stall front with a ${slide ? 'sliding' : 'swing'} door</title>
      <defs>
        <pattern id="mesh" width="22" height="44" patternUnits="userSpaceOnUse">
          <path class="mesh" d="M11 0V44M0 22H22" stroke-width="3" fill="none"/>
        </pattern>
      </defs>
      <line class="floor" x1="40" y1="${bot + 8}" x2="1260" y2="${bot + 8}"/>
      ${slide ? `<rect class="steel-f" x="${x0 - 10}" y="${top - 34}" width="${W + 20}" height="12" rx="3"/>` : ''}
      <g>
        ${grille(x0, W - dw)}
        ${boards(x0, W - dw)}
        ${frame(x0, W - dw)}
      </g>
      <g class="door" id="door" style="transform-box:fill-box;transform-origin:${slide ? 'center' : 'right center'}">
        <rect x="${dx}" y="${top}" width="${dw}" height="${bot - top}" fill="#efe9e1"/>
        ${grille(dx, dw)}
        ${boards(dx, dw)}
        ${frame(dx, dw)}
        ${slide ? `
          <rect class="steel-f" x="${dx + 30}" y="${top - 40}" width="30" height="26" rx="6"/>
          <rect class="steel-f" x="${dx + dw - 60}" y="${top - 40}" width="30" height="26" rx="6"/>` : `
          <rect class="steel-f" x="${dx + dw - 6}" y="${top + 60}" width="14" height="52" rx="3"/>
          <rect class="steel-f" x="${dx + dw - 6}" y="${bot - 120}" width="14" height="52" rx="3"/>`}
        <rect class="steel-f" x="${dx + 22}" y="${mid + 60}" width="16" height="90" rx="6"/>
        ${state.feed === 'on' ? `
          <g>
            <rect x="${fx}" y="${fy}" width="${feedW}" height="${feedH}" fill="#efe9e1"/>
            <g class="feed" id="feed">
              <rect x="${fx}" y="${fy}" width="${feedW}" height="${feedH}" fill="url(#mesh)"/>
              <rect class="steel" x="${fx}" y="${fy}" width="${feedW}" height="${feedH}" fill="none" stroke-width="10"/>
              <rect class="steel-f" x="${fx + feedW - 26}" y="${fy + feedH / 2 - 14}" width="18" height="28" rx="4"/>
            </g>
          </g>` : ''}
      </g>
      <rect class="hl hl-frame" x="${x0 - 22}" y="${top - 22}" width="${W + 44}" height="${bot - top + 44}" rx="10" fill="none" stroke="#CB733E" stroke-width="2.5" stroke-dasharray="10 10"/>
      <g>
        <path class="dim" d="M${x0} ${bot + 40}v30M${x0 + W} ${bot + 40}v30M${x0} ${bot + 55}H${x0 + W}"/>
        <rect x="${x0 + W / 2 - 62}" y="${bot + 36}" width="124" height="38" fill="#f2eee8"/>
        <text class="dim-t" x="${x0 + W / 2}" y="${bot + 64}" text-anchor="middle">${state.w}'-0"</text>
        <g class="hl hl-dim">
          <path class="dim" d="M${x0 - 40} ${top}h-30M${x0 - 40} ${bot}h-30M${x0 - 55} ${top}V${bot}"/>
          <rect x="${x0 - 92}" y="${(top + bot) / 2 - 50}" width="74" height="100" fill="#f2eee8"/>
          <text class="dim-t" x="${x0 - 55}" y="${(top + bot) / 2 + 9}" text-anchor="middle">7'</text>
        </g>
      </g>`;
    applyDoor();
    svg.style.setProperty('--steel', finishes[state.finish][0]);
    document.querySelector('.stage-card').style.setProperty('--steel', finishes[state.finish][0]);
    $('#stageLabel').textContent = `${state.w}' stall front · ${slide ? 'sliding' : 'swing'} door${state.feed === 'on' ? ' · feed door' : ''}`;
    $('#finishLabel').textContent = finishes[state.finish][1];
    sync3d();
  };
  const sync3d = () => {
    window.__arnexStallState = { state: { ...state }, open: doorOpen };
    window.ArnexStall && window.ArnexStall.update(state, doorOpen);
  };

  const applyDoor = () => {
    sync3d();
    const door = $('#door', svg);
    if (!door) return;
    const W = state.w * 95, dw = Math.round(W * 0.42);
    if (state.door === 'slide') door.style.transform = doorOpen ? `translateX(${-dw * 0.92}px)` : 'none';
    else door.style.transform = doorOpen ? 'scaleX(.16) skewY(-6deg)' : 'none';
  };

  let cfgTouched = false;
  const setCtl = (key, v, user = true) => {
    if (user) { cfgTouched = true; autoFinish && stopAutoFinish(); }
    state[key] = key === 'w' ? Number(v) : v;
    $$(`[data-ctl="${key}"] button`).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
    draw();
  };
  $$('[data-ctl]').forEach(g => g.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) setCtl(g.dataset.ctl, b.dataset.v);
  }));
  svg && svg.addEventListener('click', () => { doorOpen = !doorOpen; applyDoor(); });
  const s3d = $('#stall3d');
  s3d && s3d.addEventListener('stall-tap', () => { doorOpen = !doorOpen; applyDoor(); });

  let autoFinish = null;
  const stopAutoFinish = () => { clearInterval(autoFinish); autoFinish = null; };
  const startAutoFinish = () => {
    if (autoFinish || reduce) return;
    const keys = Object.keys(finishes);
    autoFinish = setInterval(() => {
      const next = keys[(keys.indexOf(state.finish) + 1) % keys.length];
      setCtl('finish', next, false);
    }, 1700);
  };

  let activeStep = -1;
  const setStep = n => {
    if (n === activeStep) return;
    activeStep = n;
    $$('.step').forEach((s, i) => s.classList.toggle('is-active', i === n));
    if (!svg) return;
    svg.dataset.step = n;
    doorOpen = n === 1;
    applyDoor();
    if (n === 2) startAutoFinish(); else stopAutoFinish();
  };
  draw();

  /* ---------------- Scroll engine ---------------- */
  const nav = $('#nav');
  const heroMedia = $('[data-hero-media]');
  const heroCopy = $('[data-hero-copy]');
  const shopFrame = $('[data-expand]');
  const track = $('[data-track]');
  const procItems = $$('.process-list li');
  const iowaVid = $('[data-parallax]');
  const steps = $$('.step');
  const reel = $('.reel');
  const reelVid = reel && reel.querySelector('video');
  let reelT = 0, reelRaf = 0;
  const reelSeek = () => { reelRaf = 0; if (reelVid && reelVid.readyState > 0 && reelVid.duration && Math.abs(reelVid.currentTime - reelT) > 0.02) { try { reelVid.currentTime = reelT; } catch (e) {} } };
  // iOS paints seeked frames only after a play: prime the reel once
  if (reelVid) { const prime = () => { reelVid.play().then(() => reelVid.pause()).catch(() => {}); removeEventListener('touchstart', prime); }; addEventListener('touchstart', prime, { passive: true }); reelVid.addEventListener('loadedmetadata', () => { reelVid.play().then(() => { reelVid.pause(); reelVid.currentTime = reelT; }).catch(() => {}); }, { once: true }); }
  const film = $('.film');
  const fab = $('.fab');
  const chapters = $$('.film-ch').map(el => ({ el, r: el.dataset.ch.split(',').map(Number) }));
  let filmT = 0, filmCur = 0, filmLoop = 0;
  const filmStep = () => {
    filmLoop = 0;
    if (!heroVideo || !heroVideo.duration) return;
    filmCur += (filmT - filmCur) * 0.14;
    if (Math.abs(filmT - filmCur) < 0.004) filmCur = filmT;
    if (heroVideo.readyState > 0 && Math.abs(heroVideo.currentTime - filmCur) > 0.01) { try { heroVideo.currentTime = filmCur; } catch (e) {} }
    if (filmCur !== filmT) filmLoop = requestAnimationFrame(filmStep);
  };
  const desktop = matchMedia('(min-width: 961px)');
  let lastY = scrollY;
  let ticking = false;

  const onScroll = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;

    // nav
    nav.classList.toggle('is-solid', y > vh * 0.8);
    nav.classList.toggle('is-hidden', y > vh && y > lastY + 4);
    if (y < lastY - 4) nav.classList.remove('is-hidden');
    lastY = y;

    if (!reduce) {
      // hero: copy leaves as the film starts
      const hp = clamp(y / (vh * 0.9));
      heroCopy.style.transform = `translate3d(0,${-hp * 90}px,0)`;
      heroCopy.style.opacity = 1 - hp * 1.4;
      heroCopy.style.visibility = hp > 0.75 ? 'hidden' : '';

      // shop frame expand
      if (shopFrame) {
        const r = shopFrame.getBoundingClientRect();
        const p = clamp(1 - r.top / vh);
        shopFrame.style.setProperty('--inset', `${(1 - p) * 9}%`);
        shopFrame.style.setProperty('--r', `${(1 - p) * 28}px`);
        shopFrame.style.setProperty('--zoom', 1.15 - p * 0.15);
      }
      // iowa parallax
      if (iowaVid) {
        const r = iowaVid.parentElement.getBoundingClientRect();
        const p = clamp((vh - r.top) / (vh + r.height));
        iowaVid.style.transform = `translate3d(0,${(p - 0.5) * -14}%,0)`;
      }
    }

    // film: scroll drives the camera
    if (film) {
      const r = film.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      film.style.setProperty('--fp', p.toFixed(4));
      chapters.forEach(c => c.el.classList.toggle('on', p >= c.r[0] && p < c.r[1]));
      if (fab) fab.classList.toggle('show', reduce || r.bottom <= vh + 2);
      if (heroVideo && heroVideo.duration && !reduce) {
        filmT = Math.min(heroVideo.duration - 0.04, p * heroVideo.duration);
        if (!filmLoop) filmLoop = requestAnimationFrame(filmStep);
      }
    }

    // door reel: scroll scrubs the video
    if (reel) {
      const r = reel.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      reel.style.setProperty('--rp', p.toFixed(4));
      if (reelVid && reelVid.duration) {
        reelT = Math.min(reelVid.duration - 0.05, p * reelVid.duration);
        if (!reelRaf) reelRaf = requestAnimationFrame(reelSeek);
      }
    }

    // words
    if (words) {
      const r = words.getBoundingClientRect();
      const p = clamp((vh * 0.82 - r.top) / (r.height + vh * 0.25));
      const n = reduce ? wordEls.length : Math.round(p * wordEls.length);
      wordEls.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    // process track
    if (track) {
      const r = track.getBoundingClientRect();
      const p = clamp((vh * 0.75 - r.top) / (vh * 0.45));
      track.style.setProperty('--p', p);
      procItems.forEach((li, i) => li.classList.toggle('on', p >= i / (procItems.length - 1) - 0.02));
    }

    // steps
    if (steps.length && desktop.matches) {
      let best = 0, bestD = Infinity;
      steps.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - vh / 2);
        if (d < bestD) { bestD = d; best = i; }
      });
      setStep(best);
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
  if (!desktop.matches) setStep(0);

  /* ---------------- Lazy videos ---------------- */
  const vids = $$('[data-lazy-video]');
  const vio = new IntersectionObserver(entries => {
    entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) {
        const s = $('source[data-src]', v);
        if (s) { s.src = s.dataset.src; s.removeAttribute('data-src'); v.load(); }
        if (!reduce) v.play().catch(() => {});
      } else v.pause();
    });
  }, { rootMargin: '400px 0px' });
  vids.forEach(v => vio.observe(v));

  /* ---------------- Reveal ---------------- */
  $$('.stalls-head, .shop-points > div, .process h2, .process-list li, .iowa-copy, .faq-grid > div, .closing h2, .closing-cta').forEach(el => el.setAttribute('data-reveal', ''));
  const rio = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rio.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal]').forEach((el, i) => { el.style.transitionDelay = `${(i % 3) * 90}ms`; rio.observe(el); });

  /* ---------------- Lead source (first touch) ---------------- */
  const firstTouch = (() => {
    let ft = null;
    try { ft = JSON.parse(sessionStorage.getItem('arnex-src') || 'null'); } catch (e) {}
    if (ft) return ft;
    const q = new URLSearchParams(location.search);
    const ref = document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer : '';
    const med = (q.get('utm_medium') || '').toLowerCase();
    const src = (q.get('utm_source') || '').toLowerCase();
    const host = ref ? new URL(ref).hostname : '';
    let channel = 'Direct';
    if (/cpc|ppc|paid|ads/.test(med)) channel = 'Paid ads';
    else if (/email|newsletter/.test(med)) channel = 'Email';
    else if (/facebook|instagram|fb|ig|tiktok|youtube|social/.test(src + med + host)) channel = 'Social';
    else if (/google|bing|duckduckgo|yahoo/.test(host)) channel = 'Organic search';
    else if (src) channel = 'Campaign';
    else if (host) channel = 'Referral';
    ft = {
      landing: location.pathname + location.search,
      referrer: ref,
      utm_source: q.get('utm_source') || '',
      utm_medium: q.get('utm_medium') || '',
      utm_campaign: q.get('utm_campaign') || '',
      channel
    };
    try { sessionStorage.setItem('arnex-src', JSON.stringify(ft)); } catch (e) {}
    return ft;
  })();
  let cta = { cta: 'Floating button', section: '' };

  /* ---------------- Quote modal ---------------- */
  const dlg = $('#quote');
  const form = $('#quoteForm');
  const pages = $$('.quote-page', form);
  const bars = $$('.quote-steps span', form);
  const done = $('.quote-done', form);
  let lastFocus = null;

  const showPage = n => {
    pages.forEach((p, i) => { p.hidden = i !== n; });
    bars.forEach((b, i) => b.classList.toggle('on', i <= n));
    const f = $('input, select, textarea', pages[n]);
    f && f.focus({ preventScroll: true });
  };
  const open = e => {
    lastFocus = document.activeElement;
    const btn = e && e.currentTarget;
    const sec = btn && btn.closest('section');
    cta = { cta: (btn && btn.dataset.cta) || 'Button', section: sec ? (sec.id || sec.className.split(' ')[0]) : 'floating' };
    const note = $('#cfgNote');
    if (cfgTouched) {
      note.innerHTML = `From the configurator: <b>${state.w}' front, ${state.door === 'slide' ? 'sliding' : 'swing'} door, ${finishes[state.finish][1].toLowerCase()}${state.feed === 'on' ? ', feed door' : ''}</b>. We'll include it with your request.`;
      note.hidden = false;
      const r = form.querySelector(`input[name="door"][value="${state.door === 'slide' ? 'Sliding' : 'Swing'}"]`);
      r && (r.checked = true);
    } else note.hidden = true;
    if (!done.hidden) { done.hidden = true; form.reset(); $('.quote-steps', form).hidden = false; showPage(0); }
    dlg.showModal();
    body.style.overflow = 'hidden';
    setTimeout(() => $('input', pages[0]).focus(), 60);
  };
  const close = () => dlg.close();
  dlg.addEventListener('close', () => { body.style.overflow = ''; lastFocus && lastFocus.focus({ preventScroll: true }); });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  $$('[data-open-quote]').forEach(b => b.addEventListener('click', open));
  $$('[data-close-quote]', dlg).forEach(b => b.addEventListener('click', close));

  const validate = page => {
    let ok = true;
    $$('[required]', page).forEach(f => {
      const bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', String(bad));
      if (bad && ok) { f.focus(); ok = false; }
    });
    return ok;
  };
  $('[data-next]', form).addEventListener('click', () => { if (validate(pages[0])) showPage(1); });
  $('[data-back]', form).addEventListener('click', () => showPage(0));
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') e.target.removeAttribute('aria-invalid'); });
  const submitBtn = $('button[type="submit"]', form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate(pages[0])) return showPage(0);
    const data = Object.fromEntries(new FormData(form));
    const payload = {
      ...data,
      config: { ...state, touched: cfgTouched },
      source: {
        ...firstTouch, ...cta,
        page: location.pathname,
        device: matchMedia('(max-width: 760px)').matches ? 'Mobile' : matchMedia('(max-width: 1100px)').matches ? 'Tablet' : 'Desktop'
      }
    };
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    let saved = null;
    try {
      const r = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (r.ok) saved = await r.json();
    } catch (err) {}
    // Demo: keep a copy in this browser so the portal can show it even without a database.
    try {
      const local = JSON.parse(localStorage.getItem('arnex-leads') || '[]');
      local.unshift({ ...payload, id: (saved && saved.id) || 'local-' + Date.now(), createdAt: new Date().toISOString(), status: 'new', local: true });
      localStorage.setItem('arnex-leads', JSON.stringify(local.slice(0, 50)));
    } catch (err) {}
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send my request';
    pages.forEach(p => { p.hidden = true; });
    $('.quote-steps', form).hidden = true;
    done.hidden = false;
    $('button', done).focus();
  });

  /* ---------------- Misc ---------------- */
  $('#yr').textContent = new Date().getFullYear();
})();
