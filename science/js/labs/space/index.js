/* うちゅう の けんきゅうしつ：ひる と よる（じてん）・つき の かたち・きせつ（こうてん と ちじく の かたむき）。たいようけい・ジャンプ・えいせい は more.js。
   もけい（earth・moon・season）を 1つ だけ おいて、ゆび で まわす／「じかん」で すすめる。みぎ の まど に「にほん から みた そら」を だす。
   ほぞん する のは もけい の いち だけ：earth.state.h（にほん の じかん 0〜24）・moon.state.th（たいよう から の かくど 0〜360）・season.state.l（しゅんぶん から の かくど 0〜360） */
import { INST, DESK, EARTH, MOON, SEASON, LON_BR } from './instruments.js';
import { RAD, TILT, LON_JP, norm360, declination, noonAlt, dayHours, sunAt, moonLit, drawMoon, drawSun, drawGlobe, globeView } from './globe.js';
import { MORE, PLANETS, WORLDS } from './more.js';
import { rr } from '../../core/draw.js';

const MID = { x: DESK.w / 2, y: DESK.h / 2 }, POS = { earth: EARTH, moon: MOON, season: SEASON, solar: MID, jump: MID, sat: MID }, KEY = { earth: 'h', moon: 'th', season: 'l' }, FULL = { earth: 24, moon: 360, season: 360 }, DEF = { earth: 12, moon: 60, season: 0 };
const GO = { earth: 10, moon: 14, season: 16 };   // 「じかん」で 1しゅう する びょう
const I = (instrumentId, v, parameters = {}) => ({ instanceId: 'm', instrumentId, position: { x: POS[instrumentId].x, y: POS[instrumentId].y }, rotation: 0, parameters, state: { [KEY[instrumentId]]: v } });
const J = (instrumentId, state = {}) => ({ instanceId: 'm', instrumentId, position: { ...MID }, rotation: 0, parameters: {}, state: { ...MORE[instrumentId].start, ...state } });
const HOLD = 0.25;

/* ---------- なんじ・つき の なまえ・きせつ ---------- */
export const dayPart = h => h >= 5.5 && h < 9 ? 'asa' : h >= 9 && h < 15 ? 'hiru' : h >= 15 && h < 18.5 ? 'yuu' : 'yoru';
export const PART = { asa: 'あさ', hiru: 'ひる', yuu: 'ゆうがた', yoru: 'よる' };
export const phase = t => { t = norm360(t); return t < 12 || t > 348 ? 'new' : t < 72 ? 'cres' : t < 108 ? 'half' : t < 165 ? 'gib' : t <= 195 ? 'full' : t < 252 ? 'gib2' : t < 288 ? 'half2' : 'cres2'; };
export const PHASE = { new: 'しんげつ', cres: 'みかづき', half: 'はんげつ', gib: 'まんげつ の まえ', full: 'まんげつ', gib2: 'まんげつ の あと', half2: 'はんげつ', cres2: 'ほそい つき' };
export const season = l => { l = norm360(l); return l >= 60 && l < 165 ? 'natsu' : l >= 165 && l < 250 ? 'aki' : l >= 250 && l < 338 ? 'fuyu' : 'haru'; };
export const SEAS = { haru: 'はる', natsu: 'なつ', aki: 'あき', fuyu: 'ふゆ' };
export const monthOf = l => new Date(Date.UTC(2025, 2, 20) + norm360(l) / 360 * 365.24 * 864e5).getUTCMonth() + 1;
const hm = x => { const n = Math.round(x * 2) / 2; return `${Math.floor(n)}じかん${n % 1 ? ' はん' : ''}`; };

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const sim = { realtime: false, live: true, go: false, still: 0, acc: 0, cls: null, cT: 0, mem: {}, t: 0 };
  const list = () => sess.ws.instances, cur = () => list()[list().length - 1] || null, val = m => { const v = m.state[KEY[m.instrumentId]]; return Number.isFinite(v) ? v : DEF[m.instrumentId]; };
  sim.model = cur;
  const clsOf = m => m.instrumentId === 'earth' ? dayPart(val(m)) : m.instrumentId === 'moon' ? phase(val(m)) : season(val(m));
  const tiltOf = m => m.parameters.tilt === 0 ? 0 : TILT;
  let grab = null, lastId = null;

  // v を すすめる（まわった ぶん を ためて、1しゅう したら かんさつ）
  function put(m, v) {
    const k = m.instrumentId, F = FULL[k]; let d = v - val(m); d = ((d + F / 2) % F + F) % F - F / 2;
    m.state[KEY[k]] = ((v % F) + F) % F; if (Math.abs(d) > F * 1e-4) sim.still = 0;
    sim.acc = d < 0 && sim.acc > 0 && !sim.go ? Math.max(0, sim.acc + d) : Math.max(0, sim.acc + d);   // さか まわし で へる
    if (sim.acc >= F) { sim.acc -= F; sess.emit({ t: 'turn', m: k, key: 'turn_' + k }); }
  }
  // ゆび の ばしょ → すすみぐあい
  function angOf(m, x, y) { const P = POS[m.instrumentId], ry = m.instrumentId === 'season' ? SEASON.ry / SEASON.rx : 1; return Math.atan2(-(y - P.y) / ry, x - P.x) / RAD - 180; }   // ひだり（たいよう／なつ の いち）から はんとけい まわり
  const mmP = p => ({ x: p.x * 1000, y: p.y * 1000 });
  sim.dragTo = (m, x, y, w) => {
    const M = MORE[m.instrumentId]; if (M) { const q = mmP(w || { x, y }); sim.dragging = m.instanceId; sim.still = 0; if (!grab) grab = M.grab(m, q, sim, sess); M.drag(m, q, grab, sim, sess); return; }
    const p = w || { x, y }, k = m.instrumentId, a = angOf(m, p.x, p.y); sim.dragging = m.instanceId;
    if (k === 'earth') { if (!grab) grab = { a, v: val(m) }; put(m, grab.v + (a - grab.a) / 15); }
    else put(m, k === 'moon' ? a : a + 90);
  };
  sim.onTap = (m, w) => { const M = MORE[m.instrumentId]; return M ? M.tap(m, mmP(w || MID), sim, sess) : false; };
  sim.drop = m => {
    grab = null; sim.dragging = null;
    if (list().length > 1) {   // もけい は いちど に 1つ：あたらしい もの に とりかえる
      const had = list().find(o => o !== m), same = had.instrumentId === m.instrumentId;
      if (same) m.state = { ...had.state };
      sess.ws.instances = [m]; sess.toast(same ? 'もけい は いちど に 1つ だよ' : 'もけい を とりかえた よ');
    }
    sim.update('drop');
  };
  sim.pose = m => {
    const k = m.instrumentId, P = POS[k]; if (k === 'earth' || MORE[k]) return { x: P.x, y: P.y, a: 0 };
    const a = (180 + val(m) - (k === 'season' ? 90 : 0)) * RAD; return k === 'moon' ? { x: P.x + Math.cos(a) * P.orbit / 1000, y: P.y - Math.sin(a) * P.orbit / 1000, a: 0 } : { x: P.x + Math.cos(a) * P.rx / 1000, y: P.y - Math.sin(a) * P.ry / 1000, a: 0 };
  };
  sim.update = () => { for (const m of list()) { const P = POS[m.instrumentId]; if (P) { m.position.x = P.x; m.position.y = P.y; } } const m = cur(), id = m && m.instrumentId; if (id !== lastId) { lastId = id; sim.mem = {}; sim.acc = 0; sim.cls = null; } };
  sim.reset = () => { sim.mem = {}; sim.still = 0; sim.acc = 0; sim.cls = null; grab = null; sim.dragging = null; sim.update(); };
  sim.tick = dt => {
    const m = cur(), M = m && MORE[m.instrumentId]; if (M) { sim.t += dt; sim.still = sim.go || sim.dragging ? 0 : sim.still + dt; M.tick(m, dt, sim, sess); return; }
    if (!m || !KEY[m.instrumentId]) return; const k = m.instrumentId;
    if (sim.go && !sim.dragging) put(m, val(m) + dt * FULL[k] / GO[k]);
    sim.still = sim.go || sim.dragging ? 0 : sim.still + dt;
    const c = clsOf(m); if (c !== sim.cls) { sim.cls = c; sim.cT = 0; } sim.cT += dt;
    if (sim.cT < HOLD) return;
    if (k === 'season') { const dec = declination(val(m), tiltOf(m)); sess.emit({ t: 'season', s: c, tilt: tiltOf(m) > 0, alt: noonAlt(dec), day: dayHours(dec), key: `season_${c}_${tiltOf(m) > 0}` }); }
    else if (k === 'moon') sess.emit({ t: 'phase', p: c, lit: moonLit(val(m)), key: 'phase_' + c });
    else sess.emit({ t: 'part', p: c, key: 'part_' + c });
  };
  sim.res = () => { const m = cur(); if (!m) return {}; const M = MORE[m.instrumentId]; if (M) return { k: m.instrumentId, still: sim.still, ...M.res(m, sim) }; const v = val(m), dec = declination(v, tiltOf(m)); return { k: m.instrumentId, v, cls: clsOf(m), still: sim.still, ...(m.instrumentId === 'season' ? { alt: noonAlt(dec), day: dayHours(dec) } : m.instrumentId === 'moon' ? { lit: moonLit(v) } : { sun: sunAt(v, 0).alt }) }; };

  /* ----- え（たんい は mm）----- */
  const mm = (ctx, V, f) => { const o = V.toPx(0, 0); ctx.save(); ctx.translate(o.x, o.y); ctx.scale(V.s / 1000, V.s / 1000); f(); ctx.restore(); };
  const tx = (ctx, s, x, y, size, col, o = {}) => { ctx.font = `900 ${size}px "M PLUS Rounded 1c",system-ui`; ctx.textAlign = o.al || 'center'; ctx.textBaseline = 'middle'; if (o.out) { ctx.lineWidth = size * .3; ctx.lineJoin = 'round'; ctx.strokeStyle = o.out; ctx.strokeText(s, x, y); } ctx.fillStyle = col; ctx.fillText(s, x, y); };
  const stars = (ctx, x0, y0, w, h, n, a = 1) => { ctx.fillStyle = `rgba(255,250,210,${a})`; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x0 + (i * 73.7 + 11) % w, y0 + (i * 41.3 + i * i * 3.1 + 7) % h, .6 + (i % 3) * .45, 0, 7); ctx.fill(); } };
  let t = 0;
  sim.drawUnder = (ctx, V, opt) => mm(ctx, V, () => {
    const m = cur(), W = DESK.w * 1000, H = DESK.h * 1000; t += (opt && opt.dt) || 0;
    rr(ctx, 2, 2, W - 4, H - 4, 14); ctx.save(); ctx.clip(); const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a1c48'); g.addColorStop(1, '#2c2458'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); stars(ctx, 0, 0, W, H, 70, .7);
    const k = m && m.instrumentId;
    if (k === 'earth' || k === 'moon') {
      ctx.save(); ctx.translate(-22, 150); drawSun(ctx, 52, t); ctx.restore();
      ctx.strokeStyle = 'rgba(255,224,110,.55)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; for (let i = -3; i <= 3; i++) { const o = (t * 14 + i * 5) % 9; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -o * 1.6; ctx.beginPath(); ctx.moveTo(52, 150 + i * 32); ctx.lineTo(k === 'earth' ? 72 : 48 + 26, 150 + i * 32); ctx.stroke(); } ctx.setLineDash([]);
    }
    if (k === 'moon') {
      const P = MOON, x = P.x * 1000, y = P.y * 1000, q = sim.pose(m); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(x, y, P.orbit, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(140,220,255,.8)'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(q.x * 1000, q.y * 1000); ctx.stroke(); ctx.setLineDash([]);
      ctx.save(); ctx.translate(x, y); drawGlobe(ctx, P.R, globeView(Math.PI / 2), 180 + val(m) - LON_JP, [-1, 0, 0]); tx(ctx, 'ちきゅう', 0, 0, 12, '#3a3060', { out: '#fff' }); ctx.restore();
    }
    if (k === 'season') {
      const P = SEASON, x = P.x * 1000, y = P.y * 1000; ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.ellipse(x, y, P.rx, P.ry, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      ctx.save(); ctx.translate(x, y); drawSun(ctx, P.sun, t); ctx.restore();
    }
    if (!m) tx(ctx, 'もけい を 1つ えらんで ね', W / 2, H / 2, 18, '#fff');
    ctx.restore();
  });
  sim.drawOver = (ctx, V, opt) => { sim.go = !!(opt && opt.go); const m = cur(); if (!m) return; const M = MORE[m.instrumentId]; if (M) { mm(ctx, V, () => M.draw(ctx, m, sim, HP, opt && opt.adv)); return; } if (!KEY[m.instrumentId]) return; mm(ctx, V, () => {
    const x = 292, y = 44, w = 140, h = 232, v = val(m), k = m.instrumentId;
    tx(ctx, k === 'moon' ? 'ちきゅう から みた つき' : k === 'season' ? 'にほん の おひる の そら' : 'にほん の そら', x + w / 2, y - 14, 12, '#fff');
    ctx.save(); rr(ctx, x, y, w, h, 12); ctx.save(); ctx.clip();
    ({ earth: skyWin, moon: moonWin, season: seasonWin })[k](ctx, x, y, w, h, v, m, opt && opt.adv); ctx.restore();
    rr(ctx, x, y, w, h, 12); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  }); };
  const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((q, i) => Math.round(q + (B[i] - q) * k)).join(',')})`; };
  const cap = (ctx, x, y, w, h, a, b) => { ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fillRect(x, y + h - 46, w, 46); tx(ctx, a, x + w / 2, y + h - 30, a.length > 7 ? 14 : 18, '#4a3a90'); if (b) tx(ctx, b, x + w / 2, y + h - 11, b.length > 14 ? 9.2 : 11, '#6a5a8a'); };
  // モコ（きせかえ の まま）
  let img = null, ik = '';
  function moko(ctx, x, y, h, night) {
    if (typeof charSVG !== 'function' || typeof S === 'undefined') return; const q = JSON.stringify(S.equip) + night;
    if (q !== ik) { ik = q; img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(charSVG(S.equip, 'happy').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="240" ')); }
    if (img.complete && img.naturalWidth) ctx.drawImage(img, x - h * 5 / 12, y - h, h * 5 / 6, h);
  }
  const win = (ctx, title, f) => { const x = 292, y = 44, w = 140, h = 232; tx(ctx, title, x + w / 2, y - 14, 12, '#fff'); ctx.save(); rr(ctx, x, y, w, h, 12); ctx.save(); ctx.clip(); f(x, y, w, h); ctx.restore(); rr(ctx, x, y, w, h, 12); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); };
  const HP = { tx, stars, cap, moko, rr, win };
  const home = (ctx, x, y, night) => { ctx.fillStyle = '#fff6e4'; ctx.fillRect(x - 16, y - 20, 32, 20); ctx.fillStyle = '#ff8a8a'; ctx.beginPath(); ctx.moveTo(x - 21, y - 20); ctx.lineTo(x, y - 36); ctx.lineTo(x + 21, y - 20); ctx.fill(); ctx.fillStyle = night ? '#ffe066' : '#9ad8ff'; ctx.fillRect(x - 6, y - 15, 12, 10); };
  function skyWin(ctx, x, y, w, h, v) {
    const s = sunAt(v, 0), gy = y + 150, up = Math.max(-1, Math.min(1, s.alt / 16)), top = up > 0 ? mix('#5a6ab8', '#58b4f8', up) : mix('#5a6ab8', '#10143c', -up), bot = up > 0 ? mix('#ffb070', '#c8ecff', up) : mix('#ffb070', '#28305c', Math.min(1, -up * 1.3));
    const g = ctx.createLinearGradient(0, y, 0, gy); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); if (up < 0) stars(ctx, x, y, w, 100, 26, -up);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 4]); ctx.beginPath(); for (let q = 6; q <= 18; q += .25) { const p = sunAt(q, 0), X = x + w / 2 + (p.az - 180) / 90 * 58, Y = gy - p.alt / 54 * 112; q === 6 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); } ctx.stroke(); ctx.setLineDash([]);
    if (s.alt > -8) { ctx.save(); ctx.translate(x + w / 2 + (s.az - 180) / 90 * 58, gy - s.alt / 54 * 112); drawSun(ctx, 11, t); ctx.restore(); }
    ctx.fillStyle = up < -.5 ? '#2c5a44' : '#8ad06a'; ctx.fillRect(x, gy, w, h); home(ctx, x + 38, gy + 14, up < 0); moko(ctx, x + 92, gy + 34, 50, up < -.5); if (up < -.5) tx(ctx, 'Zzz', x + 118, gy - 12, 13, '#fff');
    tx(ctx, 'ひがし', x + 18, gy + 28, 9.5, '#fff', { out: '#3a6a3a' }); tx(ctx, 'にし', x + w - 14, gy + 28, 9.5, '#fff', { out: '#3a6a3a' });
    const H = Math.floor(v) % 24; cap(ctx, x, y, w, h, PART[dayPart(v)], H === 0 ? 'よなか の 12じ' : H < 12 ? `ごぜん ${H}じ` : H === 12 ? 'おひる の 12じ' : `ごご ${H - 12}じ`);
  }
  function moonWin(ctx, x, y, w, h, v, m, adv) {
    ctx.fillStyle = '#0e1030'; ctx.fillRect(x, y, w, h); stars(ctx, x, y, w, 180, 30, .8);
    ctx.save(); ctx.translate(x + w / 2, y + 92); drawMoon(ctx, 52, Math.sin(v * RAD) >= 0 ? 1 : -1, 0, -Math.cos(v * RAD), { face: true, dark: '#1c1f42', edge: 'rgba(255,255,255,.3)' }); ctx.restore();
    const c = phase(v); if (c === 'new') tx(ctx, 'みえない', x + w / 2, y + 92, 14, '#9aa0d8');
    cap(ctx, x, y, w, h, PHASE[c], adv ? `かくど ${Math.round(v)}°・${Math.round(moonLit(v) * 100)}%` : `しんげつ から ${Math.round(v / 360 * 29.53) % 30}にち`);
  }
  function seasonWin(ctx, x, y, w, h, v, m, adv) {
    const tl = tiltOf(m), dec = declination(v, tl), alt = noonAlt(dec), dl = dayHours(dec), s = tl ? season(v) : null, gy = y + 128, PX = p => x + w / 2 + (p.az - 180) / 125 * 66, PY = p => gy - p.alt / 80 * 108;
    ctx.fillStyle = '#a8dcff'; ctx.fillRect(x, y, w, h);
    for (const [d, on] of [[TILT, 0], [-TILT, 0], [dec, 1]]) { const H = dayHours(d) / 2; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const p = sunAt(12 - H + H * i / 20, d); ctx[i ? 'lineTo' : 'moveTo'](PX(p), PY(p)); } ctx.strokeStyle = on ? '#ff9a3a' : 'rgba(255,255,255,.75)'; ctx.lineWidth = on ? 2.6 : 1.4; ctx.setLineDash(on ? [] : [3, 4]); ctx.stroke(); } ctx.setLineDash([]);
    ctx.save(); ctx.translate(x + w / 2, gy - alt / 80 * 108); drawSun(ctx, 10, t); ctx.restore();
    ctx.fillStyle = s === 'fuyu' ? '#f2f8ff' : s === 'aki' ? '#e0c070' : '#8ad06a'; ctx.fillRect(x, gy, w, h);
    // き：はる さくら・なつ みどり・あき もみじ・ふゆ ゆき
    ctx.fillStyle = '#9a6a44'; ctx.fillRect(x + 22, gy - 18, 6, 26); if (s !== 'fuyu') { ctx.fillStyle = s === 'haru' ? '#ffb8d0' : s === 'aki' ? '#f0803a' : '#4ab85a'; for (const [a, b, r] of [[25, -28, 15], [14, -20, 10], [36, -20, 10]]) { ctx.beginPath(); ctx.arc(x + a, gy + b, r, 0, 7); ctx.fill(); } } else { ctx.strokeStyle = '#9a6a44'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 25, gy - 16); ctx.lineTo(x + 14, gy - 32); ctx.moveTo(x + 25, gy - 16); ctx.lineTo(x + 36, gy - 34); ctx.stroke(); }
    // かげ（たいよう が ひくい ほど ながい。みなみ を みて いる ので かげ は て まえ へ）
    const px = x + w - 24, by = gy + 6, L = Math.min(34, 20 / Math.tan(alt * RAD)); ctx.fillStyle = 'rgba(50,50,90,.45)'; ctx.fillRect(px - 2, by, 5, L); ctx.fillStyle = '#c85a4a'; ctx.fillRect(px - 2, by - 26, 5, 27);
    moko(ctx, x + 72, gy + 32, 42);
    // ひる の ながさ
    const bx = x + 10, bw = w - 20, yy = y + h - 62; ctx.fillStyle = '#4a4a8a'; rr(ctx, bx, yy, bw, 11, 5); ctx.fill(); ctx.fillStyle = '#ffd94a'; rr(ctx, bx + bw * (12 - dl / 2) / 24, yy, bw * dl / 24, 11, 5); ctx.fill();
    cap(ctx, x, y, w, h, s ? `${SEAS[s]}・${monthOf(v)}がつ` : 'きせつ が ない！', adv ? `たかさ ${Math.round(alt)}°・ひる ${dl.toFixed(1)}じかん` : `ひる は ${hm(dl)}`);
  }

  /* ----- インスペクタ ----- */
  sim.info = (m, adv) => {
    const M = MORE[m.instrumentId]; if (M) return M.info(m, sim, adv);
    const v = val(m), k = m.instrumentId;
    if (k === 'earth') return `にほん は ${PART[dayPart(v)]}、ブラジル は ${PART[dayPart((v + (LON_BR - LON_JP) / 15 + 24) % 24)]}${adv ? `（たいよう の たかさ ${Math.round(sunAt(v, 0).alt)}°）` : ''}。ゆび で まわせる よ`;
    if (k === 'moon') return `いま は ${PHASE[phase(v)]}${adv ? `（ひかって みえる ところ ${Math.round(moonLit(v) * 100)}%）` : ''}。ゆび で うごかせる よ`;
    const d = declination(v, tiltOf(m)); return tiltOf(m) ? `にほん は ${SEAS[season(v)]}${adv ? `（なんちゅう こうど ${noonAlt(d).toFixed(1)}°・ひる ${dayHours(d).toFixed(1)}じかん）` : ''}。ゆび で うごかせる よ` : 'かたむき が ない と、1ねんじゅう たいよう の たかさ は おなじ';
  };
  sim.update();
  return sim;
}

/* ---------- じょうけん ---------- */
const has = (sess, f) => sess.obs.some(f), part = (s, p) => has(s, o => o.t === 'part' && o.p === p), ph = (s, ...p) => has(s, o => o.t === 'phase' && p.includes(o.p)), sea = (s, n) => has(s, o => o.t === 'season' && o.tilt && o.s === n), turn = (s, m) => has(s, o => o.t === 'turn' && o.m === m);
const pl = (s, id) => has(s, o => o.t === 'planet' && o.p === id), nPl = s => s.obs.filter(o => o.t === 'planet').length, sat = (s, r) => has(s, o => o.t === 'sat' && o.r === r);
// ミッション：とめて（ゆび を はなして）すこし まった とき に きまる
const held = (sess, k, f) => { const r = sess.sim ? sess.sim.res() : {}; return r.k === k && r.still > 0.6 && f(r); };
const cnt = (l, a, b) => l.filter(Boolean).length === l.length ? a : b;
const conditions = {
  daynight: s => { const a = part(s, 'hiru'), b = part(s, 'yoru'); return { done: a && b, text: a && b ? 'ひる と よる が わかった！' : a ? 'ひる だ！ つぎ は にほん を よる に して みよう' : 'ちきゅう を ゆび で くるくる まわそう' }; },
  phases: s => { const l = [ph(s, 'new'), ph(s, 'half', 'half2'), ph(s, 'full')], n = l.filter(Boolean).length; return { done: n === 3, text: cnt(l, 'つき の かたち が かわった！', `しんげつ・はんげつ・まんげつ を みつけよう ${n} / 3`) }; },
  seasons: s => { const a = sea(s, 'natsu'), b = sea(s, 'fuyu'); return { done: a && b, text: a && b ? 'なつ と ふゆ の ちがい が わかった！' : a ? 'なつ だ！ つぎ は ふゆ を さがそう' : b ? 'ふゆ だ！ つぎ は なつ を さがそう' : 'ちきゅう を ゆび で うごかそう' }; },
  noon: s => { const ok = held(s, 'earth', r => r.v >= 11 && r.v < 13); return { done: ok, text: ok ? 'おひる に なった！' : 'にほん を たいよう の ほう へ むけよう' }; },
  night: s => { const ok = held(s, 'earth', r => r.v >= 22 || r.v < 2); return { done: ok, text: ok ? 'まよなか に なった！' : 'にほん を たいよう の はんたい へ むけよう' }; },
  full: s => { const ok = held(s, 'moon', r => r.cls === 'full'); return { done: ok, text: ok ? 'まんまる の まんげつ！' : 'まんまる に みえる ばしょ を さがそう' }; },
  crescent: s => { const ok = held(s, 'moon', r => r.cls === 'cres'); return { done: ok, text: ok ? 'みかづき だ！' : 'みぎ が ほそく ひかる ばしょ を さがそう' }; },
  summer: s => { const ok = held(s, 'season', r => r.cls === 'natsu' && r.alt > 74); return { done: ok, text: ok ? 'なつ が きた！' : 'たいよう が いちばん たかく なる ばしょ を さがそう' }; },
};

Object.assign(conditions, {
  planets8: s => { const n = nPl(s); return { done: n === 8, text: n === 8 ? '8つ ぜんぶ みつけた！' : `わくせい を タップ しよう ${n} / 8` }; },
  jump: s => { const ok = has(s, o => o.t === 'jump'); return { done: ok, text: ok ? 'つき が いちばん たかい！' : 'タップ して いっせい に ジャンプ！' }; },
  orbit: s => { const ok = sat(s, 'orbit'); return { done: ok, text: ok ? 'えいせい が 1しゅう した！' : sat(s, 'fall') ? 'おちた！ もっと はやく して みよう' : sat(s, 'away') ? 'とんで いった！ すこし おそく して みよう' : 'はやさ を きめて「とばす」を タップ' }; },
  biggest: s => { const ok = held(s, 'solar', r => r.sel === 'jupiter'); return { done: ok, text: ok ? 'もくせい が いちばん おおきい！' : 'いちばん おおきい わくせい を タップ しよう' }; },
  ringed: s => { const ok = held(s, 'solar', r => r.sel === 'saturn'); return { done: ok, text: ok ? 'おおきな わ の ある どせい！' : 'おおきな わ の ある わくせい を タップ しよう' }; },
  away: s => { const ok = sat(s, 'away'); return { done: ok, text: ok ? 'うちゅう の かなた へ！' : sat(s, 'orbit') ? 'まわった！ もっと はやく したら…？' : 'ちきゅう に もどって こない はやさ は？' }; },
});

/* ---------- はっけん ---------- */
const discoveries = [
  { id: 's_day', labId: 'space', title: 'ひかり が あたる ほう が ひる、かげ の ほう が よる', instruments: ['earth'], missions: ['SM01', 'SM02'],
    cond: s => part(s, 'hiru') && part(s, 'yoru'), result: () => ['たいよう の ほう を むく と、にほん は ひる', 'はんたい を むく と、にほん は よる', 'にほん が ひる の とき、ブラジル は よる'],
    kid: 'ちきゅう は まるい ので、たいよう の ひかり が あたる のは はんぶん だけ。にほん が ひる の とき、ちきゅう の はんたいがわ の ブラジル は よる だよ。', adv: '地球は球なので、太陽に照らされるのはいつも半分だけ。照らされる側が昼、反対側が夜。' },
  { id: 's_sunmove', labId: 'space', title: 'たいよう は ひがし から のぼって にし に しずむ', instruments: ['earth'], missions: [],
    cond: s => part(s, 'asa') && part(s, 'hiru') && part(s, 'yuu'), result: () => ['あさ は ひがし の ひくい ところ', 'ひる は みなみ の たかい ところ', 'ゆうがた は にし の ひくい ところ'],
    kid: 'たいよう が うごいて いる ように みえる けど、ほんとう は ちきゅう の ほう が まわって いる んだ。', adv: '太陽の日周運動は、地球の自転（西から東）による見かけの動き。' },
  { id: 's_spin', labId: 'space', title: 'ちきゅう が 1かい まわる と 1にち', instruments: ['earth'], missions: [],
    cond: s => turn(s, 'earth'), result: () => ['ちきゅう が くるっと 1かい まわったら、あさ → ひる → よる が きて、また おなじ じかん に なった'],
    kid: 'ちきゅう は 24じかん で くるっと 1かい まわる よ。だから まいにち、ひる と よる が くる んだ。', adv: '地球は約24時間で太陽に対して1回自転する（太陽日）。' },
  { id: 's_phase', labId: 'space', title: 'つき の かたち は ばしょ で かわって みえる', instruments: ['moon'], missions: ['SM04'],
    cond: s => ph(s, 'new') && ph(s, 'half', 'half2') && ph(s, 'full'), result: () => ['つき は いつも はんぶん だけ ひかって いる', 'ちきゅう から みる と、しんげつ・はんげつ・まんげつ に かわった'],
    kid: 'つき の かたち が ほんとう に かわる ので は ない よ。ひかって いる ところ が、ちきゅう から どれだけ みえる か が かわる んだ。', adv: '月は太陽光を反射して光る。太陽・地球・月の位置関係が変わるので、照らされた面の見える割合が変わる（満ち欠け）。' },
  { id: 's_full', labId: 'space', title: 'まんげつ は たいよう の はんたいがわ', instruments: ['moon'], missions: ['SM03'],
    cond: s => ph(s, 'full'), result: () => ['たいよう → ちきゅう → つき の じゅん に ならぶ と まんげつ に なった'],
    kid: 'つき が たいよう の はんたいがわ に くる と、ひかって いる ところ が ぜんぶ みえて まんまる に なる よ。', adv: '満月は太陽と反対の方向にあるので、日没のころ東から昇り、真夜中に南に見える。ふつうは地球の影から少しずれて通り、ちょうど影に入ると月食になる。' },
  { id: 's_month', labId: 'space', title: 'つき は やく 1かげつ で もと の かたち に もどる', instruments: ['moon'], missions: [],
    cond: s => turn(s, 'moon'), result: () => ['つき が ちきゅう の まわり を 1しゅう したら、おなじ かたち に もどった'],
    kid: 'しんげつ から つぎ の しんげつ まで は、だいたい 30にち。むかし の ひと は つき の かたち を みて ひにち を かぞえて いた よ。', adv: '満ち欠けの周期（朔望月）は約29.5日。昔の暦（太陰太陽暦）のもとになった。' },
  { id: 's_season', labId: 'space', title: 'なつ は たいよう が たかく、ふゆ は ひくい', instruments: ['season'], missions: ['SM05'],
    cond: s => sea(s, 'natsu') && sea(s, 'fuyu'), result: () => ['なつ：たいよう が たかい・ひる が ながい・かげ が みじかい', 'ふゆ：たいよう が ひくい・ひる が みじかい・かげ が ながい'],
    kid: 'なつ は たいよう が たかく のぼって、ひる も ながい から あつい よ。ふゆ は ひくくて、ひる も みじかい から さむい んだ。', adv: '地軸が約23.4°傾いたまま公転するため、太陽の南中高度と昼の長さが変わる（北緯36°で 夏至 約77°・14時間半、冬至 約31°・9時間半）。太陽との距離のためではない。' },
  { id: 's_year', labId: 'space', title: 'ちきゅう が たいよう を 1しゅう する と 1ねん', instruments: ['season'], missions: [],
    cond: s => turn(s, 'season') && ['haru', 'natsu', 'aki', 'fuyu'].every(x => sea(s, x)), result: () => ['ちきゅう が 1しゅう する あいだ に、はる・なつ・あき・ふゆ が きた'],
    kid: 'ちきゅう は くるくる まわり ながら、1ねん かけて たいよう の まわり を 1しゅう して いる よ。だから きせつ が じゅんばん に くる んだ。', adv: '地球の公転周期は約365.24日。余りの約4分の1日を、うるう年で調整する。' },
  { id: 's_planets', labId: 'space', title: 'たいよう の まわり に 8つ の わくせい', instruments: ['solar'], missions: ['SM07'],
    cond: s => nPl(s) === 8, result: () => ['すいせい・きんせい・ちきゅう・かせい・もくせい・どせい・てんのうせい・かいおうせい'],
    kid: 'ちきゅう は、たいよう の まわり を まわる 8つ の わくせい の ひとつ。たいよう から 3ばんめ だよ。', adv: '太陽系の惑星は8つ。覚え方は「水金地火木土天海」。冥王星は2006年から準惑星に分類されている。' },
  { id: 's_big', labId: 'space', title: 'いちばん おおきい わくせい は もくせい', instruments: ['solar'], missions: ['SM06'],
    cond: s => pl(s, 'jupiter') && pl(s, 'earth'), result: () => ['もくせい の はば は、ちきゅう を 11こ ならべた くらい'],
    kid: 'もくせい は とても おおきい！ でも、ガス で できて いる ので、じめん が ない んだ。', adv: '木星の直径は地球の約11倍、重さは約318倍。水素とヘリウムが主な成分のガス惑星。' },
  { id: 's_fast', labId: 'space', title: 'たいよう に ちかい わくせい ほど はやく まわる', instruments: ['solar'], missions: [],
    cond: s => has(s, o => o.t === 'years'), result: () => ['ちきゅう が 1しゅう する あいだ に、すいせい は 4しゅう した', 'かいおうせい は ほとんど うごかなかった'],
    kid: 'すいせい は 88にち で たいよう を 1しゅう。いちばん とおい かいおうせい は 165ねん も かかる よ。', adv: '太陽から遠いほど重力が弱く、道のりも長い。公転周期の2乗は距離の3乗に比例する（ケプラーの第3法則）。' },
  { id: 's_jump', labId: 'space', title: 'つき では たかく とべる', instruments: ['jump'], missions: [],
    cond: s => has(s, o => o.t === 'jump' && o.h.moon > o.h.earth && o.h.earth > o.h.jupiter), result: s => { const h = s.obs.find(o => o.t === 'jump').h; return [`つき：${Math.round(h.moon * 100)} cm`, `ちきゅう：${Math.round(h.earth * 100)} cm`, `もくせい：${Math.round(h.jupiter * 100)} cm`]; },
    kid: 'ほし が ひっぱる ちから を「じゅうりょく」と いう よ。つき の じゅうりょく は ちきゅう の 6ぶんの1 だから、6ばい たかく とべる んだ。', adv: '同じ速さで跳ぶと、高さは重力加速度に反比例する。体重計の目もりも月では約6分の1になる（質量は変わらない）。' },
  { id: 's_fall', labId: 'space', title: 'おそい えいせい は ちきゅう に おちる', instruments: ['sat'], missions: [],
    cond: s => sat(s, 'fall'), result: () => ['はやさ が たりない と、ちきゅう に ひっぱられて おちた'],
    kid: 'ちきゅう は なんでも じぶん の ほう へ ひっぱって いる。だから りんご も ボール も した に おちる んだ。', adv: '横向きに投げた物も、重力で曲がりながら落ちる。遅いほど近くに落ちる。' },
  { id: 's_orbit', labId: 'space', title: 'ちょうど いい はやさ だと まわりつづける', instruments: ['sat'], missions: ['SM08'],
    cond: s => sat(s, 'orbit'), result: () => ['おちる まえ に ちきゅう の まわり を 1しゅう した'],
    kid: 'えいせい は ずっと ちきゅう に ひっぱられて いる けど、はやく よこ に すすむ ので おちない で まわる よ。つき も おなじ しくみ なんだ。', adv: '地表近くでは秒速約7.9km。落ちながら横へ進み、地球の丸みに沿って回り続ける。月や国際宇宙ステーションも同じ。' },
  { id: 's_away', labId: 'space', title: 'とても はやい と うちゅう へ とんで いく', instruments: ['sat'], missions: ['SM08'],
    cond: s => sat(s, 'away'), result: () => ['ちきゅう から とおく はなれて、もどって こなかった'],
    kid: 'ほか の わくせい を しらべる たんさき は、とても はやい はやさ で ちきゅう を とびだして いく よ。', adv: '地球の重力をふり切る速さは秒速約11.2km（第二宇宙速度。円軌道の速さの√2倍）。' },
];

/* ---------- じっけん ---------- */
const experiments = [
  { id: 'S01', labId: 'space', title: 'ひる と よる', icon: '🌏',
    question: 'どうして ひる と よる が ある の かな？',
    predict: { q: 'にほん が ひる に なる のは どんな とき？', c: ['たいよう の ほう を むいた とき', 'たいよう の はんたい を むいた とき', 'いつも ひる'], result: s => part(s, 'hiru') && part(s, 'yoru') ? 0 : null },
    setup: () => [I('earth', 6.5)], palette: [], goal: 'daynight',
    guide: 'ちきゅう を ゆび で くるくる まわそう。みぎ の まど で にほん の そら を みて ね。',
    hints: ['ちきゅう を さわって、くるっと うごかして みよう。', '「じかん」を おす と ひとりで に まわる よ。', 'にほん の いえ が かげ の ほう へ いく と…？'],
    explain: { kid: 'にほん が たいよう の ほう を むく と ひる、はんたい を むく と よる に なった ね。', adv: '太陽に照らされる側が昼、反対側が夜。地球の自転で昼と夜がくり返す。' },
    check: { q: 'にほん が よる の とき、にほん は どこ に ある？', c: ['ちきゅう の かげ の ほう', 'たいよう の ほう', 'つき の うえ'], a: 0 },
    discoveryIds: ['s_day', 's_sunmove', 's_spin'], rewardStars: 2, next: 'SM01' },
  { id: 'S02', labId: 'space', title: 'つき の かたち', icon: '🌙',
    question: 'つき の かたち は どうして かわる の かな？',
    predict: { q: 'つき を うごかす と、ちきゅう から みた つき は？', c: ['かたち が かわって みえる', 'ずっと まんまる', 'いろ が かわる'], result: s => conditions.phases(s).done ? 0 : null },
    setup: () => [I('moon', 45)], palette: [], goal: 'phases',
    guide: 'つき を ゆび で うごかそう。しんげつ・はんげつ・まんげつ を みつけて ね。',
    hints: ['つき を まる い みち に そって うごかして みよう。', 'たいよう と おなじ ほう に ある と、みえない「しんげつ」。', 'たいよう の はんたいがわ に うごかす と…？'],
    explain: { kid: 'つき は いつも はんぶん だけ ひかって いる。ひかって いる ところ が どれだけ みえる か で、かたち が かわって みえる んだ。', adv: '太陽・地球・月の位置関係で、照らされた面の見える割合が変わる。' },
    check: { q: 'つき が ひかって みえる のは どうして？', c: ['たいよう の ひかり が あたる から', 'でんき が ついて いる から', 'ほのお が もえて いる から'], a: 0 },
    discoveryIds: ['s_phase', 's_full', 's_month'], rewardStars: 2, next: 'SM03' },
  { id: 'S03', labId: 'space', title: 'なつ と ふゆ', icon: '🌻',
    question: 'なつ と ふゆ で、たいよう は どう ちがう の かな？',
    predict: { q: 'なつ の おひる の たいよう は？', c: ['ふゆ より たかい', 'ふゆ より ひくい', 'おなじ たかさ'], result: s => { const a = s.obs.find(o => o.t === 'season' && o.s === 'natsu' && o.tilt), b = s.obs.find(o => o.t === 'season' && o.s === 'fuyu' && o.tilt); return a && b ? (a.alt > b.alt + 5 ? 0 : a.alt < b.alt - 5 ? 1 : 2) : null; } },
    setup: () => [I('season', 20)], palette: [], goal: 'seasons',
    guide: 'ちきゅう を ゆび で うごかして、なつ と ふゆ を さがそう。まど の たいよう の たかさ を くらべて ね。',
    hints: ['ちきゅう を まる い みち に そって うごかそう。', 'まど の たいよう は たかい？ ひくい？', 'ぼう の かげ の ながさ も みて みよう。'],
    explain: { kid: 'なつ は たいよう が たかくて ひる が ながい。ふゆ は たいよう が ひくくて ひる が みじかい ね。', adv: '地軸が約23.4°傾いているため。北半球が太陽の方へ傾くと夏になる。「かたむき なし」にすると季節がなくなる。' },
    check: { q: 'ひる が ながい のは どっち？', c: ['なつ', 'ふゆ', 'どちら も おなじ'], a: 0 },
    discoveryIds: ['s_season', 's_year'], rewardStars: 2, next: 'SM05' },
  { id: 'S04', labId: 'space', title: '8つ の わくせい', icon: '🪐',
    question: 'たいよう の まわり には どんな ほし が ある の かな？',
    predict: { q: 'いちばん おおきい わくせい は どれ？', c: ['もくせい', 'ちきゅう', 'すいせい'], result: s => pl(s, 'jupiter') ? 0 : null },
    setup: () => [J('solar')], palette: [], goal: 'planets8',
    guide: 'わくせい を タップ しよう。8つ ぜんぶ みつけて ね。',
    hints: ['みぎ の まど を タップ する と、つぎ の わくせい に かわる よ。', '「じかん」を おす と、みんな が うごきだす よ。', 'おおきさ くらべ も みて みよう。'],
    explain: { kid: 'たいよう の まわり を 8つ の わくせい が まわって いる ね。おおきさ も いろ も みんな ちがう！', adv: '内側の4つは岩石の惑星、木星と土星はガスの惑星、天王星と海王星は氷の惑星とよばれる。' },
    check: { q: '8つ の わくせい の まんなか に ある のは？', c: ['たいよう', 'つき', 'ちきゅう'], a: 0 },
    discoveryIds: ['s_planets', 's_big', 's_fast'], rewardStars: 2, next: 'SM06' },
  { id: 'S05', labId: 'space', title: 'つき で ジャンプ', icon: '🐰',
    question: 'つき で ジャンプ したら どう なる の かな？',
    predict: { q: 'つき で ジャンプ する と、ちきゅう より…', c: ['たかく とべる', 'すこし しか とべない', 'おなじ たかさ'], result: s => { const o = s.obs.find(q => q.t === 'jump'); return o ? (o.h.moon > o.h.earth * 1.1 ? 0 : o.h.moon < o.h.earth * .9 ? 1 : 2) : null; } },
    setup: () => [J('jump')], locked: ['m'], palette: [], goal: 'jump',
    guide: 'タップ して、3つ の ほし で いっせい に ジャンプ しよう！',
    hints: ['え の どこ でも タップ して みよう。', 'ピンク の せん が とんだ たかさ だよ。'],
    explain: { kid: 'つき では ふわーっ と たかく とべた ね。つき は ひっぱる ちから（じゅうりょく）が よわい から だよ。', adv: '月の重力は地球の約6分の1、木星は約2.5倍。同じ勢いで跳ぶと、高さは重力に反比例する。' },
    check: { q: 'いちばん たかく とべた のは？', c: ['つき', 'ちきゅう', 'もくせい'], a: 0 },
    discoveryIds: ['s_jump'], rewardStars: 2 },
  { id: 'S06', labId: 'space', title: 'えいせい を とばそう', icon: '🛰️',
    question: 'じんこうえいせい は どうして おちて こない の かな？',
    predict: { q: 'ちょうど いい はやさ で とばす と？', c: ['ちきゅう を まわる', 'すぐ おちる', 'そら で とまる'], result: s => sat(s, 'orbit') ? 0 : null },
    setup: () => [J('sat')], palette: [], goal: 'orbit',
    guide: 'はやさ を きめて「とばす」を タップ。ちきゅう を 1しゅう させよう！',
    hints: ['すうじ を タップ する と、はやさ が かわる よ。', 'おちて しまう ときは、もっと はやく して みよう。', '4 か 5 で ためして みよう。'],
    explain: { kid: 'おそい と おちる けど、ちょうど いい はやさ だと、おちない で ちきゅう を ぐるぐる まわる ね！', adv: '衛星は重力で地球へ落ち続けているが、横に速く進むので地面に届かず回り続ける。' },
    check: { q: 'えいせい が おそすぎる と どう なる？', c: ['ちきゅう に おちる', 'たいよう に いく', 'とまって うく'], a: 0 },
    discoveryIds: ['s_fall', 's_orbit', 's_away'], rewardStars: 2, next: 'SM08' },
];

/* ---------- けんきゅう ミッション ---------- */
const mis = (id, title, icon, aim, description, setup, goal, hints, kid, adv, rule = 'できたら ゆび を はなす') => ({ id, labId: 'space', title, icon, aim, rule, description, setup, palette: [], goal, hints, explain: { kid, adv }, rewardStars: 3 });
const missions = [
  mis('SM01', 'にほん を おひる に しよう', '☀️', 'にほん を おひる の 12じ ごろ に しよう', 'にほん は まよなか。ちきゅう を まわして おひる に しよう。', () => [I('earth', 0)], 'noon', ['おひる は たいよう の ほう を むく よ。', 'にほん の いえ を ひだり（たいよう の ほう）に もって こよう。'], 'にほん が たいよう の ま しょうめん に くる と おひる だね！', '太陽が南中するころが正午。'),
  mis('SM02', 'にほん を まよなか に しよう', '🌃', 'にほん を まよなか に しよう', 'にほん は おひる。みんな が ぐっすり ねむる まよなか に しよう。', () => [I('earth', 12)], 'night', ['よる は ちきゅう の かげ の ほう だよ。', 'にほん の いえ を みぎ（たいよう の はんたい）に もって いこう。'], 'たいよう の ちょうど はんたい を むく と まよなか だね！ そのとき ブラジル は おひる だよ。', '太陽と正反対を向くころが午前0時。'),
  mis('SM03', 'まんげつ を みよう', '🌕', 'まんまる の まんげつ が みえる ように しよう', 'おつきみ を しよう！ まんまる の つき に できる かな？', () => [I('moon', 30)], 'full', ['ひかって いる ところ が ぜんぶ みえる ばしょ は どこ？', 'つき を たいよう の はんたいがわ に うごかそう。'], 'たいよう → ちきゅう → つき と ならぶ と まんげつ だね！', '満月は太陽と反対の方向に見える。'),
  mis('SM04', 'みかづき を さがそう', '🌙', 'みぎ が ほそく ひかる みかづき を みつけよう', 'ゆうがた の にし の そら に みえる、ほそい つき。どこ に うごかす と みえる かな？', () => [I('moon', 180)], 'crescent', ['みかづき は しんげつ の すこし あと だよ。', 'たいよう に ちかい ところ から、すこし だけ した へ うごかして みよう。'], 'しんげつ の あと、すこし すすむ と みかづき だね！', '三日月は新月から約3日後。日没後の西の低い空に見える。右側（太陽の側）が光る。'),
  mis('SM05', 'にほん を なつ に しよう', '🌻', 'たいよう が いちばん たかい なつ に しよう', 'にほん は さむい ふゆ。ちきゅう を うごかして あつい なつ に しよう。', () => [I('season', 285)], 'summer', ['まど の たいよう が たかく なる ばしょ を さがそう。', 'ふゆ の ちょうど はんたいがわ だよ。'], 'たいよう が たかく のぼって、ひる が ながい なつ に なった ね！', '夏至（6月21日ごろ）に太陽の南中高度が最も高く、昼が最も長い。いちばん暑いのは地面や空気が温まる7〜8月。'),
  mis('SM06', 'いちばん おおきい わくせい', '🟠', 'いちばん おおきい わくせい を みつけよう', '「おおきさ くらべ」で、どれ が いちばん おおきい か しらべよう。', () => [J('solar')], 'biggest', ['まど の「おおきさ くらべ」を みて みよう。', 'しましま もよう の わくせい だよ。'], 'もくせい は ちきゅう を 11こ ならべた くらい おおきい ね！', '木星の直径は約14万km。地球の約11倍。', 'タップ して まど を みる'),
  mis('SM07', 'わ の ある わくせい', '🪐', 'おおきな わ の ある わくせい を みつけよう', 'ぼうし の つば みたい な わ が ある わくせい は どれ かな？', () => [J('solar', { sel: 0 })], 'ringed', ['たいよう から 6ばんめ の わくせい だよ。'], 'どせい の わ は、こおり の つぶ が たくさん あつまって できて いる よ！', '土星の環は主に氷の粒。幅は広いが厚さは数十mほどしかない。', 'タップ して まど を みる'),
  mis('SM08', 'うちゅう の かなた へ', '🚀', 'たんさき を ちきゅう から とおく へ とばそう', 'ほか の わくせい を しらべ に いく よ。ちきゅう に もどって こない はやさ を さがそう。', () => [J('sat', { p: 3 })], 'away', ['まわる はやさ より、もっと はやく して みよう。', 'いちばん はやい 6 を ためして みよう。'], 'とても はやく とばす と、ちきゅう の じゅうりょく を ふりきって とおく へ いける ね！', '第二宇宙速度（約11.2km/秒）以上で地球の重力をふり切る。', 'はやさ を きめて とばす'),
];

/* ---------- かんさつ ひょう ---------- */
function observeHTML(sess) {
  const m = sess.sim && sess.sim.model(); if (!m) return ''; const chip = (n, on, b) => `<span class="${on ? 'yes' : ''}"><em>${n}</em><b>${on ? b : '…'}</b></span>`, k = m.instrumentId;
  if (k === 'solar') return `<div class="obsgrid">${PLANETS.map(p => chip(p.name, pl(sess, p.id), 'みた')).join('')}</div>`;
  if (k === 'jump') { const o = sess.obs.find(q => q.t === 'jump'); return `<div class="obsgrid">${WORLDS.map(w => chip(w.name, !!o, o ? Math.round(o.h[w.id] * 100) + ' cm' : '')).join('')}</div>`; }
  if (k === 'sat') return `<div class="obsgrid">${[['おちた', 'fall'], ['まわった', 'orbit'], ['とおく へ', 'away']].map(([n, r]) => chip(n, sat(sess, r), 'みた')).join('')}</div>`;
  const r = k === 'earth' ? Object.keys(PART).map(p => chip(PART[p], part(sess, p), 'みた')) : k === 'moon' ? [['しんげつ', 'new'], ['みかづき', 'cres'], ['はんげつ', 'half', 'half2'], ['まんげつ', 'full']].map(([n, ...p]) => chip(n, ph(sess, ...p), 'みた'))
    : Object.keys(SEAS).map(s => { const o = sess.obs.find(q => q.t === 'season' && q.tilt && q.s === s); return chip(SEAS[s], !!o, s === 'natsu' ? 'たかい' : s === 'fuyu' ? 'ひくい' : 'まんなか'); });
  return `<div class="obsgrid">${r.join('')}</div>`;
}

export default {
  id: 'space', name: 'うちゅう の けんきゅうしつ', short: 'うちゅう', color: '#5a5ac8', bg: '#e6e6fa', desk: DESK, deskStyle: 'dark',
  instruments: INST, palette: ['earth', 'moon', 'season', 'solar', 'jump', 'sat'], experiments, missions, discoveries, conditions, createSim, observeHTML,
  freeTools: [{ id: 'go', short: 'じかん', icon: '⏩' }],
};
