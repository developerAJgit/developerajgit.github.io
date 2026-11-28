/* =====================================================================
   Power-up (charge) button  (needs power-up.css; impact.js optional)
   ---------------------------------------------------------------------
   Markup (auto):
     <button data-fx-powerup>Hold to charge</button>
     <button data-fx-powerup="1800">Slower charge (ms)</button>

   JS:
     AnimeFX.powerUp(button, { duration: 1200, onRelease: (level) => {} });
   The button also dispatches a `fx:powerup` event with detail.level (0–1)
   on release. When impact.js is loaded a full charge ends in a shockwave
   and a sound word. Works with mouse, touch and keyboard (hold Space/Enter).
   ===================================================================== */
(function (g) {
  'use strict';
  var FX = g.AnimeFX = g.AnimeFX || {};

  function powerUp(btn, opts) {
    if (btn.__fxPower) return btn.__fxPower;
    var o = Object.assign({ duration: Number(btn.getAttribute('data-fx-powerup')) || 1200, words: ['MAX!', '全開!', 'ドン!'], onRelease: null }, opts || {});
    btn.classList.add('fx-powerup');
    var level = 0, raf = 0, t0 = 0, holding = false;

    function set(v) {
      level = v;
      btn.style.setProperty('--charge', v.toFixed(3));
      btn.classList.toggle('is-hot', v > 0.45);
      btn.classList.toggle('is-full', v >= 1);
    }
    function step(ts) {
      if (!t0) t0 = ts;
      set(Math.min(1, (ts - t0) / o.duration));
      if (holding) raf = requestAnimationFrame(step);
    }
    function down(e) {
      if (holding || (e.button != null && e.button !== 0)) return;
      holding = true; t0 = 0;
      btn.classList.add('is-charging'); btn.classList.remove('is-released');
      raf = requestAnimationFrame(step);
    }
    function up() {
      if (!holding) return;
      holding = false; cancelAnimationFrame(raf);
      btn.classList.remove('is-charging', 'is-hot');
      var final = level;
      if (final >= 1) {
        btn.classList.add('is-released');
        if (FX.impact) {
          var r = btn.getBoundingClientRect();
          FX.impact(btn, { x: r.left + r.width / 2, y: r.top + r.height / 2, text: o.words[Math.floor(Math.random() * o.words.length)], flash: false });
        }
      }
      btn.dispatchEvent(new CustomEvent('fx:powerup', { bubbles: true, detail: { level: final } }));
      if (o.onRelease) o.onRelease(final);
      // drain the gauge
      var start = level, ts0 = performance.now();
      (function drain(ts) {
        var k = Math.min(1, (ts - ts0) / 350);
        set(start * (1 - k));
        if (k < 1 && !holding) requestAnimationFrame(drain);
      })(ts0);
    }

    btn.addEventListener('pointerdown', function (e) { down(e); btn.setPointerCapture && btn.setPointerCapture(e.pointerId); });
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down({}); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });
    btn.addEventListener('contextmenu', function (e) { if (holding) e.preventDefault(); });

    return (btn.__fxPower = { get level() { return level; } });
  }

  FX.powerUp = powerUp;
  function auto() { document.querySelectorAll('[data-fx-powerup]').forEach(function (el) { powerUp(el); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})(window);
