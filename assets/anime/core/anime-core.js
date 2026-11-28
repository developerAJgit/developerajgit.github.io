/* =====================================================================
   ANIME UI KIT · core helpers                                    コア
   Classic script (no ES modules) so every page also works when opened
   straight from disk (file://). Exposes one global: window.AnimeUI
   Load it in <head> with `defer`, or at the end of <body>, BEFORE any
   component script.

   AnimeUI.reducedMotion()            → true if OS or kit toggle asks for less motion
   AnimeUI.isTouch()                  → true on touch / coarse-pointer devices
   AnimeUI.theme.get/set/cycle/onChange
   AnimeUI.setMotion(reduce)          / AnimeUI.onMotionChange(fn)
   AnimeUI.inView(els, cb, opts)      → IntersectionObserver helper, returns stop()
   AnimeUI.reveal([root])             → (re)initialise [data-reveal] elements
   AnimeUI.splitText(el, {by})        → accessible char/word split, returns spans
   AnimeUI.loop(el, step)             → rAF loop that runs only while el is visible
   AnimeUI.rafThrottle(fn), clamp, lerp, mapRange, $, $$, ready
   ===================================================================== */
(function (w, d) {
  'use strict';
  if (w.AnimeUI) return;

  var root = d.documentElement;
  root.classList.add('a-js');

  var THEMES = ['leaf', 'midnight', 'ember', 'jade', 'sakura', 'manga'];
  var THEME_KEY = 'theme';          // same key as the existing site
  var MOTION_KEY = 'anime-motion';

  function store(key, val) {
    try {
      if (val === undefined) return w.localStorage.getItem(key);
      if (val === null) w.localStorage.removeItem(key);
      else w.localStorage.setItem(key, val);
    } catch (e) { /* private mode / blocked storage: run without persistence */ }
    return null;
  }

  // Apply saved preferences as early as possible (avoids a theme flash).
  var savedTheme = store(THEME_KEY);
  if (savedTheme && THEMES.indexOf(savedTheme) > -1) root.setAttribute('data-theme', savedTheme);
  if (store(MOTION_KEY) === 'reduce') root.setAttribute('data-motion', 'reduce');

  // URL overrides for previews and screenshots (not persisted): ?theme=manga&motion=reduce
  try {
    var qs = new URLSearchParams(w.location.search);
    var qTheme = qs.get('theme');
    if (qTheme && THEMES.indexOf(qTheme) > -1) root.setAttribute('data-theme', qTheme);
    if (qs.get('motion') === 'reduce') root.setAttribute('data-motion', 'reduce');
  } catch (e) {}

  var mqReduce = w.matchMedia('(prefers-reduced-motion: reduce)');
  var mqTouch = w.matchMedia('(hover: none), (pointer: coarse)');

  var listeners = { theme: [], motion: [] };
  function emit(type, value) {
    listeners[type].forEach(function (fn) { try { fn(value); } catch (e) { console.error(e); } });
    try { d.dispatchEvent(new CustomEvent('anime:' + type, { detail: value })); } catch (e) {}
  }
  function onMQ(mq, fn) {
    if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn);
  }

  var A = {
    version: '1.0.0',
    themes: THEMES.slice(),

    /* ---------- motion & input ---------- */
    reducedMotion: function () { return mqReduce.matches || root.getAttribute('data-motion') === 'reduce'; },
    isTouch: function () { return mqTouch.matches; },
    setMotion: function (reduce, opts) {
      opts = opts || {};
      if (reduce) root.setAttribute('data-motion', 'reduce'); else root.removeAttribute('data-motion');
      if (opts.persist !== false) store(MOTION_KEY, reduce ? 'reduce' : null);
      if (reduce) A.reveal();               // show anything still waiting to reveal
      emit('motion', A.reducedMotion());
    },
    onMotionChange: function (fn) { listeners.motion.push(fn); },

    /* ---------- theme ---------- */
    theme: {
      get: function () { return root.getAttribute('data-theme') || 'midnight'; },
      set: function (name, opts) {
        opts = opts || {};
        if (THEMES.indexOf(name) === -1) return;
        root.setAttribute('data-theme', name);
        if (opts.persist !== false) store(THEME_KEY, name);
        emit('theme', name);
      },
      cycle: function () {
        var next = THEMES[(THEMES.indexOf(A.theme.get()) + 1) % THEMES.length];
        A.theme.set(next);
        return next;
      },
      isDark: function () { var t = A.theme.get(); return t !== 'sakura' && t !== 'manga'; },
      onChange: function (fn) { listeners.theme.push(fn); }
    },

    /* ---------- math ---------- */
    clamp: function (v, min, max) { return Math.min(max, Math.max(min, v)); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    mapRange: function (v, inMin, inMax, outMin, outMax) {
      return outMin + ((v - inMin) * (outMax - outMin)) / (inMax - inMin);
    },

    /* ---------- DOM ---------- */
    $: function (sel, ctx) { return (ctx || d).querySelector(sel); },
    $$: function (sel, ctx) { return Array.prototype.slice.call((ctx || d).querySelectorAll(sel)); },
    ready: function (fn) {
      if (d.readyState !== 'loading') fn(); else d.addEventListener('DOMContentLoaded', fn, { once: true });
    },

    /* Throttle a handler to one call per animation frame. */
    rafThrottle: function (fn) {
      var queued = false, lastArgs;
      return function () {
        lastArgs = arguments;
        if (queued) return;
        queued = true;
        w.requestAnimationFrame(function () { queued = false; fn.apply(null, lastArgs); });
      };
    },

    /* IntersectionObserver helper.
       opts: { once: true, threshold: .15, rootMargin: '0px 0px -10% 0px' }
       cb(isVisible, element) */
    inView: function (els, cb, opts) {
      opts = opts || {};
      var list = (els && typeof els.length === 'number' && !els.nodeType) ? Array.prototype.slice.call(els) : [els];
      list = list.filter(Boolean);
      if (!('IntersectionObserver' in w)) { list.forEach(function (el) { cb(true, el); }); return function () {}; }
      var once = opts.once !== false;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { cb(true, en.target); if (once) io.unobserve(en.target); }
          else if (!once) cb(false, en.target);
        });
      }, { threshold: opts.threshold != null ? opts.threshold : 0.15, rootMargin: opts.rootMargin || '0px 0px -10% 0px' });
      list.forEach(function (el) { io.observe(el); });
      return function () { io.disconnect(); };
    },

    /* Reveal-on-scroll for [data-reveal] (see anime-base.css). Safe to call again for new content. */
    reveal: function (scope) {
      scope = scope || d;
      A.$$('[data-reveal-group]', scope).forEach(function (group) {
        A.$$('[data-reveal]', group).forEach(function (el, i) {
          if (!el.style.getPropertyValue('--i')) el.style.setProperty('--i', i);
        });
      });
      var pending = A.$$('[data-reveal]:not(.is-in)', scope);
      if (!pending.length) return;
      if (A.reducedMotion()) { pending.forEach(function (el) { el.classList.add('is-in'); }); return; }
      A.inView(pending, function (_, el) { el.classList.add('is-in'); }, { once: true, threshold: 0.12 });
    },

    /* Accessible text split. Screen readers get one clean copy of the text
       (visually hidden); the animated spans are aria-hidden.
       opts.by: 'chars' (default) | 'words'
       Returns the array of created .a-char (or .a-word) spans, each with --i set. */
    splitText: function (el, opts) {
      opts = opts || {};
      var by = opts.by || 'chars';
      if (el.getAttribute('data-split') === 'done') {
        return A.$$(by === 'words' ? '.a-word' : '.a-char', el);
      }
      var cjk = /[　-ヿ㐀-鿿豈-﫿＀-￯]/;
      var out = [];
      var i = 0;
      var sr = d.createElement('span');
      sr.className = 'a-sr-only';
      sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();
      var vis = d.createElement('span');
      vis.setAttribute('aria-hidden', 'true');
      vis.className = 'a-split';

      function makeChar(ch) {
        var s = d.createElement('span');
        s.className = 'a-char';
        s.textContent = ch;
        s.style.setProperty('--i', i++);
        s.style.display = 'inline-block';
        out.push(s);
        return s;
      }
      function splitInto(text, parent) {
        text.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { parent.appendChild(d.createTextNode(' ')); return; }
          if (by === 'words') {
            var wd = d.createElement('span');
            wd.className = 'a-word';
            wd.textContent = part;
            wd.style.display = 'inline-block';
            wd.style.setProperty('--i', i++);
            out.push(wd);
            parent.appendChild(wd);
            return;
          }
          if (cjk.test(part)) {            // CJK has no spaces: let each glyph wrap freely
            Array.from(part).forEach(function (ch) { parent.appendChild(makeChar(ch)); });
            return;
          }
          var word = d.createElement('span');
          word.className = 'a-word';
          word.style.display = 'inline-block';
          word.style.whiteSpace = 'nowrap';
          Array.from(part).forEach(function (ch) { word.appendChild(makeChar(ch)); });
          parent.appendChild(word);
        });
      }
      function walk(node, parent) {
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          if (child.nodeType === 3) splitInto(child.nodeValue, parent);
          else if (child.nodeType === 1) {
            if (child.tagName === 'BR') { parent.appendChild(d.createElement('br')); return; }
            var clone = child.cloneNode(false);
            parent.appendChild(clone);
            walk(child, clone);
          }
        });
      }
      walk(el, vis);
      el.textContent = '';
      el.appendChild(sr);
      el.appendChild(vis);
      el.setAttribute('data-split', 'done');
      el.style.setProperty('--n', out.length);
      return out;
    },

    /* rAF loop that only runs while `el` is on screen, the tab is visible and
       motion is allowed. step(dtMs, timeMs). Returns { stop, update }. */
    loop: function (el, step) {
      var running = false, onScreen = true, raf = 0, last = 0;
      function frame(t) {
        var dt = last ? Math.min(t - last, 64) : 16.7;
        last = t;
        step(dt, t);
        raf = w.requestAnimationFrame(frame);
      }
      function update() {
        var should = onScreen && !d.hidden && !A.reducedMotion();
        if (should && !running) { running = true; last = 0; raf = w.requestAnimationFrame(frame); }
        else if (!should && running) { running = false; w.cancelAnimationFrame(raf); }
      }
      var io = null;
      if ('IntersectionObserver' in w) {
        io = new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; update(); });
        io.observe(el);
      }
      d.addEventListener('visibilitychange', update);
      A.onMotionChange(update);
      update();
      return {
        update: update,
        stop: function () {
          if (io) io.disconnect();
          running = false; w.cancelAnimationFrame(raf);
          d.removeEventListener('visibilitychange', update);
        }
      };
    },

    /* Canvas helper: size a canvas to its CSS box at a capped devicePixelRatio. */
    fitCanvas: function (canvas, maxDpr) {
      var dpr = Math.min(w.devicePixelRatio || 1, maxDpr || 2);
      var r = canvas.getBoundingClientRect();
      var cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      var ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx: ctx, width: r.width, height: r.height, dpr: dpr };
    },

    /* Read a CSS custom property from :root (resolved for the current theme). */
    cssVar: function (name, el) {
      return getComputedStyle(el || root).getPropertyValue(name).trim();
    }
  };

  /* Keep motion listeners informed when the OS setting changes. */
  onMQ(mqReduce, function () { if (A.reducedMotion()) A.reveal(); emit('motion', A.reducedMotion()); });

  /* Sync theme/motion from a parent page (the gallery previews components in iframes)
     and across tabs. */
  w.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || typeof m !== 'object') return;
    if (m.type === 'anime-ui:theme') A.theme.set(m.theme, { persist: false });
    if (m.type === 'anime-ui:motion') A.setMotion(!!m.reduce, { persist: false });
  });
  w.addEventListener('storage', function (e) {
    if (e.key === THEME_KEY && e.newValue && THEMES.indexOf(e.newValue) > -1 && e.newValue !== A.theme.get()) {
      A.theme.set(e.newValue, { persist: false });
    }
  });

  if (w.self !== w.top) root.classList.add('in-frame');

  w.AnimeUI = A;
  A.ready(function () { A.reveal(); });
})(window, document);
