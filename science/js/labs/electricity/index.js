/* でんきの けんきゅうしつ：どうぐ・じっけん・ミッション・はっけん と、かいろ の シミュレーション（かわった とき だけ けいさん）。 */
import { solveCircuit, groups } from './circuit.js';
import { MARK } from '../../ui/pics.js';
import { INSTRUMENTS, INST, BULB, COIL, coilQ, LED, galvDefl, MOTOR, motorSpeed } from './instruments.js';
import { MATERIALS, G } from '../../core/materials.js';
import { localToWorld, worldToLocal, makeBody, stepBodies } from '../../core/rigid.js';
import { applyMagneticForces, fieldAt, stepNeedle, polesOf } from '../magnet/physics.js';
import { rr, text } from '../../core/draw.js';

const DESK = { w: 0.30, h: 0.26 };
const WIRE_R = 0.02;
const I = (id, instrumentId, x, y, rotation = 0, extra = {}) => ({ instanceId: id, instrumentId, position: { x, y }, rotation, parameters: {}, state: {}, ...extra });
const C = (a, ap, b, bp) => ({ id: `w_${a}_${ap}_${b}_${bp}`, type: 'electrical', from: { instanceId: a, portId: ap }, to: { instanceId: b, portId: bp } });
const pk = (id, p) => id + ':' + p;
const SAMPLES = ['e_iron', 'e_copper', 'e_aluminum', 'e_graphite', 'e_wood', 'e_paper', 'e_rubber', 'e_plastic'];

export function portWorld(inst, port) { const p = localToWorld({ x: inst.position.x, y: inst.position.y, a: inst.rotation }, port.x / 1000, port.y / 1000); return p; }

/* ---------- かいろ を くみたてて とく ---------- */
function build(ws, o = {}) {
  const els = [], links = [], keys = [];
  const stands = ws.instances.filter(i => INST[i.instrumentId] && INST[i.instrumentId].standSlot);
  const inserted = new Map();   // サンプル id → だい id
  for (const s of ws.instances) {
    const d = INST[s.instrumentId]; if (!d || !d.sample) continue;
    for (const st of stands) { const l = worldToLocal({ x: st.position.x, y: st.position.y, a: st.rotation }, s.position.x, s.position.y); if (Math.abs(l.x) < 0.014 && Math.abs(l.y + 0.001) < 0.009) { inserted.set(s.instanceId, st.instanceId); break; } }
  }
  for (const inst of ws.instances) {
    const d = INST[inst.instrumentId]; if (!d) continue;
    for (const p of d.ports || []) keys.push(pk(inst.instanceId, p.id));
    if (o.remove === inst.instanceId) continue;
    let list = d.elec ? d.elec(inst) : d.sample ? [{ kind: 'R', a: 'a', b: 'b', R: o.short === inst.instanceId ? 0.001 : d.R }] : [];
    list.forEach((e, k) => {
      const id = inst.instanceId + '#' + k;
      if (e.kind === 'R') { if (e.R < 1e15) els.push({ id, inst: inst.instanceId, kind: 'R', a: pk(inst.instanceId, e.a), b: pk(inst.instanceId, e.b), R: e.R }); if (e.link) links.push([pk(inst.instanceId, e.a), pk(inst.instanceId, e.b)]); }
      else if (e.kind === 'bat') els.push({ id, inst: inst.instanceId, kind: 'bat', pos: pk(inst.instanceId, e.pos), neg: pk(inst.instanceId, e.neg), V: e.V, r: e.r });
      else if (e.kind === 'D') els.push({ id, inst: inst.instanceId, kind: 'D', a: pk(inst.instanceId, e.a), k: pk(inst.instanceId, e.k), Vf: e.Vf, R: e.R });
    });
  }
  for (const c of ws.connections) { const a = pk(c.from.instanceId, c.from.portId), b = pk(c.to.instanceId, c.to.portId); els.push({ id: c.id, kind: 'R', a, b, R: WIRE_R, wire: true }); links.push([a, b]); }
  for (const [sid, tid] of inserted) for (const p of ['a', 'b']) { const a = pk(tid, p), b = pk(sid, p); els.push({ id: `ins_${sid}_${p}`, kind: 'R', a, b, R: 0.001 }); links.push([a, b]); }
  return { els, links, keys, inserted };
}
function evaluate(ws, o = {}) {
  const B = build(ws, o), sol = solveCircuit(B.els);
  const out = { ok: !!sol, sol, B, inst: {}, wires: {} };
  if (!sol) return out;
  for (const e of B.els) {
    const I = sol.cur.get(e.id) || 0;
    if (e.wire) { out.wires[e.id] = I; continue; }
    if (!e.inst) continue;
    const d = INST[ws.instances.find(i => i.instanceId === e.inst).instrumentId];
    const r = out.inst[e.inst] = out.inst[e.inst] || {};
    if (e.kind === 'bat') { r.I = I; r.V = sol.V.get(e.pos) - sol.V.get(e.neg); r.short = Math.abs(I) > 2.5; }
    else if (e.kind === 'D') { r.I = I; r.V = sol.V.get(e.a) - sol.V.get(e.k); r.on = !!(sol.on && sol.on.get(e.id)); r.bright = I / LED.Irated; }
    else { r.I = I; r.V = sol.V.get(e.a) - sol.V.get(e.b); r.R = e.R; if (d.id === 'bulb') { r.P = I * I * e.R; r.bright = r.P / BULB.Prated; } if (d.coil) r.q = coilQ(ws.instances.find(i => i.instanceId === e.inst), I); }
  }
  for (const inst of ws.instances) { if (!out.inst[inst.instanceId]) out.inst[inst.instanceId] = { I: 0, V: 0, bright: 0 }; }
  return out;
}
const litOf = (ws, R, th = 0.08) => ws.instances.filter(i => i.instrumentId === 'bulb' && !i.state.broken && (R.inst[i.instanceId].bright || 0) > th).map(i => i.instanceId);

/* ---------- じしゃく の ぶぶん（でんじしゃく・クリップ・ほういじしん が ある とき だけ まいフレーム うごかす） ---------- */
const MOVING = new Set(['coil', 'clip', 'nail', 'compass', 'bar_magnet']);   // つくえ の うえ で うごく・じば に かんけい する もの
const MU = { s: 0.3, k: 0.25 };
const mm = v => v / 1000;
const shapeM = sh => sh.type === 'circle' ? { type: 'circle', r: mm(sh.r) } : { type: 'box', w: mm(sh.w), h: mm(sh.h) };

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const sim = { hybrid: true, R: null, flowT: 0, warn: null, paths: new Map(), entries: [], mres: null, em: { q: new Map(), qmin: new Map(), qmax: new Map(), cmp: new Map(), pulled: false } };
  // でんき だけ の とき は かわった とき だけ けいさん（いままで どおり）。うごく もの が ある とき だけ まいフレーム
  Object.defineProperty(sim, 'realtime', { get: () => sess.ws.instances.some(i => MOVING.has(i.instrumentId)) });
  const entryOf = inst => {
    const d = INST[inst.instrumentId], dyn = MOVING.has(d.id) && !d.fixed && !d.coil;   // でんじしゃく は どうせん が ついて いて おもい ので、ゆび で うごかす とき だけ うごく
    if (d.compass && inst.state.needle == null) inst.state.needle = -Math.PI / 2;
    const body = makeBody({ id: inst.instanceId, x: inst.position.x, y: inst.position.y, a: inst.rotation, m: d.mass || 0.05, shape: shapeM(d.shape), fixed: !dyn });
    return { inst, def: d, body, dyn, mat: d.mat && MOVING.has(d.id) ? MATERIALS[d.mat] : null, vol: d.vol, tr: { moved: 0 } };
  };
  function syncEntries(rebuild) {
    const old = new Map(sim.entries.map(e => [e.inst.instanceId, e]));
    sim.entries = sess.ws.instances.filter(i => INST[i.instrumentId]).map(inst => {
      const e = !rebuild && old.get(inst.instanceId);
      if (e && e.inst === inst) { if (!e.dyn) { e.body.x = inst.position.x; e.body.y = inst.position.y; e.body.a = inst.rotation; } return e; }
      const n = entryOf(inst); const o = old.get(inst.instanceId);
      if (o && o.body.kinematic && n.dyn) { n.body.kinematic = true; n.body.target = o.body.target; }
      return n;
    });
  }
  sim.entry = id => sim.entries.find(e => e.inst.instanceId === id);
  sim.setDrag = (id, x, y) => {
    const e = sim.entry(id); if (!e) return;
    if (e.dyn) { e.body.kinematic = true; e.body.target = { x, y }; return; }
    e.inst.position.x = e.body.x = x; e.inst.position.y = e.body.y = y; sim.update('move');
  };
  sim.endDrag = id => { const e = sim.entry(id); if (!e || !e.dyn) return; e.body.kinematic = false; e.body.target = null; e.body.vx = e.body.vy = e.body.w = 0; };
  // でんじしゃく の じきょく（いま の でんりゅう から）
  function coilMagnets() {
    const out = [];
    for (const e of sim.entries) {
      if (e.def.coil) { const q = sim.res(e.inst.instanceId).q || 0; if (Math.abs(q) < 0.05) continue; e.def2 = e.def2 || { ...e.def, magnet: true }; e.def2.poles = [{ x: COIL.poleX, y: 0, q }, { x: -COIL.poleX, y: 0, q: -q }]; out.push({ inst: e.inst, def: e.def2, body: e.body, src: e }); }
      else if (e.def.magnet) out.push(e);
    }
    return out;
  }
  sim.step = dt => {
    const E = sim.entries, mags = coilMagnets(), objs = E.filter(e => e.mat && e.dyn && !e.def.magnet && !e.def.coil);
    const res = applyMagneticForces(mags, objs); sim.mres = res;
    stepBodies(E.map(e => e.body), dt, { bounds: { x0: 0, y0: 0, x1: DESK.w, y1: DESK.h }, mu: () => MU, restitution: 0.05, contactMu: 0.3 });
    for (const e of E) if (e.dyn) { e.inst.position.x = e.body.x; e.inst.position.y = e.body.y; e.inst.rotation = e.body.a; }
    for (const e of E) if (e.def.compass) stepNeedle(e.inst.state, fieldAt(e.body.x, e.body.y, res.poles), dt);
    observeMag(mags, objs, res, dt);
  };
  function observeMag(mags, objs, res, dt) {
    const coils = mags.filter(m => m.src);
    if (!coils.length) return;
    const others = mags.filter(m => !m.src), Bmag = (x, y, list) => { const b = fieldAt(x, y, list.flatMap(polesOf), false); return Math.hypot(b.x, b.y); };
    // てつ が でんじしゃく に ひきよせられた
    for (const o of objs) {
      if (o.body.kinematic) continue;
      const bc = Bmag(o.body.x, o.body.y, coils), bo = others.length ? Bmag(o.body.x, o.body.y, others) : 0;
      if (bc > bo * 2 && bc > 5e-4) { o.tr.moved += Math.hypot(o.body.x - o.body.px, o.body.y - o.body.py); if (o.tr.moved > 0.004) { sim.em.pulled = true; sess.emit({ t: 'em_pull', inst: o.inst.instrumentId, key: 'em_pull' }); } }
    }
    // つよさ（まきかず・でんりゅう を かえた）
    for (const c of coils) {
      const id = c.inst.instanceId, q = Math.abs(c.def.poles[0].q);
      if (q > 2) { const lo = Math.min(sim.em.qmin.get(id) ?? q, q), hi = Math.max(sim.em.qmax.get(id) ?? q, q); sim.em.qmin.set(id, lo); sim.em.qmax.set(id, hi); if (hi >= lo * 1.5) sess.emit({ t: 'em_strong', key: 'em_strong' }); }
    }
    // ほういじしん の はり（でんじしゃく の じば で ふれた むき を おぼえる）
    for (const e of sim.entries) {
      if (!e.def.compass) continue;
      const bc = Bmag(e.body.x, e.body.y, coils), bo = others.length ? Bmag(e.body.x, e.body.y, others) : 0;
      let d = e.inst.state.needle + Math.PI / 2; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
      if (bc > 1e-4 && bc > bo * 2 && d > 0.6) {
        sess.emit({ t: 'em_compass', key: 'em_compass' });
        const c = coils.reduce((a, b) => Math.hypot(b.body.x - e.body.x, b.body.y - e.body.y) < Math.hypot(a.body.x - e.body.x, a.body.y - e.body.y) ? b : a);
        const k = c.inst.instanceId + '|' + e.inst.instanceId, sg = Math.sign(c.def.poles[0].q), set = sim.em.cmp.get(k) || new Set(); set.add(sg); sim.em.cmp.set(k, set);
        if (set.size === 2) sess.emit({ t: 'em_reverse', key: 'em_reverse' });
      }
    }
  }
  sim.update = (why) => {
    const ws = sess.ws;
    let R = evaluate(ws);
    // でんきゅう が きれる（ていかく の 2.5ばい を こえた）
    for (let k = 0; k < 4 && R.ok; k++) {
      const burn = ws.instances.find(i => i.instrumentId === 'bulb' && !i.state.broken && (R.inst[i.instanceId].P || 0) > BULB.Prated * BULB.burn)
        || ws.instances.find(i => i.instrumentId === 'led' && !i.state.broken && (R.inst[i.instanceId].I || 0) > LED.burn);
      if (!burn) break; burn.state.broken = true; sess.emit({ t: 'burn', key: 'burn' }); sess.toast && sess.toast(burn.instrumentId === 'led' ? 'LED が きれちゃった！ でんあつ が たかすぎた みたい' : 'まめでんきゅう が きれちゃった！ でんあつ が たかすぎた みたい'); R = evaluate(ws);
    }
    const before = new Map([...sim.em.q]);
    sim.R = R; sim.warn = null;
    syncEntries(why === 'reset');
    // でんじしゃく：でんき を きったら（ひきよせた あと）
    for (const i of ws.instances) if (INST[i.instrumentId] && INST[i.instrumentId].coil) {
      const q = R.ok ? Math.abs((R.inst[i.instanceId] || {}).q || 0) : 0; sim.em.q.set(i.instanceId, q);
      if ((before.get(i.instanceId) || 0) > 2 && q < 0.5 && sim.em.pulled) sess.emit({ t: 'em_off', key: 'em_off' });
    }
    if (!R.ok) { sim.warn = 'この かいろ は けいさん できない みたい。つなぎかた を かえて みよう'; return; }
    observe(R, why);
  };
  sim.reset = () => sim.update('reset');
  sim.res = id => sim.R && sim.R.ok ? sim.R.inst[id] || {} : {};

  function observe(R, why) {
    const ws = sess.ws, lit = litOf(ws, R);
    if (lit.length) sess.emit({ t: 'lit', key: 'lit' });
    if (why && why.t === 'switch') { const before = why.before.join(','), after = lit.join(','); if (before !== after) sess.emit({ t: 'switch', key: 'switch' }); }
    // ショート
    for (const i of ws.instances) if (i.instrumentId === 'battery' && R.inst[i.instanceId].short) sess.emit({ t: 'short', key: 'short' });
    // ざいりょう（でんき を とおす・とおさない）
    for (const i of ws.instances) {
      const d = INST[i.instrumentId]; if (!d || !d.sample) continue;
      const inCirc = R.B.inserted.has(i.instanceId) || ws.connections.some(c => c.from.instanceId === i.instanceId || c.to.instanceId === i.instanceId);
      if (!inCirc) continue;
      const cur = Math.abs(R.inst[i.instanceId].I || 0);
      if (cur > 0.01 && lit.length) sess.emit({ t: 'mat', inst: d.id, mat: d.mat, conduct: true, key: 'mat1:' + d.id });
      else if (cur < 1e-6) {
        const W = evaluate(ws, { short: i.instanceId });   // もし ここ が でんせん だったら？
        if (W.ok && litOf(ws, W).length > lit.length) sess.emit({ t: 'mat', inst: d.id, mat: d.mat, conduct: false, key: 'mat0:' + d.id });
      }
    }
    // かいろ の かたち（ちょくれつ・へいれつ）
    const grp = groups(R.B.keys, R.B.links), dev = new Map();
    for (const k of R.B.keys) { const g = grp(k); dev.set(g, (dev.get(g) || 0) + 1); }
    const bulbs = ws.instances.filter(i => i.instrumentId === 'bulb' && !i.state.broken && Math.abs(R.inst[i.instanceId].I || 0) > 0.02);
    for (let x = 0; x < bulbs.length; x++) for (let y = x + 1; y < bulbs.length; y++) {
      const A = bulbs[x], Bb = bulbs[y], ga = ['a', 'b'].map(p => grp(pk(A.instanceId, p))), gb = ['a', 'b'].map(p => grp(pk(Bb.instanceId, p)));
      const shared = ga.filter(g => gb.includes(g));
      if (shared.length === 2 && ga[0] !== ga[1]) sess.emit({ t: 'parallel', key: 'parallel' });
      else if (shared.length === 1 && dev.get(shared[0]) === 2) sess.emit({ t: 'series', key: 'series' });
    }
    // LED（ひかった・ぎゃく むき・でんあつ が たりない）
    const leds = ws.instances.filter(i => i.instrumentId === 'led' && !i.state.broken);
    for (const L of leds) {
      const r = R.inst[L.instanceId] || {};
      if ((r.I || 0) > 0.003) sess.emit({ t: 'led_lit', key: 'led_lit' });
      else if ((r.V || 0) < -1) sess.emit({ t: 'led_rev', key: 'led_rev' });
      else if ((r.V || 0) > 0.5) sess.emit({ t: 'led_low', key: 'led_low' });
    }
    // けんりゅうけい（ふれる むき・LED と でんきゅう の でんりゅう を はかった）
    for (const g of ws.instances.filter(i => i.instrumentId === 'galv')) {
      const I = (R.inst[g.instanceId] || {}).I || 0; if (Math.abs(I) < 0.002) continue;
      sess.emit({ t: 'galv', sign: Math.sign(I), key: 'galv' + (I > 0 ? '+' : '-') });
      if (has(sess, o => o.t === 'galv' && o.sign === -Math.sign(I))) sess.emit({ t: 'galv_dir', key: 'galv_dir' });
      const near = (a, b) => Math.abs(Math.abs(a) - Math.abs(b)) < Math.max(0.002, Math.abs(b) * 0.1);
      if (leds.some(L => (R.inst[L.instanceId].I || 0) > 0.003 && near(I, R.inst[L.instanceId].I))) sess.emit({ t: 'meter_led', I: Math.abs(I), key: 'meter_led' });
      if (bulbs.some(b => (R.inst[b.instanceId].bright || 0) > 0.08 && near(I, R.inst[b.instanceId].I))) sess.emit({ t: 'meter_bulb', I: Math.abs(I), key: 'meter_bulb' });
    }
    // モーター（まわった・むき・はやさ）
    for (const m of ws.instances.filter(i => i.instrumentId === 'motor')) {
      const I = (R.inst[m.instanceId] || {}).I || 0, sp = motorSpeed(I); if (!sp) continue;
      sess.emit({ t: 'motor_spin', sign: Math.sign(I), key: 'motor' + (I > 0 ? '+' : '-') });
      if (has(sess, o => o.t === 'motor_spin' && o.sign === -Math.sign(I))) sess.emit({ t: 'motor_rev', key: 'motor_rev' });
      if (sp === 3) sess.emit({ t: 'motor_fast', key: 'motor_fast' });
      if (sp === 1) sess.emit({ t: 'motor_slow', key: 'motor_slow' });
    }
    // でんあつけい（でんち 1こ ≒ 1.5V・2こ ちょくれつ ≒ 3V）
    for (const v of ws.instances.filter(i => i.instrumentId === 'voltm')) {
      const V = Math.abs((R.inst[v.instanceId] || {}).V || 0);
      if (V > 1.3 && V < 1.6) sess.emit({ t: 'volt1', key: 'volt1' });
      if (V > 2.6 && V < 3.1) sess.emit({ t: 'volt2', key: 'volt2' });
      if (has(sess, o => o.t === 'volt1') && has(sess, o => o.t === 'volt2')) sess.emit({ t: 'volt_add', key: 'volt_add' });
    }
    // でんち の ちょくれつ（＋ と － だけ が つながって、でんきゅう に 2V いじょう）
    const bats = ws.instances.filter(i => i.instrumentId === 'battery');
    for (const A of bats) for (const Bt of bats) {
      if (A === Bt) continue; const g = grp(pk(A.instanceId, 'pos'));
      if (g === grp(pk(Bt.instanceId, 'neg')) && dev.get(g) === 2 && ws.instances.some(i => i.instrumentId === 'bulb' && !i.state.broken && Math.abs(R.inst[i.instanceId].V || 0) > 2.0)) sess.emit({ t: 'batseries', key: 'batseries' });
    }
  }
  sim.onTap = inst => {
    if (inst.instrumentId !== 'switch') return false;
    const before = sim.R && sim.R.ok ? litOf(sess.ws, sim.R) : [];
    sess.wsObj.setState(inst.instanceId, 'closed', !inst.state.closed);
    sim.update({ t: 'switch', before }); return true;
  };
  // もし ○○ を はずしたら？（ミッション の はんてい よう）
  sim.whatIf = o => { const R = evaluate(sess.ws, o); return R.ok ? R : null; };
  sim.lit = (R = sim.R) => R && R.ok ? litOf(sess.ws, R) : [];

  /* ---------- え ---------- */
  sim.drawUnder = (ctx, V) => {
    for (const z of (sess.def && sess.def.zones) || []) {
      if (z.kind === 'box') { const p = V.toPx(z.x, z.y), w = z.w * V.s, h = z.h * V.s; ctx.save(); rr(ctx, p.x, p.y, w, h, 12); ctx.fillStyle = 'rgba(255,214,140,.45)'; ctx.fill(); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#d0902a'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]); text(ctx, z.label || 'はこ', p.x + w / 2, p.y + 14, 13, '#a8701a'); ctx.restore(); continue; }
      if (z.kind !== 'room') continue;
      const p = V.toPx(z.x, z.y), w = z.w * V.s, h = z.h * V.s;
      const lit = sim.R && sim.R.ok ? Math.min(1, Math.max(0, ...sess.ws.instances.filter(i => i.instrumentId === 'bulb').filter(i => { const q = i.position; return q.x > z.x && q.x < z.x + z.w && q.y > z.y && q.y < z.y + z.h; }).map(i => sim.res(i.instanceId).bright || 0), 0)) : 0;
      ctx.save(); rr(ctx, p.x, p.y, w, h, 14); ctx.fillStyle = `rgba(${40 + 200 * lit},${44 + 190 * lit},${80 + 120 * lit},${0.92 - 0.6 * lit})`; ctx.fill(); ctx.strokeStyle = '#8a7a9a'; ctx.lineWidth = 3; ctx.stroke();
      // ほし と まど
      if (lit < 0.2) { ctx.fillStyle = '#fff6b0'; for (const [u, v] of [[0.15, 0.2], [0.8, 0.3], [0.3, 0.75], [0.7, 0.8]]) { ctx.beginPath(); ctx.arc(p.x + u * w, p.y + v * h, 2, 0, 7); ctx.fill(); } }
      text(ctx, lit > 0.2 ? 'あかるく なった！' : 'くらい へや', p.x + w / 2, p.y + 14, 13, lit > 0.2 ? '#7a5a00' : '#e8e0ff');
      ctx.restore();
    }
  };
  // さてつ（でんじしゃく・じしゃく の じば の むき）
  sim.drawField = (ctx, V, opt) => {
    const res = sim.mres; if (!opt.field || !res || !res.poles.length || !sim.realtime) return;
    const step = Math.max(9, V.s * 0.008); ctx.save(); ctx.lineCap = 'round';
    for (let py = V.oy + step / 2; py < V.oy + DESK.h * V.s; py += step) for (let px = V.ox + step / 2; px < V.ox + DESK.w * V.s; px += step) {
      const w = V.toM(px, py), B = fieldAt(w.x, w.y, res.poles, false), Bm = Math.hypot(B.x, B.y); if (Bm < 4e-4) continue;
      const a = Math.min(0.9, 0.15 + Math.log10(Bm / 4e-4) * 0.35), L = step * 0.42, ux = B.x / Bm * L, uy = B.y / Bm * L;
      ctx.strokeStyle = `rgba(60,60,70,${a})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px - ux, py - uy); ctx.lineTo(px + ux, py + uy); ctx.stroke();
    }
    ctx.restore();
  };
  sim.drawWires = (ctx, V, opt) => {
    const ws = sess.ws, cols = ['#e2483d', '#2d2d33', '#f2b632', '#3a7ae0', '#3aa35a'];
    sim.flowT += opt.dt || 0; sim.paths.clear();
    ws.connections.forEach((c, n) => {
      const a = ws.instances.find(i => i.instanceId === c.from.instanceId), b = ws.instances.find(i => i.instanceId === c.to.instanceId); if (!a || !b) return;
      const pa = portWorld(a, INST[a.instrumentId].ports.find(p => p.id === c.from.portId)), pb = portWorld(b, INST[b.instrumentId].ports.find(p => p.id === c.to.portId));
      const A = V.toPx(pa.x, pa.y), Bp = V.toPx(pb.x, pb.y), sag = Math.min(60, Math.hypot(Bp.x - A.x, Bp.y - A.y) * 0.25);
      const P = t => { const mx = (A.x + Bp.x) / 2, my = (A.y + Bp.y) / 2 + sag; const u = 1 - t; return { x: u * u * A.x + 2 * u * t * mx + t * t * Bp.x, y: u * u * A.y + 2 * u * t * my + t * t * Bp.y }; };
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = c.id === opt.selWire ? '#ff5fa0' : 'rgba(0,0,0,.18)'; ctx.lineWidth = c.id === opt.selWire ? 11 : 7; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.quadraticCurveTo((A.x + Bp.x) / 2, (A.y + Bp.y) / 2 + sag, Bp.x, Bp.y); ctx.stroke();
      ctx.strokeStyle = cols[n % cols.length]; ctx.lineWidth = 4.5; ctx.stroke();
      // でんき の ながれ（せつめい よう の しるし。じっさい には め に みえない）
      const I = sim.R && sim.R.ok ? sim.R.wires[c.id] || 0 : 0;
      if (opt.flow && Math.abs(I) > 0.005) {
        const sp = Math.min(1.2, 0.25 + Math.log10(Math.abs(I) / 0.005) * 0.35) * Math.sign(I), N = 6;
        ctx.fillStyle = '#ffe14a'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 1;
        for (let k = 0; k < N; k++) { let t = ((k / N + sim.flowT * sp * 0.5) % 1 + 1) % 1; const q = P(t); ctx.beginPath(); ctx.arc(q.x, q.y, 3.2, 0, 7); ctx.fill(); ctx.stroke(); }
      }
      ctx.restore();
      sim.paths.set(c.id, P);   // でんせん を タップ する ときの あたり はんてい よう
    });
  };
  sim.drawOver = (ctx, V, opt) => {
    const ws = sess.ws;
    for (const i of ws.instances) {
      const r = sim.res(i.instanceId), p = V.toPx(i.position.x, i.position.y);
      if (i.instrumentId === 'battery' && r.short) { ctx.save(); ctx.fillStyle = 'rgba(255,80,40,.25)'; ctx.beginPath(); ctx.arc(p.x, p.y, 40 + 6 * Math.sin(sim.flowT * 10), 0, 7); ctx.fill(); text(ctx, 'あつい！ ショート', p.x, p.y - 34, 13, '#d0301a'); ctx.restore(); }
      if (i.instrumentId === 'bulb' && !i.state.broken && (r.P || 0) > BULB.Prated * 1.4) text(ctx, 'あつく なって いる！', p.x, p.y - 34, 12, '#d0501a');
      if (opt.adv && i.instrumentId === 'bulb' && !i.state.broken) text(ctx, `${Math.abs(r.V || 0).toFixed(2)}V ${(Math.abs(r.I || 0) * 1000).toFixed(0)}mA`, p.x, p.y + V.s * 0.028, 11, '#3a5a8a', 700);
      if (opt.adv && i.instrumentId === 'galv') text(ctx, `${((r.I || 0) * 1000).toFixed(1)}mA`, p.x, p.y + V.s * 0.032, 11, '#3a5a8a', 700);
      if (opt.adv && i.instrumentId === 'voltm') text(ctx, `${(r.V || 0).toFixed(2)}V`, p.x, p.y + V.s * 0.032, 11, '#3a5a8a', 700);
      if (opt.adv && i.instrumentId === 'battery') text(ctx, `${(r.I || 0) > 0.0005 ? (r.I * 1000).toFixed(0) + 'mA' : '0mA'}`, p.x, p.y + V.s * 0.02, 11, '#3a5a8a', 700);
    }
  };

  sim.info = (inst, adv) => {
    const d = INST[inst.instrumentId], r = sim.res(inst.instanceId);
    if (!sim.R || !sim.R.ok) return sim.warn || '';
    if (d.id === 'bulb') {
      if (inst.state.broken) return 'きれちゃった。「あたらしく する」で とりかえよう';
      const b = r.bright || 0;
      return adv ? `でんあつ ${Math.abs(r.V).toFixed(2)} V ／ でんりゅう ${(Math.abs(r.I) * 1000).toFixed(0)} mA ／ でんりょく ${(r.P || 0).toFixed(2)} W（ていかく 0.75 W）` : b > 1.4 ? 'まぶしい！ あつく なって いるよ' : b > 0.5 ? 'あかるさ ★★★' : b > 0.2 ? 'あかるさ ★★' : b > 0.03 ? 'あかるさ ★（くらい）' : 'ひかって いない';
    }
    if (d.id === 'battery') return adv ? `1.5 V（ないぶ ていこう 0.3 Ω）／ ながれて いる でんりゅう ${(Math.max(0, r.I || 0) * 1000).toFixed(0)} mA${r.short ? '（ショート！）' : ''}` : r.short ? 'ショート して いる！ ほんもの の でんち で は あぶない よ' : 'でっぱり の ある ほう が ＋ だよ';
    if (d.id === 'switch') return `いま：${inst.state.closed ? 'オン（でんき が とおる）' : 'オフ（でんき が とおらない）'}・タップ で きりかえ`;
    if (d.coil) { const q = r.q || 0, n = inst.parameters.turns || 100; return adv ? `でんりゅう ${Math.abs(r.I || 0).toFixed(2)} A ／ まきかず ${n}かい ／ じきょく の つよさ ${Math.abs(q).toFixed(1)} A·m（${q > 0 ? 'みぎ' : 'ひだり'} が N）` : Math.abs(q) > 2 ? `でんき が ながれて じしゃく に なって いる！（${q > 0 ? 'みぎ' : 'ひだり'} が N）` : 'でんき が ながれて いない ので、じしゃく では ない'; }
    if (d.id === 'led') {
      if (inst.state.broken) return 'きれちゃった。「あたらしく する」で とりかえよう';
      const I = r.I || 0, V = r.V || 0;
      return adv ? `でんあつ ${V.toFixed(2)} V ／ でんりゅう ${(Math.max(0, I) * 1000).toFixed(1)} mA（ひかりはじめ 1.8 V・ていかく 20 mA）` : I > 0.003 ? (I > 0.03 ? 'まぶしい！ でんき が おおすぎる かも' : 'ひかって いる！') : V < -1 ? 'むき が ぎゃく だよ。ながい あし（＋）を でんち の ＋ がわ に' : V > 0.5 ? 'でんあつ が たりない みたい。でんち を ふやして みよう' : 'ひかって いない';
    }
    if (d.id === 'motor') { const I = r.I || 0, sp = motorSpeed(I); return adv ? `でんりゅう ${(Math.abs(I) * 1000).toFixed(0)} mA ／ ${sp ? (I > 0 ? 'みぎ まわり' : 'ひだり まわり') : 'とまって いる'}（はやさ は でんりゅう に ひれい）` : sp ? `${['', 'ゆっくり', 'ふつう', 'はやい！'][sp]}・${I > 0 ? 'みぎ まわり ↻' : 'ひだり まわり ↺'}` : 'とまって いる'; }
    if (d.id === 'galv') { const I = r.I || 0; return adv ? `でんりゅう ${(I * 1000).toFixed(1)} mA（${I >= 0 ? 'ひだり → みぎ' : 'みぎ → ひだり'}）` : Math.abs(I) < 0.002 ? 'はり は ふれて いない（でんき が ながれて いない）' : `はり が ${I > 0 ? 'みぎ' : 'ひだり'} に ${Math.abs(galvDefl(I)) > 0.6 ? 'おおきく' : 'すこし'} ふれた！`; }
    if (d.id === 'voltm') { const V = r.V || 0; return adv ? `でんあつ ${V.toFixed(2)} V` : Math.abs(V) < 0.1 ? 'はり は 0（りょうはし に でんあつ が ない）' : `でんあつ やく ${Math.abs(V).toFixed(1)} V${V < 0 ? '（＋ と － が ぎゃく）' : ''}`; }
    if (d.compass) return 'はり の あかい ほう が じば の むき を さして いるよ';
    if (d.magnet) return 'あか が Nきょく、あお が Sきょく';
    if (d.mat === 'iron' && !d.sample) return 'てつ で できて いるよ';
    if (d.sample) return adv ? `ていこう ${d.R < 0.01 ? (d.R * 1000).toFixed(2) + ' mΩ' : d.R < 1e3 ? d.R.toFixed(1) + ' Ω' : d.R.toExponential(0) + ' Ω'} ／ でんりゅう ${(Math.abs(r.I || 0) * 1000).toFixed(1)} mA` : MATERIALS[d.mat].name;
    return d.desc || '';
  };
  sim.repair = inst => { sess.wsObj.setState(inst.instanceId, 'broken', false); sim.update('repair'); };
  sim.update('init');
  return sim;
}

/* ---------- けっか・じょうけん ---------- */
const has = (sess, f) => sess.obs.some(f);
const matRes = sess => { const r = {}; for (const o of sess.obs) if (o.t === 'mat') r[o.inst] = r[o.inst] || o.conduct; return r; };
const conditions = {
  bulb_lit: sess => { const n = sess.sim ? sess.sim.lit().length : 0; return { done: n > 0, text: n ? 'ひかった！' : 'まめでんきゅう を ひからせよう' }; },
  e03_all: sess => { const r = matRes(sess), n = SAMPLES.filter(k => k in r).length; return { done: n === SAMPLES.length, text: `しらべた もの ${n} / ${SAMPLES.length}` }; },
  room_lit: sess => { const r = sess.sim && sess.sim.res('rb'); const b = r ? r.bright || 0 : 0; return { done: b > 0.2, text: b > 0.2 ? 'へや が あかるく なった！' : 'へや の でんきゅう を ひからせよう' }; },
  switch_ctrl: sess => { const ok = has(sess, o => o.t === 'switch'); return { done: ok, text: ok ? 'スイッチ で つけたり けしたり できた！' : 'スイッチ で でんきゅう を つけたり けしたり しよう' }; },
  e04: sess => { const p = has(sess, o => o.t === 'em_pull'), f = has(sess, o => o.t === 'em_off'); return { done: p && f, text: !p ? 'スイッチ を オン に して みよう' : !f ? 'つぎ は スイッチ を オフ に して みよう' : 'できた！' }; },
  em_carry: sess => {
    const sim = sess.sim, z = sess.def.zones.find(x => x.kind === 'box'); if (!sim || !z) return { done: false, text: '' };
    const n = sess.ws.instances.filter(i => i.instrumentId === 'clip' && i.position.x > z.x && i.position.x < z.x + z.w && i.position.y > z.y && i.position.y < z.y + z.h).length;
    const off = sess.ws.instances.filter(i => i.instrumentId === 'coil').every(i => Math.abs(sim.res(i.instanceId).q || 0) < 0.5);
    return { done: n >= 3 && off, text: n >= 3 && !off ? 'はこ の うえ で スイッチ を オフ に しよう' : `はこ の なか ${n} / 3` };
  },
  em_reverse: sess => { const ok = has(sess, o => o.t === 'em_reverse'); return { done: ok, text: ok ? 'はり が ぎゃく を むいた！' : 'はり の むき を ぎゃく に しよう' }; },
  em_far: sess => {
    const c = sess.ws.instances.find(i => i.instanceId === 'far'), o = sess.origin.far; if (!c || !o) return { done: false, text: '' };
    const d = Math.hypot(c.position.x - o.x, c.position.y - o.y); return { done: d > 0.008, text: d > 0.008 ? 'ひきよせた！' : 'クリップ が まだ うごかない' };
  },
  led_dir: sess => { const r = has(sess, o => o.t === 'led_rev'), l = has(sess, o => o.t === 'led_lit'); return { done: r && l, text: l && r ? 'ひかった！ むき が だいじ だね' : l ? 'こんど は むき を ぎゃく に して みよう' : 'LED を えらんで「むき を ぎゃく に する」を おして みよう' }; },
  led_lit: sess => { const l = has(sess, o => o.t === 'led_lit'); return { done: l, text: l ? 'LED が ひかった！' : 'LED を ひからせよう' }; },
  galv_dir: sess => { const ok = has(sess, o => o.t === 'galv_dir'); return { done: ok, text: ok ? 'はり が ぎゃく に ふれた！' : 'でんち を えらんで「むき を ぎゃく に する」を おして みよう' }; },
  meter_both: sess => { const l = has(sess, o => o.t === 'meter_led'), b = has(sess, o => o.t === 'meter_bulb'); return { done: l && b, text: `はかった：LED ${l ? '✔' : '－'}・まめでんきゅう ${b ? '✔' : '－'}` }; },
  volt_add: sess => { const a = has(sess, o => o.t === 'volt1'), b = has(sess, o => o.t === 'volt2'); return { done: a && b, text: `はかった：でんち 1こ ${a ? '✔' : '－'}・2こ ${b ? '✔' : '－'}` }; },
  e07: sess => { const a = has(sess, o => o.t === 'motor_spin'), b = has(sess, o => o.t === 'motor_rev'); return { done: a && b, text: !a ? 'スイッチ を オン に して みよう' : !b ? 'でんち を えらんで「むき を ぎゃく に する」を おして みよう' : 'ぎゃく に まわった！' }; },
  motor_fast: sess => { const ok = has(sess, o => o.t === 'motor_fast'); return { done: ok, text: ok ? 'はやく まわった！' : 'モーター を「はやい！」に しよう' }; },
  motor_slow: sess => { const m = sess.sim && sess.sim.res('M'), sp = m ? motorSpeed(m.I || 0) : 0; return { done: sp === 1, text: sp === 1 ? 'ゆっくり まわった！' : sp ? 'まだ はやい みたい' : 'モーター が とまって いる。まわした まま ゆっくり に しよう' }; },
  parallel_ok: sess => {
    const sim = sess.sim; if (!sim || !sim.R || !sim.R.ok) return { done: false, text: '' };
    const lit = sim.lit(), both = lit.includes('L1') && lit.includes('L2');
    const w1 = both && sim.lit(sim.whatIf({ remove: 'L1' })).includes('L2'), w2 = both && sim.lit(sim.whatIf({ remove: 'L2' })).includes('L1');
    return { done: both && w1 && w2, text: !both ? '2つ とも ひからせよう' : w1 && w2 ? 'かたほう を はずしても、もう かたほう が ひかる！' : '2つ とも ひかった。でも かたほう を はずす と もう かたほう も きえちゃう つなぎかた かも' };
  },
};

/* ---------- はっけん ---------- */
const discoveries = [
  { id: 'el_closed', labId: 'electricity', title: 'でんき の とおりみち（わ）', instruments: ['battery', 'bulb'], missions: ['EM01'],
    cond: sess => has(sess, o => o.t === 'lit'), result: () => ['でんち の ＋ → まめでんきゅう → でんち の － と、わ の ように つないだら ひかった'],
    kid: 'でんき の とおりみち が ぐるっと わ に なる と、でんき が ながれて まめでんきゅう が ひかるよ。これ を「かいろ」と いうよ。', adv: '電流は閉じた回路（閉回路）にだけ流れます。途中が切れている（開回路）と電流は0になります。' },
  { id: 'el_switch', labId: 'electricity', title: 'スイッチ で つけたり けしたり', instruments: ['switch', 'bulb', 'battery'], missions: ['EM02'],
    cond: sess => has(sess, o => o.t === 'switch'), result: () => ['スイッチ を オン に すると ひかって、オフ に すると きえた'],
    kid: 'スイッチ は でんき の とおりみち を つないだり きったり する どうぐ だね。', adv: 'スイッチを切ると回路が開き、電流が流れなくなります。' },
  { id: 'el_conductor', labId: 'electricity', title: 'きんぞく は でんき を とおす', instruments: ['e_iron', 'e_copper', 'e_aluminum', 'stand'], missions: [],
    cond: sess => has(sess, o => o.t === 'mat' && o.conduct && MATERIALS[o.mat].metal),
    result: sess => sess.obs.filter(o => o.t === 'mat').map(o => `${INST[o.inst].name}：${o.conduct ? 'とおした' : 'とおさなかった'}`),
    kid: 'てつ・どう・アルミ…。きんぞく は でんき を よく とおすよ。', adv: '金属は自由電子が多く、抵抗率が非常に小さい（10⁻⁸〜10⁻⁷ Ω·m）導体です。' },
  { id: 'el_insulator', labId: 'electricity', title: 'でんき を とおさない もの も ある', instruments: ['e_wood', 'e_paper', 'e_rubber', 'e_plastic', 'stand'], missions: [],
    cond: sess => has(sess, o => o.t === 'mat' && !o.conduct),
    result: sess => sess.obs.filter(o => o.t === 'mat' && !o.conduct).map(o => `${INST[o.inst].name}：とおさなかった`),
    kid: 'き・かみ・ゴム・プラスチック は でんき を とおさないよ。でんせん の そと が ゴム や ビニール なのは そのため だよ。', adv: '絶縁体の抵抗率は10¹⁰ Ω·m以上で、乾電池程度の電圧ではほとんど電流が流れません。（乾いた状態の場合）' },
  { id: 'el_pencil', labId: 'electricity', title: 'えんぴつ の しん も でんき を とおす！', instruments: ['e_graphite'], missions: [],
    cond: sess => has(sess, o => o.t === 'mat' && o.inst === 'e_graphite' && o.conduct), result: () => ['えんぴつ の しん を つないだら、まめでんきゅう が すこし くらく ひかった'],
    kid: 'えんぴつ の しん は きんぞく では ない のに、でんき を とおすんだね。でも きんぞく より とおしにくい から すこし くらい。', adv: '鉛筆の芯の黒鉛は金属ではありませんが導電性があります。抵抗が数Ωあるため豆電球は暗くなります。' },
  { id: 'el_series_bulb', labId: 'electricity', title: 'まめでんきゅう の ちょくれつ つなぎ', instruments: ['bulb', 'battery'], missions: [],
    cond: sess => has(sess, o => o.t === 'series'), result: () => ['まめでんきゅう 2つ を 1ぽん の みち に ならべたら、どちらも くらく なった'],
    kid: '1ぽん の みち に ならべる と、でんき が ながれにくく なって くらく なるよ。', adv: '直列接続では抵抗が足し算になり（R＝R₁＋R₂）、電流が減ります。各電球の電圧は電池の電圧を分け合います。' },
  { id: 'el_parallel_bulb', labId: 'electricity', title: 'まめでんきゅう の へいれつ つなぎ', instruments: ['bulb', 'battery'], missions: ['EM03'],
    cond: sess => has(sess, o => o.t === 'parallel'), result: () => ['まめでんきゅう 2つ を べつべつ の みち で つないだら、どちらも あかるく ひかった'],
    kid: 'みち を わけて つなぐ と、どちら の でんきゅう にも でんち の ちから が そのまま かかる よ。', adv: '並列接続では各電球に同じ電圧がかかります。電池から流れ出る電流は、各電球の電流の和になります。' },
  { id: 'el_battery_series', labId: 'electricity', title: 'でんち を ちょくれつ に すると あかるい', instruments: ['battery', 'bulb'], missions: [],
    cond: sess => has(sess, o => o.t === 'batseries'), result: () => ['でんち 2こ を ＋ と － で つないだら、まめでんきゅう が とても あかるく なった'],
    kid: 'でんち を たて に つなぐ と、でんき を おしだす ちから が たしざん に なって あかるく なるよ。つなぎすぎる と でんきゅう が きれちゃう ことも。', adv: '直列接続では電圧が足し算になります（1.5 V＋1.5 V＝3 V）。豆電球の定格を超えると寿命が縮んだり切れたりします。' },
  { id: 'em_make', labId: 'electricity', title: 'でんき を ながす と じしゃく に なる', instruments: ['coil', 'clip', 'battery'], missions: ['EM04'],
    cond: sess => has(sess, o => o.t === 'em_pull'), result: () => ['でんじしゃく に でんき を ながしたら、クリップ が ひきよせられた'],
    kid: 'どうせん を ぐるぐる まいた コイル に でんき を ながす と、てつ を ひきつける じしゃく に なるよ。これ が「でんじしゃく」。', adv: 'コイルに電流を流すと磁場ができ、中の鉄心が磁化されて強い電磁石になります。' },
  { id: 'em_off', labId: 'electricity', title: 'でんき を きる と じしゃく で なくなる', instruments: ['coil', 'switch', 'clip'], missions: ['EM04'],
    cond: sess => has(sess, o => o.t === 'em_off'), result: () => ['スイッチ を オフ に したら、でんじしゃく は クリップ を ひきつけなく なった'],
    kid: 'でんじしゃく は でんき が ながれて いる とき だけ じしゃく に なるよ。つけたり けしたり できる のが ふつう の じしゃく と ちがう ところ。', adv: '電流を切ると磁場が消えます。鉄くずを運ぶクレーンなどで使われています。' },
  { id: 'em_reverse', labId: 'electricity', title: 'でんき の むき を かえる と N と S が いれかわる', instruments: ['coil', 'compass', 'battery'], missions: ['EM05'],
    cond: sess => has(sess, o => o.t === 'em_reverse'), result: () => ['でんき の ながれる むき を ぎゃく に したら、ほういじしん の はり も ぎゃく を むいた'],
    kid: 'でんじしゃく にも N と S が あるよ。でんき の むき を ぎゃく に すると、N と S が いれかわる んだ。', adv: '電磁石の極は電流の向きで決まります（右ねじの法則）。電流を逆にすると磁場も逆向きになります。' },
  { id: 'em_strong', labId: 'electricity', title: 'まきかず や でんき を ふやす と つよく なる', instruments: ['coil', 'battery', 'clip'], missions: ['EM06'],
    cond: sess => has(sess, o => o.t === 'em_strong'), result: () => ['まきかず を ふやしたり、でんき を たくさん ながしたり したら、でんじしゃく が つよく なった'],
    kid: 'まきかず を ふやす か、でんち を ちょくれつ に して でんき を たくさん ながす と、でんじしゃく は つよく なるよ。', adv: '電磁石の強さは「巻数×電流」にほぼ比例します（導線の長さが同じなら抵抗は同じなので、巻数を2倍にすると約2倍）。' },
  { id: 'led_dir', labId: 'electricity', title: 'LED は むき が きまって いる', instruments: ['led', 'battery'], missions: [],
    cond: sess => has(sess, o => o.t === 'led_lit') && has(sess, o => o.t === 'led_rev'), result: () => ['LED の むき を ぎゃく に したら ひからなかった。ながい あし を ＋ に したら ひかった'],
    kid: 'LED は ながい あし（＋）から みじかい あし（－）の むき に だけ でんき が とおるよ。まめでんきゅう は どちら むき でも ひかる のに、ふしぎ だね。', adv: 'LED（発光ダイオード）は順方向にだけ電流を流します。逆向きにつなぐと電流はほとんど流れず光りません。' },
  { id: 'led_low', labId: 'electricity', title: 'LED は でんち 1こ では ひからない', instruments: ['led', 'battery'], missions: ['EM08'],
    cond: sess => has(sess, o => o.t === 'led_low') && has(sess, o => o.t === 'led_lit'), result: () => ['でんち 1こ では LED は ひからなかった。2こ を ちょくれつ に したら ひかった'],
    kid: 'LED が ひかる には、でんき を おしだす ちから（でんあつ）が すこし ひつよう。でんち 2こ を たて に つなぐ と ひかったね。', adv: '赤色LEDは約1.8 Vの順方向電圧をこえないと電流が流れません。乾電池1個（1.5 V）では足りず、2個直列（3 V）で点灯します。' },
  { id: 'galv_dir', labId: 'electricity', title: 'けんりゅうけい で でんき の むき が わかる', instruments: ['galv', 'battery'], missions: [],
    cond: sess => has(sess, o => o.t === 'galv_dir'), result: () => ['でんち の むき を ぎゃく に したら、けんりゅうけい の はり も ぎゃく に ふれた'],
    kid: 'けんりゅうけい の はり は、でんき の ながれる むき に ふれるよ。ふれかた の おおきさ で、でんき の つよさ も わかる。', adv: '検流計は電流の向きと大きさを針の振れで示します。電池の向きを逆にすると電流の向きが逆になり、針も逆に振れます。' },
  { id: 'led_save', labId: 'electricity', title: 'LED は すこし の でんき で ひかる', instruments: ['led', 'bulb', 'galv'], missions: ['EM07'],
    cond: sess => has(sess, o => o.t === 'meter_led') && has(sess, o => o.t === 'meter_bulb'),
    result: sess => { const l = sess.obs.find(o => o.t === 'meter_led'), b = sess.obs.find(o => o.t === 'meter_bulb'); return ['けんりゅうけい で くらべたら、LED の ほう が はり の ふれ が ずっと ちいさかった', l && b ? `（LED ${(l.I * 1000).toFixed(0)} mA・まめでんきゅう ${(b.I * 1000).toFixed(0)} mA）` : '']; },
    kid: 'LED は まめでんきゅう より ずっと すこし の でんき で ひかるよ。だから でんち が ながもち する んだ。いえ の あかり も LED が ふえて いるね。', adv: 'LEDは電気を直接光に変えるため効率が高く、豆電球（数百 mA）に比べて数十 mA で十分に光ります。' },
  { id: 'volt_add', labId: 'electricity', title: 'でんち を ちょくれつ に すると でんあつ が たしざん', instruments: ['voltm', 'battery'], missions: ['EM09'],
    cond: sess => has(sess, o => o.t === 'volt_add'), result: () => ['でんち 1こ は やく 1.5 V、2こ を ちょくれつ に すると やく 3 V だった'],
    kid: 'でんあつけい で はかる と、でんち 1こ は 1.5 ボルト。2こ を たて に つなぐ と 3 ボルト に なったね。', adv: '直列につないだ電池の電圧は足し算になります（1.5 V × 2 ＝ 3 V）。電圧計は測りたい部分に並列につなぎます。' },
  { id: 'motor_spin', labId: 'electricity', title: 'でんき で モーター が まわる', instruments: ['motor', 'battery'], missions: [],
    cond: sess => has(sess, o => o.t === 'motor_spin'), result: () => ['モーター に でんき を ながしたら、くるくる まわった'],
    kid: 'モーター の なか には でんじしゃく と じしゃく が あって、ひきあったり しりぞけあったり して まわるよ。せんぷうき や おもちゃ の くるま にも つかわれて いるね。', adv: '直流モーターは、電流が流れるコイル（電磁石）と永久磁石の間の力で回転します。整流子でコイルの電流の向きを切りかえ、回り続けます。' },
  { id: 'motor_rev', labId: 'electricity', title: 'でんき の むき で まわる むき が かわる', instruments: ['motor', 'battery'], missions: [],
    cond: sess => has(sess, o => o.t === 'motor_rev'), result: () => ['でんち の むき を ぎゃく に したら、モーター が ぎゃく に まわった'],
    kid: 'でんき の むき を ぎゃく に すると、なかの でんじしゃく の N と S が いれかわって、ぎゃく に まわるよ。', adv: '電流の向きを逆にすると電磁石の極が入れかわり、回転方向が逆になります。' },
  { id: 'motor_fast', labId: 'electricity', title: 'でんち を ちょくれつ に すると はやく まわる', instruments: ['motor', 'battery'], missions: ['EM10'],
    cond: sess => has(sess, o => o.t === 'motor_fast'), result: () => ['でんち 2こ を ちょくれつ に したら、モーター が はやく まわった'],
    kid: 'でんき を たくさん ながす と、なかの でんじしゃく が つよく なって モーター は はやく まわるよ。', adv: '電圧を上げると電流が増え、電磁石が強くなってトルクと回転数が上がります。' },
  { id: 'motor_slow', labId: 'electricity', title: 'とちゅう に でんきゅう を いれる と ゆっくり', instruments: ['motor', 'bulb'], missions: ['EM11'],
    cond: sess => has(sess, o => o.t === 'motor_slow'), result: () => ['モーター と まめでんきゅう を ちょくれつ に したら、ゆっくり まわった'],
    kid: '1ぽん の みち に まめでんきゅう を いれる と でんき が ながれにくく なって、モーター は ゆっくり まわるよ。', adv: '直列に抵抗（豆電球）を入れると回路全体の抵抗が増えて電流が減り、回転が遅くなります。' },
  { id: 'el_short', labId: 'electricity', title: 'ショート（たんらく）は きけん', instruments: ['battery'], missions: [],
    cond: sess => has(sess, o => o.t === 'short'), result: () => ['でんち の ＋ と － を でんせん だけ で つないだら、でんき が たくさん ながれて あつく なった'],
    kid: 'でんち の ＋ と － を でんせん だけ で つなぐ と、でんき が いっぺん に ながれて あつく なるよ。ほんもの の でんち で は ぜったい に やらないでね！', adv: '負荷のない回路では電池の内部抵抗だけで電流が決まり、大電流が流れて発熱します（短絡）。実際の電池では発熱・液漏れ・破裂の危険があります。' },
];

/* ---------- じっけん ---------- */
const STAND_SETUP = () => ({ inst: [I('bat', 'battery', 0.09, 0.05), I('bulb', 'bulb', 0.22, 0.055), I('st', 'stand', 0.15, 0.135),
  I('m1', 'e_iron', 0.055, 0.195), I('m2', 'e_copper', 0.12, 0.195), I('m3', 'e_aluminum', 0.185, 0.195), I('m4', 'e_graphite', 0.25, 0.195),
  I('m5', 'e_wood', 0.055, 0.235), I('m6', 'e_paper', 0.12, 0.235), I('m7', 'e_rubber', 0.185, 0.235), I('m8', 'e_plastic', 0.25, 0.235)],
  conn: [C('bat', 'pos', 'bulb', 'a'), C('bulb', 'b', 'st', 'b'), C('st', 'a', 'bat', 'neg')] });
const experiments = [
  { id: 'E01', labId: 'electricity', title: 'まめでんきゅう を ひからせよう', icon: '💡',
    question: 'どう つなげば、まめでんきゅう が ひかる かな？',
    predict: { q: 'まめでんきゅう が ひかる の は、どんな とき だと おもう？', c: ['でんち の そば に おけば ひかる', '＋ と － を わ の ように つなぐ と ひかる', 'でんせん を 1ぽん つなげば ひかる'], result: sess => has(sess, o => o.t === 'lit') ? 1 : null },
    setup: () => [I('bat', 'battery', 0.10, 0.17), I('bulb', 'bulb', 0.20, 0.08)], palette: [], goal: 'bulb_lit',
    guide: 'まるい たんし を タップ して、べつ の たんし を タップ すると でんせん で つながるよ。',
    hints: ['でんち の ＋（でっぱり）と まめでんきゅう の たんし を つないで みよう。', 'まめでんきゅう の もう ひとつ の たんし を、でんち の － に つないで みよう。', 'でんき が ＋ から でて、でんきゅう を とおって － に もどる「わ」を つくろう。'],
    explain: { kid: 'でんち の ＋ から でた でんき が、まめでんきゅう を とおって － に もどる「わ」が できた とき だけ ひかるんだね。', adv: '電流は閉回路にだけ流れます。豆電球（約5 Ω）に 1.5 V をかけると、約0.28 A が流れて光ります。' },
    check: { q: 'でんき の とおりみち が とちゅう で きれて いると、まめでんきゅう は？', c: ['ひかる', 'ひからない', 'もっと あかるく なる'], a: 1 },
    discoveryIds: ['el_closed'], rewardStars: 2, next: 'EM01' },
  { id: 'E03', labId: 'electricity', title: 'でんき を とおす もの', icon: '🔌',
    question: 'でんき を とおす もの と、とおさない もの が ある かな？',
    predict: { q: 'えんぴつ の しん（きんぞく では ない）は でんき を とおす と おもう？', c: ['とおす', 'とおさない', 'わからない'], result: sess => { const r = matRes(sess); return 'e_graphite' in r ? (r.e_graphite ? 0 : 1) : null; } },
    setup: () => STAND_SETUP().inst, connections: () => STAND_SETUP().conn, locked: ['bat', 'bulb', 'st'], palette: [], goal: 'e03_all',
    guide: 'したの ざいりょう を「しらべる だい」に のせて みよう。まめでんきゅう は ひかる かな？',
    hints: ['ざいりょう を ドラッグ して、だい の まんなか に おこう。', 'しらべおわったら、だい から どかして つぎ の ざいりょう を のせよう。', 'ぜんぶ で 8しゅるい。したの ひょう で たしかめよう。'],
    explain: { kid: 'きんぞく（てつ・どう・アルミ）は でんき を とおして、き・かみ・ゴム・プラスチック は とおさなかったね。えんぴつ の しん は きんぞく じゃない のに とおしたよ！', adv: '導体（金属・黒鉛）と絶縁体（木・紙・ゴム・プラスチック）の抵抗率の差は10¹⁵倍以上あります。黒鉛は抵抗が数Ωあるため豆電球は少し暗くなります。' },
    check: { q: 'でんき を とおす もの は どれ？', c: ['アルミはく', 'わりばし', 'けしゴム'], a: 0 },
    discoveryIds: ['el_conductor', 'el_insulator', 'el_pencil'], rewardStars: 2 },
  { id: 'E04', labId: 'electricity', title: 'でんじしゃく を つくろう', icon: '🧲',
    question: 'でんき を ながす と、てつ の しん は じしゃく に なる かな？',
    predict: { q: 'スイッチ を オン に すると、クリップ は どう なる と おもう？', c: ['でんじしゃく に つく', 'うごかない', 'わからない'], result: sess => has(sess, o => o.t === 'em_pull') ? 0 : null },
    setup: () => [I('bat', 'battery', 0.07, 0.21), I('sw', 'switch', 0.18, 0.215), I('coil', 'coil', 0.12, 0.10), I('c1', 'clip', 0.178, 0.096), I('c2', 'clip', 0.181, 0.118, 0.3), I('c3', 'clip', 0.235, 0.06), I('n1', 'nail', 0.05, 0.10)],
    connections: () => [C('bat', 'pos', 'sw', 'a'), C('sw', 'b', 'coil', 'b'), C('coil', 'a', 'bat', 'neg')], locked: ['bat', 'sw'], palette: [], goal: 'e04',
    guide: 'スイッチ を タップ して オン に して みよう。クリップ は どう なる かな？',
    hints: ['スイッチ を タップ すると オン・オフ が かわるよ。', 'クリップ が ついたら、スイッチ を オフ に して みよう。', 'でんじしゃく を ドラッグ して、クリップ に ちかづけて みよう。'],
    explain: { kid: 'でんき を ながす と でんじしゃく に なって クリップ が ついたね。でんき を きる と じしゃく で なくなる よ。', adv: 'コイルに電流が流れると磁場ができ、鉄心が磁化されて電磁石になります。電流を切ると磁場は消えます（鉄心に残るわずかな磁気は無視しています）。' },
    check: { q: 'でんじしゃく の でんき を きる と どう なる？', c: ['じしゃく で なくなる', 'もっと つよく なる', 'かわらない'], a: 0 },
    discoveryIds: ['em_make', 'em_off'], rewardStars: 2, next: 'EM04' },
  { id: 'E05', labId: 'electricity', title: 'LED を ひからせよう', icon: '🔴',
    question: 'LED（はっこう ダイオード）は どう つなぐ と ひかる かな？',
    predict: { q: 'LED の むき を ぎゃく に すると、どう なる と おもう？', c: ['ひかる', 'ひからない', 'わからない'], result: sess => has(sess, o => o.t === 'led_lit') ? 0 : null },
    setup: () => [I('b1', 'battery', 0.07, 0.205), I('b2', 'battery', 0.16, 0.205), I('L', 'led', 0.20, 0.08)],
    connections: () => [C('b1', 'pos', 'b2', 'neg'), C('b2', 'pos', 'L', 'k'), C('L', 'a', 'b1', 'neg')], locked: ['b1', 'b2'], palette: [], goal: 'led_dir',
    guide: 'LED が ひからない…。LED を タップ して「むき を ぎゃく に する」を おして みよう。',
    hints: ['LED を タップ すると、したに ボタン が でるよ。', 'LED の ながい あし（＋）を、でんち の ＋ がわ に つなぐ と どう なる かな？'],
    explain: { kid: 'LED は ながい あし（＋）を でんち の ＋ がわ に つないだ とき だけ ひかったね。むき が だいじ なんだ。', adv: 'LEDは順方向（アノード→カソード）にだけ電流を流すダイオードです。逆向きでは電流がほとんど流れません。' },
    check: { q: 'LED を ひからせる とき に だいじ な こと は？', c: ['むき を まちがえない こと', 'でんせん を ながく する こと', 'でんち の いろ'], a: 0 },
    discoveryIds: ['led_dir'], rewardStars: 2, next: 'EM08' },
  { id: 'E06', labId: 'electricity', title: 'けんりゅうけい で しらべよう', icon: '🎚',
    question: 'けんりゅうけい の はり は、なに を おしえて くれる かな？',
    predict: { q: 'でんち の むき を ぎゃく に すると、けんりゅうけい の はり は？', c: ['ぎゃく に ふれる', 'おなじ ほう に ふれる', 'ふれない'], result: sess => has(sess, o => o.t === 'galv_dir') ? 0 : null },
    setup: () => [I('bat', 'battery', 0.09, 0.20), I('G', 'galv', 0.15, 0.085), I('L', 'bulb', 0.245, 0.16)],
    connections: () => [C('bat', 'pos', 'G', 'a'), C('G', 'b', 'L', 'a'), C('L', 'b', 'bat', 'neg')], locked: ['G', 'L'], palette: [], goal: 'galv_dir',
    guide: 'けんりゅうけい の はり を みてね。でんち を タップ して「むき を ぎゃく に する」を おして みよう。',
    hints: ['でんち を タップ すると、したに ボタン が でるよ。', 'はり が どちら に ふれて いる か、まえ と くらべて みよう。'],
    explain: { kid: 'でんち の むき を かえる と、でんき の ながれる むき が ぎゃく に なって、はり も ぎゃく に ふれたね。', adv: '検流計の針は電流の向きによって左右に振れます。振れの大きさは電流の大きさを表します。' },
    check: { q: 'けんりゅうけい で わかる こと は？', c: ['でんき の ながれる むき と つよさ', 'でんち の いろ', 'でんせん の ながさ'], a: 0 },
    discoveryIds: ['galv_dir'], rewardStars: 2, next: 'EM07' },
  { id: 'E07', labId: 'electricity', title: 'モーター を まわそう', icon: '🌀',
    question: 'モーター に でんき を ながす と どう なる かな？',
    predict: { q: 'でんち の むき を ぎゃく に すると、モーター は？', c: ['ぎゃく に まわる', 'おなじ むき に まわる', 'とまる'], result: sess => has(sess, o => o.t === 'motor_rev') ? 0 : null },
    setup: () => [I('bat', 'battery', 0.09, 0.205), I('sw', 'switch', 0.20, 0.21), I('M', 'motor', 0.15, 0.085)],
    connections: () => [C('bat', 'pos', 'sw', 'a'), C('sw', 'b', 'M', 'b'), C('M', 'a', 'bat', 'neg')], locked: ['sw', 'M'], palette: [], goal: 'e07',
    guide: 'スイッチ を タップ して オン に しよう。まわったら、でんち の むき を ぎゃく に して みよう。',
    hints: ['スイッチ を タップ すると オン・オフ が かわるよ。', 'でんち を タップ すると「むき を ぎゃく に する」ボタン が でるよ。', 'はね の まわる むき を よく みてね。'],
    explain: { kid: 'でんき を ながす と モーター が まわって、でんき の むき を かえる と ぎゃく に まわったね。なかの でんじしゃく の N と S が いれかわる から だよ。', adv: '直流モーターは電磁石と永久磁石の力で回ります。電流の向きを逆にすると回転方向が逆になります。' },
    check: { q: 'モーター の なか に ある の は？', c: ['でんじしゃく と じしゃく', 'まめでんきゅう', 'えんぴつ の しん'], a: 0 },
    discoveryIds: ['motor_spin', 'motor_rev'], rewardStars: 2, next: 'EM10' },
];

/* ---------- けんきゅう ミッション ---------- */
const missions = [
  { id: 'EM01', labId: 'electricity', title: 'くらい へや に あかり を つけよう', icon: '🏠', aim: 'へや の でんきゅう を ひからせよう',
    description: 'くらい へや の まめでんきゅう を ひからせて、へや を あかるく しよう！ どうぐ は じぶん で えらんで ね。',
    zones: [{ kind: 'room', x: 0.15, y: 0.02, w: 0.13, h: 0.12 }],
    setup: () => [I('rb', 'bulb', 0.215, 0.08), I('bat', 'battery', 0.08, 0.20)], locked: ['rb'], palette: ['battery', 'switch'], goal: 'room_lit',
    hints: ['でんち と へや の でんきゅう を でんせん で つなごう。', '＋ → でんきゅう → － の わ が できて いる かな？'],
    explain: { kid: 'でんせん を のばせば、はなれた へや にも あかり を とどけられる ね。', adv: '導線の抵抗は小さいため、離れた場所にも電気エネルギーを届けられます。' }, rewardStars: 3 },
  { id: 'EM02', labId: 'electricity', title: 'スイッチ で あかり を けせる ように しよう', icon: '🔘', aim: 'スイッチ で つけたり けしたり しよう',
    description: 'スイッチ を つかって、まめでんきゅう を つけたり けしたり できる かいろ を つくろう！',
    setup: () => [I('bat', 'battery', 0.08, 0.20), I('L', 'bulb', 0.15, 0.07), I('sw', 'switch', 0.22, 0.19)], palette: ['battery', 'bulb', 'switch'], goal: 'switch_ctrl',
    hints: ['まず まめでんきゅう が ひかる わ を つくろう。', 'その わ の とちゅう に スイッチ を いれよう。', 'スイッチ を タップ して オン・オフ して みよう。'],
    explain: { kid: 'スイッチ を かいろ の とちゅう に いれる と、とおりみち を きったり つないだり できる ね。', adv: 'スイッチを回路に直列に入れると、回路の開閉を制御できます。' }, rewardStars: 3 },
  { id: 'EM03', labId: 'electricity', title: 'かたほう を はずしても きえない あかり', icon: '💡', aim: 'でんきゅう 2つ を ひからせよう', rule: 'かたほう を はずしても きえない',
    description: 'まめでんきゅう 2つ を ひからせよう。ただし、どちら か を はずしても もう かたほう が ひかり つづける ように！',
    setup: () => [I('bat', 'battery', 0.15, 0.21), I('L1', 'bulb', 0.08, 0.08), I('L2', 'bulb', 0.22, 0.08)], palette: ['battery', 'switch'], goal: 'parallel_ok',
    hints: ['1ぽん の みち に ならべる と、かたほう を はずした とき もう かたほう も きえちゃう よ。', 'でんきゅう ひとつ ひとつ に、でんち から の わ を つくって みよう。'],
    explain: { kid: 'みち を わけて つなぐ（へいれつ）と、かたほう が きれても もう かたほう は ひかる ね。おうち の でんき も この つなぎかた だよ。', adv: '並列回路では各負荷が独立した経路を持つため、一方を外しても他方の電流は保たれます。家庭の配線も並列です。' }, rewardStars: 3 },
  { id: 'EM04', labId: 'electricity', title: 'でんじしゃく で クリップ を はこぼう', icon: '📎', aim: 'クリップ 3こ を はこ へ はこぼう', rule: 'クリップ には さわれない',
    description: 'ひだり の クリップ を、でんじしゃく で みぎ の はこ へ はこぼう。クリップ には さわれないよ。',
    zones: [{ kind: 'box', x: 0.185, y: 0.02, w: 0.105, h: 0.11, label: 'はこ' }],
    setup: () => [I('bat', 'battery', 0.06, 0.215), I('sw', 'switch', 0.16, 0.22), I('coil', 'coil', 0.15, 0.14), I('c1', 'clip', 0.035, 0.055), I('c2', 'clip', 0.04, 0.075, 0.3), I('c3', 'clip', 0.033, 0.095, -0.3)],
    connections: () => [C('bat', 'pos', 'sw', 'a'), C('sw', 'b', 'coil', 'b'), C('coil', 'a', 'bat', 'neg')], locked: ['c1', 'c2', 'c3'], palette: [], goal: 'em_carry',
    hints: ['スイッチ オン で クリップ を つけて、でんじしゃく ごと はこ へ はこぼう。', 'はこ の うえ で スイッチ を オフ に すると はなれる よ。'],
    explain: { kid: 'でんき を つけたり けしたり して、すきな ところ で はなせる のが でんじしゃく の べんりな ところ だね。', adv: 'クレーンで鉄くずを運ぶ電磁石も、電流のオン・オフで鉄をつかんだり離したりしています。' }, rewardStars: 3 },
  { id: 'EM05', labId: 'electricity', title: 'ほういじしん の はり を ぎゃく に しよう', icon: '🧭', aim: 'はり の むき を ぎゃく に しよう', rule: 'でんじしゃく と ほういじしん は うごかせない',
    description: 'でんじしゃく の そば の ほういじしん。はり が いま と ぎゃく を むく ように しよう！',
    setup: () => [I('bat', 'battery', 0.08, 0.21), I('coil', 'coil', 0.13, 0.10), I('cmp', 'compass', 0.195, 0.10)],
    connections: () => [C('bat', 'pos', 'coil', 'a'), C('coil', 'b', 'bat', 'neg')], locked: ['coil', 'cmp'], palette: ['battery', 'switch'], goal: 'em_reverse',
    hints: ['でんき の ながれる むき を ぎゃく に すると どう なる かな？', 'でんせん を はずして、でんち の ＋ と － を いれかえて つなぎなおして みよう。'],
    explain: { kid: 'でんき の むき を ぎゃく に すると、でんじしゃく の N と S が いれかわる んだね。', adv: '電磁石の極は電流の向きで決まります（右ねじの法則）。' }, rewardStars: 3 },
  { id: 'EM06', labId: 'electricity', title: 'とおく の クリップ を ひきよせよう', icon: '💪', aim: 'とおく の クリップ を ひきよせよう', rule: 'でんじしゃく と クリップ は うごかせない',
    description: 'でんじしゃく から すこし はなれた クリップ。いまの でんじしゃく では とどかない。つよく して ひきよせよう！',
    setup: () => [I('bat', 'battery', 0.06, 0.21), I('coil', 'coil', 0.12, 0.12), I('far', 'clip', 0.194, 0.12)],
    connections: () => [C('bat', 'pos', 'coil', 'a'), C('coil', 'b', 'bat', 'neg')], locked: ['coil', 'far'], palette: ['battery', 'switch'], goal: 'em_far',
    hints: ['いまの ままでは ちから が たりない みたい。', 'でんじしゃく を えらぶ と「まきかず」を かえられる よ。', 'でんち を ふやして ちょくれつ に つないで みよう。'],
    explain: { kid: 'まきかず を ふやしたり、でんち を ふやして でんき を たくさん ながしたり すると、でんじしゃく は つよく なるね。', adv: '電磁石の強さは「巻数×電流」に比例します。巻数を2倍にすると約2倍、電池を直列にして電流を増やしても強くなります。' }, rewardStars: 3 },
  { id: 'EM07', labId: 'electricity', title: 'LED と まめでんきゅう、でんき を たくさん つかう の は？', icon: '⚖', aim: 'LED と まめでんきゅう の でんき を はかろう', rule: 'けんりゅうけい で くらべる',
    description: 'けんりゅうけい を つかって、LED と まめでんきゅう に ながれる でんき を くらべよう。どっち が たくさん つかう かな？',
    setup: () => [I('b1', 'battery', 0.06, 0.215), I('b2', 'battery', 0.14, 0.215), I('G', 'galv', 0.15, 0.08), I('L', 'led', 0.05, 0.08), I('B', 'bulb', 0.25, 0.09)],
    connections: () => [C('b1', 'pos', 'b2', 'neg')], locked: ['G'], palette: ['battery', 'switch'], goal: 'meter_both',
    hints: ['けんりゅうけい は かいろ の とちゅう に いれて つなぐ よ。', 'でんち → けんりゅうけい → LED → でんち の わ を つくって みよう。', 'つぎ は LED の かわり に まめでんきゅう を つないで みよう。'],
    explain: { kid: 'LED は まめでんきゅう より ずっと すこし の でんき で ひかる ね。', adv: '豆電球は約0.5 A、LEDは約20 mAで光ります。LEDは電気を光に変える効率が高いのです。' }, rewardStars: 3 },
  { id: 'EM08', labId: 'electricity', title: 'ひからない LED を ひからせよう', icon: '🔴', aim: 'LED を ひからせよう',
    description: 'LED を ただしい むき に つないだ のに、ひからない！ どう すれば ひかる かな？',
    setup: () => [I('bat', 'battery', 0.08, 0.205), I('L', 'led', 0.20, 0.08)],
    connections: () => [C('bat', 'pos', 'L', 'a'), C('L', 'k', 'bat', 'neg')], locked: ['L'], palette: ['battery', 'switch'], goal: 'led_lit',
    hints: ['LED を タップ すると、いま の ようす が わかる よ。', 'でんあつ が たりない みたい。でんち を ふやして みよう。', 'でんち 2こ を ＋ と － で たて に つなごう（ちょくれつ）。'],
    explain: { kid: 'LED は でんち 1こ では ちから が たりなくて、2こ を ちょくれつ に したら ひかった ね。', adv: '赤色LEDの順方向電圧は約1.8 Vで、乾電池1個（1.5 V）では電流が流れません。' }, rewardStars: 3 },
  { id: 'EM09', labId: 'electricity', title: 'でんあつけい で でんち を はかろう', icon: '📏', aim: 'でんち 1こ と 2こ の でんあつ を はかろう',
    description: 'でんあつけい を でんち の ＋ と － に つなぐ と、でんあつ が はかれる よ。でんち 1こ と、2こ ちょくれつ の とき を はかろう！',
    setup: () => [I('b1', 'battery', 0.07, 0.20), I('b2', 'battery', 0.17, 0.20), I('V', 'voltm', 0.15, 0.08)], locked: ['V'], palette: ['battery'], goal: 'volt_add',
    hints: ['でんあつけい の ＋ を でんち の ＋ に、－ を － に つなごう。', 'つぎ は でんち 2こ を ちょくれつ に して、はしっこ の ＋ と － を はかって みよう。'],
    explain: { kid: 'でんち 1こ は 1.5 V、2こ ちょくれつ で 3 V。でんあつ が たしざん に なる ね。', adv: '直列電池の電圧は和になります。電圧計は回路に並列につなぎ、ほとんど電流を流しません（内部抵抗が非常に大きい）。' }, rewardStars: 3 },
  { id: 'EM10', labId: 'electricity', title: 'せんぷうき を はやく まわそう', icon: '🌀', aim: 'モーター を「はやい！」に しよう', rule: 'モーター は うごかせない',
    description: 'あつい ひ の せんぷうき。いまの ままでは ゆるい かぜ…。モーター を もっと はやく まわそう！',
    setup: () => [I('bat', 'battery', 0.08, 0.205), I('M', 'motor', 0.17, 0.085)],
    connections: () => [C('bat', 'pos', 'M', 'b'), C('M', 'a', 'bat', 'neg')], locked: ['M'], palette: ['battery', 'switch'], goal: 'motor_fast',
    hints: ['モーター を タップ すると、いま の はやさ が わかるよ。', 'でんき を たくさん ながす には どう したら いい かな？', 'でんち 2こ を ＋ と － で たて に つなごう（ちょくれつ）。'],
    explain: { kid: 'でんち を ちょくれつ に して でんき を たくさん ながす と、モーター は はやく まわる ね。', adv: '電圧を2倍にすると電流が増え、回転が速くなります。' }, rewardStars: 3 },
  { id: 'EM11', labId: 'electricity', title: 'モーター を ゆっくり まわそう', icon: '🐢', aim: 'モーター を「ゆっくり」まわそう', rule: 'とめては だめ',
    description: 'はやすぎて かざぐるま が とんで いきそう！ とめずに、ゆっくり まわる ように しよう。',
    setup: () => [I('b1', 'battery', 0.06, 0.21), I('b2', 'battery', 0.15, 0.21), I('M', 'motor', 0.17, 0.085)],
    connections: () => [C('b1', 'pos', 'b2', 'neg'), C('b2', 'pos', 'M', 'b'), C('M', 'a', 'b1', 'neg')], locked: ['M'], palette: ['bulb', 'battery', 'switch'], goal: 'motor_slow',
    hints: ['でんち を へらす だけ だと、まだ はやい かも。', 'でんき を ながれにくく する もの を、とちゅう に いれて みよう。', 'まめでんきゅう を モーター と 1ぽん の みち に ならべて（ちょくれつ）みよう。'],
    explain: { kid: 'まめでんきゅう を とちゅう に いれる と でんき が ながれにくく なって、モーター が ゆっくり まわった ね。', adv: '直列に抵抗を入れると電流が減り、モーターの回転が遅くなります。' }, rewardStars: 3 },
];

function observeHTML(sess) {
  if (sess.def && sess.def.id === 'E03') {
    const r = matRes(sess);
    return `<div class="obsgrid">${SAMPLES.map(k => `<span class="${k in r ? (r[k] ? 'yes' : 'no') : ''}"><img src="${sess.thumb(INST[k])}" alt=""><em>${INST[k].name}</em><i>${k in r ? (r[k] ? MARK.lit : MARK.dark) : MARK.wait}</i><b>${k in r ? (r[k] ? 'とおす' : 'とおさない') : ''}</b></span>`).join('')}</div>`;
  }
  return '';
}

export default {
  id: 'electricity', name: 'でんき の けんきゅうしつ', short: 'でんき', color: '#e0a020', bg: '#fff3d0', desk: DESK, deskStyle: 'board',
  instruments: INST, palette: ['battery', 'bulb', 'switch', 'stand', 'led', 'galv', 'voltm', 'motor', 'coil', 'clip', 'nail', 'compass', 'bar_magnet', ...SAMPLES], experiments, missions, discoveries, conditions, createSim, observeHTML, portWorld,
  freeTools: [{ id: 'flow', label: 'でんき の ながれ を みる（せつめい よう の しるし）', def: true }, { id: 'field', label: 'さてつ（じば の むき）', def: false }], electrical: true,
};
