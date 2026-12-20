/* ひかり の けいさん（2D の こうせん ついせき）。DOM なし・ブラウザ なし でも うごく。
   たんい は m。ひかり は まっすぐ すすみ、かがみ で はねかえり（はいる かくど＝でる かくど）、
   レンズ で まがり（うすい レンズ：かたむき が h/f だけ かわる）、ガラス・プリズム の さかいめ で くっせつ（スネル の ほうそく）。
   しろい ひかり は プリズム に はいる と 6いろ に わかれる（いろ で くっせつりつ が ちがう）。 */

// いろ（rgb は エネルギー の わりあい。しろ を わけた 6いろ を たすと [1,1,1]）
export const BANDS = [
  { k: 'r', name: 'あか', rgb: [0.4, 0, 0], show: [255, 60, 50], n: 1.50 },
  { k: 'o', name: 'だいだい', rgb: [0.3, 0.12, 0], show: [255, 150, 30], n: 1.51 },
  { k: 'y', name: 'きいろ', rgb: [0.3, 0.3, 0], show: [255, 235, 40], n: 1.52 },
  { k: 'g', name: 'みどり', rgb: [0, 0.4, 0.05], show: [70, 220, 80], n: 1.535 },
  { k: 'c', name: 'みずいろ', rgb: [0, 0.18, 0.3], show: [60, 180, 255], n: 1.55 },
  { k: 'v', name: 'むらさき', rgb: [0, 0, 0.65], show: [150, 80, 255], n: 1.57 },
];
// あかり の いろ（パラメータ の かず）：0 しろ・1 あか・2 みどり・3 あお
export const LIGHTS = [
  { k: 'w', name: 'しろ', rgb: [1, 1, 1], show: [255, 255, 235], n: 1.53 },
  { k: 'R', name: 'あか', rgb: [1, 0, 0], show: [255, 60, 50], n: 1.50 },
  { k: 'G', name: 'みどり', rgb: [0, 1, 0], show: [60, 230, 80], n: 1.535 },
  { k: 'B', name: 'あお', rgb: [0, 0, 1], show: [70, 110, 255], n: 1.565 },
];
const EPS = 1e-7, MAXB = 40;

export const toW = (inst, lx, ly) => { const c = Math.cos(inst.rotation), s = Math.sin(inst.rotation); return { x: inst.position.x + c * lx - s * ly, y: inst.position.y + s * lx + c * ly }; };
export const toL = (inst, x, y) => { const c = Math.cos(inst.rotation), s = Math.sin(inst.rotation), dx = x - inst.position.x, dy = y - inst.position.y; return { x: c * dx + s * dy, y: -s * dx + c * dy }; };
const mm = v => v / 1000;

/* elements：[{ inst, def }]。def.optic：
   { kind:'source', rays:[[lx,ly]...], dir:[1,0] }（あかり。からだ は ひかり を とめる）
   { kind:'mirror', len }・{ kind:'lens', len, f }（ローカル の y じく に そった せん）
   { kind:'glass', poly:[[x,y]...], disp }（とうめい。disp なら しろ が わかれる）
   { kind:'abs', poly } か { kind:'abs', r }（ひかり を とめる：いた・スクリーン・まと） */
export function buildScene(elements) {
  const S = { mirrors: [], lenses: [], glass: [], abs: [], sources: [] };
  for (const { inst, def } of elements) {
    const o = def.optic; if (!o) continue;
    const W = (x, y) => toW(inst, mm(x), mm(y));
    const polyW = p => p.map(([x, y]) => W(x, y));
    if (o.kind === 'mirror') S.mirrors.push({ inst, a: W(-o.len / 2, 0), b: W(o.len / 2, 0) });
    else if (o.kind === 'lens') S.lenses.push({ inst, a: W(0, -o.len / 2), b: W(0, o.len / 2), c: W(0, 0), ax: { x: Math.cos(inst.rotation), y: Math.sin(inst.rotation) }, f: mm((inst.parameters.f) || o.f) });
    else if (o.kind === 'glass') S.glass.push({ inst, pts: polyW(o.poly), disp: !!o.disp, n: o.n || 1.5 });
    else if (o.kind === 'abs') S.abs.push(o.r ? { inst, c: W(0, 0), r: mm(o.r) } : { inst, pts: polyW(o.poly) });
    if (o.kind === 'source') {
      S.abs.push({ inst, pts: polyW(o.body), src: true });
      const L = LIGHTS[inst.parameters.color || 0] || LIGHTS[0], d = toW({ position: { x: 0, y: 0 }, rotation: inst.rotation }, 1, 0);
      o.rays.forEach(([x, y], i) => S.sources.push({ inst, p: W(x, y), d, L, idx: i, width: o.width || 1.2 }));
    }
  }
  return S;
}
// せん（a→b）と ひかり（p＋t d）が ぶつかる t と、せん の うえ の いち u（0〜1）
function segHit(p, d, a, b) {
  const ex = b.x - a.x, ey = b.y - a.y, den = d.x * ey - d.y * ex; if (Math.abs(den) < 1e-14) return null;
  const qx = a.x - p.x, qy = a.y - p.y, t = (qx * ey - qy * ex) / den, u = (qx * d.y - qy * d.x) / den;
  return t > EPS && u >= 0 && u <= 1 ? { t, u } : null;
}
function circHit(p, d, c, r) {
  const fx = p.x - c.x, fy = p.y - c.y, b = fx * d.x + fy * d.y, cc = fx * fx + fy * fy - r * r, D = b * b - cc; if (D < 0) return null;
  const s = Math.sqrt(D), t1 = -b - s, t2 = -b + s; const t = t1 > EPS ? t1 : t2 > EPS ? t2 : null; return t == null ? null : { t };
}
const refl = (d, n) => { const k = 2 * (d.x * n.x + d.y * n.y); return { x: d.x - k * n.x, y: d.y - k * n.y }; };
const unit = v => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
const insidePoly = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };

/* ついせき：segs（かく ための せん）・hits（ひかり が とまった ところ）・refl（かがみ で はねかえった ところ） を かえす */
export function trace(S, bounds) {
  const out = { segs: [], hits: [], refl: [], glassPass: [] };
  const stack = [];
  for (const s of S.sources) {
    const g0 = S.glass.find(g => insidePoly(g.pts, s.p.x, s.p.y)) || null;   // あかり が ガラス の なか（ふつう は ない）
    stack.push({ p: s.p, d: s.d, rgb: s.L.rgb, show: s.L.show, n: s.L.n, band: s.L.k === 'w' ? 'w' : s.L.k, src: s.inst.instanceId, color: s.L.k, ray: s.idx, I: 1, width: s.width, in: g0, via: { mirror: 0, lens: 0, glass: 0, prism: 0 }, depth: 0, lastMirror: null });
  }
  while (stack.length) {
    const R = stack.pop();
    if (R.depth > MAXB) continue;
    let best = null;
    const take = (t, o) => { if (!best || t < best.t) best = { t, ...o }; };
    if (R.in) {   // ガラス の なか：その ガラス の へり だけ
      const P = R.in.pts; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], h = segHit(R.p, R.d, a, b); if (h) take(h.t, { kind: 'gedge', g: R.in, a, b }); }
    } else {
      for (const m of S.mirrors) { const h = segHit(R.p, R.d, m.a, m.b); if (h) take(h.t, { kind: 'mirror', m }); }
      for (const l of S.lenses) { const h = segHit(R.p, R.d, l.a, l.b); if (h) take(h.t, { kind: 'lens', l, u: h.u }); }
      for (const g of S.glass) { const P = g.pts; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], h = segHit(R.p, R.d, a, b); if (h) take(h.t, { kind: 'gedge', g, a, b }); } }
      for (const A of S.abs) {
        if (A.r) { const h = circHit(R.p, R.d, A.c, A.r); if (h) take(h.t, { kind: 'abs', A }); continue; }
        const P = A.pts; for (let i = 0; i < P.length; i++) { const h = segHit(R.p, R.d, P[i], P[(i + 1) % P.length]); if (h && !(A.src && A.inst.instanceId === R.src && R.depth === 0)) take(h.t, { kind: 'abs', A }); }
      }
    }
    // つくえ の はし
    let tb = Infinity; const { x0, y0, x1, y1 } = bounds;
    if (R.d.x > 1e-12) tb = Math.min(tb, (x1 - R.p.x) / R.d.x); if (R.d.x < -1e-12) tb = Math.min(tb, (x0 - R.p.x) / R.d.x);
    if (R.d.y > 1e-12) tb = Math.min(tb, (y1 - R.p.y) / R.d.y); if (R.d.y < -1e-12) tb = Math.min(tb, (y0 - R.p.y) / R.d.y);
    if (!best || best.t > tb) { const q = { x: R.p.x + R.d.x * Math.max(0, tb), y: R.p.y + R.d.y * Math.max(0, tb) }; out.segs.push(seg(R, q)); continue; }
    const q = { x: R.p.x + R.d.x * best.t, y: R.p.y + R.d.y * best.t };
    out.segs.push(seg(R, q));
    const next = (d, extra = {}) => stack.push({ ...R, p: q, d: unit(d), depth: R.depth + 1, via: { ...R.via }, ...extra });
    if (best.kind === 'abs') {
      const A = best.A, l = toL(A.inst, q.x, q.y);
      out.hits.push({ inst: A.inst.instanceId, x: q.x, y: q.y, s: l.y, lx: l.x, rgb: R.rgb, show: R.show, I: R.I, src: R.src, color: R.color, band: R.band, ray: R.ray, via: R.via, d: R.d });
    } else if (best.kind === 'mirror') {
      const m = best.m, ex = m.b.x - m.a.x, ey = m.b.y - m.a.y; let n = unit({ x: -ey, y: ex }); if (n.x * R.d.x + n.y * R.d.y > 0) n = { x: -n.x, y: -n.y };
      const inc = Math.acos(Math.min(1, -(n.x * R.d.x + n.y * R.d.y)));
      out.refl.push({ inst: m.inst.instanceId, x: q.x, y: q.y, n, inc, src: R.src, show: R.show });
      const v = { ...R.via, mirror: R.via.mirror + 1 };
      stack.push({ ...R, p: q, d: unit(refl(R.d, n)), I: R.I * 0.95, depth: R.depth + 1, via: v, lastMirror: m.inst.instanceId });
    } else if (best.kind === 'lens') {
      const L = best.l, ax = L.ax, h = ((q.x - L.c.x) * -ax.y + (q.y - L.c.y) * ax.x);   // レンズ の まんなか から の たかさ（ローカル y）
      const dl = R.d.x * ax.x + R.d.y * ax.y, dt = R.d.x * -ax.y + R.d.y * ax.x, sx = Math.sign(dl) || 1;
      const m = dt / (Math.abs(dl) || 1e-9) - h / L.f;   // すすむ むき で みた かたむき を h/f だけ まげる
      const nl = sx, nt = m;
      next({ x: nl * ax.x - nt * ax.y, y: nl * ax.y + nt * ax.x }, { via: { ...R.via, lens: R.via.lens + 1 } });
    } else if (best.kind === 'gedge') {
      const g = best.g, ex = best.b.x - best.a.x, ey = best.b.y - best.a.y; let N = unit({ x: -ey, y: ex }); if (N.x * R.d.x + N.y * R.d.y > 0) N = { x: -N.x, y: -N.y };
      const entering = !R.in;
      // しろ が プリズム に はいる → 6いろ に わかれる
      if (entering && g.disp && R.band === 'w') { for (const B of BANDS) refract({ ...R, rgb: B.rgb, show: B.show, n: B.n, band: B.k, split: true }, q, N, g, true, stack, out); continue; }
      refract(R, q, N, g, entering, stack, out);
    }
  }
  return out;
}
function seg(R, q) { return { x1: R.p.x, y1: R.p.y, x2: q.x, y2: q.y, show: R.show, I: R.I, width: R.width, src: R.src, band: R.band, inGlass: !!R.in }; }
function refract(R, q, N, g, entering, stack, out) {
  const n = g.disp ? R.n : g.n;
  const eta = entering ? 1 / n : n, cosi = -(N.x * R.d.x + N.y * R.d.y), k = 1 - eta * eta * (1 - cosi * cosi);
  const via = { ...R.via }; if (entering) { if (g.disp) via.prism++; else via.glass++; }
  if (k < 0) { stack.push({ ...R, p: q, d: unit(refl(R.d, N)), depth: R.depth + 1, via }); return; }   // ぜんはんしゃ
  const t = { x: eta * R.d.x + (eta * cosi - Math.sqrt(k)) * N.x, y: eta * R.d.y + (eta * cosi - Math.sqrt(k)) * N.y };
  const bend = Math.acos(Math.max(-1, Math.min(1, R.d.x * t.x + R.d.y * t.y)));
  if (entering) out.glassPass.push({ inst: g.inst.instanceId, bend, src: R.src, disp: g.disp });
  stack.push({ ...R, p: q, d: unit(t), in: entering ? g : null, depth: R.depth + 1, via });
}
