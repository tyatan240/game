/* でんきの けんきゅうしつ の どうぐ。かたち・たんし（ポート）は mm。elec(inst) が かいろ の ぶひん（ていこう・でんち）を かえす。 */
import { MATERIALS } from '../../core/materials.js';
import { rr, fillStroke, text, circle } from '../../core/draw.js';
import { INST as MAG } from '../magnet/instruments.js';

export const BULB = { R: 5, Prated: 0.75, burn: 2.5 };   // 2.5V 0.3A くらいの まめでんきゅう（あつい ときの ていこう で きんじ）
export const BATTERY = { V: 1.5, r: 0.3 };              // たんさん かんでんち 1こ（ないぶ ていこう こみ）
// しょうらい：でんきゅうの ていこう を おんど で かえる とき は ここ（いまは いってい）
export const bulbR = () => BULB.R;
// でんじしゃく（てつ の しん に どうせん を まいた コイル）。どうせん の ながさ は おなじ（まきかず を かえても ていこう は おなじ）
//   じきょく の つよさ q ＝ K × まきかず × でんりゅう（A·m）。でんりゅう が a → b の とき みぎ はし（+x）が N
export const COIL = { R: 1.0, K: 0.26, poleX: 33, turns: [100, 200], mass: 0.06 };
export const coilQ = (inst, I) => COIL.K * (inst.parameters.turns || 100) * I;

function battery(ctx) {
  rr(ctx, -24, -10, 48, 20, 4); fillStroke(ctx, '#3f8f4f', '#2a6638', 1.2);
  rr(ctx, -24, -10, 15, 20, 4); fillStroke(ctx, '#e8e8e0', '#9a9a90', 1.2);
  rr(ctx, 24, -4.5, 5, 9, 1.5); fillStroke(ctx, '#d8c070', '#9a8640', 1);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-20, -8, 42, 3);
  text(ctx, '＋', 16, 1, 11, '#fff'); text(ctx, '－', -17, 1, 11, '#666'); text(ctx, '1.5V', 3, 1, 7, '#e8ffe8');
}
function bulbDraw(ctx, inst, look) {
  const r = look.res || {}, b = r.bright || 0, broken = inst.state.broken;
  if (b > 0.02 && !broken && !look.thumb) {
    const R = 16 + 30 * Math.min(1.6, b); const g = ctx.createRadialGradient(0, -6, 2, 0, -6, R);
    g.addColorStop(0, `rgba(255,240,150,${Math.min(0.95, 0.35 + b * 0.6)})`); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -6, R, 0, Math.PI * 2); ctx.fill();
  }
  rr(ctx, -18, 4, 36, 14, 3); fillStroke(ctx, '#e7d7b8', '#a8946c', 1);          // だい
  rr(ctx, -6, 0, 12, 6, 1); fillStroke(ctx, '#c9c9c9', '#888', 0.8);              // くち
  circle(ctx, 0, -9, 10); fillStroke(ctx, broken ? 'rgba(200,200,210,.6)' : b > 0.02 ? `rgba(255,${235 - 40 * Math.min(1, b)},${120 - 60 * Math.min(1, b)},${0.55 + 0.45 * Math.min(1, b)})` : 'rgba(235,245,255,.8)', '#8aa0b8', 1);
  ctx.strokeStyle = broken ? '#777' : b > 0.02 ? '#ff9a2a' : '#9a7a5a'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-3, -8); for (let i = 0; i < 4; i++) ctx.lineTo(-3 + (i + 0.5) * 1.5, i % 2 ? -8 : -11); ctx.lineTo(3, -8); ctx.lineTo(3, 0); ctx.stroke();
  if (broken) { ctx.strokeStyle = '#666'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-6, -15); ctx.lineTo(-1, -10); ctx.lineTo(-4, -6); ctx.moveTo(5, -14); ctx.lineTo(2, -9); ctx.stroke(); }
  ctx.fillStyle = '#b07a3a'; ctx.fillRect(-15, 10, 6, 3); ctx.fillRect(9, 10, 6, 3);
}
function coilDraw(ctx, inst, look) {
  const n = (inst.parameters && inst.parameters.turns) || 100, q = look.res && look.res.q || 0, on = Math.abs(q) > 2;
  if (on && !look.thumb) { const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 46); g.addColorStop(0, 'rgba(255,170,90,.28)'); g.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.fill(); }
  rr(ctx, -34, -6, 68, 12, 2); fillStroke(ctx, '#a9b0ba', '#5d6673', 1);          // てつ の しん（ボルト）
  rr(ctx, -37, -8.5, 5, 17, 1.5); fillStroke(ctx, '#8d96a3', '#4d5663', 1);
  rr(ctx, -24, -11, 48, 22, 3); fillStroke(ctx, '#e7a15a', '#a8642a', 1);       // どうせん
  const k = n >= 200 ? 22 : 12; ctx.strokeStyle = 'rgba(150,80,30,.75)'; ctx.lineWidth = n >= 200 ? 0.9 : 1.3;
  for (let i = 1; i < k; i++) { const x = -24 + 48 * i / k; ctx.beginPath(); ctx.moveTo(x - 1, -11); ctx.lineTo(x + 1, 11); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-22, -9, 44, 2.5);
  ctx.strokeStyle = '#a8642a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-20, 11); ctx.lineTo(-24, 15); ctx.moveTo(20, 11); ctx.lineTo(24, 15); ctx.stroke();
  text(ctx, n + 'かい', 0, 0.5, 6.5, '#fff');
  if (on) { const N = q > 0; ctx.save(); circle(ctx, 40, -11, 6); fillStroke(ctx, N ? '#ef5a5a' : '#4f86e8', '#fff', 1); text(ctx, N ? 'N' : 'S', 40, -10.5, 7, '#fff'); circle(ctx, -42, -11, 6); fillStroke(ctx, N ? '#4f86e8' : '#ef5a5a', '#fff', 1); text(ctx, N ? 'S' : 'N', -42, -10.5, 7, '#fff'); ctx.restore(); }
}
function switchDraw(ctx, inst) {
  const on = !!inst.state.closed;
  rr(ctx, -25, -12, 50, 24, 4); fillStroke(ctx, '#f6e7c8', '#b8986a', 1);
  circle(ctx, -14, 2, 3); fillStroke(ctx, '#c9c9c9', '#777', 0.8); circle(ctx, 14, 2, 3); fillStroke(ctx, '#c9c9c9', '#777', 0.8);
  ctx.save(); ctx.translate(-14, 2); ctx.rotate(on ? 0 : -0.6); rr(ctx, -1.6, -2, 30, 4, 2); fillStroke(ctx, '#d0d4da', '#6d737b', 0.8); rr(ctx, 26, -3.5, 6, 7, 2); fillStroke(ctx, '#e65c5c', '#a33', 0.8); ctx.restore();
  text(ctx, on ? 'オン' : 'オフ', 0, -7, 6, on ? '#d04a4a' : '#8a7a5a');
}
function sampleDraw(mat, label) {
  return ctx => {
    const M = MATERIALS[mat];
    if (mat === 'graphite') { rr(ctx, -25, -5, 50, 10, 2); fillStroke(ctx, '#f2c45a', '#b88a2a', 1); rr(ctx, -27, -2.5, 6, 5, 1); fillStroke(ctx, M.color, M.edge, 0.8); rr(ctx, 21, -2.5, 6, 5, 1); fillStroke(ctx, M.color, M.edge, 0.8); text(ctx, label, 0, 0.5, 6, '#7a5a10'); return; }
    if (mat === 'rubber') { rr(ctx, -25, -4, 50, 8, 4); fillStroke(ctx, M.color, M.edge, 1); text(ctx, label, 0, 0.5, 6, '#fff'); return; }
    rr(ctx, -25, -6, 50, 12, 2); fillStroke(ctx, M.color, M.edge, 1);
    if (M.metal) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-22, -4.5, 44, 2); }
    if (mat === 'wood') { ctx.strokeStyle = 'rgba(140,90,40,.45)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-22, -2); ctx.bezierCurveTo(-8, -4, 8, 0, 22, -2); ctx.stroke(); }
    text(ctx, label, 0, 0.8, 6, mat === 'aluminum' || mat === 'paper' ? '#6a7380' : '#fff');
  };
}
function stand(ctx) {
  rr(ctx, -35, -12, 70, 26, 4); fillStroke(ctx, '#d9e9f6', '#7fa6c8', 1.2);
  rr(ctx, -28, -6, 56, 10, 2); fillStroke(ctx, 'rgba(255,255,255,.7)', '#9fbbd6', 0.8); ctx.setLineDash([1.5, 1.5]); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#5c6d7e'; ctx.fillRect(-30, -4, 4, 6); ctx.fillRect(26, -4, 4, 6);
  text(ctx, 'ここに おく', 0, 9, 5.5, '#5a7896');
}

// ざいりょう の しけんへん：ながさ 5cm。ていこう R = ていこうりつ × ながさ ÷ だんめんせき
const sample = (mat, label, A, extra = {}) => ({ id: 'e_' + mat, labId: 'electricity', category: 'material', name: MATERIALS[mat].name + (extra.suffix || ''), mat, shape: { type: 'box', w: 50, h: 14 },
  ports: [{ id: 'a', x: -25, y: 0 }, { id: 'b', x: 25, y: 0 }], R: MATERIALS[mat].res * 0.05 / A, draw: sampleDraw(mat, label), sample: true, ...extra });

export const INSTRUMENTS = [
  { id: 'battery', labId: 'electricity', category: 'power', name: 'かんでんち', shape: { type: 'box', w: 58, h: 22 }, draw: battery,
    ports: [{ id: 'pos', x: 29, y: 0, label: '＋' }, { id: 'neg', x: -24, y: 0, label: '－' }],
    elec: () => [{ kind: 'bat', pos: 'pos', neg: 'neg', V: BATTERY.V, r: BATTERY.r }],
    desc: 'でっぱり の ある ほう が ＋きょく。＋ から でた でんき が －きょく に もどると ながれるよ。', principle: 'でんち の なかの ばけがく へんか で、＋ と － の あいだ に でんあつ（でんき を おしだす ちから）が できるよ。',
    adv: '電圧 1.5 V・内部抵抗 0.3 Ω のモデル。直列につなぐと電圧が足し算になります。' },
  { id: 'bulb', labId: 'electricity', category: 'load', name: 'まめでんきゅう', shape: { type: 'box', w: 38, h: 40 }, draw: bulbDraw, thumbExt: 1.1,
    ports: [{ id: 'a', x: -12, y: 15 }, { id: 'b', x: 12, y: 15 }],
    elec: inst => inst.state.broken ? [] : [{ kind: 'R', a: 'a', b: 'b', R: bulbR() }],
    desc: 'でんき が ながれる と ひかるよ。ながれる でんき が おおい ほど あかるい。', principle: 'なかの ほそい フィラメント に でんき が ながれる と、あつく なって ひかるよ。',
    adv: '抵抗 5 Ω の負荷として近似。明るさは消費電力 P＝I²R に比例させ、定格 0.75 W の2.5倍を超えると切れます。' },
  { id: 'switch', labId: 'electricity', category: 'control', name: 'スイッチ', shape: { type: 'box', w: 50, h: 24 }, draw: switchDraw, tappable: true,
    ports: [{ id: 'a', x: -22, y: 2 }, { id: 'b', x: 22, y: 2 }],
    elec: inst => inst.state.closed ? [{ kind: 'R', a: 'a', b: 'b', R: 0.01, link: true }] : [],
    desc: 'タップ すると オン・オフ が かわるよ。オン の とき だけ でんき が とおる。', principle: 'きんぞく の いた を くっつけたり はなしたり して、でんき の とおりみち を つないだり きったり するよ。',
    adv: 'オン：約0.01 Ω、オフ：開放（電流0）。' },
  { id: 'stand', labId: 'electricity', category: 'tool', name: 'しらべる だい', shape: { type: 'box', w: 70, h: 26 }, draw: stand, standSlot: { w: 56, h: 18 },
    ports: [{ id: 'a', x: -30, y: -1 }, { id: 'b', x: 30, y: -1 }], elec: () => [],
    desc: 'まんなか に ざいりょう を おくと、りょうはし の たんし の あいだ に つながるよ。', principle: 'ざいりょう が でんき を とおす か どうか を しらべる だい だよ。', adv: '載せた試験片が端子 a–b の間に直列に入ります。' },
  sample('iron', 'てつ', 1e-5, { desc: 'てつ の いた。', principle: 'きんぞく は でんき を よく とおすよ。', adv: '鉄の抵抗率 1.0×10⁻⁷ Ω·m（この試験片で約0.5 mΩ）。' }),
  sample('copper', 'どう', 1e-5, { desc: 'どう の いた。でんせん の なかみ と おなじ。', principle: 'どう は とても よく でんき を とおすよ。だから でんせん に つかわれる。', adv: '銅の抵抗率 1.7×10⁻⁸ Ω·m（この試験片で約0.09 mΩ）。' }),
  sample('aluminum', 'アルミ', 1e-5, { desc: 'アルミニウム の いた。', principle: 'アルミ も きんぞく。でんき を よく とおすよ。', adv: 'アルミニウムの抵抗率 2.8×10⁻⁸ Ω·m。' }),
  sample('wood', 'き', 1e-4, { name: 'わりばし', desc: 'き で できた わりばし。', principle: 'かわいた き は でんき を ほとんど とおさないよ。', adv: '乾いた木の抵抗率 約10¹⁴ Ω·m（絶縁体）。' }),
  sample('paper', 'かみ', 1e-6, { desc: 'かわいた かみ。', principle: 'かみ は でんき を とおさないよ。', adv: '乾いた紙の抵抗率 約10¹⁰ Ω·m（絶縁体）。' }),
  sample('rubber', 'ゴム', 2e-6, { name: 'わゴム', desc: 'ゴム の わ。', principle: 'ゴム は でんき を とおさないよ。だから でんせん の そと がわ に つかわれる。', adv: 'ゴムの抵抗率 約10¹³ Ω·m（絶縁体）。' }),
  sample('plastic', 'プラ', 1e-5, { name: 'プラスチック', desc: 'プラスチック の ぼう。', principle: 'プラスチック は でんき を とおさないよ。', adv: 'プラスチックの抵抗率 約10¹⁴ Ω·m（絶縁体）。' }),
  sample('graphite', 'えんぴつ', 3.14e-6, { desc: 'えんぴつ の しん（こくえん）が でて いる えんぴつ。', principle: 'えんぴつ の しん は きんぞく では ない けど、でんき を すこし とおすよ。', adv: '黒鉛を含む芯の抵抗率 約2×10⁻⁴ Ω·m（この試験片で約3 Ω）。豆電球は少し暗くなります。' }),
];
// でんじしゃく と、じしゃく の けんきゅうしつ から かりる どうぐ（おなじ もの なので id も おなじ）
INSTRUMENTS.push(
  { id: 'coil', labId: 'electricity', category: 'load', name: 'でんじしゃく', coil: true, shape: { type: 'box', w: 74, h: 24 }, mass: COIL.mass, draw: coilDraw,
    ports: [{ id: 'a', x: -24, y: 15 }, { id: 'b', x: 24, y: 15 }],
    params: [{ id: 'turns', label: 'まきかず', options: [[100, '100かい'], [200, '200かい']], def: 100 }],
    elec: () => [{ kind: 'R', a: 'a', b: 'b', R: COIL.R }],
    desc: 'てつ の しん に どうせん を ぐるぐる まいた もの。でんき を ながす と じしゃく に なるよ。', principle: 'コイル に でんき が ながれる と、まわり に じば が できて、てつ の しん が じしゃく に なるよ。でんき を きると もどる。',
    adv: '磁極モデル：両端に磁荷 ±q、q＝K×巻数×電流（K＝0.26 A·m/(回·A)）。電流の向きで極が入れかわります。導線の長さは同じなので、巻数を変えても抵抗（1.0 Ω）は同じです。' },
  MAG.clip, MAG.nail, MAG.compass, MAG.bar_magnet,
);
export const INST = Object.fromEntries(INSTRUMENTS.map(d => [d.id, d]));
