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

  /* ---------------- Configurator: real video per door + finish ---------------- */
  const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_31G3L9zx4vZ1VhZfQEDvJUzPIDZ/';
  const CFG_MEDIA = {
    slide: { black: '92eda533-e3cd-4a98-83a3-a57833d50f95', navy: '1da01747-6c51-48ab-b7b6-8f255cf90ab7', green: '255278a8-7b72-4975-8803-3680406b2023', galv: '3ea9f7b9-f7f5-46cb-b94b-b50bf32d079e' },
    swing: { black: '655de5bc-2a51-4d08-91d8-5eaf7e139fb0', navy: '0e4efd4a-1574-4503-b051-3b63ee578ce0', green: '48ae90bf-08ac-4085-8714-c77ae9824559', galv: '052b620d-56a3-4eb5-a554-5203d253cb60' }
  };
  const FINISH_NAMES = { black: 'black powder coat', navy: 'ARNEX navy powder coat', green: 'hunter green powder coat', galv: 'galvanized' };
  const cfgState = { door: 'slide', finish: 'black', w: 12 };
  let cfgTouched = false;
  const cfgVideo = $('#cfgVideo');
  const cfgSub = $('#cfgSub');
  const cfgTitle = $('#reel-title');
  const cfgRender = () => {
    if (cfgSub) cfgSub.textContent = `${cfgState.w}' stall front · ${cfgState.door === 'slide' ? 'sliding' : 'swing'} door · ${FINISH_NAMES[cfgState.finish]}. Scroll or tap the photo to open it.`;
    if (cfgTitle) $('.ln1', cfgTitle).textContent = cfgState.door === 'slide' ? 'Rolls smooth.' : 'Swings wide.';
    const id = (CFG_MEDIA[cfgState.door] || {})[cfgState.finish];
    if (!cfgVideo || !id) return;
    const src = CDN + id + '.mp4';
    if (cfgVideo.currentSrc && cfgVideo.currentSrc.indexOf(id) > -1) return;
    const t = cfgVideo.currentTime || 0;
    cfgVideo.classList.add('is-swapping');
    cfgVideo.removeAttribute('poster');
    cfgVideo.src = src;
    cfgVideo.load();
    cfgVideo.addEventListener('loadeddata', () => {
      try { cfgVideo.currentTime = Math.min(t, (cfgVideo.duration || 5) - 0.05); } catch (e) {}
      cfgVideo.play().then(() => cfgVideo.pause()).catch(() => {});
      cfgVideo.classList.remove('is-swapping');
    }, { once: true });
  };
  $$('[data-cfg]').forEach(g => g.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const key = g.dataset.cfg;
    cfgTouched = true;
    cfgState[key] = key === 'w' ? Number(btn.dataset.v) : btn.dataset.v;
    $$('button', g).forEach(x => x.setAttribute('aria-pressed', String(x === btn)));
    cfgRender();
  }));
  // warm the other finishes of the current door so swaps are quick
  addEventListener('load', () => setTimeout(() => {
    Object.values(CFG_MEDIA.slide).concat(Object.values(CFG_MEDIA.swing || {})).forEach(id => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = CDN + id + '.mp4'; document.head.appendChild(l); });
  }, 2500));
  cfgRender();
  const setStep = () => {};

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
  const reelVid = $('#cfgVideo');
  let reelT = 0, reelRaf = 0;
  const reelSeek = () => { reelRaf = 0; if (reelVid && reelVid.readyState > 0 && reelVid.duration && Math.abs(reelVid.currentTime - reelT) > 0.02) { try { reelVid.currentTime = reelT; } catch (e) {} } };
  // tap/click on the photo opens or closes the door (scroll still works too)
  const cfgMedia = $('#cfgMedia');
  const cfgHint = $('#cfgHint');
  let tapRaf = 0;
  const setHint = () => { if (cfgHint && reelVid && reelVid.duration) cfgHint.textContent = reelT > reelVid.duration / 2 ? 'Tap the photo to close' : 'Tap the photo to open'; };
  if (cfgMedia && reelVid) cfgMedia.addEventListener('click', () => {
    if (!reelVid.duration) return;
    reelVid.play().then(() => reelVid.pause()).catch(() => {});
    const from = reelT, to = reelT > reelVid.duration / 2 ? 0 : reelVid.duration - 0.05;
    const t0 = performance.now(), dur = 1800;
    cancelAnimationFrame(tapRaf);
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      reelT = from + (to - from) * e;
      reelSeek(); setHint();
      if (reel) reel.style.setProperty('--rp', (reelT / reelVid.duration).toFixed(4));
      if (k < 1) tapRaf = requestAnimationFrame(step);
    };
    tapRaf = requestAnimationFrame(step);
  });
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
      const pinned = r.height > vh * 1.2;
      const m = !pinned && cfgMedia ? cfgMedia.getBoundingClientRect() : null;
      const p = pinned ? clamp(-r.top / (r.height - vh)) : clamp(m ? (vh * 0.8 - m.top) / (vh * 0.55) : 0);
      film.style.setProperty('--fp', p.toFixed(4));
      chapters.forEach(c => c.el.classList.toggle('on', p >= c.r[0] && p < c.r[1]));
      if (fab) { const rr = reel && reel.getBoundingClientRect(); const inReel = rr && rr.top < vh * 0.5 && rr.bottom > vh * 0.5; fab.classList.toggle('show', (reduce || r.bottom <= vh + 2) && !inReel); }
      if (heroVideo && heroVideo.duration && !reduce) {
        filmT = Math.min(heroVideo.duration - 0.04, p * heroVideo.duration);
        if (!filmLoop) filmLoop = requestAnimationFrame(filmStep);
      }
    }

    // door reel: scroll scrubs the video
    if (reel) {
      const r = reel.getBoundingClientRect();
      const pinned = r.height > vh * 1.2;
      const m = !pinned && cfgMedia ? cfgMedia.getBoundingClientRect() : null;
      const p = pinned ? clamp(-r.top / (r.height - vh)) : clamp(m ? (vh * 0.8 - m.top) / (vh * 0.55) : 0);
      reel.style.setProperty('--rp', p.toFixed(4));
      if (reelVid && reelVid.duration) {
        reelT = Math.min(reelVid.duration - 0.05, p * reelVid.duration);
        if (!reelRaf) reelRaf = requestAnimationFrame(reelSeek);
        setHint();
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
      note.innerHTML = `From the configurator: <b>${cfgState.w}' front, ${cfgState.door === 'slide' ? 'sliding' : 'swing'} door, ${FINISH_NAMES[cfgState.finish]}</b>. We'll include it with your request.`;
      note.hidden = false;
      const r = form.querySelector(`input[name="door"][value="${cfgState.door === 'slide' ? 'Sliding' : 'Swing'}"]`);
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
      config: { ...cfgState, touched: cfgTouched },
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
