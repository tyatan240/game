/* うちゅう の けんきゅうしつ の どうぐ（もけい 3つ）。いちど に つくえ に おける のは 1つ。かたち は mm。
   earth：きた から みた ちきゅう（まわす）／moon：ちきゅう と つき（つき を うごかす）／season：太陽 と ちきゅう（ちきゅう を うごかす） */
import { PLANETS, planetArt, satArt } from './more.js';
import { RAD, LON_JP, TILT, globeView, drawGlobe, drawMoon, drawSun } from './globe.js';

export const DESK = { w: 0.44, h: 0.30 };
export const TOP = Math.PI / 2, OBL = 33 * RAD;           // カメラ：まうえ・ななめ うえ
export const EARTH = { x: 0.172, y: 0.15, R: 76 };
export const MOON = { x: 0.158, y: 0.15, R: 32, orbit: 102, r: 17 };
export const SEASON = { x: 0.15, y: 0.15, R: 27, rx: 106, sun: 24 };
SEASON.ry = SEASON.rx * Math.sin(OBL);
const SUN_L = [-1, 0, 0];                                 // 太陽 は ひだり
const VT = globeView(TOP);
export const LON_BR = -50;

// ちきゅう の うえ に たつ いえ（むき は そと）
function house(ctx, R, ang, roof, wall, name, night) {
  ctx.save(); ctx.rotate(ang + Math.PI / 2); ctx.translate(0, -R);
  ctx.fillStyle = wall; ctx.strokeStyle = '#5a4a5a'; ctx.lineWidth = 1; ctx.fillRect(-8, -12, 16, 13); ctx.strokeRect(-8, -12, 16, 13);
  ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(0, -22); ctx.lineTo(11, -12); ctx.closePath(); ctx.fillStyle = roof; ctx.fill(); ctx.stroke();
  ctx.fillStyle = night ? '#ffe066' : '#8ad0f6'; ctx.fillRect(-4, -9, 8, 7); ctx.strokeRect(-4, -9, 8, 7); ctx.restore();
  const r = R - 17, x = Math.cos(ang) * r, y = Math.sin(ang) * r;
  ctx.font = '900 13px "M PLUS Rounded 1c",system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.strokeText(name, x, y); ctx.fillStyle = '#3a3060'; ctx.fillText(name, x, y);
}
function earthDraw(ctx, inst, look) {
  const h = inst.state.h ?? 12, R = EARTH.R, jp = 180 + (h - 12) * 15, a = -jp * RAD, b = -(jp + LON_BR - LON_JP) * RAD;
  drawGlobe(ctx, R, VT, jp - LON_JP, SUN_L);
  ctx.save(); ctx.shadowColor = 'transparent';
  house(ctx, R, b, '#5ab87a', '#fff6dc', 'ブラジル', Math.cos(b) > 0); house(ctx, R, a, '#ff6b6b', '#fff', 'にほん', Math.cos(a) > 0);
  if (!(look && look.thumb)) {   // まわる むき（はんとけい まわり）
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, R * .4, -20 * RAD, -150 * RAD, true); ctx.stroke();
    ctx.translate(Math.cos(-150 * RAD) * R * .4, Math.sin(-150 * RAD) * R * .4); ctx.rotate(-150 * RAD - Math.PI / 2); ctx.beginPath(); ctx.moveTo(-6, -4.5); ctx.lineTo(1, 0); ctx.lineTo(-6, 4.5); ctx.stroke();
  }
  ctx.restore();
}
function moonDraw(ctx, inst, look) {
  if (look && look.thumb) { ctx.scale(.5, .5); ctx.translate(-14, 6); drawGlobe(ctx, 22, VT, 40, SUN_L); ctx.translate(34, -24); }
  drawMoon(ctx, MOON.r, -1, 0, 0);
}
function seasonDraw(ctx, inst, look) {
  const tilt = inst.parameters.tilt === 0 ? 0 : TILT, V = globeView(OBL, tilt), an = (180 + (inst.state.l ?? 0) - 90) * RAD, sun = [-Math.cos(an), -Math.sin(an), 0];
  let R = SEASON.R;
  if (look && look.thumb) { ctx.translate(-14, 6); drawSun(ctx, 9); ctx.translate(26, -10); R = 13; }
  const p = V.pole(), ax = s => { ctx.beginPath(); ctx.moveTo(p.x * R * s, p.y * R * s); ctx.lineTo(p.x * R * 1.42 * s, p.y * R * 1.42 * s); ctx.strokeStyle = '#ff8fb0'; ctx.lineWidth = R * .11; ctx.lineCap = 'round'; ctx.stroke(); };
  ctx.save(); ctx.shadowColor = 'transparent'; ax(-1); const spin = V.noonSpin(sun, LON_JP); drawGlobe(ctx, R, V, spin, sun); ax(1);
  const j = V.at(LON_JP, 36, spin); if (j.d > 0) { ctx.beginPath(); ctx.arc(j.x * R, j.y * R, R * .1, 0, 7); ctx.fillStyle = '#ff4a5a'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = R * .04; ctx.stroke(); }
  ctx.restore();
}

// つくえ いっぱい の もけい（solar・jump・sat）：え は more.js の draw。ここ は パレット・ずかん よう の え だけ
const mini = f => (ctx, inst, look) => { if (look && look.thumb) { ctx.scale(8, 8); f(ctx); } };
const solarT = mini(ctx => { drawSun(ctx, 7); ctx.strokeStyle = '#a0a4d8'; ctx.lineWidth = .8; for (const r of [14, 23]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); } ctx.translate(12, 7); planetArt(ctx, PLANETS[2], 3.5); ctx.translate(-28, -23); planetArt(ctx, PLANETS[5], 5); });
const jumpT = mini(ctx => { ctx.translate(0, 12); drawMoon(ctx, 11, 0, 0, 1); ctx.strokeStyle = '#ff5fa0'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -32); ctx.moveTo(-6, -26); ctx.lineTo(0, -32); ctx.lineTo(6, -26); ctx.stroke(); });
const satT = mini(ctx => { ctx.save(); ctx.translate(-4, 9); planetArt(ctx, PLANETS[2], 13); ctx.restore(); ctx.translate(9, -13); ctx.rotate(.5); satArt(ctx); });
const BIG = { shape: { type: 'box', w: 440, h: 300 }, noSel: true };

const D = (id, category, name, r, draw, desc, principle, adv, o = {}) => ({ id, labId: 'space', category, name, shape: { type: 'circle', r }, fixedRot: true, solo: true, mass: 1, mat: 'plastic', poles: [], ports: [], draw, desc, principle, adv, ...o });
export const INST = {
  earth: D('earth', 'もけい', 'まわる ちきゅう', EARTH.R, earthDraw, 'きた の ほう から みた ちきゅう。ゆび で くるくる まわせる よ。', 'ちきゅう は 1にち に 1かい まわる。たいよう の ひかり が あたる ほう が ひる だよ。', '地球の自転（北極側から見て反時計回り、1日1回転）。もけいは春分・秋分のころ（地軸の傾きは入れていない）。大きさや距離は本当の比率ではない。', { thumbExt: 1.3 }),
  moon: D('moon', 'もけい', 'ちきゅう と つき', MOON.r + 4, moonDraw, 'つき を ゆび で うごかすと、ちきゅう の まわり を まわる よ。', 'つき は じぶん で ひかって いない。たいよう の ひかり が あたった ところ が ひかって みえる よ。', '月の公転（満ち欠けの周期は約29.5日）。月の公転面は約5°傾いているので、満月のたびに地球の影に入る（月食）わけではない。大きさや距離は本当の比率ではない。'),
  season: D('season', 'もけい', 'たいよう と ちきゅう', SEASON.R + 6, seasonDraw, 'ちきゅう を ゆび で うごかすと、たいよう の まわり を まわる よ。', 'ちきゅう は 1ねん かけて たいよう の まわり を 1しゅう する。', '地球の公転（1年）。地軸は公転面に垂直な向きから約23.4°傾いたまま回るので、太陽の高さと昼の長さが変わる。大きさや距離は本当の比率ではない。',
    { params: [{ id: 'tilt', label: 'ちきゅう の かたむき', options: [[1, 'あり'], [0, 'なし']], def: 1, adv: true }] }),
  solar: D('solar', 'もけい', 'たいようけい', 0, solarT, 'わくせい を タップ すると みぎ の まど に でる よ。ゆび で うごかす と、みんな いっしょ に まわる。', 'たいよう の まわり を、8つ の わくせい が まわって いる。', '太陽系の8惑星。公転周期の比と、右下の「大きさくらべ」（直径の比）は本当の値。左の図の惑星の大きさ・太陽からの距離は、見やすいように変えてある。', BIG),
  jump: D('jump', 'もけい', 'ほし で ジャンプ', 0, jumpT, 'タップ すると、もくせい・ちきゅう・つき で いっせい に ジャンプ する よ。', 'ほし が もの を ひっぱる ちから を「じゅうりょく」と いう。じゅうりょく が よわい ほど たかく とべる。', '同じ速さで跳んだときの高さ h＝v²÷2g。重力加速度は 木星 24.8・地球 9.8・月 1.62 m/s²（木星は雲の上あたりの値で、立てる地面はない）。', BIG),
  sat: D('sat', 'もけい', 'じんこうえいせい', 0, satT, 'はやさ を きめて「とばす」を タップ しよう。', 'ちきゅう は えいせい を いつも ひっぱって いる。ちょうど いい はやさ だ と、おちない で まわりつづける。', '地表近くで円軌道になる速さは約7.9km/秒（第一宇宙速度）、地球の重力をふり切る速さは約11.2km/秒（第二宇宙速度）。もけいは高い所から横向きに打ち出す「ニュートンの大砲」で、高さは大げさにしてある。', BIG),
};
