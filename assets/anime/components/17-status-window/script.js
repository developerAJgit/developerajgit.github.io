/* =====================================================================
   17 · Status Window · ステータス                prefix .stat- / data-stat
   - Opens the window with a shutter when it scrolls into view.
   - Builds the hexagon (n-gon) radar and its "View as table" <table>
     from the skill list ([data-stat-skill] + data-rank, [data-stat-name],
     [data-stat-ev]), so the content lives in one place.
   - Types the system message ([data-stat-msg] > [data-stat-type]); the
     real text is always in an .a-sr-only span, the typed copy is aria-hidden.
   Reduced motion: window open, radar drawn, message complete, no timers.
   IIFE, no globals, any number of instances.
   ===================================================================== */
(function () {
  'use strict';
  var A = window.AnimeUI;
  if (!A) return;

  var NS = 'http://www.w3.org/2000/svg';
  var RANKS = ['D', 'C', 'B', 'A', 'S'];
  var W = 400, H = 300, CX = 200, CY = 150, R = 100, LABEL_GAP = 16;
  var ORIGIN = 'transform-origin:' + CX + 'px ' + CY + 'px';
  var TYPE_MS = 34;
  var uid = 0;

  function el(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }
  function pt(i, n, r) {
    var a = -Math.PI / 2 + i * 2 * Math.PI / n;
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  }
  function fmt(p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }
  function rankIndex(r) { var i = RANKS.indexOf(r); return i < 0 ? 0 : i; }

  function readSkills(root) {
    return A.$$('[data-stat-skill]', root).map(function (li) {
      var name = li.querySelector('[data-stat-name]');
      var ev = li.querySelector('[data-stat-ev]');
      var rank = String(li.getAttribute('data-rank') || 'D').trim().toUpperCase();
      if (RANKS.indexOf(rank) < 0) rank = 'D';
      return {
        li: li, rank: rank,
        name: name ? name.textContent.trim() : li.textContent.trim(),
        ev: ev ? ev.textContent.trim() : ''
      };
    });
  }

  /* ---------- Radar + table ---------- */
  function buildRadar(fig, skills) {
    var chart = fig.querySelector('[data-stat-chart]');
    var n = skills.length;
    if (!chart || n < 3) return null;
    chart.textContent = '';

    var svg = el('svg', { 'class': 'stat__svg', viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false' });
    var lv, i, pts;

    for (lv = 1; lv <= RANKS.length; lv++) {
      pts = [];
      for (i = 0; i < n; i++) pts.push(fmt(pt(i, n, R * lv / RANKS.length)));
      el('polygon', {
        'class': 'stat__ring' + (lv === RANKS.length ? ' stat__ring--outer' : ''),
        points: pts.join(' '), style: ORIGIN + ';--k:' + lv
      }, svg);
    }
    for (i = 0; i < n; i++) {
      var end = pt(i, n, R);
      el('line', { 'class': 'stat__axis', x1: CX, y1: CY, x2: end[0].toFixed(1), y2: end[1].toFixed(1), pathLength: 1, style: '--k:' + i }, svg);
    }
    /* rank letters along the mid-line between the first two axes */
    for (lv = 1; lv <= RANKS.length; lv++) {
      var a = pt(0, n, R * lv / RANKS.length), b = pt(1, n, R * lv / RANKS.length);
      el('text', {
        'class': 'stat__ringlabel', x: ((a[0] + b[0]) / 2 + 3).toFixed(1), y: ((a[1] + b[1]) / 2 + 2).toFixed(1)
      }, svg).textContent = RANKS[lv - 1];
    }

    var shape = el('g', { 'class': 'stat__shape', style: ORIGIN }, svg);
    pts = skills.map(function (s, k) { return pt(k, n, R * (rankIndex(s.rank) + 1) / RANKS.length); });
    el('polygon', { 'class': 'stat__area', points: pts.map(fmt).join(' ') }, shape);
    var vertices = pts.map(function (p, k) {
      return el('circle', {
        'class': 'stat__vertex stat__vertex--' + skills[k].rank.toLowerCase(),
        cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 5, style: '--k:' + k
      }, shape);
    });
    chart.appendChild(svg);

    var sweep = document.createElement('div');
    sweep.className = 'stat__sweep';
    sweep.setAttribute('aria-hidden', 'true');
    chart.appendChild(sweep);

    var labels = skills.map(function (s, k) {
      var p = pt(k, n, R + LABEL_GAP);
      var lab = document.createElement('span');
      lab.className = 'stat__axis-label stat__axis-label--' + s.rank.toLowerCase();
      lab.setAttribute('aria-hidden', 'true');
      lab.style.left = (p[0] / W * 100).toFixed(2) + '%';
      lab.style.top = (p[1] / H * 100).toFixed(2) + '%';
      lab.style.setProperty('--k', k);
      if (Math.abs(p[0] - CX) < 1) {
        lab.setAttribute('data-ax', 'c');
        lab.setAttribute('data-ay', p[1] < CY ? 't' : 'b');
      } else {
        lab.setAttribute('data-ax', p[0] > CX ? 'r' : 'l');
      }
      var badge = document.createElement('span');
      badge.className = 'stat__axis-rank';
      badge.textContent = s.rank;
      lab.appendChild(badge);
      lab.appendChild(document.createTextNode(s.name));
      chart.appendChild(lab);
      return lab;
    });

    chart.setAttribute('role', 'img');
    chart.setAttribute('aria-label', 'Skill radar. ' + skills.map(function (s) { return s.name + ': rank ' + s.rank; }).join(', ') + '.');

    /* Real table, shown by the toggle */
    var table = document.createElement('table');
    table.className = 'stat__table';
    table.id = 'stat-table-' + (++uid);
    table.hidden = true;
    var cap = table.createCaption();
    cap.className = 'a-sr-only';
    cap.textContent = 'Skill ranks with evidence';
    var head = table.createTHead().insertRow();
    ['Skill', 'Rank', 'Evidence'].forEach(function (t) {
      var th = document.createElement('th');
      th.scope = 'col';
      th.textContent = t;
      head.appendChild(th);
    });
    var body = table.createTBody();
    skills.forEach(function (s) {
      var row = body.insertRow();
      var th = document.createElement('th');
      th.scope = 'row';
      th.textContent = s.name;
      row.appendChild(th);
      var rk = row.insertCell();
      rk.className = 'stat__table-rank';
      rk.textContent = s.rank;
      row.insertCell().textContent = s.ev;
    });
    chart.parentNode.insertBefore(table, chart.nextSibling);

    var toggle = fig.querySelector('[data-stat-toggle]');
    if (toggle) {
      toggle.hidden = false;
      toggle.setAttribute('aria-controls', table.id + ' ' + (chart.id || (chart.id = 'stat-chart-' + uid)));
      toggle.addEventListener('click', function () {
        var showTable = table.hidden;
        table.hidden = !showTable;
        chart.hidden = showTable;
        toggle.textContent = showTable ? 'View as chart' : 'View as table';
      });
    }

    /* Hover a skill row (or an axis label) to highlight its axis */
    function hl(k, on) {
      skills[k].li.classList.toggle('is-hl', on);
      vertices[k].classList.toggle('is-hl', on);
      labels[k].classList.toggle('is-hl', on);
    }
    skills.forEach(function (s, k) {
      [s.li, labels[k]].forEach(function (target) {
        target.addEventListener('pointerenter', function () { hl(k, true); });
        target.addEventListener('pointerleave', function () { hl(k, false); });
      });
    });

    return { chart: chart };
  }

  /* ---------- Typewriter ---------- */
  function setupMsg(msg) {
    var target = msg.querySelector('[data-stat-type]');
    if (!target) return null;
    var chars = Array.from ? Array.from(target.textContent) : target.textContent.split('');
    var full = chars.join('');
    var caret = msg.querySelector('.stat__caret');
    var timer = 0;
    var typed, rest;

    function finish() {
      clearTimeout(timer);
      target.textContent = full;
      if (caret) target.parentNode.insertBefore(caret, target.nextSibling);
      msg.classList.remove('is-typing');
      msg.classList.add('is-typed');
    }
    function start() {
      if (msg.classList.contains('is-typed') || msg.classList.contains('is-typing')) return;
      if (A.reducedMotion()) { finish(); return; }
      /* typed text + invisible remainder keeps the line length stable (no layout shift) */
      target.textContent = '';
      typed = document.createTextNode('');
      rest = document.createElement('span');
      rest.className = 'stat__rest';
      rest.textContent = full;
      target.appendChild(typed);
      if (caret) target.appendChild(caret);   /* caret follows the typed text while typing */
      target.appendChild(rest);
      msg.classList.add('is-typing');
      var i = 0;
      (function step() {
        i++;
        typed.nodeValue = chars.slice(0, i).join('');
        rest.textContent = chars.slice(i).join('');
        if (i >= chars.length) { finish(); return; }
        timer = setTimeout(step, chars[i - 1] === ' ' ? TYPE_MS * 2 : TYPE_MS);
      })();
    }
    return { el: msg, start: start, finish: finish };
  }

  /* ---------- Instance ---------- */
  function init(root) {
    if (root.hasAttribute('data-stat-ready')) return;
    root.setAttribute('data-stat-ready', '');

    var skills = readSkills(root);
    var fig = root.querySelector('[data-stat-radar]');
    var radar = fig ? buildRadar(fig, skills) : null;
    if (radar) root.classList.add('stat--ready');
    var msgs = A.$$('[data-stat-msg]', root).map(setupMsg).filter(Boolean);
    var timers = [];
    var stops = [];

    function finishAll() {
      timers.forEach(clearTimeout);
      stops.forEach(function (stop) { stop(); });
      root.classList.remove('stat--anim');
      root.classList.add('is-open');
      if (radar) radar.chart.classList.add('is-drawn');
      msgs.forEach(function (m) { m.finish(); });
    }

    if (A.reducedMotion()) {
      finishAll();
    } else {
      root.classList.add('stat--anim');
      void root.offsetWidth;                 /* commit the closed / undrawn state before any transition */
      var margin = { threshold: 0, rootMargin: '0px 0px -15% 0px' };
      stops.push(A.inView(root, function () { root.classList.add('is-open'); }, margin));
      if (radar) {
        stops.push(A.inView(radar.chart, function () {
          timers.push(setTimeout(function () { radar.chart.classList.add('is-drawn'); }, 300));
        }, margin));
      }
      msgs.forEach(function (m) {
        stops.push(A.inView(m.el, function () {
          timers.push(setTimeout(m.start, root.classList.contains('is-open') ? 700 : 1100));
        }, margin));
      });
    }

    A.onMotionChange(function (reduced) { if (reduced) finishAll(); });
  }

  A.ready(function () { A.$$('[data-stat]').forEach(init); });
})();
