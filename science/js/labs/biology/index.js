/* しょくぶつ の けんきゅうしつ：はつが の じょうけん（みず・あたたかさ・くうき。ひかり は いらない）・そだつ には ひかり・ひかり の ほう へ まがる・
   みず が ないと しおれる・えいよう（ひりょう）・はな が さいて たね が できる。
   よこ から みた つくえ。じかん は どんどん すすむ（1にち＝2.5びょう、⏩ で 0.6びょう）。しょくぶつ の そだち は sim の なか だけ（ws には みず を あげた かず・ひりょう・どこ に ある か だけ）。 */
import { INST, DESK, FLOOR, POT, PLATE_H, MAXH, BOX, canDraw, fertDraw } from './instruments.js';

const I = (id, instrumentId, x, y, parameters = {}, state = {}) => ({ instanceId: id, instrumentId, position: { x, y }, rotation: 0, parameters, state });
export const DAY_S = 2.5, DAY_FAST = 0.6;
// はじめ の すがた（state.pre）：0 たね・1 め（ふたば）・2 おおきい・3 くらい ところ で そだった きいろい め
const PRE = [null, { h: 20, dsg: 3, green: 1 }, { h: 100, dsg: 8, green: 1 }, { h: 70, dsg: 4, green: 0.12, dark: 4 }];
const isPlant = k => k === 'pot' || k === 'cup';

/* ---------- シミュレーション ---------- */
function createSim(sess) {
  const sim = { realtime: false, live: true, A: {}, fast: false };
  const A = sim.A, list = () => sess.ws.instances, byId = id => list().find(i => i.instanceId === id) || null;
  const of = k => list().filter(i => i.instrumentId === k);
  const dragO = {};

  /* ----- しょくぶつ の じょうたい（sim の なか だけ）----- */
  function plant(p) {
    let a = A[p.instanceId]; const tok = `${p.instrumentId}|${p.parameters.soil || 0}|${p.state.pre || 0}`;
    if (!a || a.tok !== tok || a.obj !== p) {
      const keep = a && a.obj !== p && a.tok === tok ? a : null;   // もどす・はじめから で べつ の もの に なった とき は やりなおし
      const pr = PRE[p.state.pre || 0];
      a = A[p.instanceId] = { tok, obj: p, age: 0, m: p.state.m ?? (p.state.w ? 1 : 0), w: p.state.w || 0, fert: !!p.state.fert, gp: 0, wait: 0, germ: !!pr, h: pr ? pr.h : 0, dsg: pr ? pr.dsg : 0, green: pr ? pr.green : 1, darkT: pr && pr.dark || 0,
        wilt: !!p.state.wilt, dryT: 0, starveT: 0, bend: 0, bud: false, flower: false, fT: 0, seeds: false, yellow: pr ? pr.green < 0.3 : false };
      if (keep) { /* まえ の そだち を つかわない（やりなおし） */ }
    }
    return a;
  }
  const potTop = p => p.position.y - POT.h / 1000;
  const boxOn = p => list().find(b => b.instrumentId === 'box' && b.state.on === p.instanceId) || null;
  const coldUnder = p => { const c = p.state.on && byId(p.state.on); return !!(c && c.instrumentId === 'cold'); };
  function lampDir(p) {
    let best = null;
    for (const L of of('lamp')) { if (!L.state.light) continue; const d = L.position.x - p.position.x; if (Math.abs(d) < 0.22 && (!best || Math.abs(d) < Math.abs(best))) best = d; }
    return best == null ? 0 : Math.sign(best);
  }

  /* ----- おいた とき ----- */
  function settle() {
    for (const p of list()) {
      const k = p.instrumentId; if (p.instanceId === sim.dragging) continue;
      if (k === 'pot') { const c = p.state.on && byId(p.state.on); if (c && c.instrumentId === 'cold') { p.position.x = c.position.x; p.position.y = c.position.y - PLATE_H / 1000; } else { p.state.on = null; p.position.y = FLOOR; } }
      else if (k === 'cup' || k === 'lamp' || k === 'cold') p.position.y = FLOOR;
    }
    for (const b of of('box')) { if (b.instanceId === sim.dragging) continue; const p = b.state.on && byId(b.state.on); if (p && p.instrumentId === 'pot') { b.position.x = p.position.x; } else b.state.on = null; b.position.y = FLOOR; }
  }
  sim.dragTo = (inst, x, y) => {
    if (!dragO[inst.instanceId]) dragO[inst.instanceId] = { x: inst.position.x, y: inst.position.y };
    if (inst.instrumentId === 'pot' || inst.instrumentId === 'box') inst.state.on = null;
    sim.dragging = inst.instanceId; inst.position.x = x; inst.position.y = y; settle();
  };
  const WID = k => (k === 'pot' ? 82 : k === 'cup' ? 54 : k === 'box' ? BOX.w : k === 'lamp' ? 40 : k === 'cold' ? 92 : k === 'can' ? 64 : 32) / 1000;
  function freeX(inst) {
    const w = WID(inst.instrumentId) / 2 + 0.006, busy = list().filter(o => o !== inst && !o.state.on && o.instrumentId !== 'can' && o.instrumentId !== 'fert').map(o => [o.position.x - WID(o.instrumentId) / 2, o.position.x + WID(o.instrumentId) / 2]);
    const okAt = x => x - w > 0.005 && x + w < DESK.w - 0.005 && busy.every(([l, r]) => x + w <= l || x - w >= r);
    for (let d = 0; d < DESK.w; d += 0.005) for (const x of [inst.position.x + d, inst.position.x - d]) if (okAt(x)) return x;
    return inst.position.x;
  }
  const overPot = (x, y) => of('pot').find(p => Math.abs(x - p.position.x) < 0.05 && y < potTop(p) + 0.03 && y > potTop(p) - 0.22) || null;
  sim.drop = inst => {
    const id = inst.instrumentId, o0 = dragO[inst.instanceId]; delete dragO[inst.instanceId]; sim.dragging = null;
    if (!o0) { inst.state.on = null; inst.position.x = freeX(inst); inst.position.y = id === 'can' || id === 'fert' ? FLOOR - 0.022 : FLOOR; }
    const x = inst.position.x, y = inst.position.y;
    if (id === 'can' || id === 'fert') {
      const p = o0 && overPot(x, y);
      if (p) {
        if (id === 'can') { p.state.w = (p.state.w || 0) + 1; sess.emit({ t: 'water', key: `water_${p.instanceId}_${p.state.w}` }); }
        else { p.state.fert = true; sess.emit({ t: 'fert', key: `fert_${p.instanceId}` }); }
        sim.pour = { k: id, id: inst.instanceId, x: p.position.x, y: p.position.y - POT.soil / 1000, t: 0 };   // うえきばち の うえ で かたむけて みず／ひりょう が でる え
        inst.position.x = o0.x; inst.position.y = o0.y;
      } else if (o0 && id === 'can' && of('cup').some(c => Math.abs(x - c.position.x) < 0.04)) { sess.toast('コップ は もう みず で いっぱい だよ'); inst.position.x = o0.x; inst.position.y = o0.y; }
      else inst.position.y = FLOOR - 0.022;
    } else if (id === 'box') {
      inst.state.on = null;
      if (o0) { const p = of('pot').find(q => Math.abs(x - q.position.x) < 0.06 && !boxOn(q)); if (p) inst.state.on = p.instanceId; }
    } else if (id === 'pot') {
      inst.state.on = null;
      if (o0) for (const c of of('cold')) if (Math.abs(x - c.position.x) < 0.05 && !list().some(q => q !== inst && q.state.on === c.instanceId)) { inst.state.on = c.instanceId; break; }
    }
    settle(); sim.update('drop');
  };

  /* ----- けいさん ----- */
  sim.update = () => { settle(); for (const p of list()) if (isPlant(p.instrumentId)) { const a = plant(p); if ((p.state.w || 0) > a.w) { a.w = p.state.w; a.m = 1; } else a.w = p.state.w || 0; if (p.state.fert) a.fert = true; } };
  sim.reset = () => { for (const k of Object.keys(A)) if (!byId(k) || A[k].obj !== byId(k)) delete A[k]; sim.update(); };

  sim.tick = dt => {
    const dd = dt / (sim.fast ? DAY_FAST : DAY_S);
    if (!(dd > 0)) return;
    for (const p of list()) {
      if (!isPlant(p.instrumentId)) continue;
      const a = plant(p); a.age += dd;
      if (p.instrumentId === 'cup') { a.wait += dd; if (a.wait >= 4) sess.emit({ t: 'nogerm', why: 'air', key: 'nogerm_air' }); continue; }
      const dark = !!boxOn(p), cold = coldUnder(p);
      a.m = Math.max(0, a.m - dd * (a.germ ? 0.22 : 0.12));
      if (!a.germ) {
        const ok = a.m > 0.15 && !cold;
        if (ok) { a.gp += dd / 2; a.wait = 0; if (a.gp >= 1) { a.germ = true; a.h = 6; a.green = dark ? 0.25 : 0.7; a.dsg = 0; sess.emit({ t: 'germ', dark, soil: p.parameters.soil || 0, key: `germ_${dark ? 'd' : 'l'}` }); } }
        else { a.wait += dd; if (a.wait >= 4) { const why = cold ? 'cold' : 'dry'; sess.emit({ t: 'nogerm', why, key: `nogerm_${why}` }); } }
        continue;
      }
      a.dsg += dd;
      // みず
      if (a.m < 0.02) { a.dryT += dd; if (a.dryT > 0.8 && !a.wilt) { a.wilt = true; sess.emit({ t: 'wilt', key: 'wilt' }); } } else a.dryT = 0;
      if (a.wilt && a.m > 0.5) { a.wilt = false; a.wasWilt = true; sess.emit({ t: 'revive', key: 'revive' }); }
      if (a.wilt) continue;
      // ひかり・えいよう
      const cot = !!p.parameters.soil, cap0 = cot ? (a.fert ? 150 : 40) : (a.fert ? MAXH : 150), cap = dark ? Math.min(cap0, 110) : cap0;
      const starving = cot && !a.fert && a.h >= cap - 0.5 && !dark;
      const gT = dark ? 0.1 : starving ? 0.55 : 1;
      a.green += Math.sign(gT - a.green) * Math.min(Math.abs(gT - a.green), 0.8 * dd);
      if (a.green < 0.3) a.yellow = true;
      if (a.yellow && a.green > 0.85) { a.yellow = false; sess.emit({ t: 'green_again', key: 'green_again' }); }
      if (a.h < cap) a.h = Math.min(cap, a.h + (dark ? 16 : 13) * dd);
      if (dark) { a.darkT += dd; if (a.darkT >= 3 && a.h > 40) sess.emit({ t: 'dark_grow', key: 'dark_grow' }); } else a.darkT = 0;
      if (!dark && a.h >= 50 && a.green > 0.8) sess.emit({ t: 'light_grow', key: 'light_grow' });
      if (starving) { a.starveT += dd; if (a.starveT > 1.5) sess.emit({ t: 'starve', key: 'starve' }); } else a.starveT = 0;
      if (cot && a.fert && a.h > 60) sess.emit({ t: 'fert_grow', key: 'fert_grow' });
      // まがる
      const bT = dark ? 0 : lampDir(p) * 28;
      a.bend += Math.sign(bT - a.bend) * Math.min(Math.abs(bT - a.bend), 18 * dd);
      if (Math.abs(a.bend) > 15 && a.h > 30) sess.emit({ t: 'bend', key: 'bend' });
      // はな・たね
      if (!dark && a.h >= 120 && a.dsg >= 10) a.bud = true;
      if (a.bud && !a.flower && a.dsg >= 12 && !dark) { a.flower = true; sess.emit({ t: 'flower', key: 'flower' }); }
      if (a.flower && !a.seeds) { a.fT += dd; if (a.fT >= 3) { a.seeds = true; sess.emit({ t: 'seed', key: 'seed' }); } }
    }
  };

  /* ----- けっか ----- */
  sim.res = id => {
    if (sim.pour && sim.pour.id === id) return { hide: true };   // かたむけて いる あいだ は もと の ばしょ に かかない
    const i = byId(id); if (!i || !isPlant(i.instrumentId)) return {};
    const a = plant(i); return { germ: a.germ, h: a.h, green: a.green, wilt: a.wilt, bend: a.bend, bud: a.bud, flower: a.flower, seeds: a.seeds, gp: a.gp, m: a.m, age: a.age, color: i.parameters.color || 0 };
  };
  sim.days = () => Math.floor(Math.max(0, ...list().filter(p => isPlant(p.instrumentId)).map(p => plant(p).age))) + 1;

  /* ----- え ----- */
  sim.drawUnder = (ctx, V) => {
    const p0 = V.toPx(0, 0), p1 = V.toPx(DESK.w, DESK.h), f = V.toPx(0, FLOOR);
    ctx.save(); ctx.fillStyle = '#d8c8a8'; ctx.fillRect(p0.x, f.y, p1.x - p0.x, p1.y - f.y); ctx.restore();
    // まど（へや は あかるい）
    const a = V.toPx(0.012, 0.03), b = V.toPx(0.07, 0.11);
    ctx.save(); ctx.fillStyle = '#cfeeff'; ctx.strokeStyle = '#c8a070'; ctx.lineWidth = 3; ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.beginPath(); ctx.moveTo((a.x + b.x) / 2, a.y); ctx.lineTo((a.x + b.x) / 2, b.y); ctx.moveTo(a.x, (a.y + b.y) / 2); ctx.lineTo(b.x, (a.y + b.y) / 2); ctx.stroke();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * 0.72, a.y + (b.y - a.y) * 0.3, (b.x - a.x) * 0.12, 0, 7); ctx.fill(); ctx.restore();
  };
  const POUR_T = 1.5;
  function drawPour(ctx, V, dt) {
    const P = sim.pour; P.t += dt || 0.016; if (P.t > POUR_T) { sim.pour = null; return; }
    const t = P.t, a0 = P.k === 'can' ? 0.6 : 2.36, tilt = a0 * Math.min(1, t / 0.25, (POUR_T - t) / 0.25);
    const spout = P.k === 'can' ? [31, 4] : [12.7, 12.7], top = P.k === 'can' ? 70 : 62;
    const o = V.toPx(P.x, P.y); ctx.save(); ctx.translate(o.x, o.y); ctx.scale(V.s / 1000, V.s / 1000);
    // ながれ（みず の つぶ／ひりょう の つぶ）
    const flow = t > 0.22 && t < POUR_T - 0.25, sx = 0, sy = -top + spout[1];
    if (flow) {
      for (let k = 0; k < 9; k++) {
        const ph = (t * 2.4 + k / 9) % 1, y = sy + (0 - sy) * ph, x = sx + Math.sin(k * 2.1) * (P.k === 'can' ? 3 : 4) * ph;
        ctx.fillStyle = P.k === 'can' ? 'rgba(90,170,240,.85)' : (k % 2 ? '#7cd18a' : '#fff6dc');
        ctx.beginPath(); if (P.k === 'can') ctx.ellipse(x, y, 2.2, 3.4, 0, 0, 7); else ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
        if (P.k !== 'can') { ctx.strokeStyle = '#8a7a4a'; ctx.lineWidth = 0.6; ctx.stroke(); }
      }
      if (P.k === 'can') { ctx.strokeStyle = 'rgba(90,170,240,.5)'; ctx.lineWidth = 2; for (let k = 0; k < 2; k++) { const r = ((t * 2 + k / 2) % 1) * 14; ctx.globalAlpha = 1 - r / 14; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.3, 0, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; }
    }
    // かたむけた じょうろ／ふくろ（そそぎぐち が うえきばち の まんなか に くる ように）
    const c = Math.cos(tilt), s = Math.sin(tilt), k = tilt / a0, ox = -(spout[0] * k), oy = -top;
    ctx.translate(ox + (P.k === 'can' ? 0 : 0), oy); ctx.rotate(tilt);
    ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowOffsetY = 1.5; ctx.shadowBlur = 2;
    if (P.k === 'can') canDraw(ctx); else fertDraw(ctx);
    ctx.restore();
  }
  sim.drawOver = (ctx, V, opt) => {
    sim.fast = !!(opt && opt.fast);
    if (sim.pour) drawPour(ctx, V, opt && opt.dt);
    // じょうろ・ひりょう を うえきばち の うえ に もって きたら、うえきばち を ひからせる（ここ で はなす）
    const dg = sim.dragging && byId(sim.dragging);
    if (dg && (dg.instrumentId === 'can' || dg.instrumentId === 'fert')) {
      const p = overPot(dg.position.x, dg.position.y);
      if (p) { const q = V.toPx(p.position.x, potTop(p)); ctx.save(); ctx.strokeStyle = '#4aa860'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.ellipse(q.x, q.y, POT.w / 1000 * V.s * 0.62, 0.012 * V.s, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    }
    const n = sim.days(), p = V.toPx(DESK.w - 0.012, 0.012), s = Math.max(12, Math.min(18, V.s * 0.04)), t = `${sim.fast ? '⏩' : '☀️'} ${n} にちめ`;
    ctx.save(); ctx.font = `900 ${s}px "M PLUS Rounded 1c",system-ui`; const w = ctx.measureText(t).width + s * 1.2;
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.strokeStyle = '#4aa860'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x - w, p.y, w, s * 1.7, s * 0.85) : ctx.rect(p.x - w, p.y, w, s * 1.7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2e7a40'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, p.x - w / 2, p.y + s * 0.88); ctx.restore();
  };

  /* ----- タップ ----- */
  sim.onTap = inst => {
    if (inst.instrumentId === 'lamp') { if (sess.wsObj) sess.wsObj.commit(); inst.state.light = !inst.state.light; if (sess.wsObj) sess.wsObj.changed('state'); else sim.update(); return true; }
    return false;
  };

  /* ----- インスペクタ ----- */
  sim.info = (inst, adv) => {
    const k = inst.instrumentId;
    if (k === 'pot' || k === 'cup') {
      const a = plant(inst), d = Math.floor(a.age) + 1;
      if (k === 'cup') return adv ? `${d}にちめ・みず の なか（くうき が たりない）` : `${d}にちめ・たね は みず の なか`;
      const dark = !!boxOn(inst), cold = coldUnder(inst), wet = a.m > 0.5 ? 'しめって いる' : a.m > 0.15 ? 'すこし かわいて きた' : 'かわいて いる';
      let st;
      if (!a.germ) st = cold ? 'つめたくて め が でない…' : a.m <= 0.15 ? 'たね の まま（みず が ない）' : 'たね が め を だそう と して いる…';
      else if (a.wilt) st = 'しおれて いる！ みず が ほしい';
      else if (a.seeds) st = 'たね が できた！';
      else if (a.flower) st = 'はな が さいた！';
      else if (a.bud) st = 'つぼみ が できた';
      else if (a.green < 0.5) st = 'きいろくて ひょろひょろ';
      else if (a.green < 0.8 && inst.parameters.soil && !a.fert) st = 'えいよう が たりない みたい';
      else st = a.h < 30 ? 'め が でた！' : 'げんき に そだって いる';
      return `${d}にちめ・${st}・${a.germ ? '' : ''}${wet}${dark ? '・くらい' : ''}${adv ? `（たかさ ${Math.round(a.h / 10)} cm・みず ${Math.round(a.m * 100)}%${a.fert ? '・ひりょう あり' : ''}）` : ''}`;
    }
    if (k === 'lamp') return inst.state.light ? 'ついて いる。タップ で けす' : 'きえて いる。タップ で つける';
    if (k === 'box') return inst.state.on ? 'うえきばち に かぶさって いる' : 'うえきばち に かぶせて みよう';
    if (k === 'can') return 'うえきばち の うえ で はなそう';
    if (k === 'fert') return 'うえきばち の うえ で はなそう';
    if (k === 'cold') return 'うえきばち を のせると ひえる よ';
    return INST[k] ? INST[k].desc : '';
  };
  sim.update();
  return sim;
}

/* ---------- じょうけん ---------- */
const has = (sess, f) => sess.obs.some(f);
const T = (sess, t) => has(sess, o => o.t === t);
const conditions = {
  germ: sess => { const ok = has(sess, o => o.t === 'germ'); return { done: ok, text: ok ? 'め が でた！' : T(sess, 'water') ? 'みず を あげた！ ⏩ で ひ を すすめて みよう' : 'じょうろ を うえきばち の うえ で はなそう' }; },
  germ_cmp: sess => {
    const c = T(sess, 'nogerm') && has(sess, o => o.t === 'nogerm' && o.why === 'cold'), a = has(sess, o => o.t === 'nogerm' && o.why === 'air'), d = has(sess, o => o.t === 'germ' && o.dark), n = [c, a, d].filter(Boolean).length;
    return { done: n === 3, text: n === 3 ? 'め が でた ものと でない ものが わかった！' : `わかった こと ${n} / 3（⏩ で ひ を すすめて よく みよう）` };
  },
  light_cmp: sess => { const l = T(sess, 'light_grow'), d = T(sess, 'dark_grow'); return { done: l && d, text: l && d ? 'ちがい が わかった！' : 'ひ を すすめて、2つ の め を くらべよう' }; },
  bend: sess => { const ok = T(sess, 'bend'); return { done: ok, text: ok ? 'ランプ の ほう へ まがった！' : 'ランプ を タップ して つけて みよう' }; },
  seed: sess => { const ok = T(sess, 'seed'), f = T(sess, 'flower'); return { done: ok, text: ok ? 'たね が できた！' : f ? 'はな が さいた！ もう すこし まって みよう' : T(sess, 'wilt') ? 'しおれちゃった！ みず を あげよう' : 'みず を あげながら そだてよう（はな → たね）' }; },
  revive: sess => { const ok = T(sess, 'revive'); return { done: ok, text: ok ? 'げんき に なった！' : 'しおれて いる…。どう したら いい かな？' }; },
  fert_grow: sess => { const ok = T(sess, 'fert_grow'); return { done: ok, text: ok ? 'おおきく なった！' : T(sess, 'fert') ? 'ひりょう を いれた！ ひ を すすめよう' : T(sess, 'starve') ? 'のびなく なった…。なに が たりない かな？' : 'だっしめん の め を おおきく そだてよう' }; },
  green_again: sess => { const ok = T(sess, 'green_again'); return { done: ok, text: ok ? 'みどり に なった！' : 'きいろい め を みどり に したい。どう する？' }; },
};

/* ---------- はっけん ---------- */
const discoveries = [
  { id: 'p_water', labId: 'biology', title: 'たね が め を だす には みず が いる', instruments: ['pot', 'can'], missions: [],
    cond: sess => has(sess, o => o.t === 'germ' && !o.dark) && has(sess, o => o.t === 'nogerm' && o.why === 'dry'), result: () => ['みず を あげた たね は め が でた', 'みず を あげなかった たね は め が でなかった'],
    kid: 'たね は、みず を すうと め を だす じゅんび を はじめる よ。かわいた ままの たね は ねむった まま なんだ。', adv: '種子は吸水すると呼吸と発芽が始まる。乾いた種子は休眠したまま。' },
  { id: 'p_temp', labId: 'biology', title: 'つめたすぎる と め が でない', instruments: ['pot', 'cold'], missions: [],
    cond: sess => has(sess, o => o.t === 'nogerm' && o.why === 'cold') && T(sess, 'germ'), result: () => ['つめたい いた（5℃）の うえ の たね は、みず が あっても め が でなかった'],
    kid: 'たね が め を だす には、ちょうど よい あたたかさ が いる よ。だから あさがお は はる に たね を まく んだ。', adv: '発芽には適した温度が必要（アサガオは 20〜25℃くらい）。低温では発芽しない。' },
  { id: 'p_air', labId: 'biology', title: 'みず の なか では め が でない（くうき が いる）', instruments: ['cup', 'pot'], missions: [],
    cond: sess => has(sess, o => o.t === 'nogerm' && o.why === 'air') && T(sess, 'germ'), result: () => ['みず に しずめた たね は め が でなかった'],
    kid: 'たね も いき を して いる よ。みず に しずめる と くうき が すえなくて、め が でない んだ。', adv: '発芽には酸素（空気）が必要。種子は呼吸してエネルギーを得ている。' },
  { id: 'p_nolight', labId: 'biology', title: 'め は くらくても でる', instruments: ['pot', 'box'], missions: [],
    cond: sess => has(sess, o => o.t === 'germ' && o.dark), result: () => ['くらい はこ の なか でも、たね から め が でた'],
    kid: 'め を だす ときは、たね の なか の えいよう を つかう ので、ひかり は なくても だいじょうぶ。つち の なか は くらい もんね。', adv: '発芽に光は必要ない（種子の養分を使う）。発芽の3条件は 水・適温・空気。' },
  { id: 'p_light', labId: 'biology', title: 'みどり で げんき に そだつ には ひかり が いる', instruments: ['pot', 'box'], missions: ['PM03'],
    cond: sess => (T(sess, 'light_grow') && T(sess, 'dark_grow')) || T(sess, 'green_again'), result: sess => T(sess, 'green_again') ? ['くらい ところ で きいろく なった め が、ひかり に あてたら みどり に なった'] : ['ひかり に あてた め は みどり で しっかり', 'くらい はこ の め は きいろくて ひょろひょろ'],
    kid: 'しょくぶつ は ひかり を あびて、はっぱ で じぶん の えいよう を つくる よ。ひかり が ないと きいろく ひょろひょろ に なる。もやし も くらい ところ で そだてて いる んだ。', adv: '光合成：葉の葉緑体で光を使って養分（でんぷん）をつくる。光がないと葉緑素ができず黄色く徒長する。' },
  { id: 'p_bend', labId: 'biology', title: 'しょくぶつ は ひかり の ほう へ のびる', instruments: ['pot', 'lamp'], missions: [],
    cond: sess => T(sess, 'bend'), result: () => ['ランプ を つけたら、くき が ランプ の ほう へ まがった'],
    kid: 'しょくぶつ は ひかり を たくさん あびたい ので、ひかり の ほう へ のびて いく よ。まどべ の はな が そと を むく のも この ため。', adv: '光屈性：光の当たらない側の細胞がよく伸びるので、茎は光の方へ曲がる（オーキシンという物質のはたらき）。' },
  { id: 'p_wilt', labId: 'biology', title: 'みず が ないと しおれる。みず を あげると もどる', instruments: ['pot', 'can'], missions: ['PM01'],
    cond: sess => T(sess, 'revive'), result: () => ['みず が なくなって しおれた あさがお が、みず を あげたら しゃんと した'],
    kid: 'しょくぶつ の からだ は みず で ぴんと して いる よ。みず が たりないと くたっと しおれて、みず を すうと また げんき に なる んだ。', adv: '植物は細胞の中の水の圧力（膨圧）で形を保つ。水が不足すると膨圧が下がってしおれる。' },
  { id: 'p_fert', labId: 'biology', title: 'め が でた あと そだつ には えいよう が いる', instruments: ['pot', 'fert'], missions: ['PM02'],
    cond: sess => T(sess, 'fert_grow'), result: () => ['だっしめん の め は のびなく なった けど、ひりょう を いれたら おおきく なった'],
    kid: 'め が でる ときは たね の なか の えいよう で だいじょうぶ。でも おおきく そだつ には、つち や ひりょう の えいよう が いる よ。', adv: '発芽までは種子の養分で育つが、その後は根から肥料分（窒素・リン・カリウムなど）を吸収して成長する。' },
  { id: 'p_flower', labId: 'biology', title: 'はな が さいた あと に たね が できる', instruments: ['pot', 'can'], missions: [],
    cond: sess => T(sess, 'seed'), result: () => ['はな が さいて、しぼんだ あと に たね が できた'],
    kid: 'あさがお の はな が さいた あと には、まるい み が できて、なか に たね が はいって いる よ。その たね を まくと、また あさがお が そだつ んだ。', adv: '花が受粉すると、めしべのもとがふくらんで実になり、中に種子ができる。種子 → 発芽 → 成長 → 開花 → 結実 の いのち の つながり。' },
];

/* ---------- じっけん ---------- */
const pot = (id, x, st = {}, pa = {}) => I(id, 'pot', x, FLOOR, { soil: 0, ...pa }, st);
const experiments = [
  { id: 'P01', labId: 'biology', title: 'たね から め を だそう', icon: '🌱',
    question: 'たね に みず を あげると、どう なる かな？',
    predict: { q: 'たね に みず を あげると？', c: ['め が でる', 'なにも おきない', 'たね が とける'], result: sess => T(sess, 'germ') ? 0 : null },
    setup: () => [pot('a', 0.13), pot('b', 0.29), I('w', 'can', 0.4, FLOOR - 0.022)], locked: ['a', 'b'], palette: [], goal: 'germ',
    guide: 'じょうろ を ドラッグ して、ひだり の うえきばち だけ に みず を あげよう。みぎ は みず なし で くらべるよ。',
    hints: ['じょうろ を うえきばち の うえ まで もって いって、てを はなそう。', '⏩ はやおくり で ひ を すすめられる よ。', 'みず を あげなかった ほう は どう なった？'],
    explain: { kid: 'みず を あげた たね から め が でた ね。みず を あげない たね は、ねむった まま だった よ。', adv: '種子は吸水すると発芽が始まる。' },
    check: { q: 'たね が め を だす のに いる もの は？', c: ['みず', 'すな', 'おと'], a: 0 },
    discoveryIds: ['p_water'], rewardStars: 2, next: 'P02' },
  { id: 'P02', labId: 'biology', title: 'め が でる ひみつ', icon: '🔍',
    question: 'つめたい ところ・みず の なか・くらい ところ。め が でる のは どれ かな？',
    predict: { q: 'め を だす のに いらない もの は？', c: ['ひかり', 'みず', 'あたたかさ'], result: sess => has(sess, o => o.t === 'germ' && o.dark) ? 0 : null },
    setup: () => [pot('a', 0.06, { w: 1 }), I('C', 'cold', 0.16, FLOOR), pot('b', 0.16, { w: 1, on: 'C' }), I('c', 'cup', 0.26, FLOOR), pot('d', 0.37, { w: 1 }), I('x', 'box', 0.37, FLOOR, {}, { on: 'd' })],
    locked: ['a', 'b', 'c', 'd', 'C'], palette: [], goal: 'germ_cmp',
    guide: 'ぜんぶ の たね に みず が ある よ。⏩ で ひ を すすめて、め が でる か くらべよう。',
    hints: ['⏩ はやおくり を つかう と はやい よ。', 'うえきばち を タップ すると、いま の ようす が わかる よ。', 'くらい はこ の なか も よく みて ね。'],
    explain: { kid: 'つめたい ところ と みず の なか では め が でなかった。くらい はこ の なか では め が でた ね。め を だす には みず・あたたかさ・くうき が いる けど、ひかり は いらない んだ。', adv: '発芽の3条件：水・適温・空気（酸素）。光は不要。' },
    check: { q: 'たね が め を だす のに いらない のは？', c: ['ひかり', 'みず', 'ちょうど よい あたたかさ'], a: 0 },
    discoveryIds: ['p_temp', 'p_air', 'p_nolight'], rewardStars: 2, next: 'P03' },
  { id: 'P03', labId: 'biology', title: 'ひかり と そだつ', icon: '☀️',
    question: 'あかるい ところ と くらい ところ。め は どう そだつ かな？',
    predict: { q: 'くらい はこ の なか で そだてると？', c: ['きいろく ひょろひょろ', 'みどり で げんき', 'すぐ はな が さく'], result: sess => T(sess, 'dark_grow') ? 0 : null },
    setup: () => [pot('a', 0.1, { w: 1, pre: 1 }), pot('b', 0.3, { w: 1, pre: 1 }), I('x', 'box', 0.3, FLOOR, {}, { on: 'b' }), I('w', 'can', 0.2, FLOOR - 0.022)], locked: ['a', 'b'], palette: [], goal: 'light_cmp',
    guide: 'ひだり は あかるい ところ、みぎ は くらい はこ の なか。⏩ で ひ を すすめて、2つ を くらべよう。',
    hints: ['⏩ はやおくり で ひ を すすめよう。', 'はっぱ の いろ と くき の ふとさ を くらべて みて ね。', 'しおれたら じょうろ で みず を あげよう。'],
    explain: { kid: 'ひかり に あてた め は みどり で しっかり、くらい ところ の め は きいろくて ひょろひょろ だった ね。そだつ には ひかり が いる んだ。', adv: '光合成ができないと葉緑素がつくられず、茎だけがひょろ長く伸びる（黄化・徒長）。' },
    check: { q: 'しょくぶつ が みどり で げんき に そだつ には？', c: ['ひかり', 'くらやみ', 'おおきな おと'], a: 0 },
    discoveryIds: ['p_light'], rewardStars: 2, next: 'P04' },
  { id: 'P04', labId: 'biology', title: 'ひかり の ほう へ', icon: '💡',
    question: 'よこ から ひかり を あてると、しょくぶつ は どう なる かな？',
    predict: { q: 'ランプ を よこ で つけると？', c: ['ランプ の ほう へ まがる', 'はんたい へ まがる', 'まっすぐ の まま'], result: sess => T(sess, 'bend') ? 0 : null },
    setup: () => [pot('a', 0.17, { w: 1, pre: 1 }), I('L', 'lamp', 0.32, FLOOR), I('w', 'can', 0.05, FLOOR - 0.022)], locked: ['a'], palette: [], goal: 'bend',
    guide: 'ランプ を タップ して つけて、ひ を すすめよう。ランプ を はんたい がわ に うごかしても いいよ。',
    hints: ['ランプ を タップ すると つく よ。', '⏩ で ひ を すすめて みよう。', 'ランプ を ひだり に もって いくと…？'],
    explain: { kid: 'しょくぶつ は ランプ の ほう へ まがって のびた ね。ひかり を たくさん あびたい んだ。', adv: '光屈性：光の当たらない側がよく伸びるため、茎は光源の方へ曲がる。' },
    check: { q: 'しょくぶつ は ひかり の ほう へ …', c: ['のびる', 'にげる', 'しずむ'], a: 0 },
    discoveryIds: ['p_bend'], rewardStars: 2, next: 'P05' },
  { id: 'P05', labId: 'biology', title: 'はな を さかせよう', icon: '🌸',
    question: 'あさがお を そだてて いくと、さいご は どう なる かな？',
    predict: { q: 'はな が さいた あと には？', c: ['たね が できる', 'はっぱ が ふえる だけ', 'また め が でる'], result: sess => T(sess, 'seed') ? 0 : null },
    setup: () => [pot('a', 0.2, { w: 1, pre: 1 }), I('w', 'can', 0.36, FLOOR - 0.022)], locked: ['a'], palette: [], goal: 'seed',
    guide: 'みず を あげながら、あさがお を そだてよう。しおれたら みず を あげて ね。',
    hints: ['⏩ はやおくり で ひ を すすめよう。', 'つち が かわいたら じょうろ で みず を あげよう。', 'はな が さいた あと も よく みて いて ね。'],
    explain: { kid: 'つぼみ → はな → たね の じゅんに かわった ね。できた たね を まくと、また あさがお が そだつ よ。', adv: '開花・受粉の後、実ができて中に種子ができる。種子は次の世代のはじまり。' },
    check: { q: 'あさがお の はな の あと に できる もの は？', c: ['たね', 'いし', 'こおり'], a: 0 },
    discoveryIds: ['p_flower', 'p_wilt'], rewardStars: 2 },
];

/* ---------- けんきゅう ミッション ---------- */
const missions = [
  { id: 'PM01', labId: 'biology', title: 'しおれた あさがお を たすけよう', icon: '💧', aim: 'しおれた あさがお を げんき に しよう', rule: 'うえきばち は うごかせない',
    description: 'あさがお が くたっと しおれて いる！ どう したら げんき に なる かな？',
    setup: () => [pot('a', 0.2, { pre: 2, m: 0, wilt: true }), I('w', 'can', 0.37, FLOOR - 0.022), I('f', 'fert', 0.06, FLOOR - 0.022)], locked: ['a'], palette: [], goal: 'revive',
    hints: ['つち は かわいて いる かな？', 'じょうろ を うえきばち の うえ で はなそう。'],
    explain: { kid: 'みず を あげたら、しゃんと げんき に なった ね！', adv: '吸水して細胞の膨圧が戻ると、しおれた植物は元に戻る。' }, rewardStars: 3 },
  { id: 'PM02', labId: 'biology', title: 'だっしめん の め を おおきく', icon: '🧪', aim: 'だっしめん の め を 6 cm より おおきく そだてよう', rule: 'うえきばち は うごかせない',
    description: 'だっしめん（わた）で め が でた けど、すこし のびたら とまって しまう。おおきく する には…？',
    setup: () => [pot('a', 0.2, { w: 1, pre: 1 }, { soil: 1 }), I('w', 'can', 0.37, FLOOR - 0.022), I('f', 'fert', 0.05, FLOOR - 0.022)], locked: ['a'], palette: [], goal: 'fert_grow',
    hints: ['⏩ で ひ を すすめて、どこ まで のびる か みて みよう。', 'だっしめん には えいよう が ない よ。', 'ひりょう を うえきばち の うえ で はなそう。'],
    explain: { kid: 'ひりょう を いれたら、また ぐんぐん のびた ね！ そだつ には えいよう が いる んだ。', adv: '発芽後の成長には肥料分が必要。' }, rewardStars: 3 },
  { id: 'PM03', labId: 'biology', title: 'きいろい め を みどり に', icon: '🟩', aim: 'きいろい め を みどり に しよう', rule: 'うえきばち は うごかせない',
    description: 'くらい はこ の なか で、め が きいろく ひょろひょろ に なって しまった。みどり に もどせる かな？',
    setup: () => [pot('a', 0.2, { w: 1, pre: 3 }), I('x', 'box', 0.2, FLOOR, {}, { on: 'a' }), I('w', 'can', 0.38, FLOOR - 0.022)], locked: ['a'], palette: [], goal: 'green_again',
    hints: ['はこ の なか は くらい ね。', 'はこ を ドラッグ して どけて みよう。', '⏩ で ひ を すすめよう。'],
    explain: { kid: 'はこ を どけて ひかり に あてたら、みどり に もどった ね！', adv: '光が当たると葉緑素がつくられ、緑色になる。' }, rewardStars: 3 },
];

/* ---------- かんさつ ひょう ---------- */
function observeHTML(sess) {
  if (!sess.def || (sess.def.id !== 'P01' && sess.def.id !== 'P02') || !sess.sim) return '';
  const L = sess.ws.instances, rows = [];
  for (const p of L) {
    if (p.instrumentId !== 'pot' && p.instrumentId !== 'cup') continue;
    const r = sess.sim.res(p.instanceId), box = L.some(b => b.instrumentId === 'box' && b.state.on === p.instanceId), cold = p.state.on && L.some(c => c.instanceId === p.state.on && c.instrumentId === 'cold');
    const name = p.instrumentId === 'cup' ? 'みず の なか' : cold ? 'つめたい' : box ? 'くらい' : p.state.w ? 'みず あり' : 'みず なし';
    const known = r.germ || (r.age || 0) >= 4;
    rows.push(`<span class="${known ? (r.germ ? 'yes' : 'no') : ''}"><em>${name}</em><b>${!known ? '…' : r.germ ? 'め が でた' : 'でない'}</b></span>`);
  }
  return rows.length ? `<div class="obsgrid">${rows.join('')}</div>` : '';
}

export default {
  id: 'biology', name: 'しょくぶつ の けんきゅうしつ', short: 'しょくぶつ', color: '#4aa860', bg: '#e6f6e6', desk: DESK, deskStyle: 'side',
  instruments: INST, palette: ['pot', 'cup', 'can', 'fert', 'box', 'lamp', 'cold'], experiments, missions, discoveries, conditions, createSim, observeHTML,
  freeTools: [{ id: 'fast', short: 'はやおくり', icon: '⏩' }],
};
