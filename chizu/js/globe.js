/* ちずの へや：せかいの ちずを ちきゅうぎ で みる（ゆびで まわす・ひろげる・くにを タップ）
   MAP_WORLD（make-maps.py が ひらいた ちず に した くにの かたち）を けいど・いど に もどして、まるい ちきゅう から みた かたち（せいしゃ ずほう）で Canvas に かく。
   CzGlobe(canvas, { color(id), name(id), onTap(id) }) → { show(), hide(), focus(lon, lat), redraw(), on } */
(() => {
  'use strict';
  const D2R = Math.PI / 180, KW = 2.9;
  // make-maps.py の pw(lon, lat) の ぎゃく（x＝(lon＋25)×KW、y＝(my(82)−my(lat))×180/π×KW。my は いど を 82° まで に して いる）
  const my = lat => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * D2R));
  const MY0 = my(82);
  const unLon = x => { let l = x / KW - 25; while (l > 180) l -= 360; return l; };
  const unLat = y => (Math.atan(Math.exp((MY0 - y * D2R / KW) / 1.25)) - Math.PI / 4) / 0.4 / D2R;
  // にほん：make-maps.py の pj(lon, lat)＝((lon−128.6)×C×K, (45.8−lat)×K) の ぎゃく
  const JK = 62, JC = Math.cos(36.5 * D2R), unLonJ = x => x / (JC * JK) + 128.6, unLatJ = y => 45.8 - y / JK;
  // くに（けん）ごと に [ [ [λ, φ]（ラジアン）… ], … ]（りんかく ごと）
  const parse = (list, uL, uP, deg) => list.map(o => {
    const rings = []; let cur = null;
    for (const m of o.d.matchAll(/([MLZ])([^MLZ]*)/g)) {
      if (m[1] === 'Z') { if (cur && cur.length > 2) rings.push(cur); cur = null; continue; }
      const n = m[2].trim().split(/[ ,]+/).map(Number);
      if (m[1] === 'M') { if (cur && cur.length > 2) rings.push(cur); cur = []; }
      for (let i = 0; i + 1 < n.length; i += 2) cur.push([uL(n[i]) * D2R, uP(n[i + 1]) * D2R]);
    }
    if (cur && cur.length > 2) rings.push(cur);
    return { id: o.id, c: o.c, rings, lab: [uL(o.lx) * D2R, uP(o.ly) * D2R], size: Math.max(o.box[2], o.box[3]) / deg };
  });
  let SW = null, SJ = null;
  // ちきゅうぎ だけ の くに（map-extra.js：なんきょく たいりく・ちいさな くに。けいど・いど の まま）
  const extra = () => typeof MAP_EXTRA === 'undefined' ? [] : MAP_EXTRA.map(o => {
    const rings = o.rings.map(r => { const a = []; for (let i = 0; i + 1 < r.length; i += 2) a.push([r[i] * D2R, r[i + 1] * D2R]); return a; });
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const r of o.rings) for (let i = 0; i + 1 < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
    return { id: o.id, c: o.c, rings, lab: [o.lab[0] * D2R, o.lab[1] * D2R], size: Math.max(x1 - x0, y1 - y0, 0.05), tiny: o.id !== 'ATA' };
  });
  const prep = () => SW || (SW = [...extra().filter(s => !s.tiny), ...parse(MAP_WORLD.list, unLon, unLat, KW), ...extra().filter(s => s.tiny)]);
  const prepJ = () => SJ || (SJ = typeof MAP_JP === 'undefined' ? [] : parse(MAP_JP.list, unLonJ, unLatJ, JK));

  window.CzGlobe = function (cv, opt) {
    const ctx = cv.getContext('2d');
    const ZMAX = () => G.mode === 'jp' ? 16 : 10;
    const G = { mode: 'w', on: false, lam: -135 * D2R, phi: 25 * D2R, zoom: 1, paths: [], raf: 0, anim: null };
    let W = 0, H = 0, dpr = 1, R = 0, cx = 0, cy = 0;
    const size = () => {
      const r = cv.parentElement.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(50, r.width); H = Math.max(50, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
    };
    // λ,φ → がめん の てん（みえない がわ は ふち に よせる）。[x, y, みえる か]
    function proj(l, p) {
      const sp0 = Math.sin(G.phi), cp0 = Math.cos(G.phi), dl = l - G.lam, cp = Math.cos(p), sp = Math.sin(p), cdl = Math.cos(dl);
      let x = cp * Math.sin(dl), y = cp0 * sp - sp0 * cp * cdl; const z = sp0 * sp + cp0 * cp * cdl;
      if (z < 0) { const k = 1 / (Math.hypot(x, y) || 1); x *= k; y *= k; }
      return [cx + x * R, cy - y * R, z >= 0];
    }
    // 3D（x：みぎ、y：うえ、z：てまえ）
    function rot(l, p) { const sp0 = Math.sin(G.phi), cp0 = Math.cos(G.phi), dl = l - G.lam, cp = Math.cos(p), sp = Math.sin(p), cdl = Math.cos(dl); return [cp * Math.sin(dl), cp0 * sp - sp0 * cp * cdl, sp0 * sp + cp0 * cp * cdl]; }
    // りんかく を ちへいせん（みえる がわ の ふち）で きる。みえない ところ は ふち の まるい せん で つなぐ
    function clipRing(ring) {
      const P = ring.map(([l, p]) => rot(l, p)), N = P.length; let s0 = -1, allV = true;
      for (let i = 0; i < N; i++) { if (P[i][2] >= 0) { if (s0 < 0) s0 = i; } else allV = false; }
      if (s0 < 0) return null;
      const sc = q => [cx + q[0] * R, cy - q[1] * R];
      if (allV) return P.map(sc);
      const cross = (a, b) => { const t = a[2] / (a[2] - b[2]), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, k = 1 / (Math.hypot(x, y) || 1); return [x * k, y * k, 0]; };
      const out = [sc(P[s0])]; let prev = P[s0], pv = true, exitA = 0;
      for (let k = 1; k <= N; k++) {
        const cur = P[(s0 + k) % N], v = cur[2] >= 0;
        if (pv && !v) { const e = cross(prev, cur); out.push(sc(e)); exitA = Math.atan2(e[1], e[0]); }
        else if (!pv && v) {
          const e = cross(prev, cur), entA = Math.atan2(e[1], e[0]); let d = entA - exitA; d = Math.atan2(Math.sin(d), Math.cos(d));
          const n = Math.ceil(Math.abs(d) / 0.08); for (let j = 1; j < n; j++) { const a = exitA + d * j / n; out.push([cx + Math.cos(a) * R, cy - Math.sin(a) * R]); }
          out.push(sc(e)); if (k < N) out.push(sc(cur));
        } else if (v && k < N) out.push(sc(cur));
        prev = cur; pv = v;
      }
      return out.length > 2 ? out : null;
    }
    // がめん の てん → λ,φ（ちきゅう の そと なら null）
    function unproj(sx, sy) {
      const x = (sx - cx) / R, y = (cy - sy) / R, r2 = x * x + y * y; if (r2 > 1) return null;
      const z = Math.sqrt(1 - r2), sp0 = Math.sin(G.phi), cp0 = Math.cos(G.phi);
      const p = Math.asin(y * cp0 + z * sp0), l = G.lam + Math.atan2(x, z * cp0 - y * sp0);
      return [l, p];
    }
    function draw() {
      G.raf = 0; if (!G.on) return;
      const jp = G.mode === 'jp', t = performance.now(); size();
      // にほん：せかい の くに を うすい いろ で かいて（にほん は のぞく）、その うえ に けん（タップ できる のは けん だけ）
      const S = jp ? [...prep().filter(s => s.id !== 'JPN').map(s => ({ ...s, bg: true })), ...prepJ()] : prep(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      R = Math.min(W, H) * 0.44 * G.zoom; cx = W / 2; cy = H / 2;
      // うちゅう と ひかり の わ
      const sky = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25); sky.addColorStop(0, 'rgba(140,200,255,.55)'); sky.addColorStop(1, 'rgba(140,200,255,0)');
      ctx.fillStyle = sky; ctx.beginPath(); ctx.arc(cx, cy, R * 1.25, 0, 7); ctx.fill();
      // うみ
      const sea = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R); sea.addColorStop(0, '#4a90d8'); sea.addColorStop(1, '#1f5ea8');   // きたアメリカ（みずいろ）が うみ に まぎれない こい あお
      ctx.fillStyle = sea; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
      // けいせん・いせん（30° ごと）
      ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1;
      for (let lo = -180; lo < 180; lo += 30) { ctx.beginPath(); let pen = false; for (let la = -90; la <= 90; la += 5) { const [x, y, v] = proj(lo * D2R, la * D2R); if (v) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false; } ctx.stroke(); }
      for (let la = -60; la <= 60; la += 30) { ctx.beginPath(); let pen = false; for (let lo = -180; lo <= 180; lo += 5) { const [x, y, v] = proj(lo * D2R, la * D2R); if (v) { pen ? ctx.lineTo(x, y) : ctx.moveTo(x, y); pen = true; } else pen = false; } if (la === 0) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); } else ctx.stroke(); }
      // くに
      G.paths = [];
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(0.6, Math.min(1.4, R / 260));
      for (const s of S) {
        const path = new Path2D(); let any = false;
        for (const ring of s.rings) {
          const pts = clipRing(ring); if (!pts) continue; any = true;
          path.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], pts[i][1]); path.closePath();
        }
        if (!any) continue;
        if (s.tiny && s.size * D2R * R < 10) {   // ちいさな しま の くに：まる で しるし（タップ しやすい おおきさ）
          const [x, y, v] = proj(s.lab[0], s.lab[1]); if (!v) continue;
          path.moveTo(x + 6, y); path.arc(x, y, 6, 0, 7);
          ctx.fillStyle = s.bg ? '#ece4d0' : opt.color(s.id, s.c, t) || '#d8dce0'; ctx.fill(path); ctx.save(); ctx.strokeStyle = 'rgba(90,70,50,.55)'; ctx.lineWidth = 1.2; ctx.stroke(path); ctx.restore();
          if (!s.bg) G.paths.push([s, path]); continue;
        }
        ctx.fillStyle = s.bg ? '#ece4d0' : opt.color(s.id, s.c, t) || '#d8dce0'; ctx.fill(path); ctx.stroke(path);
        if (s.tiny && s.size * D2R * R < 28) {   // ちいさな くに：まわり に まる（みつけやすく・タップ しやすく）
          const [x, y, v] = proj(s.lab[0], s.lab[1]);
          if (v) { const rr = Math.max(9, s.size * D2R * R / 2 + 4), ring = new Path2D(); ring.arc(x, y, rr, 0, 7); ctx.save(); ctx.strokeStyle = 'rgba(90,70,50,.6)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 2]); ctx.stroke(ring); ctx.restore(); path.addPath(ring); }
        }
        if (!s.bg) G.paths.push([s, path]);
      }
      // かげ（まるく みえる ように）
      const sh = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.2, cx, cy, R * 1.02); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(0.7, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(10,40,90,.35)');
      ctx.fillStyle = sh; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx.restore();
      // くに の なまえ（ひろげる まえ は なまえ が はいる おおきさ の くに だけ。ひろげると ふえる。おおきい くに から、かさならない ように）
      if ((!opt.labels || opt.labels())) {   // クイズ の とき は ださない（こたえ が みえる）
        const fs = Math.max(11, Math.min(15, 10 + G.zoom)), boxes = [];
        ctx.font = `800 ${fs}px "M PLUS Rounded 1c",system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        for (const [s] of G.paths.slice().sort((a, b) => b[0].size - a[0].size)) {
          if (s.size * D2R * R < (s.tiny ? 0 : 26) || (s.tiny && G.zoom < 4)) continue;
          let [x, y, v] = proj(s.lab[0], s.lab[1]); if (!v) continue; if (s.tiny) y -= Math.max(14, s.size * D2R * R / 2 + 10);   // ちいさな くに は かたち の うえ に（かくさない）
          const t = opt.name(s.id); if (!t) continue;
          const w = ctx.measureText(t).width + 6; if (G.zoom < 1.6 && s.size * D2R * R < w * 0.8) continue;
          const b = [x - w / 2, y - fs / 2 - 2, w, fs + 4];
          if (boxes.some(o => b[0] < o[0] + o[2] && o[0] < b[0] + b[2] && b[1] < o[1] + o[3] && o[1] < b[1] + b[3])) continue;
          boxes.push(b); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeText(t, x, y); ctx.fillStyle = '#3a3030'; ctx.fillText(t, x, y);
        }
      }
    }
    const redraw = () => { if (G.on && !G.raf) G.raf = requestAnimationFrame(draw); };
    // ひかる くに が ある あいだ は うごかしつづける（opt.live）
    const tick = () => { if (G.on && opt.live && opt.live()) redraw(); };
    if (window.PW) PW.loop(tick, { fps: 5, rest: 2 }); else { const go = () => { tick(); requestAnimationFrame(go); }; requestAnimationFrame(go); } // でんち：common/power.js
    const clampPhi = () => { G.phi = Math.max(-80 * D2R, Math.min(80 * D2R, G.phi)); };

    /* ゆび：1ぽん で まわす（はなすと すこし すべる）、2ほん で ひろげる、うごかさず に はなすと タップ */
    const ptrs = new Map(); let g = null, moved = false, spin = 0; const SLIDE = 325;   // すべり の ながさ（ms。iPad の スクロール と おなじ くらい）
    // つかんだ ばしょ が ゆび の した に ついて くる ように まわす：がめん の (x0,y0) に ある ばしょ を (x1,y1) へ
    const EDGE = 0.9;   // ふち の ちかく・そと は すこし の ゆび で おおきく まわる ので、ゆび の うごいた ぶん だけ まわす
    function dragBy(x0, y0, x1, y1) {
      const a = unproj(x0, y0), X = (x1 - cx) / R, Y = (cy - y1) / R, r = Math.hypot(X, Y), p0 = G.phi, l0 = G.lam;
      if (a && r < EDGE && Math.hypot(x0 - cx, y0 - cy) < EDGE * R) {
        const z = Math.sqrt(1 - r * r), A = Math.hypot(Y, z), q = Math.sin(a[1]) / A;
        if (Math.abs(q) <= 1) {
          const d = Math.atan2(Y, z), s = Math.asin(q), c = [s - d, Math.PI - s - d].map(v => Math.atan2(Math.sin(v), Math.cos(v)));
          G.phi = Math.abs(c[0] - p0) <= Math.abs(c[1] - p0) ? c[0] : c[1]; clampPhi();
          const l = a[0] - Math.atan2(X, z * Math.cos(G.phi) - Y * Math.sin(G.phi)), dl = Math.atan2(Math.sin(l - l0), Math.cos(l - l0));
          const lim = Math.hypot(x1 - x0, y1 - y0) / R * 6 + 1e-6;   // きょく の まわり で くるっと まわりすぎない
          if (Math.abs(dl) <= lim && Math.abs(G.phi - p0) <= lim) { G.lam = l0 + dl; return; }
        }
      }
      G.lam = l0 - (x1 - x0) / R / Math.max(0.35, Math.cos(p0)); G.phi = p0 + (y1 - y0) / R; clampPhi();
    }
    let hist = [];   // さいきん の むき [じかん, lam, phi]（はなした とき の はやさ を だす）
    const note = () => { const t = performance.now(); hist.push([t, G.lam, G.phi]); while (hist.length > 2 && t - hist[0][0] > 100) hist.shift(); };
    const start = () => { const a = [...ptrs.values()]; hist = []; g = { a: a.map(p => [p.x, p.y]), zoom: G.zoom, d: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; };
    cv.addEventListener('pointerdown', e => { if (!G.on) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) { } cancelAnimationFrame(spin); G.anim = null; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) moved = false; start(); });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId) || !g) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); const a = [...ptrs.values()];
      if (a.length > 1) { const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (g.d) G.zoom = Math.max(0.8, Math.min(ZMAX(), g.zoom * d / g.d)); moved = true; }
      else {
        const [px, py] = g.a[0]; if (!moved && Math.hypot(a[0].x - px, a[0].y - py) < 8) return;
        if (!moved) { moved = true; g.a[0] = [a[0].x, a[0].y]; note(); return; }   // うごきはじめ に とばない
        const b = cv.getBoundingClientRect(); dragBy(px - b.left, py - b.top, a[0].x - b.left, a[0].y - b.top); g.a[0] = [a[0].x, a[0].y]; note();
      }
      redraw();
    });
    const end = e => {
      if (!ptrs.delete(e.pointerId)) return;
      if (ptrs.size) { start(); return; }
      g = null;
      if (!moved) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (let i = G.paths.length - 1; i >= 0; i--) if (ctx.isPointInPath(G.paths[i][1], x * dpr, y * dpr)) return opt.onTap(G.paths[i][0].id); return; }
      // すべる：はなす まえ の はやさ・むき（よこ も たて も）の まま、だんだん ゆっくり。とめて から はなすと すべらない
      const n = performance.now(), h = hist.filter(q => n - q[0] < 100), a = h[0], b = h[h.length - 1]; hist = [];
      if (e.type === 'pointercancel' || h.length < 2 || n - b[0] > 50 || b[0] - a[0] < 5) return;
      const cap = v => Math.max(-0.01, Math.min(0.01, v)); let vl = cap((b[1] - a[1]) / (b[0] - a[0])), vp = cap((b[2] - a[2]) / (b[0] - a[0])), t0 = n;
      const go = () => {
        if (!G.on) return; const t = performance.now(), dt = Math.min(100, t - t0), k = Math.exp(-dt / SLIDE); t0 = t;
        G.lam += vl * SLIDE * (1 - k); G.phi += vp * SLIDE * (1 - k); clampPhi(); vl *= k; vp *= k; draw();
        if (Math.hypot(vl, vp) * R > 0.012) spin = requestAnimationFrame(go);   // 1びょう に 12ドット より おそく なったら とまる
      };
      spin = requestAnimationFrame(go);
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { if (!G.on) return; e.preventDefault(); G.zoom = Math.max(0.8, Math.min(ZMAX(), G.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); redraw(); }, { passive: false });
    window.addEventListener('resize', redraw);

    // その ばしょ が まんなか に くる ように まわす（すこし ずつ）
    function focus(lon, lat, zoom) {
      const tl = lon * D2R, tp = lat * D2R, l0 = G.lam, p0 = G.phi, z0 = G.zoom, z1 = zoom || G.zoom;
      let dl = tl - l0; dl = Math.atan2(Math.sin(dl), Math.cos(dl));
      const t0 = performance.now(); cancelAnimationFrame(spin);
      const step = () => { const k = Math.min(1, (performance.now() - t0) / 600), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; G.lam = l0 + dl * e; G.phi = p0 + (tp - p0) * e; G.zoom = z0 + (z1 - z0) * e; clampPhi(); draw(); if (k < 1 && G.on) spin = requestAnimationFrame(step); };
      if (G.on) step(); else { G.lam = tl; G.phi = tp; G.zoom = z1; clampPhi(); }
    }
    // ひらいた ちず の みえて いる はこ [x, y, w, h] → その まんなか を むく（せかい ぜんぶ の とき は まわさない）
    function focusBox(b) {
      if (!b) return;
      if (G.mode === 'jp') { const deg = b[2] / (JC * JK); return focus(unLonJ(b[0] + b[2] / 2), unLatJ(b[1] + b[3] / 2), deg > 20 ? 2.4 : Math.max(1, Math.min(14, 100 / deg))); }
      if (b[2] > 700) return focus(G.lam / D2R, G.phi / D2R, 1);
      focus(unLon(b[0] + b[2] / 2), unLat(b[1] + b[3] / 2), Math.max(1, Math.min(4, 360 / b[2])));
    }
    return {
      get on() { return G.on; }, get state() { return G; }, focusBox, get mode() { return G.mode; }, set mode(m) { if (m !== G.mode) { G.mode = m; G.zoom = Math.min(G.zoom, ZMAX()); this.redraw(); } },
      show() { G.on = true; cv.hidden = false; redraw(); },
      hide() { G.on = false; cv.hidden = true; cancelAnimationFrame(spin); },
      focus, redraw, unproj: (x, y) => unproj(x, y), proj: (l, p) => proj(l * D2R, p * D2R),
    };
  };
})();
