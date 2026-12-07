(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MONO = 'ui-monospace, Menlo, Consolas, monospace';

  var clamp = function (x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.min(b, Math.max(a, x)); };
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeIO = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var rng = function (seed) { return function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; };

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------------- theme colours for canvas ---------------- */
  var C = {};
  function readColors() {
    var s = getComputedStyle(root);
    var g = function (n) { return s.getPropertyValue(n).trim(); };
    C = { bg: g('--bg'), ink: g('--ink'), muted: g('--muted'), line: g('--line'), accent: g('--accent'), accent2: g('--accent2'), c3: g('--c3'), off: g('--off') };
  }
  readColors();

  /* ---------------- reveal on scroll ---------------- */
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  var el = function (id) { return document.getElementById(id); };

  /* ---------------- canvas registry ---------------- */
  var vizs = [];
  function setupViz(canvas, spec) {
    var v = { canvas: canvas, ctx: canvas.getContext('2d'), spec: spec, w: 0, h: 0, visible: false, start: 0, dirty: true, seen: false };
    new ResizeObserver(function () {
      var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      v.w = r.width; v.h = r.height;
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      v.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); v.dirty = true;
    }).observe(canvas);
    new IntersectionObserver(function (es) {
      v.visible = es[0].isIntersecting;
      if (v.visible) { v.start = performance.now(); if (!v.seen) { v.seen = true; if (spec.onFirstVisible) spec.onFirstVisible(); } }
    }, { threshold: 0.15 }).observe(canvas);
    canvas.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); v.px = e.clientX - r.left; v.py = e.clientY - r.top; v.dirty = true; });
    canvas.addEventListener('pointerleave', function () { v.px = null; v.py = null; v.dirty = true; });
    canvas.addEventListener('pointerdown', function (e) { if (spec.onDown) { var r = canvas.getBoundingClientRect(); spec.onDown(v, e.clientX - r.left, e.clientY - r.top); } });
    vizs.push(v); return v;
  }
  function paint(v, ph, t) { v.ctx.clearRect(0, 0, v.w, v.h); v.spec.draw(v.ctx, v.w, v.h, ph, t, v); }

  /* ---- InternMatch: one CV is scored against roles; strong matches (>= 0.75) get an email ---- */
  var match = (function () {
    var scores = [0.52, 0.91, 0.38, 0.82, 0.6, 0.44];
    return {
      cycle: 9, still: 0.85,
      draw: function (ctx, w, h, ph) {
        var dw = Math.min(46, w * 0.11), dh = h * 0.58, dx = w * 0.1, dy = (h - dh) / 2 - 6, n = scores.length;
        var rx = w * 0.44, rw = w * 0.34, rh = (h - 30) / n, thr = rx + rw * 0.75, i;
        ctx.globalAlpha = 1; ctx.strokeStyle = C.accent2; ctx.lineWidth = 1.5; ctx.strokeRect(dx, dy, dw, dh);
        ctx.fillStyle = C.accent2;
        for (i = 0; i < 6; i++) { ctx.globalAlpha = 0.5; ctx.fillRect(dx + 6, dy + 9 + i * (dh - 18) / 6, (i % 3 === 2 ? 0.45 : 0.75) * (dw - 12), 2); }
        if (ph < 0.3) { ctx.globalAlpha = 0.8 * (1 - ph / 0.3); ctx.fillStyle = C.accent; ctx.fillRect(dx - 2, dy + dh * (ph / 0.3), dw + 4, 2); }
        ctx.globalAlpha = 0.45; ctx.strokeStyle = C.muted; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(thr, 6); ctx.lineTo(thr, h - 24); ctx.stroke(); ctx.setLineDash([]);
        var x0 = dx + dw, y0 = dy + dh / 2;
        scores.forEach(function (s, k) {
          var y = 8 + k * rh + rh / 2, t0 = 0.12 + k * 0.07, a = clamp((ph - t0) / 0.1), f = ease(clamp((ph - t0 - 0.05) / 0.18)), strong = s >= 0.75, x1 = rx - 8, mx = x0 + (x1 - x0) * 0.5;
          ctx.globalAlpha = a * 0.3; ctx.strokeStyle = strong ? C.accent : C.accent2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(mx, y0, mx, y, x1, y); ctx.stroke();
          var p = clamp((ph - t0) / 0.2), q = 1 - p;
          if (p > 0 && p < 1) { ctx.globalAlpha = 0.9; ctx.fillStyle = C.accent; disc(ctx, q * q * q * x0 + 3 * q * q * p * mx + 3 * q * p * p * mx + p * p * p * x1, q * q * q * y0 + 3 * q * q * p * y0 + 3 * q * p * p * y + p * p * p * y, 2.2); ctx.fill(); }
          ctx.globalAlpha = a * 0.12; ctx.fillStyle = C.accent2; ctx.fillRect(rx, y - 4, rw, 8);
          ctx.globalAlpha = a; ctx.fillStyle = strong && f > 0.98 ? C.accent : C.accent2; ctx.fillRect(rx, y - 4, rw * s * f, 8);
          ctx.fillStyle = C.muted; ctx.font = '10px ' + MONO; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText((s * f).toFixed(2), rx + rw + 6, y);
          var m = strong ? ease(clamp((ph - 0.62 - k * 0.02) / 0.12)) : 0;
          if (m > 0) { var ex = rx + rw + 40, ey = y; ctx.globalAlpha = m; ctx.strokeStyle = C.accent; ctx.lineWidth = 1.4; ctx.strokeRect(ex, ey - 5, 15, 10); ctx.beginPath(); ctx.moveTo(ex, ey - 5); ctx.lineTo(ex + 7.5, ey + 1); ctx.lineTo(ex + 15, ey - 5); ctx.stroke(); }
        });
        ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 0.9; ctx.fillStyle = C.muted; ctx.font = '10.5px ' + MONO; ctx.fillText('score ≥ 0.75 → email', 12, h - 10); ctx.globalAlpha = 1;
      }
    };
  })();

  /* ---- Rubik's: net settles from scrambled to solved ---- */
  var cube = (function () {
    var r = rng(8), pal = ['#00FFFF', '#6E92F2', '#2E5DE6', '#1A3BB0', '#AFC5F8', '#E6EDFD'];
    var pos = [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]], cells = [], f, j;
    for (f = 0; f < 6; f++) for (j = 0; j < 9; j++) {
      cells.push({ f: f, cx: pos[f][0] * 3 + j % 3, cy: pos[f][1] * 3 + Math.floor(j / 3),
        scr: Math.floor(r() * 6), sAt: 0.12 + r() * 0.62, uAt: 0.92 + r() * 0.07 });
    }
    return {
      cycle: 9, still: 0.86,
      draw: function (ctx, w, h, ph) {
        var pad = 12, s = Math.min((w - 2 * pad) / 12, (h - 2 * pad) / 9);
        var ox = (w - s * 12) / 2, oy = (h - s * 9) / 2;
        ctx.lineWidth = 1; ctx.strokeStyle = C.line;
        cells.forEach(function (c) {
          var solved = ph >= c.sAt && ph < c.uAt, dd = ph - c.sAt;
          var k = (solved && dd < 0.04) ? 1 + 0.3 * (1 - dd / 0.04) : 1;
          var size = (s - 3) * k, x = ox + c.cx * s + (s - size) / 2, y = oy + c.cy * s + (s - size) / 2;
          ctx.fillStyle = pal[solved ? c.f : c.scr];
          ctx.globalAlpha = solved ? 1 : 0.8;
          ctx.fillRect(x, y, size, size); ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
        });
        ctx.globalAlpha = 1;
      }
    };
  })();

  /* ---- Star map: a spiral galaxy, two logarithmic arms rotating as one shape (no mouse interaction) ---- */
  var stars = (function () {
    var r = rng(21), pts = [], i;
    for (i = 0; i < 900; i++) {
      var k = i % 10, rad, a, kind;
      if (k < 6) { rad = 0.09 + 0.91 * Math.pow(r(), 0.85); a = (i % 2) * Math.PI + 2.7 * Math.log(rad / 0.09) + gauss(r) * (0.16 + 0.12 * rad); kind = 1; }
      else if (k < 8) { rad = 0.04 + 0.96 * Math.sqrt(r()); a = r() * 6.2832; kind = 2; }
      else { rad = Math.abs(gauss(r)) * 0.11; a = r() * 6.2832; kind = 0; }
      pts.push({ a: a, r: rad, z: gauss(r) * (kind ? 0.02 : 0.07), b: r(), k: kind });
    }
    return {
      cycle: 0, still: 0,
      draw: function (ctx, w, h, ph, t) {
        var tilt = 0.46, R = Math.min(w * 0.46, h * 1.02), cx = w / 2, cy = h / 2 - 2, roll = -0.3, cr = Math.cos(roll), sr = Math.sin(roll), spin = reduce ? 0.6 : t * 0.22;
        var d = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
        d.addColorStop(0, C.accent2); d.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(roll); ctx.scale(1, tilt); ctx.translate(-cx, -cy);
        ctx.globalAlpha = 0.16; ctx.fillStyle = d; disc(ctx, cx, cy, R); ctx.fill(); ctx.restore();
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.3);
        g.addColorStop(0, C.ink); g.addColorStop(0.35, C.accent); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(roll); ctx.scale(1, 0.7); ctx.translate(-cx, -cy);
        ctx.globalAlpha = 0.38; ctx.fillStyle = g; disc(ctx, cx, cy, R * 0.3); ctx.fill(); ctx.restore();
        pts.forEach(function (p) {
          var an = p.a + spin, x = Math.cos(an) * p.r * R, y = Math.sin(an) * p.r * R * tilt + p.z * R;
          var hot = p.k === 1 && p.b > 0.86;
          ctx.globalAlpha = p.k === 0 ? 0.55 + 0.4 * p.b : (hot ? 0.95 : clamp(0.28 + 0.55 * p.b * (1.1 - p.r * 0.6), 0.2, 0.85));
          ctx.fillStyle = p.k === 0 ? C.ink : (hot ? C.ink : (p.k === 1 ? (p.r < 0.5 ? C.accent : C.accent2) : C.accent2));
          disc(ctx, cx + x * cr - y * sr, cy + x * sr + y * cr, p.k === 0 ? 0.7 + 0.9 * p.b : (hot ? 1.8 : 0.5 + 1.1 * p.b)); ctx.fill();
        });
        ctx.globalAlpha = 0.9; ctx.fillStyle = C.muted; ctx.font = '10.5px ' + MONO; ctx.textAlign = 'left'; ctx.fillText('spiral galaxy', 12, h - 10); ctx.globalAlpha = 1;
      }
    };
  })();

  /* ---- Minimax on tic-tac-toe boards: boards unfold, leaf scores travel up, min then max pick the line ---- */
  var tree = (function () {
    var root = 'XO..X...O', mv = [2, 5, 7], rep = [[3, 6], [3, 7], [2, 6]], sc = [-1, 0, 0, 1, 1, 1], cv = [-1, 0, 1];
    function put(b, i, m) { var c = b.split(''); c[i] = m; return c.join(''); }
    var kids = mv.map(function (m) { return put(root, m, 'X'); }), leaves = [];
    kids.forEach(function (b, k) { rep[k].forEach(function (m) { leaves.push({ b: put(b, m, 'O'), hi: m, k: k }); }); });
    var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
    var vcol = function (v) { return v > 0 ? C.accent : (v < 0 ? C.c3 : C.muted); };
    var vtxt = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v); };
    function board(ctx, cx, cy, s, b, hi, a, z, hl) {
      if (a <= 0) return;
      var x0 = cx - s / 2, y0 = cy - s / 2, c = s / 3, i;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); ctx.lineWidth = 1;
      ctx.strokeStyle = C.muted; ctx.globalAlpha = a * 0.28 * (1 - hl); ctx.strokeRect(x0 - 3, y0 - 3, s + 6, s + 6);
      if (hl > 0) { ctx.strokeStyle = C.accent; ctx.globalAlpha = a * 0.9 * hl; ctx.strokeRect(x0 - 3, y0 - 3, s + 6, s + 6); }
      ctx.strokeStyle = C.muted; ctx.globalAlpha = a * 0.5; ctx.beginPath();
      for (i = 1; i < 3; i++) { ctx.moveTo(x0 + i * c, y0 + 2); ctx.lineTo(x0 + i * c, y0 + s - 2); ctx.moveTo(x0 + 2, y0 + i * c); ctx.lineTo(x0 + s - 2, y0 + i * c); }
      ctx.stroke();
      for (i = 0; i < 9; i++) {
        var m = b[i]; if (m === '.') continue;
        var mx = x0 + (i % 3 + 0.5) * c, my = y0 + (Math.floor(i / 3) + 0.5) * c, d = c * 0.28;
        ctx.globalAlpha = a * (i === hi ? 1 : 0.7); ctx.lineWidth = i === hi ? 2 : 1.3;
        if (m === 'X') { ctx.strokeStyle = C.accent; ctx.beginPath(); ctx.moveTo(mx - d, my - d); ctx.lineTo(mx + d, my + d); ctx.moveTo(mx + d, my - d); ctx.lineTo(mx - d, my + d); ctx.stroke(); }
        else { ctx.strokeStyle = C.c3; disc(ctx, mx, my, d * 1.05); ctx.stroke(); }
      }
      ctx.restore();
    }
    function badge(ctx, x, y, v, a, r) {
      if (a <= 0.01) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(0.6 + 0.4 * a, 0.6 + 0.4 * a);
      ctx.globalAlpha = a; ctx.fillStyle = C.bg; ctx.strokeStyle = vcol(v); ctx.lineWidth = 1.4; disc(ctx, 0, 0, r); ctx.fill(); ctx.stroke();
      ctx.fillStyle = vcol(v); ctx.font = '600 ' + (r > 8 ? 10 : 9) + 'px ' + MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(vtxt(v), 0, 0.5);
      ctx.restore();
    }
    return {
      cycle: 12, still: 0.93,
      draw: function (ctx, w, h, ph) {
        var bs = Math.min(26, w / 9, (h - 44) / 3.6), y0 = bs / 2 + 8, y2 = h - bs / 2 - 22, y1 = (y0 + y2) / 2, rx = w / 2, j, k, q;
        var G = seg(ph, 0, 0.03) * (1 - seg(ph, 0.97, 1)), best = easeIO(seg(ph, 0.82, 0.88));
        var lx = leaves.map(function (_, i) { return w * (i + 0.5) / 6; }), kx = [0, 1, 2].map(function (i) { return (lx[2 * i] + lx[2 * i + 1]) / 2; });
        var eK = [0, 1, 2].map(function (i) { return easeIO(seg(ph, 0.04 + i * 0.035, 0.18 + i * 0.035)); });
        var eL = leaves.map(function (_, i) { return easeIO(seg(ph, 0.2 + i * 0.02, 0.34 + i * 0.02)); });
        var kp = function (i) { return [rx + (kx[i] - rx) * eK[i], y0 + (y1 - y0) * eK[i]]; };
        var lp = function (i) { var c = leaves[i].k; return [kx[c] + (lx[i] - kx[c]) * eL[i], y1 + (y2 - y1) * eL[i]]; };
        function edge(a, b, al, on) { ctx.lineWidth = on ? 1.8 : 1; ctx.strokeStyle = on ? C.accent : C.muted; ctx.globalAlpha = G * al * (on ? 0.9 : 0.3); ctx.beginPath(); ctx.moveTo(a[0], a[1] + bs / 2 + 3); ctx.lineTo(b[0], b[1] - bs / 2 - 3); ctx.stroke(); }
        for (k = 0; k < 3; k++) { edge([rx, y0], kp(k), eK[k], false); if (k === 2) edge([rx, y0], kp(k), best, true); }
        for (j = 0; j < 6; j++) { q = leaves[j].k; edge(kp(q), lp(j), eL[j], false); if (q === 2) edge(kp(q), lp(j), best, true); }
        board(ctx, rx, y0, bs, root, -1, G, 1, 0);
        for (k = 0; k < 3; k++) board(ctx, kp(k)[0], kp(k)[1], bs, kids[k], mv[k], G * eK[k], 0.6 + 0.4 * eK[k], k === 2 ? best : 0);
        for (j = 0; j < 6; j++) { board(ctx, lp(j)[0], lp(j)[1], bs, leaves[j].b, leaves[j].hi, G * eL[j], 0.6 + 0.4 * eL[j], 0); badge(ctx, lx[j], y2 + bs / 2 + 12, sc[j], G * ease(seg(ph, 0.36 + j * 0.015, 0.44 + j * 0.015)), 8); }
        for (j = 0; j < 6; j++) {
          q = leaves[j].k; var t1 = easeIO(seg(ph, 0.46 + q * 0.03, 0.58 + q * 0.03));
          if (t1 > 0 && t1 < 1) badge(ctx, lx[j] + (kx[q] - lx[j]) * t1, (y2 - bs / 2 - 6) + ((y1 + bs / 2 + 6) - (y2 - bs / 2 - 6)) * t1, sc[j], G * Math.min(1, t1 * 8) * (1 - seg(t1, 0.85, 1)) * (sc[j] === cv[q] ? 1 : 1 - 0.6 * t1), 7);
        }
        for (k = 0; k < 3; k++) {
          badge(ctx, kx[k] + bs / 2 + 15, y1, cv[k], G * ease(seg(ph, 0.58 + k * 0.03, 0.64 + k * 0.03)), 9);
          var t2 = easeIO(seg(ph, 0.66 + k * 0.015, 0.78 + k * 0.015));
          if (t2 > 0 && t2 < 1) badge(ctx, kx[k] + (rx - kx[k]) * t2, (y1 - bs / 2 - 6) + ((y0 + bs / 2 + 6) - (y1 - bs / 2 - 6)) * t2, cv[k], G * Math.min(1, t2 * 8) * (1 - seg(t2, 0.85, 1)) * (cv[k] === 1 ? 1 : 1 - 0.6 * t2), 7);
        }
        badge(ctx, rx + bs / 2 + 15, y0, 1, G * ease(seg(ph, 0.78, 0.84)), 9);
        if (w > 360) { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.muted; ctx.globalAlpha = 0.8 * G; ctx.font = '9.5px ' + MONO; ctx.fillText('MAX', 8, y0); ctx.fillText('MIN', 8, y1); }
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      }
    };
  })();

  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); }
  function disc(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); }
  var statEl = el('demoStat'), lastStat = '';
  function setStat(str) { if (str !== lastStat) { lastStat = str; statEl.innerHTML = str; } }

  /* ---- KNN hero background: a query point is classified by its 5 nearest neighbours ---- */
  var knn = (function () {
    var r = rng(5), centers = [[0.16, 0.62], [0.8, 0.3], [0.62, 0.8], [0.42, 0.2]], pts = [], names = ['A', 'B', 'C', 'D'];
    var BLUES = { dark: ['#00F0FF', '#2F6BFF', '#9B6BFF', '#E2ECFF'], light: ['#0B2A8F', '#1D8FE8', '#6F4BE0', '#00B4D8'] };
    function mark(ctx, x, y, r, c) {
      ctx.beginPath();
      if (c === 0) ctx.arc(x, y, r, 0, 6.2832);
      else if (c === 1) { for (var i = 0; i < 10; i++) { var an = -Math.PI / 2 + i * Math.PI / 5, rd = i % 2 ? r * 0.55 : r * 1.35; if (i) ctx.lineTo(x + Math.cos(an) * rd, y + Math.sin(an) * rd); else ctx.moveTo(x + Math.cos(an) * rd, y + Math.sin(an) * rd); } ctx.closePath(); }
      else if (c === 2) { ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r, y + r * 0.8); ctx.lineTo(x - r, y + r * 0.8); ctx.closePath(); }
      else { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.2, y); ctx.lineTo(x, y + r * 1.2); ctx.lineTo(x - r * 1.2, y); ctx.closePath(); }
    }
    centers.forEach(function (c, ci) {
      for (var i = 0; i < 34; i++) pts.push({ x: clamp(c[0] + gauss(r) * 0.07, 0.02, 0.98), y: clamp(c[1] + gauss(r) * 0.11, 0.04, 0.96), c: ci });
    });
    var S = { x: null, y: null, t: 0 };
    return {
      cycle: 0, still: 0,
      draw: function (ctx, w, h, ph, t, v) {
        var col = BLUES[/^#/.test(C.bg) && parseInt(C.bg.slice(1, 3), 16) > 128 ? 'light' : 'dark'], qx, qy;
        var X = function (x) { return x * w; }, Y = function (y) { return y * h; };
        if (v && v.px != null) { qx = clamp(v.px, 0, w); qy = clamp(v.py, 0, h); }
        else { qx = X(0.5 + 0.42 * Math.sin(t * 0.22 + 0.4)); qy = Y(0.5 + 0.34 * Math.sin(t * 0.17 + 1.3)); }
        var user = !!(v && v.px != null), k = user ? 0.5 : 1, dt = clamp(t - S.t, 0, 0.1); S.t = t;
        if (S.x === null || reduce || dt <= 0) { S.x = qx; S.y = qy; } else { var a = 1 - Math.exp(-dt * 16); S.x += (qx - S.x) * a; S.y += (qy - S.y) * a; }
        qx = S.x; qy = S.y;
        var P = pts.map(function (p) { var x = X(p.x), y = Y(p.y); return { x: x, y: y, c: p.c, d: Math.hypot(x - qx, y - qy) }; });
        var near = P.slice().sort(function (a, b) { return a.d - b.d; }).slice(0, 5);
        var votes = [0, 0, 0, 0]; near.forEach(function (p) { votes[p.c]++; });
        var win = votes.indexOf(Math.max.apply(null, votes)), R = near[4].d;
        ctx.globalAlpha = 0.05 * k; ctx.fillStyle = col[win]; disc(ctx, qx, qy, R); ctx.fill();
        ctx.globalAlpha = 0.4 * k; ctx.strokeStyle = col[win]; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); disc(ctx, qx, qy, R); ctx.stroke(); ctx.setLineDash([]);
        near.forEach(function (p) { ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = col[p.c]; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(p.x, p.y); ctx.stroke(); });
        P.forEach(function (p) { var n = near.indexOf(p) >= 0; ctx.globalAlpha = n ? 1 : 0.55; ctx.fillStyle = col[p.c]; mark(ctx, p.x, p.y, n ? 4.8 : 3.1, p.c); ctx.fill(); });
        ctx.globalAlpha = user ? 0.55 : 1; ctx.strokeStyle = col[win]; ctx.lineWidth = user ? 1.2 : 2; disc(ctx, qx, qy, user ? 6.5 : 9); ctx.stroke();
        ctx.fillStyle = C.ink; disc(ctx, qx, qy, user ? 2.4 : 3.5); ctx.fill();
        setStat('KNN · k = 5 · votes <b>' + votes.join(' / ') + '</b> → class <b>' + names[win] + '</b>');
      }
    };
  })();

  /* ---- Chess: a few pieces play a short game while an alpha-beta search tries moves and cuts the rest off ---- */
  var chess = (function () {
    var G = { K: '♚', R: '♜', B: '♝', N: '♞' }, VAL = { K: 0, R: 5, B: 3, N: 3 };
    var cur = [
      { t: 'K', w: 1, x: 6, y: 7 }, { t: 'R', w: 1, x: 3, y: 7 }, { t: 'N', w: 1, x: 5, y: 5 }, { t: 'B', w: 1, x: 2, y: 5 },
      { t: 'K', w: 0, x: 6, y: 0 }, { t: 'R', w: 0, x: 2, y: 0 }, { t: 'N', w: 0, x: 1, y: 2 }, { t: 'B', w: 0, x: 5, y: 2 }
    ];
    var script = [[3, 7, 3, 1], [1, 2, 3, 1], [5, 5, 4, 3], [5, 2, 4, 3], [2, 5, 4, 3], [3, 1, 5, 2], [6, 7, 6, 6], [2, 0, 2, 7]];
    var r = rng(21), plies = [], N = script.length;
    function ev(a) { return a.reduce(function (s, p) { return s + (p.w ? 1 : -1) * VAL[p.t]; }, 0); }
    function gen(p, at) {
      var out = [], add = function (x, y) { if (x < 0 || x > 7 || y < 0 || y > 7) return false; var o = at(x, y); if (o && o.w === p.w) return false; out.push([x, y]); return !o; };
      var D = p.t === 'N' ? [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]] : p.t === 'K' ? [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] : p.t === 'R' ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      D.forEach(function (d) { if (p.t === 'N' || p.t === 'K') add(p.x + d[0], p.y + d[1]); else for (var k = 1; k < 8 && add(p.x + d[0] * k, p.y + d[1] * k); k++); });
      return out;
    }
    var at = function (x, y) { for (var i = 0; i < cur.length; i++) if (cur[i].x === x && cur[i].y === y) return cur[i]; return null; };
    script.forEach(function (m) {
      var mv = at(m[0], m[1]), cap = at(m[2], m[3]);
      var c = gen(mv, at).filter(function (q) { return !(q[0] === m[2] && q[1] === m[3]); });
      c.sort(function () { return r() - 0.5; });
      var all = [[m[2], m[3]]].concat(c.slice(0, 7));
      var P = { ps: cur.map(function (p) { return { t: p.t, w: p.w, x: p.x, y: p.y }; }), mi: cur.indexOf(mv), ci: cap ? cur.indexOf(cap) : -1, to: [m[2], m[3]], c: all, k: Math.min(all.length, 2 + Math.floor(r() * 2)), e0: ev(cur) };
      if (cap) cur.splice(cur.indexOf(cap), 1); mv.x = m[2]; mv.y = m[3]; P.e1 = ev(cur); plies.push(P);
    });
    return {
      cycle: N * 2.8, still: 4.7 / N,
      draw: function (ctx, w, h, ph) {
        var cs = Math.floor((h - 10) / 8), ox = Math.round((w - cs * 8) / 2), oy = 5, x, y;
        var u = ph * N, i = Math.min(N - 1, Math.floor(u)), s = u - i, P = plies[i], mv = P.ps[P.mi];
        var slide = ease(clamp((s - 0.76) / 0.24)), fade = i === 0 ? clamp(s / 0.15) : i === N - 1 ? 1 - clamp((s - 0.86) / 0.14) : 1;
        var cx = function (q) { return ox + (q[0] + 0.5) * cs; }, cy = function (q) { return oy + (q[1] + 0.5) * cs; };
        for (y = 0; y < 8; y++) for (x = 0; x < 8; x++) { ctx.globalAlpha = (x + y) % 2 ? 0.16 : 0.05; ctx.fillStyle = C.accent2; ctx.fillRect(ox + x * cs, oy + y * cs, cs, cs); }
        var e = P.e0 + (P.e1 - P.e0) * slide, sh = 0.5 + Math.max(-0.45, Math.min(0.45, e / 10));
        ctx.globalAlpha = 0.18; ctx.fillStyle = C.accent2; ctx.fillRect(ox - 10, oy, 4, cs * 8);
        ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = C.ink; ctx.fillRect(ox - 10, oy + cs * 8 * (1 - sh), 4, cs * 8 * sh);
        P.c.forEach(function (q, j) {
          var keep = j < P.k, a = (keep ? clamp((s - j * 0.1) / 0.1) : clamp((s - 0.5) / 0.1)) * (1 - slide);
          if (!a) return; ctx.globalAlpha = a * (keep ? 0.9 : 0.6);
          if (keep) { ctx.strokeStyle = C.accent; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx([mv.x, mv.y]), cy([mv.x, mv.y])); ctx.lineTo(cx(q), cy(q)); ctx.stroke(); ctx.fillStyle = C.accent; disc(ctx, cx(q), cy(q), cs * 0.17); ctx.fill(); }
          else { var d = cs * 0.16, X = cx(q), Y = cy(q); ctx.strokeStyle = C.muted; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X - d, Y - d); ctx.lineTo(X + d, Y + d); ctx.moveTo(X + d, Y - d); ctx.lineTo(X - d, Y + d); ctx.stroke(); }
        });
        ctx.font = Math.round(cs * 1.02) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        P.ps.forEach(function (p, j) {
          var px = p.x, py = p.y;
          if (j === P.mi) { px += (P.to[0] - p.x) * slide; py += (P.to[1] - p.y) * slide; }
          ctx.globalAlpha = (j === P.ci ? 1 - slide : 1) * fade; ctx.fillStyle = p.w ? C.ink : C.accent2;
          ctx.fillText(G[p.t] + '︎', ox + (px + 0.5) * cs, oy + (py + 0.5) * cs + 1);
        });
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.globalAlpha = 0.9; ctx.fillStyle = C.muted; ctx.font = '10.5px ' + MONO;
        ctx.fillText('minimax · α–β', 12, h - 24);
        ctx.fillText(s > 0.5 ? 'searched ' + P.k + ' · pruned ' + (P.c.length - P.k) : 'searching…', 12, h - 10);
        ctx.textAlign = 'right'; ctx.fillText('eval ' + (e > 0 ? '+' : '') + Math.round(e), w - 12, h - 10); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      }
    };
  })();

  /* ---- Bot detection: comments flow into a database, an LLM judges, the needle lands on a verdict ---- */
  var botv = (function () {
    var V = [{ s: 0.12, t: 'not bot' }, { s: 0.52, t: 'maybe bot' }, { s: 0.91, t: 'bot' }];
    return {
      cycle: 15, still: 0.3,
      draw: function (ctx, w, h, ph) {
        var u = ph * 3, k = Math.min(2, Math.floor(u)), s = u - k, v = V[k], cy = h / 2 - 8, ax = w * 0.1, dx = w * 0.36, lx = w * 0.57, mx = w * 0.72, mw = w * 0.22, i;
        var segs = [C.accent2, C.muted, C.c3], vc = [C.accent, C.ink, C.c3][k];
        ctx.lineWidth = 1.4; ctx.strokeStyle = C.accent2; ctx.globalAlpha = 1;
        disc(ctx, ax, cy - 9, 8); ctx.stroke(); ctx.beginPath(); ctx.arc(ax, cy + 17, 15, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        ctx.fillStyle = C.muted; ctx.font = '9.5px ' + MONO; ctx.textAlign = 'center'; ctx.fillText('@user', ax, cy + 30);
        var fill = clamp(s / 0.36), glow = clamp(1 - Math.abs(s - 0.42) / 0.08);
        for (i = 0; i < 3; i++) { var p = clamp((s - i * 0.07) / 0.22); if (p > 0 && p < 1) { ctx.globalAlpha = 0.85; ctx.fillStyle = C.accent; ctx.fillRect(ax + 16 + (dx - 16 - ax - 16) * p - 8, cy - 4 + (i - 1) * 7, 16, 6); } }
        var top = cy - 13, bot = cy + 13, rxd = 16, ryd = 5, lvl = 0, full = bot + ryd - top;
        for (i = 0; i < 3; i++) lvl += ease(clamp((s - i * 0.07 - 0.2) / 0.1)) / 3;
        lvl *= 1 - clamp((s - 0.93) / 0.07);
        var yl = bot + ryd - lvl * full;
        ctx.save(); ctx.beginPath(); ctx.moveTo(dx - rxd, top); ctx.lineTo(dx - rxd, bot); ctx.ellipse(dx, bot, rxd, ryd, 0, Math.PI, 0, true); ctx.lineTo(dx + rxd, top); ctx.ellipse(dx, top, rxd, ryd, 0, 0, Math.PI, true); ctx.closePath(); ctx.clip();
        if (lvl > 0.005) { ctx.globalAlpha = 0.5; ctx.fillStyle = C.accent; ctx.fillRect(dx - rxd, yl, rxd * 2, bot + ryd - yl + 1); ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.ellipse(dx, yl, rxd, ryd, 0, 0, 6.2832); ctx.fill(); }
        for (i = 0; i < 3; i++) { var rp = clamp((s - i * 0.07 - 0.28) / 0.12); if (rp > 0 && rp < 1 && lvl > 0.01) { ctx.globalAlpha = (1 - rp) * 0.7; ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(dx, yl, rxd * (0.3 + 0.7 * rp), ryd * (0.3 + 0.7 * rp), 0, 0, 6.2832); ctx.stroke(); } }
        ctx.restore();
        ctx.globalAlpha = 0.75 + 0.25 * glow; ctx.strokeStyle = glow > 0 ? C.accent : C.accent2; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(dx, top, rxd, ryd, 0, 0, 6.2832); ctx.moveTo(dx - rxd, top); ctx.lineTo(dx - rxd, bot); ctx.moveTo(dx + rxd, top); ctx.lineTo(dx + rxd, bot); ctx.moveTo(dx - rxd, bot); ctx.ellipse(dx, bot, rxd, ryd, 0, Math.PI, 0, true); ctx.stroke();
        function dot(x0, x1, a, b) { var q = clamp((s - a) / (b - a)); if (q > 0 && q < 1) { ctx.globalAlpha = 0.9; ctx.fillStyle = C.accent; disc(ctx, x0 + (x1 - x0) * q, cy, 2.4); ctx.fill(); } ctx.globalAlpha = 0.3; ctx.strokeStyle = C.accent2; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke(); }
        dot(dx + 20, lx - 18, 0.42, 0.56); dot(lx + 18, mx - 6, 0.7, 0.8);
        var pl = clamp(1 - Math.abs(s - 0.62) / 0.1); ctx.globalAlpha = 0.9; ctx.strokeStyle = pl > 0 ? C.accent : C.accent2; ctx.lineWidth = 1.5; ctx.strokeRect(lx - 18, cy - 12, 36, 24);
        if (pl > 0) { ctx.globalAlpha = pl * 0.35; ctx.strokeRect(lx - 18 - 4 * pl, cy - 12 - 4 * pl, 36 + 8 * pl, 24 + 8 * pl); }
        ctx.globalAlpha = 1; ctx.fillStyle = C.ink; ctx.font = '10px ' + MONO; ctx.fillText('LLM', lx, cy + 3);
        for (i = 0; i < 3; i++) { ctx.globalAlpha = 0.55; ctx.fillStyle = segs[i]; ctx.fillRect(mx + i * mw / 3 + 1, cy - 3, mw / 3 - 2, 6); }
        var nd = clamp((s - 0.78) / 0.2), nx = mx + mw * v.s * (1 - Math.pow(1 - nd, 3));
        if (s > 0.78) { ctx.globalAlpha = 1; ctx.fillStyle = vc; ctx.beginPath(); ctx.moveTo(nx, cy - 5); ctx.lineTo(nx - 4, cy - 12); ctx.lineTo(nx + 4, cy - 12); ctx.fill(); ctx.font = '10px ' + MONO; ctx.fillText(v.t + ' ' + v.s.toFixed(2), mx + mw / 2, cy + 20); }
        ctx.textAlign = 'left'; ctx.globalAlpha = 0.9; ctx.fillStyle = C.muted; ctx.font = '10.5px ' + MONO; ctx.fillText('LLM as judge · profile + comments', 12, h - 10); ctx.globalAlpha = 1;
      }
    };
  })();

  /* ---- Incident advisor: a hacker attacks the website, the agent spots it and sends an alert to Telegram ---- */
  var kgv = (function () {
    var RED = '#ff5c6c';
    return {
      cycle: 12, still: 0.95,
      draw: function (ctx, w, h, ph) {
        var cy = h / 2 - 14, hx = w * 0.13, sx = w * 0.5, px = w * 0.87, i, k;
        var atk = clamp((ph - 0.06) / 0.4), attacking = ph > 0.06 && ph < 0.5, count = ph < 0.06 ? 0 : Math.round(17 * atk);
        ctx.lineWidth = 1.5; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';

        /* hacker: hood, glowing eyes, laptop */
        ctx.fillStyle = C.bg; ctx.strokeStyle = C.accent2; ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.moveTo(hx - 24, cy + 28); ctx.quadraticCurveTo(hx - 24, cy + 6, hx, cy + 6); ctx.quadraticCurveTo(hx + 24, cy + 6, hx + 24, cy + 28); ctx.fill(); ctx.stroke();
        disc(ctx, hx, cy - 10, 14); ctx.fill(); ctx.stroke();
        var eye = attacking ? 0.7 + 0.3 * Math.sin(ph * 90) : 0.5;
        ctx.globalAlpha = eye; ctx.fillStyle = RED; disc(ctx, hx - 5, cy - 9, 2.2); ctx.fill(); disc(ctx, hx + 5, cy - 9, 2.2); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = C.bg; ctx.strokeRect(hx - 17, cy + 18, 34, 11); ctx.fillRect(hx - 16, cy + 19, 32, 9);
        ctx.font = '10px ' + MONO; ctx.fillStyle = C.muted; ctx.fillText('hacker', hx, cy + 46);

        /* website window */
        var bw = 92, bh = 68, shake = attacking ? Math.sin(ph * 260) * 1.2 : 0, bx = sx - bw / 2 + shake, by = cy - 34;
        ctx.globalAlpha = 1; ctx.fillStyle = C.bg; ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = attacking ? RED : (ph > 0.5 ? C.accent : C.accent2); ctx.lineWidth = attacking ? 2 : 1.5; ctx.strokeRect(bx, by, bw, bh); ctx.lineWidth = 1.2;
        ctx.strokeStyle = C.accent2; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(bx, by + 12); ctx.lineTo(bx + bw, by + 12); ctx.stroke();
        ctx.fillStyle = C.accent2; for (i = 0; i < 3; i++) { disc(ctx, bx + 8 + i * 8, by + 6, 2); ctx.fill(); }
        ctx.strokeRect(bx + 14, by + 20, bw - 28, 8); ctx.strokeRect(bx + 14, by + 32, bw - 28, 8);
        ctx.globalAlpha = 0.5; ctx.fillStyle = C.accent2; ctx.fillRect(bx + 14, by + 46, bw - 28, 10);
        ctx.globalAlpha = 1; ctx.fillStyle = C.muted; ctx.font = '10px ' + MONO; ctx.fillText('website', sx, cy + 46);
        if (ph >= 0.06 && ph < 0.55) { ctx.fillStyle = RED; ctx.fillText('login attempts: ' + count, sx, by - 8); }

        /* attack packets */
        if (attacking) {
          for (k = 0; k < 7; k++) {
            var t = (ph * 18 + k / 7) % 1, x0 = hx + 36, x1 = sx - bw / 2 - 4;
            ctx.globalAlpha = 0.9; ctx.fillStyle = RED; disc(ctx, x0 + (x1 - x0) * t, cy + (k - 3) * 6, 2.6); ctx.fill();
          }
        }

        /* detection: ring pulse and tick on the website */
        var dp = clamp((ph - 0.5) / 0.1);
        if (dp > 0 && dp < 1) { ctx.globalAlpha = (1 - dp) * 0.8; ctx.strokeStyle = C.accent; ctx.lineWidth = 2; ctx.strokeRect(bx - 12 * dp, by - 12 * dp, bw + 24 * dp, bh + 24 * dp); }
        if (ph > 0.5) {
          ctx.globalAlpha = 1; ctx.fillStyle = C.accent; disc(ctx, bx + bw, by, 8); ctx.fill();
          ctx.strokeStyle = C.bg; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(bx + bw - 3.5, by); ctx.lineTo(bx + bw - 1, by + 2.8); ctx.lineTo(bx + bw + 3.5, by - 3); ctx.stroke();
        }

        /* phone with the Telegram alert */
        var pw = 68, ph2 = 92, pxl = px - pw / 2, pyt = cy - 44;
        ctx.globalAlpha = 1; ctx.fillStyle = C.bg; ctx.fillRect(pxl, pyt, pw, ph2); ctx.strokeStyle = C.accent2; ctx.lineWidth = 1.5; ctx.strokeRect(pxl, pyt, pw, ph2);
        ctx.fillStyle = C.accent2; ctx.globalAlpha = 0.6; ctx.fillRect(pxl, pyt, pw, 12); ctx.globalAlpha = 1; ctx.fillStyle = C.bg; ctx.font = '600 8px ' + MONO; ctx.fillText('Telegram', px, pyt + 9);
        ctx.fillStyle = C.muted; ctx.font = '10px ' + MONO; ctx.fillText('your phone', px, cy + 62);
        var ba = ease(clamp((ph - 0.78) / 0.08));
        if (ba > 0) {
          ctx.globalAlpha = ba; ctx.fillStyle = C.accent; ctx.globalAlpha = ba * 0.15; ctx.fillRect(pxl + 5, pyt + 17, pw - 10, 34); ctx.globalAlpha = ba; ctx.strokeStyle = C.accent; ctx.lineWidth = 1; ctx.strokeRect(pxl + 5, pyt + 17, pw - 10, 34);
          ctx.textAlign = 'left'; ctx.font = '600 8px ' + MONO; ctx.fillStyle = RED; ctx.fillText('! critical', pxl + 9, pyt + 28);
          ctx.font = '8px ' + MONO; ctx.fillStyle = C.ink; ctx.fillText('brute force', pxl + 9, pyt + 38); ctx.fillStyle = C.muted; ctx.fillText('10.0.0.60', pxl + 9, pyt + 47);
          var tap = ph > 0.92 ? clamp((ph - 0.92) / 0.05) : 0;
          for (i = 0; i < 2; i++) {
            var by2 = pyt + 56 + i * 16, pressed = i === 0 && tap > 0;
            ctx.globalAlpha = ba * (pressed ? 0.45 : 0.12); ctx.fillStyle = C.accent; ctx.fillRect(pxl + 5, by2, pw - 10, 12);
            ctx.globalAlpha = ba; ctx.strokeStyle = C.accent; ctx.strokeRect(pxl + 5, by2, pw - 10, 12); ctx.fillStyle = C.ink; ctx.textAlign = 'center'; ctx.fillText(i ? 'Rate-limit' : 'Block IP', px, by2 + 9);
          }
          ctx.textAlign = 'center';
        }

        /* notification flying from the website to the phone */
        var np = ease(clamp((ph - 0.6) / 0.17));
        if (np > 0 && np < 1) {
          var nx0 = sx + bw / 2 + 4, nx1 = pxl - 6, nx = nx0 + (nx1 - nx0) * np;
          ctx.globalAlpha = 0.35; ctx.strokeStyle = C.accent; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(nx0, cy); ctx.lineTo(nx, cy); ctx.stroke(); ctx.setLineDash([]);
          ctx.globalAlpha = 1; ctx.fillStyle = C.accent; ctx.strokeStyle = C.bg; ctx.lineWidth = 1;
          ctx.fillRect(nx - 8, cy - 5.5, 16, 11); ctx.beginPath(); ctx.moveTo(nx - 8, cy - 5.5); ctx.lineTo(nx, cy + 1); ctx.lineTo(nx + 8, cy - 5.5); ctx.stroke();
        }

        /* caption */
        var cap = ph < 0.06 ? 'a hacker targets the website' : ph < 0.5 ? 'it guesses passwords: brute force' : ph < 0.6 ? 'the agent spots it in the nginx log' : ph < 0.78 ? 'alert sent to Telegram' : 'owner taps a button to respond';
        ctx.globalAlpha = 1; ctx.fillStyle = C.ink; ctx.font = '12px ' + MONO; ctx.textAlign = 'center'; ctx.fillText(cap, w / 2, h - 10);
        ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      }
    };
  })();

  var specs = { match: match, cube: cube, stars: stars, tree: tree, knn: knn, chess: chess, bot: botv, kg: kgv };
  document.querySelectorAll('canvas[data-viz]').forEach(function (c) { setupViz(c, specs[c.dataset.viz]); });

  /* ---------------- benchmark grid: 37% -> 85% ---------------- */
  var COLS = 20, CELLS = COLS * COLS, BASE = Math.round(0.37 * CELLS);
  var rank = (function () {
    var r = rng(3), a = Array.from({ length: CELLS }, function (_, i) { return i; }), i;
    for (i = CELLS - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;   // rank[cellIndex] = order in which the cell turns on
  })();
  var bench = { cur: 0, from: 0, to: 0, start: 0, dur: 0, timer: 0, viz: null };
  var numEl = el('benchNum'), btns = document.querySelectorAll('.seg button');
  function benchUpdate() {
    numEl.textContent = Math.round(bench.cur * 100);
    btns.forEach(function (b) { b.setAttribute('aria-pressed', Math.abs(parseFloat(b.dataset.v) - bench.to) < 0.001 && bench.cur === bench.to ? 'true' : 'false'); });
    if (bench.viz) bench.viz.dirty = true;
  }
  bench.go = function (to, dur) {
    bench.from = bench.cur; bench.to = to; bench.start = performance.now();
    bench.dur = reduce ? 0 : dur;
    if (reduce) { bench.cur = to; benchUpdate(); }
  };
  bench.tick = function (now) {
    if (bench.cur === bench.to) return;
    var p = bench.dur ? clamp((now - bench.start) / bench.dur) : 1;
    bench.cur = p >= 1 ? bench.to : bench.from + (bench.to - bench.from) * easeIO(p);
    benchUpdate();
  };
  bench.viz = setupViz(el('bench'), {
    cycle: 0, still: 0,
    onFirstVisible: function () {
      if (reduce) { bench.go(0.85, 0); return; }
      bench.go(0.37, 1000);
      bench.timer = setTimeout(function () { bench.go(0.85, 2000); }, 2000);
    },
    draw: function (ctx, w, h) {
      var cs = w / COLS, n = Math.round(bench.cur * CELLS), i, x, y, k;
      for (i = 0; i < CELLS; i++) {
        k = rank[i]; x = (i % COLS) * cs; y = Math.floor(i / COLS) * cs;
        ctx.fillStyle = k < n ? (k < BASE ? C.accent2 : C.accent) : C.off;
        ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
      }
    }
  });
  btns.forEach(function (b) {
    b.addEventListener('click', function () { clearTimeout(bench.timer); bench.go(parseFloat(b.dataset.v), 1300); });
  });

  /* ---------------- fun fact: stopwatch count-up ---------------- */
  var ct = el('cubeTime');
  if (ct && !reduce && 'IntersectionObserver' in window) {
    ct.textContent = '0.00';
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect();
      var st = performance.now();
      (function stepCt(now) { var p = clamp((now - st) / 1400); ct.textContent = (14.53 * easeIO(p)).toFixed(2); if (p < 1) requestAnimationFrame(stepCt); })(st);
    }, { threshold: 0.6 }).observe(ct);
  }

  /* ---------------- theme toggle ---------------- */
  el('themeBtn').addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    readColors(); vizs.forEach(function (v) { v.dirty = true; });
  });

  /* ---------------- main loop ---------------- */
  function frame(now) {
    bench.tick(now);
    vizs.forEach(function (v) {
      if (!v.w || !v.h) return;
      if (reduce) { if (v.dirty) { v.dirty = false; paint(v, v.spec.still, 0); } return; }
      if (!v.visible) return;
      var t = (now - v.start) / 1000;
      var ph = v.spec.cycle ? (((Math.max(0, t) % v.spec.cycle) + v.spec.cycle) % v.spec.cycle) / v.spec.cycle : 0;
      paint(v, ph, t);
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
