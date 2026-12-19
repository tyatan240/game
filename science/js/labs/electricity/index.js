/* でんきの けんきゅうしつ：どうぐ・じっけん・ミッション・はっけん と、かいろ の シミュレーション（かわった とき だけ けいさん）。 */
import { solveCircuit, groups } from './circuit.js';
import { MARK } from '../../ui/pics.js';
import { INSTRUMENTS, INST, BULB } from './instruments.js';
import { MATERIALS } from '../../core/materials.js';
import { localToWorld, worldToLocal } from '../../core/rigid.js';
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
    else { r.I = I; r.V = sol.V.get(e.a) - sol.V.get(e.b); r.R = e.R; if (d.id === 'bulb') { r.P = I * I * e.R; r.bright = r.P / BULB.Prated; } }
  }
  for (const inst of ws.instances) { if (!out.inst[inst.instanceId]) out.inst[inst.instanceId] = { I: 0, V: 0, bright: 0 }; }
  return out;
}
const litOf = (ws, R, th = 0.08) => ws.instances.filter(i => i.instrumentId === 'bulb' && !i.state.broken && (R.inst[i.instanceId].bright || 0) > th).map(i => i.instanceId);

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const sim = { realtime: false, R: null, flowT: 0, warn: null, paths: new Map() };
  sim.update = (why) => {
    const ws = sess.ws;
    let R = evaluate(ws);
    // でんきゅう が きれる（ていかく の 2.5ばい を こえた）
    for (let k = 0; k < 4 && R.ok; k++) {
      const burn = ws.instances.find(i => i.instrumentId === 'bulb' && !i.state.broken && (R.inst[i.instanceId].P || 0) > BULB.Prated * BULB.burn);
      if (!burn) break; burn.state.broken = true; sess.emit({ t: 'burn', key: 'burn' }); sess.toast && sess.toast('まめでんきゅう が きれちゃった！ でんあつ が たかすぎた みたい'); R = evaluate(ws);
    }
    sim.R = R; sim.warn = null;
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
  instruments: INST, palette: ['battery', 'bulb', 'switch', 'stand', ...SAMPLES], experiments, missions, discoveries, conditions, createSim, observeHTML, portWorld,
  freeTools: [{ id: 'flow', label: 'でんき の ながれ を みる（せつめい よう の しるし）', def: true }], electrical: true,
};
