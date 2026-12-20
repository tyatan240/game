/* からくり の けんきゅうしつ：てこ・はぐるま・かっしゃ・さか（まさつ）・ふりこ。
   よこ から みた つくえ。けっか は かわった とき に けいさん し（てこ の つりあい・はぐるま の かいてん・かっしゃ の ちから）、
   うごき（かたむく・まわる・ころがる・ゆれる）は tick で アニメーション する。 */
import { INSTRUMENTS, INST, DESK, FLOOR, CEIL, PEG, BEAM_T, FULC_H, WEIGHT, GEAR_N, gearR, RAMP_L, BALL_R, MAT_W, PULL, HOOK, MATS, WOOD_MU, pendL } from './instruments.js';
import { G } from '../../core/materials.js';

const I = (id, instrumentId, x, y, parameters = {}, state = {}) => ({ instanceId: id, instrumentId, position: { x, y }, rotation: 0, parameters, state });
const DEG = Math.PI / 180;
const TILT = 10 * DEG, W0 = Math.PI * 2 / 3, TS = 0.6, AMP = 20 * DEG;   // てこ の かたむき・ハンドル の はやさ（3びょう で 1かいてん）・ころがり の じかん の ゆっくり さ・ふりこ の ふれはば
const isW = id => !!WEIGHT[id], isG = id => !!GEAR_N[id];
const KX = (FLOOR - FULC_H / 1000);   // てこ の ささえ の たかさ（ぼう の まんなか の y）
const HALF = RAMP_L / 2000;

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const sim = { realtime: false, live: true, A: {}, G: { w: {}, jam: new Set(), mesh: [] } };
  const A = sim.A;
  const list = () => sess.ws.instances;
  const byId = id => list().find(i => i.instanceId === id) || null;
  const an = id => A[id] || (A[id] = {});
  const units = w => WEIGHT[w.instrumentId].k;
  const commit = () => { if (sess.wsObj) sess.wsObj.commit(); };
  const changed = why => { if (sess.wsObj) sess.wsObj.changed(why); else sim.update(why); };

  /* ----- てこ ----- */
  const onLever = L => list().filter(w => isW(w.instrumentId) && w.state.on && w.state.on.to === L.instanceId && Number.isFinite(w.state.on.k));
  function leverInfo(L) {
    const ws = onLever(L); let tau = 0, mL = 0, mR = 0, nL = 0, nR = 0;
    for (const w of ws) { const k = w.state.on.k, u = units(w); tau += k * u; if (k < 0) { mL += u; nL++; } else { mR += u; nR++; } }
    return { ws, tau, mL, mR, nL, nR, tL: ws.filter(w => w.state.on.k < 0).reduce((s, w) => s - w.state.on.k * units(w), 0), tR: ws.filter(w => w.state.on.k > 0).reduce((s, w) => s + w.state.on.k * units(w), 0) };
  }
  // おもり の やすむ ばしょ（てこ が たいら の とき）と、いま みえる ばしょ
  function weightLocal(w, L) {
    const k = w.state.on.k, same = onLever(L).filter(x => x.state.on.k === k); let below = 0;
    for (const x of same) { if (x === w) break; below += WEIGHT[x.instrumentId].h; }
    return { x: k * PEG, y: -(BEAM_T / 2 + below + WEIGHT[w.instrumentId].h / 2) / 1000 };
  }
  /* ----- かっしゃ ----- */
  const onRig = P => list().find(w => isW(w.instrumentId) && w.state.on && w.state.on.to === P.instanceId && w.state.on.k == null) || null;
  const hookAt = (P, lift = 0) => { const h = HOOK[P.parameters.type || 0]; return { x: P.position.x + h.x / 1000, y: P.position.y + h.y / 1000 - lift }; };
  const rigF = P => { const w = onRig(P); return w ? units(w) / ((P.parameters.type || 0) ? 2 : 1) : 0; };
  /* ----- さか ----- */
  const ramps = () => list().filter(i => i.instrumentId === 'ramp');
  const rampH = R => (R.parameters.h || 100) / 1000;
  const rampOf = x => ramps().find(R => x >= R.position.x - HALF && x <= R.position.x + HALF) || null;
  // ボール が さか に のって いる とき の まんなか（ボール の x から）
  function onRamp(R, x) {
    const h = rampH(R), al = Math.atan2(h, RAMP_L / 1000), r = BALL_R / 1000;
    const xc = Math.max(R.position.x - HALF, Math.min(R.position.x + HALF, x - r * Math.sin(al)));
    const ys = R.position.y - h * (R.position.x + HALF - xc) / (RAMP_L / 1000);
    return { x: xc + r * Math.sin(al), y: ys - r * Math.cos(al), al, xc };
  }
  const muAt = x => { for (const m of list()) if (m.instrumentId === 'mat' && Math.abs(x - m.position.x) <= MAT_W / 2000 && m.position.y > FLOOR - 0.02) return MATS[m.parameters.kind || 0] ? (m.parameters.kind || 0) : 0; return -1; };
  const muOf = k => k < 0 ? WOOD_MU : MATS[k].mu;

  /* ----- おいた とき：おちる・くっつく ----- */
  function settle() {
    for (const w of list()) {
      if (!isW(w.instrumentId) || !w.state.on) continue;
      const T = byId(w.state.on.to);
      if (!T || (T.instrumentId === 'lever' && !(Math.abs(w.state.on.k) >= 1 && Math.abs(w.state.on.k) <= 5)) || (T.instrumentId !== 'lever' && T.instrumentId !== 'pulley')) { w.state.on = null; w.position.y = FLOOR - WEIGHT[w.instrumentId].h / 2000; continue; }
      if (T.instrumentId === 'lever') { const l = weightLocal(w, T); w.position.x = T.position.x + l.x; w.position.y = T.position.y + l.y; }
      else { const h = hookAt(T); w.position.x = h.x; w.position.y = h.y + WEIGHT[w.instrumentId].h / 2000; }
    }
    for (const b of list()) if (b.instrumentId === 'ball' && b.state.ramp && !(A[b.instanceId] && A[b.instanceId].roll)) {
      const R = byId(b.state.ramp); if (!R || Math.abs(b.position.x - R.position.x) > HALF + 0.02) { b.state.ramp = null; continue; }
      const p = onRamp(R, b.position.x); b.position.x = p.x; b.position.y = p.y;
    }
  }
  sim.drop = inst => {
    const id = inst.instrumentId, x = inst.position.x, y = inst.position.y;
    if (isW(id)) {
      inst.state.on = null; const H = WEIGHT[id].h / 1000;
      for (const L of list().filter(i => i.instrumentId === 'lever')) {
        const k = Math.round((x - L.position.x) / PEG);
        if (Math.abs(k) >= 1 && Math.abs(k) <= 5 && Math.abs(x - (L.position.x + k * PEG)) <= 0.024 && y > L.position.y - 0.17 && y < L.position.y + 0.03) { inst.state.on = { to: L.instanceId, k }; break; }
      }
      if (!inst.state.on) for (const P of list().filter(i => i.instrumentId === 'pulley')) {
        const h = hookAt(P, (A[P.instanceId] && A[P.instanceId].lift) || 0);
        if (!onRig(P) && Math.hypot(x - h.x, y - H / 2 - h.y) < 0.045) { inst.state.on = { to: P.instanceId }; if (A[P.instanceId]) A[P.instanceId].f = A[P.instanceId].target = 0; break; }
      }
      if (!inst.state.on) inst.position.y = FLOOR - H / 2;
    } else if (id === 'ball') {
      inst.state.ramp = null; const R = rampOf(x);
      if (R && y < FLOOR - BALL_R / 1000 - 0.004) { const p = onRamp(R, x); inst.position.x = p.x; inst.position.y = p.y; inst.state.ramp = R.instanceId; sim.update('drop'); startRoll(inst, false); return; }
      inst.position.y = FLOOR - BALL_R / 1000;
    } else if (id === 'lever') inst.position.y = KX;
    else if (id === 'ramp') inst.position.y = FLOOR;
    else if (id === 'mat') inst.position.y = FLOOR - 0.004;
    else if (id === 'goal') inst.position.y = FLOOR;
    else if (id === 'pulley' || id === 'pendulum') inst.position.y = CEIL;
    else if (isG(id)) {   // ちかく の はぐるま に かみあう ように くっつける
      let best = null; const r = gearR(id);
      for (const g of list()) { if (g === inst || !isG(g.instrumentId)) continue; const d = Math.hypot(x - g.position.x, y - g.position.y), want = r + gearR(g.instrumentId), e = Math.abs(d - want); if (e < 0.02 && (!best || e < best.e)) best = { g, d, want, e }; }
      if (best && best.d > 1e-6) { const k = best.want / best.d; inst.position.x = best.g.position.x + (x - best.g.position.x) * k; inst.position.y = best.g.position.y + (y - best.g.position.y) * k; }
    }
    sim.update('drop');
  };
  sim.dragTo = (inst, x, y) => {
    if (isW(inst.instrumentId)) inst.state.on = null;
    if (inst.instrumentId === 'ball') { inst.state.ramp = null; if (A[inst.instanceId]) A[inst.instanceId].roll = null; }
    inst.position.x = x; inst.position.y = y; sim.update('move');
  };

  /* ----- ころがる ----- */
  function startRoll(b, undoable = true) {
    const R = b.state.ramp && byId(b.state.ramp); if (!R) return false;
    if (undoable) commit();
    const p = onRamp(R, b.position.x);
    an(b.instanceId).roll = { ph: 'ramp', R: R.instanceId, xc: p.xc, v: 0, x: p.x, y: p.y, y0: p.y, x0: null, d: { wood: 0, carpet: 0, ice: 0 }, wall: false, spin: (A[b.instanceId] && A[b.instanceId].spin) || 0 };
    b.state.ramp = null;
    return true;
  }
  function stepRoll(b, ro, dt) {
    const r = BALL_R / 1000;
    if (ro.ph === 'ramp') {
      const R = byId(ro.R); if (!R) { ro.ph = 'floor'; ro.x0 = ro.x; return; }
      const h = rampH(R), al = Math.atan2(h, RAMP_L / 1000), a = 5 / 7 * G * Math.sin(al);
      ro.v += a * dt; const ds = ro.v * dt; ro.xc += ds * Math.cos(al); ro.spin += ds / r;
      if (ro.xc >= R.position.x + HALF) { ro.ph = 'floor'; ro.x = R.position.x + HALF + r * Math.sin(al); ro.y = FLOOR - r; ro.x0 = ro.x; return; }
      const p = onRamp(R, ro.xc + r * Math.sin(al)); ro.x = p.x; ro.y = p.y;
      return;
    }
    const k = muAt(ro.x), dec = muOf(k) * G;
    const nv = ro.v - dec * dt, v = Math.max(0, nv), ds = (ro.v + v) / 2 * dt;
    let nx = ro.x + ds; const lim = DESK.w - r - 0.002;
    const block = ramps().filter(R => R.position.x - HALF > ro.x + 1e-4).map(R => R.position.x - HALF - r).sort((a, b) => a - b)[0];
    const stopAt = Math.min(lim, block ?? Infinity);
    ro.d[k < 0 ? 'wood' : k === 0 ? 'carpet' : 'ice'] += Math.min(ds, Math.max(0, stopAt - ro.x));
    if (nx >= stopAt) { nx = stopAt; ro.wall = true; ro.v = 0; } else ro.v = v;
    ro.spin += (nx - ro.x) / r; ro.x = nx; ro.y = FLOOR - r;
  }
  function endRoll(b, ro) {
    A[b.instanceId].roll = null; A[b.instanceId].spin = ro.spin;
    const h = Math.max(0, (FLOOR - BALL_R / 1000) - ro.y0), dist = ro.x - ro.x0, tot = ro.d.wood + ro.d.carpet + ro.d.ice || 1;
    const surf = ro.d.carpet / tot >= 0.3 ? 'carpet' : ro.d.ice / tot >= 0.5 ? 'ice' : 'wood';
    sim.lastRoll = { id: b.instanceId, h, d: dist, wall: ro.wall, surf, x: ro.x };
    b.position.x = ro.x; b.position.y = ro.y;
    sess.emit({ t: 'roll', h, d: dist, wall: ro.wall, surf, carpet: ro.d.carpet > 0.005, key: `roll_${Math.round(h * 100)}_${surf}_${ro.wall ? 1 : 0}_${Math.round(dist * 100)}` });
    changed('move');
  }

  /* ----- はぐるま ----- */
  function gears() {
    const gs = list().filter(i => isG(i.instrumentId)), w = {}, jam = new Set(), mesh = [], adj = new Map(gs.map(g => [g.instanceId, []]));
    for (let i = 0; i < gs.length; i++) for (let j = i + 1; j < gs.length; j++) {
      const a = gs[i], b = gs[j], d = Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y), want = gearR(a.instrumentId) + gearR(b.instrumentId);
      if (Math.abs(d - want) <= 0.004) { mesh.push([a, b]); adj.get(a.instanceId).push(b); adj.get(b.instanceId).push(a); }
      else if (d < want - 0.004) { jam.add(a.instanceId); jam.add(b.instanceId); adj.get(a.instanceId).push(b); adj.get(b.instanceId).push(a); }
    }
    const comp = new Map(); let cn = 0;
    for (const g of gs) { if (comp.has(g.instanceId)) continue; const q = [g]; comp.set(g.instanceId, cn); while (q.length) { const x = q.pop(); for (const y of adj.get(x.instanceId)) if (!comp.has(y.instanceId)) { comp.set(y.instanceId, cn); q.push(y); } } cn++; }
    const isMesh = (a, b) => mesh.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    const badComp = new Set([...jam].map(id => comp.get(id)));
    for (const g of gs) if (g.instrumentId === 'handle' && !g.state.off && !(g.instanceId in w)) {
      w[g.instanceId] = W0; const q = [g];
      while (q.length) {
        const x = q.shift();
        for (const y of adj.get(x.instanceId)) {
          if (!isMesh(x, y)) continue;
          const v = -w[x.instanceId] * GEAR_N[x.instrumentId] / GEAR_N[y.instrumentId];
          if (y.instanceId in w) { if (Math.abs(w[y.instanceId] - v) > 1e-6) badComp.add(comp.get(y.instanceId)); continue; }
          w[y.instanceId] = v; q.push(y);
        }
      }
    }
    for (const g of gs) { if (badComp.has(comp.get(g.instanceId)) && g.instanceId in w) jam.add(g.instanceId); }
    for (const g of gs) if (badComp.has(comp.get(g.instanceId))) { if (g.instanceId in w) jam.add(g.instanceId); delete w[g.instanceId]; }
    // は の いち を そろえる（かみあって みえる ように）
    const seen = new Set();
    for (const g of gs) {
      if (seen.has(g.instanceId)) continue; seen.add(g.instanceId); const q = [g];
      while (q.length) {
        const x = q.shift(), ax = an(x.instanceId).angle || 0, nx = GEAR_N[x.instrumentId];
        for (const y of adj.get(x.instanceId)) {
          if (seen.has(y.instanceId) || !isMesh(x, y)) continue; seen.add(y.instanceId);
          const phi = Math.atan2(y.position.y - x.position.y, y.position.x - x.position.x), ny = GEAR_N[y.instrumentId];
          const ui = nx * (phi - ax) / (Math.PI * 2);
          an(y.instanceId).angle = phi + Math.PI - Math.PI * 2 * (0.5 - (ui - Math.floor(ui))) / ny;
          q.push(y);
        }
      }
    }
    return { w, jam, mesh, gs, comp };
  }

  /* ----- まいかい の けいさん ----- */
  sim.update = () => {
    settle();
    const Gr = sim.G = gears();
    // てこ：めあて の かたむき
    for (const L of list().filter(i => i.instrumentId === 'lever')) { const li = leverInfo(L), a = an(L.instanceId); a.target = Math.sign(li.tau) * TILT; a.info = li; a.sig = null; }
    // かっしゃ：しゅるい が かわったら もどす
    for (const P of list().filter(i => i.instrumentId === 'pulley')) { const a = an(P.instanceId), t = P.parameters.type || 0; if (a.type !== t) { a.f = a.target = 0; a.type = t; a.done = false; } }
    // ふりこ：ながさ・おもさ が かわったら はじめ から
    for (const P of list().filter(i => i.instrumentId === 'pendulum')) { const a = an(P.instanceId), sg = `${P.parameters.len || 250}|${P.parameters.n || 1}`; if (a.sg !== sg) { a.sg = sg; a.t = 0; a.n = 0; a.T = null; } }
    // はぐるま の かんさつ
    const drivers = Gr.gs.filter(g => g.instrumentId === 'handle' && !g.state.off);
    for (const g of Gr.gs) {
      const v = Gr.w[g.instanceId]; if (!v || drivers.includes(g)) continue;
      sess.emit({ t: 'gear_turn', key: 'gear_turn' });
      if (v < 0) sess.emit({ t: 'gear_opp', key: 'gear_opp' }); else sess.emit({ t: 'gear_same', key: 'gear_same' });
      if (Math.abs(v) > W0 * 1.2) sess.emit({ t: 'gear_fast', key: 'gear_fast' });
      if (Math.abs(v) < W0 * 0.8) sess.emit({ t: 'gear_slow', key: 'gear_slow' });
    }
    if (drivers.some(g => Gr.jam.has(g.instanceId))) sess.emit({ t: 'gear_jam', key: 'gear_jam' });
  };
  sim.reset = () => { for (const k in A) { if (A[k].roll) A[k].roll = null; } sim.update(); };

  /* ----- うごき ----- */
  sim.tick = dt => {
    while (dt > 1e-6) {
      const h = Math.min(dt, 1 / 60); dt -= h;
      for (const L of list().filter(i => i.instrumentId === 'lever')) {
        const a = an(L.instanceId), t = a.target || 0; a.tilt = a.tilt || 0;
        a.tilt += (t - a.tilt) * Math.min(1, h * 7); if (Math.abs(t - a.tilt) < 0.002) a.tilt = t;
        if (a.tilt === t && a.info && a.sig == null) { a.sig = 1; leverObs(a.info); }
      }
      for (const g of list()) if (isG(g.instrumentId)) { const v = sim.G.w[g.instanceId]; if (v) an(g.instanceId).angle = ((an(g.instanceId).angle || 0) + v * h) % (Math.PI * 200); }
      for (const P of list().filter(i => i.instrumentId === 'pulley')) {
        const a = an(P.instanceId), tg = a.target || 0; a.f = a.f || 0;
        a.f += Math.sign(tg - a.f) * Math.min(Math.abs(tg - a.f), h / 1.2);
        a.lift = a.f * ((P.parameters.type || 0) ? PULL / 2 : PULL);
        if (a.f >= 1 && !a.done) { a.done = true; const w = onRig(P); if (w) { const tp = P.parameters.type || 0; sess.emit({ t: 'pull', type: tp, n: units(w), F: rigF(P), key: `pull_${tp}_${units(w)}` }); } }
        if (a.f <= 0) a.done = false;
      }
      for (const b of list()) if (b.instrumentId === 'ball') { const ro = A[b.instanceId] && A[b.instanceId].roll; if (!ro) continue; let s = h * TS; while (s > 1e-7) { const q = Math.min(s, 1 / 480); s -= q; stepRoll(b, ro, q); if (ro.ph === 'floor' && ro.v <= 0) { endRoll(b, ro); break; } } }
      for (const P of list().filter(i => i.instrumentId === 'pendulum')) {
        const a = an(P.instanceId); if (!a.on) { a.theta = 0; continue; }
        const T = 2 * Math.PI * Math.sqrt(pendL(P) / G); a.t = (a.t || 0) + h; a.theta = AMP * Math.cos(2 * Math.PI * a.t / T); a.amp = AMP;
        const n = Math.floor(a.t / T); if (n > (a.n || 0)) { a.n = n; a.T = T; if (n >= 2) sess.emit({ t: 'swing', L: P.parameters.len || 250, n: P.parameters.n || 1, T, key: `swing_${P.parameters.len || 250}_${P.parameters.n || 1}` }); }
      }
    }
  };
  function leverObs(li) {
    if (!li.ws.length) return;
    if (li.tau === 0 && li.nL && li.nR) { sess.emit({ t: 'lever_bal', key: 'lever_bal' }); if (li.mL !== li.mR) sess.emit({ t: 'lever_bal2', mL: li.mL, mR: li.mR, key: `lever_bal2` }); }
    if (li.tau !== 0) {
      sess.emit({ t: 'lever_tilt', key: 'lever_tilt' });
      const heavy = li.tau > 0 ? li.mR : li.mL, light = li.tau > 0 ? li.mL : li.mR;
      if (heavy < light) sess.emit({ t: 'lever_lift', key: 'lever_lift' });
    }
  }
  sim.lever = id => { const L = byId(id); if (!L) return null; const a = an(id); return { ...leverInfo(L), tilt: a.tilt || 0, settled: (a.tilt || 0) === (a.target || 0) }; };

  /* ----- タップ ----- */
  sim.onTap = inst => {
    const id = inst.instrumentId, a = an(inst.instanceId);
    if (id === 'handle') { commit(); inst.state.off = !inst.state.off; changed('state'); return true; }
    if (id === 'pulley') { a.target = a.target ? 0 : 1; return true; }
    if (id === 'pendulum') { a.on = !a.on; a.t = 0; a.n = 0; a.T = null; return true; }
    if (id === 'ball') {
      if (a.roll) return false;
      if (inst.state.ramp) return startRoll(inst);
      const R = ramps()[0]; if (!R) return false;   // ゆか の ボール：さか の うえ に もどす
      commit(); const p = onRamp(R, R.position.x - HALF + 0.03); inst.position.x = p.x; inst.position.y = p.y; inst.state.ramp = R.instanceId; changed('move'); return true;
    }
    if (isW(id) && inst.state.on) { const T = byId(inst.state.on.to); if (T && T.instrumentId === 'pulley') return sim.onTap(T); }
    return false;
  };

  /* ----- みえる ばしょ ----- */
  sim.pose = inst => {
    const id = inst.instrumentId;
    if (id === 'lever') return { x: inst.position.x, y: inst.position.y, a: (A[inst.instanceId] && A[inst.instanceId].tilt) || 0 };
    if (isW(id) && inst.state.on) {
      const T = byId(inst.state.on.to); if (!T) return null;
      if (T.instrumentId === 'lever') { const t = (A[T.instanceId] && A[T.instanceId].tilt) || 0, l = weightLocal(inst, T), c = Math.cos(t), s = Math.sin(t); return { x: T.position.x + l.x * c - l.y * s, y: T.position.y + l.x * s + l.y * c, a: t }; }
      if (T.instrumentId === 'pulley') { const h = hookAt(T, (A[T.instanceId] && A[T.instanceId].lift) || 0); return { x: h.x, y: h.y + WEIGHT[id].h / 2000, a: 0 }; }
    }
    if (id === 'ball') { const ro = A[inst.instanceId] && A[inst.instanceId].roll; if (ro) return { x: ro.x, y: ro.y, a: 0 }; }
    return null;
  };
  sim.res = id => {
    const i = byId(id), a = A[id] || {}; if (!i) return {};
    const k = i.instrumentId;
    if (k === 'lever') return { tilt: a.tilt || 0 };
    if (isG(k)) return { angle: a.angle || 0, w: sim.G.w[id] || 0, jam: sim.G.jam.has(id) };
    if (k === 'pulley') return { lift: a.lift || 0, pull: (a.f || 0) * PULL, F: rigF(i) };
    if (k === 'ball') return { spin: a.roll ? a.roll.spin : a.spin || 0, rolling: !!a.roll };
    if (k === 'pendulum') return { theta: a.theta || 0, on: !!a.on, amp: AMP, T: a.T, n: a.n || 0 };
    return {};
  };
  sim.rolling = () => list().some(b => b.instrumentId === 'ball' && A[b.instanceId] && A[b.instanceId].roll);

  /* ----- え（ゆか・てんじょう） ----- */
  sim.drawUnder = (ctx, V) => {
    const p0 = V.toPx(0, 0), p1 = V.toPx(DESK.w, DESK.h), f = V.toPx(0, FLOOR), c = V.toPx(0, CEIL);
    ctx.save();
    ctx.fillStyle = '#c8955a'; ctx.fillRect(p0.x, f.y, p1.x - p0.x, p1.y - f.y);
    ctx.strokeStyle = 'rgba(122,84,48,.5)'; ctx.lineWidth = 1; for (let x = 0; x < DESK.w; x += 0.06) { const q = V.toPx(x, FLOOR); ctx.beginPath(); ctx.moveTo(q.x, f.y); ctx.lineTo(q.x, p1.y); ctx.stroke(); }
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(p0.x, p0.y, p1.x - p0.x, c.y - p0.y);
    ctx.restore();
  };
  sim.drawOver = (ctx, V, opt) => {
    if (!opt.adv) return;
    for (const L of list().filter(i => i.instrumentId === 'lever')) {
      const li = leverInfo(L), p = V.toPx(L.position.x, L.position.y + 0.075);
      ctx.save(); ctx.font = '800 13px "M PLUS Rounded 1c",system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#4f6478';
      ctx.fillText(`ひだり ${li.tL}　${li.tau === 0 ? '＝' : li.tau > 0 ? '＜' : '＞'}　みぎ ${li.tR}`, p.x, p.y); ctx.restore();
    }
  };

  /* ----- インスペクタ ----- */
  sim.info = (inst, adv) => {
    const k = inst.instrumentId, r = sim.res(inst.instanceId);
    if (k === 'lever') { const li = leverInfo(inst); if (!li.ws.length) return 'あな の うえ に おもり を のせて みよう'; const s = li.tau === 0 ? (li.nL && li.nR ? 'つりあって いる！' : 'まだ かたほう だけ') : li.tau > 0 ? 'みぎ が さがって いる' : 'ひだり が さがって いる'; return adv ? `ひだり：おもさ×きょり ＝ ${li.tL}・みぎ ＝ ${li.tR} → ${s}` : s; }
    if (isW(k)) { if (!inst.state.on) return 'てこ の あな や かっしゃ の フック に つけて みよう'; const T = byId(inst.state.on.to); if (T && T.instrumentId === 'lever') { const d = Math.abs(inst.state.on.k); return adv ? `ささえ から ${d}つめ（${d * 4} cm）・おもさ ${units(inst)} × きょり ${d} ＝ ${units(inst) * d}` : `ささえ から ${d}つめ の あな`; } return 'かっしゃ に つるした よ。かっしゃ を タップ して ひっぱろう'; }
    if (isG(k)) { if (r.jam) return 'はぐるま が ぶつかって うごかない！'; if (k === 'handle') return inst.state.off ? 'とまって いる。タップ で まわす' : 'まわって いる。タップ で とめる'; if (!r.w) return 'となり の はぐるま に くっつけて みよう'; const sp = Math.abs(r.w) / W0; return adv ? `${r.w > 0 ? 'みぎ' : 'ひだり'} まわり・ハンドル の ${sp.toFixed(2)} ばい の はやさ（は ${GEAR_N[k]}こ）` : `${r.w > 0 ? 'みぎ' : 'ひだり'} まわり・${sp > 1.05 ? 'ハンドル より はやい' : sp < 0.95 ? 'ハンドル より ゆっくり' : 'ハンドル と おなじ はやさ'}`; }
    if (k === 'pulley') { const w = onRig(inst), t = inst.parameters.type || 0; if (!w) return 'フック に おもり を つるして みよう'; const F = rigF(inst), n = units(w); return adv ? `おもり ${n * 100} g → ひく ちから ${F.toFixed(1)}（やく ${(F * 0.98).toFixed(1)} N）・ひく ながさ は おもり が あがる ${t ? 2 : 1} ばい` : `おもり ${n}こ を ${F === n ? `${n}こ` : `${F}こ`} ぶん の ちから で ひっぱる${t ? '（はんぶん！）' : ''}。タップ で ひっぱる`; }
    if (k === 'ramp') return `たかさ ${(inst.parameters.h || 100) / 10} cm。ボール を うえ で はなそう`;
    if (k === 'ball') { if (r.rolling) return 'ころがって いる！'; const l = sim.lastRoll && sim.lastRoll.id === inst.instanceId ? sim.lastRoll : null; if (inst.state.ramp) return 'タップ で ころがす'; return l ? `${(l.d * 100).toFixed(0)} cm ころがった${l.wall ? '（かべ まで いった）' : ''}。タップ で さか に もどす` : 'さか の うえ に おいて はなそう'; }
    if (k === 'mat') return (inst.parameters.kind || 0) ? 'つるつる。ボール が とまりにくい' : 'ざらざら。ボール が とまりやすい';
    if (k === 'pendulum') { const T = 2 * Math.PI * Math.sqrt(pendL(inst) / G); if (!r.on) return 'タップ で ゆらす'; return r.T ? (adv ? `1おうふく ${r.T.toFixed(2)} びょう（T＝2π√(L÷g)）・${r.n}かい` : `1おうふく ${r.T.toFixed(1)} びょう・${r.n}かい ゆれた`) : `ゆれて いる…（${T > 0 ? 'かぞえて いるよ' : ''}）`; }
    if (k === 'goal') return 'ここ で ボール を とめよう';
    return INST[k] ? INST[k].desc : '';
  };
  sim.update();
  return sim;
}

/* ---------- じょうけん ---------- */
const has = (sess, f) => sess.obs.some(f);
const pulls = (sess, t) => sess.obs.some(o => o.t === 'pull' && o.type === t);
const slope2 = sess => { const r = sess.obs.filter(o => o.t === 'roll' && !o.wall && o.surf === 'wood' && !o.carpet); for (const a of r) for (const b of r) if (a.h - b.h >= 0.02 && a.d > b.d) return true; return false; };
const friction = sess => { const r = sess.obs.filter(o => o.t === 'roll' && !o.wall); for (const a of r) for (const b of r) if (a.surf === 'carpet' && b.surf !== 'carpet' && Math.abs(a.h - b.h) < 0.015 && a.d < b.d) return true; return false; };
const lens = sess => new Set(sess.obs.filter(o => o.t === 'swing').map(o => o.L));
const conditions = {
  lever_bal: sess => { const ok = has(sess, o => o.t === 'lever_bal'); return { done: ok, text: ok ? 'つりあった！' : 'おもり を うごかして、ぼう が たいら に なる ところ を さがそう' }; },
  lift_rock: sess => {
    const L = sess.sim && sess.sim.lever('L'); if (!L) return { done: false, text: '' };
    const right = L.ws.filter(w => w.state.on.k > 0), one = right.length === 1 && right[0].instrumentId === 'w1';
    if (right.length > 1 || (right.length === 1 && !one)) return { done: false, text: 'おもり は 1こ だけ で もちあげて みよう' };
    if (L.tau > 0 && one) return { done: L.settled, text: 'いわ が もちあがった！' };
    return { done: false, text: L.tau === 0 && right.length ? 'つりあった！ もう すこし で もちあがる' : 'おもり 1こ を みぎ の あな に のせよう' };
  },
  gear_turn: sess => { const ok = has(sess, o => o.t === 'gear_turn'); return { done: ok, text: ok ? 'はぐるま が まわった！' : 'はぐるま を ハンドル の はぐるま に くっつけよう' }; },
  flag_same: sess => {
    const s = sess.sim; if (!s) return { done: false, text: '' };
    const w = s.G.w.F || 0, jam = s.G.jam.size > 0;
    return { done: w > 0 && !jam, text: w > 0 ? 'はた が おなじ むき に まわった！' : w < 0 ? 'はた が はんたい むき に まわって いる…' : jam ? 'はぐるま が ぶつかって いる' : 'はぐるま で ハンドル と はた を つなごう' };
  },
  pulley2: sess => { const a = pulls(sess, 0), b = pulls(sess, 1); return { done: a && b, text: `ていかっしゃ で ひっぱる ${a ? '✔' : '－'}・どうかっしゃ で ひっぱる ${b ? '✔' : '－'}` }; },
  slope2: sess => { const ok = slope2(sess), n = sess.obs.filter(o => o.t === 'roll').length; return { done: ok, text: ok ? 'たかい ほう が とおく まで いった！' : n ? 'さか の たかさ を かえて、もういちど ころがそう' : 'ボール を タップ して ころがそう' }; },
  ball_goal: sess => {
    const s = sess.sim; if (!s) return { done: false, text: '' };
    const g = sess.ws.instances.find(i => i.instrumentId === 'goal'), b = sess.ws.instances.find(i => i.instrumentId === 'ball'), l = s.lastRoll;
    if (!g || !b) return { done: false, text: '' };
    if (s.rolling()) return { done: false, text: 'ころがって いる…' };
    const ok = !!l && l.id === b.instanceId && Math.abs(b.position.x - l.x) < 1e-6 && Math.abs(b.position.x - g.position.x) <= 0.03;
    return { done: ok, text: ok ? 'ゴール で とまった！' : !l ? 'ボール を ころがして ゴール で とめよう' : l.x > g.position.x ? 'いきすぎ！ とまりやすく するには？' : 'たりない！ もっと ころがる ように するには？' };
  },
  pend2: sess => { const n = lens(sess).size; return { done: n >= 2, text: n >= 2 ? 'ながさ で かわった！' : n ? 'もう ひとつ の ふりこ も ゆらそう' : 'ふりこ を タップ して ゆらそう' }; },
  pend_1s: sess => {
    const ok = has(sess, o => o.t === 'swing' && Math.abs(o.T - 1) < 0.05), P = sess.ws.instances.find(i => i.instrumentId === 'pendulum'), r = P && sess.sim ? sess.sim.res(P.instanceId) : {};
    return { done: ok, text: ok ? '1おうふく が 1びょう に なった！' : r.T ? `いま は 1おうふく ${r.T.toFixed(1)} びょう` : 'ふりこ を タップ して ゆらそう' };
  },
};

/* ---------- はっけん ---------- */
const discoveries = [
  { id: 'k_lever_bal', labId: 'mechanics', title: 'かるい おもり も とおく に おけば つりあう', instruments: ['lever', 'w1', 'w2'], missions: [],
    cond: sess => has(sess, o => o.t === 'lever_bal2'), result: sess => { const o = sess.obs.find(x => x.t === 'lever_bal2'); return [o ? `おもり ${Math.min(o.mL, o.mR)}こ と ${Math.max(o.mL, o.mR)}こ が つりあった` : 'ちがう おもさ の おもり が つりあった']; },
    kid: 'てこ は、おもい ほう を ささえ の ちかく に、かるい ほう を とおく に おくと つりあう よ。おもさ × きょり が おなじ に なる んだ。', adv: 'てこのつりあい：（おもさ × 支点からの きょり）が 左右で等しいとき 水平になる。これを力のモーメントの つりあいという。' },
  { id: 'k_lever_lift', labId: 'mechanics', title: 'ささえ から とおい ほど ちいさな ちから で もちあがる', instruments: ['lever', 'w1', 'w3'], missions: ['KM01'],
    cond: sess => has(sess, o => o.t === 'lever_lift'), result: () => ['かるい おもり で、おもい ほう を もちあげた'],
    kid: 'ささえ から とおい ところ を おすと、ちいさな ちから で おもい もの が もちあがる よ。シーソー や せんぬき も てこ だよ。', adv: '支点から力点までの きょりを長くすると、小さな力で大きな重さを持ち上げられる（そのぶん 力点は長く動く）。' },
  { id: 'k_gear_opp', labId: 'mechanics', title: 'かみあう はぐるま は はんたい に まわる', instruments: ['handle', 'gear_s'], missions: [],
    cond: sess => has(sess, o => o.t === 'gear_opp'), result: () => ['ハンドル を みぎ に まわすと、となり の はぐるま は ひだり に まわった'],
    kid: 'かみあった はぐるま は、いつも はんたい むき に まわる よ。2こ さき の はぐるま は また おなじ むき に なる。', adv: 'かみ合う歯車は逆向きに回る。歯車を1つはさむと、もとと同じ向きになる（はさんだ歯車を「遊び車」という）。' },
  { id: 'k_gear_speed', labId: 'mechanics', title: 'ちいさい はぐるま は はやく まわる', instruments: ['handle', 'gear_s', 'gear_l'], missions: ['KM02'],
    cond: sess => has(sess, o => o.t === 'gear_fast'), result: () => ['は の すくない はぐるま は、ハンドル より はやく まわった'],
    kid: 'は の かず が すくない ちいさい はぐるま は、くるくる はやく まわる よ。おおきい はぐるま は ゆっくり。じてんしゃ の ギア も この しくみ。', adv: '回転の速さは歯数に反比例：ω₂ ＝ ω₁ × n₁ ÷ n₂。小さい歯車は速く回り、大きい歯車は ゆっくり だが 力（トルク）は大きい。' },
  { id: 'k_pulley_fixed', labId: 'mechanics', title: 'ていかっしゃ は ひっぱる むき を かえる', instruments: ['pulley', 'w2'], missions: [],
    cond: sess => pulls(sess, 0), result: () => ['ひも を したに ひっぱったら、おもり が うえに あがった'],
    kid: 'ていかっしゃ を つかうと、したに ひっぱって うえに もちあげられる よ。はたざお の てっぺん にも ついて いる。', adv: '定滑車：力の大きさは変わらないが、力の向きを変えられる。' },
  { id: 'k_pulley_move', labId: 'mechanics', title: 'どうかっしゃ は はんぶん の ちから で もちあがる', instruments: ['pulley', 'w2'], missions: [],
    cond: sess => pulls(sess, 1), result: sess => { const o = sess.obs.find(x => x.t === 'pull' && x.type === 1); return [o ? `おもり ${o.n}こ を ${o.F}こ ぶん の ちから で もちあげた` : 'はんぶん の ちから で もちあげた']; },
    kid: 'どうかっしゃ は、ひも 2ほん で おもり を ささえる から、はんぶん の ちから で もちあがる よ。そのかわり ひも を 2ばい ひっぱる。', adv: '動滑車：ひも2本で支えるので必要な力は半分、引く長さは2倍。力 × きょり（仕事）は変わらない（仕事の原理）。' },
  { id: 'k_slope', labId: 'mechanics', title: 'たかい ところ から ころがす と とおく まで いく', instruments: ['ramp', 'ball'], missions: [],
    cond: slope2, result: () => ['さか を たかく したら、ボール が もっと とおく まで ころがった'],
    kid: 'たかい ところ から ころがす ほど、ボール は はやく なって とおく まで いく よ。たかさ が「うごく ちから」に かわる んだ。', adv: '位置エネルギー（mgh）が運動エネルギーに変わる。高さが2倍なら 床を進む きょりも だいたい2倍（ころがり抵抗が一定のとき）。' },
  { id: 'k_friction', labId: 'mechanics', title: 'ざらざら の ゆか では はやく とまる', instruments: ['ball', 'mat'], missions: ['KM03'],
    cond: friction, result: () => ['おなじ たかさ から ころがしても、じゅうたん の うえ では はやく とまった'],
    kid: 'ゆか が ざらざら だと、こすれる ちから（まさつ）が おおきくて、ボール は はやく とまる よ。こおり の うえ は つるつる で すべる ね。', adv: '摩擦・ころがり抵抗が大きいほど、運動エネルギーが早く失われて止まる。' },
  { id: 'k_pend_len', labId: 'mechanics', title: 'ふりこ の 1おうふく は ひも の ながさ で かわる', instruments: ['pendulum'], missions: ['KM04'],
    cond: sess => lens(sess).size >= 2, result: sess => [[...new Set(sess.obs.filter(o => o.t === 'swing').map(o => `${o.L / 10}cm → ${o.T.toFixed(1)}びょう`))].join('、')],
    kid: 'ひも が ながい ふりこ ほど、ゆっくり ゆれる よ。ぶらんこ も くさり が ながい と ゆっくり だね。', adv: '振り子の周期 T ＝ 2π√(L÷g)。長さが4倍で周期は2倍。' },
  { id: 'k_pend_mass', labId: 'mechanics', title: 'ふりこ の 1おうふく は おもさ では かわらない', instruments: ['pendulum'], missions: [],
    cond: sess => { const s = sess.obs.filter(o => o.t === 'swing'); return s.some(a => s.some(b => a.L === b.L && a.n !== b.n)); }, result: () => ['おもり を 2こ に しても、1おうふく の じかん は おなじ だった'],
    kid: 'おもり を おもく しても、ふりこ の ゆれる はやさ は かわらない よ。きめる のは ひも の ながさ だけ。', adv: '周期はおもりの質量によらない（ガリレオが発見した 振り子の等時性 にも つながる性質）。' },
];

/* ---------- じっけん ---------- */
const lever = () => I('L', 'lever', 0.31, KX);
const experiments = [
  { id: 'K01', labId: 'mechanics', title: 'てこ で つりあわせよう', icon: '⚖️',
    question: 'おもさ が ちがう おもり でも、てこ は つりあう かな？',
    predict: { q: 'おもり 1こ で、おもり 2こ と つりあわせる には？', c: ['ささえ から とおく に おく', 'ささえ の ちかく に おく', 'ぜったい つりあわない'], result: sess => has(sess, o => o.t === 'lever_bal2') ? 0 : has(sess, o => o.t === 'lever_bal') ? null : null },
    setup: () => [lever(), I('a', 'w2', 0.23, 0.3, {}, { on: { to: 'L', k: -2 } }), I('b', 'w1', 0.35, 0.3, {}, { on: { to: 'L', k: 1 } })], locked: ['L', 'a'], palette: ['w1'], goal: 'lever_bal',
    guide: 'みぎ の おもり を ドラッグ して、ほかの あな に のせて みよう。ぼう が たいら に なる かな？',
    hints: ['おもり を ささえ から とおく に うごかして みよう。', 'ひだり は おもり 2こ が 2つめ の あな。みぎ は 1こ だから…？', 'みぎ の 4つめ の あな に のせて みよう。'],
    explain: { kid: 'かるい おもり 1こ でも、ささえ から とおく（4つめ）に おくと、おもり 2こ（2つめ）と つりあった ね。おもさ × きょり が おなじ だよ。', adv: '左：2 × 2 ＝ 4、右：1 × 4 ＝ 4 で つりあう（力のモーメントの つりあい）。' },
    check: { q: 'かるい おもり で つりあわせる には？', c: ['ささえ から とおく に おく', 'ささえ の ちかく に おく', 'たくさん ゆらす'], a: 0 },
    discoveryIds: ['k_lever_bal'], rewardStars: 2, next: 'KM01' },
  { id: 'K02', labId: 'mechanics', title: 'はぐるま を まわそう', icon: '⚙️',
    question: 'はぐるま を かみあわせる と、どう まわる かな？',
    predict: { q: 'ハンドル を みぎ に まわすと、となり の はぐるま は？', c: ['はんたい むき に まわる', 'おなじ むき に まわる', 'まわらない'], result: sess => has(sess, o => o.t === 'gear_opp') ? 0 : null },
    setup: () => [I('H', 'handle', 0.2, 0.22), I('g', 'gear_s', 0.46, 0.32)], locked: ['H'], palette: ['gear_s', 'gear_l'], goal: 'gear_turn',
    guide: 'ちいさい はぐるま を ドラッグ して、ハンドル の はぐるま に くっつけよう。',
    hints: ['はぐるま を ハンドル の よこ に もって いって はなすと、くっつく よ。', 'まわる むき の やじるし を よく みて みよう。'],
    explain: { kid: 'かみあった はぐるま は はんたい むき に まわった ね。ちいさい はぐるま は ハンドル より はやく まわって いる よ。', adv: '歯数 15 → 10 なので、小さい歯車は 1.5 倍の速さで逆向きに回る。' },
    check: { q: 'かみあった はぐるま の まわる むき は？', c: ['はんたい むき', 'おなじ むき', 'まわらない'], a: 0 },
    discoveryIds: ['k_gear_opp', 'k_gear_speed'], rewardStars: 2, next: 'KM02' },
  { id: 'K03', labId: 'mechanics', title: 'かっしゃ で もちあげよう', icon: '🏗️',
    question: 'かっしゃ を つかうと、どれくらい の ちから で もちあがる かな？',
    predict: { q: 'どうかっしゃ で もちあげると、ひっぱる ちから は？', c: ['はんぶん に なる', 'おなじ', '2ばい に なる'], result: sess => pulls(sess, 1) ? 0 : null },
    setup: () => [I('P1', 'pulley', 0.18, CEIL, { type: 0 }), I('P2', 'pulley', 0.44, CEIL, { type: 1 }), I('a', 'w2', 0.16, 0.25, {}, { on: { to: 'P1' } }), I('b', 'w2', 0.44, 0.25, {}, { on: { to: 'P2' } })], locked: ['P1', 'P2'], palette: [], goal: 'pulley2',
    guide: 'かっしゃ を タップ して ひも を ひっぱろう。ばねばかり の めもり を くらべて みよう。',
    hints: ['ひだり の かっしゃ を タップ して みよう。', 'みぎ の どうかっしゃ も タップ して、ばねばかり の かず を くらべよう。'],
    explain: { kid: 'ていかっしゃ は したに ひっぱると おもり が あがった ね。どうかっしゃ は はんぶん の ちから で もちあがった よ。', adv: '定滑車は力の向きを変え、動滑車は力を半分にする（引く長さは2倍）。' },
    check: { q: 'どうかっしゃ を つかうと ひっぱる ちから は？', c: ['はんぶん で すむ', '2ばい いる', 'かわらない'], a: 0 },
    discoveryIds: ['k_pulley_fixed', 'k_pulley_move'], rewardStars: 2 },
  { id: 'K04', labId: 'mechanics', title: 'さか で ボール を ころがそう', icon: '⚽',
    question: 'さか の たかさ を かえると、ボール は どこ まで ころがる かな？',
    predict: { q: 'さか を たかく すると ボール は？', c: ['とおく まで ころがる', 'ちかく で とまる', 'かわらない'], result: sess => slope2(sess) ? 0 : null },
    setup: () => { const b = I('b', 'ball', 0.04, 0.3, {}, { ramp: 'R' }); return [I('R', 'ramp', 0.14, FLOOR, { h: 60 }), b]; }, locked: ['R'], palette: [], goal: 'slope2',
    guide: 'ボール を タップ して ころがそう。つぎ は さか を「たかい」に して くらべよう。',
    hints: ['さか を タップ すると、たかさ を かえる ボタン が でるよ。', 'ゆか の ボール を タップ すると、さか の うえ に もどる よ。'],
    explain: { kid: 'さか が たかい ほど、ボール は とおく まで ころがった ね。たかい ところ に ある もの ほど、うごく ちから を もって いる んだ。', adv: '位置エネルギーが運動エネルギーに変わる。高さ 6 cm → 14 cm で、床を進む きょりも 約2.3倍。' },
    check: { q: 'たかい ところ から ころがした ボール は？', c: ['とおく まで いく', 'すぐ とまる', 'ころがらない'], a: 0 },
    discoveryIds: ['k_slope'], rewardStars: 2, next: 'KM03' },
  { id: 'K05', labId: 'mechanics', title: 'ふりこ を ゆらそう', icon: '🕰️',
    question: 'ふりこ が いちど いって もどる じかん は、なに で かわる かな？',
    predict: { q: 'ひも を ながく すると、1おうふく の じかん は？', c: ['ながく なる', 'みじかく なる', 'かわらない'], result: sess => lens(sess).size >= 2 ? 0 : null },
    setup: () => [I('a', 'pendulum', 0.17, CEIL, { len: 100 }), I('b', 'pendulum', 0.44, CEIL, { len: 360 })], locked: ['a', 'b'], palette: [], goal: 'pend2',
    guide: 'ふりこ を タップ して ゆらそう。みじかい ふりこ と ながい ふりこ、どっち が はやい かな？',
    hints: ['2つ の ふりこ を どちらも タップ して ゆらそう。', 'ふりこ を タップ すると、おもり の かず も かえられる よ。'],
    explain: { kid: 'ひも が みじかい ふりこ は はやく、ながい ふりこ は ゆっくり ゆれた ね。ゆれる はやさ は ひも の ながさ で きまる よ。', adv: 'T ＝ 2π√(L÷g)：10 cm で 約0.6 秒、36 cm で 約1.2 秒。' },
    check: { q: 'ふりこ の 1おうふく の じかん を かえる のは？', c: ['ひも の ながさ', 'おもり の おもさ', 'ゆらす つよさ'], a: 0 },
    discoveryIds: ['k_pend_len', 'k_pend_mass'], rewardStars: 2, next: 'KM04' },
];

/* ---------- けんきゅう ミッション ---------- */
const missions = [
  { id: 'KM01', labId: 'mechanics', title: 'いわ を もちあげよう', icon: '🪨', aim: 'おもり 1こ で いわ を もちあげよう', rule: 'てこ と いわ は うごかせない・おもり は 1こ だけ',
    description: 'ひだり に おもい いわ（おもり 3こぶん）が のって いる。おもり 1こ だけ で もちあげられる かな？',
    setup: () => [lever(), I('r', 'w3', 0.27, 0.3, { rock: 1 }, { on: { to: 'L', k: -1 } })], locked: ['L', 'r'], palette: ['w1'], goal: 'lift_rock',
    hints: ['おもり を みぎ の あな に のせて みよう。', 'ささえ から とおい ほど、ちから が つよく なる よ。', 'いわ は 3こ × 1つめ ＝ 3。おもり 1こ なら なんつめ？'],
    explain: { kid: 'ささえ から とおい あな に おもり を のせたら、かるい おもり でも おもい いわ が もちあがった ね！', adv: 'いわ：3 × 1 ＝ 3。おもり 1こ を 4つめ以上に置くと 1 × 4 ＝ 4 ＞ 3 で持ち上がる。' }, rewardStars: 3 },
  { id: 'KM02', labId: 'mechanics', title: 'はた を おなじ むき に まわそう', icon: '🚩', aim: 'はた の はぐるま を ハンドル と おなじ むき（みぎ まわり）に まわそう', rule: 'ハンドル と はた は うごかせない',
    description: 'ハンドル と はた の はぐるま が はなれて いる。あいだ に はぐるま を いれて、はた を ハンドル と おなじ むき に まわそう！',
    setup: () => [I('H', 'handle', 0.13, 0.24), I('F', 'gear_s', 0.5, 0.24, { mark: 1 })], locked: ['H', 'F'], palette: ['gear_s', 'gear_m', 'gear_l'], goal: 'flag_same',
    hints: ['はぐるま を つなげて、はた まで とどかせよう。', 'はぐるま 1こ ごと に むき が はんたい に なる よ。', 'あいだ の はぐるま が 1こ か 3こ だと おなじ むき に なる よ。'],
    explain: { kid: 'かみあう たび に むき が かわる から、あいだ の はぐるま が 1こ や 3こ だと、はた は ハンドル と おなじ むき に まわる ね。', adv: '歯車を n 個はさむと、n が奇数なら同じ向き、偶数なら逆向き。速さは最初と最後の歯数だけで決まる。' }, rewardStars: 3 },
  { id: 'KM03', labId: 'mechanics', title: 'ボール を ゴール で とめよう', icon: '🥅', aim: 'ボール を ゴール の うえ で とめよう', rule: 'さか と ゴール は うごかせない',
    description: 'さか が たかすぎて、ボール が ゴール を とおりすぎて しまう。ゆか の シート や さか の たかさ を くふう して、ゴール で とめよう！',
    setup: () => [I('R', 'ramp', 0.14, FLOOR, { h: 140 }), I('b', 'ball', 0.04, 0.3, {}, { ramp: 'R' }), I('g', 'goal', 0.39, FLOOR)], locked: ['R', 'g'], palette: ['mat'], goal: 'ball_goal',
    hints: ['まず ボール を ころがして、どこ で とまる か みて みよう。', 'ざらざら の じゅうたん を しくと、はやく とまる よ。', 'さか の たかさ を かえても いいよ。'],
    explain: { kid: 'ざらざら の シート や ひくい さか で、ボール の ころがる きょり を かえられた ね。', adv: '高さ（エネルギー）と ころがり抵抗（摩擦）の 2つで、止まる位置が決まる。' }, rewardStars: 3 },
  { id: 'KM04', labId: 'mechanics', title: '1びょう の ふりこ を つくろう', icon: '⏱️', aim: '1おうふく が 1びょう の ふりこ に しよう', rule: 'ふりこ の ばしょ は うごかせない',
    description: 'とけい の ように、1おうふく が ちょうど 1びょう の ふりこ を つくろう！',
    setup: () => [I('P', 'pendulum', 0.31, CEIL, { len: 100 })], locked: ['P'], palette: [], goal: 'pend_1s',
    hints: ['ふりこ を タップ して ゆらして、いま の じかん を みよう。', 'ひも を ながく すると ゆっくり に なる よ。'],
    explain: { kid: 'ひも を 25cm に したら、1おうふく が ちょうど 1びょう に なった ね。むかし の ふりこ どけい も この しくみ だよ。', adv: 'T ＝ 2π√(L÷g) ＝ 1 秒 → L ＝ g ÷ (4π²) ≒ 24.8 cm。' }, rewardStars: 3 },
];

/* ---------- かんさつ ひょう ---------- */
function observeHTML(sess) {
  if (!sess.def) return '';
  if (sess.def.id === 'K05' || sess.def.id === 'KM04') {
    const s = new Map(); for (const o of sess.obs.filter(o => o.t === 'swing')) s.set(`${o.L}|${o.n}`, o);
    return s.size ? `<div class="obsgrid">${[...s.values()].map(o => `<span class="yes"><em>${o.L / 10}cm・${o.n}こ</em><b>${o.T.toFixed(1)}びょう</b></span>`).join('')}</div>` : '';
  }
  if (sess.def.id === 'K04' || sess.def.id === 'KM03') {
    const r = sess.obs.filter(o => o.t === 'roll').slice(-4);
    return r.length ? `<div class="obsgrid">${r.map(o => `<span class="yes"><em>たかさ ${Math.round(o.h * 100)}cm${o.surf === 'carpet' ? '・じゅうたん' : o.surf === 'ice' ? '・こおり' : ''}</em><b>${o.wall ? 'かべ まで' : Math.round(o.d * 100) + 'cm'}</b></span>`).join('')}</div>` : '';
  }
  return '';
}

export default {
  id: 'mechanics', name: 'からくり の けんきゅうしつ', short: 'からくり', color: '#8a6a4a', bg: '#f3e9de', desk: DESK, deskStyle: 'side',
  instruments: INST, palette: ['lever', 'w1', 'w2', 'w3', 'gear_s', 'gear_m', 'gear_l', 'handle', 'pulley', 'ramp', 'ball', 'mat', 'goal', 'pendulum'], experiments, missions, discoveries, conditions, createSim, observeHTML,
};
export { INSTRUMENTS };
