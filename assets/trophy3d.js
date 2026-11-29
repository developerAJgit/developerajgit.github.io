/* 3D MVP trophy · WebGL (three.js r128, self-hosted in assets/vendor, loaded on hover or tap)
   A modelled take on the award: dark glass prism with a blue light edge,
   silver MVP diamond, "Most Valuable Professional" etching, and the two
   stacked year discs. Drag to spin; it idles with a slow turn.
   Falls back to the photo if WebGL or three.js is unavailable. */
(function () {
  'use strict';
  var host = document.querySelector('[data-trophy]');
  if (!host) return;
  // The photo shows first. three.js (~600 KB, self-hosted) and the textures load only when a
  // visitor shows interest: hovering the photo with a mouse, or pressing "View in 3D".
  var photo = host.closest('.mvp-photo');
  var btn = photo && photo.querySelector('[data-trophy-load]');
  var started = false, focusAfter = false;
  function fail() { if (photo) photo.classList.add('no-3d'); }
  function load() {
    if (started) return; started = true;
    if (btn) { btn.disabled = true; btn.textContent = 'Loading 3D…'; }
    if (window.THREE) { init(); return; }
    var s = document.createElement('script');
    s.src = 'assets/vendor/three-r128.min.js'; s.async = true;
    s.onload = init; s.onerror = fail;
    document.head.appendChild(s);
  }
  if (btn) btn.addEventListener('click', function () { focusAfter = document.activeElement === btn; load(); });
  if (photo) photo.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') load(); });

  function init() {
  if (!window.THREE) { fail(); return; }
  var T = window.THREE;
  var root = document.documentElement;
  var RM = function () { return (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || root.getAttribute('data-motion') === 'reduce'; };

  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch (e) { fail(); return; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);
  photo.classList.add('has-3d');
  if (focusAfter) host.focus({ preventScroll: true });

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(30, 1, .1, 100);
  camera.position.set(0, 2.2, 8.2);
  camera.lookAt(0, 1.8, 0);

  /* ---------- Canvas textures ---------- */
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  function discTex(label, size) {
    return canvasTex(2048, 200, function (g, w, h) {
      var grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#fbfbf6'); grad.addColorStop(.5, '#e9eae2'); grad.addColorStop(1, '#f7f7f1');
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      g.fillStyle = '#111'; g.font = '700 ' + size + 'px Arial, Helvetica, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText(label, w * .25, h / 2 + 6); g.fillText(label, w * .75, h / 2 + 6);
    });
  }
  var shadowTex = canvasTex(256, 256, function (g, w) {
    var r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  // Artwork extracted from the photo of the real award (assets/img/trophy/)
  var loader = new T.TextureLoader();
  function photoTex(src) {
    var t = loader.load(src, function () { render(); });
    t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    return t;
  }

  /* ---------- Model (proportions measured from the photo: 1 unit = 200px) ---------- */
  var trophy = new T.Group();
  scene.add(trophy);

  // Glass shelf with a warm edge glow
  var shelf = new T.Mesh(new T.BoxGeometry(3.4, .05, 1.7), new T.MeshPhysicalMaterial({ color: 0xbfe8e0, roughness: .1, clearcoat: 1, transparent: true, opacity: .25, depthWrite: false }));
  shelf.position.y = -.026; trophy.add(shelf);
  var shelfEdge = new T.Mesh(new T.BoxGeometry(3.42, .012, .012), new T.MeshBasicMaterial({ color: 0xff8a3d }));
  shelfEdge.position.set(0, -.002, .855); trophy.add(shelfEdge);

  // Tall clear crystal block with the etched globe and dedication
  var blockGeo = new T.BoxGeometry(1.5, 3.65, .4); blockGeo.translate(0, 3.65 / 2, 0);
  var crystal = new T.Mesh(blockGeo, new T.MeshPhysicalMaterial({ color: 0xe8f4ff, metalness: 0, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }));
  trophy.add(crystal);
  var crystalEdges = new T.LineSegments(new T.EdgesGeometry(blockGeo), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }));
  trophy.add(crystalEdges);
  var etch = new T.Mesh(new T.PlaneGeometry(1.21, 1.07), new T.MeshBasicMaterial({ map: photoTex('assets/img/trophy/etch.webp'), transparent: true, depthWrite: false, opacity: .95 }));
  etch.position.set(.105, 2.925, .203); etch.renderOrder = 3; trophy.add(etch);

  // Dark glass triangle in front, blue light along its edges
  var tri = new T.Shape();
  tri.moveTo(-.775, .075); tri.lineTo(.875, 0); tri.lineTo(.725, 2.95); tri.lineTo(-.775, .075);
  var triGeo = new T.ExtrudeGeometry(tri, { depth: .22, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 });
  triGeo.translate(0, 0, .21);
  var tri3d = new T.Mesh(triGeo, new T.MeshPhysicalMaterial({ color: 0x04070e, metalness: .3, roughness: .1, clearcoat: 1, clearcoatRoughness: .03 }));
  trophy.add(tri3d);
  trophy.add(new T.LineSegments(new T.EdgesGeometry(triGeo, 20), new T.LineBasicMaterial({ color: 0x4f97ff })));
  var blueMat = new T.MeshBasicMaterial({ color: 0x2f7bff, transparent: true, opacity: .85 });
  var rightLen = Math.hypot(.15, 2.95);
  var rightStrip = new T.Mesh(new T.BoxGeometry(.045, rightLen, .25), blueMat);
  rightStrip.position.set((.875 + .725) / 2 + .015, 2.95 / 2, .32); rightStrip.rotation.z = Math.atan2(.15, 2.95); trophy.add(rightStrip);
  var bottomStrip = new T.Mesh(new T.BoxGeometry(1.66, .04, .25), blueMat);
  bottomStrip.position.set(.05, .04, .32); bottomStrip.rotation.z = Math.atan2(-.075, 1.65); trophy.add(bottomStrip);
  var mvp = new T.Mesh(new T.PlaneGeometry(.76, 1.18), new T.MeshBasicMaterial({ map: photoTex('assets/img/trophy/mvp.webp'), transparent: true }));
  mvp.position.set(.38, .95, .455); mvp.renderOrder = 3; trophy.add(mvp);

  // Year discs on a clear ring, with the slim glass rod
  var cap = new T.MeshPhysicalMaterial({ color: 0xf4f4ee, roughness: .3, clearcoat: .7 });
  var ring = new T.Mesh(new T.CylinderGeometry(.37, .37, .16, 64), new T.MeshPhysicalMaterial({ color: 0xdff3ee, roughness: .05, clearcoat: 1, transparent: true, opacity: .35, depthWrite: false }));
  ring.position.set(-1.12, .08, .42); trophy.add(ring);
  var d1 = new T.Mesh(new T.CylinderGeometry(.34, .34, .28, 64), [new T.MeshPhysicalMaterial({ map: discTex('2025', 150), roughness: .35, clearcoat: .5 }), cap, cap]);
  d1.position.set(-1.12, .16 + .14, .42); d1.rotation.y = -1.27; trophy.add(d1);
  var d2 = new T.Mesh(new T.CylinderGeometry(.34, .34, .24, 64), [new T.MeshPhysicalMaterial({ map: discTex('2026 – 2027', 104), roughness: .35, clearcoat: .5 }), cap, cap]);
  d2.position.set(-1.12, .44 + .12, .42); d2.rotation.y = -1.22; trophy.add(d2);
  var rod = new T.Mesh(new T.CylinderGeometry(.014, .014, 2.27, 12), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transparent: true, opacity: .6, clearcoat: 1 }));
  rod.position.set(-.98, .68 + 2.27 / 2, .42); trophy.add(rod);

  // Soft contact shadow
  var shadow = new T.Mesh(new T.PlaneGeometry(4.2, 2.2), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .003; scene.add(shadow);

  // Chakra sparks drifting around
  var N = window.innerWidth < 700 ? 60 : 120, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = [];
  var orange = new T.Color(0xff9a4a), blue = new T.Color(0x6aa8ff);
  for (var i = 0; i < N; i++) {
    seed.push({ r: 1.3 + Math.random() * 1.3, a: Math.random() * 6.28, y: Math.random() * 3.8, v: .002 + Math.random() * .006 });
    var c = Math.random() < .7 ? orange : blue; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  var pGeo = new T.BufferGeometry();
  pGeo.setAttribute('position', new T.BufferAttribute(pos, 3)); pGeo.setAttribute('color', new T.BufferAttribute(col, 3));
  var sparks = new T.Points(pGeo, new T.PointsMaterial({ size: .045, vertexColors: true, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false }));
  scene.add(sparks);

  /* ---------- Lights ---------- */
  scene.add(new T.HemisphereLight(0xffe2c8, 0x2a1408, .45));
  var key = new T.DirectionalLight(0xfff1e0, 1.6); key.position.set(-3, 5, 5); scene.add(key);
  var rim = new T.DirectionalLight(0x5b8cff, 1.4); rim.position.set(4, 3, -4); scene.add(rim);
  var warm = new T.PointLight(0xff7a1a, 1.4, 8); warm.position.set(-2.2, 1.2, 2.2); scene.add(warm);
  var cool = new T.PointLight(0x3b82ff, 1.2, 6); cool.position.set(1.8, 2.4, 1.2); scene.add(cool);

  /* ---------- Size, interaction, loop ---------- */
  function resize() {
    var w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < .9 ? 9.4 : 8.2;
    camera.updateProjectionMatrix();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
  resize();

  var yaw = -.3, vel = 0, dragging = false, lastX = 0, t = 0, visible = true, raf = 0;
  host.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; host.setPointerCapture && host.setPointerCapture(e.pointerId); host.classList.add('grabbing'); });
  host.addEventListener('pointermove', function (e) { if (!dragging) return; var dx = e.clientX - lastX; lastX = e.clientX; vel = dx * .006; yaw += vel; if (RM()) render(); });
  var end = function () { dragging = false; host.classList.remove('grabbing'); };
  host.addEventListener('pointerup', end); host.addEventListener('pointercancel', end);
  host.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { yaw -= .25; e.preventDefault(); render(); }
    if (e.key === 'ArrowRight') { yaw += .25; e.preventDefault(); render(); }
  });

  function render() {
    trophy.rotation.y = yaw;
    renderer.render(scene, camera);
  }
  function frame() {
    raf = 0;
    if (!visible || document.hidden) return;
    t += 1 / 60;
    if (!dragging) { vel *= .95; yaw += vel + .0035; }
    trophy.position.y = Math.sin(t * 1.2) * .04;
    var p = pGeo.attributes.position.array;
    for (var i = 0; i < N; i++) {
      var s = seed[i]; s.a += s.v; s.y += .004; if (s.y > 3.9) s.y = 0;
      p[i * 3] = Math.cos(s.a) * s.r; p[i * 3 + 1] = s.y; p[i * 3 + 2] = Math.sin(s.a) * s.r * .6;
    }
    pGeo.attributes.position.needsUpdate = true;
    cool.intensity = 1 + Math.sin(t * 2) * .35;
    render();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && !RM()) raf = requestAnimationFrame(frame); else if (RM()) render(); }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(host);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) start(); });
  document.addEventListener('anime:motion', start);
  render(); start();
  }
})();
