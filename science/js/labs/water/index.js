/* みず と おんど の けんきゅうしつ：うく・しずむ（みつど）・とける（ほうわ・おんど・おもさ）・こおる／わく（じょうたい へんか）。
   よこ から みた つくえ。けっか は かわった とき に けいさん し、おんど・とける・うかぶ うごき は tick で すすめる。 */
import { INST, DESK, FLOOR, TANK, BEAKER, PLATE_H, OBJ, CLAY_G, MARBLE_G, HULL_ML, HULL_H, SPOON } from './instruments.js';

const I = (id, instrumentId, x, y, parameters = {}, state = {}) => ({ instanceId: id, instrumentId, position: { x, y }, rotation: 0, parameters, state });
const isO = id => !!OBJ[id], isP = id => id === 'heater' || id === 'cold' || id === 'scale', isS = id => !!SPOON[id];
const START_H = [100, 140, -10];             // はじめ：みず 20℃・おゆ 60℃・こおり −10℃（エンタルピー：0〜80 は とけて いる とちゅう）
const ALUM = [[0, 5.7], [20, 11.4], [40, 23.8], [60, 57.4], [80, 120], [100, 150]];   // みょうばん：みず 100 g に とける g
const alumCap = T => { if (T <= 0) return ALUM[0][1] / 2; for (let k = 1; k < ALUM.length; k++) if (T <= ALUM[k][0]) { const [a, p] = ALUM[k - 1], [b, q] = ALUM[k]; return (p + (q - p) * (T - a) / (b - a)) / 2; } return ALUM[ALUM.length - 1][1] / 2; };
const SALT_CAP = 18;                          // しお：みず 50 mL に とける g（おんど で あまり かわらない）
export const tempOf = H => H < 0 ? H : H <= 80 ? 0 : H - 80;
export const iceOf = H => H < 0 ? 1 : H <= 80 ? 1 - H / 80 : 0;

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const sim = { realtime: false, live: true, A: {} };
  const A = sim.A, list = () => sess.ws.instances, byId = id => list().find(i => i.instanceId === id) || null, an = id => A[id] || (A[id] = {});
  const of = k => list().filter(i => i.instrumentId === k);
  const commit = () => { if (sess.wsObj) sess.wsObj.commit(); };
  const changed = why => { if (sess.wsObj) sess.wsObj.changed(why); else sim.update(why); };
  const dragO = {};

  /* ----- すいそう ----- */
  const surf = T => T.position.y - 0.004 - TANK.water / 1000, bottom = T => T.position.y - 0.004;
  const rhoW = T => 1000 + 0.35 * (T.state.salt || 0);
  // すいそう の まうえ なら どの たかさ で はなしても はいる（たかい ところ で はなすと ゆか＝すいそう の うしろ に おちて しずんだ ように みえた）
  const inTank = (T, x, y, w) => Math.abs(x - T.position.x) <= (TANK.w / 2 + 6) / 1000 && y < T.position.y + 0.005;
  const marblesOn = b => list().filter(m => m.instrumentId === 'o_marble' && m.state.on === b.instanceId);
  // うかぶ ばしょ（まんなか の y）と、うく か
  function floatOf(o) {
    const T = o.state.in && byId(o.state.in); if (!T) return null;
    const id = o.instrumentId, boat = id === 'o_clay' && o.parameters.boat;
    let rho = OBJ[id].rho, h = OBJ[id].h / 1000;
    if (id === 'o_clay') { if (boat) { rho = (CLAY_G + MARBLE_G * marblesOn(o).length) / HULL_ML * 1000; h = HULL_H / 1000; } else h = 0.028; }
    if (id === 'o_marble') h = 0.012;
    const f = rho / rhoW(T);
    // え は みやすく：うく もの は すくなくとも 2わり は みず の うえ に だす（こおり 0.92・たまご 0.99 だと しずんで みえる）。うく か どうか は ほんとう の f で きめる
    const fv = Math.min(f, 0.78);
    return { f, float: f < 1, y: f < 1 ? surf(T) + fv * h - h / 2 : bottom(T) - h / 2, T, rho, boat };
  }
  /* ----- ビーカー ----- */
  const beakerOn = P => list().filter(b => b.instrumentId === 'beaker' && b.state.on === P.instanceId);
  const mass = b => BEAKER.mass + BEAKER.ml + (b.state.salt || 0) + (b.state.alum || 0);
  function bstate(b) {
    const a = an(b.instanceId), sg = `${b.parameters.start || 0}`;
    if (a.sg !== sg) { a.sg = sg; a.H = START_H[b.parameters.start || 0]; a.salt = 0; a.alum = 0; a.precip = 0; a.liq = a.H > 80; a.wasIce = a.H < 0; a.flat = 0; a.boilT = 0; a.satT = 0; }
    return a;
  }
  const solid = (b, k) => Math.max(0, (b.state[k] || 0) - (an(b.instanceId)[k] || 0));

  /* ----- おいた とき ----- */
  function settle() {
    for (const T of of('tank')) { const a = an(T.instanceId); if (a.x != null && a.x !== T.position.x) { const d = T.position.x - a.x; for (const o of list()) if (o.state.in === T.instanceId) o.position.x += d; } a.x = T.position.x; }
    for (const b of of('beaker')) { if (b.instanceId === sim.dragging) continue; const P = b.state.on && byId(b.state.on); if (P && isP(P.instrumentId)) { b.position.x = P.position.x; b.position.y = P.position.y - PLATE_H / 1000; } else { b.state.on = null; b.position.y = FLOOR; } }
    for (const t of of('thermo')) { if (t.instanceId === sim.dragging) continue; const b = t.state.on && byId(t.state.on); if (b && b.instrumentId === 'beaker') { t.position.x = b.position.x + 0.018; t.position.y = b.position.y - 0.051; } else t.state.on = null; }
    for (const m of of('o_marble')) { const b = m.state.on && byId(m.state.on); if (!b || !b.parameters.boat) { if (m.state.on) { m.state.on = null; if (b && b.state.in) m.state.in = b.state.in; } } }
    for (const o of list()) {
      if (!isO(o.instrumentId) || o.instanceId === sim.dragging || (o.instrumentId === 'o_marble' && o.state.on)) continue;
      if (o.state.in && !byId(o.state.in)) o.state.in = null;
      const fo = floatOf(o); o.position.y = fo ? fo.y : FLOOR - (o.instrumentId === 'o_clay' ? (o.parameters.boat ? HULL_H / 2000 : 0.014) : OBJ[o.instrumentId].h / 2000);
    }
  }
  sim.dragTo = (inst, x, y) => {
    const id = inst.instrumentId;
    if (!dragO[inst.instanceId]) dragO[inst.instanceId] = { x: inst.position.x, y: inst.position.y };
    if (isO(id)) { inst.state.in = null; if (id === 'o_marble') inst.state.on = null; an(inst.instanceId).y = null; }
    if (id === 'beaker' || id === 'thermo') inst.state.on = null;
    sim.dragging = inst.instanceId; inst.position.x = x; inst.position.y = y; sim.update('move');
    if (isO(id)) { const a = an(inst.instanceId); a.y = y; a.vy = 0; }
  };
  // ゆか の あいて いる ところ（どうぐ を たした とき に かさならない ように）
  const WID = k => (k === 'tank' ? 236 : k === 'beaker' ? 76 : k === 'heater' ? 130 : isP(k) ? 92 : isO(k) ? OBJ[k].w : k === 'bag_salt' ? 40 : isS(k) ? 54 : 12) / 1000;
  function freeX(inst) {
    const w = WID(inst.instrumentId) / 2 + 0.006, busy = list().filter(o => o !== inst && !(o.state.in) && !(o.state.on) && o.instrumentId !== 'thermo').map(o => [o.position.x - WID(o.instrumentId) / 2, o.position.x + WID(o.instrumentId) / 2]);
    const big = list().filter(o => o !== inst && !o.state.on && (o.instrumentId === 'tank' || o.instrumentId === 'beaker' || isP(o.instrumentId))).map(o => [o.position.x - WID(o.instrumentId) / 2, o.position.x + WID(o.instrumentId) / 2]);
    for (const B of [busy, big]) {
      const okAt = x => x - w > 0.005 && x + w < DESK.w - 0.005 && B.every(([l, r]) => x + w <= l || x - w >= r);
      for (let d = 0; d < DESK.w; d += 0.005) for (const x of [inst.position.x + d, inst.position.x - d]) if (okAt(x)) return x;
    }
    return inst.position.x;
  }
  sim.drop = inst => {
    let id = inst.instrumentId, o0 = dragO[inst.instanceId]; delete dragO[inst.instanceId]; sim.dragging = null;
    if (!o0 && id !== 'thermo') { inst.state.in = null; inst.state.on = null; inst.position.x = freeX(inst); inst.position.y = FLOOR - 0.01; }
    const x = inst.position.x, y = inst.position.y;
    if (isS(id)) {
      const S = SPOON[id]; let used = false;
      if (o0) for (const b of of('beaker')) if (Math.abs(x - b.position.x) < 0.05 && y < b.position.y) { inst.state.used = true; b.state[S.kind] = (b.state[S.kind] || 0) + S.g; used = b; break; }
      if (o0 && !used && S.kind === 'salt') for (const T of of('tank')) if (inTank(T, x, y)) { T.state.salt = (T.state.salt || 0) + S.g; used = T; break; }
      if (used) { sess.emit({ t: 'add', kind: S.kind, to: used.instrumentId, key: `add_${S.kind}_${used.instrumentId}` }); if (o0) { inst.position.x = o0.x; inst.position.y = o0.y; } }
      else inst.position.y = Math.min(y, FLOOR - 0.008);
    } else if (id === 'beaker') {
      inst.state.on = null;
      if (o0) for (const P of list().filter(p => isP(p.instrumentId))) if (Math.abs(x - P.position.x) < 0.05 && !beakerOn(P).length) { inst.state.on = P.instanceId; break; }
    } else if (id === 'thermo') {
      inst.state.on = null;
      for (const b of of('beaker')) if (Math.abs(x - b.position.x) < 0.055 && y > b.position.y - 0.17 && y < b.position.y + 0.03) { inst.state.on = b.instanceId; break; }
      if (!inst.state.on) { if (!o0) inst.position.x = freeX(inst); inst.position.y = FLOOR - 0.053; }
    } else if (isP(id) || id === 'tank') inst.position.y = FLOOR;
    else if (isO(id)) {
      inst.state.in = null; inst.state.on = null; const a = an(inst.instanceId); a.y = y; a.vy = 0;
      if (id === 'o_marble' && o0) for (const b of of('o_clay')) { if (!b.parameters.boat) continue; const by = (A[b.instanceId] && A[b.instanceId].y) || b.position.y; if (Math.abs(x - b.position.x) < 0.03 && y < by + 0.02 && marblesOn(b).length < 8) { inst.state.on = b.instanceId; break; } }
      if (!inst.state.on && o0) for (const T of of('tank')) if (inTank(T, x, y)) { inst.state.in = T.instanceId; const half = (TANK.w / 2 - OBJ[id].w / 2 - 2) / 1000; inst.position.x = Math.max(T.position.x - half, Math.min(T.position.x + half, x)); break; }
    }
    sim.update('drop');
  };

  /* ----- けいさん ----- */
  sim.update = () => {
    settle();
    for (const b of of('beaker')) bstate(b);
    for (const o of list()) if (isO(o.instrumentId)) { const a = an(o.instanceId); if (a.y == null) { a.y = o.position.y; a.vy = 0; } a.seen = false; }
  };
  sim.reset = () => { for (const k in A) { if (A[k].y != null) A[k].y = null; } sim.update(); };

  sim.tick = dt => {
    while (dt > 1e-6) {
      const h = Math.min(dt, 1 / 60); dt -= h;
      // うかぶ・しずむ
      for (const o of list()) {
        if (!isO(o.instrumentId)) continue;
        const a = an(o.instanceId), tgt = poseY(o); if (a.y == null) a.y = tgt;
        const water = !!(o.state.in || (o.state.on && byId(o.state.on) && byId(o.state.on).state.in));
        a.vy = (a.vy || 0) + ((tgt - a.y) * (water ? 70 : 260) - a.vy * (water ? 15 : 30)) * h; a.y += a.vy * h;   // みず の なか は ゆれ を おさえて（ふかく しずんで から うく ように みえない）
        if (Math.abs(tgt - a.y) < 0.0006 && Math.abs(a.vy) < 0.01) { a.y = tgt; a.vy = 0; if (!a.seen) { a.seen = true; floatObs(o); } }
      }
      // おんど・とける
      for (const b of of('beaker')) {
        const a = bstate(b), P = b.state.on && byId(b.state.on), T0 = tempOf(a.H);
        let dH; if (P && P.instrumentId === 'heater' && P.state.heat) dH = 8 * h; else if (P && P.instrumentId === 'cold') dH = a.H > -15 ? -8 * h : 0; else dH = (20 - T0) * 0.15 * h;
        a.H = Math.max(-15, Math.min(180, a.H + dH));
        const T = tempOf(a.H), ice = iceOf(a.H), lf = 1 - ice;
        a.boil = a.H >= 180 && dH > 0;
        if (a.H > 80.5) a.liq = true; if (a.H < -0.5) a.wasIce = true;
        if (a.H > 0 && a.H < 80 && Math.abs(dH) > 0) { a.flat += h; if (a.flat > 3) sess.emit({ t: 'flat0', key: 'flat0' }); }
        if (a.liq && a.H <= -1) { sess.emit({ t: 'freeze', key: 'freeze' }); sess.emit({ t: 'expand', key: 'expand' }); }
        if (a.wasIce && a.H > 81) sess.emit({ t: 'melt', key: 'melt' });
        if (a.boil) { a.boilT += h; if (a.boilT > 1.5) sess.emit({ t: 'boil', key: 'boil' }); } else a.boilT = 0;
        for (const [k, cap, rate] of [['salt', SALT_CAP * lf, 1.5 * (1 + T / 50)], ['alum', alumCap(T) * lf, 1.2 * (1 + T / 40)]]) {
          const tot = b.state[k] || 0, dis = a[k] || 0;
          if (dis < cap && tot > dis) a[k] = Math.min(tot, cap, dis + rate * h);
          else if (dis > cap) { const d = Math.min(dis - cap, 2 * h); a[k] = dis - d; if (k === 'alum') a.precip += d; }
        }
        if ((b.state.salt || 0) > 0 && solid(b, 'salt') < 1e-3) { sess.emit({ t: 'dissolve', key: 'dissolve' }); if (P && P.instrumentId === 'scale') sess.emit({ t: 'mass', g: mass(b), key: 'mass' }); }
        if (solid(b, 'salt') > 0.5 && a.salt >= SALT_CAP * lf - 0.01 && lf > 0.99) { a.satT += h; if (a.satT > 1.5) sess.emit({ t: 'saturate', key: 'saturate' }); } else a.satT = 0;
        if ((a.alum || 0) > 10) sess.emit({ t: 'hot_more', key: 'hot_more' });
        if (a.precip >= 2) sess.emit({ t: 'crystal', key: 'crystal' });
      }
    }
  };
  function poseY(o) {
    if (o.instrumentId === 'o_marble' && o.state.on) { const b = byId(o.state.on); if (b) { const by = (A[b.instanceId] && A[b.instanceId].y != null) ? A[b.instanceId].y : b.position.y; return by + (HULL_H / 2 - 4 - 6) / 1000; } }
    return o.position.y;
  }
  function floatObs(o) {
    if (o.instrumentId === 'o_marble' && o.state.on) return;
    const fo = floatOf(o); if (!fo) return;
    const n = o.instrumentId === 'o_clay' && fo.boat ? marblesOn(o).length : 0, salty = rhoW(fo.T) > 1000;
    sess.emit({ t: fo.float ? 'float' : 'sink', obj: o.instrumentId, boat: !!fo.boat, n, salty, key: `${fo.float ? 'float' : 'sink'}_${o.instrumentId}_${fo.boat ? 1 : 0}_${n}_${salty ? 1 : 0}` });
  }

  /* ----- タップ ----- */
  sim.onTap = inst => {
    const id = inst.instrumentId;
    const P = id === 'beaker' && inst.state.on && byId(inst.state.on);   // コンロ の うえ の ビーカー を タップ しても つく・きえる
    if (id === 'heater' || (P && P.instrumentId === 'heater')) { const H = id === 'heater' ? inst : P; commit(); H.state.heat = !H.state.heat; changed('state'); return true; }
    if (id === 'o_clay') { commit(); inst.parameters.boat = inst.parameters.boat ? 0 : 1; changed('param'); return true; }
    return false;
  };

  /* ----- みえる ばしょ・けっか ----- */
  sim.pose = inst => {
    const id = inst.instrumentId;
    if (isO(id)) { const a = A[inst.instanceId]; if (id === 'o_marble' && inst.state.on) { const b = byId(inst.state.on), k = marblesOn(b).indexOf(inst); return { x: b.position.x + (-14 + 7 * k) / 1000, y: a && a.y != null ? a.y : poseY(inst), a: 0 }; } if (a && a.y != null) return { x: inst.position.x, y: a.y, a: 0 }; }
    return null;
  };
  sim.res = id => {
    const i = byId(id); if (!i) return {};
    const k = i.instrumentId;
    if (k === 'beaker') { const a = bstate(i), ss = solid(i, 'salt'), sa = solid(i, 'alum'); return { T: tempOf(a.H), ice: iceOf(a.H), boil: !!a.boil, solid: ss + sa, saltSolid: ss, alumSolid: sa, salt: a.salt || 0, alum: a.alum || 0 }; }
    if (k === 'thermo') { const b = i.state.on && byId(i.state.on); return { T: b ? tempOf(bstate(b).H) : 20 }; }
    if (k === 'scale') { const bs = beakerOn(i); return { g: bs.reduce((s, b) => s + mass(b), 0) }; }
    if (isO(k)) { const fo = floatOf(i); return fo ? { float: fo.float, f: fo.f } : {}; }
    return {};
  };
  sim.temp = id => { const b = byId(id); return b ? tempOf(bstate(b).H) : null; };

  /* ----- え ----- */
  sim.drawUnder = (ctx, V) => {
    const p0 = V.toPx(0, 0), p1 = V.toPx(DESK.w, DESK.h), f = V.toPx(0, FLOOR);
    ctx.save(); ctx.fillStyle = '#d8c8a8'; ctx.fillRect(p0.x, f.y, p1.x - p0.x, p1.y - f.y);
    ctx.strokeStyle = 'rgba(140,110,70,.45)'; ctx.lineWidth = 1; for (let x = 0; x < DESK.w; x += 0.05) { const q = V.toPx(x, FLOOR); ctx.beginPath(); ctx.moveTo(q.x, f.y); ctx.lineTo(q.x, p1.y); ctx.stroke(); }
    ctx.restore();
  };
  sim.drawOver = (ctx, V) => {
    for (const T of of('tank')) {   // みず の まえ がわ（なか の もの が みず の なか に みえる ように）
      const a = V.toPx(T.position.x - TANK.w / 2000, surf(T)), b = V.toPx(T.position.x + TANK.w / 2000, bottom(T));
      ctx.save(); ctx.fillStyle = T.state.salt ? 'rgba(150,205,240,.26)' : 'rgba(90,170,235,.24)'; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.beginPath(); const t = performance.now() / 600;
      for (let x = a.x; x <= b.x; x += 6) { const y = a.y + Math.sin(x / 14 + t) * 1.2; x === a.x ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
    }
  };

  /* ----- インスペクタ ----- */
  sim.info = (inst, adv) => {
    const k = inst.instrumentId, r = sim.res(inst.instanceId);
    if (k === 'tank') { const s = inst.state.salt || 0; return s ? (adv ? `しおみず（しお ${s} g・みつど ${rhoW(inst)} kg/m³）` : `しお を ${s} g とかした しおみず`) : (adv ? 'みず 2 L（みつど 1000 kg/m³）' : 'もの を いれて みよう'); }
    if (k === 'beaker') {
      const T = Math.round(r.T), st = r.boil ? 'わいて いる！' : r.ice >= 1 ? 'こおって いる' : r.ice > 0 ? 'とけて いる とちゅう' : `${T >= 50 ? 'おゆ' : 'みず'}`;
      const sol = r.saltSolid > 0.05 ? (r.salt >= SALT_CAP * (1 - r.ice) - 0.05 ? '・しお が とけのこって いる' : '・しお が とけて いる…') : r.salt > 0 ? '・しお が とけて みえない' : '';
      const al = r.alumSolid > 0.05 ? '・みょうばん の つぶ が ある' : r.alum > 0 ? '・みょうばん が とけて いる' : '';
      return adv ? `${T}℃・${st}・しお ${r.salt.toFixed(1)} g／みょうばん ${r.alum.toFixed(1)} g とけて いる（いま とける のは しお ${(SALT_CAP * (1 - r.ice)).toFixed(0)} g・みょうばん ${(alumCap(r.T) * (1 - r.ice)).toFixed(1)} g まで）` : `${T}℃・${st}${sol}${al}`;
    }
    if (k === 'thermo') return inst.state.on ? `${Math.round(r.T)}℃` : 'ビーカー に いれて みよう';
    if (k === 'scale') return `${r.g.toFixed(0)} g`;
    if (k === 'heater') return inst.state.heat ? 'ついて いる。タップ で けす' : 'きえて いる。タップ で つける';
    if (k === 'cold') return 'のせた ビーカー を ひやす よ';
    if (isS(k)) return k === 'bag_salt' ? 'すいそう の うえ で はなそう' : 'ビーカー の うえ で はなそう';
    if (isO(k)) { if (!inst.state.in && !(k === 'o_marble' && inst.state.on)) return k === 'o_clay' ? 'すいそう に いれて みよう（タップ で かたち を かえる）' : 'すいそう に いれて みよう'; if (k === 'o_marble' && inst.state.on) return 'ふね に のって いる'; return r.float ? (adv ? `うく（${Math.round(r.f * 100)}% が みず の なか）` : 'うかんで いる！') : (adv ? `しずむ（みず より ${r.f.toFixed(1)} ばい おもい）` : 'しずんだ'); }
    return INST[k] ? INST[k].desc : '';
  };
  sim.update();
  return sim;
}

/* ---------- じょうけん ---------- */
const has = (sess, f) => sess.obs.some(f);
const conditions = {
  fs3: sess => { const kinds = new Set(sess.obs.filter(o => o.t === 'float' || o.t === 'sink').map(o => o.obj)), fl = has(sess, o => o.t === 'float'), sk = has(sess, o => o.t === 'sink'), ok = kinds.size >= 3 && fl && sk; return { done: ok, text: ok ? 'うく もの と しずむ もの が あった！' : `すいそう に いれた もの ${Math.min(3, kinds.size)} / 3` }; },
  clay_float: sess => { const ok = has(sess, o => o.t === 'float' && o.obj === 'o_clay'), sank = has(sess, o => o.t === 'sink' && o.obj === 'o_clay'); return { done: ok, text: ok ? 'ねんど が うかんだ！' : sank ? 'しずんだ…。ねんど を タップ して かたち を かえて みよう' : 'ねんど を すいそう に いれて みよう' }; },
  dissolve: sess => { const ok = has(sess, o => o.t === 'dissolve'); return { done: ok, text: ok ? 'しお が みえなく なった！' : has(sess, o => o.t === 'add') ? 'よく みて いて ね…' : 'スプーン を ビーカー の うえ に もって いって はなそう' }; },
  freeze: sess => { const ok = has(sess, o => o.t === 'freeze'); return { done: ok, text: ok ? 'こおった！' : 'ビーカー を つめたい いた に のせて、おんどけい を みよう' }; },
  boil: sess => { const ok = has(sess, o => o.t === 'boil'); return { done: ok, text: ok ? 'わいた！' : 'コンロ（か ビーカー）を タップ して つけて、おんどけい を みよう' }; },
  egg_float: sess => { const ok = has(sess, o => o.t === 'float' && o.obj === 'o_egg'), T = sess.ws.instances.find(i => i.instrumentId === 'tank'), s = T ? T.state.salt || 0 : 0; return { done: ok, text: ok ? 'たまご が うかんだ！' : s ? `しお ${s} g…まだ しずんで いる` : 'たまご は しずんで いる。どう したら うく かな？' }; },
  crystal: sess => { const ok = has(sess, o => o.t === 'crystal'), hot = has(sess, o => o.t === 'hot_more'); return { done: ok, text: ok ? 'みょうばん の つぶ が でて きた！' : hot ? 'たくさん とけた！ こんど は ひやして みよう' : 'あつい おゆ に みょうばん を たくさん とかそう' }; },
  boat3: sess => {
    const b = sess.ws.instances.find(i => i.instrumentId === 'o_clay'); if (!b || !sess.sim) return { done: false, text: '' };
    const n = sess.ws.instances.filter(m => m.instrumentId === 'o_marble' && m.state.on === b.instanceId).length, r = sess.sim.res(b.instanceId), a = sess.sim.A[b.instanceId], still = a && a.seen;
    if (!b.state.in) return { done: false, text: 'ねんど を ふね に して すいそう に うかべよう' };
    if (!r.float) return { done: false, text: n ? 'しずんで しまった！ のせすぎ かな？' : 'しずんだ…。かたち を かえて みよう' };
    return { done: n >= 3 && !!still, text: n >= 3 ? 'ビーだま 3こ を のせて うかんで いる！' : `ふね に のせた ビーだま ${n} / 3` };
  },
};

/* ---------- はっけん ---------- */
const discoveries = [
  { id: 'w_float', labId: 'water', title: 'みず に うく もの と しずむ もの が ある', instruments: ['tank', 'o_wood', 'o_iron'], missions: [],
    cond: sess => has(sess, o => o.t === 'float') && has(sess, o => o.t === 'sink'), result: sess => { const n = k => ({ o_wood: 'き', o_iron: 'てつ', o_cap: 'ふた', o_stone: 'いし', o_ice: 'こおり', o_egg: 'たまご', o_clay: 'ねんど', o_marble: 'ビーだま' }[k]); const f = [...new Set(sess.obs.filter(o => o.t === 'float').map(o => n(o.obj)))], s = [...new Set(sess.obs.filter(o => o.t === 'sink').map(o => n(o.obj)))]; return [`ういた：${f.join('・')}`, `しずんだ：${s.join('・')}`]; },
    kid: 'みず より かるい もの は ういて、みず より おもい もの は しずむ よ。おなじ おおきさ で くらべた おもさ が だいじ なんだ。', adv: '同じ体積の水より軽い（密度が小さい）物は浮き、重い物は沈む。木 約0.6、鉄 約7.9（水を1としたとき）。' },
  { id: 'w_ice', labId: 'water', title: 'こおり は みず に うく', instruments: ['tank', 'o_ice'], missions: [],
    cond: sess => has(sess, o => o.t === 'float' && o.obj === 'o_ice'), result: () => ['こおり を いれたら、すこし だけ みず の うえ に でて うかんだ'],
    kid: 'こおり は みず が かたまった もの だけど、みず より すこし かるい ので うく よ。うみ の こおりやま も うかんで いる ね。', adv: '水は凍ると体積が約9%増えるので、密度が約0.92になり水に浮く（約9割が水中）。' },
  { id: 'w_clay', labId: 'water', title: 'おなじ ねんど でも ふね の かたち なら うく', instruments: ['tank', 'o_clay'], missions: ['WM03'],
    cond: sess => has(sess, o => o.t === 'float' && o.obj === 'o_clay'), result: () => ['まるめた ねんど は しずんだ けど、ふね の かたち に したら うかんだ'],
    kid: 'ふね の かたち に すると、たくさん の みず を おしのけて、みず が もちあげて くれる ちから（うりょく）が おおきく なる よ。てつ の おおきな ふね が うく のも この しくみ。', adv: '浮力＝押しのけた水の重さ（アルキメデスの原理）。中が空洞の船形にすると押しのける水の体積が増え、浮く。' },
  { id: 'w_egg', labId: 'water', title: 'しおみず だと たまご が うく', instruments: ['tank', 'o_egg', 'bag_salt'], missions: ['WM01'],
    cond: sess => has(sess, o => o.t === 'float' && o.obj === 'o_egg'), result: () => ['みず では しずんだ たまご が、しお を たくさん とかしたら うかんだ'],
    kid: 'しお を とかした みず は、ふつう の みず より おもい。だから たまご を もちあげる ちから が つよく なって うく よ。うみ で からだ が うきやすい のも その ため。', adv: '食塩水は水より密度が大きいので浮力が大きくなる。卵（約1.08）は 密度1.08以上の食塩水で浮く。' },
  { id: 'w_dissolve', labId: 'water', title: 'しお は みず に とけて みえなく なる', instruments: ['beaker', 'spoon_salt'], missions: [],
    cond: sess => has(sess, o => o.t === 'dissolve'), result: () => ['しお を いれて まつ と、つぶ が みえなく なった'],
    kid: 'しお の つぶ は、みず の なか で とても ちいさく ばらばら に なって、め に みえなく なる よ。これ を「とける」と いう よ。', adv: '溶解：食塩は水の中で目に見えない小さな粒（イオン）に分かれて広がる。水溶液は透明で、どこも同じ濃さになる。' },
  { id: 'w_mass', labId: 'water', title: 'とけて みえなく なっても おもさ は かわらない', instruments: ['beaker', 'scale', 'spoon_salt'], missions: [],
    cond: sess => has(sess, o => o.t === 'mass'), result: sess => { const o = sess.obs.find(x => x.t === 'mass'); return [`しお が みえなく なっても、はかり は ${o ? o.g : ''} g の まま だった`]; },
    kid: 'しお は みえなく なった けど、なくなった わけ では ない よ。おもさ が のこって いる から、みず の なか に ちゃんと ある んだ。', adv: '溶かす前と後で全体の質量は変わらない（質量保存）。水溶液の質量＝水の質量＋溶けた物の質量。' },
  { id: 'w_saturate', labId: 'water', title: 'たくさん いれると とけのこる', instruments: ['beaker', 'spoon_salt'], missions: [],
    cond: sess => has(sess, o => o.t === 'saturate'), result: () => ['しお を どんどん いれたら、とけずに そこ に のこった'],
    kid: 'みず に とける りょう には きまり が ある よ。それ より たくさん いれると、とけずに のこる んだ。', adv: '一定量の水に溶ける量には限度がある（飽和）。水 50 mL に食塩は約 18 g。' },
  { id: 'w_hot', labId: 'water', title: 'みょうばん は おゆ に たくさん とける', instruments: ['beaker', 'heater', 'spoon_alum'], missions: ['WM02'],
    cond: sess => has(sess, o => o.t === 'hot_more'), result: () => ['あつい おゆ には、みょうばん が たくさん とけた'],
    kid: 'みょうばん は、おゆ が あつい ほど たくさん とける よ。しお は あまり かわらない の が おもしろい ね。', adv: 'ミョウバンの溶ける量は温度で大きく変わる（20℃で約11 g、60℃で約57 g／水100 g）。食塩はほとんど変わらない。' },
  { id: 'w_crystal', labId: 'water', title: 'ひやすと とけて いた もの が つぶ に なって でて くる', instruments: ['beaker', 'cold', 'spoon_alum'], missions: ['WM02'],
    cond: sess => has(sess, o => o.t === 'crystal'), result: () => ['あつい みょうばん の みず を ひやしたら、つぶ が でて きた'],
    kid: 'ひやすと とけられる りょう が へる ので、とけきれなく なった みょうばん が きらきら の つぶ（けっしょう）に なって でて くる よ。', adv: '再結晶：温度を下げると溶ける量が減り、溶けきれなくなった分が結晶として出てくる。' },
  { id: 'w_freeze0', labId: 'water', title: 'こおる・とける あいだ は 0℃ の まま', instruments: ['beaker', 'thermo', 'cold'], missions: [],
    cond: sess => has(sess, o => o.t === 'flat0'), result: () => ['ひやしても あたためても、こおり と みず が まざって いる あいだ は 0℃ だった'],
    kid: 'みず は 0℃ で こおる よ。こおって いる とちゅう は、ひやしても おんど が 0℃ から さがらない んだ。', adv: '水の凝固点（融点）は 0℃。状態が変わる間は、熱が出入りしても温度が一定になる（潜熱）。' },
  { id: 'w_expand', labId: 'water', title: 'みず は こおる と かさ が ふえる', instruments: ['beaker', 'cold'], missions: [],
    cond: sess => has(sess, o => o.t === 'expand'), result: () => ['こおったら、みず の めん が すこし たかく なった'],
    kid: 'みず は こおる と、ちょっと だけ ふくらむ よ。ジュース を れいとうこ で こおらせる と ふくらむ のは その ため。', adv: '水は凍ると体積が約 1.09 倍になる（多くの物質は固体のほうが小さくなるが、水は例外）。' },
  { id: 'w_boil', labId: 'water', title: 'みず は 100℃ で わく', instruments: ['beaker', 'thermo', 'heater'], missions: [],
    cond: sess => has(sess, o => o.t === 'boil'), result: () => ['あたためつづけたら 100℃ で あわ が でて、それ より あがらなかった'],
    kid: 'みず は 100℃ に なると、なか から ぶくぶく あわ が でて くる。これ が「ふっとう」。あわ の しょうたい は みず が すがた を かえた じょうき だよ。', adv: '水の沸点は 100℃（1気圧）。沸騰中は加えた熱が水を水蒸気にするのに使われ、温度は 100℃ のまま。' },
];

/* ---------- じっけん ---------- */
const tank = (x = 0.31, st = {}) => I('T', 'tank', x, FLOOR, {}, st);
const experiments = [
  { id: 'W01', labId: 'water', title: 'うく かな しずむ かな', icon: '🛁',
    question: 'みず に いれると、どれ が ういて、どれ が しずむ かな？',
    predict: { q: 'き と てつ を みず に いれると？', c: ['き は うき、てつ は しずむ', 'どちらも うく', 'どちらも しずむ'], result: sess => has(sess, o => o.t === 'float' && o.obj === 'o_wood') && has(sess, o => o.t === 'sink' && o.obj === 'o_iron') ? 0 : null },
    setup: () => [tank(), I('a', 'o_wood', 0.03, FLOOR - 0.012), I('b', 'o_iron', 0.072, FLOOR - 0.01), I('c', 'o_cap', 0.105, FLOOR - 0.007), I('d', 'o_stone', 0.138, FLOOR - 0.011), I('e', 'o_ice', 0.17, FLOOR - 0.013)], locked: ['T'], palette: [], goal: 'fs3',
    guide: 'ゆか の もの を ドラッグ して、すいそう に いれて みよう。',
    hints: ['すいそう の うえ まで もって いって、てを はなそう。', 'き と てつ、どっち が うく かな？', 'こおり も いれて みよう。'],
    explain: { kid: 'き や ふた や こおり は ういて、てつ や いし は しずんだ ね。みず より かるい もの は うく んだ。', adv: '密度（同じ体積あたりの重さ）が水より小さい物は浮き、大きい物は沈む。' },
    check: { q: 'みず に うく のは どんな もの？', c: ['みず より かるい もの', 'おおきい もの', 'いろ が しろい もの'], a: 0 },
    discoveryIds: ['w_float', 'w_ice'], rewardStars: 2 },
  { id: 'W02', labId: 'water', title: 'ねんど を うかべよう', icon: '⛵',
    question: 'しずむ ねんど を、うかべる こと は できる かな？',
    predict: { q: 'ねんど を ふね の かたち に すると？', c: ['うく', 'しずむ', 'とける'], result: sess => has(sess, o => o.t === 'float' && o.obj === 'o_clay') ? 0 : null },
    setup: () => [tank(), I('c', 'o_clay', 0.09, FLOOR - 0.014)], locked: ['T'], palette: [], goal: 'clay_float',
    guide: 'ねんど を すいそう に いれて みよう。しずんだら、ねんど を タップ して かたち を かえよう。',
    hints: ['まるい ねんど は しずむ ね。', 'ねんど を タップ すると ふね の かたち に なる よ。', 'ふね に して から、もう いちど すいそう に いれよう。'],
    explain: { kid: 'まるい ねんど は しずんだ けど、ふね の かたち に したら うかんだ ね。おなじ おもさ でも、かたち で かわる んだ。', adv: '船形にすると押しのける水の体積が大きくなり、浮力（押しのけた水の重さ）が重さより大きくなる。' },
    check: { q: 'ねんど が ういた のは どうして？', c: ['ふね の かたち で みず を たくさん おしのけた から', 'ねんど が かるく なった から', 'みず が へった から'], a: 0 },
    discoveryIds: ['w_clay'], rewardStars: 2, next: 'WM03' },
  { id: 'W03', labId: 'water', title: 'しお を とかそう', icon: '🧂',
    question: 'みず に しお を いれると、どう なる かな？',
    predict: { q: 'しお を みず に いれて まつと？', c: ['みえなく なる', 'そこ に たまった まま', 'みず が しろく なる'], result: sess => has(sess, o => o.t === 'dissolve') ? 0 : null },
    setup: () => [I('S', 'scale', 0.17, FLOOR), I('b', 'beaker', 0.17, FLOOR - 0.018, { start: 0 }, { on: 'S' }), I('sp', 'spoon_salt', 0.35, FLOOR - 0.008)], locked: ['S'], palette: [], goal: 'dissolve',
    guide: 'しお の スプーン を ビーカー の うえ に もって いって はなそう。はかり の かず も みて ね。',
    hints: ['スプーン を ドラッグ して、ビーカー の うえ で はなそう。', 'すこし まつ と…？', 'もっと たくさん いれると どう なる かな？'],
    explain: { kid: 'しお は みず に とけて みえなく なった ね。でも はかり の おもさ は かわらない。しお は みず の なか に ちゃんと ある んだ。', adv: '溶けた食塩は目に見えない粒になって水全体に広がる。全体の質量は保存される。' },
    check: { q: 'みえなく なった しお は どこ に ある？', c: ['みず の なか に とけて いる', 'きえて なくなった', 'そら に とんで いった'], a: 0 },
    discoveryIds: ['w_dissolve', 'w_mass', 'w_saturate'], rewardStars: 2, next: 'WM02' },
  { id: 'W04', labId: 'water', title: 'みず を こおらせよう', icon: '🧊',
    question: 'みず を ひやすと、なん ℃ で こおる かな？',
    predict: { q: 'みず が こおる と、かさ は？', c: ['すこし ふえる', 'へる', 'かわらない'], result: sess => has(sess, o => o.t === 'expand') ? 0 : null },
    setup: () => [I('C', 'cold', 0.31, FLOOR), I('b', 'beaker', 0.12, FLOOR, { start: 0 }), I('t', 'thermo', 0.138, FLOOR - 0.051, {}, { on: 'b' })], locked: ['C'], palette: [], goal: 'freeze',
    guide: 'ビーカー を つめたい いた の うえ に のせよう。おんどけい を よく みて ね。',
    hints: ['ビーカー を ドラッグ して、あおい いた の うえ で はなそう。', '0℃ の ところ で なにか おきる よ。', 'こおったら、みず の めん の たかさ を くらべて みよう。'],
    explain: { kid: 'みず は 0℃ で こおった ね。こおって いる あいだ は 0℃ の まま。こおったら すこし ふくらんだ よ。', adv: '凝固点 0℃。凝固中は温度一定（潜熱）。氷は水より体積が約 9% 大きい。' },
    check: { q: 'みず が こおる おんど は？', c: ['0℃', '100℃', '50℃'], a: 0 },
    discoveryIds: ['w_freeze0', 'w_expand'], rewardStars: 2 },
  { id: 'W05', labId: 'water', title: 'みず を わかそう', icon: '♨️',
    question: 'みず を あたためつづける と、どう なる かな？',
    predict: { q: 'みず を あたためつづける と、おんど は？', c: ['100℃ で とまって わく', 'どこまでも あがる', '50℃ で とまる'], result: sess => has(sess, o => o.t === 'boil') ? 0 : null },
    setup: () => [I('H', 'heater', 0.22, FLOOR), I('b', 'beaker', 0.22, FLOOR - 0.018, { start: 0 }, { on: 'H' }), I('t', 'thermo', 0.238, FLOOR - 0.069, {}, { on: 'b' })], locked: ['H'], palette: [], goal: 'boil',
    guide: 'コンロ の ボタン か ビーカー を タップ して つけよう。おんどけい と ビーカー の なか を よく みて ね。',
    hints: ['コンロ の ボタン を タップ しよう。', 'おんど が どこ まで あがる か みて いよう。'],
    explain: { kid: 'みず は 100℃ で ぶくぶく わいた ね。わいて いる あいだ は、あたためても 100℃ より あがらない よ。', adv: '沸点 100℃。沸騰中は加えた熱が水蒸気をつくるのに使われ、温度は一定。' },
    check: { q: 'みず が わく おんど は？', c: ['100℃', '0℃', '30℃'], a: 0 },
    discoveryIds: ['w_boil'], rewardStars: 2 },
];

/* ---------- けんきゅう ミッション ---------- */
const missions = [
  { id: 'WM01', labId: 'water', title: 'たまご を うかせよう', icon: '🥚', aim: 'しずんで いる たまご を うかせよう', rule: 'すいそう と たまご は さわれない',
    description: 'すいそう の たまご が しずんで いる。たまご に さわらずに うかせる には…？',
    setup: () => [tank(), I('e', 'o_egg', 0.31, FLOOR - 0.02, {}, { in: 'T' }), I('bag', 'bag_salt', 0.08, FLOOR - 0.023)], locked: ['T', 'e'], palette: [], goal: 'egg_float',
    hints: ['しお の ふくろ を すいそう の うえ で はなそう。', 'しお は なんかい でも いれられる よ。', 'しお を 300 g くらい とかすと…？'],
    explain: { kid: 'しお を たくさん とかしたら、たまご が うかんだ ね！ しおみず は ふつう の みず より もちあげる ちから が つよい んだ。', adv: '食塩水の密度が卵の密度（約1.08）を超えると卵は浮く。' }, rewardStars: 3 },
  { id: 'WM02', labId: 'water', title: 'みょうばん の つぶ を とりだそう', icon: '💎', aim: 'とけた みょうばん を つぶ に して とりだそう', rule: 'コンロ と つめたい いた は うごかせない',
    description: 'おゆ に みょうばん を たくさん とかして から ひやすと…？ きらきら の つぶ を つくろう！',
    setup: () => [I('H', 'heater', 0.12, FLOOR, {}, { heat: true }), I('b', 'beaker', 0.12, FLOOR - 0.018, { start: 1 }, { on: 'H' }), I('t', 'thermo', 0.138, FLOOR - 0.069, {}, { on: 'b' }), I('sp', 'spoon_alum', 0.25, FLOOR - 0.008), I('C', 'cold', 0.36, FLOOR)], locked: ['H', 'C'], palette: [], goal: 'crystal',
    hints: ['みょうばん を あつい おゆ に 3ばい いじょう いれよう。', 'ぜんぶ とけたら、ビーカー を つめたい いた に うつそう。', 'ひやすと とける りょう が へる よ。'],
    explain: { kid: 'あつい おゆ に たくさん とけた みょうばん が、ひやしたら つぶ に なって でて きた ね！', adv: '温度による溶解度の差を使って結晶を取り出す（再結晶）。' }, rewardStars: 3 },
  { id: 'WM03', labId: 'water', title: 'ふね で ビーだま を はこぼう', icon: '🚢', aim: 'ねんど の ふね に ビーだま を 3こ のせて うかべよう', rule: 'すいそう は うごかせない',
    description: 'ねんど で ふね を つくって すいそう に うかべ、ビーだま を 3こ のせよう。しずめない ように ね！',
    setup: () => [tank(), I('c', 'o_clay', 0.06, FLOOR - 0.014), I('m1', 'o_marble', 0.1, FLOOR - 0.006), I('m2', 'o_marble', 0.12, FLOOR - 0.006), I('m3', 'o_marble', 0.14, FLOOR - 0.006), I('m4', 'o_marble', 0.16, FLOOR - 0.006)], locked: ['T'], palette: ['o_marble'], goal: 'boat3',
    hints: ['ねんど を タップ して ふね の かたち に しよう。', 'ふね を すいそう に うかべて から、ビーだま を ふね の うえ で はなそう。', 'のせすぎ る と しずむ よ。'],
    explain: { kid: 'ふね の かたち なら、ビーだま を のせても うかんで いられた ね。のせすぎる と しずむ のも ためして みた？', adv: '船形の粘土は 50 mL の水を押しのけられるので、粘土 20.7 g ＋ 荷物 で 50 g まで浮く（ビー玉5個まで）。' }, rewardStars: 3 },
];

/* ---------- かんさつ ひょう ---------- */
const NAME = { o_wood: 'き', o_iron: 'てつ', o_cap: 'ふた', o_stone: 'いし', o_ice: 'こおり', o_egg: 'たまご', o_clay: 'ねんど', o_marble: 'ビーだま' };
function observeHTML(sess) {
  if (!sess.def || (sess.def.id !== 'W01' && sess.def.id !== 'W02')) return '';
  const m = new Map(); for (const o of sess.obs) if (o.t === 'float' || o.t === 'sink') m.set(o.obj + (o.boat ? 'b' : ''), o);
  return m.size ? `<div class="obsgrid">${[...m.values()].map(o => `<span class="yes"><em>${NAME[o.obj]}${o.boat ? '（ふね）' : ''}</em><b>${o.t === 'float' ? 'うく' : 'しずむ'}</b></span>`).join('')}</div>` : '';
}

export default {
  id: 'water', name: 'みず と おんど の けんきゅうしつ', short: 'みず', color: '#3a9ad8', bg: '#e0f2ff', desk: DESK, deskStyle: 'side',
  instruments: INST, palette: ['tank', 'beaker', 'heater', 'cold', 'scale', 'thermo', 'spoon_salt', 'spoon_alum', 'bag_salt', 'o_wood', 'o_iron', 'o_cap', 'o_stone', 'o_ice', 'o_egg', 'o_clay', 'o_marble'], experiments, missions, discoveries, conditions, createSim, observeHTML,
};
