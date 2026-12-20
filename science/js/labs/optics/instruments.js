/* ひかり の けんきゅうしつ の どうぐ。かたち は mm（ローカル：+x が まえ）。optic は trace.js が つかう ひかり の かたち。 */
import { rr, fillStroke, text, circle } from '../../core/draw.js';
import { LIGHTS } from './trace.js';

const col = inst => LIGHTS[inst.parameters.color || 0] || LIGHTS[0];
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const COLOR_PARAM = { id: 'color', label: 'いろ', options: [[0, 'しろ'], [1, 'あか'], [2, 'みどり'], [3, 'あお']], def: 0 };
export const TORCH_RAYS = [-12, -8, -4, 0, 4, 8, 12];

function torchDraw(ctx, inst) {
  const c = col(inst).show;
  rr(ctx, -22, -9, 30, 18, 4); fillStroke(ctx, '#5a6070', '#2e323c', 1.2);           // もつ ところ
  ctx.beginPath(); ctx.moveTo(8, -9); ctx.lineTo(20, -13); ctx.lineTo(20, 13); ctx.lineTo(8, 9); ctx.closePath(); fillStroke(ctx, '#7a8090', '#2e323c', 1.2);
  rr(ctx, 19, -13, 4, 26, 1.5); fillStroke(ctx, rgb(c, 0.95), '#2e323c', 1);       // ひかる まど
  rr(ctx, -14, -11, 8, 4, 1); fillStroke(ctx, '#e2483d', '#8a2a20', 0.8);          // スイッチ
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-20, -6, 26, 2.5);
}
function laserDraw(ctx, inst) {
  const c = col(inst).show;
  rr(ctx, -20, -6, 40, 12, 5); fillStroke(ctx, '#3a3e4a', '#1e2028', 1.2);
  rr(ctx, 14, -4, 6, 8, 2); fillStroke(ctx, '#9aa0aa', '#1e2028', 1);
  circle(ctx, 20, 0, 2); fillStroke(ctx, rgb(c), null);
  rr(ctx, -8, -8, 7, 3, 1); fillStroke(ctx, '#f0b030', '#8a6a20', 0.8);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(-17, -3.5, 28, 2);
}
function mirrorDraw(ctx) {
  rr(ctx, -31, -3, 62, 6, 1.5); fillStroke(ctx, '#8a6a4a', '#5a4430', 1);             // うら（き）
  rr(ctx, -30, -1.6, 60, 3.2, 1); fillStroke(ctx, '#e8f4ff', '#8aa0b8', 0.8);         // かがみ の めん
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(-26, -1.2, 14, 1); ctx.fillRect(4, -1.2, 8, 1);
}
function lensDraw(ctx, inst) {
  const f = inst.parameters.f || 50, k = f < 60 ? 6 : 3.6;
  ctx.beginPath(); ctx.moveTo(0, -25); ctx.quadraticCurveTo(k * 1.6, 0, 0, 25); ctx.quadraticCurveTo(-k * 1.6, 0, 0, -25); fillStroke(ctx, 'rgba(190,230,255,.55)', '#6fb2e0', 1.2);
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1, -18); ctx.quadraticCurveTo(1.5, -10, 0.5, -4); ctx.stroke();
  rr(ctx, -4, 24, 8, 4, 1); fillStroke(ctx, '#8a8f9a', '#555', 0.8);
  if (!inst.thumbOnly) text(ctx, `${f / 10}cm`, 0, -30, 5.5, '#8ec8f0');
}
export const PRISM = [[0, -28.87], [25, 14.43], [-25, 14.43]];
function prismDraw(ctx) {
  ctx.beginPath(); PRISM.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); fillStroke(ctx, 'rgba(200,235,255,.4)', '#7ec0ee', 1.4);
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-14, 2); ctx.stroke();
}
export const GLASS = [[-25, -15], [25, -15], [25, 15], [-25, 15]];
function glassDraw(ctx) {
  rr(ctx, -25, -15, 50, 30, 1.5); fillStroke(ctx, 'rgba(200,235,255,.4)', '#7ec0ee', 1.4);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-18, -9); ctx.lineTo(-8, -9); ctx.moveTo(-18, -5); ctx.lineTo(-12, -5); ctx.stroke();
}
function blockDraw(ctx) {
  rr(ctx, -4, -9, 8, 18, 1.5); fillStroke(ctx, '#c8955a', '#7a5430', 1.2);
  ctx.strokeStyle = 'rgba(120,80,40,.5)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-2, -7); ctx.quadraticCurveTo(1, 0, -2, 7); ctx.moveTo(2, -6); ctx.quadraticCurveTo(-0.5, 0, 2, 6); ctx.stroke();
}
function wallDraw(ctx) {
  rr(ctx, -4, -60, 8, 120, 1.5); fillStroke(ctx, '#a88a6a', '#6a5034', 1.2);
  ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 0.8; for (let y = -54; y < 60; y += 12) { ctx.beginPath(); ctx.moveTo(-4, y); ctx.lineTo(4, y); ctx.stroke(); }
}
const SCREEN_H = 140;
function screenDraw(ctx) {
  rr(ctx, -3, -SCREEN_H / 2, 6, SCREEN_H, 1.5); fillStroke(ctx, '#f6f6f0', '#9a9a90', 1.2);
  rr(ctx, 1.5, -SCREEN_H / 2, 3, SCREEN_H, 1); fillStroke(ctx, '#b8b8ae', null);
}
function targetDraw(ctx, inst, look, r = 10) {
  const lit = look && look.res && look.res.I > 0.05 ? look.res : null;
  circle(ctx, 0, 0, r); fillStroke(ctx, '#fff', '#c03a3a', 1);
  circle(ctx, 0, 0, r * 0.66); fillStroke(ctx, '#e8504a', null); circle(ctx, 0, 0, r * 0.36); fillStroke(ctx, '#fff', null); circle(ctx, 0, 0, r * 0.14); fillStroke(ctx, '#e8504a', null);
  if (lit && !look.thumb) { circle(ctx, 0, 0, r + 2); ctx.strokeStyle = lit.css || '#fff'; ctx.lineWidth = 2.4; ctx.stroke(); }
}

const box = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
export const INSTRUMENTS = [
  { id: 'torch', labId: 'optics', category: 'light', name: 'かいちゅう でんとう', shape: { type: 'box', w: 46, h: 28 }, draw: torchDraw, params: [COLOR_PARAM],
    optic: { kind: 'source', rays: TORCH_RAYS.map(y => [23.5, y]), body: box(46, 28), width: 4 },
    desc: 'ひろい ひかり を まっすぐ だすよ。いろ も えらべる。', principle: 'ひかり は まっすぐ すすむ よ。', adv: '幅 24 mm の平行光（光線7本で計算）。色フィルターで赤・緑・青の光にできます。' },
  { id: 'laser', labId: 'optics', category: 'light', name: 'ひかり の ペン', shape: { type: 'box', w: 40, h: 12 }, draw: laserDraw, params: [COLOR_PARAM],
    optic: { kind: 'source', rays: [[21, 0]], body: box(40, 12), width: 1.4 },
    desc: 'ほそい ひかり を 1ぽん だすよ。ひかり の すすみかた が よく みえる。', principle: 'ひかり は まっすぐ すすむ。かがみ や ガラス で むき が かわるよ。', adv: '細い光線1本。白色光はプリズムで6色に分かれます（ほんものの レーザーは 目に入れないでね）。' },
  { id: 'mirror', labId: 'optics', category: 'optic', name: 'かがみ', shape: { type: 'box', w: 62, h: 7 }, draw: mirrorDraw,
    optic: { kind: 'mirror', len: 60 },
    desc: 'ひかり を はねかえすよ。まわして むき を かえて みよう。', principle: 'かがみ に はいる かくど と、はねかえる かくど は おなじ だよ。', adv: '平面鏡：入射角＝反射角（法線に対して）。反射率 95% として計算。' },
  { id: 'lens', labId: 'optics', category: 'optic', name: 'むしめがね（とつレンズ）', shape: { type: 'box', w: 12, h: 52 }, draw: lensDraw,
    params: [{ id: 'f', label: 'しょうてん', options: [[50, '5cm'], [100, '10cm']], def: 50 }],
    optic: { kind: 'lens', len: 50, f: 50 },
    desc: 'まんなか が ふくらんだ レンズ。ひかり を 1てん に あつめるよ。', principle: 'とつレンズ を とおった ひかり は まがって、しょうてん に あつまる よ。', adv: '薄い凸レンズ（焦点距離 5 cm／10 cm）。中心から高さ h を通る光は傾きが h/f だけ変わり、平行光は焦点に集まります。' },
  { id: 'prism', labId: 'optics', category: 'optic', name: 'プリズム', shape: { type: 'box', w: 50, h: 44 }, draw: prismDraw,
    optic: { kind: 'glass', poly: PRISM, disp: true },
    desc: 'さんかく の ガラス。しろい ひかり を とおすと…？', principle: 'いろ に よって まがりかた が ちがう ので、しろい ひかり が にじ の いろ に わかれる よ。', adv: '頂角60°のガラス。屈折率は赤 1.50〜紫 1.57（分散を見やすく強調）。スネルの法則 n₁sinθ₁＝n₂sinθ₂ で計算。' },
  { id: 'glass', labId: 'optics', category: 'optic', name: 'ガラス の ブロック', shape: { type: 'box', w: 50, h: 30 }, draw: glassDraw,
    optic: { kind: 'glass', poly: GLASS, n: 1.5 },
    desc: 'とうめい な ガラス。ななめ に ひかり を とおすと…？', principle: 'ひかり は ガラス に はいる とき と でる とき に まがる よ（くっせつ）。', adv: '屈折率 1.5 の直方体。平行な面を通ると、光は向きを変えずに横にずれます。' },
  { id: 'block', labId: 'optics', category: 'tool', name: 'き の いた', shape: { type: 'box', w: 8, h: 18 }, draw: blockDraw,
    optic: { kind: 'abs', poly: box(8, 18) },
    desc: 'ひかり を とおさない いた。', principle: 'ひかり が さえぎられる と、うしろ に かげ が できる よ。', adv: '不透明な物体。光を吸収・遮断します。' },
  { id: 'screen', labId: 'optics', category: 'tool', name: 'スクリーン', shape: { type: 'box', w: 6, h: SCREEN_H }, draw: screenDraw,
    optic: { kind: 'abs', poly: box(6, SCREEN_H) },
    desc: 'ひかり が あたった ところ が ひかって みえる しろい いた。', principle: 'ひかり が あたる と、その いろ が みえる よ。', adv: '白いスクリーン。当たった光の色と明るさを表示します（光の色は足し算で混ざる）。' },
  { id: 'target', labId: 'optics', category: 'tool', name: 'まと', shape: { type: 'circle', r: 10 }, draw: (c, i, l) => targetDraw(c, i, l, 10),
    optic: { kind: 'abs', r: 10 },
    desc: 'ひかり を あてる まと。', principle: 'ひかり が あたった か、なにいろ か が わかる よ。', adv: '半径 1 cm の的。当たった光の色（RGB）と明るさを測ります。' },
  { id: 'target_s', labId: 'optics', category: 'tool', name: 'ちいさな まと', shape: { type: 'circle', r: 4 }, draw: (c, i, l) => targetDraw(c, i, l, 4), thumbExt: 2,
    optic: { kind: 'abs', r: 3.5 },
    desc: 'とても ちいさな まと。', principle: 'ひかり を ぎゅっと あつめる と あかるく なる よ。', adv: '半径 3.5 mm の的。' },
  { id: 'wall', labId: 'optics', category: 'tool', name: 'かべ', fixed: true, shape: { type: 'box', w: 8, h: 120 }, draw: wallDraw,
    optic: { kind: 'abs', poly: box(8, 120) },
    desc: 'ひかり を とおさない かべ。', principle: 'かべ の むこう に ひかり を とどける には…？', adv: '不透明な壁。' },
];
export const INST = Object.fromEntries(INSTRUMENTS.map(d => [d.id, d]));
