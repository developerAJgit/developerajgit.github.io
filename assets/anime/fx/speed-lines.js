/* =====================================================================
   Speed lines (集中線 / focus lines) — manga concentration lines
   ---------------------------------------------------------------------
   Draws flickering radial "focus" lines, or horizontal "motion" lines,
   on a canvas laid over any element. No dependencies.

   Markup (auto):
     <div data-fx-speed-lines>…</div>              always on
     <div data-fx-speed-lines="hover">…</div>      on hover / focus
     <div data-fx-speed-lines="horizontal">…</div> motion lines, always on

   JS:
     const fx = AnimeFX.speedLines(el, { mode: 'focus', color: '#fff' });
     fx.start(); fx.stop(); fx.burst(700); fx.destroy();

   Options: mode 'focus' | 'horizontal', color (defaults to --fx-line,
   then --accent, then #fff), count, inner (0–1 size of the clear centre),
   thickness [min, max] px, cx / cy (0–1 focal point), fps, opacity.
   Respects prefers-reduced-motion (draws one still frame, no flicker).
   ===================================================================== */
(function (g) {
  'use strict';
  var FX = g.AnimeFX = g.AnimeFX || {};
  var reduced = function () { return g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches; };

  function speedLines(host, opts) {
    var o = Object.assign({
      mode: 'focus', color: null, count: 150, inner: 0.42, thickness: [1.5, 9],
      cx: 0.5, cy: 0.5, fps: 22, opacity: 0.9, zIndex: 1
    }, opts || {});

    var cv = document.createElement('canvas');
    cv.className = 'fx-speed-lines';
    cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, {
      position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none',
      zIndex: String(o.zIndex), opacity: '0', transition: 'opacity .18s ease', borderRadius: 'inherit'
    });
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.appendChild(cv);

    var ctx = cv.getContext('2d');
    var w = 0, h = 0, raf = 0, last = 0, running = false, timer = 0;

    function size() {
      var r = host.getBoundingClientRect(), dpr = Math.min(g.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (running) draw();
    }
    var ro = new ResizeObserver(size); ro.observe(host); size();

    function colour() {
      if (o.color) return o.color;
      var cs = getComputedStyle(host);
      return cs.getPropertyValue('--fx-line').trim() || cs.getPropertyValue('--accent').trim() || '#fff';
    }
    function rnd(a, b) { return a + Math.random() * (b - a); }

    function drawFocus() {
      var cx = w * o.cx, cy = h * o.cy;
      var R = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) + 8;
      var ex = w * 0.5 * o.inner, ey = h * 0.5 * o.inner;
      ctx.beginPath();
      for (var i = 0; i < o.count; i++) {
        var a = Math.random() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        var edge = (ex * ey) / Math.sqrt(Math.pow(ey * c, 2) + Math.pow(ex * s, 2));
        var r0 = edge * rnd(0.85, 1.45);
        var t = rnd(o.thickness[0], o.thickness[1]);
        var ox = cx + c * R, oy = cy + s * R;
        ctx.moveTo(cx + c * r0, cy + s * r0);
        ctx.lineTo(ox - s * t, oy + c * t);
        ctx.lineTo(ox + s * t, oy - c * t);
        ctx.closePath();
      }
      ctx.fill();
    }

    function drawHorizontal() {
      var n = Math.round(o.count * 0.45);
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var y = Math.random() * h;
        var len = w * rnd(0.12, 0.55);
        var x = rnd(-len, w);
        var t = rnd(o.thickness[0], o.thickness[1]) * 0.35;
        ctx.moveTo(x, y);
        ctx.lineTo(x + len * 0.35, y - t);
        ctx.lineTo(x + len, y);
        ctx.lineTo(x + len * 0.35, y + t);
        ctx.closePath();
      }
      ctx.fill();
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = o.opacity;
      ctx.fillStyle = colour();
      if (o.mode === 'horizontal') drawHorizontal(); else drawFocus();
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (ts - last < 1000 / o.fps) return;
      last = ts; draw();
    }

    var api = {
      el: cv,
      options: o,
      start: function () {
        if (running) return api;
        running = true; cv.style.opacity = '1'; draw();
        if (!reduced()) raf = requestAnimationFrame(loop);
        return api;
      },
      stop: function () {
        running = false; cancelAnimationFrame(raf); cv.style.opacity = '0';
        return api;
      },
      burst: function (ms) {
        clearTimeout(timer); api.start();
        timer = setTimeout(api.stop, ms || 650);
        return api;
      },
      destroy: function () { api.stop(); clearTimeout(timer); ro.disconnect(); cv.remove(); }
    };
    return api;
  }

  FX.speedLines = speedLines;

  function auto() {
    document.querySelectorAll('[data-fx-speed-lines]').forEach(function (el) {
      if (el.__fxSpeed) return;
      var mode = el.getAttribute('data-fx-speed-lines');
      var fx = el.__fxSpeed = speedLines(el, { mode: mode === 'horizontal' ? 'horizontal' : 'focus' });
      if (mode === 'hover') {
        ['pointerenter', 'focusin'].forEach(function (e) { el.addEventListener(e, fx.start); });
        ['pointerleave', 'focusout'].forEach(function (e) { el.addEventListener(e, fx.stop); });
      } else {
        fx.start();
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})(window);
