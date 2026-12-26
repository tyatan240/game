/* しょくぶつ の けんきゅうしつ の どうぐ。よこ から みた ず（y は した が プラス）。かたち は mm。
   しょくぶつ（あさがお）は うえきばち の え の なか で、シミュレーション の けっか（look.res）から かく。 */
import { rr, fillStroke, text, circle } from '../../core/draw.js';

export const DESK = { w: 0.44, h: 0.30 };
export const FLOOR = 0.28;
export const POT = { w: 76, h: 56, soil: 50 };   // うえきばち：はば・たかさ・つち の めん（そこ から）
export const CUP = { w: 50, h: 80, water: 72 };
export const PLATE_H = 18;
export const MAXH = 190;                          // しょくぶつ の いちばん たかい ところ（mm）

/* ---------- しょくぶつ ---------- */
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
function leaf(ctx, x, y, s, ang, col, edge) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(6, -6, 16, -10, 20, -4); ctx.bezierCurveTo(22, 0, 18, 6, 12, 8); ctx.bezierCurveTo(8, 9, 3, 6, 0, 0); ctx.closePath();
  fillStroke(ctx, col, edge, 1 / s); ctx.restore();
}
// res：{ germ, h, green, wilt, bend, bud, flower, seeds, gp }
export function drawPlant(ctx, res, x0, y0, thumb) {
  if (!res) return;
  if (!res.germ) {   // たね（つち の なか）・ねっこ が でかけ
    ctx.save(); ctx.translate(x0, y0 + 6); ctx.rotate(0.4);
    ctx.beginPath(); ctx.ellipse(0, 0, 4.5, 3.2, 0, 0, 7); fillStroke(ctx, '#5a3a24', '#2e1e12', 0.8); ctx.restore();
    if (res.gp > 0.3) { ctx.strokeStyle = '#f4f0dc'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x0 + 2, y0 + 8); ctx.quadraticCurveTo(x0 + 3, y0 + 8 + 10 * res.gp, x0 + 1, y0 + 10 + 14 * res.gp); ctx.stroke(); }
    return;
  }
  const h = Math.max(4, res.h || 0), g = Math.max(0, Math.min(1, res.green ?? 1)), wilt = !!res.wilt, dark = g < 0.5;
  const col = mix('#e8d860', '#4aa860', g), edge = mix('#b8a830', '#2e8a4a', g), stemW = 2 + Math.min(3, h / 50) * (dark ? 0.45 : 1);
  const bend = (res.bend || 0) * Math.PI / 180;
  // くき の さき：まがる（ランプ の ほう）・しおれる（さき が さがる）
  let tx = x0 + Math.sin(bend) * h * 0.75, ty = y0 - h * (0.75 + 0.25 * Math.cos(bend));
  if (wilt) { tx = x0 + h * 0.45; ty = y0 - h * 0.62; }
  const cx = x0 + (tx - x0) * 0.15, cy = y0 - h * 0.55;
  const P = t => ({ x: (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * tx, y: (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * ty });
  // ねっこ
  if (!thumb) { ctx.strokeStyle = 'rgba(245,240,220,.85)'; ctx.lineWidth = 1.2; for (const d of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(x0, y0 + 2); ctx.quadraticCurveTo(x0 + d * 6, y0 + 10, x0 + d * 9, y0 + 8 + Math.min(30, h / 5)); ctx.stroke(); } }
  ctx.strokeStyle = col; ctx.lineWidth = stemW; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, tx, ty); ctx.stroke();
  // ほんば（25 mm ごと に はさみ ちがい）
  const n = Math.max(0, Math.floor((h - 18) / 24)), ls = (dark ? 0.55 : 1) * (wilt ? 0.85 : 1);
  for (let k = 1; k <= n; k++) { const t = Math.min(0.92, (k * 24) / h), p = P(t), side = k % 2 ? 1 : -1; leaf(ctx, p.x, p.y, ls * (0.9 + Math.min(0.5, h / 300)), side > 0 ? (wilt ? 0.9 : -0.2) : Math.PI - (wilt ? 0.9 : -0.2), col, edge); }
  // ふたば
  const tp = P(h < 40 ? 1 : 0.18 * 40 / Math.max(40, h) + 0.08);
  if (h < 40 || !thumb) { const s = (dark ? 0.5 : 0.65) * (wilt ? 0.8 : 1); for (const sd of [-1, 1]) { ctx.save(); ctx.translate(tp.x, tp.y); ctx.scale(sd, 1); ctx.rotate(wilt ? 0.8 : -0.35); ctx.beginPath(); ctx.ellipse(8 * s, -3 * s, 9 * s, 6 * s, 0, 0, 7); fillStroke(ctx, col, edge, 1); ctx.restore(); } }
  // つぼみ・はな・たね
  if (res.seeds) { for (const d of [-7, 0, 7]) { circle(ctx, tx + d, ty - 3 + Math.abs(d) / 3, 6); fillStroke(ctx, '#c8a060', '#7a5a2a', 1); } if (!thumb) { ctx.fillStyle = '#4a2e1a'; for (const d of [-7, 0, 7]) { circle(ctx, tx + d + 1.5, ty - 2 + Math.abs(d) / 3, 2); ctx.fill(); } } }
  else if (res.flower) {
    const pc = res.color === 1 ? ['#ff8ab4', '#d84a80'] : res.color === 2 ? ['#ffffff', '#b8a0d8'] : ['#7c8cf8', '#4a4ac8'];
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(bend * 0.5);
    ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(-15, -14); ctx.quadraticCurveTo(0, -22, 15, -14); ctx.lineTo(3, 4); ctx.closePath(); fillStroke(ctx, pc[0], pc[1], 1.2);
    ctx.beginPath(); ctx.ellipse(0, -15, 15, 5, 0, 0, 7); fillStroke(ctx, pc[0], pc[1], 1.2);
    ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.ellipse(0, -15, 4, 1.6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.8; for (const a of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(a * 12, -15); ctx.stroke(); }
    ctx.restore();
  } else if (res.bud) { ctx.save(); ctx.translate(tx, ty); ctx.rotate(bend * 0.5 - 0.2); ctx.beginPath(); ctx.ellipse(0, -6, 3.2, 8, 0, 0, 7); fillStroke(ctx, '#9ab0f8', '#4a6ac8', 1); ctx.restore(); }
}

/* ---------- うえきばち ---------- */
function potDraw(ctx, inst, look) {
  const res = (look && look.res) || (look && look.thumb ? { germ: true, h: 34, green: 1 } : {}), cot = !!inst.parameters.soil, w = POT.w / 2, top = -POT.h, wet = res.m || 0;
  // つち（しめって いる ほど こい）／だっしめん
  ctx.beginPath(); ctx.moveTo(-w + 4, top + 6); ctx.lineTo(w - 4, top + 6); ctx.lineTo(w - 9, -2); ctx.lineTo(-w + 9, -2); ctx.closePath();
  ctx.fillStyle = cot ? mix('#ffffff', '#dfe8f0', wet) : mix('#c8a070', '#6a4a2e', wet); ctx.fill();
  if (cot) { ctx.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { circle(ctx, -w + 12 + k * 10.5, top + 8 + (k % 2) * 2, 5); ctx.fill(); } }
  drawPlant(ctx, res, 0, top + 7, look && look.thumb);
  // はち
  ctx.beginPath(); ctx.moveTo(-w, top); ctx.lineTo(w, top); ctx.lineTo(w - 8, 0); ctx.lineTo(-w + 8, 0); ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.save(); ctx.beginPath(); ctx.moveTo(-w, top + 8); ctx.lineTo(w, top + 8); ctx.lineTo(w - 8, 0); ctx.lineTo(-w + 8, 0); ctx.closePath(); fillStroke(ctx, '#e08a5a', '#a85a32', 1.6); ctx.restore();
  rr(ctx, -w - 3, top, POT.w + 6, 10, 3); fillStroke(ctx, '#e89a6a', '#a85a32', 1.6);
  if (cot && !(look && look.thumb)) text(ctx, 'だっしめん', 0, -18, 8, '#fff', 900);
  if (res.wilt && !(look && look.thumb)) { ctx.strokeStyle = '#6ab0e8'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(w + 4, top - 10); ctx.quadraticCurveTo(w + 8, top - 4, w + 4, top); ctx.stroke(); }
}
/* ---------- コップ（たね が みず の なか）---------- */
function cupDraw(ctx, inst, look) {
  const res = (look && look.res) || {}, w = CUP.w / 2;
  ctx.fillStyle = 'rgba(120,190,240,.45)'; ctx.fillRect(-w + 2, -CUP.water, CUP.w - 4, CUP.water - 2);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-w + 2, -CUP.water); ctx.lineTo(w - 2, -CUP.water); ctx.stroke();
  drawPlant(ctx, { germ: false, gp: res.gp || 0 }, 0, -12, look && look.thumb);
  if (!(look && look.thumb)) for (let k = 0; k < 3; k++) { circle(ctx, -6 + k * 6, -30 - k * 12, 1.6); fillStroke(ctx, 'rgba(255,255,255,.7)', 'rgba(120,170,210,.8)', 0.5); }
  ctx.beginPath(); ctx.moveTo(-w - 2, -CUP.h); ctx.lineTo(-w, -2); ctx.quadraticCurveTo(-w, 0, -w + 2, 0); ctx.lineTo(w - 2, 0); ctx.quadraticCurveTo(w, 0, w, -2); ctx.lineTo(w + 2, -CUP.h); ctx.strokeStyle = '#8ab0c8'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-w + 4, -CUP.h + 8, 3, CUP.h - 16);
}
/* ---------- じょうろ・ひりょう ---------- */
export function canDraw(ctx) {
  rr(ctx, -20, -14, 30, 28, 6); fillStroke(ctx, '#5ab0f0', '#2a7ab0', 1.6);
  ctx.strokeStyle = '#2a7ab0'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, -12); ctx.quadraticCurveTo(-30, -2, -18, 10); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(26, -12); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(28, -14, 5, 3, -0.7, 0, 7); fillStroke(ctx, '#8fd0ff', '#2a7ab0', 1.2);
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-15, -9, 4, 16);
}
export function fertDraw(ctx) {
  ctx.beginPath(); ctx.moveTo(-13, -18); ctx.lineTo(13, -18); ctx.lineTo(15, 18); ctx.lineTo(-15, 18); ctx.closePath(); fillStroke(ctx, '#fff6dc', '#b89a5a', 1.4);
  ctx.fillStyle = '#7cd18a'; ctx.beginPath(); ctx.ellipse(0, -2, 7, 4, -0.5, 0, 7); ctx.fill();
  text(ctx, 'ひりょう', 0, 10, 6.5, '#7a5a2a', 900);
}
/* ---------- くらい はこ・ランプ・つめたい いた ---------- */
export const BOX = { w: 96, h: 230 };
function boxDraw(ctx, inst, look) {
  const w = BOX.w / 2, H = BOX.h, thumb = look && look.thumb;
  ctx.fillStyle = thumb ? 'rgba(70,50,40,.85)' : 'rgba(40,30,30,.55)'; ctx.fillRect(-w, -H, BOX.w, H);
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 3; ctx.strokeRect(-w, -H, BOX.w, H);
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w, -H); ctx.lineTo(w, -H + 14); ctx.stroke();
  if (!thumb) text(ctx, 'くらい はこ', 0, -H + 14, 9, '#f4e8d8', 900);
}
function lampDraw(ctx, inst, look) {
  const on = !!inst.state.light, thumb = look && look.thumb;
  if (on && !thumb) { const g = ctx.createRadialGradient(0, -136, 4, 0, -136, 120); g.addColorStop(0, 'rgba(255,240,150,.55)'); g.addColorStop(1, 'rgba(255,240,150,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -136, 120, 0, 7); ctx.fill(); }
  rr(ctx, -16, -6, 32, 6, 3); fillStroke(ctx, '#7a808c', '#4a505c', 1.2);
  ctx.strokeStyle = '#7a808c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -128); ctx.stroke();
  circle(ctx, 0, -138, 10); fillStroke(ctx, on ? '#fff36a' : '#e8e8e0', on ? '#e0a020' : '#9a9a90', 1.6);
  ctx.beginPath(); ctx.moveTo(-14, -142); ctx.lineTo(14, -142); ctx.lineTo(9, -156); ctx.lineTo(-9, -156); ctx.closePath(); fillStroke(ctx, '#ff8a5a', '#c85a32', 1.4);
  rr(ctx, -10, -30, 20, 12, 4); fillStroke(ctx, on ? '#ffd34f' : '#c8ccd6', '#4a505c', 1); text(ctx, on ? 'ON' : 'OFF', 0, -24, 7, '#3a3e4a', 900);
}
function coldDraw(ctx) {
  rr(ctx, -46, -PLATE_H, 92, PLATE_H, 4); fillStroke(ctx, '#8ad0f6', '#3a8ac0', 1.4); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
  for (const x of [-26, 0, 26]) { ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.moveTo(x - Math.cos(a) * 5, -9 - Math.sin(a) * 5); ctx.lineTo(x + Math.cos(a) * 5, -9 + Math.sin(a) * 5); } ctx.stroke(); }
}

const box = (w, h, oy) => ({ type: 'box', w, h, oy });
export const INSTRUMENTS = [
  { id: 'pot', labId: 'biology', category: 'plant', name: 'うえきばち', shape: box(82, 60, -30), thumbOy: -46, thumbExt: 1.5, layer: 0, fixedRot: true, draw: potDraw,
    params: [{ id: 'soil', label: 'つち', options: [[0, 'つち'], [1, 'だっしめん']], def: 0 }],
    desc: 'あさがお の たね が 1つ うえて ある。じょうろ で みず を あげて みよう。', principle: 'たね は みず・ちょうど よい あたたかさ・くうき が あると め を だす よ。', adv: 'つち には えいよう が ある。だっしめん（わた）には えいよう が ない ので、め が でた あと あまり そだたない。かえると たね から やりなおし。' },
  { id: 'cup', labId: 'biology', category: 'plant', name: 'みず の コップ', shape: box(54, 84, -42), thumbOy: -42, layer: 0, fixedRot: true, draw: cupDraw,
    desc: 'たね が みず の なか に しずんで いる コップ。', principle: 'みず の なか では くうき が たりなくて、め が でない よ。', adv: '種子の発芽には酸素（空気）が必要。水中に沈めると呼吸できず発芽しない。' },
  { id: 'can', labId: 'biology', category: 'tool', name: 'じょうろ', shape: box(64, 40), layer: 3, fixedRot: true, draw: (c, i, l) => { if (!(l && l.res && l.res.hide)) canDraw(c); },
    desc: 'うえきばち の うえ で はなすと、みず を あげる。', principle: 'しょくぶつ は みず が ないと しおれて しまう よ。', adv: 'つち の みず は 1にち で 2わり くらい へる（かわく）。' },
  { id: 'fert', labId: 'biology', category: 'tool', name: 'ひりょう', shape: box(32, 40), layer: 3, fixedRot: true, draw: (c, i, l) => { if (!(l && l.res && l.res.hide)) fertDraw(c); },
    desc: 'うえきばち の うえ で はなすと、えいよう（ひりょう）が はいる。', principle: 'め が でた あと、おおきく そだつ には えいよう が いる よ。', adv: '発芽は種子の中の養分でできるが、その後の成長には肥料（窒素・リン・カリウムなど）が必要。' },
  { id: 'box', labId: 'biology', category: 'env', name: 'くらい はこ', shape: box(BOX.w, BOX.h, -BOX.h / 2), thumbOy: -BOX.h / 2, layer: 4, fixedRot: true, draw: boxDraw,
    desc: 'うえきばち に かぶせると、なか が くらく なる（なか が みえる ように すけて いるよ）。', principle: 'め は くらくても でる けど、そだつ には ひかり が いる よ。', adv: '光がないと光合成ができず、茎がひょろ長く黄色くなる（もやし の ように）。' },
  { id: 'lamp', labId: 'biology', category: 'env', name: 'ランプ', shape: box(40, 164, -82), thumbOy: -82, layer: 1, fixedRot: true, draw: lampDraw,
    desc: 'タップ で つける・けす。しょくぶつ の よこ に おいて みよう。', principle: 'しょくぶつ は ひかり の ほう へ のびる よ。', adv: '光屈性：茎は光の来る方向へ曲がって伸びる（光の当たらない側がよく伸びるため）。' },
  { id: 'cold', labId: 'biology', category: 'env', name: 'つめたい いた', shape: box(92, 22, -10), thumbOy: -10, layer: -1, fixedRot: true, draw: coldDraw,
    desc: 'うえ に のせた うえきばち を、れいぞうこ と おなじ くらい（5℃）に ひやす。', principle: 'さむすぎる と たね は め を ださない よ。', adv: 'アサガオの発芽には 20〜25℃くらいが適する。5℃では発芽しない。' },
];
export const INST = Object.fromEntries(INSTRUMENTS.map(d => [d.id, d]));
