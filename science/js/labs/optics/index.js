/* ひかり の けんきゅうしつ：どうぐ・じっけん・ミッション・はっけん と、シミュレーション（かわった とき に こうせん ついせき）。 */
import { INSTRUMENTS, INST } from './instruments.js';
import { buildScene, trace, BANDS, LIGHTS } from './trace.js';
import { text } from '../../core/draw.js';

const DESK = { w: 0.34, h: 0.26 };
const BOUNDS = { x0: 0, y0: 0, x1: DESK.w, y1: DESK.h };
const I = (id, instrumentId, x, y, rotation = 0, parameters = {}) => ({ instanceId: id, instrumentId, position: { x, y }, rotation, parameters, state: {} });
const DEG = Math.PI / 180;
const BANDK = new Set(BANDS.map(b => b.k));

// いろ の なまえ（rgb の たしざん から）
export function colorName(rgb) {
  const m = Math.max(...rgb); if (m < 1e-6) return '';
  const [r, g, b] = rgb.map(v => v / m);
  if (r > 0.6 && g > 0.6 && b > 0.6) return 'しろ';
  if (r > 0.6 && g > 0.6) return 'きいろ';
  if (g > 0.6 && b > 0.6) return 'みずいろ';
  if (r > 0.6 && b > 0.6) return 'ピンク';
  if (r > 0.6 && g > 0.25) return 'だいだい';
  if (r > 0.6) return 'あか'; if (g > 0.6) return 'みどり'; return b > 0.6 && r > 0.3 ? 'むらさき' : 'あお';
}
const cssOf = rgb => { const m = Math.max(...rgb) || 1; return `rgb(${rgb.map(v => Math.round(40 + 215 * v / m)).join(',')})`; };

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const sim = { realtime: false, T: null, R: {} };
  const kindOf = id => { const i = sess.ws.instances.find(x => x.instanceId === id); return i ? i.instrumentId : null; };
  sim.update = () => {
    const els = sess.ws.instances.map(inst => ({ inst, def: INST[inst.instrumentId] })).filter(e => e.def);
    sim.T = trace(buildScene(els), BOUNDS);
    const R = {};
    for (const h of sim.T.hits) {
      const r = R[h.inst] = R[h.inst] || { I: 0, rgb: [0, 0, 0], colors: new Set(), bands: new Set(), n: 0 };
      r.I += h.I; r.n++; for (let k = 0; k < 3; k++) r.rgb[k] += h.rgb[k] * h.I; r.colors.add(h.color); if (BANDK.has(h.band)) r.bands.add(h.band);
    }
    for (const k in R) { R[k].name = colorName(R[k].rgb); R[k].css = cssOf(R[k].rgb); }
    for (const f of sim.T.refl) { const r = R[f.inst] = R[f.inst] || { refl: [] }; (r.refl = r.refl || []).push(f.inc); }
    for (const g of sim.T.glassPass) { const r = R[g.inst] = R[g.inst] || {}; r.bend = Math.max(r.bend || 0, g.bend); }
    sim.R = R;
    observe();
  };
  sim.reset = () => sim.update();
  sim.res = id => sim.R[id] || {};
  sim.hitsOn = id => sim.T ? sim.T.hits.filter(h => h.inst === id) : [];

  function observe() {
    const T = sim.T, ws = sess.ws;
    // かげ：かいちゅうでんとう の ひかり の いちぶ を いた が さえぎって、のこり が スクリーン に とどいた
    for (const src of ws.instances.filter(i => i.instrumentId === 'torch')) {
      const hs = T.hits.filter(h => h.src === src.instanceId);
      if (hs.some(h => kindOf(h.inst) === 'block') && hs.some(h => kindOf(h.inst) === 'screen')) sess.emit({ t: 'shadow', key: 'shadow' });
    }
    // はねかえり
    for (const f of T.refl) sess.emit({ t: 'reflect', inc: f.inc, key: 'reflect' });
    if (T.hits.some(h => h.via.mirror >= 2)) sess.emit({ t: 'reflect2', key: 'reflect2' });
    // レンズ で あつまる（おなじ あかり の 5ほん いじょう が 3mm いない に）
    const groups = new Map();
    for (const h of T.hits) if (h.via.lens) { const k = h.src + '|' + h.inst; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(h); }
    for (const [k, hs] of groups) { if (hs.length < 5) continue; const sp = Math.max(...hs.map(h => h.s)) - Math.min(...hs.map(h => h.s)); if (sp <= 0.003) sess.emit({ t: 'focus', key: 'focus' }); }
    // にじ（わかれた いろ が 4しゅるい いじょう、ずれて あたった）
    const byInst = new Map();
    for (const h of T.hits) if (BANDK.has(h.band)) { if (!byInst.has(h.inst)) byInst.set(h.inst, []); byInst.get(h.inst).push(h); }
    for (const [id, hs] of byInst) { const bands = new Set(hs.map(h => h.band)), sp = Math.max(...hs.map(h => h.s)) - Math.min(...hs.map(h => h.s)); if (bands.size >= 4 && sp > 0.002) sess.emit({ t: 'rainbow', n: bands.size, key: 'rainbow' }); }
    // くっせつ（ガラス の ブロック に はいって まがった。プリズム は にじ の ほう で かぞえる）
    for (const g of T.glassPass) if (!g.disp && g.bend > 3 * DEG) sess.emit({ t: 'refract', key: 'refract' });
    // ひかり の いろ を まぜる（あか・みどり・あお の あかり が おなじ ところ に）
    for (const [id, set] of mixSets()) {
      const R = set.has('R'), G = set.has('G'), B = set.has('B');
      if (R && G && B) sess.emit({ t: 'mix', c: 'w', key: 'mix_w' });
      else if (R && G) sess.emit({ t: 'mix', c: 'y', key: 'mix_y' });
      else if (G && B) sess.emit({ t: 'mix', c: 'c', key: 'mix_c' });
      else if (R && B) sess.emit({ t: 'mix', c: 'm', key: 'mix_m' });
    }
  }
  // スクリーン は 2mm ごと、まと は まるごと で、あたった あかり の いろ を あつめる
  function mixSets() {
    const out = [];
    for (const inst of sess.ws.instances) {
      const k = inst.instrumentId; if (k !== 'screen' && k !== 'target' && k !== 'target_s') continue;
      const hs = sim.hitsOn(inst.instanceId).filter(h => 'RGB'.includes(h.color)); if (!hs.length) continue;
      if (k !== 'screen') { out.push([inst.instanceId, new Set(hs.map(h => h.color))]); continue; }
      const bins = new Map();
      for (const h of hs) { const c = Math.round(h.s / 0.002); for (const b of [c - 1, c, c + 1]) { if (!bins.has(b)) bins.set(b, new Set()); bins.get(b).add(h.color); } }
      for (const s of bins.values()) out.push([inst.instanceId, s]);
    }
    return out;
  }
  sim.mixSets = mixSets;

  /* ---------- え ---------- */
  sim.drawWires = (ctx, V) => {
    if (!sim.T) return; const k = V.s / 1000;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const s of sim.T.segs) {
      const a = V.toPx(s.x1, s.y1), b = V.toPx(s.x2, s.y2), c = s.show, wide = s.width > 2;
      if (!wide) { ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.18 * s.I})`; ctx.lineWidth = Math.max(5, 4.5 * k); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${(wide ? 0.3 : 0.95) * s.I})`; ctx.lineWidth = Math.max(wide ? 3 : 1.6, s.width * k); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  };
  sim.drawOver = (ctx, V, opt) => {
    if (!sim.T) return; const k = V.s / 1000;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const h of sim.T.hits) {
      const kd = kindOf(h.inst); if (kd !== 'screen' && kd !== 'target' && kd !== 'target_s' && kd !== 'block' && kd !== 'wall') continue;
      const p = V.toPx(h.x, h.y), c = h.show, r = Math.max(5, (h.via && kd === 'screen' ? 4 : 3) * k);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${0.75 * h.I})`); g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    }
    ctx.restore();
    // かがみ の かくど（ほうせん と かくど）
    if (opt.normal || opt.adv) {
      ctx.save();
      for (const f of sim.T.refl) {
        const p = V.toPx(f.x, f.y), L = 22 * k;
        ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + f.n.x * L, p.y + f.n.y * L); ctx.stroke(); ctx.setLineDash([]);
        if (opt.normal) text(ctx, `${Math.round(f.inc / DEG)}°`, p.x + f.n.x * (L + 12), p.y + f.n.y * (L + 12), 13, '#fff3a0');
      }
      ctx.restore();
    }
  };

  /* ---------- インスペクタ ---------- */
  sim.info = (inst, adv) => {
    const d = INST[inst.instrumentId], r = sim.res(inst.instanceId); if (!d) return '';
    if (d.optic.kind === 'source') return `いろ：${(LIGHTS[inst.parameters.color || 0] || LIGHTS[0]).name}・まえ に ひかり が でるよ（いろ は したの ボタン で かえられる）`;
    if (d.id === 'mirror') { const a = r.refl && r.refl.length ? Math.round(r.refl[0] / DEG) : null; return a == null ? 'まだ ひかり が あたって いない。まわして むき を かえて みよう' : adv ? `はいる かくど ${a}° ＝ はねかえる かくど ${a}°（ほうせん から はかる）` : `ひかり を はねかえして いる！（かくど ${a}°）`; }
    if (d.id === 'lens') return adv ? `しょうてん きょり ${(inst.parameters.f || 50) / 10} cm。へいこう な ひかり は しょうてん に あつまる` : `しょうてん まで ${(inst.parameters.f || 50) / 10}cm。ひかり を あつめる よ`;
    if (d.optic.kind === 'glass') return r.bend ? (adv ? `はいる とき に ${Math.round(r.bend / DEG)}° まがった（くっせつ）` : 'ひかり が まがって いる！') : 'ひかり を とおして みよう';
    if (d.optic.kind === 'abs') {
      if (!r.I) return d.id === 'block' || d.id === 'wall' ? 'ひかり を とおさない よ' : 'まだ ひかり が あたって いない';
      if (d.id === 'block' || d.id === 'wall') return 'ひかり を さえぎって いる。うしろ に かげ が できる よ';
      const cs = [...r.colors].filter(c => 'RGB'.includes(c)).map(c => LIGHTS.find(l => l.k === c).name);
      const bright = r.I >= 5 ? '★★★' : r.I >= 2.5 ? '★★' : '★';
      return adv ? `あたった ひかり ${r.n}ほん・あかるさ ${r.I.toFixed(1)}・RGB ${r.rgb.map(v => v.toFixed(1)).join(' / ')} → ${r.name}` : `${cs.length >= 2 ? cs.join(' ＋ ') + ' → ' : ''}${r.name} に みえる・あかるさ ${bright}${r.bands.size >= 4 ? '（にじ の いろ！）' : ''}`;
    }
    return d.desc || '';
  };
  sim.update();
  return sim;
}

/* ---------- じょうけん ---------- */
const has = (sess, f) => sess.obs.some(f);
const hitVia = (sess, id, k) => sess.sim ? sess.sim.hitsOn(id).some(h => !k || h.via[k] > 0) : false;
const conditions = {
  shadow: sess => { const ok = has(sess, o => o.t === 'shadow'); return { done: ok, text: ok ? 'かげ が できた！' : 'き の いた を ひかり の とちゅう に おいて みよう' }; },
  mirror_t: sess => { const ok = hitVia(sess, 't', 'mirror'); return { done: ok, text: ok ? 'まと に あたった！' : 'かがみ を まわして、まと に ひかり を あてよう' }; },
  focus: sess => { const ok = has(sess, o => o.t === 'focus'); return { done: ok, text: ok ? 'ひかり が 1てん に あつまった！' : 'スクリーン を うごかして、ひかり が いちばん ちいさく なる ところ を さがそう' }; },
  rainbow: sess => { const ok = has(sess, o => o.t === 'rainbow'); return { done: ok, text: ok ? 'にじ が できた！' : 'プリズム に ひかり を とおして みよう' }; },
  mix: sess => { const y = ['y', 'c', 'm'].filter(c => has(sess, o => o.t === 'mix' && o.c === c)).length, w = has(sess, o => o.key === 'mix_w'); return { done: w && y > 0, text: `2いろ を まぜた ${y ? '✔' : '－'}・3いろ を ぜんぶ まぜた ${w ? '✔' : '－'}` }; },
  hit_t: sess => { const ok = hitVia(sess, 't'); return { done: ok, text: ok ? 'まと に とどいた！' : 'かがみ で かべ の むこう の まと に ひかり を とどけよう' }; },
  yellow_t: sess => { const r = sess.sim ? sess.sim.res('t') : {}, c = r.colors || new Set(), ok = c.has('R') && c.has('G') && !c.has('B') && !c.has('w'); return { done: ok, text: ok ? 'まと が きいろ に なった！' : r.name ? `いま は ${r.name}` : 'まと に ひかり が あたって いない' }; },
  bright_t: sess => { const r = sess.sim ? sess.sim.res('t') : {}, n = r.n || 0; return { done: n >= 5, text: n >= 5 ? 'まと が とても あかるく なった！' : `まと に あたった ひかり ${n} / 5ほん` }; },
  glass_t: sess => { const ok = hitVia(sess, 't', 'glass'); return { done: ok, text: ok ? 'まと に あたった！' : 'ガラス を つかって ひかり を まと に とどけよう' }; },
};

/* ---------- はっけん ---------- */
const discoveries = [
  { id: 'opt_straight', labId: 'optics', title: 'ひかり は まっすぐ すすむ（かげ が できる）', instruments: ['torch', 'block', 'screen'], missions: [],
    cond: sess => has(sess, o => o.t === 'shadow'), result: () => ['ひかり の とちゅう に いた を おいたら、スクリーン に かげ が できた'],
    kid: 'ひかり は まっすぐ すすむ から、とちゅう に もの が ある と、その うしろ には とどかない。それ が かげ だよ。', adv: '光は均一な物質の中を直進します。不透明な物体で遮られた部分に光が届かず、影ができます。' },
  { id: 'opt_reflect', labId: 'optics', title: 'かがみ は ひかり を はねかえす', instruments: ['laser', 'mirror'], missions: ['OM01'],
    cond: sess => has(sess, o => o.t === 'reflect'), result: sess => { const o = sess.obs.find(x => x.t === 'reflect'); return ['かがみ に あてた ひかり が はねかえった', o ? `（はいる かくど と はねかえる かくど は どちらも ${Math.round(o.inc / DEG)}°）` : '']; },
    kid: 'かがみ に はいる かくど と、はねかえる かくど は いつも おなじ。かがみ を まわす と、ひかり の いく さき を かえられる ね。', adv: '反射の法則：入射角＝反射角（どちらも鏡の面に垂直な「法線」から測る）。' },
  { id: 'opt_focus', labId: 'optics', title: 'とつレンズ は ひかり を あつめる', instruments: ['torch', 'lens', 'screen'], missions: ['OM03'],
    cond: sess => has(sess, o => o.t === 'focus'), result: () => ['むしめがね を とおった ひかり が、1てん に あつまった'],
    kid: 'まんなか が ふくらんだ レンズ は、ひかり を まげて 1てん（しょうてん）に あつめるよ。あつまった ところ は とても あかるく あつく なる。', adv: '凸レンズは平行光を焦点に集めます。レンズから焦点までの距離が焦点距離 f です。虫めがねで日光を集めると紙が焦げるのはこのためです（目で太陽を見ないこと）。' },
  { id: 'opt_rainbow', labId: 'optics', title: 'しろい ひかり は いろいろ な いろ が まざって いる', instruments: ['laser', 'prism'], missions: [],
    cond: sess => has(sess, o => o.t === 'rainbow'), result: () => ['しろい ひかり を プリズム に とおしたら、あか から むらさき まで の にじ の いろ に わかれた'],
    kid: 'しろい ひかり には、にじ の いろ が ぜんぶ まざって いるんだ。プリズム は いろ ごと に まがりかた が ちがう から、わかれて みえるよ。あめあがり の にじ も おなじ しくみ。', adv: '白色光はさまざまな波長の光の集まりです。ガラスの屈折率は波長で少しずつ違う（分散）ため、プリズムで色に分かれます（赤が最も曲がりにくく、紫が最も曲がりやすい）。' },
  { id: 'opt_mix', labId: 'optics', title: 'ひかり の いろ は まぜる と あかるい いろ に なる', instruments: ['torch', 'screen'], missions: ['OM02'],
    cond: sess => has(sess, o => o.t === 'mix' && o.c !== 'w'), result: sess => ['あか＋みどり→きいろ、みどり＋あお→みずいろ、あか＋あお→ピンク'.split('、').filter((s, i) => has(sess, o => o.key === ['mix_y', 'mix_c', 'mix_m'][i])).join('、') + ' に なった'],
    kid: 'ひかり の いろ を かさねる と、べつ の いろ に なるよ。あか と みどり で きいろ！ えのぐ を まぜる と くらく なる のと はんたい だね。', adv: '光の三原色（赤・緑・青）は足し算で混ざります（加法混色）。赤＋緑＝黄、緑＋青＝シアン、赤＋青＝マゼンタ。テレビやスマホの画面もこの3色で色を作っています。' },
  { id: 'opt_white', labId: 'optics', title: 'あか・みどり・あお を ぜんぶ まぜる と しろ', instruments: ['torch', 'screen'], missions: [],
    cond: sess => has(sess, o => o.key === 'mix_w'), result: () => ['あか・みどり・あお の ひかり を ぜんぶ かさねたら、しろ に なった'],
    kid: 'あか・みどり・あお は「ひかり の さんげんしょく」。3つ ぜんぶ かさねる と しろ に なるよ。プリズム で わかれた いろ を あつめた の と おなじ だね。', adv: '三原色をすべて同じ強さで混ぜると白になります。プリズムで分けた光をレンズで集めても白に戻ります。' },
  { id: 'opt_refract', labId: 'optics', title: 'ひかり は ガラス に はいる と まがる', instruments: ['laser', 'glass'], missions: ['OM04'],
    cond: sess => has(sess, o => o.t === 'refract'), result: () => ['ななめ に ガラス に はいった ひかり が、さかいめ で まがった'],
    kid: 'ひかり は くうき から ガラス や みず に はいる とき、さかいめ で まがるよ。これ を「くっせつ」と いうよ。コップ の なか の ストロー が おれて みえる のも その ため。', adv: '屈折：光は物質の境目で向きを変えます。スネルの法則 n₁ sinθ₁ ＝ n₂ sinθ₂（空気 n≒1、ガラス n≒1.5）。平行な面のガラスを通ると、向きは元に戻り横にずれます。' },
];

/* ---------- じっけん ---------- */
const experiments = [
  { id: 'O01', labId: 'optics', title: 'ひかり と かげ', icon: '🔦',
    question: 'ひかり は どんな ふう に すすむ の かな？',
    predict: { q: 'ひかり の とちゅう に いた を おくと、スクリーン は どう なる？', c: ['いた の ぶん だけ かげ が できる', 'かわらない', 'ぜんぶ まっくら に なる'], result: sess => has(sess, o => o.t === 'shadow') ? 0 : null },
    setup: () => [I('L', 'torch', 0.05, 0.13), I('sc', 'screen', 0.29, 0.13), I('b', 'block', 0.17, 0.225)], locked: ['L', 'sc'], palette: [], goal: 'shadow',
    guide: 'き の いた を ドラッグ して、ひかり の とちゅう に おいて みよう。',
    hints: ['いた を うえ に ずらして、ひかり の なか に いれよう。', 'スクリーン の ひかって いる ところ を よく みてね。'],
    explain: { kid: 'ひかり は まっすぐ すすむ から、いた に さえぎられた ところ だけ スクリーン に とどかず、かげ に なったね。', adv: '光の直進性により、不透明な物体の後ろに影ができます。' },
    check: { q: 'かげ が できる の は どうして？', c: ['ひかり が まっすぐ すすむ から', 'ひかり が まがる から', 'いた が くろい から'], a: 0 },
    discoveryIds: ['opt_straight'], rewardStars: 2 },
  { id: 'O02', labId: 'optics', title: 'かがみ で ひかり を はねかえそう', icon: '🪞',
    question: 'かがみ に ひかり を あてると どう なる かな？',
    predict: { q: 'かがみ に ななめ に ひかり を あてると？', c: ['はねかえる', 'とおりぬける', 'きえる'], result: sess => has(sess, o => o.t === 'reflect') ? 0 : null },
    setup: () => [I('L', 'laser', 0.05, 0.20), I('m', 'mirror', 0.20, 0.20, 45 * DEG), I('t', 'target', 0.20, 0.05)], locked: ['L', 't'], palette: [], goal: 'mirror_t',
    guide: 'かがみ を えらんで ↺↻ で まわそう。ひかり が まと に あたる かな？',
    hints: ['かがみ を タップ すると、まわす ボタン が でるよ。', 'まと は かがみ の ま うえ。ひかり を うえ に はねかえす には？', '45° に すると ちょうど ま うえ に はねかえる よ。'],
    explain: { kid: 'かがみ に はいる かくど と、はねかえる かくど は おなじ。だから かがみ を ななめ 45° に すると、ひかり は ま うえ に まがった ね。', adv: '反射の法則（入射角＝反射角）。鏡を θ 回すと反射光は 2θ 回ります。' },
    check: { q: 'かがみ で はねかえる ひかり の かくど は？', c: ['はいる かくど と おなじ', 'いつも ま うえ', 'でたらめ'], a: 0 },
    discoveryIds: ['opt_reflect'], rewardStars: 2, next: 'OM01' },
  { id: 'O03', labId: 'optics', title: 'むしめがね で ひかり を あつめよう', icon: '🔍',
    question: 'むしめがね（とつレンズ）を とおった ひかり は どう なる かな？',
    predict: { q: 'スクリーン を レンズ に ちかづけて いくと、ひかり は？', c: ['ちいさく あつまる ところ が ある', 'ずっと おなじ', 'きえて しまう'], result: sess => has(sess, o => o.t === 'focus') ? 0 : null },
    setup: () => [I('L', 'torch', 0.04, 0.13), I('lens', 'lens', 0.12, 0.13), I('sc', 'screen', 0.29, 0.13)], locked: ['L', 'lens'], palette: [], goal: 'focus',
    guide: 'スクリーン を ひだり へ うごかして、ひかり が いちばん ちいさく なる ところ を さがそう。',
    hints: ['スクリーン を ドラッグ して、すこし ずつ レンズ に ちかづけよう。', 'ひかり の はば が いちばん せまく なる ところ が しょうてん だよ。'],
    explain: { kid: 'レンズ を とおった ひかり は まがって、1てん に あつまった ね。ここ が「しょうてん」。あつまった ひかり は とても あかるい よ。', adv: '平行光は凸レンズの焦点（レンズから焦点距離 f の位置）に集まります。焦点を過ぎると光は再び広がります。' },
    check: { q: 'とつレンズ で ひかり が あつまる ところ を なんと いう？', c: ['しょうてん', 'かげ', 'にじ'], a: 0 },
    discoveryIds: ['opt_focus'], rewardStars: 2, next: 'OM03' },
  { id: 'O04', labId: 'optics', title: 'プリズム で にじ を つくろう', icon: '🌈',
    question: 'しろい ひかり を プリズム に とおすと どう なる かな？',
    predict: { q: 'しろい ひかり を プリズム に とおすと？', c: ['いろいろ な いろ に わかれる', 'しろい まま', 'まっくら に なる'], result: sess => has(sess, o => o.t === 'rainbow') ? 0 : null },
    setup: () => [I('L', 'laser', 0.05, 0.08), I('p', 'prism', 0.15, 0.20, 15 * DEG), I('sc', 'screen', 0.29, 0.15)], locked: ['L', 'sc'], palette: [], goal: 'rainbow',
    guide: 'プリズム を ドラッグ して、ひかり の とちゅう に おいて みよう。',
    hints: ['プリズム を うえ に ずらして、ほそい ひかり に あてよう。', 'まわす と まがりかた が かわる よ。スクリーン に とどく ように して みよう。'],
    explain: { kid: 'しろい ひかり が、あか・だいだい・きいろ・みどり・みずいろ・むらさき に わかれた ね！ しろ には にじ の いろ が ぜんぶ はいって いる んだ。', adv: '分散：屈折率が色（波長）で違うため、白色光はプリズムでスペクトルに分かれます。' },
    check: { q: 'しろい ひかり の なか には なに が ある？', c: ['にじ の いろ が ぜんぶ', 'なにも ない', 'くろ だけ'], a: 0 },
    discoveryIds: ['opt_rainbow'], rewardStars: 2, next: 'OM04' },
  { id: 'O05', labId: 'optics', title: 'ひかり の さんげんしょく', icon: '🎨',
    question: 'あか・みどり・あお の ひかり を かさねる と なにいろ かな？',
    predict: { q: 'あか と みどり の ひかり を かさねると？', c: ['きいろ', 'ちゃいろ', 'くろ'], result: sess => has(sess, o => o.key === 'mix_y') ? 0 : null },
    setup: () => [I('r', 'torch', 0.05, 0.06, 0, { color: 1 }), I('g', 'torch', 0.05, 0.13, 0, { color: 2 }), I('bl', 'torch', 0.05, 0.20, 0, { color: 3 }), I('sc', 'screen', 0.29, 0.13)], locked: ['sc'], palette: [], goal: 'mix',
    guide: 'かいちゅう でんとう を まわしたり うごかしたり して、スクリーン の うえ で ひかり を かさねて みよう。',
    hints: ['あか の でんとう を すこし した に むけて みよう。', '3つ ぜんぶ を おなじ ところ に あてる と…？'],
    explain: { kid: 'あか＋みどり で きいろ、3つ ぜんぶ で しろ に なった ね。ひかり は かさねる ほど あかるく なる よ。', adv: '光の三原色（RGB）の加法混色。画面の小さな赤・緑・青の点の明るさを変えて、すべての色を作っています。' },
    check: { q: 'あか・みどり・あお の ひかり を ぜんぶ かさねると？', c: ['しろ', 'くろ', 'ちゃいろ'], a: 0 },
    discoveryIds: ['opt_mix', 'opt_white'], rewardStars: 2, next: 'OM02' },
];

/* ---------- けんきゅう ミッション ---------- */
const missions = [
  { id: 'OM01', labId: 'optics', title: 'かべ の むこう の まと に あてよう', icon: '🎯', aim: 'かべ の むこう の まと に ひかり を とどけよう', rule: 'ひかり の ペン・かべ・まと は うごかせない',
    description: 'ひかり の ペン の まえ に かべ が ある！ かがみ を つかって、かべ の むこう の まと に ひかり を とどけよう。',
    setup: () => [I('L', 'laser', 0.04, 0.22), I('w', 'wall', 0.20, 0.20), I('t', 'target', 0.28, 0.22)], locked: ['L', 'w', 't'], palette: ['mirror'], goal: 'hit_t',
    hints: ['かがみ を ひかり の とちゅう に おいて、うえ に はねかえして みよう。', 'かがみ は なんまい つかっても いいよ。', '45° の かがみ で、ひかり を ちょっかく に まげられる よ。'],
    explain: { kid: 'かがみ を くみあわせる と、ひかり を すきな ところ に とどけられる ね。せんすいかん の せんぼうきょう も この しくみ だよ。', adv: '複数の鏡で光路を自由に曲げられます（潜望鏡・内視鏡の一部など）。' }, rewardStars: 3 },
  { id: 'OM02', labId: 'optics', title: 'まと を きいろ に しよう', icon: '💛', aim: 'まと を きいろ に しよう', rule: 'でんとう と まと は うごかせない',
    description: 'まと に あか の ひかり が あたって いる。きいろ に するには…？',
    setup: () => [I('r', 'torch', 0.05, 0.08, 0, { color: 1 }), I('g', 'torch', 0.05, 0.20, 0, { color: 2 }), I('t', 'target', 0.28, 0.08)], locked: ['r', 'g', 't'], palette: ['mirror'], goal: 'yellow_t',
    hints: ['きいろ は なに と なに の ひかり を まぜる と できた かな？', 'みどり の ひかり を かがみ で まと に とどけよう。'],
    explain: { kid: 'あか の ひかり と みどり の ひかり を かさねたら、まと が きいろ に なった ね。', adv: '加法混色：赤＋緑＝黄。' }, rewardStars: 3 },
  { id: 'OM03', labId: 'optics', title: 'ちいさな まと を あかるく しよう', icon: '☀️', aim: 'ちいさな まと に ひかり を 5ほん あつめよう', rule: 'でんとう と まと は うごかせない',
    description: 'ひろい ひかり の うち、ちいさな まと に あたる のは すこし だけ。ひかり を あつめて、まと を あかるく しよう！',
    setup: () => [I('L', 'torch', 0.05, 0.13), I('t', 'target_s', 0.28, 0.13)], locked: ['L', 't'], palette: ['lens', 'mirror'], goal: 'bright_t',
    hints: ['ひかり を 1てん に あつめる どうぐ は なんだった かな？', 'レンズ を おいて、まと が しょうてん に くる ように うごかそう。'],
    explain: { kid: 'レンズ で ひかり を あつめたら、ちいさな まと が とても あかるく なった ね。', adv: '凸レンズで平行光を焦点に集めると、光のエネルギーが一点に集中します。' }, rewardStars: 3 },
  { id: 'OM04', labId: 'optics', title: 'ガラス で ひかり を ずらそう', icon: '🧊', aim: 'ちいさな まと に ひかり を あてよう', rule: 'ペン と まと は うごかせない・かがみ は ない',
    description: 'ひかり の ペン は まと の すこし うえ を ねらって いる。うごかせない。ガラス の ブロック で ひかり を まと に とどけよう！',
    setup: () => [I('L', 'laser', 0.05, 0.12), I('t', 'target_s', 0.28, 0.132)], locked: ['L', 't'], palette: ['glass'], goal: 'glass_t',
    hints: ['ガラス に ななめ に ひかり を とおすと どう なる かな？', 'ガラス を まわして、ずれかた を かえて みよう。'],
    explain: { kid: 'ななめ に ガラス を とおった ひかり は、はいる とき と でる とき に まがって、すこし ずれた ね。', adv: '平行平板を斜めに通る光は、入射と出射で屈折し、元と平行なまま横にずれます。' }, rewardStars: 3 },
];

/* ---------- かんさつ ひょう ---------- */
const chip = (c, label) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 30"><rect width="52" height="30" rx="6" fill="#262a40"/>${c}</svg>`)}`;
const MIXES = [
  ['mix_y', 'あか＋みどり', '<circle cx="20" cy="15" r="10" fill="#ff3c32" opacity=".8"/><circle cx="32" cy="15" r="10" fill="#3ce650" opacity=".8"/><path d="M26 7a10 10 0 0 1 0 16a10 10 0 0 1 0-16z" fill="#ffeb28"/>', 'きいろ'],
  ['mix_c', 'みどり＋あお', '<circle cx="20" cy="15" r="10" fill="#3ce650" opacity=".8"/><circle cx="32" cy="15" r="10" fill="#466eff" opacity=".8"/><path d="M26 7a10 10 0 0 1 0 16a10 10 0 0 1 0-16z" fill="#5ad2ff"/>', 'みずいろ'],
  ['mix_m', 'あか＋あお', '<circle cx="20" cy="15" r="10" fill="#ff3c32" opacity=".8"/><circle cx="32" cy="15" r="10" fill="#466eff" opacity=".8"/><path d="M26 7a10 10 0 0 1 0 16a10 10 0 0 1 0-16z" fill="#ff6ee6"/>', 'ピンク'],
  ['mix_w', '3いろ ぜんぶ', '<circle cx="19" cy="12" r="8" fill="#ff3c32" opacity=".8"/><circle cx="33" cy="12" r="8" fill="#3ce650" opacity=".8"/><circle cx="26" cy="20" r="8" fill="#466eff" opacity=".8"/><circle cx="26" cy="15" r="4" fill="#fff"/>', 'しろ'],
];
function observeHTML(sess) {
  if (!sess.def || sess.def.id !== 'O05') return '';
  return `<div class="obsgrid">${MIXES.map(([k, n, svg, c]) => { const ok = has(sess, o => o.key === k); return `<span class="${ok ? 'yes' : ''}"><img src="${chip(svg)}" alt=""><em>${n}</em><b>${ok ? '→ ' + c : ''}</b></span>`; }).join('')}</div>`;
}

export default {
  id: 'optics', name: 'ひかり の けんきゅうしつ', short: 'ひかり', color: '#e0b020', bg: '#fff8d8', desk: DESK, deskStyle: 'dark',
  instruments: INST, palette: ['torch', 'laser', 'mirror', 'lens', 'prism', 'glass', 'block', 'screen', 'target'], experiments, missions, discoveries, conditions, createSim, observeHTML,
  freeTools: [{ id: 'normal', short: 'かくど', label: 'かがみ の かくど を みる', def: false }],
};
