/* Loads the playground (the Power Fx interpreter and one module per tab, ~170 KB) only when it is
   about to scroll into view, when the URL points at it, or when "Ask my agent" is pressed.
   Scripts are inserted with async = false so they still run in order, ending with boot.js. */
(function () {
  'use strict';
  var host = document.getElementById('pg');
  if (!host) return;
  var FILES = [
    'assets/powerfx.js',
    'assets/playground/core.js',
    'assets/playground/architect.js',
    'assets/playground/flow.js',
    'assets/playground/canvas.js',
    'assets/playground/codeapps.js',
    'assets/playground/agent.js',
    'assets/playground/sharepoint.js',
    'assets/playground/dataverse.js',
    'assets/playground/apis.js',
    'assets/playground/alm.js',
    'assets/playground/boot.js'
  ];
  var state = 0, pending = null; // 0 idle, 1 loading, 2 ready

  function load() {
    if (state) return;
    state = 1;
    FILES.forEach(function (src, i) {
      var s = document.createElement('script');
      s.src = src; s.async = false;
      if (i === FILES.length - 1) s.onload = function () {
        state = 2;
        if (pending && window.PG && window.PG.open) window.PG.open(pending);
        pending = null;
      };
      document.body.appendChild(s);
    });
  }

  // "Ask my agent": until boot.js has registered its own handler, remember the tab and open it once ready.
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-open-tab]');
    if (!t || state === 2) return;
    e.preventDefault();
    pending = t.getAttribute('data-open-tab');
    var sec = document.getElementById('playground');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    load();
  }, true);

  function fromHash() { if (/^#play/.test(location.hash)) load(); }
  fromHash();
  window.addEventListener('hashchange', fromHash);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); load(); }
    }, { rootMargin: '800px 0px' });
    io.observe(host);
  } else load();
})();
