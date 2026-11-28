/* =====================================================================
   NEXT EPISODE FOOTER · 次回予告 — behaviour (prefix nxt-, hooks data-nxt-*)
   Classic IIFE, no globals, multi-instance. Needs core/anime-core.js.
   [data-nxt]            footer root
   [data-nxt-title]      heading, words rise in (transform only, text is painted from frame 1)
   [data-nxt-band]       marquee band: [data-nxt-rail] > [data-nxt-list]; cloned (aria-hidden, inert)
   [data-nxt-pause]      pause/play button (aria-pressed), WCAG 2.2.2
   [data-nxt-clock]      <time> filled with HH:MM in Asia/Kolkata (data-nxt-tz to change)
   [data-nxt-orb]        back-to-top button, shown after one viewport; [data-nxt-ring] is the progress ring
                         data-nxt-target="#id" sets what gets focus after scrolling (default #main or body)
   ===================================================================== */
(function () {
  'use strict';
  var A = window.AnimeUI;
  if (!A) return;
  var d = document;

  /* ---------- kinetic title ---------- */
  function initTitle(root) {
    var t = root.querySelector('[data-nxt-title]');
    if (!t || t.classList.contains('is-kinetic')) return;
    if (A.reducedMotion()) return;
    var words;
    try { words = A.splitText(t, { by: 'words' }); } catch (e) { return; }
    if (!words || !words.length) return;
    t.classList.add('is-kinetic');
    words.forEach(function (s) { s.style.animationPlayState = 'paused'; });
    A.inView(t, function (v) {
      if (!v) return;
      words.forEach(function (s) { s.style.animationPlayState = 'running'; });
    }, { once: true, threshold: .2 });
  }

  /* ---------- marquee band ---------- */
  function initBand(root) {
    var band = root.querySelector('[data-nxt-band]');
    var rail = band && band.querySelector('[data-nxt-rail]');
    var list = rail && rail.querySelector('[data-nxt-list]');
    var view = band && band.querySelector('.nxt-band__view');
    if (!list || !view) return;
    var copies = -1;
    function build() {
      if (A.reducedMotion()) return;
      var size = list.offsetWidth, vw = view.clientWidth;
      if (!size || !vw) return;
      var per = Math.max(1, Math.ceil(vw / size));
      if (per === copies) return;
      copies = per;
      A.$$('[data-nxt-clone]', rail).forEach(function (n) { n.remove(); });
      for (var i = 0; i < per * 2 - 1; i++) {
        var c = list.cloneNode(true);
        c.setAttribute('aria-hidden', 'true'); c.setAttribute('data-nxt-clone', '');
        c.removeAttribute('aria-label'); c.removeAttribute('data-nxt-list'); c.inert = true;
        rail.appendChild(c);
      }
      band.style.setProperty('--nxt-dur', Math.max(12, per * size / 70).toFixed(1) + 's');
    }
    var re = A.rafThrottle(build);
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(re); ro.observe(view); ro.observe(list); }
    else window.addEventListener('resize', re, { passive: true });
    build();
    A.onMotionChange(function (r) { if (!r) { copies = -1; build(); } });
    A.inView(band, function (v) { band.classList.toggle('is-offscreen', !v); }, { once: false, threshold: 0 });

    var btn = band.querySelector('[data-nxt-pause]');
    if (btn) {
      var txt = btn.querySelector('.nxt-pause__txt');
      btn.addEventListener('click', function () {
        var p = btn.getAttribute('aria-pressed') !== 'true';
        btn.setAttribute('aria-pressed', String(p));
        band.classList.toggle('is-paused', p);
        if (txt) txt.textContent = p ? 'Play' : 'Pause';
      });
    }
  }

  /* ---------- clock ---------- */
  function initClock(root) {
    var el = root.querySelector('[data-nxt-clock]');
    if (!el) return;
    var tz = el.getAttribute('data-nxt-tz') || 'Asia/Kolkata';
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
    catch (e) { return; }
    var timer = 0;
    function tick() {
      var now = new Date();
      var t = fmt.format(now);
      el.textContent = t + ' IST';
      el.setAttribute('datetime', t);
      timer = window.setTimeout(tick, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50);
    }
    tick();
    d.addEventListener('visibilitychange', function () {
      window.clearTimeout(timer);
      if (!d.hidden) tick();
    });
  }

  /* ---------- back-to-top orb ---------- */
  function initOrb(orb) {
    var ring = orb.querySelector('[data-nxt-ring]');
    var C = 2 * Math.PI * 21;
    orb.hidden = false;
    var ticking = false;
    function update() {
      ticking = false;
      var y = window.pageYOffset || d.documentElement.scrollTop;
      var max = Math.max(1, d.documentElement.scrollHeight - window.innerHeight);
      orb.classList.toggle('is-on', y > window.innerHeight);
      if (ring) ring.style.strokeDashoffset = String(C * (1 - Math.min(1, y / max)));
    }
    function req() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req, { passive: true });
    update();
    orb.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: A.reducedMotion() ? 'auto' : 'smooth' });
      var sel = orb.getAttribute('data-nxt-target') || '#main';
      var target = d.querySelector(sel) || d.body;
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      try { target.focus({ preventScroll: true }); } catch (e) {}
    });
  }

  A.ready(function () {
    A.$$('[data-nxt]').forEach(function (root) {
      if (root.hasAttribute('data-nxt-ready')) return;
      root.setAttribute('data-nxt-ready', '');
      [initTitle, initBand, initClock].forEach(function (fn) {
        try { fn(root); } catch (err) { console.error('next-episode-footer:', err); }
      });
    });
    A.$$('[data-nxt-orb]').forEach(function (o) {
      if (o.hasAttribute('data-nxt-ready')) return;
      o.setAttribute('data-nxt-ready', '');
      try { initOrb(o); } catch (err) { console.error('next-episode-footer:', err); }
    });
  });
})();
