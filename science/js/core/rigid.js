/* 2D の かたい からだ（剛体）の うごき：つくえの うえを すべる もの（うえから みた ず）。
   ・ちから（fx,fy）と ねじる ちから（t）を つみあげて、こていの じかん きざみで うごかす（はんいんてき オイラー）
   ・つくえの まさつ：とまって いる ものは せいしまさつ を こえる まで うごかない／うごいて いる ものは どうまさつ で おそく なる
   ・ぶつかり：はこ（box）と まる（circle）。SAT で かさなりを みつけ、いんぱるす と いちの ほせい で わける
   ・ドラッグ ちゅう（kinematic）は ゆびに ついて いき、ほかの ものを おす（おもさ むげんだい あつかい）
   ・NaN・はっさん を みつけたら まえの いちに もどす
   たんい：m・kg・s・N。y は がめんの した むき が プラス。 */
import { G } from './materials.js';

export const MAX_V = 3, MAX_W = 40;

export function makeBody(o) {
  const b = { id: o.id, x: o.x, y: o.y, a: o.a || 0, vx: 0, vy: 0, w: 0, m: o.m, shape: o.shape,
    fixed: !!o.fixed, kinematic: false, target: null, fx: 0, fy: 0, t: 0, touching: new Set(), px: o.x, py: o.y, pa: o.a || 0 };
  const s = o.shape;
  b.I = s.type === 'circle' ? 0.5 * o.m * s.r * s.r : o.m * (s.w * s.w + s.h * s.h) / 12;
  b.rf = s.type === 'circle' ? s.r * 0.6 : (s.w + s.h) / 6;   // まさつの ねじる ちから の うで（めやす）
  return b;
}
const invM = b => (b.fixed || b.kinematic) ? 0 : 1 / b.m;
const invI = b => (b.fixed || b.kinematic) ? 0 : 1 / b.I;

export function localToWorld(b, lx, ly) { const c = Math.cos(b.a), s = Math.sin(b.a); return { x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c }; }
export function worldToLocal(b, wx, wy) { const c = Math.cos(b.a), s = Math.sin(b.a), dx = wx - b.x, dy = wy - b.y; return { x: dx * c + dy * s, y: -dx * s + dy * c }; }
export function corners(b) {
  const { w, h } = b.shape, hw = w / 2, hh = h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => localToWorld(b, x, y));
}
export function applyForceAt(b, fx, fy, px, py) { b.fx += fx; b.fy += fy; b.t += (px - b.x) * fy - (py - b.y) * fx; }

/* ---------- ぶつかりの けんさ（法線は A → B）---------- */
function project(pts, ax, ay) { let mn = Infinity, mx = -Infinity; for (const p of pts) { const d = p.x * ax + p.y * ay; if (d < mn) mn = d; if (d > mx) mx = d; } return [mn, mx]; }
function boxBox(A, B) {
  const ca = corners(A), cb = corners(B);
  const axes = [[Math.cos(A.a), Math.sin(A.a), 0], [-Math.sin(A.a), Math.cos(A.a), 0], [Math.cos(B.a), Math.sin(B.a), 1], [-Math.sin(B.a), Math.cos(B.a), 1]];
  let best = null;
  for (const [ax, ay, who] of axes) {
    const [a0, a1] = project(ca, ax, ay), [b0, b1] = project(cb, ax, ay);
    const o = Math.min(a1, b1) - Math.max(a0, b0);
    if (o <= 0) return null;
    if (!best || o < best.depth) best = { nx: ax, ny: ay, depth: o, who };
  }
  // むきを A → B に そろえる
  if ((B.x - A.x) * best.nx + (B.y - A.y) * best.ny < 0) { best.nx = -best.nx; best.ny = -best.ny; }
  // ふれて いる てん：あいての いちばん ふかく はいった かど
  let p;
  if (best.who === 0) { let m = Infinity; for (const c of cb) { const d = c.x * best.nx + c.y * best.ny; if (d < m) { m = d; p = c; } } }
  else { let m = -Infinity; for (const c of ca) { const d = c.x * best.nx + c.y * best.ny; if (d > m) { m = d; p = c; } } }
  return { nx: best.nx, ny: best.ny, depth: best.depth, px: p.x, py: p.y };
}
function circleBox(C, B, flip) {
  const l = worldToLocal(B, C.x, C.y), hw = B.shape.w / 2, hh = B.shape.h / 2, r = C.shape.r;
  const cx = Math.max(-hw, Math.min(hw, l.x)), cy = Math.max(-hh, Math.min(hh, l.y));
  let dx = l.x - cx, dy = l.y - cy, d = Math.hypot(dx, dy), nlx, nly, depth;
  if (d > 1e-9) { if (d >= r) return null; nlx = dx / d; nly = dy / d; depth = r - d; }
  else { const ox = hw - Math.abs(l.x), oy = hh - Math.abs(l.y); if (ox < oy) { nlx = Math.sign(l.x) || 1; nly = 0; depth = ox + r; } else { nlx = 0; nly = Math.sign(l.y) || 1; depth = oy + r; } }
  const c = Math.cos(B.a), s = Math.sin(B.a); let nx = nlx * c - nly * s, ny = nlx * s + nly * c;   // B → C
  const p = localToWorld(B, cx, cy);
  if (!flip) { nx = -nx; ny = -ny; }   // C が A のとき：A(C) → B
  return { nx, ny, depth, px: p.x, py: p.y };
}
export function collide(A, B) {
  const ta = A.shape.type, tb = B.shape.type;
  if (ta === 'box' && tb === 'box') return boxBox(A, B);
  if (ta === 'circle' && tb === 'circle') {
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy), r = A.shape.r + B.shape.r;
    if (d >= r) return null; const nx = d > 1e-9 ? dx / d : 1, ny = d > 1e-9 ? dy / d : 0;
    return { nx, ny, depth: r - d, px: A.x + nx * A.shape.r, py: A.y + ny * A.shape.r };
  }
  if (ta === 'circle') return circleBox(A, B, false);
  return circleBox(B, A, true);
}

/* ---------- ぶつかりの しょり ---------- */
function resolve(A, B, c, opt) {
  const ia = invM(A), ib = invM(B), iia = invI(A), iib = invI(B);
  if (ia + ib === 0) return;
  const rax = c.px - A.x, ray = c.py - A.y, rbx = c.px - B.x, rby = c.py - B.y;
  const vax = A.vx - A.w * ray, vay = A.vy + A.w * rax, vbx = B.vx - B.w * rby, vby = B.vy + B.w * rbx;
  const rvx = vbx - vax, rvy = vby - vay, vn = rvx * c.nx + rvy * c.ny;
  if (vn < 0) {
    const ran = rax * c.ny - ray * c.nx, rbn = rbx * c.ny - rby * c.nx;
    const k = ia + ib + ran * ran * iia + rbn * rbn * iib;
    const j = -(1 + opt.restitution) * vn / k;
    const jx = j * c.nx, jy = j * c.ny;
    A.vx -= jx * ia; A.vy -= jy * ia; A.w -= ran * j * iia;
    B.vx += jx * ib; B.vy += jy * ib; B.w += rbn * j * iib;
    // すべりの まさつ（ものどうし）
    const tx = -c.ny, ty = c.nx, vt = rvx * tx + rvy * ty;
    const rat = rax * ty - ray * tx, rbt = rbx * ty - rby * tx;
    const kt = ia + ib + rat * rat * iia + rbt * rbt * iib;
    let jt = -vt / kt; const lim = opt.contactMu * j; jt = Math.max(-lim, Math.min(lim, jt));
    A.vx -= jt * tx * ia; A.vy -= jt * ty * ia; A.w -= rat * jt * iia;
    B.vx += jt * tx * ib; B.vy += jt * ty * ib; B.w += rbt * jt * iib;
  }
}
function separate(A, B, c) {
  const ia = invM(A), ib = invM(B);
  if (ia + ib === 0) {   // ドラッグ ちゅう の もの は うごかない もの（かべ）を すりぬけない
    const k = Math.max(0, c.depth - 0.0002);
    if (A.kinematic && B.fixed && !B.kinematic) { A.x -= c.nx * k; A.y -= c.ny * k; }
    else if (B.kinematic && A.fixed && !A.kinematic) { B.x += c.nx * k; B.y += c.ny * k; }
    return;
  }
  const corr = Math.max(0, c.depth - 0.0002) * 0.8 / (ia + ib);
  A.x -= c.nx * corr * ia; A.y -= c.ny * corr * ia; B.x += c.nx * corr * ib; B.y += c.ny * corr * ib;
}

/* ---------- 1きざみ すすめる ----------
   opt：{ bounds:{x0,y0,x1,y1}, mu(b)→{s,k}（つくえの まさつ）, restitution, contactMu } */
export function stepBodies(bodies, dt, opt) {
  for (const b of bodies) { b.px = b.x; b.py = b.y; b.pa = b.a; b.touching.clear(); }
  // 1) ちから → はやさ（つくえの まさつ こみ）
  for (const b of bodies) {
    if (b.kinematic) {
      if (b.target) { let vx = (b.target.x - b.x) / dt, vy = (b.target.y - b.y) / dt; const v = Math.hypot(vx, vy), lim = 1.5; if (v > lim) { vx *= lim / v; vy *= lim / v; } b.vx = vx; b.vy = vy; } else { b.vx = b.vy = 0; }
      b.w = 0; continue;
    }
    if (b.fixed) { b.vx = b.vy = b.w = 0; continue; }
    const mu = opt.mu(b), N = b.m * G;
    const sp = Math.hypot(b.vx, b.vy), F = Math.hypot(b.fx, b.fy);
    if (sp < 1e-3 && F <= mu.s * N) { b.vx = b.vy = 0; }
    else {
      b.vx += b.fx / b.m * dt; b.vy += b.fy / b.m * dt;
      const s2 = Math.hypot(b.vx, b.vy), dv = mu.k * G * dt;
      if (s2 <= dv) { b.vx = b.vy = 0; } else { b.vx -= b.vx / s2 * dv; b.vy -= b.vy / s2 * dv; }
    }
    const tl = mu.s * N * b.rf;
    if (Math.abs(b.w) < 0.02 && Math.abs(b.t) <= tl) { b.w = 0; }
    else {
      b.w += b.t / b.I * dt; const dw = mu.k * N * b.rf / b.I * dt;
      if (Math.abs(b.w) <= dw) b.w = 0; else b.w -= Math.sign(b.w) * dw;
    }
    const s3 = Math.hypot(b.vx, b.vy); if (s3 > MAX_V) { b.vx *= MAX_V / s3; b.vy *= MAX_V / s3; }
    if (Math.abs(b.w) > MAX_W) b.w = Math.sign(b.w) * MAX_W;
  }
  // 2) ぶつかり（はやさ）
  const pairs = [];
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const A = bodies[i], B = bodies[j];
    const ra = A.shape.type === 'circle' ? A.shape.r : Math.hypot(A.shape.w, A.shape.h) / 2, rb = B.shape.type === 'circle' ? B.shape.r : Math.hypot(B.shape.w, B.shape.h) / 2;
    if (Math.hypot(A.x - B.x, A.y - B.y) > ra + rb) continue;
    const c = collide(A, B); if (c) { pairs.push([A, B, c]); A.touching.add(B.id); B.touching.add(A.id); }
  }
  for (let it = 0; it < 4; it++) for (const [A, B, c] of pairs) resolve(A, B, c, opt);
  // 3) うごかす
  for (const b of bodies) { if (b.fixed && !b.kinematic) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; }
  // 4) かさなりを なおす
  for (let it = 0; it < 3; it++) for (const [A, B] of pairs) { const c = collide(A, B); if (c) separate(A, B, c); }
  // 5) つくえの そと に でない
  const bd = opt.bounds;
  for (const b of bodies) {
    if (b.fixed && !b.kinematic) continue;
    const ext = b.shape.type === 'circle' ? { x: b.shape.r, y: b.shape.r } : (() => { const c = corners(b); return { x: Math.max(...c.map(p => Math.abs(p.x - b.x))), y: Math.max(...c.map(p => Math.abs(p.y - b.y))) }; })();
    if (b.x - ext.x < bd.x0) { b.x = bd.x0 + ext.x; if (b.vx < 0) b.vx = -b.vx * 0.2; }
    if (b.x + ext.x > bd.x1) { b.x = bd.x1 - ext.x; if (b.vx > 0) b.vx = -b.vx * 0.2; }
    if (b.y - ext.y < bd.y0) { b.y = bd.y0 + ext.y; if (b.vy < 0) b.vy = -b.vy * 0.2; }
    if (b.y + ext.y > bd.y1) { b.y = bd.y1 - ext.y; if (b.vy > 0) b.vy = -b.vy * 0.2; }
  }
  // 6) NaN の けんさ
  for (const b of bodies) {
    if (![b.x, b.y, b.a, b.vx, b.vy, b.w].every(Number.isFinite)) { b.x = b.px; b.y = b.py; b.a = b.pa; b.vx = b.vy = b.w = 0; }
  }
  for (const b of bodies) { b.fx = b.fy = b.t = 0; }
}
