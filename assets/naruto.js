/* Shinobi layer · 忍
   Hand-seal Jutsu Lab, chakra spiral charge button, shuriken throws,
   mission stamps, theme sync with the Anime UI kit, and a ramen easter egg.
   Vanilla, no globals besides window.Shinobi. Respects reduced motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  var FX = window.AnimeFX || {};
  var RM = function () { return (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || root.getAttribute('data-motion') === 'reduce'; };
  var FINE = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (FINE) root.classList.add('shinobi-cursor');

  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function centre(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  /* ---------- Theme sync between the site switcher and AnimeUI ---------- */
  var THEMES = ['leaf', 'midnight', 'ember', 'jade', 'sakura', 'manga'];
  function setTheme(id) {
    if (window.AnimeUI && window.AnimeUI.theme) window.AnimeUI.theme.set(id);
    if (window.setSiteTheme) window.setSiteTheme(id, true);
  }
  document.addEventListener('anime:theme', function (e) {
    var id = e.detail && (e.detail.theme || e.detail);
    if (typeof id === 'string' && window.setSiteTheme) window.setSiteTheme(id, false);
  });

  /* ---------- Toast ---------- */
  var toastEl = null, toastT = 0;
  function toast(jp, msg) {
    if (!toastEl) { toastEl = h('div', 'ninja-toast'); toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = '';
    if (jp) { var b = h('b', '', jp); b.setAttribute('lang', 'ja'); b.setAttribute('aria-hidden', 'true'); toastEl.appendChild(b); }
    toastEl.appendChild(document.createTextNode(msg));
    toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  /* ---------- Small effects ---------- */
  function smoke(x, y) {
    if (RM()) return;
    var s = h('div', 'smoke'); s.setAttribute('aria-hidden', 'true'); s.style.left = x + 'px'; s.style.top = y + 'px';
    for (var i = 0; i < 9; i++) {
      var p = h('i'), a = Math.random() * 6.28, d = 30 + Math.random() * 50;
      p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d + 'px');
      p.style.animationDelay = (Math.random() * 120) + 'ms';
      s.appendChild(p);
    }
    root.appendChild(s); setTimeout(function () { s.remove(); }, 1200);
  }
  function hit(text, x, y, el) {
    if (FX.impact && el) FX.impact(el, { text: text, x: x, y: y });
    else if (FX.onomatopoeia) FX.onomatopoeia(text, x, y);
  }
  function gust() { window.dispatchEvent(new Event('leaf:gust')); }

  /* ---------- Chakra spiral (hold to charge) ---------- */
  function chakraSpiral(btn) {
    var DUR = 1200, level = 0, t0 = 0, raf = 0, holding = false;
    function set(v) { level = v; btn.style.setProperty('--charge', v.toFixed(3)); }
    function step(ts) { if (!t0) t0 = ts; set(Math.min(1, (ts - t0) / DUR)); if (holding) raf = requestAnimationFrame(step); }
    function down(e) {
      if (holding || (e.button != null && e.button > 0)) return;
      holding = true; t0 = 0; btn.classList.add('is-charging');
      if (e.pointerId != null && btn.setPointerCapture) try { btn.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      raf = requestAnimationFrame(step);
    }
    function up() {
      if (!holding) return;
      holding = false; cancelAnimationFrame(raf); btn.classList.remove('is-charging');
      var lv = level; set(0);
      if (lv >= 1) release();
      else if (lv > .15) { var c = centre(btn); if (FX.onomatopoeia) FX.onomatopoeia('プスッ', c.x, c.y - 30); toast('惜', 'Not enough chakra. Hold until the meter is full.'); }
      else toast('溜', 'Press and hold (or hold Space) to charge the chakra spiral.');
    }
    function release() {
      var from = centre(btn), target = $('.mvp-card') || document.body, to = centre(target);
      if (RM()) { hit('ドン!', to.x, to.y, target); toast('螺旋', 'Chakra spiral released. Let\'s build something.'); return; }
      var orb = h('div', 'rasen-fly'); orb.setAttribute('aria-hidden', 'true');
      orb.style.left = from.x + 'px'; orb.style.top = from.y + 'px';
      root.appendChild(orb);
      var anim = orb.animate([
        { transform: 'translate(0,0) scale(.4)' },
        { transform: 'translate(' + (to.x - from.x) * .5 + 'px,' + ((to.y - from.y) * .5 - 80) + 'px) scale(1)' },
        { transform: 'translate(' + (to.x - from.x) + 'px,' + (to.y - from.y) + 'px) scale(1.25)' }
      ], { duration: 520, easing: 'cubic-bezier(.4,0,.6,1)' });
      anim.onfinish = function () {
        orb.remove();
        hit('ドン!', to.x, to.y, target);
        if (FX.shockwave) FX.shockwave(to.x, to.y, { size: 420 });
        gust();
        toast('螺旋', 'Chakra spiral released. Let\'s build something.');
      };
    }
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', function () { holding = false; cancelAnimationFrame(raf); btn.classList.remove('is-charging'); set(0); });
    btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(e); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(); } });
    btn.addEventListener('click', function (e) { e.preventDefault(); });
    window.Shinobi.spiral = release;
  }

  /* ---------- Jutsu Lab ---------- */
  var SEALS = [
    ['子', 'Rat', '1'], ['丑', 'Ox', '2'], ['寅', 'Tiger', '3'], ['卯', 'Hare', '4'], ['辰', 'Dragon', '5'], ['巳', 'Snake', '6'],
    ['午', 'Horse', '7'], ['未', 'Ram', '8'], ['申', 'Monkey', '9'], ['酉', 'Bird', '0'], ['戌', 'Dog', '-'], ['亥', 'Boar', '=']
  ];
  var JUTSU = [
    { id: 'clone', name: 'Clone Deployment', jp: '分身', seq: ['Ram', 'Snake', 'Tiger'], cost: 20, desc: 'Clones the solution into Dev, Test and Prod.' },
    { id: 'storm', name: 'Leaf Storm', jp: '木の葉', seq: ['Dragon', 'Hare'], cost: 10, desc: 'Back to the Leaf theme, with a gust of wind.' },
    { id: 'transform', name: 'Transformation', jp: '変化', seq: ['Dog', 'Boar', 'Ram'], cost: 15, desc: 'Transforms the whole site into another theme.' },
    { id: 'spiral', name: 'Chakra Spiral', jp: '螺旋', seq: ['Horse', 'Tiger'], cost: 30, desc: 'Fires a spinning ball of chakra.' },
    { id: 'summon', name: 'Summoning', jp: '口寄せ', seq: ['Boar', 'Dog', 'Bird', 'Monkey', 'Ram'], cost: 25, desc: 'Summons the command scroll (also Ctrl/⌘ K).' },
    { id: 'sub', name: 'Substitution', jp: '変わり身', seq: ['Tiger', 'Boar', 'Ox', 'Dog', 'Snake'], cost: 20, desc: 'Swaps the headline for a log. Classic.' },
    { id: 'fire', name: 'Fire Style', jp: '火遁', seq: ['Snake', 'Ram', 'Monkey', 'Boar', 'Horse', 'Tiger'], cost: 35, desc: 'Sets the site ablaze in the Fire Style theme.' }
  ];
  function jutsuLab(host) {
    var board = $('.jutsu-board', host), sealsEl = $('.seals', host), seqEl = $('.seq', host), logEl = $('.jutsu-log', host), list = $('.scroll-list', host);
    var bar = $('.chakra-bar i', host), out = $('.chakra-row output', host);
    var seq = [], chakra = 100, learned = {}, lastSeal = 0;
    try { learned = JSON.parse(localStorage.getItem('shinobi-learned') || '{}') || {}; } catch (e) { learned = {}; }

    function setChakra(v) { chakra = Math.max(0, Math.min(100, v)); bar.style.transform = 'scaleX(' + chakra / 100 + ')'; out.textContent = Math.round(chakra); }
    setInterval(function () { if (chakra < 100) setChakra(chakra + 2); }, 400);

    function log(html, cls) {
      var p = h('p', cls || ''); p.innerHTML = html; logEl.appendChild(p);
      while (logEl.children.length > 30) logEl.removeChild(logEl.firstChild);
      logEl.scrollTop = logEl.scrollHeight;
    }

    SEALS.forEach(function (s) {
      var b = h('button', 'seal'); b.type = 'button'; b.setAttribute('data-seal', s[1]); b.setAttribute('aria-label', s[1] + ' seal');
      var k = h('b', '', s[0]); k.setAttribute('lang', 'ja'); k.setAttribute('aria-hidden', 'true');
      var kb = h('kbd', '', s[2]); kb.setAttribute('aria-hidden', 'true');
      b.appendChild(k); b.appendChild(h('span', '', s[1])); b.appendChild(kb);
      b.addEventListener('click', function () { weave(s[1], b); });
      sealsEl.appendChild(b);
    });

    JUTSU.forEach(function (j) {
      var c = h('article', 'jutsu-card'); c.setAttribute('data-jutsu', j.id);
      var t = h('h4'); t.appendChild(document.createTextNode(j.name + ' '));
      var sm = h('small', '', j.jp); sm.setAttribute('lang', 'ja'); t.appendChild(sm);
      var r = h('button', 'recipe'); r.type = 'button'; r.setAttribute('aria-label', 'Perform ' + j.name + ': ' + j.seq.join(', '));
      j.seq.forEach(function (n) { var s = SEALS.filter(function (x) { return x[1] === n; })[0]; var i = h('i', '', s[0]); i.title = n; r.appendChild(i); });
      r.addEventListener('click', function () { perform(j); });
      c.appendChild(t); c.appendChild(h('p', '', j.desc + ' · ' + j.cost + ' chakra')); c.appendChild(r);
      if (learned[j.id]) c.classList.add('learned');
      list.appendChild(c);
    });

    function render() {
      seqEl.innerHTML = '';
      seq.forEach(function (n) { var s = SEALS.filter(function (x) { return x[1] === n; })[0]; var i = h('i', '', s[0]); i.title = n; seqEl.appendChild(i); });
    }
    function weave(name, btn) {
      if (chakra < 3) { log('Out of chakra. Rest a moment (or eat some ramen).', 'err'); return; }
      setChakra(chakra - 3);
      lastSeal = Date.now();
      seq.push(name); if (seq.length > 8) seq.shift();
      if (btn) { btn.classList.add('hit'); setTimeout(function () { btn.classList.remove('hit'); }, 140); }
      render();
      // Longest recipe first, so Fire Style (…Horse, Tiger) wins over Chakra Spiral (Horse, Tiger)
      var byLen = JUTSU.slice().sort(function (a, b) { return b.seq.length - a.seq.length; });
      for (var i = 0; i < byLen.length; i++) {
        var j = byLen[i], tail = seq.slice(-j.seq.length);
        if (tail.length === j.seq.length && tail.join() === j.seq.join()) { cast(j); return; }
      }
      if (seq.length >= 8) log('No technique matches <b>' + seq.join(' › ') + '</b>. Release and try a scroll on the right.', 'err');
    }
    var performing = false;
    function perform(j) {
      if (performing) return;
      performing = true; seq = []; render();
      var i = 0;
      (function next() {
        if (i >= j.seq.length) { performing = false; return; }
        var name = j.seq[i++], b = $('.seal[data-seal="' + name + '"]', sealsEl);
        weave(name, b);
        setTimeout(next, RM() ? 0 : 230);
      })();
    }
    function cast(j) {
      if (chakra < j.cost) { log('<b>' + j.name + '</b> needs ' + j.cost + ' chakra. Wait for it to recover.', 'err'); seq = []; setTimeout(render, 500); return; }
      setChakra(chakra - j.cost);
      var c = centre(board);
      smoke(c.x, c.y);
      log('<b>' + j.jp + '</b> ' + j.name + '!');
      EFFECTS[j.id](c);
      if (!learned[j.id]) {
        learned[j.id] = 1;
        try { localStorage.setItem('shinobi-learned', JSON.stringify(learned)); } catch (e) { /* storage unavailable */ }
        var card = $('.jutsu-card[data-jutsu="' + j.id + '"]', list); if (card) card.classList.add('learned');
        var n = Object.keys(learned).length;
        log('Technique learned. ' + n + ' of ' + JUTSU.length + ' mastered.');
        if (n === JUTSU.length) { toast('免許皆伝', 'All techniques mastered. You are hired... I mean, I\'m hireable.'); }
      }
      seq = []; setTimeout(render, 600);
    }

    var EFFECTS = {
      clone: function (c) {
        var envs = ['DEV', 'TEST', 'PROD'], w = window.innerWidth;
        envs.forEach(function (env, i) {
          var cl = h('div', 'clone', 'AG'); cl.setAttribute('aria-hidden', 'true');
          cl.style.left = (c.x - 37) + 'px'; cl.style.top = (c.y - 23) + 'px';
          root.appendChild(cl);
          var dx = (i - 1) * Math.min(220, w * .28), dy = -120 - (i === 1 ? 40 : 0);
          requestAnimationFrame(function () { requestAnimationFrame(function () { cl.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }); });
          setTimeout(function () { cl.textContent = env; smoke(c.x + dx, c.y + dy); }, RM() ? 0 : 700);
          setTimeout(function () { cl.style.opacity = '0'; }, 1700);
          setTimeout(function () { cl.remove(); }, 2300);
        });
        log('Solution package cloned → Dev ✓ Test ✓ Prod ✓ (managed, of course).');
      },
      storm: function () { setTheme('leaf'); setTimeout(gust, 60); log('The leaves answer. Theme: Leaf Shinobi.'); },
      transform: function () {
        var cur = root.getAttribute('data-theme'), opts = THEMES.filter(function (t) { return t !== cur; });
        var t = opts[(Math.random() * opts.length) | 0]; setTheme(t);
        log('Transformed into the <b>' + t + '</b> theme.');
      },
      spiral: function () { if (window.Shinobi.spiral) window.Shinobi.spiral(); log('Spinning chakra, compressed. Delivered to the MVP card.'); },
      summon: function () {
        var dlg = document.getElementById('cmdk');
        var trig = document.querySelector('[data-cmdk-open]');
        if (trig) trig.click(); else if (dlg && dlg.showModal) dlg.showModal();
        log('The command scroll appears. Try "theme", "work" or "email".');
      },
      sub: function () {
        var g = $('.hero h1 .gw') || $('.hero h1 .grad');
        if (!g) return;
        var keep = g.innerHTML;
        g.innerHTML = '<span class="sub-log">a wooden log.</span>';
        var c = centre(g); smoke(c.x, c.y);
        setTimeout(function () { var c2 = centre(g); smoke(c2.x, c2.y); g.innerHTML = keep; }, 2600);
        log('Headline substituted with a log. It holds up in production too.');
      },
      fire: function (c) {
        setTheme('ember');
        if (FX.onomatopoeia) FX.onomatopoeia('ゴォォ!', c.x, c.y - 60);
        if (FX.shockwave) FX.shockwave(c.x, c.y, { size: 520 });
        log('Fire Style! Theme set to Fire Style.');
      }
    };

    $('[data-jutsu-clear]', host).addEventListener('click', function () { seq = []; render(); log('Seals released.'); });
    $('[data-jutsu-random]', host).addEventListener('click', function () {
      var left = JUTSU.filter(function (j) { return !learned[j.id]; });
      perform((left.length ? left : JUTSU)[(Math.random() * (left.length || JUTSU.length)) | 0]);
    });

    // Keyboard: 1-0, -, = weave seals while the lab is on screen and nothing editable is focused
    var visible = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }, { threshold: .25 }).observe(host);
    document.addEventListener('keydown', function (e) {
      if (!visible || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      for (var i = 0; i < SEALS.length; i++) if (SEALS[i][2] === e.key) { e.preventDefault(); weave(SEALS[i][1], $('.seal[data-seal="' + SEALS[i][1] + '"]', sealsEl)); return; }
      if (e.key === 'Backspace' && seq.length) { e.preventDefault(); seq.pop(); render(); }
    });
    host.addEventListener('chakra:restore', function () { setChakra(100); log('Ramen eaten. Chakra 100.'); });
    log('Weave hand seals to cast techniques. Tip: click a recipe to auto-weave it.');
    setChakra(100);
  }

  /* ---------- Shuriken on background clicks ---------- */
  function shuriken(x, y) {
    var s = h('span', 'shuriken'); s.setAttribute('aria-hidden', 'true');
    var a = Math.random() * 6.28, d = 140 + Math.random() * 120;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--tx', Math.cos(a) * d + 'px'); s.style.setProperty('--ty', Math.sin(a) * d + 'px');
    root.appendChild(s); setTimeout(function () { s.remove(); }, 750);
  }
  var lastThrow = 0;
  document.addEventListener('pointerdown', function (e) {
    if (!FINE || RM() || e.button !== 0) return;
    if (e.target.closest && e.target.closest('a, button, input, textarea, select, label, [role="tab"], .pg, .card, .ra, dialog, .stat, .jutsu')) return;
    var now = Date.now(); if (now - lastThrow < 120) return; lastThrow = now;
    shuriken(e.clientX, e.clientY);
  }, { passive: true });

  /* ---------- Missions: accept / complete ---------- */
  $$('.work').forEach(function (card) {
    var b = h('button', 'accept', 'Accept mission'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () {
      var on = !card.classList.contains('accepted');
      card.classList.toggle('accepted', on); b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? 'Mission complete ✓' : 'Accept mission';
      if (on) { var c = centre(card); hit('完了!', c.x, c.y, card); }
      var done = $$('.work.accepted').length, all = $$('.work').length;
      if (on && done === all) toast('任務', 'All ' + all + ' missions complete. Promoted to Architect rank.');
    });
    card.appendChild(b);
  });

  /* ---------- Ramen easter egg: type "ramen" anywhere ---------- */
  var typed = '';
  document.addEventListener('keydown', function (e) {
    var t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (!e.key || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-12);
    if (/ramen$/.test(typed)) {
      typed = '';
      toast('ラーメン', 'Ramen break! Chakra fully restored.');
      var lab = document.getElementById('jutsu'); if (lab) lab.dispatchEvent(new Event('chakra:restore'));
      if (RM()) return;
      for (var i = 0; i < 18; i++) {
        var r = h('span', 'ramen', '🍜'); r.setAttribute('aria-hidden', 'true');
        r.style.left = Math.random() * 96 + 'vw'; r.style.animationDuration = (1.6 + Math.random() * 1.6) + 's'; r.style.animationDelay = (Math.random() * .6) + 's';
        root.appendChild(r); (function (n) { setTimeout(function () { n.remove(); }, 4000); })(r);
      }
    }
  });

  window.Shinobi = { toast: toast, smoke: smoke, setTheme: setTheme };
  var spiralBtn = $('[data-chakra-spiral]'); if (spiralBtn) chakraSpiral(spiralBtn);
  var lab = document.getElementById('jutsu'); if (lab) jutsuLab(lab);
})();
