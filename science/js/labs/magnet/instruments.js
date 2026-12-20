/* じしゃくの けんきゅうしつ の どうぐ。かたち・じきょく は mm（けいさん の ときに m に なおす）。え は mm で かく。 */
import { MATERIALS } from '../../core/materials.js';
import { rr, fillStroke, text, circle } from '../../core/draw.js';

const RED = '#ef5a5a', RED_D = '#b83a3a', BLUE = '#4f86e8', BLUE_D = '#2f5fb8';

function barMagnet(ctx) {
  rr(ctx, -40, -10, 40, 20, 3); fillStroke(ctx, BLUE, BLUE_D, 1.2);
  rr(ctx, 0, -10, 40, 20, 3); fillStroke(ctx, RED, RED_D, 1.2);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-37, -8, 74, 3);
  text(ctx, 'S', -28, 1, 13, '#fff'); text(ctx, 'N', 28, 1, 13, '#fff');
}
function uMagnet(ctx) {
  // U の かたち（ひらいて いる ほう が みぎ）：うえの うで の さき が N、したの うで の さき が S
  ctx.beginPath(); ctx.moveTo(30, -25); ctx.lineTo(-5, -25); ctx.arc(-5, 0, 25, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(30, 25); ctx.lineTo(30, 9); ctx.lineTo(-5, 9); ctx.arc(-5, 0, 9, Math.PI / 2, -Math.PI / 2, false); ctx.lineTo(30, -9); ctx.closePath();
  fillStroke(ctx, '#c9cdd6', '#8a909c', 1.2);
  rr(ctx, 14, -25, 16, 16, 2); fillStroke(ctx, RED, RED_D, 1.2); rr(ctx, 14, 9, 16, 16, 2); fillStroke(ctx, BLUE, BLUE_D, 1.2);
  text(ctx, 'N', 22, -16.5, 11, '#fff'); text(ctx, 'S', 22, 17.5, 11, '#fff');
}
function nail(ctx) {
  ctx.fillStyle = '#9aa3ae'; ctx.strokeStyle = '#5d6673'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-27, -1.6); ctx.lineTo(24, -1.6); ctx.lineTo(30, 0); ctx.lineTo(24, 1.6); ctx.lineTo(-27, 1.6); ctx.closePath(); ctx.fill(); ctx.stroke();
  rr(ctx, -30, -3, 3.5, 6, 1); fillStroke(ctx, '#7d8794', '#4d5663', 0.8);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-25, -1.1, 46, 0.7);
}
function clip(ctx) {
  ctx.strokeStyle = '#8d96a3'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(10, 2); ctx.arc(10, -0.5, 2.5, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(-11, -3); ctx.arc(-11, 0.5, 3.5, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(13, 4); ctx.arc(13, 0, 4, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(-4, -4);
  ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.4; ctx.stroke();
}
function plate(mat, label) {
  return ctx => {
    const M = MATERIALS[mat];
    rr(ctx, -20, -15, 40, 30, 3); fillStroke(ctx, M.color, M.edge, 1.2);
    if (mat === 'wood') { ctx.strokeStyle = 'rgba(140,90,40,.45)'; ctx.lineWidth = 0.7; for (const y of [-8, -1, 6]) { ctx.beginPath(); ctx.moveTo(-17, y); ctx.bezierCurveTo(-6, y - 3, 6, y + 3, 17, y); ctx.stroke(); } }
    else if (mat === 'copper' || mat === 'aluminum') { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(-16, -12); ctx.lineTo(-4, -12); ctx.lineTo(-14, 10); ctx.lineTo(-17, 10); ctx.closePath(); ctx.fill(); }
    text(ctx, label, 0, 2, 9, mat === 'aluminum' || mat === 'paper' ? '#6a7380' : '#fff');
  };
}
function paper(ctx) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.12)'; ctx.shadowBlur = 2; rr(ctx, -25, -18, 50, 36, 1); fillStroke(ctx, '#fbfaf2', '#c9c3a8', 0.8); ctx.restore();
  ctx.strokeStyle = '#d8e6f6'; ctx.lineWidth = 0.6; for (let y = -10; y <= 12; y += 6) { ctx.beginPath(); ctx.moveTo(-21, y); ctx.lineTo(21, y); ctx.stroke(); }
  text(ctx, 'かみ', 0, 0, 9, '#9a8f70');
}
function compass(ctx, inst) {
  circle(ctx, 0, 0, 18); fillStroke(ctx, '#fff7e0', '#c9a24a', 2);
  circle(ctx, 0, 0, 15); fillStroke(ctx, '#ffffff', '#e5d3a0', 0.6);
  text(ctx, 'N', 0, -11.5, 6, RED_D); text(ctx, 'S', 0, 12, 6, BLUE_D); text(ctx, 'E', 11.5, 0.5, 5, '#a08850'); text(ctx, 'W', -11.5, 0.5, 5, '#a08850');
  // はり は せかいの むき で かく（ほういじしん の ほんたい が まわって いても はり は じば の むき）
  const a = (inst.state.needle ?? -Math.PI / 2) - (inst.rotation || 0);
  ctx.save(); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(0, -2.6); ctx.lineTo(0, 2.6); ctx.closePath(); fillStroke(ctx, RED, RED_D, 0.5);
  ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(0, -2.6); ctx.lineTo(0, 2.6); ctx.closePath(); fillStroke(ctx, BLUE, BLUE_D, 0.5);
  ctx.restore(); circle(ctx, 0, 0, 1.6); fillStroke(ctx, '#c9a24a');
}

const sample = (id, mat, name, shape, mass, draw, extra = {}) => ({ id, labId: 'magnet', category: 'sample', name, mat, shape, mass, draw, ...extra });

export const INSTRUMENTS = [
  { id: 'bar_magnet', labId: 'magnet', category: 'magnet', name: 'ぼうじしゃく', magnet: true, shape: { type: 'box', w: 80, h: 20 }, mass: 0.025,
    poles: [{ x: 33, y: 0, q: 40 }, { x: -33, y: 0, q: -40 }], draw: barMagnet,
    desc: 'あかい ほうが Nきょく、あおい ほうが Sきょく。ドラッグで うごかして、まるい ボタンで まわせるよ。',
    principle: 'じしゃく の りょうはし には「きょく」が あって、そこが いちばん つよく ひっぱるよ。', adv: '磁極モデル：両端に磁荷 ±q（q＝40 A·m）を置き、磁場を重ね合わせて計算しています。' },
  { id: 'u_magnet', labId: 'magnet', category: 'magnet', name: 'Uじしゃく', magnet: true, shape: { type: 'box', w: 60, h: 50 }, mass: 0.06,
    poles: [{ x: 24, y: -17, q: 50 }, { x: 24, y: 17, q: -50 }], draw: uMagnet,
    desc: 'U の かたちの じしゃく。2つの きょく が ちかい ので、あいだ に つよい ちから が あつまるよ。',
    principle: 'N と S が となりあって いるので、そのあいだ の じば が とくに つよく なるよ。', adv: '2つの磁極が近いため、極の間に強い磁場ができます。' },
  sample('nail', 'iron', 'てつの くぎ', { type: 'box', w: 60, h: 6 }, 0.004, nail, { desc: 'てつ で できた くぎ。', principle: 'てつ は じしゃく に ちかづくと、じぶん も じしゃく の ように なって ひきよせられるよ。', adv: '鉄は強磁性体。外部磁場で磁化され、磁場の強い方へ力 F＝m∇|B| を受けます。' }),
  sample('clip', 'iron', 'クリップ', { type: 'box', w: 30, h: 10 }, 0.0005, clip, { desc: 'てつ（はがね）の クリップ。かるい ので とおく からでも うごくよ。', principle: 'てつ で できて いるので じしゃく に つくよ。かるい ほど うごきやすい。', adv: '質量が小さいため、机の摩擦に勝つのに必要な磁気力も小さくなります。' }),
  sample('copper_plate', 'copper', 'どうの いた', { type: 'box', w: 40, h: 30 }, 0.0107, plate('copper', 'どう'), { desc: '10えんだま と おなじ どう の いた。', principle: 'どう は きんぞく だけど、ふつうの じしゃく には ほとんど ひきよせられないよ。', adv: '銅は反磁性（χ≈−1×10⁻⁵）。磁場から受ける力は鉄の100万分の1以下です。' }),
  sample('aluminum_plate', 'aluminum', 'アルミの いた', { type: 'box', w: 40, h: 30 }, 0.00324, plate('aluminum', 'アルミ'), { desc: 'アルミかん と おなじ アルミニウム の いた。', principle: 'アルミ も きんぞく だけど、じしゃく には つかないよ。', adv: 'アルミニウムは常磁性（χ≈2×10⁻⁵）。力は非常に小さく、摩擦に勝てません。' }),
  sample('wood_block', 'wood', 'きの ブロック', { type: 'box', w: 40, h: 30 }, 0.006, plate('wood', 'き'), { desc: 'き で できた ブロック。', principle: 'き は じしゃく に つかないよ。', adv: '木材は弱い反磁性で、磁気力はほぼ0です。' }),
  sample('paper', 'paper', 'かみ', { type: 'box', w: 50, h: 36 }, 0.0004, paper, { desc: 'うすい かみ。', principle: 'かみ は じしゃく に つかないよ。', adv: '紙は弱い反磁性で、磁気力はほぼ0です。' }),
  sample('plastic_block', 'plastic', 'プラスチック', { type: 'box', w: 40, h: 30 }, 0.002, plate('plastic', 'プラ'), { desc: 'プラスチック の ブロック。', principle: 'プラスチック は じしゃく に つかないよ。', adv: 'プラスチックは弱い反磁性で、磁気力はほぼ0です。' }),
  { id: 'compass', labId: 'magnet', category: 'tool', name: 'ほういじしん', compass: true, fixed: true, shape: { type: 'circle', r: 18 }, mass: 0.01, draw: compass,
    desc: 'はり の あかい ほう（N）が じば の むき を さすよ。じしゃく が ちかく に ない ときは きた を さす。', principle: 'はり も ちいさな じしゃく。まわりの じば の むき に まわるよ。',
    adv: '針は小さな磁石。トルク m×B で局所磁場の向きを向きます（地磁気の水平成分 約0.03 mT を含む）。' },
];
export const INST = Object.fromEntries(INSTRUMENTS.map(d => [d.id, d]));
for (const d of INSTRUMENTS) if (d.mat) d.vol = d.mass / MATERIALS[d.mat].rho;
