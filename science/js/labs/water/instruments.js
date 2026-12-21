/* みず と おんど の けんきゅうしつ の どうぐ。よこ から みた ず（y は した が プラス）。かたち は mm。 */
import { rr, fillStroke, text, circle } from '../../core/draw.js';

export const DESK = { w: 0.44, h: 0.30 };   // せまい つくえ に して どうぐ を おおきく みせる
export const FLOOR = 0.28;
// すいそう：うちがわ の はば・みず の ふかさ（mm）
export const TANK = { w: 220, h: 150, water: 120, vol: 2 };   // vol：みず の りょう（L）
// ビーカー：みず の たかさ（mm）・みず 50 mL・ビーカー の おもさ（g）
export const BEAKER = { w: 70, h: 90, water: 50, ml: 50, mass: 100 };
export const PLATE_H = 18;
// うく・しずむ もの：はば・たかさ（mm）・みつど（kg/m³）
export const OBJ = {
  o_wood: { w: 40, h: 24, rho: 600 }, o_iron: { w: 30, h: 20, rho: 7870 }, o_cap: { w: 26, h: 14, rho: 900 }, o_stone: { w: 30, h: 22, rho: 2600 },
  o_ice: { w: 26, h: 26, rho: 917 }, o_egg: { w: 26, h: 34, rho: 1080 }, o_clay: { w: 50, h: 28, rho: 1800 }, o_marble: { w: 12, h: 12, rho: 2500 },
};
export const CLAY_G = 20.7, MARBLE_G = 5, HULL_ML = 50, HULL_H = 20;   // ねんど の おもさ・ビーだま・ふね の かさ（mL）と たかさ（mm）
export const SPOON = { spoon_salt: { kind: 'salt', g: 6 }, spoon_alum: { kind: 'alum', g: 5 }, bag_salt: { kind: 'salt', g: 100 } };

/* ---------- すいそう ---------- */
function tankDraw(ctx, inst) {
  const W = TANK.w / 2 + 4, H = TANK.h + 4, salt = inst.state.salt || 0;
  ctx.fillStyle = salt ? 'rgba(150,200,235,.55)' : 'rgba(120,190,240,.45)'; ctx.fillRect(-TANK.w / 2, -4 - TANK.water, TANK.w, TANK.water);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-TANK.w / 2, -4 - TANK.water); ctx.lineTo(TANK.w / 2, -4 - TANK.water); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-W, -H); ctx.lineTo(-W, 0); ctx.lineTo(W, 0); ctx.lineTo(W, -H); ctx.strokeStyle = '#7aa8c8'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(-W + 6, -H + 8, 4, H - 20);
  if (salt) text(ctx, 'しおみず', 0, -12, 9, '#3a7aa8');
}
/* ---------- ビーカー ---------- */
function beakerDraw(ctx, inst, look) {
  const res = (look && look.res) || {}, w = BEAKER.w / 2, ice = res.ice || 0, lv = BEAKER.water * (1 + 0.09 * ice), t = (look && look.t) || 0;
  // みず と こおり
  ctx.fillStyle = 'rgba(110,185,240,.55)'; ctx.fillRect(-w + 2, -2 - lv, BEAKER.w - 4, lv);
  if (ice > 0) { const ih = lv * ice; ctx.fillStyle = 'rgba(225,245,255,.95)'; ctx.fillRect(-w + 2, -2 - lv, BEAKER.w - 4, ih); ctx.strokeStyle = 'rgba(150,200,230,.9)'; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-w + 8 + k * 15, -2 - lv + 4); ctx.lineTo(-w + 14 + k * 15, -2 - lv + Math.min(ih - 2, 14)); ctx.stroke(); } }
  // とけのこり の つぶ
  const sol = res.solid || 0, n = Math.min(40, Math.round(sol * 2));
  for (let k = 0; k < n; k++) { const x = -w + 6 + ((k * 37) % (BEAKER.w - 12)), y = -4 - ((k * 13) % 5) - Math.floor(k / 12) * 2; ctx.fillStyle = res.alumSolid > res.saltSolid ? '#eef4ff' : '#ffffff'; ctx.fillRect(x, y, 2.6, 2.6); ctx.strokeStyle = '#9aaabb'; ctx.lineWidth = 0.4; ctx.strokeRect(x, y, 2.6, 2.6); }
  // あわ・ゆげ
  if (res.boil && !(look && look.thumb)) {
    for (let k = 0; k < 9; k++) { const ph = (t * 1.6 + k * 0.37) % 1, x = -w + 10 + ((k * 23) % (BEAKER.w - 20)), y = -4 - ph * (lv - 6); circle(ctx, x, y, 1.5 + ph * 2.2); fillStroke(ctx, 'rgba(255,255,255,.75)', 'rgba(120,170,210,.8)', 0.6); }
    ctx.strokeStyle = 'rgba(200,210,220,.7)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { const ph = (t * 0.7 + k / 3) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.moveTo(-14 + k * 14, -BEAKER.h - ph * 26); ctx.quadraticCurveTo(-8 + k * 14, -BEAKER.h - 8 - ph * 26, -14 + k * 14, -BEAKER.h - 16 - ph * 26); ctx.stroke(); } ctx.globalAlpha = 1;
  }
  // ガラス
  ctx.beginPath(); ctx.moveTo(-w - 4, -BEAKER.h); ctx.lineTo(-w, -BEAKER.h + 4); ctx.lineTo(-w, -2); ctx.quadraticCurveTo(-w, 0, -w + 2, 0); ctx.lineTo(w - 2, 0); ctx.quadraticCurveTo(w, 0, w, -2); ctx.lineTo(w, -BEAKER.h); ctx.strokeStyle = '#8ab0c8'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,120,150,.6)'; ctx.lineWidth = 0.8; for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(w - 10, -k * 20); ctx.lineTo(w - 2, -k * 20); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-w + 4, -BEAKER.h + 10, 3, BEAKER.h - 18);
}
/* ---------- コンロ・つめたい いた・はかり ---------- */
function plateBase(ctx, c, e, w = 90) { rr(ctx, -w / 2, -PLATE_H, w, PLATE_H, 4); fillStroke(ctx, c, e, 1.4); }
function heaterDraw(ctx, inst) {
  const on = !!inst.state.heat;
  plateBase(ctx, '#5a6070', '#2e323c', 128); rr(ctx, -36, -PLATE_H - 3, 72, 4, 2); fillStroke(ctx, on ? '#ff6a3a' : '#8a8f9a', on ? '#c83a1a' : '#555', 1);
  rr(ctx, 42, -15, 20, 12, 4); fillStroke(ctx, on ? '#ff5a3a' : '#c8ccd6', '#2e323c', 1);
  text(ctx, on ? 'ON' : 'OFF', 52, -9, 7, on ? '#fff' : '#3a3e4a', 900);
}
function coldDraw(ctx) {
  plateBase(ctx, '#8ad0f6', '#3a8ac0'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4;
  for (const x of [-26, 0, 26]) { ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.moveTo(x - Math.cos(a) * 5, -9 - Math.sin(a) * 5); ctx.lineTo(x + Math.cos(a) * 5, -9 + Math.sin(a) * 5); } ctx.stroke(); }
}
function scaleDraw(ctx, inst, look) {
  const g = look && look.res && look.res.g;
  plateBase(ctx, '#e8ecf2', '#7a8090'); rr(ctx, -40, -PLATE_H - 3, 80, 4, 2); fillStroke(ctx, '#c8ccd6', '#7a8090', 1);
  rr(ctx, -22, -14, 44, 11, 2); fillStroke(ctx, '#203828', '#102018', 1);
  text(ctx, g != null ? `${g.toFixed(0)} g` : '0 g', 0, -8.5, 8, '#7af0a0', 900);
}
/* ---------- おんどけい ---------- */
function thermoDraw(ctx, inst, look) {
  const T = look && look.res && look.res.T != null ? look.res.T : 20, k = Math.max(0, Math.min(1, (T + 20) / 120));
  rr(ctx, -4, -55, 8, 104, 4); fillStroke(ctx, 'rgba(255,255,255,.95)', '#8a8f9a', 1);
  circle(ctx, 0, 47, 5.5); fillStroke(ctx, '#e8504a', '#a8302a', 1);
  ctx.fillStyle = '#e8504a'; ctx.fillRect(-1.6, 42 - 92 * k, 3.2, 92 * k + 2);
  ctx.strokeStyle = '#8a8f9a'; ctx.lineWidth = 0.6; for (let t = -20; t <= 100; t += 20) { const y = 42 - 92 * (t + 20) / 120; ctx.beginPath(); ctx.moveTo(2, y); ctx.lineTo(4, y); ctx.stroke(); }
  if (!(look && look.thumb)) { rr(ctx, 6, -60, 30, 14, 4); fillStroke(ctx, '#fff', '#e8504a', 1); text(ctx, `${Math.round(T)}℃`, 21, -53, 8, '#c03a3a', 900); }
}
/* ---------- しお・みょうばん ---------- */
function spoonDraw(ctx, inst) {
  const alum = inst.instrumentId === 'spoon_alum';
  ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-24, 2); ctx.lineTo(4, 0); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(14, 0, 11, 6, 0, 0, 7); fillStroke(ctx, '#c8ccd6', '#7a808c', 1.2);
  ctx.beginPath(); ctx.ellipse(14, -2, 8, 4.5, 0, Math.PI, 0); fillStroke(ctx, alum ? '#eaf2ff' : '#ffffff', '#b8c0cc', 0.8);
  if (alum) { for (const [x, y] of [[10, -4], [15, -5], [19, -3]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(0.6); ctx.strokeStyle = '#9ab0d8'; ctx.lineWidth = 0.8; ctx.strokeRect(-1.6, -1.6, 3.2, 3.2); ctx.restore(); } }
  text(ctx, alum ? 'みょうばん' : 'しお', -10, -7, 6.5, '#5a6070');
}
function bagDraw(ctx) {
  ctx.beginPath(); ctx.moveTo(-16, -22); ctx.lineTo(16, -22); ctx.lineTo(19, 22); ctx.lineTo(-19, 22); ctx.closePath(); fillStroke(ctx, '#f4f0e6', '#a89a7a', 1.4);
  ctx.strokeStyle = '#a89a7a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(16, -16); ctx.stroke();
  text(ctx, 'しお', 0, 2, 10, '#3a7aa8', 900); text(ctx, '100g', 0, 14, 7, '#7a6a4a');
}
/* ---------- うく・しずむ もの ---------- */
function objDraw(ctx, inst, look) {
  const id = inst.instrumentId, O = OBJ[id], w = O.w / 2, h = O.h / 2;
  if (id === 'o_wood') { rr(ctx, -w, -h, O.w, O.h, 2); fillStroke(ctx, '#dcae6e', '#9a6a34', 1.2); ctx.strokeStyle = 'rgba(140,90,40,.5)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-w + 4, -3); ctx.quadraticCurveTo(0, -8, w - 4, -2); ctx.moveTo(-w + 4, 4); ctx.quadraticCurveTo(0, 0, w - 4, 5); ctx.stroke(); }
  else if (id === 'o_iron') { rr(ctx, -w, -h, O.w, O.h, 1.5); fillStroke(ctx, '#8d96a3', '#4d5663', 1.2); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w + 3, -h + 3, O.w - 6, 3); }
  else if (id === 'o_cap') { rr(ctx, -w, -h, O.w, O.h, 3); fillStroke(ctx, '#4fb0e8', '#2a7ab0', 1.2); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 0.8; for (let x = -w + 4; x < w; x += 3.5) { ctx.beginPath(); ctx.moveTo(x, -h + 2); ctx.lineTo(x, h - 2); ctx.stroke(); } }
  else if (id === 'o_stone') { ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0.1, 0, 7); fillStroke(ctx, '#a8a8b0', '#6a6a74', 1.2); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(5, 3, 5, 3, 0.3, 0, 7); ctx.fill(); }
  else if (id === 'o_ice') { rr(ctx, -w, -h, O.w, O.h, 4); fillStroke(ctx, 'rgba(225,245,255,.92)', '#8ac4e8', 1.2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-w + 4, -h + 6); ctx.lineTo(-w + 10, -h + 4); ctx.stroke(); }
  else if (id === 'o_egg') { ctx.beginPath(); ctx.ellipse(0, 1, w, h, 0, 0, 7); fillStroke(ctx, '#fff4e0', '#c8a878', 1.2); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-4, -6, 3, 5, 0.3, 0, 7); ctx.fill(); }
  else if (id === 'o_marble') { circle(ctx, 0, 0, 6); fillStroke(ctx, 'rgba(120,200,160,.85)', '#3a8a6a', 1); circle(ctx, -2, -2, 1.6); fillStroke(ctx, '#fff', null); }
  else if (id === 'o_clay') {
    if (inst.parameters.boat) { ctx.beginPath(); ctx.moveTo(-25, -HULL_H / 2); ctx.quadraticCurveTo(-22, HULL_H / 2, 0, HULL_H / 2); ctx.quadraticCurveTo(22, HULL_H / 2, 25, -HULL_H / 2); ctx.lineTo(20, -HULL_H / 2); ctx.quadraticCurveTo(18, HULL_H / 2 - 4, 0, HULL_H / 2 - 4); ctx.quadraticCurveTo(-18, HULL_H / 2 - 4, -20, -HULL_H / 2); ctx.closePath(); fillStroke(ctx, '#e0907a', '#a8584a', 1.2); }
    else { circle(ctx, 0, 0, 14); fillStroke(ctx, '#e0907a', '#a8584a', 1.2); circle(ctx, -5, -5, 3); fillStroke(ctx, 'rgba(255,255,255,.4)', null); }
  }
}

const box = (w, h, oy) => ({ type: 'box', w, h, oy });
const O = (id, name, desc, principle, adv) => ({ id, labId: 'water', category: 'object', name, shape: id === 'o_marble' ? { type: 'circle', r: 9 } : box(OBJ[id].w, OBJ[id].h), layer: 1, fixedRot: true, draw: objDraw, desc, principle, adv, thumbExt: id === 'o_marble' ? 1.35 : 1 });
export const INSTRUMENTS = [
  { id: 'tank', labId: 'water', category: 'container', name: 'すいそう', shape: box(232, 160, -80), thumbOy: -80, layer: -1, fixedRot: true, draw: tankDraw,
    desc: 'みず が はいった おおきな いれもの。もの を いれて みよう。', principle: 'みず より かるい もの は うき、おもい もの は しずむ よ。', adv: 'みず 2 L。しお を とかすと しおみず に なり、みず より おもく なる（密度が大きくなる）。' },
  { id: 'beaker', labId: 'water', category: 'container', name: 'ビーカー', shape: box(76, 96, -48), thumbOy: -48, layer: 0, fixedRot: true, draw: beakerDraw,
    params: [{ id: 'start', label: 'はじめ', options: [[0, 'みず'], [1, 'おゆ'], [2, 'こおり']], def: 0 }],
    desc: 'みず 50 mL が はいった ガラス の いれもの。あたためたり ひやしたり できる。', principle: 'みず は 0℃ で こおり、100℃ で わく よ。', adv: 'みず 50 mL（50 g）。こおる と かさ が やく 1.09 倍に なる。' },
  { id: 'heater', labId: 'water', category: 'heat', name: 'コンロ', shape: box(130, 22, -10), thumbOy: -10, layer: -1, fixedRot: true, draw: heaterDraw,
    desc: 'うえ に のせた ビーカー を あたためる。タップ で つける・けす。', principle: 'あたためる と おんど が あがる よ。', adv: 'のせた ビーカー に 熱を加える（見やすく はやめ に している）。' },
  { id: 'cold', labId: 'water', category: 'heat', name: 'つめたい いた', shape: box(92, 22, -10), thumbOy: -10, layer: -1, fixedRot: true, draw: coldDraw,
    desc: 'うえ に のせた ビーカー を ひやす（れいとうこ の ような いた）。', principle: 'ひやす と おんど が さがって、0℃ で こおる よ。', adv: '−15 ℃ まで冷やす。' },
  { id: 'scale', labId: 'water', category: 'tool', name: 'はかり', shape: box(92, 22, -10), thumbOy: -10, layer: -1, fixedRot: true, draw: scaleDraw,
    desc: 'のせた もの の おもさ を はかる。', principle: 'とけて みえなく なっても、おもさ は なくならない よ。', adv: 'ビーカー（100 g）＋みず（50 g）＋いれた もの の 質量を表示。' },
  { id: 'thermo', labId: 'water', category: 'tool', name: 'おんどけい', shape: box(20, 120, -4), layer: 1, fixedRot: true, draw: thermoDraw,
    desc: 'ビーカー に いれる と おんど が わかる。', principle: 'あかい えき が のびる ほど おんど が たかい よ。', adv: '−20〜100 ℃。' },
  { id: 'spoon_salt', labId: 'water', category: 'solute', name: 'しお の スプーン', shape: box(60, 28), layer: 2, fixedRot: true, draw: spoonDraw,
    desc: 'ビーカー の うえ で はなすと、しお が 1ぱい はいる。', principle: 'しお は みず に とけて みえなく なる よ。', adv: '1ぱい 6 g。みず 50 mL に とける のは やく 18 g（温度で あまり変わらない）。' },
  { id: 'spoon_alum', labId: 'water', category: 'solute', name: 'みょうばん の スプーン', shape: box(60, 28), layer: 2, fixedRot: true, draw: spoonDraw,
    desc: 'ビーカー の うえ で はなすと、みょうばん が 1ぱい はいる。', principle: 'みょうばん は おゆ に たくさん とける。ひやすと つぶ が でて くる よ。', adv: '1ぱい 5 g。みず 50 mL に 20℃ で 約 5.7 g、60℃ で 約 29 g とける。' },
  { id: 'bag_salt', labId: 'water', category: 'solute', name: 'しお の ふくろ', shape: box(40, 46), layer: 2, fixedRot: true, draw: bagDraw,
    desc: 'すいそう の うえ で はなすと、しお が 100 g はいる。', principle: 'しお を たくさん とかすと、もの が うきやすく なる よ。', adv: '100 g。2 L の みずに とかすと 密度が 約 35 kg/m³ 大きくなる。' },
  O('o_wood', 'き の ブロック', 'き で できた ブロック。', 'き は みず より かるい ので うく よ。', '密度 約 600 kg/m³（みず 1000）。'),
  O('o_iron', 'てつ の ブロック', 'てつ で できた ブロック。', 'てつ は みず より ずっと おもい ので しずむ よ。', '密度 約 7870 kg/m³。'),
  O('o_cap', 'ペットボトル の ふた', 'プラスチック の ふた。', 'みず より すこし かるい ので うく よ。', 'ポリプロピレン 約 900 kg/m³。'),
  O('o_stone', 'いし', 'ちいさな いし。', 'いし は みず より おもい ので しずむ よ。', '約 2600 kg/m³。'),
  O('o_ice', 'こおり', 'こおり の かたまり。', 'こおり は みず より すこし かるい ので うく よ。', '約 917 kg/m³。みず に うかぶ とき、9わり くらい が しずむ。'),
  O('o_egg', 'たまご', 'なま の たまご。', 'みず では しずむ けど、しおみず では うく よ。', '約 1080 kg/m³。しおみず（1080 より大きい）では うく。'),
  { ...O('o_clay', 'ねんど', 'まるめた ねんど。かたち を かえられる。', 'おなじ ねんど でも、ふね の かたち に すると うく よ。', '密度 約 1800 kg/m³・20.7 g。ふね に すると 50 mL の みず を おしのけられる ので、50 g まで うく（浮力＝おしのけた みず の 重さ）。'),
    params: [{ id: 'boat', label: 'かたち', options: [[0, 'まるい'], [1, 'ふね']], def: 0 }] },
  O('o_marble', 'ビーだま', 'ガラス の たま（5 g）。', 'ふね に のせると…？', '5 g。'),
];
export const INST = Object.fromEntries(INSTRUMENTS.map(d => [d.id, d]));
