/* じしゃくの けんきゅうしつ：どうぐ・じっけん・ミッション・はっけん と、シミュレーション（まいフレーム うごく）。 */
import { MATERIALS, G } from '../../core/materials.js';
import { MARK } from '../../ui/pics.js';
import { makeBody, stepBodies, worldToLocal } from '../../core/rigid.js';
import { applyMagneticForces, fieldAt, stepNeedle, polesOf, EARTH } from './physics.js';
import { INSTRUMENTS, INST } from './instruments.js';
import { rr, fillStroke, text } from '../../core/draw.js';

const DESK = { w: 0.34, h: 0.30 };
const mm = v => v / 1000;
const shapeM = s => s.type === 'circle' ? { type: 'circle', r: mm(s.r) } : { type: 'box', w: mm(s.w), h: mm(s.h) };

// とうめいな いた（ミッション よう。うごかない・じしゃくに つかない）
const acrylic = { id: 'acrylic_wall', labId: 'magnet', category: 'tool', name: 'とうめいな いた', fixed: true, mat: 'plastic', shape: { type: 'box', w: 220, h: 5 }, mass: 0.05,
  draw: ctx => { rr(ctx, -110, -2.5, 220, 5, 1.5); fillStroke(ctx, 'rgba(160,215,255,.55)', '#6fb2e0', 0.8); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-105, -1.6, 200, 0.8); },
  desc: 'とうめいな アクリルの いた。うごかないよ。', principle: 'じしゃく の ちから は、いた を とおりぬけて とどくよ。', adv: '非磁性体の板は磁場をほとんど乱さないため、板越しでも磁気力が働きます。' };
acrylic.vol = acrylic.mass / MATERIALS.plastic.rho;
const ALL = [...INSTRUMENTS, acrylic];
const DEF = Object.fromEntries(ALL.map(d => [d.id, d]));
const SAMPLES = ['nail', 'clip', 'copper_plate', 'aluminum_plate', 'wood_block', 'paper', 'plastic_block'];

const I = (id, instrumentId, x, y, rotation = 0, extra = {}) => ({ instanceId: id, instrumentId, position: { x, y }, rotation, parameters: {}, state: {}, ...extra });

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const tr = new Map();   // instanceId → きろく（リセット しても のこす）
  const trOf = id => { if (!tr.has(id)) tr.set(id, { moved: 0, nearT: 0, farT: 0, farStill: false, sent: {}, touched: false, F: 0 }); return tr.get(id); };
  const sim = { realtime: true, entries: [], mres: null, time: 0, tr: trOf };
  const zones = (sess.def && sess.def.zones) || [];
  const inZone = (x, y, z) => x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;
  const muOf = b => zones.some(z => z.kind === 'sand' && inZone(b.x, b.y, z)) ? { s: 1.2, k: 1.0 } : { s: 0.3, k: 0.25 };
  sim.zones = zones; sim.inZone = inZone;

  sim.reset = () => {
    const drag = sim.entries.find(e => e.body.kinematic);
    sim.entries = sess.ws.instances.map(inst => {
      const def = DEF[inst.instrumentId]; if (!def) return null;
      const body = makeBody({ id: inst.instanceId, x: inst.position.x, y: inst.position.y, a: inst.rotation, m: def.mass, shape: shapeM(def.shape), fixed: !!def.fixed });
      if (def.compass && inst.state.needle == null) inst.state.needle = -Math.PI / 2;
      return { inst, def, body, mat: def.mat ? MATERIALS[def.mat] : null, vol: def.vol, tr: trOf(inst.instanceId) };
    }).filter(Boolean);
    if (drag) { const e = sim.entries.find(x => x.inst.instanceId === drag.inst.instanceId); if (e) { e.body.kinematic = true; e.body.target = drag.body.target; } }
  };
  sim.entry = id => sim.entries.find(e => e.inst.instanceId === id);
  sim.setDrag = (id, x, y) => { const e = sim.entry(id); if (!e) return; e.body.kinematic = true; e.body.target = { x, y }; };
  sim.endDrag = id => { const e = sim.entry(id); if (!e) return; e.body.kinematic = false; e.body.target = null; e.body.vx = e.body.vy = e.body.w = 0; };
  sim.update = () => sim.reset();

  sim.step = dt => {
    sim.time += dt;
    const E = sim.entries, mags = E.filter(e => e.def.magnet), objs = E.filter(e => e.mat && !e.def.fixed);
    const res = applyMagneticForces(mags, objs); sim.mres = res;
    stepBodies(E.map(e => e.body), dt, { bounds: { x0: 0, y0: 0, x1: DESK.w, y1: DESK.h }, mu: muOf, restitution: 0.05, contactMu: 0.3 });
    for (const e of E) { e.inst.position.x = e.body.x; e.inst.position.y = e.body.y; e.inst.rotation = e.body.a; }
    for (const e of E) if (e.def.compass) stepNeedle(e.inst.state, fieldAt(e.body.x, e.body.y, res.poles), dt);
    observe(res, dt);
  };

  function gapToMagnet(e, mags) {
    let best = Infinity, who = null;
    const ext = e.def.shape.type === 'circle' ? mm(e.def.shape.r) : Math.min(mm(e.def.shape.w), mm(e.def.shape.h)) / 2;
    for (const M of mags) {
      const l = worldToLocal(M.body, e.body.x, e.body.y), hw = mm(M.def.shape.w) / 2, hh = mm(M.def.shape.h) / 2;
      const d = Math.hypot(l.x - Math.max(-hw, Math.min(hw, l.x)), l.y - Math.max(-hh, Math.min(hh, l.y))) - ext;
      if (d < best) { best = d; who = M; }
    }
    return { gap: best, who };
  }
  function observe(res, dt) {
    const E = sim.entries, mags = E.filter(e => e.def.magnet), isMag = id => mags.some(m => m.inst.instanceId === id);
    for (const e of E) { if (e.body.touching.size && !e.def.fixed) e.tr.touched = true; }
    // ためした もの（ついた・つかない）
    for (const e of E) {
      if (!e.mat || e.def.magnet || e.def.fixed || !mags.length) continue;
      const f = res.induced.get(e.inst.instanceId) || { fx: 0, fy: 0 }, F = Math.hypot(f.fx, f.fy); e.tr.F = F;
      const fric = muOf(e.body).s * e.def.mass * G;
      if (!e.body.kinematic && F > 0.5 * fric) e.tr.moved += Math.hypot(e.body.x - e.body.px, e.body.y - e.body.py);
      const touchMag = [...e.body.touching].some(isMag);
      const pulled = e.tr.moved > 0.004 || (touchMag && F > fric);
      const { gap, who } = gapToMagnet(e, mags), near = gap < 0.012 || touchMag;
      if (near) e.tr.nearT += dt;
      const kind = e.inst.instrumentId;
      if (pulled && !e.tr.sent.p) { e.tr.sent.p = 1; sess.emit({ t: 'sample', inst: kind, mat: e.def.mat, pulled: true, key: 'sample1:' + e.inst.instanceId }); if (e.tr.farStill && e.def.mat === 'iron') sess.emit({ t: 'distance', key: 'distance' }); }
      if (!pulled && !e.tr.sent.n && e.tr.nearT > 0.6) { e.tr.sent.n = 1; sess.emit({ t: 'sample', inst: kind, mat: e.def.mat, pulled: false, key: 'sample0:' + e.inst.instanceId }); }
      // とおい と うごかない（てつ）
      if (e.def.mat === 'iron' && !pulled && who) {
        const d = Math.min(...polesOf(who).map(p => Math.hypot(p.x - e.body.x, p.y - e.body.y)));
        if (d > 0.03 && d < 0.08 && Math.hypot(e.body.vx, e.body.vy) < 1e-3) { e.tr.farT += dt; if (e.tr.farT > 0.6) e.tr.farStill = true; }
      }
    }
    // じしゃく どうし（ひきあう・しりぞけあう）
    for (const A of mags) for (const B of mags) {
      if (A === B || B.body.kinematic) continue;
      const f = res.pair.get(A.inst.instanceId + '|' + B.inst.instanceId); if (!f) continue;
      const F = Math.hypot(f.fx, f.fy), sp = Math.hypot(B.body.vx, B.body.vy);
      if (F < muOf(B.body).s * B.def.mass * G * 1.05 || sp < 0.01) continue;
      const pa = polesOf(A), pb = polesOf(B); let best = null;
      for (const p of pa) for (const q of pb) { const d = Math.hypot(p.x - q.x, p.y - q.y); if (!best || d < best.d) best = { d, l: [p.n, q.n].sort().join('-') }; }
      const kind = f.fx * (A.body.x - B.body.x) + f.fy * (A.body.y - B.body.y) > 0 ? 'attract' : 'repel';
      sess.emit({ t: 'pair', kind, poles: best.l, key: `pair:${kind}:${best.l}` });
    }
    // ほういじしん
    for (const e of E) {
      if (!e.def.compass || !mags.length) continue;
      const B0 = fieldAt(e.body.x, e.body.y, res.poles, false), Bm = Math.hypot(B0.x, B0.y);
      let d = e.inst.state.needle + Math.PI / 2; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
      if (Bm > 1e-4 && d > 0.6) sess.emit({ t: 'compass', key: 'compass' });
    }
  }

  /* ---------- え（つくえの うえ・した）---------- */
  sim.drawUnder = (ctx, V) => {
    for (const z of zones) {
      if (z.kind !== 'sand') continue;
      const p = V.toPx(z.x, z.y), w = z.w * V.s, h = z.h * V.s;
      ctx.save(); rr(ctx, p.x, p.y, w, h, 14); ctx.fillStyle = '#f3dca4'; ctx.fill(); ctx.strokeStyle = '#d2b26a'; ctx.lineWidth = 3; ctx.stroke(); ctx.clip();
      let r = 7; ctx.fillStyle = 'rgba(180,140,70,.35)';
      for (let i = 0; i < 260; i++) { r = (r * 9301 + 49297) % 233280; const u = r / 233280; r = (r * 9301 + 49297) % 233280; const v = r / 233280; ctx.fillRect(p.x + u * w, p.y + v * h, 2, 2); }
      text(ctx, 'すなば', p.x + w - 34, p.y + 16, 14, '#b08a3a'); ctx.restore();
    }
  };
  // さてつ（じば の むき を ちいさな せん で みせる。ていせいてき な かしか）
  sim.drawField = (ctx, V, opt) => {
    const res = sim.mres; if (!res) return;
    if (opt.field && res.poles.length) {
      const step = Math.max(9, V.s * 0.008);
      ctx.save(); ctx.lineCap = 'round';
      for (let py = V.oy + step / 2; py < V.oy + DESK.h * V.s; py += step) for (let px = V.ox + step / 2; px < V.ox + DESK.w * V.s; px += step) {
        const w = V.toM(px, py), B = fieldAt(w.x, w.y, res.poles, false), Bm = Math.hypot(B.x, B.y);
        if (Bm < 4e-4) continue;
        const a = Math.min(0.9, 0.15 + Math.log10(Bm / 4e-4) * 0.35), L = step * 0.42, ux = B.x / Bm * L, uy = B.y / Bm * L;
        ctx.strokeStyle = `rgba(60,60,70,${a})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(px - ux, py - uy); ctx.lineTo(px + ux, py + uy); ctx.stroke();
      }
      ctx.restore();
    }
  };
  // じょうきゅう：えらんだ もの に はたらく じきてきな ちから の やじるし
  sim.drawOver = (ctx, V, opt) => {
    const res = sim.mres; if (!res) return;
    if (opt.adv && opt.sel) {
      const e = sim.entry(opt.sel); if (!e) return;
      let f = res.induced.get(e.inst.instanceId);
      if (e.def.magnet) { let fx = 0, fy = 0; for (const [k, v] of res.pair) if (k.endsWith('|' + e.inst.instanceId)) { fx += v.fx; fy += v.fy; } f = { fx, fy }; }
      if (!f) return; const F = Math.hypot(f.fx, f.fy); if (F < 1e-4) return;
      const p = V.toPx(e.body.x, e.body.y), L = Math.min(90, 18 + Math.log10(F / 1e-4) * 22), ux = f.fx / F, uy = f.fy / F;
      ctx.save(); ctx.strokeStyle = '#e0407a'; ctx.fillStyle = '#e0407a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + ux * L, p.y + uy * L); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x + ux * (L + 10), p.y + uy * (L + 10)); ctx.lineTo(p.x + ux * L - uy * 7, p.y + uy * L + ux * 7); ctx.lineTo(p.x + ux * L + uy * 7, p.y + uy * L - ux * 7); ctx.fill(); ctx.restore();
    }
  };

  /* ---------- そくてい（インスペクタ）---------- */
  sim.info = (inst, adv) => {
    const e = sim.entry(inst.instanceId), res = sim.mres; if (!e || !res) return '';
    if (e.def.compass) {
      const B = fieldAt(e.body.x, e.body.y, res.poles), Bm = Math.hypot(B.x, B.y);
      const deg = Math.round(((Math.atan2(B.x, -B.y) * 180 / Math.PI) + 360) % 360);
      return adv ? `じば：${(Bm * 1000).toFixed(3)} mT（ちきゅう ${Math.abs(EARTH.y * 1000).toFixed(2)} mT こみ）・むき：きた から ${deg}°` : `はり の あかい ほう が じば の むき を さして いるよ`;
    }
    if (e.def.magnet) {
      let fx = 0, fy = 0; for (const [k, v] of res.pair) if (k.endsWith('|' + inst.instanceId)) { fx += v.fx; fy += v.fy; }
      return adv ? `ほかの じしゃく から の ちから：${Math.hypot(fx, fy).toFixed(3)} N（まさつ ${(0.3 * e.def.mass * G).toFixed(3)} N を こえると うごく）` : 'あか が Nきょく、あお が Sきょく';
    }
    if (!e.mat) return '';
    const mags = sim.entries.filter(x => x.def.magnet); if (!mags.length) return 'じしゃく が ないよ';
    const F = e.tr.F, fric = muOf(e.body).s * e.def.mass * G, g = gapToMagnet(e, mags).gap;
    if (adv) return `じきてきな ちから：${F < 1e-6 ? F.toExponential(1) : F.toFixed(4)} N ／ まさつ：${fric.toFixed(4)} N ／ じしゃく まで：${Math.max(0, g * 100).toFixed(1)} cm`;
    const r = F / fric; return `じしゃく の ちから：${r > 1 ? 'つよい！ ⭐⭐⭐' : r > 0.3 ? 'すこし ⭐⭐' : r > 0.01 ? 'よわい ⭐' : 'ほとんど ない'}`;
  };
  sim.reset();
  return sim;
}

/* ---------- けっか の まとめ ---------- */
const results = sess => { const r = {}; for (const o of sess.obs) if (o.t === 'sample') r[o.inst] = r[o.inst] || o.pulled; return r; };
const has = (sess, f) => sess.obs.some(f);
const disp = (sess, id) => { const e = sess.sim && sess.sim.entry(id), o = sess.origin && sess.origin[id]; return e && o ? Math.hypot(e.body.x - o.x, e.body.y - o.y) : 0; };
const matRes = sess => { const r = {}; for (const o of sess.obs) if (o.t === 'sample') r[o.mat] = r[o.mat] || o.pulled; return r; };

const conditions = {
  m01_all: sess => { const r = results(sess), n = SAMPLES.filter(k => k in r).length; return { done: n === SAMPLES.length, text: `ためした もの ${n} / ${SAMPLES.length}` }; },
  m02_both: sess => { const a = has(sess, o => o.t === 'pair' && o.kind === 'attract'), r = has(sess, o => o.t === 'pair' && o.kind === 'repel'); return { done: a && r, text: `ひきあう ${a ? '✔' : '…'}　しりぞけあう ${r ? '✔' : '…'}` }; },
  clip_far: sess => { const d = disp(sess, 'clip1'); return { done: d >= 0.05, text: `クリップ が うごいた きょり ${(d * 100).toFixed(1)} cm / 5 cm` }; },
  push_no_touch: sess => { const e = sess.sim && sess.sim.entry('target'); const d = disp(sess, 'target'), t = e && e.tr.touched; return { done: d >= 0.03 && !t, fail: t ? 'じしゃく どうし が くっついちゃった！「やりなおし」で もういちど' : null, text: `うごいた きょり ${(d * 100).toFixed(1)} cm / 3 cm${t ? '（さわった）' : ''}` }; },
  sand_iron: sess => {
    const sim = sess.sim; if (!sim) return { done: false, text: '' }; const z = sim.zones[0];
    const iron = sim.entries.filter(e => e.def.mat === 'iron'), out = iron.filter(e => !sim.inZone(e.body.x, e.body.y, z));
    return { done: iron.length > 0 && out.length === iron.length, text: `とりだした てつ ${out.length} / ${iron.length}` };
  },
};

/* ---------- はっけん ---------- */
const MATN = k => MATERIALS[k].name;
const discoveries = [
  { id: 'mag_metal', labId: 'magnet', title: 'きんぞく でも、じしゃく に つかない もの が ある！', instruments: ['bar_magnet', 'nail', 'copper_plate', 'aluminum_plate'], missions: ['MM03'],
    cond: sess => { const r = matRes(sess); return r.iron === true && (r.copper === false || r.aluminum === false); },
    result: sess => { const r = matRes(sess); return ['iron', 'copper', 'aluminum'].filter(k => k in r).map(k => `${MATN(k)}：${r[k] ? 'ついた' : 'つかなかった'}`); },
    kid: 'きんぞく なら なんでも じしゃく に つく わけ では ないんだね。てつ は つくけど、どう や アルミ は つかないよ。',
    adv: '鉄などの強磁性体は磁石に強く引き寄せられます。銅やアルミニウムは、通常の磁石では目に見えるほど強く引き寄せられません（磁化率が鉄の100万分の1以下）。' },
  { id: 'mag_nonmetal', labId: 'magnet', title: 'き・かみ・プラスチック は じしゃく に つかない', instruments: ['bar_magnet', 'wood_block', 'paper', 'plastic_block'], missions: [],
    cond: sess => { const r = matRes(sess); return ['wood', 'paper', 'plastic'].filter(k => r[k] === false).length >= 2; },
    result: sess => { const r = matRes(sess); return ['wood', 'paper', 'plastic'].filter(k => k in r).map(k => `${MATN(k)}：${r[k] ? 'ついた' : 'つかなかった'}`); },
    kid: 'き・かみ・プラスチック は、じしゃく を ちかづけても うごかなかったね。',
    adv: '木・紙・プラスチックは弱い反磁性体で、磁石から受ける力はごくわずかです。机との摩擦に勝てないため動きません。' },
  { id: 'mag_attract', labId: 'magnet', title: 'N と S は ひきあう', instruments: ['bar_magnet'], missions: [],
    cond: sess => has(sess, o => o.t === 'pair' && o.kind === 'attract' && o.poles === 'N-S'), result: () => ['Nきょく と Sきょく を ちかづけたら、ひきあって くっついた'],
    kid: 'ちがう きょく どうし（N と S）は、ひっぱりあう よ。', adv: '異なる磁極どうしには引力が働きます。磁極の間の力は距離の2乗に反比例して強くなります（近似）。' },
  { id: 'mag_repel', labId: 'magnet', title: 'おなじ きょく は しりぞけあう', instruments: ['bar_magnet'], missions: ['MM02'],
    cond: sess => has(sess, o => o.t === 'pair' && o.kind === 'repel' && o.poles !== 'N-S'),
    result: sess => sess.obs.filter(o => o.t === 'pair' && o.kind === 'repel' && o.poles !== 'N-S').map(o => `${o.poles === 'N-N' ? 'N と N' : 'S と S'} を ちかづけたら、おしかえされた`).filter((v, i, a) => a.indexOf(v) === i),
    kid: 'おなじ きょく どうし（N と N、S と S）は、おしあう よ。さわらなくても ちから が はたらくんだね。', adv: '同じ磁極どうしには斥力が働きます。磁気力は離れていても働く「遠隔力」です。' },
  { id: 'mag_distance', labId: 'magnet', title: 'じしゃく は ちかい ほど つよい', instruments: ['bar_magnet', 'clip', 'nail'], missions: ['MM01'],
    cond: sess => has(sess, o => o.t === 'distance'), result: () => ['とおい ときは うごかなかった てつ が、ちかづけたら ひきよせられた'],
    kid: 'じしゃく の ちから は、はなれる と よわく なって、ちかい と つよく なるんだね。', adv: '磁場は磁極からの距離とともに急に弱くなります。鉄が受ける力 F＝m∇|B| が机の静止摩擦を超えたときだけ動き出します。' },
  { id: 'mag_compass', labId: 'magnet', title: 'ほういじしん は じしゃく で うごく', instruments: ['compass', 'bar_magnet'], missions: [],
    cond: sess => has(sess, o => o.t === 'compass'), result: () => ['じしゃく を ちかづけたら、はり の むき が かわった'],
    kid: 'ほういじしん の はり も ちいさな じしゃく。じしゃく を ちかづけると、そっち の じば の むき を さすよ。', adv: '方位磁針は普段、地球の磁場（地磁気）の向きを指します。近くの磁石の磁場の方が強いと、そちらを向きます。' },
];

/* ---------- じっけん ---------- */
const experiments = [
  { id: 'M01', labId: 'magnet', title: 'じしゃく に つく もの', icon: '🧲',
    question: 'きんぞく なら、なんでも じしゃく に つくのかな？',
    predict: { q: 'てつ・どう・アルミ…。きんぞく は ぜんぶ じしゃく に つく と おもう？', c: ['ぜんぶ つく', 'つかない きんぞく も ある', 'わからない'],
      result: sess => { const r = matRes(sess); return r.copper === false || r.aluminum === false ? 1 : r.copper || r.aluminum ? 0 : null; } },
    setup: () => [I('mag', 'bar_magnet', 0.17, 0.235), I('s1', 'nail', 0.06, 0.06), I('s2', 'clip', 0.17, 0.06), I('s3', 'copper_plate', 0.28, 0.06),
      I('s4', 'aluminum_plate', 0.06, 0.14), I('s5', 'wood_block', 0.17, 0.14), I('s6', 'paper', 0.28, 0.14), I('s7', 'plastic_block', 0.06, 0.205)],
    lockAll: false, palette: [], goal: 'm01_all',
    guide: 'じしゃく を ドラッグ して、ひとつずつ ちかづけて みよう。つく かな？',
    hints: ['じしゃく の はし（きょく）を ものに くっつく くらい ちかづけて みよう。', 'うごいたら「ついた」、ちかづけても うごかなければ「つかない」だよ。', 'まだ ためして いない もの は、したの ひょう で「…」に なって いるよ。'],
    explain: { kid: 'てつ（くぎ・クリップ）は じしゃく に ついたね。でも おなじ きんぞく でも、どう や アルミ は つかなかった！ き・かみ・プラスチック も つかないよ。', adv: '鉄は強磁性体で、磁石の磁場で磁化されて引き寄せられます。銅は反磁性、アルミニウムは常磁性で、その力は鉄の100万分の1以下です。' },
    check: { q: 'じしゃく に つく もの は どれ？', c: ['10えんだま（どう）', 'てつの くぎ', 'アルミの かん'], a: 1 },
    discoveryIds: ['mag_metal', 'mag_nonmetal'], rewardStars: 2, next: 'MM03' },
  { id: 'M02', labId: 'magnet', title: 'じしゃく の N と S', icon: '🧲',
    question: '2つ の じしゃく を ちかづけると、どう なるかな？',
    predict: { q: 'N と N を ちかづけると どう なる と おもう？', c: ['ひきあう', 'しりぞけあう（おしあう）', 'なにも おきない'], result: sess => has(sess, o => o.t === 'pair' && o.kind === 'repel' && o.poles !== 'N-S') ? 1 : null },
    setup: () => [I('m1', 'bar_magnet', 0.09, 0.15), I('m2', 'bar_magnet', 0.25, 0.15)], palette: [], goal: 'm02_both',
    guide: 'じしゃく を ちかづけたり、まるい ボタン で まわしたり して みよう。',
    hints: ['ひだり の じしゃく を みぎ へ ゆっくり ちかづけて みよう。', 'じしゃく を えらんで「↻」で まわす と、むかいあう きょく が かわるよ。', 'あか（N）どうし、あお（S）どうし を むかいあわせて ちかづけて みよう。'],
    explain: { kid: 'ちがう きょく（N と S）は ひきあって、おなじ きょく（N と N、S と S）は おしあう んだね。さわって いなくても ちから が はたらいたよ。', adv: '異なる磁極間には引力、同じ磁極間には斥力が働きます。どちらも距離が近いほど強く、離れていても働く力です。' },
    check: { q: 'S と S を ちかづけると どう なる？', c: ['ひきあう', 'しりぞけあう', 'くっついて はなれない'], a: 1 },
    discoveryIds: ['mag_attract', 'mag_repel'], rewardStars: 2, next: 'MM02' },
];

/* ---------- けんきゅう ミッション ---------- */
const missions = [
  { id: 'MM01', labId: 'magnet', title: 'いた の むこう の クリップ を うごかそう', icon: '📎', aim: 'クリップ を 5cm うごかそう', rule: 'クリップ には さわれない',
    description: 'とうめいな いた の むこう に クリップ が あるよ。クリップ には さわれない。5cm うごかそう！',
    setup: () => [I('wall', 'acrylic_wall', 0.17, 0.15), I('clip1', 'clip', 0.17, 0.128), I('mag', 'bar_magnet', 0.17, 0.235, -Math.PI / 2)],
    locked: ['clip1', 'wall'], palette: ['bar_magnet', 'u_magnet'], goal: 'clip_far',
    hints: ['じしゃく を いた に くっつく くらい ちかづけて みよう。', 'クリップ が ひきよせられたら、じしゃく を よこ に うごかして みよう。'],
    explain: { kid: 'じしゃく の ちから は、いた を とおりぬけて とどくんだね！', adv: '非磁性の板は磁場をほとんど遮らないため、板越しでも鉄に磁気力が働きます。' }, rewardStars: 3 },
  { id: 'MM02', labId: 'magnet', title: 'さわらず に じしゃく を うごかそう', icon: '🧲', aim: 'みぎ の じしゃく を 3cm うごかそう', rule: 'さわらない・くっつけない',
    description: 'みぎ の じしゃく には さわれないよ。じしゃく どうし を くっつけず に、3cm うごかそう！',
    setup: () => [I('mine', 'bar_magnet', 0.08, 0.15), I('target', 'bar_magnet', 0.24, 0.15)],
    locked: ['target'], palette: [], goal: 'push_no_touch',
    hints: ['このまま ちかづけると くっついちゃう かも…？', 'じしゃく を まわして、むかいあう きょく を かえて みよう。', 'おなじ きょく どうし は おしあう よ。'],
    explain: { kid: 'おなじ きょく どうし は おしあう から、さわらなくても おせたね！（ひきあう ちから で そーっと ひっぱった ひと も だいせいかい！）', adv: '磁気力は離れていても働きます。斥力で押す方法、引力で引く方法のどちらでも目的を達成できます。' }, rewardStars: 3 },
  { id: 'MM03', labId: 'magnet', title: 'すなば から てつ だけ を とりだそう', icon: '⛱️', aim: 'てつ を ぜんぶ すなば の そと へ', rule: 'すなば の もの には さわれない',
    description: 'すなば に いろいろな もの が うまって いるよ。すなば の もの には さわれない。てつ を ぜんぶ すなば の そと へ！',
    zones: [{ kind: 'sand', x: 0.03, y: 0.025, w: 0.28, h: 0.155 }],
    setup: () => [I('n1', 'nail', 0.08, 0.06, 0.6), I('n2', 'nail', 0.24, 0.14, -0.3), I('c1', 'clip', 0.15, 0.13, 1.2), I('x1', 'copper_plate', 0.25, 0.065), I('x2', 'plastic_block', 0.10, 0.135), I('mag', 'bar_magnet', 0.17, 0.235, -Math.PI / 2)],
    locked: ['n1', 'n2', 'c1', 'x1', 'x2'], palette: ['bar_magnet', 'u_magnet'], goal: 'sand_iron',
    hints: ['すなば の なか は ざらざら で うごきにくい。じしゃく を すぐ ちかく まで もっていこう。', 'じしゃく に ついた ものを、そのまま すなば の そと へ はこぼう。'],
    explain: { kid: 'じしゃく に つく のは てつ だけ。だから すな の なか から てつ だけ を とりだせたね！', adv: '砂鉄の分離や、リサイクル工場での鉄くずの選別にも同じ原理が使われています。' }, rewardStars: 3 },
];

/* ---------- かんさつ ひょう（じっけん ちゅう）---------- */
function observeHTML(sess) {
  if (sess.def && sess.def.id === 'M01') {
    const r = results(sess);
    return `<div class="obsgrid">${SAMPLES.map(k => `<span class="${k in r ? (r[k] ? 'yes' : 'no') : ''}"><img src="${sess.thumb(DEF[k])}" alt=""><em>${DEF[k].name}</em><i>${k in r ? (r[k] ? MARK.yes : MARK.no) : MARK.wait}</i><b>${k in r ? (r[k] ? 'つく' : 'つかない') : ''}</b></span>`).join('')}</div>`;
  }
  return '';
}

export default {
  id: 'magnet', name: 'じしゃく の けんきゅうしつ', short: 'じしゃく', color: '#ef5a5a', bg: '#ffe9e9', desk: DESK, deskStyle: 'mat',
  instruments: DEF, palette: ['bar_magnet', 'u_magnet', 'nail', 'clip', 'copper_plate', 'aluminum_plate', 'wood_block', 'paper', 'plastic_block', 'compass'],
  experiments, missions, discoveries, conditions, createSim, observeHTML,
  freeTools: [{ id: 'field', label: 'さてつ で じば を みる' }],
};
