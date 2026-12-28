/* じっけん がめん（きょうつう）：つくえ（Canvas）・どうぐ の いちらん・そうさ・じっけん の すすめかた。
   ぶつり は labs/○○ の シミュレーション、ここ は え と そうさ だけ。 */
import '../../../common/power.js';
import { SCI, saveSci, giveStars, Learn, say, sfx, points } from '../core/state.js';
import { SCENE, CHOICE, CHECK, ICON, HOW } from './pics.js';
import { makeSession } from '../core/session.js';
import { thumbURL, rr, circle } from '../core/draw.js';
import { newId } from '../core/workspace.js';
import { LAB } from '../labs/registry.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const POS = ['よそう と ちがった ね！ あたらしい はっけん だ！', 'あれ？ よそう と ちがった ね！ どうして こう なった の かな？', 'よそう と ちがう けっか も、だいじ な はっけん だよ！', 'ほかの もの でも ためして みよう！'];
const STEP = 1 / 480;

let X = null;   // いまの がめん

export function openScreen(o, nav) {
  closeScreen();
  const lab = LAB[o.lab];
  const def = o.def || null, kind = o.kind;
  const ws0 = o.ws ? JSON.parse(JSON.stringify(o.ws)) : def ? { instances: def.setup(), connections: def.connections ? def.connections() : [] } : { instances: [], connections: [] };
  const sess = makeSession({ lab, kind, def, ws: ws0, onDiscover: (d, stars) => { banner(`✨ はっけん！「${d.title}」${stars ? ` ⭐＋${stars}` : ''}　📓 に のったよ`, 'disc'); const nb = $('#xnoteb'); if (nb) nb.hidden = false; }, toast: t => toast(t) });
  const sim = lab.createSim(sess); sess.sim = sim;
  X = { lab, def, kind, sess, sim, nav, o, running: kind !== 'exp', sel: null, selWire: null, pend: null, rubber: null, drag: null, hintN: 0, done: !!(def && (kind === 'exp' ? SCI.exps[def.id]?.done : SCI.missions[def.id]?.done)), finished: false, dirty: false, saveId: o.saveId || null, raf: 0, acc: 0, last: 0, initial: JSON.parse(JSON.stringify(sess.ws)), opts: {} };
  for (const t of lab.freeTools || []) X.opts[t.id] = t.id === 'flow' ? SCI.settings.flow : t.id === 'field' ? SCI.settings.field : !!t.def;
  // hybrid（でんき＋じしゃく）：うごく もの が あっても かいろ は かわった とき に けいさん しなおす
  sess.wsObj.on((why) => { if (why === 'undo' || why === 'redo' || why === 'load' || why === 'add' || why === 'remove') sim.reset(); else if (!sim.realtime || sim.hybrid) sim.update(why); if (why !== 'state' || !sim.realtime) X.dirty = true; renderInsp(); if (X.rt !== sim.realtime) { X.rt = sim.realtime; ctrl(); } });
  new Set(sess.ws.instances.map(i => i.instrumentId)).forEach(id => { SCI.used[id] = (SCI.used[id] || 0) + 1; Learn.note('inst', id); });
  Learn.start({ lab: lab.id, id: def ? def.id : 'free', mode: kind === 'exp' ? 'experiment' : kind === 'mis' ? 'mission' : 'free', title: def ? def.title : lab.name + '（じゆう けんきゅう）' });
  saveSci();
  X.rt = sim.realtime;
  render();
  X.stop = PW.loop(loop, { touch: 60, get rest() { return X && X.sim.realtime && X.running ? 0 : 10; } }); // でんち（common/power.js）。じっけんが うごいて いる ときは おそく しない
  if (kind === 'exp') introExp(); else if (kind === 'mis') introMission(); else msg(o.msg || 'すきな どうぐ を えらんで、じゆう に じっけん しよう！', true, o.msg ? null : howPic());
  window.__sci.X = X;
}
export function closeScreen() { if (!X) return; X.stop && X.stop(); try { X.ro && X.ro.disconnect(); } catch (e) { } Learn.finish(X.finished); X = null; }

/* ---------- がめん の かたち ---------- */
function render() {
  const { lab, def, kind } = X;
  const pal = kind === 'free' ? lab.palette : (def.palette || []);
  const title = def ? def.title : 'じゆう けんきゅう';
  $('#view').innerHTML = `<div class="xs ${pal.length ? 'haspal' : ''}" style="--lab:${lab.color};--labbg:${lab.bg}">
  <header class="xtop"><button class="xb" data-x="back" aria-label="もどる">←</button><div class="xttl"><small>${esc(lab.short)} ・ ${kind === 'exp' ? 'はじめて の じっけん' : kind === 'mis' ? 'けんきゅう ミッション' : 'じゆう けんきゅう'}</small><b>${esc(title)}</b></div><button class="xb xnote" data-x="note" aria-label="ノート">📓<i class="nb" id="xnoteb" hidden></i></button><span class="chip">⭐ <b id="xpts">${points()}</b></span><button class="xb" data-x="settings" aria-label="せってい">⚙️</button></header>
  <div class="xbody">
    ${pal.length ? `<aside class="xpal" id="xpal"><div class="xpalh">どうぐ</div>${pal.map(id => { const d = lab.instruments[id]; return `<button class="tool" data-x="add" data-a="${id}"><img src="${thumbURL(d)}" alt=""><span>${esc(d.name)}</span></button>`; }).join('')}</aside>` : ''}
    <div class="xstage" id="xstage"><canvas id="xcv"></canvas><div class="xgoal" id="xgoal" hidden></div><div class="xinsp" id="xinsp" hidden></div><div class="xban" id="xban" hidden></div><div class="xtoast" id="xtoast" hidden></div></div>
  </div>
  <div class="xctrl" id="xctrl"></div>
  <div class="xmsg"><div class="xmoko" id="xside">${MOKO()}</div><div class="xmsgb"><div id="xmsg"></div></div><div id="xobs"></div></div>
</div>`;
  ctrl();
  const cv = $('#xcv'); X.cv = cv; X.ctx = cv.getContext('2d');
  X.ro = new ResizeObserver(fit); X.ro.observe($('#xstage')); fit();
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('#view').onclick = click;
}
function ctrl() {
  const rt = X.sim.realtime, sp = SCI.settings.speed;
  $('#xctrl').innerHTML = `${rt ? `<button class="cb ${X.running ? '' : 'go'}" data-x="run">${X.running ? '⏸<span>とめる</span>' : '▶<span>じっけん</span>'}</button>` : ''}
   <button class="cb" data-x="undo" ${X.sess.wsObj.undoS.length ? '' : 'disabled'}>↶<span>もどす</span></button><button class="cb" data-x="redo" ${X.sess.wsObj.redoS.length ? '' : 'disabled'}>↷<span>すすむ</span></button>
   <button class="cb" data-x="reset">🔄<span>はじめから</span></button>
   ${X.kind !== 'free' ? `<button class="cb" data-x="hint">💡<span>ヒント</span></button><button class="cb expl ${X.ready ? 'ready' : ''}" data-x="explain">📖<span>せつめい</span></button>` : `<button class="cb" data-x="save">💾<span>ほぞん</span></button>`}
   ${rt ? `<button class="cb" data-x="speed">${sp < 1 ? '🐢' : sp > 1 ? '🐇' : '🚶'}<span>${sp < 1 ? 'ゆっくり' : sp > 1 ? 'はやい' : 'ふつう'}</span></button>` : ''}
   ${(X.lab.freeTools || []).map(t => `<button class="cb tog ${X.opts[t.id] ? 'on' : ''}" data-x="opt" data-a="${t.id}">${t.icon || '👁'}<span>${t.short || (t.id === 'field' ? 'さてつ' : 'ながれ')}</span></button>`).join('')}`;
}
function fit() {
  if (!X) return; const st = $('#xstage'); if (!st) return;
  const r = st.getBoundingClientRect(), dpr = Math.min(2.5, window.devicePixelRatio || 1);
  X.cw = Math.max(50, r.width); X.ch = Math.max(50, r.height);
  X.cv.width = Math.round(X.cw * dpr); X.cv.height = Math.round(X.ch * dpr); X.cv.style.width = X.cw + 'px'; X.cv.style.height = X.ch + 'px'; X.dpr = dpr;
  // うえ は めあて（🎯）の ぶん あける。たてながで あまる ときは つくえ を うえ に よせて、した に ボタン の ばしょ を のこす
  const D = X.lab.desk, top = 40, s = Math.min(X.cw * 0.97 / D.w, (X.ch - top - 6) / D.h);
  const ox = (X.cw - D.w * s) / 2, oy = top + Math.min((X.ch - top - D.h * s) / 2, X.ch > X.cw ? 6 : 1e9);
  X.V = { s, ox, oy, toPx: (x, y) => ({ x: ox + x * s, y: oy + y * s }), toM: (px, py) => ({ x: (px - ox) / s, y: (py - oy) / s }) };
}

/* ---------- まいフレーム ---------- */
function loop(t) {
  if (!X) return;
  const dt = Math.min(0.05, X.last ? (t - X.last) / 1000 : 0); X.last = t;
  try {
    if (X.sim.realtime && X.running) {
      X.acc += dt * SCI.settings.speed; let n = 0;
      while (X.acc >= STEP && n < 30) { X.sim.step(STEP); X.acc -= STEP; n++; }
      if (n >= 30) X.acc = 0;
    } else if (X.sim.tick) X.sim.tick(dt);   // うごき の アニメーション（からくり：てこ・はぐるま・ころがる ボール など）
    draw(dt);
    X.tick = (X.tick || 0) + dt;
    if (X.tick > 0.25) { X.tick = 0; slowTick(); }
  } catch (e) { console.error(e); try { X.sim.reset(); } catch (e2) { } }   // けいさん の エラー で がめん を とめない
}
function slowTick() {
  if (!X) return;
  const g = X.sess.goal();
  const el = $('#xgoal');
  if (g && el) { el.hidden = false; el.className = 'xgoal' + (g.done ? ' ok' : g.fail ? ' ng' : ''); el.textContent = (g.done ? '✔ ' : '🎯 ') + (g.fail || g.text); }
  if (g && g.done && !X.finished && !X.popOpen) { X.finished = true; if (Learn.cur) Learn.cur.done = true; setTimeout(markDone, 450); }
  const ob = $('#xobs'); if (ob) { const h = X.lab.observeHTML(X.sess) + advNote(); if (ob._h !== h) { ob.innerHTML = h; ob._h = h; } }
  if (X.sel && (X.sim.realtime || X.sim.live)) { const t = $('#xinsp .it'); if (t) { const i = X.sess.wsObj.inst(X.sel); if (i) t.textContent = X.sim.info(i, adv()) || ''; } }
}
const adv = () => SCI.settings.level === 'adv';
function advNote() {
  if (!adv()) return '';
  if (X.lab.id === 'electricity') return `<div class="adv">オーム の ほうそく：でんりゅう I ＝ でんあつ V ÷ ていこう R　／　でんりょく P ＝ V × I</div>`;
  if (X.lab.id === 'optics') return `<div class="adv">はんしゃ：はいる かくど ＝ はねかえる かくど（てんせん は ほうせん）　／　くっせつ：n₁ sinθ₁ ＝ n₂ sinθ₂</div>`;
  if (X.lab.id === 'water') return `<div class="adv">うく・しずむ：みつど（おなじ かさ の おもさ）が みず より ちいさい と うく　／　ふりょく ＝ おしのけた みず の おもさ　／　みず は 0℃ で こおり 100℃ で わく（かわる あいだ は おんど が かわらない）</div>`;
  if (X.lab.id === 'mechanics') return `<div class="adv">てこ：おもさ × ささえ から の きょり が おなじ だと つりあう　／　はぐるま：まわる はやさ は はの かず に はんぴれい　／　ふりこ：T ＝ 2π√(L÷g)</div>`;
  if (X.lab.id === 'biology') return `<div class="adv">はつが の じょうけん：みず・てきとう な おんど・くうき（ひかり は いらない）　／　せいちょう：ひかり（こうごうせい）・みず・ひりょう　／　1にち ＝ 2.5びょう（⏩ 0.6びょう）</div>`;
  if (X.lab.id === 'space') return `<div class="adv">じてん：1にち に 1かい　／　つき の みちかけ：やく 29.5にち　／　こうてん：1ねん（ちじく の かたむき 23.4°）　※ おおきさ・きょり は ほんとう の わりあい では ない</div>`;
  if (X.lab.id === 'magnet') return `<div class="adv">えらんだ もの に はたらく じきてきな ちから を ピンク の やじるし で しめす よ（ながさ は つよさ の めやす）</div>`;
  return '';
}

/* ---------- え ---------- */
function draw(dt) {
  const { ctx, V, sess, sim, lab } = X; if (!V) return;
  ctx.setTransform(X.dpr, 0, 0, X.dpr, 0, 0); ctx.clearRect(0, 0, X.cw, X.ch);
  // つくえ
  const D = lab.desk, p0 = V.toPx(0, 0), W = D.w * V.s, H = D.h * V.s;
  ctx.save(); rr(ctx, p0.x, p0.y, W, H, 16);
  ctx.fillStyle = lab.deskStyle === 'mat' ? '#cfe9d4' : lab.deskStyle === 'dark' ? '#23263a' : lab.deskStyle === 'side' ? '#e6f1f8' : '#f1dfbf'; ctx.fill(); ctx.clip();
  ctx.lineWidth = 1;
  for (let k = 0; k * 0.01 <= Math.max(D.w, D.h); k++) {
    ctx.strokeStyle = lab.deskStyle === 'dark' ? (k % 5 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.09)') : lab.deskStyle === 'side' ? (k % 5 ? 'rgba(70,120,160,.07)' : 'rgba(70,120,160,.16)') : lab.deskStyle === 'mat' ? (k % 5 ? 'rgba(60,130,80,.13)' : 'rgba(60,130,80,.3)') : (k % 5 ? 'rgba(150,110,60,.08)' : 'rgba(150,110,60,.18)');
    const x = p0.x + k * 0.01 * V.s, y = p0.y + k * 0.01 * V.s;
    ctx.beginPath(); ctx.moveTo(x, p0.y); ctx.lineTo(x, p0.y + H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p0.x, y); ctx.lineTo(p0.x + W, y); ctx.stroke();
  }
  ctx.restore();
  ctx.save(); rr(ctx, p0.x, p0.y, W, H, 16); ctx.strokeStyle = lab.deskStyle === 'mat' ? '#8cc79a' : lab.deskStyle === 'dark' ? '#4a5070' : lab.deskStyle === 'side' ? '#a8c4d8' : '#d2b383'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  const opt = { adv: adv(), sel: X.sel, selWire: X.selWire, dt, ...X.opts };
  sim.drawUnder && sim.drawUnder(ctx, V, opt);
  sim.drawField && sim.drawField(ctx, V, opt);
  sim.drawWires && sim.drawWires(ctx, V, opt);
  // どうぐ（layer が ちいさい もの から かく：ゆか の マット・さか・てこ → おもり・ボール）
  for (const inst of ordered()) {
    const d = lab.instruments[inst.instrumentId]; if (!d) continue;
    const q = poseOf(inst), p = V.toPx(q.x, q.y);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(q.a); ctx.scale(V.s / 1000, V.s / 1000);
    ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowOffsetY = 1.5; ctx.shadowBlur = 2;
    try { d.draw(ctx, inst, { res: sim.res && sim.res(inst.instanceId), t: performance.now() / 1000 }); } catch (e) { }
    ctx.restore();
  }
  // えらんで いる もの
  if (X.sel) {
    const inst = sess.wsObj.inst(X.sel), d = inst && lab.instruments[inst.instrumentId];
    if (d && !d.noSel) {
      const q = poseOf(inst), p = V.toPx(q.x, q.y), k = V.s / 1000, oy = (d.shape.oy || 0) * k;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(q.a); ctx.setLineDash([6, 5]); ctx.strokeStyle = '#ff5fa0'; ctx.lineWidth = 2.5;
      if (d.shape.type === 'circle') { circle(ctx, 0, 0, d.shape.r * k + 6); ctx.stroke(); } else { rr(ctx, -d.shape.w * k / 2 - 6, oy - d.shape.h * k / 2 - 6, d.shape.w * k + 12, d.shape.h * k + 12, 8); ctx.stroke(); }
      ctx.setLineDash([]);
      if (!sess.locked.has(inst.instanceId) && !d.fixedRot) { const hy = -(d.shape.type === 'circle' ? d.shape.r : d.shape.h / 2) * k - 26; ctx.strokeStyle = '#ff5fa0'; ctx.beginPath(); ctx.moveTo(0, hy + 12); ctx.lineTo(0, -(d.shape.type === 'circle' ? d.shape.r : d.shape.h / 2) * k - 6); ctx.stroke(); circle(ctx, 0, hy, 12); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ff5fa0'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↻', 0, hy + 1); }
      ctx.restore();
    }
  }
  // たんし（でんき）
  if (lab.electrical) {
    for (const inst of sess.ws.instances) {
      const d = lab.instruments[inst.instrumentId]; if (!d || !d.ports) continue;
      for (const port of d.ports) {
        const w = lab.portWorld(inst, port), p = V.toPx(w.x, w.y), on = X.pend && X.pend.instanceId === inst.instanceId && X.pend.portId === port.id;
        ctx.save(); circle(ctx, p.x, p.y, on ? 10 : 7); ctx.fillStyle = on ? '#ff5fa0' : port.id === 'pos' ? '#e2483d' : port.id === 'neg' ? '#33333a' : '#c9a24a'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
        if (on) { ctx.globalAlpha = 0.35; circle(ctx, p.x, p.y, 18 + 3 * Math.sin(performance.now() / 150)); ctx.fill(); }
        ctx.restore();
      }
    }
    if (X.pend && X.rubber) { const inst = sess.wsObj.inst(X.pend.instanceId); if (inst) { const port = lab.instruments[inst.instrumentId].ports.find(p => p.id === X.pend.portId), w = lab.portWorld(inst, port), p = V.toPx(w.x, w.y); ctx.save(); ctx.strokeStyle = 'rgba(255,95,160,.8)'; ctx.lineWidth = 4; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(X.rubber.x, X.rubber.y); ctx.stroke(); ctx.restore(); } }
  }
  sim.drawOver && sim.drawOver(ctx, V, opt);
  if (X.drag && X.drag.started && X.drag.lift > 4 && X.drag.fp) {   // ゆび → もちあげた もの を むすぶ しるし
    const f = X.drag.fp, inst = sess.wsObj.inst(X.drag.id), q = inst && poseOf(inst), o = q && V.toPx(q.x, q.y);
    ctx.save(); ctx.strokeStyle = 'rgba(255,95,160,.55)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
    if (o) { ctx.beginPath(); ctx.moveTo(f.x, f.y - 14); ctx.lineTo(o.x, o.y); ctx.stroke(); }
    ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,95,160,.18)'; circle(ctx, f.x, f.y, 16); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (sim.realtime && !X.running) { ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(ctx, X.cw / 2 - 70, 10, 140, 30, 15); ctx.fill(); ctx.fillStyle = '#8a6a6a'; ctx.font = '800 14px "M PLUS Rounded 1c",system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⏸ とまって いるよ', X.cw / 2, 25); ctx.restore(); }
}

/* ---------- そうさ ---------- */
const LIFT = 64;   // タッチ で もちあげる たかさ（px）
const evp = e => { const r = X.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function hitInst(p) {
  const { V, lab } = X, list = ordered();
  for (let i = list.length - 1; i >= 0; i--) {
    const inst = list[i], d = lab.instruments[inst.instrumentId]; if (!d) continue;
    const q = poseOf(inst), c = V.toPx(q.x, q.y), dx = p.x - c.x, dy = p.y - c.y, k = V.s / 1000, pad = 8;
    const ca = Math.cos(-q.a), sa = Math.sin(-q.a), lx = dx * ca - dy * sa, ly = dx * sa + dy * ca - (d.shape.oy || 0) * k;
    if (d.shape.type === 'circle' ? Math.hypot(lx, ly) <= d.shape.r * k + pad : Math.abs(lx) <= d.shape.w * k / 2 + pad && Math.abs(ly) <= d.shape.h * k / 2 + pad) return inst;
  }
  return null;
}
// みえて いる ばしょ（からくり：かたむいた てこ の うえ の おもり・ころがる ボール などは、ほぞん した ばしょ と ちがう）
function ordered() { const L = X.lab.instruments, ly = i => (L[i.instrumentId] && L[i.instrumentId].layer) || 0; return X.sess.ws.instances.map((i, k) => [i, k]).sort((a, b) => ly(a[0]) - ly(b[0]) || a[1] - b[1]).map(a => a[0]); }
function poseOf(inst) { const q = X.sim.pose && X.sim.pose(inst); return q || { x: inst.position.x, y: inst.position.y, a: inst.rotation }; }
function hitPort(p) {
  const { V, lab, sess } = X; if (!lab.electrical) return null; let best = null;
  for (const inst of sess.ws.instances) { const d = lab.instruments[inst.instrumentId]; for (const port of d.ports || []) { const w = lab.portWorld(inst, port), q = V.toPx(w.x, w.y), dd = Math.hypot(q.x - p.x, q.y - p.y); if (dd < 22 && (!best || dd < best.d)) best = { d: dd, instanceId: inst.instanceId, portId: port.id }; } }
  return best;
}
function hitHandle(p) {
  if (!X.sel || X.sess.locked.has(X.sel)) return false; const inst = X.sess.wsObj.inst(X.sel), d = inst && X.lab.instruments[inst.instrumentId]; if (!d || d.fixedRot) return false;
  const k = X.V.s / 1000, hy = -(d.shape.type === 'circle' ? d.shape.r : d.shape.h / 2) * k - 26, c = X.V.toPx(inst.position.x, inst.position.y);
  const hx = c.x - Math.sin(inst.rotation) * hy, hy2 = c.y + Math.cos(inst.rotation) * hy; return Math.hypot(p.x - hx, p.y - hy2) < 22;
}
function hitWire(p) {
  const { sim, sess } = X; if (!sim.paths) return null;
  for (const c of sess.ws.connections) { const P = sim.paths.get(c.id); if (!P) continue; for (let t = 0; t <= 1; t += 0.04) { const q = P(t); if (Math.hypot(q.x - p.x, q.y - p.y) < 13) return c.id; } }
  return null;
}
function down(e) {
  if (!X) return; Learn.poke(); e.preventDefault(); try { X.cv.setPointerCapture(e.pointerId); } catch (er) { }
  const p = evp(e), now = performance.now();
  const port = hitPort(p);
  if (port) {
    if (X.pend && (X.pend.instanceId !== port.instanceId || X.pend.portId !== port.portId)) { connect(X.pend, port); X.pend = null; X.rubber = null; return; }
    X.pend = port; X.rubber = p; X.drag = { mode: 'port', p0: p, t0: now }; X.sel = null; X.selWire = null; renderInsp(); sfx('click'); return;
  }
  if (hitHandle(p)) { X.drag = { mode: 'rot', id: X.sel, p0: p, t0: now, started: false }; return; }
  const inst = hitInst(p);
  if (inst) {
    X.sel = inst.instanceId; X.selWire = null; X.pend = null; renderInsp(); sfx('tap');
    const w = X.V.toM(p.x, p.y);
    const dd = X.lab.instruments[inst.instrumentId];
    X.drag = { mode: X.sess.locked.has(inst.instanceId) ? 'look' : 'move', id: inst.instanceId, p0: p, t0: now, off: { x: w.x - inst.position.x, y: w.y - inst.position.y }, started: false, touch: e.pointerType === 'touch' && !(dd && (dd.solo || dd.noLift)) };
    return;
  }
  const wid = hitWire(p);
  if (wid) { X.selWire = wid; X.sel = null; X.pend = null; renderInsp(); sfx('tap'); return; }
  X.sel = null; X.selWire = null; X.pend = null; X.rubber = null; renderInsp();
}
function move(e) {
  if (!X || !X.drag) return; Learn.poke();
  const p = evp(e), D = X.drag;
  if (D.mode === 'port') { X.rubber = p; return; }
  if (!D.started && Math.hypot(p.x - D.p0.x, p.y - D.p0.y) < 6) return;
  const inst = X.sess.wsObj.inst(D.id); if (!inst) return;
  if (D.mode === 'look') return;
  if (!D.started) { D.started = true; D.ts = performance.now(); const ie = $('#xinsp'); if (ie && D.mode === 'move') ie.hidden = true; X.sess.wsObj.commit(); Learn.note('changes'); SCI.stats.changes++; X.dirty = true; }
  if (D.mode === 'move') {
    // タッチ：ゆび の うえ に もちあげて みせる（すこし ずつ うえ へ。おく ばしょ も みえて いる ところ）
    D.fp = p; D.lift = D.touch ? LIFT * Math.min(1, (performance.now() - D.ts) / 120) : 0;
    const w = X.V.toM(p.x, p.y), Dk = X.lab.desk; let x = w.x - D.off.x, y = w.y - D.off.y - D.lift / X.V.s;
    x = Math.max(0.005, Math.min(Dk.w - 0.005, x)); y = Math.max(0.005, Math.min(Dk.h - 0.005, y));
    if (X.sim.realtime) X.sim.setDrag(D.id, x, y); else if (X.sim.dragTo) X.sim.dragTo(inst, x, y, w); else { inst.position.x = x; inst.position.y = y; X.sim.update('move'); }
  } else if (D.mode === 'rot') {
    const c = X.V.toPx(inst.position.x, inst.position.y); let a = Math.atan2(p.y - c.y, p.x - c.x) + Math.PI / 2;
    const sn = Math.PI / 12; a = Math.round(a / sn) * sn; inst.rotation = a;
    if (X.sim.realtime) { const en = X.sim.entry(D.id); if (en) { en.body.a = a; en.body.w = 0; } if (X.sim.hybrid) X.sim.update('rotate'); } else X.sim.update('rotate');
  }
}
function up(e) {
  if (!X || !X.drag) return; const D = X.drag; X.drag = null; const p = evp(e);
  if (D.mode === 'port') {
    const port = hitPort(p);
    if (port && X.pend && (port.instanceId !== X.pend.instanceId || port.portId !== X.pend.portId)) { connect(X.pend, port); X.pend = null; X.rubber = null; }
    else X.rubber = null;
    return;
  }
  const inst = X.sess.wsObj.inst(D.id);
  if (D.mode === 'move' && X.sim.realtime) X.sim.endDrag(D.id);
  if (D.mode === 'move' && D.started && inst && !X.sim.realtime && X.sim.drop) X.sim.drop(inst);   // おいた ところ で おちる・くっつく（からくり）
  if (!D.started && inst && performance.now() - D.t0 < 450 && X.sim.onTap) { if (X.sim.onTap(inst, X.V.toM(p.x, p.y))) { sfx('click'); Learn.note('changes'); renderInsp(); ctrl(); } }
  if (D.started) { ctrl(); renderInsp(); }
}
function connect(a, b) {
  if (a.instanceId === b.instanceId && a.portId === b.portId) return;
  const c = X.sess.wsObj.connect(a, b);
  if (c) { sfx('place'); Learn.note('changes'); SCI.stats.changes++; ctrl(); } else toast('もう つながって いるよ');
}

/* ---------- インスペクタ（えらんだ もの の ボタン）---------- */
function renderInsp() {
  if (!X) return; const el = $('#xinsp'); if (!el) return;
  if (X.drag && X.drag.started) { el.hidden = true; return; }   // うごかして いる あいだ は じゃま に ならない ように かくす
  if (X.selWire) { el.hidden = false; el.className = 'xinsp mini'; el.innerHTML = `<b>でんせん</b><button data-x="unwire">✂️ はずす</button>`; return; }
  const inst = X.sel && X.sess.wsObj.inst(X.sel); if (!inst) { el.hidden = true; X.inspOpen = false; return; }
  const d = X.lab.instruments[inst.instrumentId], lock = X.sess.locked.has(inst.instanceId);
  if (d.solo && X.kind !== 'free' && !adv()) { el.hidden = true; return; }   // うちゅう の もけい：え の まど を かくさない
  if (X.inspFor !== X.sel) { X.inspFor = X.sel; X.inspOpen = false; }   // べつ の もの を えらんだら ちいさく
  el.hidden = false;
  // ふだん は ちいさな 1ぎょう（なまえ と ようす）。🔧 を おした とき だけ ボタン の まど を ひらく
  if (!X.inspOpen) { el.className = 'xinsp mini'; el.innerHTML = `<b>${esc(d.name)}</b><span class="it">${esc(X.sim.info ? X.sim.info(inst, adv()) : '')}</span><button data-x="inspmore" aria-label="せってい">🔧</button>`; return; }
  el.className = 'xinsp' + (d.solo ? ' low' : '');
  el.innerHTML = `<button class="xclose" data-x="inspless" aria-label="とじる">✕</button><b>${esc(d.name)}${lock ? ' <small>（うごかせない）</small>' : ''}</b><div class="it">${esc(X.sim.info ? X.sim.info(inst, adv()) : '')}</div>
   ${d.flip ? `<div class="ipar"><span>むき</span><button data-x="flip">⇄ むき を ぎゃく に する</button></div>` : ''}
   ${(d.params || []).filter(pm => !pm.adv || adv()).map(pm => `<div class="ipar"><span>${esc(pm.label)}</span>${pm.options.map(([v, t]) => `<button data-x="param" data-a="${pm.id}:${v}" class="${(inst.parameters[pm.id] ?? pm.def) == v ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>`).join('')}
   <div class="ib">${lock ? '' : `${d.fixedRot ? '' : `<button data-x="rot" data-a="-1" aria-label="ひだり に まわす">↺</button><button data-x="rot" data-a="1" aria-label="みぎ に まわす">↻</button>`}${d.solo ? '' : '<button data-x="dup">📋 コピー</button>'}${d.solo && X.kind !== 'free' ? '' : '<button data-x="del">🗑️ けす</button>'}`}
   ${inst.state.broken ? `<button data-x="repair">💡 あたらしく する</button>` : ''}<button data-x="about">❓</button></div>`;
}

/* ---------- ボタン ---------- */
function click(e) {
  const b = e.target.closest('[data-x]'); if (!b || !X) return; Learn.poke();
  const a = b.dataset.a, W = X.sess.wsObj;
  const f = {
    back: () => leave(),
    settings: () => X.nav.settings(() => { ctrl(); renderInsp(); }),
    run: () => { X.running = !X.running; if (X.running) { Learn.note('runs'); SCI.stats.runs++; } ctrl(); sfx('tap'); },
    undo: () => { if (W.undo()) { X.sel = null; X.selWire = null; renderInsp(); ctrl(); sfx('tap'); } },
    redo: () => { if (W.redo()) { X.sel = null; X.selWire = null; renderInsp(); ctrl(); sfx('tap'); } },
    reset: () => pop(`<h3>はじめから に する？</h3><div>おいた どうぐ が さいしょ の ばしょ に もどるよ</div><div class="btns"><button class="big gray" data-x="pclose">やめる</button><button class="big" data-x="doreset">はじめから</button></div>`),
    doreset: () => { closePop(); W.commit(); const keep = W.undoS.slice(); W.load(X.initial); W.undoS = keep; X.sel = null; X.selWire = null; X.pend = null; X.sim.reset(); renderInsp(); ctrl(); sfx('tap'); },
    explain: () => explain(),
    note: () => noteOpen(),
    inspmore: () => { X.inspOpen = true; renderInsp(); sfx('tap'); },
    inspless: () => { X.inspOpen = false; renderInsp(); sfx('tap'); },
    hint: () => { const h = (X.def && X.def.hints) || []; if (!h.length) return; const t = h[Math.min(X.hintN, h.length - 1)]; X.hintN++; Learn.note('hints'); SCI.stats.hints++; msg('💡 ' + t, true, /まわ/.test(t) && X.lab.id !== 'space' ? HOW.rotate : howPic()); },
    speed: () => { const s = SCI.settings.speed; SCI.settings.speed = s === 1 ? 2 : s === 2 ? 0.5 : 1; saveSci(); ctrl(); },
    opt: () => { X.opts[a] = !X.opts[a]; if (a === 'flow') SCI.settings.flow = X.opts[a]; if (a === 'field') SCI.settings.field = X.opts[a]; saveSci(); ctrl(); if (X.opts[a] && a === 'field') msg('さてつ を まいた ように、じば の むき を せん で みせて いるよ。こい ところ ほど じば が つよい。'); if (X.opts[a] && a === 'fast') msg('⏩ はやおくり：ひ が はやく すすむ よ。もう いちど おすと もとに もどる。'); if (X.opts[a] && a === 'flow') msg('きいろい つぶ は、でんき が ながれる むき（＋ → －）を しめす しるし だよ。ほんとう は め に みえないよ。'); },
    save: () => saveFree(),
    add: () => addTool(a),
    rot: () => { const inst = W.inst(X.sel); if (!inst) return; W.rotate(X.sel, (+a) * Math.PI / 4); Learn.note('changes'); SCI.stats.changes++; X.sim.reset(); renderInsp(); ctrl(); sfx('tap'); },
    flip: () => { const inst = W.inst(X.sel); if (!inst) return; W.flip(X.sel, X.lab.instruments[inst.instrumentId].flip); Learn.note('changes'); SCI.stats.changes++; renderInsp(); ctrl(); sfx('click'); },
    param: () => { const inst = W.inst(X.sel); if (!inst) return; const [k, v] = a.split(':'); if (inst.parameters[k] == v) return; W.setParam(X.sel, k, +v); Learn.note('changes'); SCI.stats.changes++; renderInsp(); ctrl(); sfx('click'); },
    dup: () => { const n = W.duplicate(X.sel); if (n) { if (X.sim.drop) X.sim.drop(n); X.sel = n.instanceId; SCI.used[n.instrumentId] = (SCI.used[n.instrumentId] || 0) + 1; Learn.note('inst', n.instrumentId); renderInsp(); ctrl(); sfx('place'); } else toast('もう おけないよ'); },
    del: () => { W.remove(X.sel); X.sel = null; renderInsp(); ctrl(); sfx('tap'); },
    unwire: () => { W.disconnect(X.selWire); X.selWire = null; renderInsp(); ctrl(); sfx('tap'); },
    repair: () => { const inst = W.inst(X.sel); if (inst && X.sim.repair) X.sim.repair(inst); renderInsp(); ctrl(); },
    about: () => { const inst = W.inst(X.sel); if (!inst) return; const d = X.lab.instruments[inst.instrumentId]; pop(`<img class="pthumb" src="${thumbURL(d, 160)}" alt=""><h3>${esc(d.name)}</h3><div class="ptxt">${esc(d.desc || '')}</div><div class="ptxt">🔬 ${esc(d.principle || '')}</div>${adv() && d.adv ? `<div class="ptxt adv">${esc(d.adv)}</div>` : ''}<div class="btns"><button class="big" data-x="pclose">とじる</button></div>`); },
    pclose: () => closePop(),
  }[b.dataset.x];
  if (f) f();
  else if (X.popAct && X.popAct[b.dataset.x]) X.popAct[b.dataset.x](a, b);
}
function addTool(id) {
  const W = X.sess.wsObj, D = X.lab.desk;
  const n = W.instances.length, x = D.w * (0.35 + 0.3 * ((n * 0.37) % 1)), y = D.h * (0.35 + 0.3 * ((n * 0.61) % 1));
  const i = W.add(id, x, y); if (!i) return toast('もう おけないよ（いちど に 40こ まで）');
  if (X.sim.drop) X.sim.drop(i);
  X.sel = i.instanceId; X.selWire = null; SCI.used[id] = (SCI.used[id] || 0) + 1; Learn.note('inst', id); Learn.note('changes'); SCI.stats.changes++; saveSci();
  renderInsp(); ctrl(); sfx('place');
}

/* ---------- メッセージ・おしらせ ---------- */
const MOKO = () => typeof charSVG === 'function' && typeof S !== 'undefined' ? charSVG(S.equip, 'happy', 'sway') : '';
// pic：やりかた の え（うごく）。なければ モコ
function msg(t, speak = true, pic = null) {
  const el = $('#xmsg'); if (el) el.textContent = t; if (speak) say(t);
  const sd = $('#xside'); if (sd) { const how = !!pic; if (sd._how !== (pic || '')) { sd.innerHTML = pic || MOKO(); sd._how = pic || ''; } sd.className = how ? 'xmoko how' : 'xmoko'; }
}
const howPic = () => HOW[X.kind === 'free' ? 'free_' + X.lab.id : X.def && X.def.id] || null;
function toast(t) { const el = $('#xtoast'); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { el.hidden = true; }, 2200); }
function banner(t) { const el = $('#xban'); if (!el) return; el.textContent = t; el.hidden = false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); sfx('find'); say(t.replace(/⭐＋\d+/, '')); const pe = $('#xpts'); if (pe) pe.textContent = points(); clearTimeout(banner.h); banner.h = setTimeout(() => { el.hidden = true; }, 3600); }
function pop(html, act = {}) { X.popOpen = true; X.popAct = act; const o = $('#ov'); o.innerHTML = `<div class="pop xpop">${html}</div>`; o.classList.remove('hide'); }
function closePop() { if (X) { X.popOpen = false; X.popAct = null; } const o = $('#ov'); o.classList.add('hide'); o.innerHTML = ''; }
// ポップアップ の ボタン（#ov は #view の そと なので ここで うける）
document.addEventListener('click', e => { const o = $('#ov'); if (!X || !o || !o.contains(e.target)) return; const b = e.target.closest('[data-x]'); if (!b) return; e.stopPropagation(); if (b.dataset.x === 'pclose' || b.dataset.x === 'doreset' || b.dataset.x === 'about') return click(e); if (X.popAct && X.popAct[b.dataset.x]) X.popAct[b.dataset.x](b.dataset.a, b); }, true);
const moko = (mood = 'happy') => typeof charSVG === 'function' && typeof S !== 'undefined' ? `<div class="pmoko">${charSVG(S.equip, mood, mood === 'happy' ? 'hop' : 'sway')}</div>` : '';

// えらびかた：え が あれば え の ボタン、なければ もじ の ボタン
const choices = (cs, pics, x) => pics ? `<div class="pchoice pics">${cs.map((c, k) => `<button class="picb" data-x="${x}" data-a="${k}">${pics[k] || ''}<span>${esc(c)}</span></button>`).join('')}</div>`
  : `<div class="pchoice">${cs.map((c, k) => `<button class="big sub" data-x="${x}" data-a="${k}">${esc(c)}</button>`).join('')}</div>`;
const sceneBox = id => SCENE[id] ? `<div class="pscene">${SCENE[id]}</div>` : moko('normal');

/* ---------- はじめて の じっけん の ながれ ---------- */
// 1ねんせい にも わかる ように：まず あそびかた を みて あそぶ → できたら「わかった こと」→ たしかめ。
// じょうきゅう（せってい）の とき だけ、さいしょ に よそう を する。
function introExp() {
  const d = X.def;
  msg(d.question, false);
  if (!adv()) {
    const go = () => { closePop(); X.running = true; ctrl(); msg(d.guide, true, howPic()); sfx('tap'); };
    pop(`${HOW[d.id] ? `<div class="pscene how">${HOW[d.id]}</div>` : sceneBox(d.id)}<div class="ptag play">まずは あそんで みよう</div><h3>${esc(d.title)}</h3><div class="ptxt">${esc(d.guide)}</div><div class="btns"><button class="big" data-x="play">あそぶ ▶</button></div>`, { play: go });
    say('まずは あそんで みよう。' + d.guide);
    return;
  }
  pop(`${sceneBox(d.id)}<div class="ptag">よそう しよう</div><h3>${esc(d.predict.q)}</h3>${choices(d.predict.c, CHOICE[d.id], 'pred')}`,
    { pred: k => { X.pred = +k; Learn.predict(d.predict.c[k], null); closePop(); X.running = true; ctrl(); msg(d.guide, true, howPic()); sfx('tap'); } });
  say(d.predict.q);
}
/* できた とき：きろく と ⭐ は すぐ（あそびを とめない）。せつめい・たしかめ は「📖 せつめい」ボタン で じぶん の タイミング で */
function markDone() {
  if (!X) return; const d = X.def, lab = X.lab;
  if (X.kind === 'exp') {
    let r = null; try { r = d.predict.result(X.sess); } catch (e) { }
    const ok = X.pred != null && r != null && X.pred === r; X.res = r; X.predOk = ok;
    Learn.predict(X.pred != null ? d.predict.c[X.pred] : null, X.pred == null || r == null ? null : ok);
    X.rec = SCI.exps[d.id] = { ...(SCI.exps[d.id] || {}), done: true, at: SCI.exps[d.id]?.at || Date.now(), last: Date.now(), predict: X.pred, predictOk: X.pred == null || r == null ? null : ok, tries: (SCI.exps[d.id]?.tries || 0) + 1 };
    saveSci();
    X.s1 = giveStars(d.rewardStars || 2, 'exp:' + d.id);
    X.s2 = lab.experiments.every(e => SCI.exps[e.id]?.done) ? giveStars(10, 'labexp:' + lab.id) : 0;
  } else {
    SCI.missions[d.id] = { ...(SCI.missions[d.id] || {}), done: true, at: SCI.missions[d.id]?.at || Date.now(), last: Date.now(), tries: (SCI.missions[d.id]?.tries || 0) + 1 };
    saveSci();
    X.s1 = giveStars(d.rewardStars || 3, 'mis:' + d.id);
    X.s2 = lab.missions.every(m => SCI.missions[m.id]?.done) ? giveStars(10, 'labmis:' + lab.id) : 0;
  }
  if (Learn.cur) Learn.cur.stars = (Learn.cur.stars || 0) + X.s1 + X.s2;
  X.ready = true; ctrl(); sfx('ok');
  const st = X.s1 + X.s2;
  setTimeout(() => X && banner(`${X.kind === 'exp' ? '🎉 できた！' : '🎉 ミッション クリア！'}${st ? ` ⭐＋${st}` : ''}　📖「せつめい」で わけ が わかる よ`), 300);
  const pe = $('#xpts'); if (pe) pe.textContent = points();
}
/* この じっけん の ノート：この じっけん・ミッション で みつかる はっけん（みつけた もの は けっか と せつめい、まだ の もの は ？？？） */
function noteList() {
  const L = X.lab, d = X.def;
  let ids = X.kind === 'exp' ? (d.discoveryIds || []) : X.kind === 'mis' ? L.discoveries.filter(x => (x.missions || []).includes(d.id)).map(x => x.id) : [];
  ids = [...new Set([...ids, ...X.sess.newDisc])];
  if (!ids.length) ids = L.discoveries.map(x => x.id);
  return ids.map(id => L.discoveries.find(x => x.id === id)).filter(Boolean);
}
function noteOpen() {
  if (!X || X.popOpen) return; const nb = $('#xnoteb'); if (nb) nb.hidden = true;
  const list = noteList(), got = list.filter(x => SCI.disc[x.id]);
  const item = x => { const g = SCI.disc[x.id]; return g ? `<div class="nitem"><b>📌 ${esc(x.title)}</b><button class="nsay" data-x="notesay" data-a="${x.id}" aria-label="よむ">🔊</button>${(g.result || []).length ? `<ul>${g.result.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}<p>${esc(x.kid)}</p>${adv() ? `<p class="adv">${esc(x.adv)}</p>` : ''}</div>` : `<div class="nitem sil"><b>？？？</b><small>まだ みつけて いない</small></div>`; };
  pop(`<h3>📓 ${X.kind === 'free' ? esc(X.lab.short) + ' の ノート' : 'この じっけん の ノート'}</h3><div class="ptxt small">はっけん ${got.length} / ${list.length}</div><div class="nlist">${list.map(item).join('')}</div><div class="btns"><button class="big" data-x="pclose">とじる</button></div>`,
    { notesay: id => { const x = X.lab.discoveries.find(q => q.id === id); if (x) say(x.title + '。' + x.kid); } });
  sfx('tap');
}
function explain() {
  if (!X || X.popOpen) return;
  if (!X.ready) { msg(X.kind === 'exp' ? '📖 まずは 🎯 を ためして みよう。できたら ここ で せつめい が みられる よ。' : '📖 まずは ミッション を ためして みよう。クリア したら ここ で せつめい が みられる よ。', true); sfx('tap'); return; }
  sfx('tap');
  if (X.kind !== 'exp') return finishMission();
  if (X.checked) {   // 2かいめ から は せつめい だけ
    const d = X.def;
    pop(`${moko('happy')}<h3>わかった こと</h3><div class="ptxt">${esc(d.explain.kid)}</div>${adv() ? `<div class="ptxt adv">${esc(d.explain.adv)}</div>` : ''}<div class="btns"><button class="big" data-x="pclose">とじる</button></div>`);
    say(d.explain.kid); return;
  }
  finishExp();
}
function finishExp() {
  const d = X.def, r = X.res, ok = X.predOk, rec = X.rec;
  if (X.pred == null) {   // よそう なし：けっか の え と「わかった こと」
    pop(`${moko('happy')}<h3>できた！ わかった こと</h3>${CHOICE[d.id] && r != null ? `<div class="pone">${CHOICE[d.id][r]}<b>${esc(d.predict.c[r])}</b></div>` : ''}
      <div class="ptxt">${esc(d.explain.kid)}</div><div class="btns"><button class="big" data-x="tocheck">わかった か たしかめよう ▶</button></div>`, { tocheck: () => checkQ(rec) });
    say('できた！ ' + d.explain.kid); sfx('ok'); return;
  }
  const head = r == null ? 'じっけん できた ね！' : ok ? 'よそう どおり！ すごい！' : POS[Math.floor(Math.random() * POS.length)];
  pop(`${moko('happy')}<h3>${esc(head)}</h3>
    ${CHOICE[d.id] && X.pred != null && r != null ? `<div class="pvs"><div><span>よそう</span>${CHOICE[d.id][X.pred]}<b>${esc(d.predict.c[X.pred])}</b></div><i>▶</i><div class="res"><span>けっか</span>${CHOICE[d.id][r]}<b>${esc(d.predict.c[r])}</b></div></div>` : `${X.pred != null ? `<div class="pres"><span>よそう</span><b>${esc(d.predict.c[X.pred])}</b></div>` : ''}${r != null ? `<div class="pres res"><span>けっか</span><b>${esc(d.predict.c[r])}</b></div>` : ''}`}
    <div class="ptxt">${esc(d.explain.kid)}</div>${adv() ? `<div class="ptxt adv">${esc(d.explain.adv)}</div>` : ''}
    <div class="btns"><button class="big" data-x="tocheck">つぎへ ▶</button></div>`, { tocheck: () => checkQ(rec) });
  say(head + '。' + d.explain.kid); sfx('ok');
}
function checkQ(rec) {
  X.checked = true;
  const d = X.def, q = { ...d.check, iid: null }; let n = 0;
  const show = () => pop(`<h3>🧪 わかった かな？</h3><div class="ptxt">${esc(q.q)}</div>${choices(q.c, CHECK[d.id], 'ans')}`, {
    ans: k => {
      k = +k; n++; const good = k === q.a;
      Learn.check(q, X.lab.id, d.id, q.c[k], good, n);
      if (n === 1) { rec.checkOk = good; saveSci(); }
      if (good) { sfx('ok'); pop(`${moko('happy')}<h3>せいかい！</h3>${CHECK[d.id] ? `<div class="pone">${CHECK[d.id][q.a]}</div>` : ''}<div class="ptxt">${esc(q.c[q.a])}</div><div class="btns"><button class="big" data-x="todone">つぎへ ▶</button></div>`, { todone: () => doneExp() }); say('せいかい！'); }
      else { sfx('ng'); pop(`<h3>おしい！</h3><div class="ptxt">こたえ は「${esc(q.c[q.a])}」だよ。じっけん を おもいだして みよう。</div><div class="btns"><button class="big gray" data-x="again">もういちど</button><button class="big" data-x="todone">つぎへ ▶</button></div>`, { again: show, todone: () => doneExp() }); }
    },
  });
  show(); say(q.q);
}
function rewardLine(n, t) { return n ? `<div class="prew">⭐＋${n}　${esc(t)}</div>` : ''; }
function doneExp() {
  const d = X.def, lab = X.lab, s1 = X.s1 || 0, s2 = X.s2 || 0;
  const disc = X.sess.newDisc.map(id => lab.discoveries.find(x => x.id === id)).filter(Boolean);
  const next = d.next && lab.missions.find(m => m.id === d.next);
  pop(`${moko('happy')}<h3>じっけん かんりょう！</h3>${rewardLine(s1, 'はじめて の じっけん')}${rewardLine(s2, 'この けんきゅうしつ の じっけん を ぜんぶ クリア！')}
    ${disc.length ? `<div class="pdisc">📓 けんきゅう ノート に のったよ<br>${disc.map(x => `<b>「${esc(x.title)}」</b>`).join('<br>')}</div>` : ''}
    ${!s1 ? '<div class="ptxt">もう いちど できた ね！ ほかの ほうほう も ためして みよう</div>' : ''}
    <div class="pchoice"><button class="big gray" data-x="stay">このまま じっけん する</button>${next ? `<button class="big sub" data-x="gonext">ミッション「${esc(next.title)}」へ</button>` : ''}<button class="big" data-x="golab">けんきゅうしつ に もどる</button></div>`,
    { stay: () => { closePop(); msg('じゆう に ためして みよう！ ほかの はっけん が ある かも'); }, gonext: () => X.nav.open({ lab: lab.id, kind: 'mis', def: next }), golab: () => X.nav.lab(lab.id) });
  const pe = $('#xpts'); if (pe) pe.textContent = points();
}

/* ---------- ミッション ---------- */
function introMission() {
  const d = X.def;
  const aim = d.aim || d.description;
  pop(`${sceneBox(d.id)}<h3>${esc(d.title)}</h3><div class="paim"><span>${ICON.goal}<b>${esc(aim)}</b></span>${d.rule ? `<span class="rule">${/さわ/.test(d.rule) ? ICON.rule : ICON.note}<b>${esc(d.rule)}</b></span>` : ''}</div><div class="ptxt small">やりかた は じゆう！</div><div class="btns"><button class="big" data-x="go">はじめる ▶</button></div>`, { go: () => { closePop(); msg(aim + (d.rule ? '（' + d.rule + '）' : ''), false, howPic()); sfx('tap'); } });
  say(d.title + '。' + aim + (d.rule ? '。' + d.rule : ''));
}
function finishMission() {
  const d = X.def, lab = X.lab, s1 = X.seen ? 0 : X.s1 || 0, s2 = X.seen ? 0 : X.s2 || 0; X.seen = true;
  sfx('ok');
  pop(`${moko('happy')}<h3>ミッション クリア！</h3>${rewardLine(s1, 'はじめて の クリア')}${rewardLine(s2, 'この けんきゅうしつ の ミッション を ぜんぶ クリア！')}
    <div class="ptxt">${esc(d.explain.kid)}</div>${adv() ? `<div class="ptxt adv">${esc(d.explain.adv)}</div>` : ''}
    <div class="pchoice"><button class="big gray" data-x="stay">このまま あそぶ</button><button class="big sub" data-x="retry">べつ の ほうほう で ためす</button><button class="big" data-x="golab">けんきゅうしつ に もどる</button></div>`,
    { stay: () => closePop(), retry: () => X.nav.open({ lab: lab.id, kind: 'mis', def: d }), golab: () => X.nav.lab(lab.id) });
  say('ミッション クリア！ ' + d.explain.kid);
  const pe = $('#xpts'); if (pe) pe.textContent = points();
}

/* ---------- じゆう けんきゅう の ほぞん ---------- */
function saveFree(then) {
  const cur = X.saveId && SCI.free.find(f => f.id === X.saveId);
  const name = cur ? cur.name : `${X.lab.short} の じっけん ${SCI.free.filter(f => f.lab === X.lab.id).length + 1}`;
  pop(`<h3>💾 じっけん を ほぞん</h3><div class="ptxt">なまえ</div><input id="fname" class="fname" maxlength="20" value="${esc(name)}"><div class="pchoice">${cur ? `<button class="big" data-x="sv" data-a="over">うわがき ほぞん</button><button class="big sub" data-x="sv" data-a="new">べつ に ほぞん</button>` : `<button class="big" data-x="sv" data-a="new">ほぞん する</button>`}<button class="big gray" data-x="pclose">やめる</button></div>`,
    { sv: mode => {
      if (SCI.free.length >= 60 && mode === 'new') return toast('ほぞん は 60こ まで だよ');
      const nm = (($('#fname') || {}).value || name).trim().slice(0, 20) || name;
      const ws = JSON.parse(JSON.stringify(X.sess.ws));
      if (mode === 'over' && cur) Object.assign(cur, { name: nm, ws, at: Date.now() });
      else { const f = { id: newId('f'), name: nm, lab: X.lab.id, at: Date.now(), ws }; SCI.free.unshift(f); X.saveId = f.id; }
      saveSci(); X.dirty = false; closePop(); toast('ほぞん した よ！'); sfx('ok'); if (then) then();
    } });
}
function leave() {
  const go = () => { const lab = X.lab.id; X.nav.lab(lab); };
  if (X.kind === 'free' && X.dirty && X.sess.ws.instances.length) {
    pop(`<h3>ほぞん する？</h3><div class="ptxt">つくった じっけん を ほぞん して おく？</div><div class="pchoice"><button class="big" data-x="ys">ほぞん する</button><button class="big gray" data-x="nos">ほぞん しない</button><button class="big sub" data-x="pclose">もどらない</button></div>`,
      { ys: () => saveFree(go), nos: () => { closePop(); go(); } });
    return;
  }
  go();
}
export const screenState = () => X;
