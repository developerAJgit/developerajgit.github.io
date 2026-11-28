/* =====================================================================
   Impact frame, onomatopoeia and shockwave  (needs impact.css)
   ---------------------------------------------------------------------
   The "hit" moment from fight scenes: the target shakes, colours invert
   for a few frames, a ring bursts out and a sound word pops up.

   Markup (auto, on click):
     <button data-fx-impact>Strike</button>             random sound word
     <button data-fx-impact="バン!">Strike</button>      your own word
     <div data-fx-shockwave>…</div>                      ring only

   JS:
     AnimeFX.impact(el, { text: 'ドン!', x, y, flash: true, shake: true, ring: true });
     AnimeFX.impact(document.body)        whole-page impact frame
     AnimeFX.onomatopoeia('ゴゴゴ', x, y)
     AnimeFX.shockwave(x, y, { size: 260 })
   x / y are viewport coordinates (e.g. event.clientX / clientY).
   ===================================================================== */
(function (g) {
  'use strict';
  var FX = g.AnimeFX = g.AnimeFX || {};
  var WORDS = ['ドン!', 'バン!', 'ドドド', 'ゴゴゴ', 'ズバッ', 'バキッ', 'BAM!', 'POW!'];

  function centre(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function spawn(cls, x, y, life) {
    var n = document.createElement('span');
    n.className = cls; n.setAttribute('aria-hidden', 'true');
    n.style.left = x + 'px'; n.style.top = y + 'px';
    // Appended to <html>, not <body>, so a shaking (transformed) body cannot drag fixed layers with it
    document.documentElement.appendChild(n);
    setTimeout(function () { n.remove(); }, life);
    return n;
  }

  function onomatopoeia(text, x, y, opts) {
    var o = opts || {};
    var n = spawn('fx-ono', x, y, 1100);
    n.textContent = text || WORDS[Math.floor(Math.random() * WORDS.length)];
    n.style.setProperty('--rot', (o.rotate != null ? o.rotate : (Math.random() * 22 - 11)) + 'deg');
    if (o.size) n.style.setProperty('--fx-ono-size', o.size);
    return n;
  }

  function shockwave(x, y, opts) {
    var o = opts || {};
    [spawn('fx-shock', x, y, 800), spawn('fx-shock is-2', x, y, 900)].forEach(function (n) {
      if (o.size) n.style.setProperty('--fx-shock-size', o.size + 'px');
      if (o.color) n.style.setProperty('--fx-shock', o.color);
    });
  }

  function impact(el, opts) {
    var o = Object.assign({ text: null, flash: true, shake: true, ring: true, word: true }, opts || {});
    el = el || document.body;
    var page = el === document.body || el === document.documentElement;
    var p = (o.x != null && o.y != null) ? { x: o.x, y: o.y }
      : page ? { x: g.innerWidth / 2, y: g.innerHeight / 2 } : centre(el);

    if (o.shake) {
      var target = page ? document.body : el;
      target.classList.remove('fx-impact-shake'); void target.offsetWidth;
      target.classList.add('fx-impact-shake');
      setTimeout(function () { target.classList.remove('fx-impact-shake'); }, 450);
    }
    if (o.flash) {
      var f = document.createElement('span');
      f.className = 'fx-impact-flash' + (page ? ' is-page' : '');
      f.setAttribute('aria-hidden', 'true');
      if (!page && getComputedStyle(el).position === 'static') el.style.position = 'relative';
      (page ? document.documentElement : el).appendChild(f);
      setTimeout(function () { f.remove(); }, 400);
    }
    if (o.ring) shockwave(p.x, p.y, o);
    if (o.word) onomatopoeia(o.text, p.x, p.y, o);
  }

  FX.impact = impact;
  FX.onomatopoeia = onomatopoeia;
  FX.shockwave = shockwave;

  document.addEventListener('click', function (e) {
    var hit = e.target.closest && e.target.closest('[data-fx-impact], [data-fx-shockwave]');
    if (!hit) return;
    var x = e.clientX, y = e.clientY;
    if (!x && !y) { var c = centre(hit); x = c.x; y = c.y; } // keyboard activation
    if (hit.hasAttribute('data-fx-impact')) impact(hit, { text: hit.getAttribute('data-fx-impact') || null, x: x, y: y });
    else shockwave(x, y);
  });
})(window);
