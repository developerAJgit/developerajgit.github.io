/* =====================================================================
   ANIME UI KIT · 04 Command Palette · コマンド
   Classic IIFE, no globals. One controller per <dialog data-cmdk>.
   Commands are declared in markup (<ul data-cmdk-commands> inside the
   dialog), so the same script works for any site.

   Pattern: <dialog> + showModal(); ARIA combobox (input) controlling a
   listbox with groups; aria-activedescendant tracks the active option.
   ===================================================================== */
(function () {
  'use strict';
  var A = window.AnimeUI;
  if (!A) return;

  var isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || '');
  var RECENT_KEY = 'anime-cmdk-recent';
  var RECENT_MAX = 4;
  var ICONS = {
    goto: '<path d="M5 12h13M13 6l6 6-6 6"/>',
    motion: '<path d="M3 12c2.6-5.3 5.4-5.3 8 0s5.4 5.3 8 0"/><path d="M3 18h4M17 6h4"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    link: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13"/><path d="M17.5 14v4a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18V8A1.5 1.5 0 0 1 6 6.5h4"/>',
    download: '<path d="M12 4.5v10M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.goto) + '</svg>';
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function ls(fn) { try { return fn(window.localStorage); } catch (e) { return null; } }
  function typing(el) {
    return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }

  /* ---------- fuzzy subsequence match: { score, idx } or null ---------- */
  function fuzzy(q, text) {
    q = q.replace(/\s+/g, '');
    if (!q) return null;
    var t = text.toLowerCase(), best = null, start = t.indexOf(q.charAt(0));
    while (start > -1) {                                   // try every start, keep the best greedy run
      var idx = [start], prev = start, from = start + 1, score = 0, ok = true;
      if (start === 0 || /[\s\-·(/]/.test(t.charAt(start - 1))) score += 5;
      for (var i = 1; i < q.length; i++) {
        var f = t.indexOf(q.charAt(i), from);
        if (f < 0) { ok = false; break; }
        if (f === prev + 1) score += 6;                                 // consecutive run
        if (/[\s\-·(/]/.test(t.charAt(f - 1))) score += 5;             // word start
        score -= Math.min(4, f - from) * .6;                            // gap penalty
        idx.push(f); prev = f; from = f + 1;
      }
      if (!ok) break;
      if (!best || score > best.score) best = { score: score, idx: idx };
      start = t.indexOf(q.charAt(0), start + 1);
    }
    return best;
  }
  function highlight(text, idx) {
    if (!idx || !idx.length) return esc(text);
    var out = '', open = false;
    for (var i = 0; i < text.length; i++) {
      var hit = idx.indexOf(i) > -1;
      if (hit && !open) { out += '<mark>'; open = true; }
      if (!hit && open) { out += '</mark>'; open = false; }
      out += esc(text.charAt(i));
    }
    return out + (open ? '</mark>' : '');
  }

  /* ---------- shortcuts: "Alt+1", "Alt+Shift+2", "Alt+M" ---------- */
  function parseShortcut(s) {
    if (!s) return null;
    var parts = s.split('+'), key = parts.pop();
    return {
      alt: parts.indexOf('Alt') > -1, shift: parts.indexOf('Shift') > -1,
      code: /^\d$/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase(),
      keys: parts.map(function (m) { return m === 'Alt' ? (isMac ? '⌥' : 'Alt') : m === 'Shift' ? (isMac ? '⇧' : 'Shift') : m; }).concat(key.toUpperCase())
    };
  }

  /* ---------- toast (one per page) ---------- */
  var toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.querySelector('[data-cmdk-toast]');
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'cmdk-toast';
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');
        document.body.appendChild(toastEl);
      }
    }
    clearTimeout(toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 2600);
  }

  /* ---------- clipboard with fallback ---------- */
  function copyText(text) {
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacy(); });
    }
    return Promise.resolve(legacy());
  }

  var primary = null;
  var instances = [];

  function init(dialog) {
    if (dialog.__cmdk || typeof dialog.showModal !== 'function') return;
    var input = dialog.querySelector('[data-cmdk-input]');
    var list = dialog.querySelector('[data-cmdk-list]');
    if (!input || !list) return;
    var empty = dialog.querySelector('[data-cmdk-empty]');
    var emptyQ = dialog.querySelector('[data-cmdk-empty-q]');
    var count = dialog.querySelector('[data-cmdk-count]');
    var live = dialog.querySelector('[data-cmdk-live]');
    var scrim = dialog.querySelector('[data-cmdk-scrim]');
    var base = dialog.id || ('cmdk-' + (instances.length + 1));
    if (!dialog.id) dialog.id = base;
    if (!list.id) list.id = base + '-list';
    input.setAttribute('aria-controls', list.id);

    /* Commands from markup */
    var groupsJp = {};
    var cmds = A.$$('[data-cmdk-commands] > li', dialog).map(function (li) {
      var g = li.getAttribute('data-group') || 'Commands';
      if (li.getAttribute('data-group-jp')) groupsJp[g] = li.getAttribute('data-group-jp');
      return {
        id: li.getAttribute('data-id') || li.textContent.trim().toLowerCase().replace(/\W+/g, '-'),
        label: li.textContent.trim(),
        group: g,
        action: li.getAttribute('data-do') || 'goto',
        href: li.getAttribute('data-href') || '',
        value: li.getAttribute('data-value') || '',
        kana: li.getAttribute('data-kana') || '',
        keywords: li.getAttribute('data-keywords') || '',
        sc: parseShortcut(li.getAttribute('data-shortcut')),
        scRaw: li.getAttribute('data-shortcut') || ''
      };
    });
    var byId = {};
    cmds.forEach(function (c) { byId[c.id] = c; });

    var flat = [], active = -1, lastFocus = null, skipRestore = false, liveTimer = 0;

    function recent() {
      var r = ls(function (s) { return JSON.parse(s.getItem(RECENT_KEY) || '[]'); });
      return (Array.isArray(r) ? r : []).filter(function (id) { return byId[id]; }).slice(0, RECENT_MAX);
    }
    function pushRecent(id) {
      var r = recent().filter(function (x) { return x !== id; });
      r.unshift(id);
      ls(function (s) { s.setItem(RECENT_KEY, JSON.stringify(r.slice(0, RECENT_MAX))); });
    }

    function sections(q) {
      var out = [], order = [], map = {};
      function add(name, item) {
        if (!map[name]) { map[name] = []; order.push(name); }
        map[name].push(item);
      }
      if (!q) {
        recent().forEach(function (id) { add('Recent', { cmd: byId[id], idx: null, recent: true }); });
        cmds.forEach(function (c) { add(c.group, { cmd: c, idx: null }); });
      } else {
        var scored = [];
        cmds.forEach(function (c) {
          var m = fuzzy(q, c.label);
          if (m) { scored.push({ cmd: c, idx: m.idx, score: m.score }); return; }
          var k = fuzzy(q, c.keywords + ' ' + c.group + ' ' + c.kana);
          if (k) scored.push({ cmd: c, idx: null, score: k.score - 8 });
        });
        scored.forEach(function (s, i) { s.order = i; });
        scored.sort(function (a, b) { return (b.score - a.score) || (a.order - b.order); });
        scored.forEach(function (s) { add(s.cmd.group, s); });
      }
      order.forEach(function (name) { out.push({ name: name, items: map[name] }); });
      return out;
    }

    function state(c) {
      if (c.action === 'theme' && A.theme.get() === c.value) return 'Current';
      if (c.action === 'motion') return A.reducedMotion() ? 'On' : 'Off';
      return '';
    }

    function optionHTML(item, id) {
      var c = item.cmd, st = state(c);
      var ico = c.action === 'theme'
        ? '<span class="cmdk-swatch" data-theme="' + esc(c.value) + '" aria-hidden="true"></span>'
        : '<span class="cmdk-ico">' + icon(c.action) + '</span>';
      var keys = c.sc ? '<span class="cmdk-keys" aria-hidden="true">' + c.sc.keys.map(function (k) { return '<kbd>' + esc(k) + '</kbd>'; }).join('') + '</span>' : '<span></span>';
      return '<div class="cmdk-opt" role="option" aria-selected="false"' + (id ? ' id="' + id + '"' : '') +
        (c.scRaw ? ' aria-keyshortcuts="' + esc(c.scRaw) + '"' : '') + ' data-cmdk-id="' + esc(c.id) + '">' +
        ico +
        '<span class="cmdk-label">' + highlight(c.label, item.idx) + (st ? '<span class="cmdk-state">' + st + '</span>' : '') + '</span>' +
        (c.kana ? '<span class="cmdk-kana" lang="ja" aria-hidden="true">' + esc(c.kana) + '</span>' : '<span></span>') +
        keys + '</div>';
    }

    function renderInto(target, q, prefix) {
      var secs = sections(q), html = '', n = 0, items = [];
      secs.forEach(function (s, gi) {
        var gid = prefix ? prefix + '-g' + gi : '';
        var jp = s.name === 'Recent' ? '' : groupsJp[s.name];
        html += '<div class="cmdk-group" role="group"' + (gid ? ' aria-labelledby="' + gid + '"' : '') + '>' +
          '<div class="cmdk-group__label"' + (gid ? ' id="' + gid + '"' : '') + ' role="presentation">' + esc(s.name) +
          (jp ? ' <span lang="ja" aria-hidden="true">' + esc(jp) + '</span>' : '') + '</div>';
        s.items.forEach(function (item) {
          html += optionHTML(item, prefix ? prefix + '-o' + n : '');
          items.push(item.cmd);
          n++;
        });
        html += '</div>';
      });
      target.innerHTML = html;
      return items;
    }

    function update() {
      var q = input.value.trim().toLowerCase();
      flat = renderInto(list, q, base);
      var none = flat.length === 0;
      list.hidden = none;
      if (empty) empty.hidden = !none;
      if (emptyQ) emptyQ.textContent = input.value.trim();
      if (count) count.textContent = flat.length + (flat.length === 1 ? ' command' : ' commands');
      setActive(none ? -1 : 0, true);
      clearTimeout(liveTimer);
      if (live) liveTimer = setTimeout(function () {
        live.textContent = none ? 'No matching commands.' : flat.length + (flat.length === 1 ? ' command available.' : ' commands available.');
      }, 450);
    }

    function setActive(i, noScroll) {
      var opts = list.querySelectorAll('[role="option"]');
      if (active > -1 && opts[active]) opts[active].setAttribute('aria-selected', 'false');
      active = i;
      if (i < 0 || !opts[i]) { input.removeAttribute('aria-activedescendant'); return; }
      opts[i].setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', opts[i].id);
      if (!noScroll) opts[i].scrollIntoView({ block: 'nearest' });
      else if (i === 0) list.scrollTop = 0;
    }
    function move(d) {
      if (!flat.length) return;
      setActive((active + d + flat.length) % flat.length);
    }

    function open() {
      if (dialog.open) return;
      instances.forEach(function (o) { if (o !== api && o.dialog.open) o.close(); });
      lastFocus = document.activeElement;
      skipRestore = false;
      input.value = '';
      update();
      dialog.showModal();
      input.setAttribute('aria-expanded', 'true');
      input.focus();
    }
    function close() { if (dialog.open) dialog.close(); }
    dialog.addEventListener('close', function () {
      input.setAttribute('aria-expanded', 'false');
      if (!skipRestore && lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
    });

    function run(c) {
      if (!c) return;
      pushRecent(c.id);
      if (c.action === 'goto') skipRestore = true;
      close();
      var reduce = A.reducedMotion();
      switch (c.action) {
        case 'goto': {
          var t = c.href && c.href.charAt(0) === '#' ? document.getElementById(c.href.slice(1)) : null;
          if (!t) { if (c.href) location.href = c.href; return; }
          t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
          t.focus({ preventScroll: true });
          break;
        }
        case 'theme':
          A.theme.set(c.value);
          toast('Theme: ' + c.label.replace(/\s*theme$/i, ''));
          break;
        case 'motion': {
          var osReduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          A.setMotion(!A.reducedMotion());
          toast(A.reducedMotion()
            ? (osReduce ? 'Reduced motion stays on: your system asks for it.' : 'Reduced motion on')
            : 'Reduced motion off');
          break;
        }
        case 'copy':
          copyText(c.value).then(function (ok) {
            toast(ok ? 'Copied ' + c.value : 'Copy was blocked. The address is ' + c.value);
          });
          break;
        case 'link':
          if (c.href) window.open(c.href, '_blank', 'noopener');
          break;
        case 'mode':
          document.dispatchEvent(new CustomEvent('site:mode'));
          break;
        case 'download':
          if (c.href) {
            var a = document.createElement('a');
            a.href = c.href; a.download = ''; document.body.appendChild(a); a.click(); a.remove();
          } else {
            toast('Résumé download is a placeholder: set data-href to your PDF.');
          }
          break;
      }
    }

    /* ---------- events ---------- */
    input.addEventListener('input', update);
    input.addEventListener('keydown', function (e) {
      switch (e.key) {
        case 'ArrowDown': e.preventDefault(); move(1); break;
        case 'ArrowUp': e.preventDefault(); move(-1); break;
        case 'Home': if (flat.length) { e.preventDefault(); setActive(0); } break;
        case 'End': if (flat.length) { e.preventDefault(); setActive(flat.length - 1); } break;
        case 'Enter': e.preventDefault(); if (active > -1) run(flat[active]); break;
      }
    });
    list.addEventListener('mousemove', function (e) {
      var o = e.target.closest && e.target.closest('[role="option"]');
      if (!o) return;
      var i = Array.prototype.indexOf.call(list.querySelectorAll('[role="option"]'), o);
      if (i !== active) setActive(i);
    });
    list.addEventListener('click', function (e) {
      var o = e.target.closest && e.target.closest('[role="option"]');
      if (o) run(byId[o.getAttribute('data-cmdk-id')]);
    });
    if (scrim) scrim.addEventListener('click', close);
    A.onMotionChange(function () { if (dialog.open) update(); });
    A.theme.onChange(function () { if (dialog.open) update(); });

    var api = {
      dialog: dialog, open: open, close: close, cmds: cmds,
      toggle: function () { dialog.open ? close() : open(); },
      shortcut: function (e) {
        for (var i = 0; i < cmds.length; i++) {
          var s = cmds[i].sc;
          if (s && s.alt === e.altKey && s.shift === e.shiftKey && s.code === e.code) return cmds[i];
        }
        return null;
      },
      run: run,
      renderPreview: function (el, q) { renderInto(el, q, ''); }
    };
    dialog.__cmdk = api;
    instances.push(api);
    if (!primary && dialog.getAttribute('data-cmdk-global') !== 'false') primary = api;
  }

  /* ---------- static, decorative preview ---------- */
  function preview(el) {
    var d = document.querySelector(el.getAttribute('data-cmdk-preview'));
    if (!d || !d.__cmdk) return;
    var q = el.getAttribute('data-query') || '';
    el.innerHTML =
      '<div class="cmdk-panel"><div class="cmdk-head">' + icon('search') +
      '<span class="cmdk-preview__query">' + esc(q) + '<span class="cmdk-preview__caret"></span></span>' +
      '<span class="cmdk-tag" lang="ja">コマンド</span></div>' +
      '<div class="cmdk-body"><div class="cmdk-list"></div></div>' +
      '<div class="cmdk-foot"><span><kbd class="cmdk-kbd">↑</kbd><kbd class="cmdk-kbd">↓</kbd> navigate</span><span><kbd class="cmdk-kbd">↵</kbd> run</span><span><kbd class="cmdk-kbd">esc</kbd> close</span></div></div>';
    d.__cmdk.renderPreview(el.querySelector('.cmdk-list'), q.toLowerCase());
    var first = el.querySelector('.cmdk-opt');
    if (first) first.setAttribute('aria-selected', 'true');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('inert', '');
  }

  A.ready(function () {
    A.$$('dialog[data-cmdk]').forEach(init);
    A.$$('[data-cmdk-preview]').forEach(preview);
    A.$$('[data-cmdk-kbd]').forEach(function (k) { k.textContent = isMac ? '⌘ K' : 'Ctrl K'; });
    A.theme.onChange(function () { A.$$('[data-cmdk-preview]').forEach(preview); });

    /* Trigger buttons: data-cmdk-open="#id" (or empty for the primary palette) */
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-cmdk-open]');
      if (!b) return;
      var sel = b.getAttribute('data-cmdk-open');
      var d = sel ? document.querySelector(sel) : null;
      var inst = d && d.__cmdk ? d.__cmdk : primary;
      if (inst) inst.open();
    });

    /* Global keys (primary palette only): Ctrl/⌘+K, "/" when not typing, Alt shortcuts */
    document.addEventListener('keydown', function (e) {
      if (!primary || e.defaultPrevented) return;
      var k = e.key;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'k' || k === 'K')) { e.preventDefault(); primary.toggle(); return; }
      if (k === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !primary.dialog.open && !typing(e.target)) { e.preventDefault(); primary.open(); return; }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        var ownInput = primary.dialog.contains(e.target);
        if (typing(e.target) && !ownInput) return;
        var c = primary.shortcut(e);
        if (c) { e.preventDefault(); primary.run(c); }
      }
    });
  });
})();
