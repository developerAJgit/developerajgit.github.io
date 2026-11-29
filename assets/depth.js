/* Depth layer · 立体
   Pointer (and Android gyro) driven 3D: hero parallax scene, MVP card tilt,
   flip and holo glare, plus tilt + glare on glass cards.
   No dependencies; off with reduced motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  var RM = function () { return (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || root.getAttribute('data-motion') === 'reduce'; };
  var FINE = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- Hero parallax (--px / --py from -1 to 1) ---------- */
  var hero = document.querySelector('.hero');
  var heroOn = true, pending = null;
  function setHero(x, y) {
    if (!hero || RM()) return;
    pending = [x, y];
    requestAnimationFrame(function () {
      if (!pending) return;
      hero.style.setProperty('--px', pending[0].toFixed(3)); hero.style.setProperty('--py', pending[1].toFixed(3));
      pending = null;
    });
  }
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(function (en) { heroOn = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);
  if (FINE) window.addEventListener('pointermove', function (e) {
    if (!heroOn) return;
    setHero(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  }, { passive: true });

  /* ---------- MVP card: tilt, idle sway, flip ---------- */
  var wrap = document.querySelector('.mvp-wrap'), flip = wrap && wrap.querySelector('.mvp-flip');
  if (flip) {
    var front = flip.querySelector('.mvp-card'), back = flip.querySelector('.mvp-back');
    var idle = function (on) { flip.classList.toggle('idle', on && !RM()); };
    var tiltTo = function (x, y) { // x, y in -0.5…0.5
      flip.style.setProperty('--rx', (-y * 18).toFixed(2) + 'deg');
      flip.style.setProperty('--ry', (x * 22).toFixed(2) + 'deg');
      flip.style.setProperty('--tx', (x * 2).toFixed(3)); flip.style.setProperty('--ty', (y * 2).toFixed(3));
      flip.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); flip.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
    };
    var reset = function () {
      flip.classList.remove('tilting');
      ['--rx', '--ry'].forEach(function (p) { flip.style.setProperty(p, '0deg'); });
      flip.style.setProperty('--tx', '0'); flip.style.setProperty('--ty', '0');
      setTimeout(function () { if (!flip.classList.contains('tilting')) { flip.style.removeProperty('--rx'); flip.style.removeProperty('--ry'); idle(true); } }, 650);
    };
    idle(true);
    if (FINE) {
      wrap.addEventListener('pointermove', function (e) {
        if (RM()) return;
        var r = wrap.getBoundingClientRect();
        idle(false); flip.classList.add('tilting');
        tiltTo(clamp((e.clientX - r.left) / r.width - .5, -.5, .5), clamp((e.clientY - r.top) / r.height - .5, -.5, .5));
      });
      wrap.addEventListener('pointerleave', reset);
    }
    var setFlipped = function (on) {
      flip.classList.toggle('flipped', on);
      front.setAttribute('aria-hidden', String(on)); back.setAttribute('aria-hidden', String(!on));
      if (on) { front.setAttribute('inert', ''); back.removeAttribute('inert'); }
      else { back.setAttribute('inert', ''); front.removeAttribute('inert'); }
      var target = (on ? back : front).querySelector('[data-flip]');
      setTimeout(function () { if (target) target.focus({ preventScroll: true }); }, RM() ? 0 : 450);
      if (window.Shinobi && window.Shinobi.smoke && !RM()) { var r = flip.getBoundingClientRect(); window.Shinobi.smoke(r.left + r.width / 2, r.top + r.height / 2); }
    };
    flip.querySelectorAll('[data-flip]').forEach(function (b) {
      b.addEventListener('click', function () { setFlipped(!flip.classList.contains('flipped')); });
    });
    document.addEventListener('anime:motion', function () { idle(!flip.classList.contains('tilting')); });
  }

  /* ---------- Gyro on phones that allow it without a prompt (Android) ---------- */
  if (!FINE && 'DeviceOrientationEvent' in window && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    var base = null;
    window.addEventListener('deviceorientation', function (e) {
      if (RM() || e.beta == null) return;
      if (!base) base = { b: e.beta, g: e.gamma };
      var x = clamp((e.gamma - base.g) / 30, -1, 1), y = clamp((e.beta - base.b) / 30, -1, 1);
      if (heroOn) setHero(x, y);
      if (flip && heroOn) {
        flip.classList.remove('idle'); flip.classList.add('tilting');
        flip.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg'); flip.style.setProperty('--ry', (x * 14).toFixed(2) + 'deg');
        flip.style.setProperty('--tx', x.toFixed(3)); flip.style.setProperty('--ty', y.toFixed(3));
        flip.style.setProperty('--gx', ((x + 1) * 50).toFixed(1) + '%'); flip.style.setProperty('--gy', ((y + 1) * 50).toFixed(1) + '%');
      }
    }, { passive: true });
  }

  /* ---------- Tilt + glare on glass cards (Dojo mode only) ---------- */
  if (!FINE || root.getAttribute('data-mode') !== 'dojo') return;
  var SEL = '.card:not(.jutsu-board), .principles li, .contact-card, .scroll-card, .stats > div, .cred-summary > div, .impact > div, .jutsu-card';
  function attach(el) {
    if (el.__tilt || el.closest('.pg, .stat')) return;
    el.__tilt = 1;
    el.classList.add('tilt3d');
    var g = document.createElement('span'); g.className = 'glare3d'; g.setAttribute('aria-hidden', 'true');
    el.appendChild(g);
    var max = el.offsetWidth > 420 ? 5 : 9, t = 0;
    el.addEventListener('pointermove', function (e) {
      if (RM()) return;
      var r = el.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width - .5, -.5, .5), y = clamp((e.clientY - r.top) / r.height - .5, -.5, .5);
      clearTimeout(t); el.classList.remove('settle'); el.classList.add('tilting');
      el.style.transform = 'perspective(900px) rotateX(' + (-y * max * 2).toFixed(2) + 'deg) rotateY(' + (x * max * 2).toFixed(2) + 'deg) translateY(-4px) translateZ(0)';
      el.style.setProperty('--tx', (x * 2).toFixed(3)); el.style.setProperty('--ty', (y * 2).toFixed(3));
      el.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); el.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', function () {
      el.classList.remove('tilting'); el.classList.add('settle');
      el.style.transform = ''; el.style.setProperty('--tx', '0'); el.style.setProperty('--ty', '0');
      t = setTimeout(function () { el.classList.remove('settle'); }, 650);
    });
  }
  function scan() { document.querySelectorAll(SEL).forEach(attach); }
  scan();
  // Featured article cards and technique scrolls are built by other scripts; pick them up as they appear
  if ('MutationObserver' in window) {
    ['scrolls', 'jutsu'].forEach(function (id) { var n = document.getElementById(id); if (n) new MutationObserver(scan).observe(n, { childList: true, subtree: true }); });
  }
})();
