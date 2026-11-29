/* =====================================================================
   ANIME UI KIT · 01 Preloader Eyecatch · アイキャッチ
   Classic IIFE, no globals. Load it right AFTER the overlay markup (first
   thing in <body>), without defer, so the decision to play is made before
   the first paint. It also works deferred (it just starts a frame later).

   Timeline (≤ 1.6s): cover from frame one → stamp + wipe (80–500ms) →
   counter reaches 100 once `load` fired and data-ec-min passed (forced at
   1000ms) → panels split (450ms) → overlay removed from the DOM.
   ===================================================================== */
(function () {
  'use strict';
  var A = window.AnimeUI;
  if (!A || !document.querySelectorAll) return;

  var KEY = 'anime-ec-seen';
  var CAP = 1000;                                  // counter is forced to 100 here
  var inFrame = window.self !== window.top;
  var loaded = document.readyState === 'complete';
  if (!loaded) window.addEventListener('load', function () { loaded = true; }, { once: true });

  function store(fn) { try { return fn(window.sessionStorage); } catch (e) { return null; } }
  function pad(n) { return (n < 10 ? '00' : n < 100 ? '0' : '') + n; }
  function now() { return window.performance && performance.now ? performance.now() : Date.now(); }

  var instances = [];

  function create(el) {
    if (el.__ec) return;
    var key = el.getAttribute('data-ec-key') || KEY;
    var once = el.getAttribute('data-ec-once') !== 'false';
    var auto = el.getAttribute('data-ec-auto') !== 'false';
    var min = A.clamp(+el.getAttribute('data-ec-min') || 900, 300, CAP);
    var parent = el.parentNode;
    var anchor = el.nextSibling;
    var count = el.querySelector('[data-ec-count]');
    var bar = el.querySelector('[data-ec-bar]');
    var state = 'idle', raf = 0, timers = [], start = 0, val = 0, reduce = false;

    function clear() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      timers.forEach(clearTimeout);
      timers = [];
    }
    function render(v) {
      if (count) count.textContent = pad(v);
      if (bar) bar.style.transform = 'scaleX(' + (v / 100) + ')';
    }
    function attach() {
      if (el.parentNode || !parent) return;
      parent.insertBefore(el, anchor && anchor.parentNode === parent ? anchor : parent.firstChild);
    }
    function detach() { if (el.parentNode) el.parentNode.removeChild(el); }

    function tick(t) {
      var e = t - start;
      var p = Math.min(1, e / min);
      var eased = 1 - (1 - p) * (1 - p);
      var target = Math.round((loaded || e >= CAP ? 100 : 92) * eased);
      if (e >= CAP) target = 100;
      if (target > val) { val = target; render(val); }
      if (val >= 100) { raf = 0; timers.push(setTimeout(function () { exit(false); }, 90)); return; }
      raf = requestAnimationFrame(tick);
    }

    function play() {
      if (state !== 'idle') return;
      clear();
      attach();
      reduce = A.reducedMotion();
      el.classList.remove('is-out', 'is-fast');
      el.classList.toggle('is-static', reduce);
      el.hidden = false;
      void el.offsetWidth;                          // restart CSS entry animations
      state = 'in';
      start = now();
      val = 0;
      document.addEventListener('keydown', onKey);
      if (reduce) {                                  // static card, no counting, no split
        render(100);
        timers.push(setTimeout(function () { exit(true); }, 800));
        return;
      }
      render(0);
      raf = requestAnimationFrame(tick);
      timers.push(setTimeout(function () { exit(false); }, CAP + 250));   // if rAF is throttled
    }

    function exit(fast) {
      if (state !== 'in') return;
      state = 'out';
      clear();
      el.classList.toggle('is-fast', !!fast);
      el.classList.add('is-out');
      timers.push(setTimeout(finish, reduce ? 120 : fast ? 330 : 520));
    }

    function finish() {
      clear();
      state = 'idle';
      document.removeEventListener('keydown', onKey);
      var hadFocus = el.contains(document.activeElement);
      el.hidden = true;
      el.classList.remove('is-out', 'is-fast', 'is-static');
      detach();
      if (hadFocus) {                                // never strand focus on a removed node
        var main = document.getElementById('main') || document.body;
        if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
        main.focus({ preventScroll: true });
      }
      el.dispatchEvent(new CustomEvent('ec:done', { bubbles: false }));
      document.dispatchEvent(new CustomEvent('ec:done', { detail: { el: el } }));
    }

    function onKey(e) { if (e.key === 'Escape' || e.key === 'Esc') exit(true); }
    el.addEventListener('click', function () { exit(true); });

    A.onMotionChange(function (r) { if (r && state === 'in') exit(true); });

    var api = { el: el, key: key, play: play, skip: function () { exit(true); } };
    el.__ec = api;
    instances.push(api);

    /* First visit this session → play now. Otherwise remove the overlay. */
    var seen = once && store(function (s) { return s.getItem(key) === '1'; });
    var dojo = document.documentElement.getAttribute('data-mode') === 'dojo'; // the intro belongs to Dojo mode only
    if (auto && dojo && !A.reducedMotion() && !seen) {
      if (once) store(function (s) { s.setItem(key, '1'); });
      play();
    } else {
      el.hidden = true;
      detach();
    }

    /* Gallery thumbnails (iframe) may loop the intro every ~4s. */
    if (inFrame && el.hasAttribute('data-ec-frame-loop')) {
      setInterval(function () {
        if (state === 'idle' && !document.hidden && !A.reducedMotion()) play();
      }, 4000);
    }
  }

  A.$$('[data-ec]').forEach(create);
  A.ready(function () { A.$$('[data-ec]').forEach(create); });

  /* Page-level controls: [data-ec-replay="#id"], [data-ec-reset], [data-ec-status] */
  function status(msg) { A.$$('[data-ec-status]').forEach(function (s) { s.textContent = msg; }); }
  function target(sel) {
    if (sel) {
      var t = document.querySelector(sel);
      for (var i = 0; i < instances.length; i++) if (instances[i].el === t) return instances[i];
    }
    return instances[0] || null;
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var replay = t.closest('[data-ec-replay]');
    if (replay) {
      var inst = target(replay.getAttribute('data-ec-replay'));
      if (inst) { inst.play(); status(A.reducedMotion() ? 'Reduced motion: showing the static card.' : 'Replaying the intro. Press Esc or click to skip.'); }
      return;
    }
    var reset = t.closest('[data-ec-reset]');
    if (reset) {
      instances.forEach(function (i) { store(function (s) { s.removeItem(i.key); }); });
      status('Session flag cleared. Reload the page and the intro plays again.');
    }
  });
})();
