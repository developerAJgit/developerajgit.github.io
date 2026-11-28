/* =====================================================================
   Kira-kira sparkles — four-point stars that twinkle around an element
   ---------------------------------------------------------------------
   Markup (auto):
     <span data-fx-sparkle>Microsoft MVP</span>
     <span data-fx-sparkle="hover">New</span>      only while hovered / focused

   JS:
     const s = AnimeFX.sparkle(el, { colors: ['#ffd166', '#fff'], rate: 380 });
     s.stop(); s.start();

   Options: colors, rate (ms between stars), size [min, max] px, spread
   (px the stars may sit outside the element). No dependencies.
   Respects prefers-reduced-motion (no sparkles).
   ===================================================================== */
(function (g) {
  'use strict';
  var FX = g.AnimeFX = g.AnimeFX || {};
  var reduced = function () { return g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches; };
  var STAR = 'M80 0C80 0 84.2846 41.2925 101.496 58.504C118.707 75.7154 160 80 160 80C160 80 118.707 84.2846 101.496 101.496C84.2846 118.707 80 160 80 160C80 160 75.7154 118.707 58.504 101.496C41.2925 84.2846 0 80 0 80C0 80 41.2925 75.7154 58.504 58.504C75.7154 41.2925 80 0 80 0Z';

  function css() {
    if (document.getElementById('fx-sparkle-css')) return;
    var st = document.createElement('style');
    st.id = 'fx-sparkle-css';
    st.textContent =
      '.fx-sparkle{position:absolute;pointer-events:none;z-index:2;animation:fx-sparkle-life .75s ease-in-out forwards}' +
      '.fx-sparkle svg{display:block;width:100%;height:100%;animation:fx-sparkle-spin .75s linear forwards}' +
      '@keyframes fx-sparkle-life{0%{transform:scale(0)}50%{transform:scale(1)}100%{transform:scale(0)}}' +
      '@keyframes fx-sparkle-spin{from{transform:rotate(0)}to{transform:rotate(180deg)}}';
    document.head.appendChild(st);
  }

  function sparkle(el, opts) {
    css();
    var o = Object.assign({ colors: null, rate: 420, size: [10, 22], spread: 10 }, opts || {});
    el.classList.add('fx-sparkle-host');
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    var timer = 0;

    function palette() {
      if (o.colors) return o.colors;
      var cs = getComputedStyle(el);
      return [cs.getPropertyValue('--accent-3').trim() || '#ffd166', cs.getPropertyValue('--accent').trim() || '#4cc9ff', '#ffffff'];
    }
    function one() {
      var r = el.getBoundingClientRect();
      var s = o.size[0] + Math.random() * (o.size[1] - o.size[0]);
      var c = palette(); c = c[Math.floor(Math.random() * c.length)];
      var n = document.createElement('span');
      n.className = 'fx-sparkle'; n.setAttribute('aria-hidden', 'true');
      n.style.width = n.style.height = s + 'px';
      n.style.left = (Math.random() * (r.width + o.spread * 2) - o.spread - s / 2) + 'px';
      n.style.top = (Math.random() * (r.height + o.spread * 2) - o.spread - s / 2) + 'px';
      n.innerHTML = '<svg viewBox="0 0 160 160"><path fill="' + c + '" d="' + STAR + '"/></svg>';
      el.appendChild(n);
      setTimeout(function () { n.remove(); }, 800);
    }
    function tick() { one(); timer = setTimeout(tick, o.rate * (0.5 + Math.random())); }

    var api = {
      start: function () { if (!timer && !reduced()) tick(); return api; },
      stop: function () { clearTimeout(timer); timer = 0; return api; },
      burst: function (n) { if (!reduced()) for (var i = 0; i < (n || 8); i++) setTimeout(one, i * 40); return api; }
    };
    return api;
  }

  FX.sparkle = sparkle;

  function auto() {
    document.querySelectorAll('[data-fx-sparkle]').forEach(function (el) {
      if (el.__fxSparkle) return;
      var s = el.__fxSparkle = sparkle(el);
      if (el.getAttribute('data-fx-sparkle') === 'hover') {
        ['pointerenter', 'focusin'].forEach(function (e) { el.addEventListener(e, s.start); });
        ['pointerleave', 'focusout'].forEach(function (e) { el.addEventListener(e, s.stop); });
      } else s.start();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})(window);
