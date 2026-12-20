/* からくり の けんきゅうしつ の どうぐ。よこ から みた ず（y は した が プラス・ゆか は つくえ の した）。
   かたち は mm。shape.oy は あたり の はこ の まんなか を した に ずらす（つりさげる どうぐ など）。 */
import { rr, fillStroke, text, circle } from '../../core/draw.js';

export const DESK = { w: 0.62, h: 0.44 };
export const FLOOR = 0.41, CEIL = 0.014;          // ゆか の うえ・てんじょう の した（m）
export const PEG = 0.04, BEAM_T = 12, FULC_H = 60; // てこ：あな の あいだ（m）・ぼう の あつさ・ささえ の たかさ（mm）
export const WEIGHT = { w1: { k: 1, w: 26, h: 26 }, w2: { k: 2, w: 30, h: 40 }, w3: { k: 3, w: 34, h: 52 } };
export const GEAR_N = { gear_s: 10, gear_m: 15, gear_l: 20, handle: 15 };   // はの かず（はんけい ＝ 3mm × はの かず）
export const gearR = id => GEAR_N[id] * 0.003;
export const RAMP_L = 240, BALL_R = 13, MAT_W = 120;
export const PULL = 0.06;                          // かっしゃ：ひも を ひく ながさ（m）
export const HOOK = [{ x: -24, y: 200 }, { x: 0, y: 190 }];   // かっしゃ の フック（ていかっしゃ・どうかっしゃ）

/* ---------- おもり ---------- */
function weightDraw(ctx, inst) {
  const W = WEIGHT[inst.instrumentId], w = W.w, h = W.h;
  if (inst.parameters.rock) {   // いわ（ミッション）
    ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.lineTo(-w / 2 - 2, -h / 6); ctx.lineTo(-w / 4, -h / 2); ctx.lineTo(w / 5, -h / 2 + 2); ctx.lineTo(w / 2 + 1, -h / 5); ctx.lineTo(w / 2, h / 2); ctx.closePath();
    fillStroke(ctx, '#9a9aa4', '#5a5a64', 1.4);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.ellipse(-w / 6, -h / 4, 5, 3, -0.4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(w / 6, h / 6, 4, 6, 0.3, 0, 7); ctx.fill();
    return;
  }
  ctx.beginPath(); ctx.arc(0, -h / 2 - 3, 3.2, Math.PI * 0.95, Math.PI * 2.05); ctx.strokeStyle = '#8a6a20'; ctx.lineWidth = 1.6; ctx.stroke();   // わっか
  rr(ctx, -w / 2, -h / 2, w, h, 4); fillStroke(ctx, '#e8c050', '#9a7420', 1.4);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w / 2 + 3, -h / 2 + 3, 4, h - 6);
  for (let i = 1; i < W.k; i++) { const y = -h / 2 + h * i / W.k; ctx.strokeStyle = 'rgba(120,80,10,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w / 2 + 1, y); ctx.lineTo(w / 2 - 1, y); ctx.stroke(); }
  text(ctx, String(W.k), 0, 1, Math.min(14, h * 0.5), '#7a5410', 900);
}

/* ---------- てこ ---------- */
function leverDraw(ctx, inst, look) {
  const t = (look && look.res && look.res.tilt) || 0, L = 5 * PEG * 1000 + 24;
  ctx.save(); ctx.rotate(-t);   // ささえ は かたむかない
  ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(22, FULC_H); ctx.lineTo(-22, FULC_H); ctx.closePath(); fillStroke(ctx, '#8aa0b8', '#4f6478', 1.4);
  rr(ctx, -34, FULC_H - 4, 68, 4, 1.5); fillStroke(ctx, '#6a8098', '#4f6478', 1);
  ctx.restore();
  rr(ctx, -L, -BEAM_T / 2, L * 2, BEAM_T, 3); fillStroke(ctx, '#d9a866', '#8a6236', 1.4);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(-L + 4, -BEAM_T / 2 + 2, L * 2 - 8, 2.5);
  for (let k = -5; k <= 5; k++) {
    const x = k * PEG * 1000;
    if (!k) { circle(ctx, 0, 0, 3.4); fillStroke(ctx, '#4f6478', null); continue; }
    circle(ctx, x, 0, 2.2); fillStroke(ctx, '#7a5430', null);
    if (!(look && look.thumb)) text(ctx, String(Math.abs(k)), x, BEAM_T / 2 + 7, 8, '#7a6a5a');
  }
}

/* ---------- はぐるま ---------- */
const GEAR_COL = { gear_s: ['#f6a04a', '#b8661e'], gear_m: ['#7cc88a', '#3a8a4a'], gear_l: ['#7ab0ec', '#3a6ab0'], handle: ['#e8828a', '#a84a54'] };
function gearPath(ctx, n, r) {
  const p = Math.PI * 2 / n, ro = r + 3.4, ri = r - 3.6;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i * p;
    const pts = [[a - p * 0.5, ri], [a - p * 0.28, ri], [a - p * 0.16, ro], [a + p * 0.16, ro], [a + p * 0.28, ri]];
    pts.forEach(([b, rad], j) => { const x = Math.cos(b) * rad, y = Math.sin(b) * rad; if (!i && !j) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  }
  ctx.closePath();
}
function gearDraw(ctx, inst, look) {
  const id = inst.instrumentId, n = GEAR_N[id], r = n * 3, [c, e] = GEAR_COL[id], res = (look && look.res) || {};
  ctx.save(); ctx.rotate(res.angle || 0);
  gearPath(ctx, n, r); fillStroke(ctx, c, e, 1.3);
  if (r > 36) { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; circle(ctx, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.16); fillStroke(ctx, 'rgba(255,255,255,.55)', e, 1); } }
  circle(ctx, r * 0.72, 0, 3.2); fillStroke(ctx, '#fff', e, 1.2);   // まわって いる のが わかる しるし
  circle(ctx, 0, 0, Math.max(6, r * 0.22)); fillStroke(ctx, '#f4f4f0', e, 1.2);
  if (id === 'handle') {   // ハンドル
    ctx.strokeStyle = '#6a4a3a'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.62); ctx.stroke();
    circle(ctx, 0, -r * 0.62, 6); fillStroke(ctx, '#e2483d', '#8a2a20', 1.2);
  }
  if (inst.parameters.mark) {   // はた
    ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.lineTo(16, -r * 0.9 + 6); ctx.lineTo(0, -r * 0.9 + 12); ctx.closePath(); fillStroke(ctx, '#ff5a5a', '#a82a2a', 1);
  }
  circle(ctx, 0, 0, 2.6); fillStroke(ctx, '#6a6a70', null);
  ctx.restore();
  // まわる むき の やじるし
  if (res.w && !(look && look.thumb)) {
    const R = r + 9, s = Math.sign(res.w), a0 = -Math.PI * 0.75, a1 = -Math.PI * 0.25;
    ctx.strokeStyle = 'rgba(90,110,200,.85)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.stroke();
    const at = s > 0 ? a1 : a0, x = Math.cos(at) * R, y = Math.sin(at) * R, tx = -Math.sin(at) * s, ty = Math.cos(at) * s;
    ctx.fillStyle = 'rgba(90,110,200,.9)'; ctx.beginPath(); ctx.moveTo(x + tx * 6, y + ty * 6); ctx.lineTo(x - ty * 4, y + tx * 4); ctx.lineTo(x + ty * 4, y - tx * 4); ctx.closePath(); ctx.fill();
  }
  if (res.jam && !(look && look.thumb)) text(ctx, '！', 0, -r - 10, 14, '#e8504a', 900);
}

/* ---------- かっしゃ ---------- */
function scale(ctx, x, y, F, up) {   // ばねばかり（x,y：した の はし）
  rr(ctx, x - 7, y - 34, 14, 34, 3); fillStroke(ctx, '#f4f4f8', '#6a7080', 1.2);
  const k = Math.min(1, F / 3); ctx.fillStyle = '#e8504a'; ctx.fillRect(x - 2, y - 30, 4, 4 + 22 * k);
  text(ctx, F ? (Number.isInteger(F) ? String(F) : F.toFixed(1)) : '0', x, y - 6, 7, '#3a4050', 900);
  // て
  const hy = up ? y - 34 : y;
  rr(ctx, x - 8, up ? hy - 16 : hy, 16, 16, 5); fillStroke(ctx, '#ffe0c8', '#b07a5a', 1.1);
}
function wheel(ctx, x, y) { circle(ctx, x, y, 24); fillStroke(ctx, '#c8ccd6', '#5d6673', 1.4); circle(ctx, x, y, 18); fillStroke(ctx, null, '#8d96a3', 1); circle(ctx, x, y, 4); fillStroke(ctx, '#5d6673', null); }
const rope = (ctx, pts) => { ctx.strokeStyle = '#b08850'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
function hook(ctx, x, y) { ctx.strokeStyle = '#5d6673'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x, y - 2); ctx.arc(x - 3, y - 2, 3, 0, Math.PI); ctx.stroke(); }
function pulleyDraw(ctx, inst, look) {
  const type = inst.parameters.type || 0, res = (look && look.res) || {}, lift = (res.lift || 0) * 1000, pull = (res.pull || 0) * 1000, F = res.F || 0;
  rr(ctx, -40, -6, 80, 6, 1.5); fillStroke(ctx, '#8a6a4a', '#5a4430', 1);   // とりつけ
  if (!type) {
    ctx.strokeStyle = '#5d6673'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.stroke();
    rope(ctx, [[-24, 40], [-24, HOOK[0].y - lift - 8]]); rope(ctx, [[24, 40], [24, 120 + pull]]);
    wheel(ctx, 0, 40); hook(ctx, HOOK[0].x, HOOK[0].y - lift);
    scale(ctx, 24, 154 + pull, F, false);
    if (!(look && look.thumb)) text(ctx, 'ていかっしゃ', 0, -14, 8, '#5a4430');
  } else {
    const my = 150 - lift;
    ctx.strokeStyle = '#5d6673'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-24, 6); ctx.stroke();
    rope(ctx, [[-24, 4], [-24, my]]); ctx.strokeStyle = '#b08850'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, my, 24, Math.PI, 0, true); ctx.stroke();
    rope(ctx, [[24, my], [24, 130 - pull]]);
    ctx.strokeStyle = '#5d6673'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, my); ctx.lineTo(0, my + 32); ctx.stroke();
    wheel(ctx, 0, my); hook(ctx, HOOK[1].x, HOOK[1].y - lift);
    scale(ctx, 24, 130 - pull, F, true);
    if (!(look && look.thumb)) text(ctx, 'どうかっしゃ', 0, -14, 8, '#5a4430');
  }
}

/* ---------- さか・ボール・ゆか ---------- */
function rampDraw(ctx, inst) {
  const h = inst.parameters.h || 100, L = RAMP_L / 2;
  ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.lineTo(-L, -h); ctx.closePath(); fillStroke(ctx, '#e2b878', '#8a6236', 1.4);
  ctx.strokeStyle = 'rgba(138,98,54,.35)'; ctx.lineWidth = 1; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-L + 6, -h * k / 4); ctx.lineTo(-L + (1 - k / 4) * RAMP_L - 6, -h * k / 4); ctx.stroke(); }
  ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-L + 2, -h + 3); ctx.lineTo(L - 6, -1.5); ctx.stroke();
}
function ballDraw(ctx, inst, look) {
  const s = (look && look.res && look.res.spin) || 0;
  circle(ctx, 0, 0, BALL_R); fillStroke(ctx, '#4f86e8', '#2a5ab0', 1.4);
  ctx.save(); ctx.rotate(s); ctx.beginPath(); ctx.moveTo(-BALL_R, 0); ctx.quadraticCurveTo(0, -6, BALL_R, 0); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
  circle(ctx, -4, -5, 3); fillStroke(ctx, 'rgba(255,255,255,.6)', null);
}
export const MATS = [{ name: 'じゅうたん', mu: 0.8 }, { name: 'こおり', mu: 0.1 }];
export const WOOD_MU = 0.3;
function matDraw(ctx, inst) {
  const k = inst.parameters.kind || 0, L = MAT_W / 2;
  if (!k) { rr(ctx, -L, -4, MAT_W, 8, 2); fillStroke(ctx, '#d0505a', '#8a2a34', 1.2); ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let x = -L + 4; x < L; x += 6) ctx.fillRect(x, -3, 1.5, 6); }
  else { rr(ctx, -L, -4, MAT_W, 8, 2); fillStroke(ctx, '#cdeeff', '#6fb2e0', 1.2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-L + 8, -1); ctx.lineTo(-L + 30, -1); ctx.moveTo(-6, 1); ctx.lineTo(14, 1); ctx.stroke(); }
}
function goalDraw(ctx) {
  rr(ctx, -30, -3, 60, 3, 1); fillStroke(ctx, 'rgba(255,200,40,.85)', '#c89a10', 1);
  ctx.strokeStyle = '#6a5a4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(26, -3); ctx.lineTo(26, -48); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(26, -48); ctx.lineTo(8, -42); ctx.lineTo(26, -36); ctx.closePath(); fillStroke(ctx, '#ff5a5a', '#a82a2a', 1);
  text(ctx, 'ゴール', -2, -14, 9, '#a87a10', 900);
}

/* ---------- ふりこ ---------- */
export const pendL = inst => (inst.parameters.len || 250) / 1000;
function pendDraw(ctx, inst, look) {
  const res = (look && look.res) || {}, L = (inst.parameters.len || 250) * (look && look.thumb ? 0.5 : 1), th = res.theta || 0, br = (inst.parameters.n || 1) > 1 ? 12 : 9;
  rr(ctx, -16, -6, 32, 8, 2); fillStroke(ctx, '#8a8f9a', '#555', 1);
  if (res.on && !(look && look.thumb)) { ctx.strokeStyle = 'rgba(90,110,200,.25)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(0, 0, L, Math.PI / 2 - res.amp, Math.PI / 2 + res.amp); ctx.stroke(); ctx.setLineDash([]); }
  const bx = Math.sin(th) * L, by = Math.cos(th) * L;
  ctx.strokeStyle = '#6a6a70'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bx, by); ctx.stroke();
  circle(ctx, bx, by, br); fillStroke(ctx, '#e8c050', '#9a7420', 1.4); circle(ctx, bx - br * 0.35, by - br * 0.35, br * 0.3); fillStroke(ctx, 'rgba(255,255,255,.55)', null);
  circle(ctx, 0, 0, 2.6); fillStroke(ctx, '#555', null);
}

const LEN_PARAM = { id: 'len', label: 'ひも', options: [[100, '10cm'], [250, '25cm'], [360, '36cm']], def: 250 };
export const INSTRUMENTS = [
  { id: 'lever', labId: 'mechanics', category: 'lever', name: 'てこ', shape: { type: 'box', w: 450, h: 80, oy: 28 }, thumbOy: 28, layer: -1, fixedRot: true, draw: leverDraw,
    desc: 'まんなか で ささえた ながい ぼう。あな の うえ に おもり を のせて みよう。', principle: 'ささえ から とおい ところ ほど、かるい おもり でも ぼう を かたむけられる よ。', adv: 'てこ の つりあい：左右で（おもさ × 支点からの きょり）が 等しいと 水平になる（モーメントの つりあい）。あなの間隔は 4 cm。' },
  { id: 'w1', labId: 'mechanics', category: 'weight', name: 'おもり 1こ', shape: { type: 'box', w: 26, h: 26 }, layer: 1, fixedRot: true, draw: weightDraw, thumbExt: 1.35,
    desc: 'てこ の ぼう や かっしゃ の フック に つけられる おもり。', principle: 'おもい ほど したに ひっぱられる よ。', adv: '1こ ＝ 100 g（重さ やく 1 N）として計算。' },
  { id: 'w2', labId: 'mechanics', category: 'weight', name: 'おもり 2こ', shape: { type: 'box', w: 30, h: 40 }, layer: 1, fixedRot: true, draw: weightDraw, thumbExt: 1.35,
    desc: 'おもり 2こぶん の おもさ。', principle: 'おもり 1こ の 2ばい の おもさ だよ。', adv: '200 g（やく 2 N）。' },
  { id: 'w3', labId: 'mechanics', category: 'weight', name: 'おもり 3こ', shape: { type: 'box', w: 34, h: 52 }, layer: 1, fixedRot: true, draw: weightDraw, thumbExt: 1.35,
    desc: 'おもり 3こぶん の おもさ。', principle: 'おもり 1こ の 3ばい の おもさ だよ。', adv: '300 g（やく 3 N）。' },
  { id: 'gear_s', labId: 'mechanics', category: 'gear', name: 'ちいさい はぐるま', shape: { type: 'circle', r: 33 }, fixedRot: true, draw: gearDraw,
    desc: 'は が 10こ の はぐるま。ほかの はぐるま に くっつけると かみあう よ。', principle: 'かみあった はぐるま は はんたい むき に まわる よ。', adv: '歯数 10（ピッチ円の半径 3 cm）。回転の速さは 歯数に反比例。' },
  { id: 'gear_m', labId: 'mechanics', category: 'gear', name: 'なかくらい の はぐるま', shape: { type: 'circle', r: 48 }, fixedRot: true, draw: gearDraw,
    desc: 'は が 15こ の はぐるま。', principle: 'は の かず が おおい ほど ゆっくり まわる よ。', adv: '歯数 15（半径 4.5 cm）。' },
  { id: 'gear_l', labId: 'mechanics', category: 'gear', name: 'おおきい はぐるま', shape: { type: 'circle', r: 63 }, fixedRot: true, draw: gearDraw,
    desc: 'は が 20こ の はぐるま。', principle: 'おおきい はぐるま は ゆっくり まわる よ。', adv: '歯数 20（半径 6 cm）。' },
  { id: 'handle', labId: 'mechanics', category: 'gear', name: 'ハンドル の はぐるま', shape: { type: 'circle', r: 48 }, fixedRot: true, draw: gearDraw,
    desc: 'ハンドル で まわす はぐるま（は 15こ）。タップ で まわす・とめる。', principle: 'この はぐるま が うごく と、かみあった はぐるま も うごく よ。', adv: '歯数 15。3 秒で 1回転（右まわり）する 動力として計算。' },
  { id: 'pulley', labId: 'mechanics', category: 'pulley', name: 'かっしゃ', shape: { type: 'box', w: 110, h: 270, oy: 125 }, thumbOy: 120, fixedRot: true, draw: pulleyDraw,
    params: [{ id: 'type', label: 'しゅるい', options: [[0, 'ていかっしゃ'], [1, 'どうかっしゃ']], def: 0 }],
    desc: 'くるま に ひも を かけた どうぐ。フック に おもり を つけて、タップ で ひもを ひっぱろう。', principle: 'ていかっしゃ は ひっぱる むき を かえる。どうかっしゃ は はんぶん の ちから で もちあがる よ。', adv: '定滑車：力の大きさは同じで向きが変わる。動滑車：ひもの2本で支えるので力は半分、ひもを引く長さは2倍（仕事は同じ）。' },
  { id: 'ramp', labId: 'mechanics', category: 'slope', name: 'さか', shape: { type: 'box', w: 240, h: 140, oy: -70 }, thumbOy: -70, layer: -1, fixedRot: true, draw: rampDraw,
    params: [{ id: 'h', label: 'たかさ', options: [[60, 'ひくい'], [100, 'ふつう'], [140, 'たかい']], def: 100 }],
    desc: 'ボール を ころがす さか。たかさ を かえられる よ。', principle: 'たかい ところ から ころがす ほど、はやく とおく まで いく よ。', adv: '斜面の長さ 24 cm。ころがる球は 位置エネルギーの 5/7 が 速さ（運動エネルギー）になる。' },
  { id: 'ball', labId: 'mechanics', category: 'slope', name: 'ボール', shape: { type: 'circle', r: 13 }, layer: 1, fixedRot: true, draw: ballDraw,
    desc: 'さか の うえ で はなすと ころがる よ。ゆか で タップ すると さか の うえ に もどる。', principle: 'ゆか が ざらざら だと すぐ とまる よ（まさつ）。', adv: '半径 1.3 cm の球。床では ころがり抵抗（じゅうたん 0.8・木 0.3・こおり 0.1、見やすく強調）で減速。' },
  { id: 'mat', labId: 'mechanics', category: 'slope', name: 'ゆか の シート', shape: { type: 'box', w: 120, h: 10 }, layer: -2, fixedRot: true, draw: matDraw,
    params: [{ id: 'kind', label: 'しゅるい', options: [[0, 'じゅうたん'], [1, 'こおり']], def: 0 }],
    desc: 'ゆか に しく シート。じゅうたん は ざらざら、こおり は つるつる。', principle: 'ざらざら の ところ では ボール が はやく とまる よ（まさつ が おおきい）。', adv: '床の ころがり抵抗を変える（じゅうたん 0.8・こおり 0.1）。' },
  { id: 'goal', labId: 'mechanics', category: 'slope', name: 'ゴール', shape: { type: 'box', w: 60, h: 50, oy: -24 }, thumbOy: -24, layer: -2, fixedRot: true, draw: goalDraw,
    desc: 'ボール を とめたい ばしょ。', principle: 'ちょうど ここ で とまる ように するには…？', adv: 'はば 6 cm。' },
  { id: 'pendulum', labId: 'mechanics', category: 'pendulum', name: 'ふりこ', shape: { type: 'box', w: 100, h: 380, oy: 188 }, thumbOy: 64, fixedRot: true, draw: pendDraw,
    params: [LEN_PARAM, { id: 'n', label: 'おもり', options: [[1, '1こ'], [2, '2こ']], def: 1 }],
    desc: 'ひも に おもり を つけた もの。タップ で ゆらす・とめる。', principle: 'いちど いって もどる じかん（1おうふく）は、ひも の ながさ で きまる よ。', adv: '振り子の周期 T ＝ 2π√(L÷g)（ふれはばが小さいとき）。おもりの重さでは変わらない。ふれはば 20°、空気の抵抗は 考えない。', thumbExt: 0.5 },
];
export const INST = Object.fromEntries(INSTRUMENTS.map(d => [d.id, d]));
