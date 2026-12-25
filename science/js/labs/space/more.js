/* うちゅう の けんきゅうしつ（2かいめ）の もけい：solar（たいようけい）・jump（ほし で ジャンプ）・sat（じんこうえいせい）。
   つくえ いっぱい を さわれる。index.js の sim から よばれる：
   { start, tick(m,dt,sim,sess), grab(m,p,sim), drag(m,p,g,sim), tap(m,p,sim,sess)→bool, res(m,sim), info(m,sim,adv), draw(ctx,m,sim,H,adv) }。p は mm。
   ほぞん（m.state）：solar.y（すすんだ ねん）・solar.sel（えらんだ わくせい）、sat.p（はやさ 1〜6）。ジャンプ や とんで いる えいせい は sim.mem の なか だけ。 */
import { RAD, drawSun, drawGlobe, sidePath, globeView, TILT } from './globe.js';

/* ---------- わくせい ---------- */
// r＝ちきゅう を 1 と した おおきさ（ちょっけい）、T＝たいよう を 1しゅう する じかん（ねん）
export const PLANETS = [
  { id: 'mercury', name: 'すいせい', r: 0.38, T: 0.241, c: '#b8aa9c', d: 5, t: 'いちばん ちいさい', yr: 'やく 88にち' },
  { id: 'venus', name: 'きんせい', r: 0.95, T: 0.615, c: '#f0c878', d: 6.5, t: 'いちばん あつい', yr: 'やく 225にち' },
  { id: 'earth', name: 'ちきゅう', r: 1, T: 1, c: '#5ab0f0', d: 7, t: 'わたしたち の ほし', yr: '1ねん' },
  { id: 'mars', name: 'かせい', r: 0.53, T: 1.88, c: '#e0744a', d: 5.8, t: 'あかい すな の ほし', yr: 'やく 2ねん' },
  { id: 'jupiter', name: 'もくせい', r: 11.2, T: 11.86, c: '#e4b88a', d: 11, t: 'いちばん おおきい', yr: 'やく 12ねん' },
  { id: 'saturn', name: 'どせい', r: 9.4, T: 29.46, c: '#ecd49a', d: 9, t: 'おおきな わ が ある', yr: 'やく 29ねん' },
  { id: 'uranus', name: 'てんのうせい', r: 4, T: 84, c: '#9ae0e4', d: 7.5, t: 'よこ に たおれて いる', yr: 'やく 84ねん' },
  { id: 'neptune', name: 'かいおうせい', r: 3.9, T: 164.8, c: '#5a7af0', d: 7.5, t: 'たいよう から いちばん とおい', yr: 'やく 165ねん' },
];
const ORB = [27, 40, 54, 68, 87, 106, 122, 137], A0 = [200, 80, 320, 140, 30, 230, 110, 290], SC = { x: 146, y: 150 }, YEAR = 4;   // YEAR：「じかん」で 1ねん に かかる びょう
export const planetAt = (i, y) => { const a = (A0[i] + 360 * y / PLANETS[i].T) * RAD; return { x: SC.x + Math.cos(a) * ORB[i], y: SC.y - Math.sin(a) * ORB[i] }; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearest = (p, y) => PLANETS.reduce((b, _, i) => { const d = dist(p, planetAt(i, y)); return !b || d < b.d ? { i, d } : b; }, null);

function planetArt(ctx, P, R) {
  ctx.save(); ctx.shadowColor = 'transparent';
  const ball = () => { ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); }, ring = back => { ctx.save(); ctx.rotate(-.35); ctx.strokeStyle = '#d8b878'; ctx.lineWidth = R * .26; ctx.beginPath(); ctx.ellipse(0, 0, R * 1.62, R * .48, 0, back ? Math.PI : 0, back ? 2 * Math.PI : Math.PI); ctx.stroke(); ctx.strokeStyle = '#fff2cc'; ctx.lineWidth = R * .06; ctx.stroke(); ctx.restore(); };
  if (P.id === 'saturn') ring(true);
  if (P.id === 'earth') drawGlobe(ctx, R, globeView(.4, TILT), -138 - 90, [-.75, -.55, .35]);
  else {
    ball(); ctx.fillStyle = P.c; ctx.fill(); ctx.save(); ctx.clip(); const e = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x * R, y * R, a * R, b * R, 0, 0, 7); ctx.fill(); }, band = (y, h, c) => { ctx.fillStyle = c; ctx.fillRect(-R, y * R, 2 * R, h * R); };
    if (P.id === 'mercury') for (const [x, y, a] of [[-.3, -.3, .22], [.35, .1, .16], [-.1, .45, .2], [.25, -.55, .12], [-.6, .2, .12]]) e(x, y, a, a, '#94867a');
    if (P.id === 'venus') { band(-.6, .16, '#f8e0a8'); band(-.12, .2, '#e0a858'); band(.4, .16, '#f8e0a8'); }
    if (P.id === 'mars') { e(-.2, .1, .5, .16, '#b8502e'); e(.4, -.25, .3, .12, '#b8502e'); e(0, -.95, .4, .2, '#fff'); }
    if (P.id === 'jupiter') { band(-.7, .16, '#c08a5a'); band(-.34, .22, '#b87848'); band(.14, .2, '#c89464'); band(.56, .14, '#b87848'); e(.32, .34, .24, .15, '#d8583a'); }
    if (P.id === 'saturn') { band(-.5, .18, '#d8b46a'); band(-.05, .16, '#f6e6b8'); band(.4, .18, '#d8b46a'); }
    if (P.id === 'neptune') { e(-.2, .15, .26, .13, '#3450c0'); e(.3, -.35, .3, .05, '#c8d8ff'); }
    sidePath(ctx, R * 1.01, -.75, -.45, .48, false); ctx.fillStyle = 'rgba(12,14,52,.5)'; ctx.fill(); ctx.restore();
  }
  if (P.id === 'saturn') ring(false);
  if (P.id === 'uranus') { ctx.save(); ctx.rotate(-.15); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = R * .05; ctx.beginPath(); ctx.ellipse(0, 0, R * .3, R * 1.45, 0, -1.35, Math.PI + 1.35); ctx.stroke(); ctx.restore(); }
  ctx.restore();
}
export { planetArt };

const solar = {
  start: { y: 0, sel: 2 },
  pick(m, i, sim, sess) { m.state.sel = i; sim.still = 0; sim.mem.selT = 0; if (sess) sess.emit({ t: 'planet', p: PLANETS[i].id, key: 'planet_' + PLANETS[i].id }); },
  add(m, dy, sim, sess) { m.state.y = Math.max(-1e5, Math.min(1e5, (m.state.y || 0) + dy)); sim.mem.net = (sim.mem.net || 0) + dy; if (sess && Math.abs(sim.mem.net) >= 1) sess.emit({ t: 'years', key: 'years' }); },
  tick(m, dt, sim, sess) { if (sim.go && !sim.dragging) this.add(m, dt / YEAR, sim, sess); },
  grab(m, p, sim, sess) { const i = nearest(p, m.state.y || 0).i; if (p.x < 285) this.pick(m, i, sim, sess); return { i, a: Math.atan2(SC.y - p.y, p.x - SC.x), skip: p.x >= 285 }; },
  drag(m, p, g, sim, sess) { if (g.skip) return; const a = Math.atan2(SC.y - p.y, p.x - SC.x); let d = a - g.a; d = Math.atan2(Math.sin(d), Math.cos(d)); g.a = a; this.add(m, d / (2 * Math.PI) * PLANETS[g.i].T, sim, sess); },
  tap(m, p, sim, sess) { this.pick(m, p.x >= 285 ? ((m.state.sel ?? 2) + 1) % 8 : nearest(p, m.state.y || 0).i, sim, sess); return true; },   // まど を タップ → つぎ の わくせい
  res: m => ({ sel: PLANETS[m.state.sel ?? 2].id }),
  info(m, sim, adv) { const P = PLANETS[m.state.sel ?? 2]; return `${P.name}：${P.t}${adv ? `（ちょっけい は ちきゅう の ${P.r}ばい・1しゅう ${P.T}ねん）` : ''}`; },
  draw(ctx, m, sim, H, adv) {
    const y = m.state.y || 0, s = m.state.sel ?? 2, P = PLANETS[s];
    ctx.lineWidth = 1.2; for (let i = 0; i < 8; i++) { ctx.strokeStyle = i === s ? 'rgba(255,224,110,.9)' : 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.arc(SC.x, SC.y, ORB[i], 0, 7); ctx.stroke(); }
    ctx.save(); ctx.translate(SC.x, SC.y); drawSun(ctx, 13, sim.t); ctx.restore();
    PLANETS.forEach((Q, i) => { const q = planetAt(i, y); ctx.save(); ctx.translate(q.x, q.y); planetArt(ctx, Q, Q.d); if (i === s) { ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, Q.d + 5, 0, 7); ctx.stroke(); } ctx.restore(); });
    { const q = planetAt(s, y); H.tx(ctx, P.name, Math.max(34, Math.min(252, q.x)), q.y > 262 ? q.y - 20 : q.y + P.d + 13, 11, '#fff', { out: '#23255a' }); }
    H.win(ctx, 'わくせい を みる', (x, yy, w, h) => {
      ctx.fillStyle = '#0e1030'; ctx.fillRect(x, yy, w, h); H.stars(ctx, x, yy, w, 180, 30, .7); ctx.save(); ctx.translate(x + w / 2, yy + 62); planetArt(ctx, P, P.id === 'saturn' ? 33 : 42); ctx.restore();
      // ちきゅう と おおきさ くらべ（ほんとう の わりあい）
      const R = 21 / Math.max(1, P.r), cy = yy + 150; ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, yy + 118, w, 68); H.tx(ctx, 'おおきさ くらべ', x + w / 2, yy + 125, 8.5, '#c8ccf0');
      for (const [Q, X] of P.id === 'earth' ? [[P, x + w / 2]] : [[PLANETS[2], x + 36], [P, x + 100]]) { ctx.save(); ctx.translate(X, cy); ctx.beginPath(); ctx.arc(0, 0, Math.max(.8, Q.r * R), 0, 7); ctx.fillStyle = Q.c; ctx.fill(); ctx.restore(); H.tx(ctx, Q.name, X, yy + 178, 8.5, '#fff'); }
      H.cap(ctx, x, yy, w, h, P.name, adv ? `1しゅう ${P.yr}` : P.t);
    });
  },
};

/* ---------- ほし で ジャンプ（おなじ いきおい v。たかさ＝v²÷2g）---------- */
export const WORLDS = [{ id: 'jupiter', name: 'もくせい', g: 24.8 }, { id: 'earth', name: 'ちきゅう', g: 9.8 }, { id: 'moon', name: 'つき', g: 1.62 }];
const V0 = 1.95, SLOW = 0.55, MM = 126;   // SLOW：みやすい ように すこし ゆっくり、MM：1m ＝ 126mm
export const jumpH = g => V0 * V0 / 2 / g;
const jump = {
  start: {},
  tick(m, dt, sim, sess) {
    const M = sim.mem; if (M.jt == null) return; M.jt += dt * SLOW * (sim.go ? 2.5 : 1);
    if (M.jt > 2 * V0 / WORLDS[2].g) { M.jt = null; M.n = (M.n || 0) + 1; sess.emit({ t: 'jump', key: 'jump', h: Object.fromEntries(WORLDS.map(w => [w.id, jumpH(w.g)])) }); }
  },
  grab: () => ({}), drag() { },
  tap(m, p, sim) { if (sim.mem.jt != null) return false; sim.mem.jt = 0; sim.still = 0; return true; },
  res: (m, sim) => ({ jumping: sim.mem.jt != null, n: sim.mem.n || 0 }),
  info: () => 'タップ すると いっせい に ジャンプ する よ',
  draw(ctx, m, sim, H, adv) {
    const M = sim.mem, W = 136, gy = 236;
    WORLDS.forEach((w, i) => {
      const x = 10 + i * 142; ctx.save(); H.rr(ctx, x, 26, W, 264, 12); ctx.save(); ctx.clip();
      const g = ctx.createLinearGradient(0, 26, 0, gy); if (w.id === 'earth') { g.addColorStop(0, '#6abcf8'); g.addColorStop(1, '#d4f0ff'); } else if (w.id === 'moon') { g.addColorStop(0, '#0a0c28'); g.addColorStop(1, '#1c2048'); } else { g.addColorStop(0, '#7a4a34'); g.addColorStop(1, '#e0ac7c'); }
      ctx.fillStyle = g; ctx.fillRect(x, 26, W, 264);
      if (w.id === 'moon') { H.stars(ctx, x, 26, W, 190, 26, .9); ctx.save(); ctx.translate(x + 30, 60); planetArt(ctx, PLANETS[2], 13); ctx.restore(); }
      if (w.id === 'jupiter') { ctx.fillStyle = 'rgba(255,236,206,.35)'; for (const [a, b, c] of [[20, 70, 60], [90, 110, 70], [30, 160, 80], [110, 200, 60]]) { ctx.beginPath(); ctx.ellipse(x + a, b, c, 9, 0, 0, 7); ctx.fill(); } }
      if (w.id === 'jupiter') { ctx.fillStyle = 'rgba(200,140,90,.9)'; ctx.fillRect(x, gy + 8, W, 60); ctx.fillStyle = '#9aa4b8'; H.rr(ctx, x + 22, gy, W - 44, 8, 4); ctx.fill(); }   // じめん が ない ので うかぶ いた
      else { ctx.fillStyle = w.id === 'earth' ? '#8ad06a' : '#b8bcc8'; ctx.fillRect(x, gy, W, 60); if (w.id === 'moon') { ctx.fillStyle = '#9ca0b0'; for (const [a, b] of [[24, 9], [104, 6]]) { ctx.beginPath(); ctx.ellipse(x + a, gy + 3, b, 2.4, 0, 0, 7); ctx.fill(); } } }
      const T = 2 * V0 / w.g, t = M.jt == null ? 0 : Math.min(T, M.jt), y = (V0 * t - w.g * t * t / 2) * MM, top = jumpH(w.g) * MM;
      if (M.n || (M.jt != null && M.jt >= T / 2)) { ctx.strokeStyle = '#ff5fa0'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x + 14, gy - top); ctx.lineTo(x + W - 14, gy - top); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x + 18, gy); ctx.lineTo(x + 18, gy - top); ctx.stroke(); }
      const mx = x + W / 2 + 4; ctx.fillStyle = 'rgba(30,30,60,.25)'; ctx.beginPath(); ctx.ellipse(mx, gy + 1, 15, 3, 0, 0, 7); ctx.fill(); H.moko(ctx, mx, gy - y + 1, 48, false);
      if (w.id !== 'earth') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(200,235,255,.28)'; ctx.beginPath(); ctx.ellipse(mx, gy - y - 31, 18, 20, 0, 0, 7); ctx.fill(); ctx.stroke(); }   // うちゅう の ヘルメット
      ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fillRect(x, 252, W, 40); H.tx(ctx, w.name, x + W / 2, 264, 14, '#4a3a90'); H.tx(ctx, M.n ? (adv ? `${Math.round(jumpH(w.g) * 100)}cm・じゅうりょく ${w.g}` : `${Math.round(jumpH(w.g) * 100)} cm`) : 'タップ で ジャンプ', x + W / 2, 280, adv && M.n ? 9 : 11, '#6a5a8a');
      ctx.restore(); H.rr(ctx, x, 26, W, 264, 12); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    });
    H.tx(ctx, 'おなじ ちから で いっせい に ジャンプ！', 220, 14, 12, '#fff');
  },
};

/* ---------- じんこうえいせい（ちきゅう の まんなか へ ひっぱる ちから ＝ GM/r²）---------- */
export const SPEED = [0.5, 0.7, 0.85, 1, 1.12, 1.45];   // まるく まわる はやさ を 1 と した とき（√2 より はやい と もどらない）
const E = { x: 150, y: 158, R: 42 }, R0 = 64, VC = 2 * Math.PI * R0 / 5, GM = VC * VC * R0;
const GA = { x: 292, y: 44, w: 140, h: 232, bx: 340, bw: 44, by: 54, bh: 138 };   // はやさ の メーター
const pOf = m => Math.max(1, Math.min(6, Math.round(m.state.p || 1)));
const sat = {
  start: { p: 1 },
  tick(m, dt, sim, sess) {
    const M = sim.mem, s = M.s; if (!s) return; if (sim.go) dt *= 2.5; const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    for (let k = 0; k < n && s.on; k++) {
      let r = Math.hypot(s.x, s.y), a = -GM / r / r / r; s.vx += a * s.x * h / 2; s.vy += a * s.y * h / 2; const a0 = Math.atan2(s.y, s.x); s.x += s.vx * h; s.y += s.vy * h; r = Math.hypot(s.x, s.y); a = -GM / r / r / r; s.vx += a * s.x * h / 2; s.vy += a * s.y * h / 2;
      let d = Math.atan2(s.y, s.x) - a0; d = Math.atan2(Math.sin(d), Math.cos(d)); s.turn += Math.abs(d);
      if (r <= E.R + 2) { s.on = false; s.end = 'fall'; } else if (s.f > Math.SQRT2 && (r > 175 || E.x + s.x < 6)) { s.on = false; s.end = 'away'; } else if (s.turn >= 2 * Math.PI && !s.orbit) { s.orbit = true; M.last = 'orbit'; sess.emit({ t: 'sat', r: 'orbit', key: 'sat_orbit' }); }
    }
    s.tr = (s.tr || 0) + dt; if (s.on && s.tr > .05) { s.tr = 0; s.path.push([s.x, s.y]); if (s.path.length > 130) s.path.shift(); }
    if (!s.on && !s.told) { s.told = true; M.last = s.end; sess.emit({ t: 'sat', r: s.end, key: 'sat_' + s.end }); }
  },
  set(m, p) { m.state.p = Math.max(1, Math.min(6, 6 - Math.floor((p.y - GA.by) / (GA.bh / 6)))); },
  grab: (m, p) => ({ on: p.x >= GA.x }),
  drag(m, p, g, sim) { if (g.on) { const o = pOf(m); this.set(m, p); if (o !== pOf(m)) { sim.mem.s = null; sim.mem.last = null; } } },
  tap(m, p, sim, sess) {
    if (p.x >= GA.x && p.y < GA.by + GA.bh + 4) { if (sess.wsObj) sess.wsObj.commit(); this.set(m, p); sim.mem.s = null; sim.mem.last = null; return true; }
    const f = SPEED[pOf(m) - 1]; sim.mem.last = null; sim.mem.s = { x: 0, y: -R0, vx: -VC * f, vy: 0, f, on: true, turn: 0, path: [[0, -R0]] }; sim.still = 0; return true;   // それいがい を タップ → とばす
  },
  res: (m, sim) => ({ p: pOf(m), last: sim.mem.last || null }),
  info: (m, sim, adv) => `はやさ ${pOf(m)}${adv ? `（1びょう に やく ${(SPEED[pOf(m) - 1] * 7.9).toFixed(1)} km）` : ''}。「とばす」を タップ`,
  draw(ctx, m, sim, H, adv) {
    const M = sim.mem, s = M.s, p = pOf(m), f = SPEED[p - 1];
    ctx.save(); ctx.translate(E.x, E.y); drawGlobe(ctx, E.R, globeView(.35, TILT), 120 - 200 - sim.t * 2, [-.6, -.7, .4]);
    if (s) { ctx.lineCap = 'round'; ctx.lineWidth = 2.4; for (let i = 1; i < s.path.length; i++) { ctx.strokeStyle = `rgba(255,224,110,${(.15 + .75 * i / s.path.length).toFixed(2)})`; ctx.beginPath(); ctx.moveTo(...s.path[i - 1]); ctx.lineTo(...s.path[i]); ctx.stroke(); } }
    const q = s ? s : { x: 0, y: -R0, vx: -1, vy: 0 };
    if (!s) { ctx.strokeStyle = '#ff8fb0'; ctx.fillStyle = '#ff8fb0'; ctx.lineWidth = 4; ctx.lineCap = 'round'; const L = 16 + 12 * p; ctx.beginPath(); ctx.moveTo(-12, -R0); ctx.lineTo(-12 - L + 6, -R0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-14 - L, -R0); ctx.lineTo(-6 - L, -R0 - 6); ctx.lineTo(-6 - L, -R0 + 6); ctx.fill(); }
    if (!s || s.on) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(q.y, q.x) + Math.PI / 2); satArt(ctx); ctx.restore(); }
    else if (s.end === 'fall') { ctx.save(); ctx.translate(s.x, s.y); ctx.fillStyle = '#ff9a3a'; ctx.strokeStyle = '#e0502a'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 5 : 12; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    const say = M.last === 'fall' ? 'ちきゅう に おちた！' : M.last === 'orbit' ? 'まわった！ えいせい に なった！' : M.last === 'away' ? 'とおく へ とんで いった！' : ''; if (say) H.tx(ctx, say, 146, 24, 15, '#ffe066', { out: '#23255a' });
    H.win(ctx, 'とばす はやさ', (x, y, w, h) => {
      ctx.fillStyle = '#eef0ff'; ctx.fillRect(x, y, w, h);
      for (let k = 1; k <= 6; k++) { const Y = GA.by + GA.bh - k * GA.bh / 6; H.rr(ctx, GA.bx, Y + 1.5, GA.bw, GA.bh / 6 - 3, 5); ctx.fillStyle = k <= p ? ['#6cc4f0', '#6cd4a0', '#a8d860', '#ffd34f', '#ffa84a', '#ff6b6b'][k - 1] : '#d4d8ee'; ctx.fill(); if (k === p) { ctx.strokeStyle = '#4a3a90'; ctx.lineWidth = 2; ctx.stroke(); } H.tx(ctx, k, GA.bx + GA.bw / 2, Y + GA.bh / 12, 11, k <= p ? '#3a3060' : '#8a8eb0'); }
      H.tx(ctx, 'はやい', x + 24, GA.by + 10, 9.5, '#c04040'); H.tx(ctx, 'おそい', x + 24, GA.by + GA.bh - 10, 9.5, '#3a7ac0');
      H.rr(ctx, x + 12, y + 156, w - 24, 38, 12); ctx.fillStyle = '#ff8fb0'; ctx.fill(); H.tx(ctx, '🚀 とばす', x + w / 2, y + 175, 16, '#fff');
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y + h - 32, w, 32); H.tx(ctx, adv ? `1びょう に ${(f * 7.9).toFixed(1)} km` : `はやさ ${p}`, x + w / 2, y + h - 16, 13, '#4a3a90');
    });
  },
};
function satArt(ctx) {
  ctx.lineWidth = 1; ctx.strokeStyle = '#3a4a8a'; ctx.fillStyle = '#5a8af0'; for (const s of [-1, 1]) { ctx.fillRect(s > 0 ? 6 : -18, -4, 12, 8); ctx.strokeRect(s > 0 ? 6 : -18, -4, 12, 8); ctx.beginPath(); ctx.moveTo(s * 12, -4); ctx.lineTo(s * 12, 4); ctx.stroke(); }
  ctx.fillStyle = '#f4f4fa'; ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12); ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, 10); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 13, 4, Math.PI, 0); ctx.stroke();
}
export { satArt };
export const MORE = { solar, jump, sat };
