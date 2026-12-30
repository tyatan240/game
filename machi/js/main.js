// モコの まち：がめん・そうさ・つくる・まちの おみせ・じゅうにん
// core.js（クラシック）の S・save()・charSVG・ITEM・showPop・ACT を つかう（ほし と キャラ は おうちと きょうつう）
import '../../common/power.js';
import { CATS, PARTS, PART, SHOP_PARTS, LOOK, FAV, FAV_NAME } from './data/parts.js';
import { W, H, loadTown, saveTown, groundAt, sizeOf, occupancy, canPlace, canPaint, hasPart, History, inMap, openArea, CUSTOM_SIZES } from './town/town.js';
import { QUESTS, QUEST } from './data/quests.js';
import { MOBS, MOB, HW_COOLDOWN, HW_REWARD, newHomework, NOT_YET, mobEquip, hwFits, hwPage } from './data/mobs.js';
import { AREAS, AREA, scoreTown, areaOf } from './data/areas.js';
import { drawGround, drawObject, drawIcon } from './render/art.js';
import { People, charImage } from './town/people.js';

const $id = id => document.getElementById(id);
const TS = 48;                                   // zoom 1 の 1マス（CSS px）
const MSG = { out: 'そこには おけないよ', full: 'もう なにか あるよ', water: 'みずの うえには おけないよ', land: 'はしは みずの うえに おいてね', lock: 'まだ ひらいて いない とち だよ（おみせで かえるよ）' };

let town, hist, people;
const cam = { x: 20, y: 20, zoom: 1 };
const ui = { mode: 'view', cat: 'house', tool: null, pending: null, sel: null, moving: null, dirtyGround: true };
// tool: { kind:'part', id, r } / { kind:'select' }

/* ---------- ほし（おうちと きょうつう）---------- */
const owns = id => S.owned.includes(id);
const myChars = () => S.owned.filter(id => ITEM[id] && ITEM[id].cat === 'char');
const avatar = () => S.equip.char;
const lookFor = id => id === avatar() ? { ...S.equip } : { ...S.equip, ...(S.looks && S.looks[id] || {}), char: id };
function charHTML(id) { return charSVG(lookFor(id), 'happy'); }

/* ---------- ほぞん ---------- */
let saveT = 0;
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveNow, 300); }
function saveNow() { clearTimeout(saveT); if (!town) return; town.camera = { x: +cam.x.toFixed(2), y: +cam.y.toFixed(2), zoom: +cam.zoom.toFixed(3) }; saveTown(town); }
addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveNow(); });

/* ---------- おしらせ ---------- */
let toastT = 0;
function toast(m, ng) { const e = $id('toast'); e.textContent = m; e.className = 'ttoast' + (ng ? ' ng' : ''); e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 2200); }
function hint(m) { const e = $id('hint'); e.hidden = !m; if (m) e.textContent = m; }

/* ---------- えがく ---------- */
const cv = $id('cv'), g = cv.getContext('2d');
let vw = 1, vh = 1, dpr = 1;
function resize() { dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; clampCam(); }
addEventListener('resize', resize);
const T = () => TS * cam.zoom;
const toScreen = (x, y) => [(x - cam.x) * T() + vw / 2, (y - cam.y) * T() + vh / 2];
const toWorld = (sx, sy) => [(sx - vw / 2) / T() + cam.x, (sy - vh / 2) / T() + cam.y];
function clampCam() { cam.zoom = Math.min(2.4, Math.max(.45, cam.zoom)); cam.x = Math.min(W, Math.max(0, cam.x)); cam.y = Math.min(H, Math.max(0, cam.y)); }

// じめんは まとめて 1まいの え に しておく（かわった ときだけ かきなおす）
const GT = 32, gcv = document.createElement('canvas'); gcv.width = W * GT; gcv.height = H * GT;
function rebuildGround() {
  const gg = gcv.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const id = groundAt(town, x, y), same = (a, b) => inMap(a, b) && (groundAt(town, a, b) === id || (PART[id] && PART[id].road && PART[groundAt(town, a, b)] && PART[groundAt(town, a, b)].road));
    gg.save(); gg.translate(x * GT, y * GT); drawGround(gg, id, x, y, GT, { u: same(x, y - 1), d: same(x, y + 1), l: same(x - 1, y), r: same(x + 1, y) }); gg.restore();
  }
  ui.dirtyGround = false;
}

function draw(time) {
  if (ui.dirtyGround) rebuildGround();
  const t = T();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawLand(t, time);
  drawScenery(t);
  const [ox, oy] = toScreen(0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(gcv, ox, oy, W * t, H * t);
  g.strokeStyle = 'rgba(80,120,60,.5)'; g.lineWidth = 3; g.strokeRect(ox, oy, W * t, H * t);
  for (const a of AREAS) if (!town.unlockedAreas.includes(a.id) && !ADMIN()) drawLocked(a, t, time);
  if (ui.mode === 'build') { // ます目
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath();
    const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(vw, vh);
    for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(W, Math.ceil(x1)); x++) { const [sx] = toScreen(x, 0); g.moveTo(sx, Math.max(oy, 0)); g.lineTo(sx, Math.min(oy + H * t, vh)); }
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(H, Math.ceil(y1)); y++) { const [, sy] = toScreen(0, y); g.moveTo(Math.max(ox, 0), sy); g.lineTo(Math.min(ox + W * t, vw), sy); }
    g.stroke();
  }
  // もの と キャラを したから じゅんに
  const items = [];
  const [wx0, wy0] = toWorld(-2 * t, -3 * t), [wx1, wy1] = toWorld(vw + 2 * t, vh + 3 * t);
  for (const o of town.objects) {
    if (ui.moving && o.id === ui.moving.id) continue;
    const [w, h] = sizeOf(o); if (o.x + w < wx0 || o.x > wx1 || o.y + h < wy0 || o.y > wy1) continue;
    items.push({ y: o.y + h - .01, o });
  }
  for (const p of people.visible()) items.push({ y: p.y + .99, p });
  // ぼくじょうの ペット（ぼくじょうの すぐ あとに えがく。さくの なかの まえ・うしろは y の じゅん）
  { const ro = ranchOf(); if (ro && typeof S !== 'undefined' && S.pet) { const bottom = ro.y + sizeOf(ro)[1]; for (const pt of ranchOut()) { const r = rpets.get(pt.id); if (r) items.push({ y: bottom + (r.y - ro.y) / 100, rp: pt, r }); } } }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    if (it.o) {
      const [sx, sy] = toScreen(it.o.x, it.o.y);
      g.save(); g.translate(sx, sy); drawObject(g, it.o, t, time);
      if (ui.sel && ui.sel.id === it.o.id) { const [w, h] = sizeOf(it.o); g.strokeStyle = '#ff6fae'; g.lineWidth = 4; g.setLineDash([8, 6]); g.strokeRect(2, 2, w * t - 4, h * t - 4); g.setLineDash([]); }
      g.restore();
    } else if (it.rp) drawRanchPet(it.rp, it.r, t);
    else drawPerson(it.p, t);
  }
  // おうちの なまえふだ（すんでいる キャラの なまえ）
  for (const it of items) if (it.o) nameTag(it.o, t);
  // プレビュー
  const pv = ui.pending;
  if (pv) {
    const [sx, sy] = toScreen(pv.x, pv.y), [w, h] = sizeOf(pv);
    g.save(); g.translate(sx, sy);
    g.fillStyle = pv.ok ? 'rgba(120,230,140,.35)' : 'rgba(255,80,80,.38)'; g.fillRect(0, 0, w * t, h * t);
    g.strokeStyle = pv.ok ? '#fff' : '#ff4d4d'; g.lineWidth = 3; g.strokeRect(1, 1, w * t - 2, h * t - 2);
    g.globalAlpha = pv.ok ? .7 : .45; drawObject(g, pv, t, time); g.restore();
  }
  const asking = new Set([...activeQuestsCache.map(a => a.who), ...MOBS.filter(m => hwState(m).active).map(m => m.id)]);
  for (const p of people.visible()) { if (p.say) bubble(p, t); else if (asking.has(p.id)) mark(p, t, time); }
  if (ui.mode === 'view') drawKizuna(t, time);
}

// すんでいる ところ（ちずの へやの「ひっこし」で かわる）の けしき：まちの そとに その とちの ゆうめいな もの
const SCN = { id: null, items: [], name: '', imgs: new Map() };
function refreshHome() {
  let id = 'JP-25';
  try { const v = JSON.parse(localStorage.getItem(PKEY('moko-chizu-v1')) || 'null'); if (v && typeof v.home === 'string') id = v.home; } catch (e) { }
  if (SCN.id === id) return;
  SCN.id = id; SCN.items = []; SCN.name = '';
  try {
    if (typeof ART === 'undefined') return;
    if (/^JP-/.test(id)) { SCN.items = (PREF_INFO[id] || []).slice(); SCN.name = PREF[id] ? PREF[id].name : ''; }
    else { const c = COUNTRY[id]; SCN.items = [...(c ? [[c.art, c.good]] : []), ...(WORLD_INFO[id] || [])]; SCN.name = WORLD_NAME[id] || (c && c.name) || ''; }
    SCN.items = SCN.items.filter(a => ART[a[0]]);
  } catch (e) { SCN.items = []; }
}
const scImg = id => { let im = SCN.imgs.get(id); if (!im) { im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artSVG(id, 200)); SCN.imgs.set(id, im); } return im; };
// まちの そとの ばしょ（40×40 の まわり）
const SPOTS = [[3, -6], [11, -7.5], [19, -6], [27, -7.5], [35, -6], [46, 3], [47.5, 12], [46, 21], [47.5, 30], [46, 39], [37, 46], [29, 47.5], [21, 46], [13, 47.5], [5, 46], [-6, 37], [-7.5, 28], [-6, 19], [-7.5, 10], [-6, 1]];
// まちの そとの とち：すんでいる ところに あわせて じめんと かざり を かえる（まちの なかは かえない）
const LAND = {
  green: { base: '#8fcf6e' }, snow: { base: '#eef4fa' }, desert: { base: '#f0d48a' }, savanna: { base: '#e4cc72' },
  outback: { base: '#d8885a' }, sea: { base: '#6cc0ea' }, jungle: { base: '#5aa850' }, mountain: { base: '#8fcf6e' }, dry: { base: '#e2c890' },
  europe: { base: '#d6cdbf' },
};
const LAND_OF = { 'JP-01': 'snow', 'JP-47': 'sea', 'JP-19': 'mountain', 'JP-20': 'mountain', EGY: 'desert', SAU: 'desert', KEN: 'savanna', AUS: 'outback',
  RUS: 'snow', FIN: 'snow', CAN: 'snow', PHL: 'sea', THA: 'sea', BRA: 'jungle', IND: 'jungle', PER: 'mountain', CHE: 'mountain', NPL: 'mountain', MEX: 'dry',
  // ヨーロッパの まちなみ（いしだたみ）
  FRA: 'europe', ITA: 'europe', DEU: 'europe', GBR: 'europe', NLD: 'europe', ESP: 'europe', BEL: 'europe', AUT: 'europe', DNK: 'europe', GRC: 'europe', POL: 'europe', CZE: 'europe', PRT: 'europe', SWE: 'europe', HUN: 'europe', IRL: 'europe',
  NOR: 'snow', ISL: 'snow', UKR: 'green', TUR: 'dry', IRN: 'dry', ARE: 'desert', MNG: 'savanna', KHM: 'jungle', MYS: 'jungle', IDN: 'sea', VNM: 'jungle', LKA: 'jungle',
  TZA: 'savanna', MDG: 'savanna', GHA: 'jungle', ETH: 'savanna', CHL: 'mountain', ZAF: 'savanna', ARG: 'green', NZL: 'green' };
const landKind = () => LAND_OF[SCN.id] || 'green';
const h2 = (x, y) => { let v = ((x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995) >>> 0; v = Math.imul(v ^ (v >>> 15), 2246822507) >>> 0; return (v ^ (v >>> 13)) / 4294967296; };
function drawLand(t, time) {
  const k = landKind(), L = LAND[k];
  g.fillStyle = L.base; g.fillRect(0, 0, vw, vh);
  const [x0, y0] = toWorld(0, 0), [x1, y1] = toWorld(vw, vh), S2 = 2;   // 2マスごとに かざり
  if (k === 'sea') {   // まちの まわりに すなはま
    const [sx, sy] = toScreen(-1.6, -1.6); g.fillStyle = '#f4e2b0'; g.beginPath(); g.roundRect ? g.roundRect(sx, sy, (W + 3.2) * t, (H + 3.2) * t, t * 1.2) : g.rect(sx, sy, (W + 3.2) * t, (H + 3.2) * t); g.fill();
  }
  for (let gy = Math.floor(y0 / S2) * S2 - S2; gy <= y1 + S2; gy += S2) for (let gx = Math.floor(x0 / S2) * S2 - S2; gx <= x1 + S2; gx += S2) {
    if (gx > -2 && gx < W + 1 && gy > -2 && gy < H + 1) continue;   // まちの なかと すぐ そば は かかない
    const r = h2(gx, gy), r2 = h2(gy + 7, gx - 3);
    const [sx, sy] = toScreen(gx + .4 + r2 * 1.2, gy + .4 + r * 1.2);
    if (sx < -t * 3 || sy < -t * 3 || sx > vw + t * 3 || sy > vh + t * 3) continue;
    landDeco(k, sx, sy, t, r, r2, time);
  }
}
function landDeco(k, x, y, t, r, r2, time) {
  const tree = (c1, c2, s = 1) => { g.fillStyle = '#8a6a4a'; g.fillRect(x - t * .08 * s, y - t * .1, t * .16 * s, t * .4 * s); g.fillStyle = c1; g.beginPath(); g.arc(x, y - t * .35 * s, t * .42 * s, 0, 7); g.fill(); g.fillStyle = c2; g.beginPath(); g.arc(x - t * .12 * s, y - t * .45 * s, t * .16 * s, 0, 7); g.fill(); };
  const pine = (c, snow) => { g.fillStyle = '#7a5a3a'; g.fillRect(x - t * .07, y, t * .14, t * .25); g.fillStyle = c; g.beginPath(); g.moveTo(x, y - t * 1.1); g.lineTo(x + t * .45, y); g.lineTo(x - t * .45, y); g.closePath(); g.fill(); if (snow) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - t * 1.1); g.lineTo(x + t * .18, y - t * .66); g.lineTo(x - t * .18, y - t * .66); g.closePath(); g.fill(); } };
  const rock = c => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, t * .32, t * .2, 0, Math.PI, 0); g.fill(); };
  const cactus = () => { g.strokeStyle = '#4a9a4a'; g.lineCap = 'round'; g.lineWidth = t * .2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - t * .9); g.moveTo(x, y - t * .45); g.lineTo(x - t * .25, y - t * .45); g.lineTo(x - t * .25, y - t * .7); g.moveTo(x, y - t * .55); g.lineTo(x + t * .25, y - t * .55); g.lineTo(x + t * .25, y - t * .8); g.stroke(); };
  const grass = c => { g.strokeStyle = c; g.lineWidth = t * .06; g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(x + i * t * .1, y); g.lineTo(x + i * t * .16, y - t * .3); } g.stroke(); };
  const mtn = () => { g.fillStyle = '#7a9a7a'; g.beginPath(); g.moveTo(x - t * 1.3, y); g.lineTo(x, y - t * 1.6); g.lineTo(x + t * 1.3, y); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - t * 1.6); g.lineTo(x + t * .4, y - t * 1.1); g.lineTo(x - t * .4, y - t * 1.1); g.closePath(); g.fill(); };
  if (k === 'snow') { if (r < .45) pine('#3a7a5a', true); else if (r < .55) rock('#c8d0da'); else if (r < .8) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, t * .08, 0, 7); g.fill(); } }
  else if (k === 'desert') { if (r < .3) { g.strokeStyle = '#d8b060'; g.lineWidth = t * .08; g.beginPath(); g.arc(x, y + t * .6, t * .9, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } else if (r < .4) cactus(); else if (r < .5) rock('#c8a060'); }
  else if (k === 'savanna') { if (r < .18) { g.fillStyle = '#7a5a3a'; g.fillRect(x - t * .06, y - t * .7, t * .12, t * .7); g.fillStyle = '#7aa040'; g.beginPath(); g.ellipse(x, y - t * .8, t * .7, t * .2, 0, 0, 7); g.fill(); } else if (r < .6) grass('#b89a40'); }
  else if (k === 'outback') { if (r < .25) rock('#a85a3a'); else if (r < .45) { g.fillStyle = '#8a9a5a'; g.beginPath(); g.arc(x, y, t * .25, Math.PI, 0); g.fill(); } }
  else if (k === 'sea') { if (r < .35) { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = t * .07; const o = Math.sin(time / 900 + r * 9) * t * .15; g.beginPath(); g.moveTo(x - t * .3 + o, y); g.quadraticCurveTo(x + o, y - t * .18, x + t * .3 + o, y); g.stroke(); } }
  else if (k === 'jungle') { if (r < .55) tree(r2 < .5 ? '#2a7a3a' : '#3a8a2a', '#6ac060', 1.3); else if (r < .7) grass('#2a6a2a'); }
  else if (k === 'mountain') { if (r < .16) mtn(); else if (r < .4) tree('#5aa850', '#8ad070'); }
  else if (k === 'europe') {   // いしだたみ・いろとりどりの いえ・がいとう・うえきばち
    if (r < .26) {
      const w = t * 1.3, h = t * (1 + r2 * .5), fc = ['#f4d8b0', '#f0b8a8', '#c8dcf0', '#f8f0d8', '#d8e8c0', '#f6c8d8'][Math.floor(r2 * 6)], rc = r2 < .5 ? '#a84a3a' : '#4a5a7a';
      g.fillStyle = fc; g.fillRect(x - w / 2, y - h, w, h); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = t * .04; g.strokeRect(x - w / 2, y - h, w, h);
      g.fillStyle = rc; g.beginPath(); g.moveTo(x - w * .6, y - h); g.lineTo(x, y - h - t * .6); g.lineTo(x + w * .6, y - h); g.closePath(); g.fill();
      g.fillStyle = '#7ab0e0'; for (const [dx, dy] of [[-.3, .7], [.3, .7], [-.3, .35], [.3, .35]]) if (dy * t < h - t * .2) g.fillRect(x + dx * w - t * .1, y - h + dy * t - t * .12, t * .2, t * .24);
      g.fillStyle = '#8a5a3a'; g.fillRect(x - t * .13, y - t * .4, t * .26, t * .4);
    } else if (r < .34) { g.fillStyle = '#3a3a48'; g.fillRect(x - t * .04, y - t * 1, t * .08, t * 1); g.fillStyle = '#ffe080'; g.beginPath(); g.arc(x, y - t * 1.02, t * .13, 0, 7); g.fill(); }
    else if (r < .42) { g.fillStyle = '#c8784a'; g.fillRect(x - t * .2, y - t * .22, t * .4, t * .22); g.fillStyle = '#5aa850'; g.beginPath(); g.arc(x, y - t * .4, t * .25, 0, 7); g.fill(); }
    else { g.strokeStyle = 'rgba(120,108,96,.35)'; g.lineWidth = t * .04; for (let i = 0; i < 3; i++) { const ox = (i - 1) * t * .4, oy = (i % 2) * t * .3; g.strokeRect(x + ox - t * .17, y + oy - t * .12, t * .34, t * .24); } }
  }
  else if (k === 'dry') { if (r < .15) cactus(); else if (r < .35) rock('#b89a70'); else if (r < .5) grass('#a89a50'); }
  else { if (r < .22) tree('#5aa850', '#8ad070'); else if (r < .32) { g.fillStyle = ['#ff8ab0', '#ffd34f', '#fff'][Math.floor(r2 * 3)]; g.beginPath(); g.arc(x, y, t * .1, 0, 7); g.fill(); } }
}
function drawScenery(t) {
  if (!SCN.items.length) return;
  const s = 5.4 * t;
  SPOTS.forEach(([x, y], i) => {
    const [sx, sy] = toScreen(x, y); if (sx + s < 0 || sy + s < 0 || sx - s > vw || sy - s > vh) return;
    const it = SCN.items[i % SCN.items.length], im = scImg(it[0]); if (!im.complete || !im.naturalWidth) return;
    if (landKind() === 'sea') { g.fillStyle = '#f4e2b0'; g.beginPath(); g.ellipse(sx, sy + s * .38, s * .5, s * .2, 0, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(sx, sy + s * .42, s * .42, s * .12, 0, 0, 7); g.fill();
    g.drawImage(im, sx - s / 2, sy - s / 2, s, s);
  });
  if (SCN.name) {   // かんばん
    const [cx, cy] = toScreen(20, -2.3); if (cy < -40 || cy > vh + 40) return;
    const txt = `${SCN.name}に すんでいるよ（タップで かえる）`; g.font = `800 ${Math.max(12, t * .5)}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(txt).width + 24, h = Math.max(26, t * .9);
    g.fillStyle = '#a8784a'; g.fillRect(cx - t * .12, cy, t * .24, t * 1.2);
    g.fillStyle = '#fff8ec'; g.strokeStyle = '#a8784a'; g.lineWidth = 3; g.beginPath(); g.rect(cx - w / 2, cy - h / 2, w, h); g.fill(); g.stroke();
    g.fillStyle = '#6a4a2a'; g.fillText(txt, cx, cy);
  }
}
addEventListener('pageshow', refreshHome); addEventListener('focus', refreshHome);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshHome(); });
refreshHome();

// まちの そとを タップ：かんばん → すんでいる ところを かえる、ゆうめいな もの の え → せつめい
function tapOutside(wx, wy) {
  if (SCN.name && Math.abs(wx - 20) < 5 && Math.abs(wy + 2.3) < .9) { beep(880, .05); return homePickPop('jp'); }
  if (!SCN.items.length) return;
  const i = SPOTS.findIndex(([x, y]) => Math.hypot(wx - x, wy - y) < 2.8); if (i < 0) return;
  beep(880, .05); sceneryInfo(SCN.items[i % SCN.items.length]);
}
const KIND = { g: 'めいぶつ', p: 'ゆうめいな ばしょ', o: 'まつり・いきもの・ひと' };
const sayJa = t => { try { if (S.settings.sound === false || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .95; speechSynthesis.speak(u); } catch (e) { } };
function sceneryInfo(it) {
  const [art, name, k] = it, where = /^JP-/.test(SCN.id) ? `${SCN.name}の ${KIND[k] || 'ゆうめいな もの'}` : `${SCN.name}の ゆうめいな もの`;
  const d = typeof descOf === 'function' ? descOf(name) : '';
  sayJa(`${name}。${where}。${d}`);
  showPop(`<div class="scinfo">${artSVG(art, 150)}<h3>${name}</h3><p>${where}だよ</p>${d ? `<p class="scdesc">${d}</p>` : ''}
    <div class="btns"><button class="big gray" data-act="tsay" data-arg="${name}。${where}。${d}">🔊</button><button class="big" data-act="close">とじる</button></div>
    <p><a href="../chizu/index.html">🗾 ちずの へやで しらべる</a>　<button class="linkb" data-act="thome" data-arg="jp">🏠 すむ ところを かえる</button></p></div>`);
}
// すんでいる ところを かえる（ちずの へやの moko-chizu-v1 の home。localStorage と IndexedDB の あたらしい ほうに かく）
const canLive = id => !!((typeof PREF !== 'undefined' && PREF[id]) || (typeof WORLD_NAME !== 'undefined' && WORLD_NAME[id] && ((COUNTRY[id]) || (WORLD_INFO[id] && WORLD_INFO[id].length))));
function homePickPop(tab) {
  if (typeof PREFS === 'undefined') return;
  const btn = (id, nm) => `<button class="${id === SCN.id ? 'on' : ''}" data-act="thomeSet" data-arg="${id}">${nm}</button>`;
  const body = tab === 'w'
    ? CONTS.map(c => { const ids = Object.keys(WORLD_NAME).filter(id => canLive(id) && (COUNTRY[id] ? COUNTRY[id].cont === c.id : (WORLD_CONT[id] === c.id))); return ids.length ? `<div class="hsec"><b style="background:${c.col}">${c.name}</b>${ids.map(id => btn(id, WORLD_NAME[id])).join('')}</div>` : ''; }).join('')
    : REGIONS.map(r => `<div class="hsec"><b style="background:${r.col}">${r.name}</b>${PREFS.filter(p => p.region === r.id).map(p => btn(p.id, p.name)).join('')}</div>`).join('');
  showPop(`<h3>🏠 すむ ところを かえる</h3><div class="htabs"><button class="${tab !== 'w' ? 'on' : ''}" data-act="thome" data-arg="jp">🗾 にほん</button><button class="${tab === 'w' ? 'on' : ''}" data-act="thome" data-arg="w">🌏 せかい</button></div>
    <div class="hlist">${body}</div><p class="muted">まちの そとの けしきが かわるよ</p><div class="btns"><button class="big gray" data-act="close">やめる</button></div>`);
}
// くにの たいりく（ちずの へやの ちずデータ MAP_WORLD は よまない ので、ゆうめいな もの が ある くにだけ かく）
const WORLD_CONT = { MNG: 'as', NPL: 'as', TUR: 'as', IRN: 'as', ARE: 'as', KHM: 'as', MYS: 'as', IDN: 'as', VNM: 'as', TWN: 'as', LKA: 'as', ESP: 'eu', CHE: 'eu', AUT: 'eu', GRC: 'eu', NOR: 'eu', DNK: 'eu', BEL: 'eu', UKR: 'eu', ISL: 'eu', IRL: 'eu', TZA: 'af', MDG: 'af', GHA: 'af', ETH: 'af', ZAF: 'af', ARG: 'sa', CHL: 'sa', ...(window.WORLD_CONT2 || {}) };
const chizuDB = () => new Promise((ok, ng) => { try { const q = indexedDB.open('moko-chizu', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error); } catch (e) { ng(e); } });
async function setHomeTown(id) {
  if (!canLive(id)) return;
  let a = null, b = null;
  try { a = JSON.parse(localStorage.getItem(PKEY('moko-chizu-v1')) || 'null'); } catch (e) { }
  try { const db = await Promise.race([chizuDB(), new Promise((_, ng) => setTimeout(() => ng(), 1500))]); b = await new Promise(ok => { const r = db.transaction('kv').objectStore('kv').get(PKEY('moko-chizu-v1')); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); } catch (e) { }
  const v = (b && (!a || (b.t || 0) > (a.t || 0)) ? b : a) || { v: 1 };   // あたらしい ほうに ついか（ほかの きろくは そのまま）
  v.home = id; v.t = Date.now();
  try { localStorage.setItem(PKEY('moko-chizu-v1'), JSON.stringify(v)); } catch (e) { }
  try { const db = await chizuDB(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, PKEY('moko-chizu-v1')); } catch (e) { }
  refreshHome(); closePop(); sayJa(`${SCN.name}に ひっこしたよ`); toast(`🏠 ${SCN.name}に ひっこしたよ！`);
  const [x, y] = SPOTS[0]; cam.x = Math.max(0, Math.min(W, x)); cam.y = 0; clampCam();
}

// まだ ひらいて いない とち：くもで おおう
function drawLocked(a, t, time) {
  const [x0, y0] = toScreen(a.x0, a.y0), w = (a.x1 - a.x0 + 1) * t, h = (a.y1 - a.y0 + 1) * t;
  if (x0 > vw || y0 > vh || x0 + w < 0 || y0 + h < 0) return;
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.fillStyle = 'rgba(236,246,255,.86)'; g.fillRect(x0, y0, w, h);
  g.fillStyle = 'rgba(255,255,255,.9)';
  for (let y = a.y0; y <= a.y1; y += 3) for (let x = a.x0 + ((y / 3) % 2) * 1.5; x <= a.x1; x += 3) { const [sx, sy] = toScreen(x + .5, y + .8); g.beginPath(); g.arc(sx, sy, t * .55, 0, 7); g.arc(sx + t * .55, sy - t * .25, t * .5, 0, 7); g.arc(sx + t * 1.1, sy, t * .45, 0, 7); g.fill(); }
  const [cx, cy] = toScreen((a.x0 + a.x1 + 1) / 2, (a.y0 + a.y1 + 1) / 2);
  g.font = `800 ${Math.max(13, t * .34)}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const label = `🔒 ${a.name}`, sub = `⭐${a.price} で かえるよ（タップ）`, tw = Math.max(g.measureText(label).width, g.measureText(sub).width) + 28, bh = Math.max(56, t * 1.3);
  g.fillStyle = '#fff'; g.strokeStyle = '#c9dcef'; g.lineWidth = 3;
  g.beginPath(); { const x = cx - tw / 2, y = cy - bh / 2, r = 14; g.moveTo(x + r, y); g.arcTo(x + tw, y, x + tw, y + bh, r); g.arcTo(x + tw, y + bh, x, y + bh, r); g.arcTo(x, y + bh, x, y, r); g.arcTo(x, y, x + tw, y, r); g.closePath(); } g.fill(); g.stroke();
  g.fillStyle = '#5a7fa8'; g.fillText(label, cx, cy - bh * .2); g.fillStyle = '#9aaebf'; g.font = `800 ${Math.max(11, t * .26)}px "M PLUS Rounded 1c",sans-serif`; g.fillText(sub, cx, cy + bh * .22);
  g.restore();
}

// すんでいる キャラの なまえ（みじかく：「ハムスターの ポテ」→「ポテ」）。モコの おうちは おうちで えらんだ キャラ
const shortName = c => (ITEM[c] ? ITEM[c].name : '').split(/\s+/).pop();
function residentNames(o) {
  const p = PART[o.type]; if (!p) return [];
  if (o.type === 'moko_house') return liveIn(avatar()) ? [] : [shortName(avatar())]; // じぶんの いえが ある キャラは そちらに なまえ
  if (!p.home) return [];
  return (o.residents || []).filter(owns).slice(0, 2).map(shortName);
}
function nameTag(o, t) {
  const ns = residentNames(o); if (!ns.length || t < 14) return;
  const [w, h] = sizeOf(o), [cx, cy] = toScreen(o.x + w / 2, o.y + h);
  const label = ns.join('・'), fs = Math.max(10, Math.min(16, t * .3));
  g.font = `800 ${fs}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(label).width + fs * 1.2, bh = fs * 1.6, x = cx - tw / 2, y = cy + 2, r = bh / 2;
  g.fillStyle = 'rgba(255,255,255,.95)'; g.strokeStyle = '#f3a6c3'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + tw, y, x + tw, y + bh, r); g.arcTo(x + tw, y + bh, x, y + bh, r); g.arcTo(x, y + bh, x, y, r); g.arcTo(x, y, x + tw, y, r); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#d04f86'; g.fillText(label, cx, y + bh / 2 + 1);
}

/* ---------- ぼくじょう（おうちで そだてた ペットが くらす。docs/ranch-spec.md）---------- */
// ペットの データは おうちの S.pet（pet.js）。まちでは いる ばしょ（rpets）だけ もつ（ほぞん しない）
const ranchOf = () => town.objects.find(o => o.type === 'ranch');
const rpets = new Map(), petImgs = new Map();
function petImage(pt) {
  const key = [pt.id, pt.food, pt.form || '', loveOf(pt.id) >= 5 ? 'r' : '', pt.size || '', pt.art && PET_ART[pt.art] ? 'a' : ''].join(':');
  let im = petImgs.get(key); if (!im) { im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(petSVG(pt, 100).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); petImgs.set(key, im); }
  return im;
}
function goodImage(id) {
  let im = petImgs.get('good:' + id); if (!im) { im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(goodSVG(id, 100).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); petImgs.set('good:' + id, im); }
  return im;
}
const ranchBox = o => { const [w, h] = sizeOf(o); return { x0: o.x + .7, x1: o.x + w - .7, y0: o.y + 1.6, y1: o.y + h - .5 }; };
function updRanch(dt) {
  const o = ranchOf(); if (!o || typeof S === 'undefined' || !S.pet) return;
  const b = ranchBox(o), outs = ranchOut(), ids = new Set(outs.map(p => p.id)), rnd = (a, c) => a + Math.random() * (c - a);
  for (const id of [...rpets.keys()]) if (!ids.has(id)) rpets.delete(id);
  for (const pt of outs) {
    let r = rpets.get(pt.id);
    if (!r || r.ox !== o.x || r.oy !== o.y) { r = { x: rnd(b.x0, b.x1), y: rnd(b.y0, b.y1), wait: Math.random() * 2, face: 1, ox: o.x, oy: o.y, bob: 0 }; r.tx = r.x; r.ty = r.y; rpets.set(pt.id, r); }
    if (r.wait > 0) { r.wait -= dt; continue; }
    const dx = r.tx - r.x, dy = r.ty - r.y, d = Math.hypot(dx, dy);
    if (d < .05) { r.wait = 1 + Math.random() * 3; r.tx = rnd(b.x0, b.x1); r.ty = rnd(b.y0, b.y1); continue; }
    const k = Math.min(1, .7 * dt / d); r.x += dx * k; r.y += dy * k; r.bob += dt * 9; if (Math.abs(dx) > .01) r.face = dx > 0 ? 1 : -1;
  }
}
function drawRanchPet(pt, r, t) {
  const im = petImage(pt); if (!im.complete || !im.naturalWidth) return;
  const [sx, sy] = toScreen(r.x, r.y), s = t * 1.05, hop = r.wait > 0 ? 0 : Math.abs(Math.sin(r.bob)) * t * .07;
  g.save(); g.translate(sx, sy - hop); if (r.face < 0) g.scale(-1, 1); g.drawImage(im, -s / 2, -s * .95, s, s); g.restore();
  if (goodState(pt) === 'ready') { // とれるよ の ふきだし
    const gi = goodImage(PET_KINDS[pt.kind].good), bs = t * .5, by = sy - s - bs * .3 + Math.sin(performance.now() / 300) * t * .04;
    g.fillStyle = '#fff'; g.strokeStyle = '#ffb0c8'; g.lineWidth = 2; g.beginPath(); g.arc(sx, by, bs * .62, 0, Math.PI * 2); g.fill(); g.stroke();
    if (gi.complete && gi.naturalWidth) g.drawImage(gi, sx - bs / 2, by - bs / 2, bs, bs);
  }
  if (t < 16 || !pt.name) return;
  const fs = Math.max(9, Math.min(13, t * .24)); g.font = `800 ${fs}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(pt.name).width + fs, bh = fs * 1.5; g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.roundRect ? g.roundRect(sx - tw / 2, sy + 2, tw, bh, bh / 2) : g.rect(sx - tw / 2, sy + 2, tw, bh); g.fill();
  g.fillStyle = '#7a5a3a'; g.fillText(pt.name, sx, sy + 2 + bh / 2 + 1);
}
function ranchPetAt(wx, wy) {
  if (typeof S === 'undefined' || !S.pet) return null;
  let best = null, bd = .7;
  for (const pt of ranchOut()) { const r = rpets.get(pt.id); if (!r) continue; const d = Math.hypot(r.x - wx, (r.y - .45) - wy); if (d < bd) { bd = d; best = pt; } }
  return best;
}
// こやを タップ：ペットの いちらん（タップで カード）・とれた もの・こうかん
// こうかん：まちの かざり（part）は つくるで おけるように なる、おへやの かぐ（item）は おうちの もちものへ
// はじめて ぼくじょうを おくと、おうちに ぼくじょうの たまご（うし・ひつじ・にわとり）が とどく
function ranchGift() {
  const p = S.pet; if (!p || p.ranchEgg) return;
  const kind = ['cow', 'sheep', 'hen'][Math.floor(Math.random() * 3)];
  p.ranchEgg = true; p.started = true; p.eggs.push({ kind, warm: 0, last: '', at: Date.now() }); save();
  setTimeout(() => showPop(`<div class="pet-pop"><h3>ぼくじょうが できたよ！</h3>${eggSVG({ kind, warm: 0 }, 110)}<p>おうちに ぼくじょうの たまごが とどいたよ。<br>べんきょうした 日 ${EGG_DAYS}日で かえるよ。なにが うまれるかな？</p><div class="btns"><button class="big" data-act="close">たのしみ！</button></div></div>`), 400);
}
const RANCH_TRADE = [
  { id: 'haystack', part: true, good: 'milk', n: 2 },
  { id: 'pinwheel', part: true, good: 'wool', n: 2 },
  { id: 'flowerfence', part: true, good: 'egg', n: 2 },
  { id: 'milkstand', part: true, good: 'milk', n: 5 },
  { id: 'u_milk', good: 'milk', n: 3 },
  { id: 'u_sheepcush', good: 'wool', n: 4 },
  { id: 'u_egglamp', good: 'egg', n: 4 },
];
const tradeOwned = r => r.part ? town.unlockedParts.includes(r.id) : S.owned.includes(r.id);
function openRanch(tab, full) {
  const p = S.pet, gd = p.goods || { milk: 0, wool: 0, egg: 0 };
  const outs = ranchOut(), rest = p.pets.filter(x => !outs.includes(x)).reverse(), many = p.pets.length > RANCH_MAX || Array.isArray(p.out);
  const farm = p.pets.some(pt => (PET_KINDS[pt.kind] || {}).farm);
  const goods = `<div class="rgoods">${Object.entries(RANCH_GOODS).map(([k, G]) => `<button class="rgood" data-act="petSay" data-arg="${G.en}">${goodSVG(k, 40)}<b>${gd[k] || 0}</b><small>${G.en} 🔊</small></button>`).join('')}</div>`;
  if (tab === 'trade') {
    return showPop(`<h3>🔁 こうかん</h3>${goods}
      <div class="tshop"><div class="items">${RANCH_TRADE.map(r => { const own = tradeOwned(r), G = RANCH_GOODS[r.good], name = r.part ? PART[r.id].name : ITEM[r.id].name, img = r.part ? `<img alt="" src="${iconURL(r.id)}">` : `<span class="rthumb">${thumb(ITEM[r.id])}</span>`;
        return `<button class="item ${own ? 'own' : ''}" data-act="rtrade" data-arg="${r.id}" ${own || (gd[r.good] || 0) < r.n ? 'disabled' : ''}>${img}<div class="n">${name}<small>${r.part ? '（まち）' : '（おへや）'}</small></div><div class="p">${own ? '✔ もってる' : `${G.icon}${G.name} ×${r.n}`}</div></button>`; }).join('')}</div></div>
      <div class="btns"><button class="big gray" data-act="tranch">もどる</button></div>`);
  }
  const cell = pt => { const out = outs.includes(pt); return `<div class="rcell"><button data-act="petOpen" data-arg="${pt.id}">${petSVG(pt, 70)}<b>${petEsc(pt.name)}</b><small>${stageOf(pt).name}・♥${loveOf(pt.id)}${goodState(pt) === 'ready' ? `・${RANCH_GOODS[PET_KINDS[pt.kind].good].icon}` : ''}${homePet() === pt && p.home ? '・おへや' : ''}</small></button>${many ? `<button class="rout ${out ? '' : 'in'}" data-act="rout" data-arg="${pt.id}">${out ? '🏠 こやへ' : '🌿 そとへ'}</button>` : ''}</div>`; };
  showPop(`<h3>🐾 ぼくじょう</h3>${p.pets.length ? `<p class="muted" style="margin:0 0 6px">おうちで そだてた ペットが くらしているよ。タップで なでたり ごはんを あげたり できるよ</p>
    ${many ? `<h4 class="rh ${full ? 'full' : ''}">🌿 そとに いる こ ${outs.length}/${RANCH_MAX}${full ? '<br><small>いっぱいだよ。さきに だれかを こやに いれてね</small>' : ''}</h4>` : ''}<div class="pet-dex">${outs.map(cell).join('')}</div>
    ${rest.length ? `<h4 class="rh">🏠 こやで おやすみ ${rest.length}ひき</h4><div class="pet-dex">${rest.map(cell).join('')}</div>` : ''}`
    : `<p>まだ ペットが いないよ。<br>おうちの たまごを あたためて かえすと、ここで くらすよ！</p>`}
    <div class="muted" style="margin-top:6px">🍙 ごはん ${p.stock}こ（もんだいを とくと もらえるよ）</div>
    <div style="margin-top:8px;font-weight:800">とれた もの</div>${goods}
    ${farm ? '' : '<p class="muted" style="margin:4px 0 0">うし・ひつじ・にわとりを そだてると、ミルク・けいと・たまごが とれるよ（あたらしい たまごから うまれるよ）</p>'}
    <div class="btns"><button class="big gray" data-act="close">とじる</button><button class="big" data-act="tranch" data-arg="trade">🔁 こうかん</button></div>`);
}
function ranchTrade(id) {
  const r = RANCH_TRADE.find(x => x.id === id), p = S.pet; if (!r || tradeOwned(r)) return openRanch('trade');
  p.goods = p.goods || { milk: 0, wool: 0, egg: 0 }; if ((p.goods[r.good] || 0) < r.n) return openRanch('trade');
  p.goods[r.good] -= r.n;
  if (r.part) { town.unlockedParts.push(r.id); saveNow(); } else grantItem(r.id);
  save(); beep(523); setTimeout(() => beep(659), 90); setTimeout(() => beep(784), 180);
  const name = r.part ? PART[r.id].name : ITEM[r.id].name;
  showPop(`${r.part ? `<img class="bigprev" alt="" src="${iconURL(r.id)}">` : `<div style="width:130px;margin:0 auto">${thumb(ITEM[r.id])}</div>`}<h3>${name}を もらったよ！</h3><div>${r.part ? '「つくる」で まちに おけるよ' : 'おうちの「きせかえ」の かぐで おけるよ'}</div>
    <div class="btns"><button class="big" data-act="tranch" data-arg="trade">もどる</button></div>`);
}
Object.assign(ACT, { tranch: a => openRanch(a), rout: id => { const ok = ranchToggle(id), sc = () => document.querySelector('#ov .pop'), y = (sc() || {}).scrollTop || 0; beep(ok ? 660 : 300, .06); openRanch('', !ok); if (sc()) sc().style.animation = 'none'; if (ok && sc()) sc().scrollTop = y; }, rtrade: id => ranchTrade(id) });

let activeQuestsCache = [];
function mark(p, t, time) {
  const [sx, sy] = toScreen(p.x + .5, p.y + .85 - 1.35), r = Math.max(10, t * .2), bob = Math.sin(time / 250) * r * .2;
  g.fillStyle = '#ff6fae'; g.beginPath(); g.arc(sx, sy + bob, r, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#fff'; g.font = `800 ${r * 1.4}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('！', sx, sy + bob + 1);
}
function drawPerson(p, t) {
  const img = charImage(p.mob ? mobEquip(p.id) : lookFor(p.id)); if (!img.complete || !img.naturalWidth) return;
  const [sx, sy] = toScreen(p.x + .5, p.y + .85), h = t * 1.25, w = h * 200 / 240;
  const hop = p.state === 'walk' ? Math.abs(Math.sin(p.bob)) * t * .08 : 0;
  g.fillStyle = 'rgba(40,70,40,.2)'; g.beginPath(); g.ellipse(sx, sy, w * .3, t * .08, 0, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(sx, sy - hop); if (p.face < 0) g.scale(-1, 1); g.drawImage(img, -w / 2, -h, w, h); g.restore();
}
function bubble(p, t) {
  const [sx, sy] = toScreen(p.x + .5, p.y + .85 - 1.3);
  g.font = `800 ${Math.max(12, t * .28)}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(p.say).width + 20, bh = Math.max(26, t * .52);
  g.fillStyle = '#fff'; g.strokeStyle = '#f3b8cc'; g.lineWidth = 2;
  g.beginPath(); { const x = sx - tw / 2, y = sy - bh, r = bh / 2; g.moveTo(x + r, y); g.arcTo(x + tw, y, x + tw, y + bh, r); g.arcTo(x + tw, y + bh, x, y + bh, r); g.arcTo(x, y + bh, x, y, r); g.arcTo(x, y, x + tw, y, r); g.closePath(); } g.fill(); g.stroke();
  g.beginPath(); g.moveTo(sx - 6, sy - 1); g.lineTo(sx, sy + 8); g.lineTo(sx + 6, sy - 1); g.fill();
  g.fillStyle = '#5a4646'; g.fillText(p.say, sx, sy - bh / 2);
}

/* ---------- モコの キズナ（docs/kizuna-spec.md）：むらさきの ハート・ばったり ---------- */
// キズナトークの ばしょ：spot の もの（なければ モコの おうちの うえ）。1びょうごとに しらべる
let kzMk = [], kzMkT = 0;
function kzSpot(spot) {
  const mh = town.objects.find(o => o.type === 'moko_house'), near = l => l.sort((a, b) => Math.hypot(a.x - mh.x, a.y - mh.y) - Math.hypot(b.x - mh.x, b.y - mh.y))[0];
  if (!mh) return null;
  if (spot === 'water') { const c = near(Object.keys(town.ground).filter(k => town.ground[k] === 'water').map(k => { const [x, y] = k.split(',').map(Number); return { x, y }; }).filter(c => { const a = areaOf(c.x, c.y); return !a || town.unlockedAreas.includes(a.id); })); return c ? { x: c.x + .5, y: c.y + .2 } : null; }
  const o = spot === 'shop' ? town.objects.find(o => o.type === 'town_shop') : spot === 'bench' ? near(town.objects.filter(o => o.type === 'bench')) : spot === 'tree' ? near(town.objects.filter(o => PART[o.type] && PART[o.type].cat === 'nature' && PART[o.type].fav === 'forest')) : null;
  return o ? { x: o.x + sizeOf(o)[0] / 2, y: o.y - (spot === 'shop' ? 1.3 : 1) } : null;
}
function kzMarks() {
  const now = performance.now(); if (kzMkT && now - kzMkT < 1000) return kzMk;
  kzMkT = now; const mh = town.objects.find(o => o.type === 'moko_house');
  // ハートどうしが かさならない ように、あいている ところまで よこ → うえに ずらす（みられる ものから さきに）
  const put = [], OFF = [0, -1.1, 1.1, -2.2, 2.2, -3.3, 3.3];
  const mn = kzMystNext(), ms = mn && mn.ready ? [{ t: { id: mn.m.id, spot: 'home' }, open: true }] : [];   // なぞの つづきは モコの おうちの うえ
  kzMk = !mh ? [] : [...ms, ...kzNextTalks().sort((a, b) => b.open - a.open)].map(({ t, open }) => {
    const at = kzSpot(t.spot) || { x: mh.x + sizeOf(mh)[0] / 2, y: mh.y - 1.6 }; let x = at.x, y = at.y;
    for (let n = 0; n < 70; n++) { x = at.x + OFF[n % 7]; y = at.y - 1.1 * Math.floor(n / 7); if (put.every(q => Math.hypot(q.x - x, q.y - y) >= 1.05)) break; }
    const m = { t, open, x, y }; put.push(m); return m;
  });
  const b = $id('kbadge'), n = kzMk.filter(m => m.open).length; if (b) { b.hidden = !n && !!S.kizuna.last; b.textContent = n || '!'; }
  return kzMk;
}
function kzHeart(sx, sy, r, fill) { g.beginPath(); g.moveTo(sx, sy + r); g.bezierCurveTo(sx - r * 1.7, sy - r * .1, sx - r * .9, sy - r * 1.3, sx, sy - r * .4); g.bezierCurveTo(sx + r * .9, sy - r * 1.3, sx + r * 1.7, sy - r * .1, sx, sy + r); g.fillStyle = fill; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
// ちかくで であった ふたり（きょう まだ おしゃべり して いない）
function kzMeets() {
  const v = people.visible(), out = [], used = new Set();
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { const a = v[i], b = v[j]; if (used.has(a.id) || used.has(b.id) || a.say || b.say || Math.hypot(a.x - b.x, a.y - b.y) > 1.6 || !kzCanDo(a.id, b.id, 'talk')) continue; used.add(a.id); used.add(b.id); out.push({ a, b, x: (a.x + b.x) / 2 + .5, y: Math.min(a.y, b.y) - 1.1 }); }
  return out;
}
function drawKizuna(t, time) {
  for (const m of kzMarks()) {
    const [sx, sy] = toScreen(m.x, m.y), r = Math.max(12, t * .3) * (m.open ? 1 + Math.sin(time / 260) * .1 : .8);
    if (m.open) { g.fillStyle = 'rgba(255,240,255,.8)'; g.beginPath(); g.arc(sx, sy, r * 1.9, 0, 7); g.fill(); }
    g.save(); g.globalAlpha = m.open ? 1 : .55; kzHeart(sx, sy, r, m.open ? '#a45cf0' : '#c9b2e6'); g.restore();
  }
  for (const m of kzMeets()) {
    const [sx, sy] = toScreen(m.x, m.y), r = Math.max(12, t * .28);
    g.fillStyle = '#fff'; g.strokeStyle = '#f3b8cc'; g.lineWidth = 2; g.beginPath(); g.ellipse(sx, sy, r * 1.5, r, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ff8fb1'; for (const d of [-1, 0, 1]) { g.beginPath(); g.arc(sx + d * r * .65, sy + Math.sin(time / 200 + d) * r * .15, r * .2, 0, 7); g.fill(); }
  }
}
// ハート・ふきだしを タップ したか
function tapKizuna(wx, wy) {
  const [px, py] = toScreen(wx, wy), hit = (m, r) => { const [sx, sy] = toScreen(m.x, m.y); return Math.hypot(px - sx, py - sy) < r; }, R = Math.max(22, T() * .45);
  const h = kzMarks().find(m => hit(m, R)); if (h) { beep(880, .05); if (h.open) kzTalkOpen(h.t.id); else kzTalkInfo(h.t.id); return true; }
  const m = kzMeets().find(m => hit(m, R)); if (!m) return false;
  for (const [p, k] of [[m.a, 'meet'], [m.b, 'meet']]) { p.say = KZ_CH[p.id][k]; p.sayT = 4; if (p.state === 'walk') { p.state = 'idle'; p.path = null; } p.wait = 4; }
  const res = kizAdd(m.a.id, m.b.id, 'talk'); beep(784, .06); toast(`${KZ_CH[m.a.id].n} と ${KZ_CH[m.b.id].n}　なかよし ＋${res.add}`);
  if (res.lv1 > res.lv0 || res.cards.length) setTimeout(() => { if ($id('ov').classList.contains('hide')) kzResult(res); }, 1800);
  return true;
}
// 「いっしょに しゅくだい」の もんだいを つくる（view.js から よばれる）
window.kzMakeHw = subj => { const m = MOBS.find(m => m.subj === subj), h = m && newHomework(subj); return h ? { key: h.key, label: h.label, url: `${hwPage(m, h.key)}#hw=kizuna|${h.key}` } : null; };
// ふたりの おねがい：まちに ある かず・つくる がめんへ
window.kzTown = k => k === 'water' ? Object.values(town.ground).filter(g => g === 'water').length : town.objects.filter(o => { const p = PART[o.type]; return p && (k === 'bench' ? o.type === 'bench' : k === 'tree' ? p.fav === 'forest' && p.cat === 'nature' : p.fav === 'flower' && p.walk); }).length;
window.kzGoBuild = () => setMode('build');
window.kzRefresh = () => { kzMkT = 0; kzGift(); };
// なぞが とけたら：ぎんいろの ポスト と、まちに すむ ド・ロボー
const mobIds = () => [...MOBS.map(m => m.id), ...(kzFin() ? ['mob_robo'] : [])];
function kzGift() {
  if (!kzFin() || !town || !people) return;
  if (!town.unlockedParts.includes('post_silver')) { town.unlockedParts.push('post_silver'); saveNow(); }
  if (!people.list.some(p => p.id === 'mob_robo')) people.sync(town, avatar(), mobIds());
}
function openRobo() { showPop(`${charSVG(mobEquip('mob_robo'), 'happy', 'hop')}<h3>ド・ロボー</h3><div style="font-weight:800;font-size:17px">「${KZ_ROBO[(Math.random() * KZ_ROBO.length) | 0]}」</div><div class="btns"><button class="big gray" data-act="close">とじる</button><button class="big sub" data-act="kzMyst">🔎 ノート</button></div>`); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  people.update(dt); updRanch(dt);
  draw(now);
}

/* ---------- タップした ところ ---------- */
// たてものは やねの ところ（うえに はみだした ところ）を タップしても えらべる
function objectAt(wx, wy) {
  const cx = Math.floor(wx), cy = Math.floor(wy);
  let best = null;
  for (const o of town.objects) {
    const [w, h] = sizeOf(o), p = PART[o.type], tall = p && (p.home || p.fixed || /school|cafe|tree|lamp|swing|slide/.test(o.type)) ? 1 : 0;
    if (cx >= o.x && cx < o.x + w && wy >= o.y - tall && cy < o.y + h) if (!best || o.y + h > best.y + sizeOf(best)[1]) best = o;
  }
  return best;
}

/* ---------- つくる ---------- */
function anchorFor(type, r, cx, cy, size) { const o = { type, r, x: 0, y: 0, size }, [w, h] = sizeOf(o); return { x: cx - Math.floor((w - 1) / 2), y: cy - (h - 1) }; }
const tplOf = tl => tl && tl.tpl ? town.templates.find(x => x.id === tl.tpl) : null;
function setPending(p) {
  ui.pending = p;
  renderAct();
}
function placePending() {
  const pv = ui.pending; if (!pv) return;
  if (!pv.ok) { toast(MSG[pv.reason] || MSG.out, true); return; }
  hist.push();
  if (ui.moving) {
    const o = town.objects.find(o => o.id === ui.moving.id); if (o) { o.x = pv.x; o.y = pv.y; o.r = pv.r; }
    ui.moving = null; ui.sel = o || null; ui.tool = { kind: 'select' };
    toast('うごかしたよ！');
  } else {
    if (PART[pv.type].one && town.objects.some(x => x.type === pv.type)) { toast(`${PART[pv.type].name}は 1つ だけ おけるよ`, true); return; }
    const p = PART[pv.type], o = { id: 'o' + town.seq++, type: pv.type, x: pv.x, y: pv.y, r: pv.r };
    if (p.home) { o.look = JSON.parse(JSON.stringify(pv.look || p.look || {})); o.residents = []; if (p.custom) o.size = pv.size || [...p.size]; }
    town.objects.push(o);
    pop();
    if (o.type === 'ranch') ranchGift();
  }
  ui.pending = null; changed(); renderAct(); renderBuild();
}
function changed() { people.changed(town); checkLevel(); questBadge(); saveSoon(); refreshUndo(); }

/* ---------- じゅうにんの おねがい（フェーズ4）---------- */
// おわって いない おねがいを じゅんばんに 3つ。たのむ ひと は じゅうにん（いなければ モコ）
function activeQuests() {
  const who = [avatar(), ...town.objects.flatMap(o => o.residents || [])].filter(owns);
  return QUESTS.filter(q => !town.quests.done.includes(q.id)).slice(0, 3).map((q, i) => {
    const [have, need] = q.check(town, PART);
    return { q, have: Math.min(have, need), need, ok: have >= need, who: who[(QUESTS.indexOf(q) + 1) % who.length] || avatar() };
  });
}
function questBadge() { activeQuestsCache = activeQuests(); const n = activeQuestsCache.filter(a => a.ok).length; const b = $id('qbadge'); if (b) { b.hidden = !n; b.textContent = n; } }
function openQuests() {
  const list = activeQuests(), done = town.quests.done.length;
  const kq = kzReqList().filter(x => x.can && x.st.ok).length;
  showPop(`<h3>💌 じゅうにんの おねがい</h3><button class="big sub" data-act="kzReq">💜 ふたりの おねがい${kq ? `（${kq}つ かなえられるよ！）` : ''}</button>
  <div class="quests">${list.map(a => `<div class="quest ${a.ok ? 'ok' : ''}"><div class="qwho">${charHTML(a.who)}</div><div class="qbody"><b>${ITEM[a.who].name}</b><div class="qtext">「${a.q.text}」</div>
   <div class="qbar"><i style="width:${a.have / a.need * 100}%"></i></div><div class="qrow"><span>${a.have} / ${a.need}</span><span class="qrew"><img alt="" src="${iconURL(a.q.reward)}">${PART[a.q.reward].name}</span></div>
   ${a.ok ? `<button class="big" data-act="tclaim" data-arg="${a.q.id}">🎁 できた！ うけとる</button>` : ''}</div></div>`).join('') || '<p>ぜんぶの おねがいを かなえたよ！ ありがとう！</p>'}</div>
  <h3 style="font-size:18px;margin-top:14px">📒 しゅくだいの おてつだい</h3>
  <div class="quests">${MOBS.map(m => { const h = hwState(m); return `<div class="quest ${h.active ? '' : 'ok'}"><div class="qwho">${charSVG(mobEquip(m.id), 'happy')}</div><div class="qbody"><b>${m.name}</b>（${m.sname}）
   <div class="qtext">${h.active ? `「しゅくだいを てつだって！」<br><small>${h.active.label}</small>` : h.cool ? `ありがとう！ また あとで たのむね<br><small>あと ${h.cool}ぷん</small>` : `<small>${NOT_YET[m.subj] || ''}</small>`}</div>
   ${h.active ? `<a class="big" href="${hwLink(m, h.active)}" style="text-decoration:none;text-align:center;display:block">✏️ てつだう</a>` : ''}</div></div>`; }).join('')}</div>
  <p class="muted" style="margin:6px 0 0">かなえた おねがい：${done} / ${QUESTS.length}</p>
  <div class="btns"><button class="big gray" data-act="close">とじる</button></div>`);
  wide();
}
/* ---------- モブじゅうにんの しゅくだい ---------- */
// かなえてから 1じかん たつと、あたらしい しゅくだい（もんだい・レベルは ランダム）
function hwState(m) {
  const now = Date.now(); let st = town.mobs[m.id];
  if (!st || (st.doneAt && now - st.doneAt >= HW_COOLDOWN) || (!st.doneAt && !hwFits(m.subj, st.key))) {   // がくねん に あわない しゅくだい は つくりなおす
    const h = newHomework(m.subj); if (!h) return {};
    st = town.mobs[m.id] = { key: h.key, label: h.label, at: now }; saveSoon();
  }
  if (st.doneAt) return { cool: Math.max(1, Math.ceil((st.doneAt + HW_COOLDOWN - now) / 60000)) };
  return { active: st };
}
const hwLink = (m, st) => `${hwPage(m, st.key)}#hw=${m.id}|${st.key}`;
function openHomework(m) {
  const h = hwState(m); setTimeout(() => popAdd(`<button class="linkb" data-act="kzProf" data-arg="${m.id}">📖 ${m.name}の プロフィール</button>`), 0);
  showPop(`${charSVG(mobEquip(m.id), h.active ? 'normal' : 'happy', 'hop')}<h3>${m.name}</h3>
  ${h.active ? `<div style="font-weight:800;font-size:17px">「${m.sname}の しゅくだいを てつだって！」</div><div class="muted" style="margin:6px 0">${h.active.label}</div><div>おわったら まちに もどってきてね。おれいに ⭐${HW_REWARD}</div>
   <div class="btns"><button class="big gray" data-act="close">あとで</button><a class="big" href="${hwLink(m, h.active)}" style="text-decoration:none;text-align:center">✏️ てつだう</a></div>`
    : h.cool ? `<div>この まえは ありがとう！<br>また あとで たのむね（あと ${h.cool}ぷん）</div><div class="btns"><button class="big" data-act="close">うん！</button></div>`
      : `<div>${NOT_YET[m.subj] || 'いまは だいじょうぶ！'}</div><div class="btns"><button class="big" data-act="close">うん！</button></div>`}`);
}
// しゅくだいが おわっていたら おれい（おうちの データ S.hw に おわった じこくが はいる）
function hwCheck() {
  for (const m of MOBS) {
    const st = town.mobs[m.id];
    if (!st || st.doneAt || !(S.hw && S.hw[m.id] > st.at)) continue;
    st.doneAt = Date.now(); S.points += HW_REWARD; const kz = kizAdd(avatar(), m.id, 'mob'); save(); saveNow(); updPts();
    if ($id('ov').classList.contains('hide')) {
      beep(523); setTimeout(() => beep(659), 90); setTimeout(() => beep(784), 180);
      showPop(`<div class="srlabel">📒 しゅくだい おわったよ！</div>${charSVG(mobEquip(m.id), 'happy', 'hop')}<h3>${m.name}</h3><div>「てつだって くれて ありがとう！」</div><div class="stars" style="margin:8px 0">⭐＋${HW_REWARD}</div>${kzGainLine(kz)}<div class="muted">1じかん たったら また たのむね</div><div class="btns"><button class="big" data-act="close">どういたしまして！</button></div>`);
    }
  }
  kzHwCheck();   // いっしょに しゅくだい（キズナ）
}

function claimQuest(id) {
  const q = QUEST[id]; if (!q || town.quests.done.includes(id)) return;
  const [have, need] = q.check(town, PART); if (have < need) return openQuests();
  town.quests.done.push(id); if (!town.unlockedParts.includes(q.reward)) town.unlockedParts.push(q.reward); saveNow();
  beep(523); setTimeout(() => beep(659), 90); setTimeout(() => beep(784), 180); setTimeout(() => beep(1047, .15), 280);
  showPop(`<div class="srlabel">🎁 おねがい かなえたよ！</div><img class="bigprev" alt="" src="${iconURL(q.reward)}"><h3>${PART[q.reward].name}</h3><div>ありがとう！ おれいに これを どうぞ。<br>「つくる」で おけるよ（おみせには ない とくべつな もの）</div>
  <div class="btns"><button class="big gray" data-act="tquests">おねがいへ</button><button class="big" data-act="tuse" data-arg="${q.reward}">つくる</button></div>`);
  questBadge(); if (ui.mode === 'build') renderBuild();
}
Object.assign(ACT, { tclaim: id => claimQuest(id), tquests: () => openQuests() });
Object.assign(ACT, { thome: tab => homePickPop(tab), thomeSet: id => setHomeTown(id), tsay: t => sayJa(t) });

/* ---------- まちレベル・あたらしい とち ---------- */
function levelInfo() { return scoreTown(town, PART); }
function showLevel() {
  const L = levelInfo(), nx = AREAS.find(a => a.price && !town.unlockedAreas.includes(a.id));
  $id('lv').textContent = 'Lv' + town.townLevel;
  const pr = L.next == null ? 1 : Math.max(0, Math.min(1, (L.score - L.prev) / (L.next - L.prev)));
  $id('lvbar').style.width = (pr * 100) + '%';
  return { L, nx };
}
// レベルが あがったら とちを ひらく（いちど ひらいた とちは とじない）
function checkLevel(quiet) {
  const L = levelInfo();
  if (L.lv > town.townLevel) {
    const before = town.townLevel; town.townLevel = L.lv;
    if (!quiet) levelUp(before, L.lv);
    saveSoon();
  }
  showLevel();
}
function levelUp(from, to, opened = []) {
  beep(523); setTimeout(() => beep(659), 100); setTimeout(() => beep(784), 200); setTimeout(() => beep(1047, .15), 320);
  showPop(`<div class="srlabel">🎉 まち レベル アップ！</div><h3>Lv${from} → Lv${to}</h3>
  ${opened.length ? `<div>あたらしい とちが ひらいたよ！</div><div style="font-size:20px;font-weight:800;margin:6px 0">${opened.map(a => a.icon + ' ' + a.name).join('<br>')}</div>` : '<div>まちが すてきに なってきたね！</div>'}
  <div class="btns">${opened.length ? `<button class="big" data-act="tgoarea" data-arg="${opened[0].id}">みに いく</button>` : '<button class="big" data-act="close">やったー！</button>'}</div>`);
}
function openLevel() {
  const { L, nx } = showLevel();
  const rows = Object.entries(L.parts).map(([k, v]) => `<tr><td>${k}</td><td style="text-align:right">${v}</td></tr>`).join('');
  showPop(`<h3>🏙️ まち レベル ${town.townLevel}</h3>
  <div>まちの すてきポイント：<b>${L.score}</b>${L.next != null ? `　つぎの レベルまで あと <b>${Math.max(0, L.next - L.score)}</b>` : ''}</div>
  <table style="margin:8px auto;font-weight:800;font-size:14px;border-spacing:12px 2px">${rows}</table>
  <div class="muted" style="margin:0">いろんな しゅるいを おいたり、なかまを すませたり、こうえんを つくると あがるよ</div>
  ${nx ? `<div style="margin-top:8px;font-weight:800">あたらしい とちは おみせで ⭐を つかって かえるよ</div>` : '<div style="margin-top:8px;font-weight:800">ぜんぶの とちが ひらいたよ！</div>'}
  <div class="btns"><button class="big gray" data-act="close">とじる</button>${nx ? '<button class="big" data-act="tshopcat" data-arg="land">🗺️ とちを みる</button>' : ''}</div>`);
}
function paintAt(cx, cy) {
  const id = ui.tool.id;
  if (PART[id].paint) { // かべ：なぞった マスに 1こずつ おく
    const o = { type: id, x: cx, y: cy, r: 0 }; if (!canPlace(town, o).ok) return false;
    town.objects.push({ id: 'o' + town.seq++, ...o }); return true;
  }
  if (!canPaint(town, cx, cy, id)) return false;
  if (id === 'grass') delete town.ground[cx + ',' + cy]; else town.ground[cx + ',' + cy] = id;
  ui.dirtyGround = true; return true;
}

let ac = null;
function beep(f, d = .07, type = 'sine', v = .14) { try { if (S.settings && S.settings.sound === false) return; ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), gg = ac.createGain(); o.type = type; o.frequency.value = f; gg.gain.setValueAtTime(v, ac.currentTime); gg.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d + .05); o.connect(gg).connect(ac.destination); o.start(); o.stop(ac.currentTime + d + .06); } catch { } }
const pop = () => { beep(520); setTimeout(() => beep(780), 60); };

function tapBuild(wx, wy) {
  const cx = Math.floor(wx), cy = Math.floor(wy), tl = ui.tool;
  if (!tl) return;
  if (tl.kind === 'part' && (PART[tl.id].layer === 'ground' || PART[tl.id].paint)) return; // ぬる・かべ は pointer で
  if (tl.kind === 'part' || ui.moving) {
    const type = ui.moving ? ui.moving.type : tl.id, r = ui.moving ? (ui.pending ? ui.pending.r : ui.moving.r) : (tl.r || 0), tp = !ui.moving && tplOf(tl);
    const size = ui.moving ? ui.moving.size : tp ? tp.size : undefined, look = ui.moving ? ui.moving.look : tp ? tp.look : undefined;
    const a = anchorFor(type, r, cx, cy, size), o = { type, r, ...a, size, look };
    const c = canPlace(town, o, ui.moving && ui.moving.id);
    if (ui.pending && ui.pending.x === a.x && ui.pending.y === a.y && c.ok) { placePending(); return; }
    setPending({ ...o, ok: c.ok, reason: c.reason });
    if (!c.ok) { toast(MSG[c.reason] || MSG.out, true); beep(200, .08, 'square', .05); } else beep(700, .03);
    return;
  }
  if (tl.kind === 'select') { ui.sel = objectAt(wx, wy); beep(660, .03); renderAct(); }
}

function tapView(wx, wy) {
  if (wx < 0 || wy < 0 || wx >= W || wy >= H) return tapOutside(wx, wy);   // まちの そと：かんばん・ゆうめいな もの
  if (tapKizuna(wx, wy)) return; // キズナトークの ハート・ばったり
  const rp = ranchOf() && ranchPetAt(wx, wy);
  if (rp) { beep(880, .05); return petOpen(rp.id); } // ペットの カード（pet.js：なでる・ごはん・おへやに つれていく）
  const p = people.at(wx, wy);
  if (p && p.id === 'mob_robo') { beep(880, .05); return openRobo(); }
  if (p && p.mob) { beep(880, .05); return openHomework(MOB[p.id]); }
  if (p) { const aq = activeQuestsCache.find(a => a.who === p.id); if (aq && Math.random() < .6) { p.say = aq.ok ? 'できたね！ おねがいを みて！' : aq.q.text; p.sayT = 3.5; } else people.talk(p); beep(880, .05); return; }
  const o = objectAt(wx, wy);
  if (!o) { const a = areaOf(Math.floor(wx), Math.floor(wy)); if (a && !town.unlockedAreas.includes(a.id) && !ADMIN()) { beep(660, .03); landInfo(a.id); } return; }
  if (o.type === 'town_shop') return openShop();
  if (o.type === 'moko_house') return openMokoHouse(o);
  if (o.type === 'ranch') return openRanch(o);
  if (PART[o.type] && PART[o.type].home) return openResidents(o);
}

/* ---------- ゆび・マウス ---------- */
function setupInput() {
  const pts = new Map(); let st = null, pinch = null, painting = false;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const mid = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const paintMode = () => ui.mode === 'build' && ui.tool && ui.tool.kind === 'part' && (PART[ui.tool.id].layer === 'ground' || PART[ui.tool.id].paint);
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      st = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, multi: false };
      if (paintMode()) { painting = true; hist.push(); const [wx, wy] = toWorld(e.clientX, e.clientY); if (paintAt(Math.floor(wx), Math.floor(wy))) beep(600, .02, 'sine', .06); }
    } else if (pts.size === 2) { if (st) st.multi = true; if (painting) { painting = false; } pinch = { d: dist(), m: mid() }; }
  });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1 && st && !st.multi) {
      if (!st.moved && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 8) st.moved = true;
      if (painting) { const [wx, wy] = toWorld(e.clientX, e.clientY); if (paintAt(Math.floor(wx), Math.floor(wy))) beep(600, .02, 'sine', .05); }
      else if (st.moved) { cam.x -= (e.clientX - st.lx) / T(); cam.y -= (e.clientY - st.ly) / T(); clampCam(); }
      st.lx = e.clientX; st.ly = e.clientY;
    } else if (pts.size === 2 && pinch) {
      const d = dist(), m = mid();
      const [bx, by] = toWorld(m.x, m.y);
      if (pinch.d > 0) cam.zoom *= d / pinch.d; clampCam();
      const [ax, ay] = toWorld(m.x, m.y); cam.x += bx - ax; cam.y += by - ay;
      cam.x -= (m.x - pinch.m.x) / T(); cam.y -= (m.y - pinch.m.y) / T(); clampCam();
      pinch = { d, m };
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 0) {
      if (painting) { painting = false; if (hist.undo.length && hist.undo[hist.undo.length - 1] === hist.snap()) hist.undo.pop(); else changed(); }
      else if (st && !st.moved && !st.multi && e.type === 'pointerup') { const [wx, wy] = toWorld(e.clientX, e.clientY); ui.mode === 'build' ? tapBuild(wx, wy) : tapView(wx, wy); }
      else saveSoon();
      st = null; pinch = null;
    } else if (pts.size === 1) { pinch = null; const [p] = pts.values(); st = { x: p.x, y: p.y, lx: p.x, ly: p.y, moved: true, multi: true }; }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const [bx, by] = toWorld(e.clientX, e.clientY); cam.zoom *= Math.exp(-e.deltaY * .0015); clampCam(); const [ax, ay] = toWorld(e.clientX, e.clientY); cam.x += bx - ax; cam.y += by - ay; clampCam(); saveSoon(); }, { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());
}

/* ---------- つくる パネル ---------- */
const iconCache = new Map();
function iconURL(id, look) {
  const k = id + JSON.stringify(look || ''); if (iconCache.has(k)) return iconCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 116; drawIcon(c, id, look);
  const u = c.toDataURL(); iconCache.set(k, u); return u;
}
const BUILD_CATS = CATS.filter(c => c.id !== 'look');
function renderBuild() {
  $id('bcats').innerHTML = BUILD_CATS.map(c => `<button class="${c.id === ui.cat ? 'on' : ''}" data-c="${c.id}">${c.icon} ${c.name}</button>`).join('');
  const list = PARTS.filter(p => p.cat === ui.cat && !p.fixed && hasPart(town, p.id));
  const tpls = ui.cat === 'house' ? town.templates.filter(x => hasPart(town, x.type)) : [];
  $id('bparts').innerHTML = tpls.map(x => `<button class="pt tpl ${ui.tool && ui.tool.tpl === x.id ? 'on' : ''}" data-tpl="${x.id}"><img alt="" src="${iconURL(x.type, { ...x.look, size: x.size })}">⭐ おきにいり<i class="x" data-deltpl="${x.id}">×</i></button>`).join('') + list.map(p => `<button class="pt ${ui.tool && ui.tool.kind === 'part' && !ui.tool.tpl && ui.tool.id === p.id ? 'on' : ''}" data-p="${p.id}"><img alt="" src="${iconURL(p.id)}">${p.name}</button>`).join('')
    + `<button class="pt more" data-shop="${ui.cat}"><span>🛍️</span>おみせで<br>ふやす</button>`;
  $id('tSel').classList.toggle('on', !!ui.tool && ui.tool.kind === 'select');
  refreshUndo();
}
function refreshUndo() { if (!hist) return; $id('tUndo').disabled = !hist.undo.length; $id('tRedo').disabled = !hist.redo.length; }
function chooseTool(tl) {
  ui.tool = tl; ui.pending = null; ui.sel = null; ui.moving = null;
  if (tl && tl.kind === 'part') hint(PART[tl.id].layer === 'ground' ? 'ゆびで なぞって ぬろう（ふたゆびで うごかす）' : PART[tl.id].paint ? 'ゆびで なぞって かべを つくろう（ふたゆびで うごかす）' : 'おきたい ところを タップ → もういちど タップで おく');
  else if (tl && tl.kind === 'select') hint('うごかしたい もの・けしたい ものを タップ');
  else hint('');
  renderBuild(); renderAct();
}
function setMode(m) {
  ui.mode = m; ui.pending = null; ui.sel = null; ui.moving = null;
  $id('build').hidden = m !== 'build'; $id('tnav').hidden = m === 'build';
  if (m === 'build') { if (!ui.tool) ui.tool = { kind: 'part', id: 'house_basic', r: 0 }; chooseTool(ui.tool); }
  else { hint(''); renderAct(); }
}

// えらんだ もの・プレビュー の ボタン
function renderAct() {
  const a = $id('act'), b = [];
  if (ui.mode === 'build' && ui.pending) {
    const p = PART[ui.pending.type];
    if (p.rotate) b.push(`<button data-a="rot">🔄 まわす</button>`);
    b.push(`<button data-a="cancel">やめる</button>`);
    b.push(`<button class="go" data-a="place" ${ui.pending.ok ? '' : 'disabled'}>✓ ${ui.moving ? 'ここへ うごかす' : 'ここに おく'}</button>`);
  } else if (ui.mode === 'build' && ui.moving) {
    b.push(`<button data-a="cancel">やめる</button>`);
    hint('どこへ うごかす？ タップしてね');
  } else if (ui.mode === 'build' && ui.sel) {
    const p = PART[ui.sel.type];
    b.push(`<button data-a="move">✋ うごかす</button>`);
    if (p.rotate) b.push(`<button data-a="rotsel">🔄 まわす</button>`);
    if ((p.home && !p.bed) || ui.sel.type === 'moko_house') b.push(`<button data-a="looks">🎨 みため</button>`);
    if (p.home) b.push(`<button data-a="res">🐾 すむひと</button>`);
    if (!p.fixed) b.push(`<button class="del" data-a="del">🗑 けす</button>`);
  }
  a.innerHTML = b.join(''); a.hidden = !b.length;
  const panel = ui.mode === 'build' ? $id('build') : $id('tnav');
  a.style.bottom = (panel.offsetHeight + 12) + 'px';
}
function setupButtons() {
  $id('bBuild').onclick = () => { beep(660, .03); setMode('build'); };
  $id('tDone').onclick = () => { beep(660, .03); setMode('view'); saveNow(); };
  $id('tSel').onclick = () => chooseTool({ kind: 'select' });
  $id('tUndo').onclick = () => { if (hist.back()) { ui.dirtyGround = true; ui.sel = null; ui.pending = null; ui.moving = null; changed(); renderAct(); beep(500, .04); } };
  $id('tRedo').onclick = () => { if (hist.fwd()) { ui.dirtyGround = true; ui.sel = null; ui.pending = null; ui.moving = null; changed(); renderAct(); beep(560, .04); } };
  $id('bcats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; ui.cat = b.dataset.c; beep(660, .03); renderBuild(); });
  $id('bparts').addEventListener('click', e => {
    const s = e.target.closest('[data-shop]'); if (s) return openShop(s.dataset.shop);
    const d = e.target.closest('[data-deltpl]'); if (d) { town.templates = town.templates.filter(x => x.id !== d.dataset.deltpl); if (ui.tool && ui.tool.tpl === d.dataset.deltpl) ui.tool = null; saveSoon(); renderBuild(); toast('おきにいりから はずしたよ'); return; }
    const tb = e.target.closest('[data-tpl]'); if (tb) { const x = town.templates.find(y => y.id === tb.dataset.tpl); if (x) { beep(660, .03); chooseTool({ kind: 'part', id: x.type, r: 0, tpl: x.id }); } return; }
    const b = e.target.closest('[data-p]'); if (!b) return; beep(660, .03); chooseTool({ kind: 'part', id: b.dataset.p, r: 0 });
  });
  $id('act').addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const k = b.dataset.a;
    if (k === 'place') placePending();
    else if (k === 'cancel') { ui.pending = null; if (ui.moving) { ui.sel = town.objects.find(o => o.id === ui.moving.id) || null; ui.moving = null; hint(''); } renderAct(); }
    else if (k === 'rot') { const pv = ui.pending, r = (pv.r + 1) % 2, a = { type: pv.type, r, x: pv.x, y: pv.y }, c = canPlace(town, a, ui.moving && ui.moving.id); setPending({ ...a, ok: c.ok, reason: c.reason }); if (ui.tool && ui.tool.kind === 'part') ui.tool.r = r; }
    else if (k === 'move') { ui.moving = { ...ui.sel }; ui.sel = null; renderAct(); }
    else if (k === 'rotsel') { const o = ui.sel, n = { ...o, r: (o.r + 1) % 2 }; if (canPlace(town, n, o.id).ok) { hist.push(); o.r = n.r; changed(); } else toast('まわすと はみだすよ', true); }
    else if (k === 'del') { hist.push(); town.objects = town.objects.filter(o => o !== ui.sel); ui.sel = null; changed(); renderAct(); beep(300, .08, 'triangle'); toast('けしたよ（もどす で もどせるよ）'); }
    else if (k === 'looks') openLooks(ui.sel);
    else if (k === 'res') openResidents(ui.sel);
    beep(660, .03);
  });
  $id('bShop').onclick = () => openShop();
  $id('bFriends').onclick = () => openFriends();
  $id('bQuest').onclick = () => openQuests();
  $id('lvchip').onclick = () => openLevel();
}

/* ---------- まちの おみせ（おへやの おみせとは べつ）---------- */
let shopCat = 'house';
function wide() { const p = document.querySelector('#ov .pop'); if (p) p.style.maxWidth = '560px'; }
function openShop(cat) {
  if (cat && (cat === 'land' || CATS.some(c => c.id === cat))) shopCat = cat;
  if (shopCat === 'land') return openLandShop();
  const list = SHOP_PARTS.filter(p => p.cat === shopCat && p.price > 0).sort((a, b) => a.price - b.price);
  showPop(`<h3>🛍️ まちの おみせ</h3><div style="font-weight:800;color:#e0719a">⭐ ${S.points}</div>
  ${shopTabs(shopCat)}
  <div class="tshop"><div class="items">${list.map(p => { const own = hasPart(town, p.id); return `<button class="item ${own ? 'own' : ''}" data-act="tpart" data-arg="${p.id}"><img alt="" src="${iconURL(p.id)}"><div class="n">${p.name}</div><div class="p">${own ? '✔ つかえる' : '⭐' + p.price}</div></button>`; }).join('') || '<p class="muted">この カテゴリは ぜんぶ つかえるよ</p>'}</div></div>
  <p class="muted" style="margin:6px 0 0">かうと なんこでも おけるよ</p>
  <div class="btns"><button class="big gray" data-act="close">とじる</button></div>`);
  wide();
}
/* ---------- とち（⭐で かう） ---------- */
const LANDS = () => AREAS.filter(a => a.price);
const LAND_COL = { forest: '#3f9a52', river: '#4fa8e0', beach: '#f2c46b', meadow: '#f58fb8' };
// とちの ばしょを しめす ちいさな ちず（SVG）
function landMap(id, px = 64) {
  const r = a => `<rect x="${a.x0}" y="${a.y0}" width="${a.x1 - a.x0 + 1}" height="${a.y1 - a.y0 + 1}" fill="${a.id === id ? LAND_COL[a.id] || '#ff8fb1' : town.unlockedAreas.includes(a.id) ? '#bfe3a5' : '#e3e7ee'}" stroke="#fff" stroke-width="1"/>`;
  return `<svg width="${px}" height="${px}" viewBox="-1 -1 42 42" style="display:block;margin:4px auto"><rect x="-1" y="-1" width="42" height="42" rx="4" fill="#fff"/>${AREAS.map(r).join('')}</svg>`;
}
const shopTabs = cur => tabs([...CATS.map(c => [c.id, c.icon + ' ' + c.name]), ['land', '🗺️ とち']], cur, 'tshopcat');
function openLandShop() {
  showPop(`<h3>🛍️ まちの おみせ</h3><div style="font-weight:800;color:#e0719a">⭐ ${S.points}</div>
  ${shopTabs('land')}
  <div class="tshop"><div class="items">${LANDS().map(a => { const own = town.unlockedAreas.includes(a.id); return `<button class="item ${own ? 'own' : ''}" data-act="tland" data-arg="${a.id}">${landMap(a.id)}<div class="n">${a.name}</div><div class="p">${own ? '✔ ひらいた' : '⭐' + a.price}</div></button>`; }).join('')}</div></div>
  <p class="muted" style="margin:6px 0 0">かうと まちが ひろがるよ</p>
  <div class="btns"><button class="big gray" data-act="close">とじる</button></div>`);
  wide();
}
function landInfo(id) {
  const a = AREA[id]; if (!a || !a.price) return;
  const own = town.unlockedAreas.includes(id), need = a.price - S.points;
  showPop(`${landMap(id, 96)}<h3>${a.name}</h3>
  ${own ? '<div>✔ もう ひらいて いるよ</div>' : need > 0 ? `<div>⭐${a.price}　<b style="color:#c63d46">あと ⭐${need}</b></div><div class="muted">おべんきょうで あつめよう！</div>` : `<div>⭐${a.price} で この とちを かう？</div>`}
  <div class="btns"><button class="big gray" data-act="tshopcat" data-arg="land">もどる</button>${own ? `<button class="big" data-act="tgoarea" data-arg="${id}">みに いく</button>` : need <= 0 ? `<button class="big" data-act="tbuyland" data-arg="${id}">かう！</button>` : ''}</div>`);
}
function buyLand(id) {
  const a = AREA[id];
  if (!a || !a.price || town.unlockedAreas.includes(id) || S.points < a.price) return landInfo(id);
  if (!openArea(town, id)) return landInfo(id);
  people.changed(town); ui.dirtyGround = true; saveNow();
  S.points -= a.price; save();
  beep(523); setTimeout(() => beep(659), 100); setTimeout(() => beep(784), 200); setTimeout(() => beep(1047, .15), 320);
  showPop(`<div class="srlabel">🎉 あたらしい とち！</div>${landMap(id, 96)}<h3>${a.name}</h3><div>まちが ひろく なったよ！</div>
  <div class="btns"><button class="big" data-act="tgoarea" data-arg="${id}">みに いく</button></div>`);
  showLevel(); if (ui.mode === 'build') renderBuild();
}
function partInfo(id) {
  const p = PART[id], own = hasPart(town, id), need = p.price - S.points;
  showPop(`<img class="bigprev" alt="" src="${iconURL(id)}"><h3>${p.name}</h3>
  ${own ? '<div>✔ もう つかえるよ</div>' : need > 0 ? `<div>⭐${p.price}　<b style="color:#c63d46">あと ⭐${need}</b></div><div class="muted">おべんきょうで あつめよう！</div>` : `<div>⭐${p.price} で かう？</div>`}
  <div class="btns"><button class="big gray" data-act="tshop">もどる</button>${!own && need <= 0 ? `<button class="big" data-act="tbuy" data-arg="${id}">かう！</button>` : own && p.cat !== 'look' ? `<button class="big" data-act="tuse" data-arg="${id}">つくる</button>` : ''}</div>`);
}
// かう：さきに パーツを つかえる ように して まちを ほぞん → それから ⭐を へらして ほぞん
// （とちゅうで とまっても「⭐だけ へって つかえない」には ならない）
function buy(id) {
  const p = PART[id];
  if (!p || p.fixed || hasPart(town, id) || S.points < p.price) return partInfo(id);
  town.unlockedParts.push(id); saveNow();
  S.points -= p.price; save();
  beep(523); setTimeout(() => beep(659), 90); setTimeout(() => beep(784), 180);
  showPop(`<img class="bigprev" alt="" src="${iconURL(id)}"><h3>つかえる ように なったよ！</h3><div>${p.name}${p.cat === 'look' ? '：おうちを えらんで「みため」で かえられるよ' : p.one ? '：「つくる」で 1つ おけるよ。おうちで そだてた ペットが ここで くらすよ！' : '：「つくる」で なんこでも おけるよ'}</div>
  <div class="btns"><button class="big gray" data-act="tshop">おみせに もどる</button>${p.cat !== 'look' ? `<button class="big" data-act="tuse" data-arg="${id}">つくる</button>` : ''}</div>`);
  if (ui.mode === 'build') renderBuild();
}
Object.assign(ACT, {
  tgoarea: id => { closePop(); const a = AREA[id]; if (a) { cam.x = (a.x0 + a.x1 + 1) / 2; cam.y = (a.y0 + a.y1 + 1) / 2; clampCam(); saveSoon(); } },
  close: () => { closePop(); beep(600, .03); }, // とじる・まちに いる・おわり（core.js には ない ので ここで きめる）
  tshopcat: c => { shopCat = c; openShop(); },
  tshop: () => openShop(),
  tpart: id => { beep(660, .03); partInfo(id); },
  tbuy: id => buy(id),
  tland: id => { beep(660, .03); landInfo(id); },
  tbuyland: id => buyLand(id),
  tuse: id => { closePop(); const p = PART[id]; ui.cat = p.cat; setMode('build'); chooseTool({ kind: 'part', id, r: 0 }); },
});

/* ---------- じゅうにん ---------- */
function liveIn(c) { return town.objects.find(o => (o.residents || []).includes(c)); }
function openResidents(o) {
  const chars = myChars().filter(c => c !== avatar()), name = PART[o.type].name;
  showPop(`<h3>${name}</h3><div style="font-weight:800">この おうちに だれが すむ？（ふたり まで）</div>
  <div class="people" style="margin-top:8px">${chars.map(c => { const h = liveIn(c), here = h && h.id === o.id; return `<button class="person ${here ? 'on' : ''}" data-act="tres" data-arg="${o.id}|${c}">${charHTML(c)}${ITEM[c].name}<small>${here ? '✔ すんでいる' : h ? 'ほかの おうちに すんでいる' : ''}</small></button>`; }).join('') || '<p class="muted">ガチャや おみせで なかまを ふやそう！</p>'}</div>
  <p class="muted" style="margin:6px 0 0">${ITEM[avatar()].name} は モコの おうちに すんでいるよ</p>
  <div class="btns"><button class="big gray" data-act="close">とじる</button>${PART[o.type].bed ? '' : `<button class="big sub" data-act="tlooks" data-arg="${o.id}">🎨 みため</button>`}</div>
  ${PART[o.type].bed ? '' : `<div class="btns" style="margin-top:8px"><button class="big" data-act="tinside" data-arg="${o.id}">🏠 なかを みる</button></div>`}`);
  wide();
}
function toggleResident(oid, c) {
  const o = town.objects.find(x => x.id === oid); if (!o || !owns(c)) return;
  const here = (o.residents || []).includes(c);
  if (here) o.residents = o.residents.filter(x => x !== c);
  else {
    if ((o.residents || []).length >= 2) { toast('ふたり まで だよ', true); return; }
    for (const x of town.objects) if (x.residents) x.residents = x.residents.filter(y => y !== c); // ひっこし
    o.residents = [...(o.residents || []), c];
    toast(`${ITEM[c].name} が すむ ことに なったよ！`);
  }
  people.sync(town, avatar(), mobIds()); saveNow(); beep(here ? 400 : 700, .06); openResidents(o); checkLevel(); questBadge();
}
function openMokoHouse(o) {
  showPop(`${charSVG(S.equip, 'happy', 'hop')}<h3>モコの おうち</h3><div>おへやに もどる？</div>
  <div class="btns"><button class="big gray" data-act="close">まちに いる</button><a class="big" href="../index.html" style="text-decoration:none;text-align:center">🏠 おへやへ</a></div>
  <div class="btns" style="margin-top:8px"><button class="big sub" data-act="tlooks" data-arg="${o.id}">🎨 おうちの みため</button></div>`);
}
function openFriends() {
  const chars = myChars();
  showPop(`${kzTabs('town')}<h3>🐾 まちの なかま</h3>
  <div class="people">${chars.map(c => { const h = c === avatar() ? town.objects.find(o => o.type === 'moko_house') : liveIn(c); return `<button class="person ${h ? 'on' : 'off'}" data-act="tfind" data-arg="${c}">${charHTML(c)}${ITEM[c].name}<small>${h ? PART[h.type].name : 'おうちが まだ ないよ'}</small><small>すき：${FAV_NAME[FAV[c] || 'park']}</small></button>`; }).join('')}</div>
  <p class="muted" style="margin:6px 0 0">おうちを タップすると すむ ひとを きめられるよ</p>
  <div class="btns"><button class="big gray" data-act="close">とじる</button></div>`);
  wide();
}
Object.assign(ACT, {
  tres: a => { const [oid, c] = a.split('|'); toggleResident(oid, c); },
  tfind: c => { closePop(); const p = people.list.find(q => q.id === c); if (p && p.state !== 'home') { cam.x = p.x + .5; cam.y = p.y; people.talk(p); } else { const h = c === avatar() ? town.objects.find(o => o.type === 'moko_house') : liveIn(c); if (h) { cam.x = h.x + 1; cam.y = h.y + 1; toast(h ? 'おうちの なかに いるよ' : ''); } else toast('おうちを たてて すんで もらおう！'); } clampCam(); },
  tlooks: id => openLooks(town.objects.find(o => o.id === id)),
});

/* ---------- おうちの なか（おへやで もっている かぐ・かべ・ゆかで かざる）---------- */
// o.room = { wall, floor, furn:[] }（もっている もの だけ つかえる。おへやと おなじ かぐを つかっても だいじょうぶ）
// へやを ふやす（docs/house-rooms-spec.md）：o.rooms＝2ばんめ いこう の へや（null は まだ つくっていない）。inRoom＝みている へや
let inTab = 'furn', inRoom = 0;
const rawRoom = (o, i) => !i ? (o.room || {}) : (Array.isArray(o.rooms) ? o.rooms[i - 1] : null);
function roomOf(o, i = 0) { const r = rawRoom(o, i) || {}; return { kind: i ? (ROOM_KINDS[r.kind] ? r.kind : 'bed') : 'main', guests: r.guests || [], wall: r.wall && owns(r.wall) ? r.wall : 'w_cream', floor: r.floor && owns(r.floor) ? r.floor : 'f_wood', furn: (r.furn || []).filter(owns) }; }
function putRoom(o, i, r) { if (!i) { o.room = { wall: r.wall, floor: r.floor, furn: r.furn }; return; } if (!Array.isArray(o.rooms)) o.rooms = []; while (o.rooms.length < i - 1) o.rooms.push(null); o.rooms[i - 1] = { kind: r.kind, wall: r.wall, floor: r.floor, furn: r.furn, guests: r.guests || [] }; }
function openKinds(o, i) {
  const ks = Object.keys(ROOM_KINDS).filter(k => k !== 'main' && (!ROOM_KINDS[k].castle || o.type === 'house_castle'));
  showPop(`<h3>どんな へやに する？</h3><div class="kindpick">${ks.map(k => `<button data-act="tinkind" data-arg="${o.id}|${i}|${k}"><b>${ROOM_KINDS[k].i}</b>${ROOM_KINDS[k].n}</button>`).join('')}</div><div class="btns"><button class="big gray" data-act="tinroom" data-arg="0">もどる</button></div>`);
}
function openInside(o, tab) {
  if (!o) return closePop(); if (tab) inTab = tab;
  const n = roomsOfHouse(o); if (inRoom >= n) inRoom = 0;
  const r = roomOf(o, inRoom), who = (o.residents || []).filter(owns).slice(0, 2);
  const rtabs = n > 1 ? `<div class="rtabs">${[...Array(n)].map((_, k) => { const x = rawRoom(o, k); return `<button class="${k === inRoom ? 'on' : ''}" data-act="tinroom" data-arg="${k}">${!k ? '🛋️ いま' : x ? ROOM_KINDS[roomOf(o, k).kind].i + ' ' + ROOM_KINDS[roomOf(o, k).kind].n : '＋ あたらしい へや'}</button>`; }).join('')}</div>` : '';
  const svg = roomSVG({ equip: { wall: r.wall, floor: r.floor }, furn: r.furn }, 'happy', 'sway', who.map(lookFor));
  const list = S.owned.filter(id => ITEM[id] && ITEM[id].cat === inTab);
  const sel = id => inTab === 'furn' ? r.furn.includes(id) : r[inTab] === id;
  showPop(`<h3>🏠 ${PART[o.type].name}の なか</h3>${rtabs}<div class="inroom">${svg}</div>
  <div class="muted" style="margin:4px 0">${who.length ? who.map(c => ITEM[c].name).join(' と ') + ' が すんでいるよ' : 'まだ だれも すんで いないよ'}</div>
  ${tabs([['furn', '🪴 かぐ'], ['wall', '🧱 かべ'], ['floor', '🟫 ゆか']], inTab, 'tintab')}
  <div class="items intems">${list.map(id => `<button class="item ${sel(id) ? 'sel' : ''}" data-act="tinset" data-arg="${o.id}|${id}">${thumb(ITEM[id])}<div class="n">${ITEM[id].name}</div>${inTab === 'furn' ? `<div class="p">${sel(id) ? 'おいてる' : ''}</div>` : ''}</button>`).join('') || '<p class="muted">おへやの おみせや ガチャで あつめよう！</p>'}</div>
  <div class="btns"><button class="big gray" data-act="close">とじる</button>${who.length < 2 ? `<button class="big sub" data-act="tresof" data-arg="${o.id}">🐾 すむひと</button>` : ''}</div>`);
  wide();
}
function setInside(oid, id) {
  const o = town.objects.find(x => x.id === oid), it = ITEM[id]; if (!o || !it || !owns(id)) return;
  const r = roomOf(o, inRoom);
  if (it.cat === 'furn') r.furn = r.furn.includes(id) ? r.furn.filter(x => x !== id) : [...r.furn, id];
  else if (it.cat === 'wall' || it.cat === 'floor') r[it.cat] = id;
  putRoom(o, inRoom, r); saveSoon(); beep(700, .04); openInside(o);
}
Object.assign(ACT, {
  tinside: id => { lastInside = id; inRoom = 0; openInside(town.objects.find(o => o.id === id), 'furn'); },
  tinroom: k => { const o = town.objects.find(x => x.id === lastInside); if (!o) return closePop(); const i = +k; if (i && !rawRoom(o, i)) return openKinds(o, i); inRoom = i; openInside(o); },
  tinkind: a => { const [oid, i, k] = a.split('|'), o = town.objects.find(x => x.id === oid); if (!o) return closePop(); roomGifts(k).forEach(id => { if (!S.owned.includes(id)) grantItem(id); }); save(); putRoom(o, +i, roomNew(k, owns)); inRoom = +i; saveSoon(); openInside(o); },
  tintab: k => { inTab = k; openInside(town.objects.find(o => o.id === lastInside)); },
  tinset: a => { const [oid, id] = a.split('|'); lastInside = oid; setInside(oid, id); },
  tresof: id => openResidents(town.objects.find(o => o.id === id)),
});
let lastInside = null;

/* ---------- おうちの みため ---------- */
function openLooks(o) {
  if (!o) return closePop();
  const p = PART[o.type], look = { ...(p.look || {}), ...(o.look || {}) };
  if (!look.shape) look.shape = o.type === 'house_castle' || o.type === 'school' ? 'flat' : 'gable';
  if (!Array.isArray(look.deco)) look.deco = [];
  const on = (kind, v) => kind === 'deco' ? look.deco.includes(v) : look[kind] === v;
  const row = (kind, label) => `<h4>${label}</h4><div class="swl">${LOOK(kind).filter(x => hasPart(town, x.id)).map(x => { const v = x.id.replace(kind + '_', ''); return `<button class="${on(kind, v) ? 'on' : ''}" data-act="tlook" data-arg="${o.id}|${kind}|${v}"><img alt="" src="${iconURL(x.id)}">${x.name.replace(/の (やね|かべ|ドア|まど)$/, '')}</button>`; }).join('')}</div>`;
  const sizes = p.custom ? `<h4>おおきさ</h4><div class="swl">${CUSTOM_SIZES.map(([w, h]) => { const cur = sizeOf(o); return `<button class="${cur[0] === w && cur[1] === h ? 'on' : ''}" data-act="tlook" data-arg="${o.id}|size|${w}x${h}"><b style="font-size:18px">${w}×${h}</b><br>マス</button>`; }).join('')}</div>` : '';
  showPop(`<h3>🎨 みためを かえる</h3><img class="bigprev" alt="" src="${iconURL(o.type, { ...look, size: o.size })}">
  <div class="looks">${sizes}${row('shape', 'やねの かたち')}${row('roof', 'やねの いろ')}${row('wall', 'かべ')}${row('door', 'ドア')}${row('window', 'まど')}${row('deco', 'かざり（いくつでも）')}</div>
  <div class="btns"><button class="big gray" data-act="close">おわり</button><button class="big sub" data-act="tshopcat" data-arg="look">🛍️ ふやす</button></div>
  ${p.home ? `<div class="btns" style="margin-top:8px"><button class="big" data-act="ttpl" data-arg="${o.id}">⭐ おきにいりに いれる</button></div>` : ''}`);
  wide();
}
ACT.tlook = a => {
  const [oid, kind, v] = a.split('|'); const o = town.objects.find(x => x.id === oid); if (!o) return;
  if (kind === 'size') { const sz = v.split('x').map(Number), c = canPlace(town, { ...o, size: sz }, o.id); if (!c.ok) { toast('その おおきさだと ぶつかるよ', true); beep(200, .08, 'square', .05); return; } hist.push(); o.size = sz; changed(); beep(700, .04); return openLooks(o); }
  hist.push();
  const base = { ...(PART[o.type].look || {}), ...(o.look || {}) };
  if (kind === 'deco') { const d = Array.isArray(base.deco) ? base.deco : []; base.deco = d.includes(v) ? d.filter(x => x !== v) : [...d, v]; } else base[kind] = v;
  o.look = base; changed(); beep(700, .04); openLooks(o);
};
// おきにいり（テンプレート）：おなじ みための おうちを なんけんでも
ACT.ttpl = oid => {
  const o = town.objects.find(x => x.id === oid); if (!o) return;
  if (town.templates.length >= 8) { toast('おきにいりは 8こ まで だよ', true); return; }
  const type = o.type === 'moko_house' ? 'house_basic' : o.type;
  town.templates.push({ id: 't' + Date.now().toString(36), type, look: JSON.parse(JSON.stringify({ ...(PART[o.type].look || {}), ...(o.look || {}) })), size: o.size ? [...o.size] : undefined });
  saveSoon(); beep(784, .06); toast('おきにいりに いれたよ！「つくる」の おうちで つかえるよ');
};

/* ---------- はじめる ---------- */
async function start() {
  // おうちの データ（core.js の ready）と まちの データを いっしょに よむ（どちらも まちじかんの じょうげん つき）
  [, town] = await Promise.all([ready, loadTown()]);
  hist = new History(town);
  Object.assign(cam, town.camera || {});
  people = new People(); people.sync(town, avatar(), mobIds()); kzGift();
  resize(); setupInput(); setupButtons();
  $id('tname').textContent = town.townName;
  updPts();
  checkLevel(true);
  questBadge();
  kzHouseInit(town.objects.map(o => o.residents || []));
  { const m = /^#kz=(\w*)\|?(\w*)/.exec(decodeURIComponent(location.hash)); if (m) { history.replaceState(null, '', location.pathname); setTimeout(() => { if ($id('ov').classList.contains('hide')) kzWith(m[1], m[2]); }, 700); } }
  if (location.hash === '#kzreq') { history.replaceState(null, '', location.pathname); setTimeout(() => { if ($id('ov').classList.contains('hide')) kzReq(); }, 700); }
  setTimeout(hwCheck, 400);
  // あたらしい なかま（ガチャ・おみせで ふえた キャラ）
  const mine = myChars();
  if (!Array.isArray(town.knownChars)) town.knownChars = mine;
  else { const nw = mine.filter(c => !town.knownChars.includes(c)); if (nw.length) { town.knownChars.push(...nw); setTimeout(() => toast(`あたらしい なかまが ふえたよ！ ${ITEM[nw[0]].name}${nw.length > 1 ? ` ほか ${nw.length - 1}にん` : ''}`), 600); } }
  saveTown(town);
  // でんち：ふだん 30・ゆびで うごかす とき 60・まどが ひらいて いる ときは 4（common/power.js）
  last = performance.now(); PW.loop(frame, { touch: 60, slow: () => !$id('ov').classList.contains('hide') });
  // テスト・あとの フェーズ よう
  window.__town = { kzMarks: () => { kzMkT = 0; return kzMarks(); }, kzMeets, get town() { return town; }, residentNames, cam, ui, people, hist, toScreen, toWorld, setMode, chooseTool, tapBuild, tapView, placePending, buy, toggleResident, saveNow, objectAt, levelInfo, checkLevel, openInside, buyLand, landInfo, setInside, changed, activeQuests, claimQuest, openLooks, hwState, hwCheck, openHomework, ranchPets: () => [...rpets].map(([id, r]) => ({ id, x: r.x, y: r.y })), scenery: () => { refreshHome(); return { id: SCN.id, n: SCN.items.length, name: SCN.name, land: landKind() }; } };
  document.body.dataset.ready = '1';
}
// ほかの へやで ⭐ が かわったら（core.js の resync から よばれる）
window.render = () => { updPts(); if (town) hwCheck(); };
start();
