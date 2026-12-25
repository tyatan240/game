// まちの え（Canvas 2D で その ばで かく。がぞう ファイルは つかわない）
// drawObject は (0,0) が もの の ひだりうえの マス、T が 1マスの おおきさ。たてものは うえに はみだして かく。
import { PART, lookColor } from '../data/parts.js';

const rnd = s => { let v = s >>> 0 || 1; return () => ((v = (v * 1664525 + 1013904223) >>> 0) / 4294967296); };
const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = v => Math.max(0, Math.min(255, Math.round(v * f))); return `rgb(${c(n >> 16 & 255)},${c(n >> 8 & 255)},${c(n & 255)})`; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * .1, x - r * .75, y - r * 1.35, x, y - r * .35); g.bezierCurveTo(x + r * .75, y - r * 1.35, x + r * 1.7, y - r * .1, x, y + r); g.closePath(); }
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
function shadow(g, cx, cy, rx, ry) { g.fillStyle = 'rgba(40,70,40,.18)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
function line(g, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; }

/* ---------- じめん（1マス） ---------- */
const GROUND = {
  grass: '#a6dc78', sand: '#f6e3b0', floor_wood: '#e2b77e', floor_tile: '#f4eee6', floor_carpet: '#f7b6cf', road_dirt: '#e2c497', road_stone: '#cfd2da', road_brick: '#e0957a', road_pink: '#f9c6d8', water: '#86cdf2', plaza: '#efe6d6',
};
export function drawGround(g, id, x, y, T, nb) {
  const R = rnd(hash(x, y)), c = GROUND[id] || GROUND.grass;
  g.fillStyle = c; g.fillRect(0, 0, T, T);
  if (id === 'grass') {
    g.fillStyle = (x + y) % 2 ? '#a3d975' : '#a9dd7b'; g.fillRect(0, 0, T, T);
    g.strokeStyle = '#8fc965'; g.lineWidth = T / 24;
    for (let i = 0; i < 3; i++) { const px = R() * T, py = R() * T; g.beginPath(); g.moveTo(px, py); g.lineTo(px - T * .04, py - T * .1); g.moveTo(px, py); g.lineTo(px + T * .05, py - T * .09); g.stroke(); }
    return;
  }
  if (id === 'water') {
    g.fillStyle = '#86cdf2'; g.fillRect(0, 0, T, T);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = T / 20;
    const py = T * (.3 + R() * .4), px = T * (.2 + R() * .3);
    g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + T * .12, py - T * .08, px + T * .24, py); g.stroke();
    // きしべ（となりが みずで ない ところ）
    g.fillStyle = '#c9eafa';
    if (!nb.u) g.fillRect(0, 0, T, T * .1); if (!nb.d) g.fillRect(0, T * .9, T, T * .1);
    if (!nb.l) g.fillRect(0, 0, T * .1, T); if (!nb.r) g.fillRect(T * .9, 0, T * .1, T);
    return;
  }
  // みち：となりが みち で ない へりに ふち
  if (id === 'road_stone' || id === 'plaza') {
    g.strokeStyle = id === 'plaza' ? '#ddd1bb' : '#b3b7c2'; g.lineWidth = T / 28;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { rr(g, i * T / 3 + T * .03 + (j % 2) * T * .06, j * T / 3 + T * .03, T / 3 - T * .08, T / 3 - T * .08, T * .05); g.stroke(); }
  } else if (id === 'road_brick' || id === 'road_pink') {
    g.strokeStyle = id === 'road_pink' ? '#fff' : '#c97a62'; g.lineWidth = T / 28;
    for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(0, j * T / 4); g.lineTo(T, j * T / 4); g.stroke(); for (let i = 0; i < 2; i++) { const xx = (i + (j % 2) * .5) * T / 2; g.beginPath(); g.moveTo(xx, j * T / 4); g.lineTo(xx, (j + 1) * T / 4); g.stroke(); } }
  } else if (id === 'floor_wood') {
    g.strokeStyle = '#c99a5f'; g.lineWidth = T / 28; for (let j = 1; j < 4; j++) { g.beginPath(); g.moveTo(0, j * T / 4); g.lineTo(T, j * T / 4); g.stroke(); }
    for (let j = 0; j < 4; j++) { const xx = (j % 2 ? .3 : .7) * T; g.beginPath(); g.moveTo(xx, j * T / 4); g.lineTo(xx, (j + 1) * T / 4); g.stroke(); } return;
  } else if (id === 'floor_tile') {
    g.fillStyle = (x + y) % 2 ? '#e6eef7' : '#f4eee6'; g.fillRect(0, 0, T, T); g.strokeStyle = '#d6d0c8'; g.lineWidth = T / 30; g.strokeRect(0, 0, T, T); return;
  } else if (id === 'floor_carpet') {
    g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { circ(g, (i + .5) * T / 3, (j + .5) * T / 3, T * .035); g.fill(); } return;
  } else if (id === 'sand') {
    g.fillStyle = '#ead29a'; for (let i = 0; i < 6; i++) { circ(g, R() * T, R() * T, T * .025); g.fill(); } return;
  } else {
    g.fillStyle = shade(c, .93); for (let i = 0; i < 5; i++) { circ(g, R() * T, R() * T, T * .03); g.fill(); }
  }
  g.fillStyle = 'rgba(120,90,50,.18)';
  if (!nb.u) g.fillRect(0, 0, T, T * .07); if (!nb.d) g.fillRect(0, T * .93, T, T * .07);
  if (!nb.l) g.fillRect(0, 0, T * .07, T); if (!nb.r) g.fillRect(T * .93, 0, T * .07, T);
}

/* ---------- おうち ---------- */
function houseBody(g, W, Hh, T, look, opt = {}) {
  const roof = lookColor('roof', look.roof) || '#e8605a', wall = lookColor('wall', look.wall) || '#fff3d9';
  const deco = Array.isArray(look.deco) ? look.deco : (opt.chimney ? ['chimney'] : []);
  const shape = look.shape || (opt.flat ? 'flat' : 'gable'), up = (opt.tall || 0) * T * .8; // 2かいだて は うえに のびる
  const pad = T * .12, wy = Hh * .28 - up, by = Hh - T * .1, top = -T * .7 - up;
  shadow(g, W / 2, by + T * .02, W / 2 - pad / 2, T * .16);
  // かべ
  g.fillStyle = wall; line(g, shade(wall.startsWith('#') ? wall : '#ffffff', .7), T / 20);
  g.fillRect(pad, wy, W - pad * 2, by - wy); g.strokeRect(pad, wy, W - pad * 2, by - wy);
  if (look.wall === 'brick') { g.strokeStyle = shade('#d9775f', .8); g.lineWidth = T / 40; for (let y = wy + T * .14, k = 0; y < by; y += T * .14, k++) { g.beginPath(); g.moveTo(pad, y); g.lineTo(W - pad, y); g.stroke(); for (let x = pad + (k % 2) * T * .14; x < W - pad; x += T * .28) { g.beginPath(); g.moveTo(x, y - T * .14); g.lineTo(x, y); g.stroke(); } } }
  if (look.wall === 'wood') { g.strokeStyle = shade('#d9a066', .8); g.lineWidth = T / 40; for (let y = wy + T * .12; y < by; y += T * .12) { g.beginPath(); g.moveTo(pad, y); g.lineTo(W - pad, y); g.stroke(); } }
  // えんとつ（やねの うしろ）
  if (deco.includes('chimney')) { g.fillStyle = '#c96d5a'; g.fillRect(W * .7, top + T * .15, T * .22, T * .5); g.strokeStyle = '#9c4f40'; g.lineWidth = T / 24; g.strokeRect(W * .7, top + T * .15, T * .22, T * .5); }
  // やね
  g.fillStyle = roof; line(g, shade(roof, .72), T / 16);
  const ey = wy + T * .14; // のきの たかさ
  g.beginPath();
  if (shape === 'round' || shape === 'mushroom') { g.moveTo(-T * (shape === 'mushroom' ? .2 : .04), ey); g.bezierCurveTo(-T * .1, top - T * .2, W + T * .1, top - T * .2, W + T * (shape === 'mushroom' ? .2 : .04), ey); g.closePath(); }
  else if (shape === 'flat') { g.moveTo(-T * .04, ey); g.lineTo(W * .2, top); g.lineTo(W * .8, top); g.lineTo(W + T * .04, ey); g.closePath(); }
  else { const ap = shape === 'pointy' ? top - T * .6 : top; g.moveTo(-T * .04, ey); g.lineTo(W * .5, ap); g.lineTo(W + T * .04, ey); g.closePath(); }
  g.fill(); g.stroke();
  if (shape === 'mushroom') { g.fillStyle = '#fff'; [[.25, .55], [.55, .3], [.78, .6], [.42, .75]].forEach(([x, y]) => { circ(g, W * x, top + (ey - top) * y, T * .11); g.fill(); }); }
  else if (shape !== 'round') { g.strokeStyle = shade(roof, .85); g.lineWidth = T / 30; const ap = shape === 'pointy' ? top - T * .6 : top; for (let k = 1; k < 4; k++) { const yy = ap + (ey - ap) * k / 4, s = shape === 'flat' ? .6 + .4 * k / 4 : (yy - ap) / (ey - ap); g.beginPath(); g.moveTo(W * .5 - s * W * .52, yy); g.lineTo(W * .5 + s * W * .52, yy); g.stroke(); } }
  else { g.strokeStyle = shade(roof, .85); g.lineWidth = T / 30; for (let k = 1; k < 3; k++) { g.beginPath(); g.ellipse(W / 2, ey, W * .5 * (1 - k * .25), (ey - top) * (1 - k * .25) + T * .05, 0, Math.PI, 0); g.stroke(); } }
  // やねの かざり
  if (deco.includes('heart')) { g.fillStyle = '#ff6fae'; heart(g, W / 2, top + (ey - top) * .55, T * .17); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = T / 30; g.stroke(); }
  if (deco.includes('star')) { g.fillStyle = '#ffd34f'; g.strokeStyle = '#e5a91c'; g.lineWidth = T / 30; starP(g, W / 2, (shape === 'pointy' ? top - T * .6 : top) - T * .12, T * .16); g.fill(); g.stroke(); }
  if (deco.includes('ribbon')) { g.fillStyle = '#ff6fae'; g.strokeStyle = '#e0487f'; g.lineWidth = T / 30; const rx = W * .78, ry = top + (ey - top) * .5; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - T * .22, ry - T * .14); g.lineTo(rx - T * .22, ry + T * .14); g.closePath(); g.moveTo(rx, ry); g.lineTo(rx + T * .22, ry - T * .14); g.lineTo(rx + T * .22, ry + T * .14); g.closePath(); g.fill(); g.stroke(); circ(g, rx, ry, T * .07); g.fill(); }
  // ひさし（ドアの うえ）
  if (deco.includes('awning')) { const aw = T * .9, ax = W / 2 - aw / 2, ay = by - T * .82; for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff8fb8'; g.fillRect(ax + i * aw / 5, ay, aw / 5, T * .14); } g.fillStyle = '#ff8fb8'; for (let i = 0; i < 5; i++) { circ(g, ax + (i + .5) * aw / 5, ay + T * .14, aw / 10); g.fill(); } }
  // ドア
  const dw = T * .42, dh = T * .6, dx = W / 2 - dw / 2, dy = by - dh;
  g.fillStyle = '#a86e45'; line(g, '#7a4b2c', T / 24);
  if (look.door === 'round') { g.beginPath(); g.moveTo(dx, by); g.lineTo(dx, dy + dw / 2); g.arc(W / 2, dy + dw / 2, dw / 2, Math.PI, 0); g.lineTo(dx + dw, by); g.closePath(); g.fill(); g.stroke(); }
  else if (look.door === 'heart') { g.fillStyle = '#ff8fb8'; line(g, '#e0608f', T / 24); g.fillRect(dx, dy, dw, dh); g.strokeRect(dx, dy, dw, dh); g.fillStyle = '#fff'; heart(g, W / 2, dy + dh * .35, dw * .22); g.fill(); }
  else { g.fillRect(dx, dy, dw, dh); g.strokeRect(dx, dy, dw, dh); }
  g.fillStyle = '#ffd34f'; circ(g, dx + dw * .78, dy + dh * .55, T * .035); g.fill();
  if (deco.includes('lantern')) { for (const lx of [dx - T * .14, dx + dw + T * .14]) { g.fillStyle = 'rgba(255,240,160,.45)'; circ(g, lx, dy + T * .12, T * .15); g.fill(); g.fillStyle = '#fff3a8'; g.strokeStyle = '#8a6a3a'; g.lineWidth = T / 40; g.fillRect(lx - T * .06, dy + T * .04, T * .12, T * .16); g.strokeRect(lx - T * .06, dy + T * .04, T * .12, T * .16); } }
  // まど（2かいだて は 2だん）
  const n = W > T * 3.5 ? 3 : 2, xs = n === 3 ? [W * .17, W * .5, W * .83] : W > T * 2.5 ? [W * .2, W * .8] : [W * .24, W * .76];
  const rows = opt.tall ? [wy + T * .45, by - T * .62] : [wy + (by - wy) * .38];
  rows.forEach((wy2, ri) => xs.forEach(cx => {
    if (ri === rows.length - 1 && Math.abs(cx - W / 2) < T * .4) return; // ドアの ところは まどなし
    const s = T * .3;
    g.fillStyle = '#bfe6ff'; line(g, '#ffffff', T / 18);
    if (look.window === 'round') { circ(g, cx, wy2, s / 2); g.fill(); g.stroke(); }
    else if (look.window === 'heart') { heart(g, cx, wy2, s * .42); g.fill(); g.stroke(); }
    else { g.fillRect(cx - s / 2, wy2 - s / 2, s, s); g.strokeRect(cx - s / 2, wy2 - s / 2, s, s); g.beginPath(); g.moveTo(cx, wy2 - s / 2); g.lineTo(cx, wy2 + s / 2); g.stroke(); }
    if (deco.includes('flowerbox')) { g.fillStyle = '#9a6a45'; g.fillRect(cx - s * .65, wy2 + s * .55, s * 1.3, s * .3); ['#ff6b7d', '#ffd34f', '#ff9fd0'].forEach((c, i) => { g.fillStyle = c; circ(g, cx - s * .4 + i * s * .4, wy2 + s * .52, s * .16); g.fill(); }); }
  }));
}
function starP(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; i ? g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) : g.moveTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); }

function tree(g, T, kind, seed) {
  const R = rnd(seed), cx = T / 2;
  shadow(g, cx, T * .85, T * .32, T * .1);
  g.fillStyle = '#a06a3e'; g.fillRect(cx - T * .07, T * .4, T * .14, T * .46);
  if (kind === 'pine') {
    g.fillStyle = '#3f9a5b'; line(g, '#2c7a44', T / 24);
    for (let k = 0; k < 3; k++) { const y = T * (.45 - k * .28), w = T * (.42 - k * .09); g.beginPath(); g.moveTo(cx - w, y + T * .12); g.lineTo(cx, y - T * .3); g.lineTo(cx + w, y + T * .12); g.closePath(); g.fill(); g.stroke(); }
    return;
  }
  const col = { basic: '#62b85a', round: '#7acb5f', sakura: '#ffc3dc', apple: '#5fb35a' }[kind] || '#62b85a';
  g.fillStyle = col; line(g, shade(col.startsWith('#') ? col : '#62b85a', .78), T / 22);
  const r = kind === 'round' ? T * .4 : T * .3;
  if (kind === 'round') { circ(g, cx, T * .12, r); g.fill(); g.stroke(); }
  else { [[0, -.12], [-.2, .08], [.2, .08], [0, .16]].forEach(([dx, dy]) => { circ(g, cx + dx * T, T * .22 + dy * T, r); g.fill(); g.stroke(); }); [[0, -.12], [-.2, .08], [.2, .08], [0, .16]].forEach(([dx, dy]) => { circ(g, cx + dx * T, T * .22 + dy * T, r - T / 40); g.fill(); }); }
  if (kind === 'sakura') { g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { circ(g, cx + (R() - .5) * T * .7, T * (.05 + R() * .4), T * .035); g.fill(); } }
  if (kind === 'apple') { g.fillStyle = '#ef4f4f'; for (let i = 0; i < 5; i++) { circ(g, cx + (R() - .5) * T * .6, T * (.05 + R() * .38), T * .05); g.fill(); } }
}
function flower(g, T, col, seed, tulip) {
  const R = rnd(seed);
  for (let i = 0; i < 4; i++) {
    const x = T * (.2 + R() * .6), y = T * (.3 + R() * .5);
    g.strokeStyle = '#4fae4a'; g.lineWidth = T / 28; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + T * .16); g.stroke();
    if (tulip) { g.fillStyle = col; g.beginPath(); g.moveTo(x - T * .07, y - T * .06); g.lineTo(x - T * .07, y + T * .04); g.quadraticCurveTo(x, y + T * .09, x + T * .07, y + T * .04); g.lineTo(x + T * .07, y - T * .06); g.lineTo(x + T * .035, y - T * .02); g.lineTo(x, y - T * .07); g.lineTo(x - T * .035, y - T * .02); g.closePath(); g.fill(); continue; }
    g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * 1.2566; circ(g, x + Math.cos(a) * T * .055, y + Math.sin(a) * T * .055, T * .05); g.fill(); }
    g.fillStyle = col === '#ffd34f' ? '#f08a2c' : '#ffd34f'; circ(g, x, y, T * .035); g.fill();
  }
}

/* ---------- もの ---------- */
export function drawObject(g, o, T, t) {
  const p = PART[o.type]; if (!p) return;
  const [w, h] = p.custom && Array.isArray(o.size) ? o.size : p.size && p.rotate && (o.r & 1) ? [p.size[1], p.size[0]] : (p.size || [1, 1]);
  const Wd = w * T, Hd = h * T, seed = hash(o.x || 0, o.y || 0);
  const look = { ...(p.look || {}), ...(o.look || {}) };
  switch (o.type) {
    case 'house_basic': houseBody(g, Wd, Hd, T, look); break;
    case 'house_wood': case 'house_brick': case 'house_mushroom': case 'house_custom': houseBody(g, Wd, Hd, T, look); break;
    case 'house_tall': houseBody(g, Wd, Hd, T, look, { tall: 1 }); break;
    case 'house_cake': {
      houseBody(g, Wd, Hd, T, look);
      g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { circ(g, Wd * (.1 + i * .16), Hd * .3, T * .1); g.fill(); }
      g.fillStyle = '#ff4d6d'; circ(g, Wd / 2, -T * .78, T * .14); g.fill(); break;
    }
    case 'house_castle': {
      houseBody(g, Wd, Hd, T, look, { flat: true });
      const roof = lookColor('roof', look.roof) || '#9b7be0';
      for (const cx of [T * .25, Wd - T * .25]) { g.fillStyle = '#fff'; line(g, '#c8bfe0', T / 20); g.fillRect(cx - T * .25, -T * .4, T * .5, Hd * .9); g.strokeRect(cx - T * .25, -T * .4, T * .5, Hd * .9); g.fillStyle = roof; g.beginPath(); g.moveTo(cx - T * .32, -T * .4); g.lineTo(cx, -T * 1.2); g.lineTo(cx + T * .32, -T * .4); g.closePath(); g.fill(); g.stroke(); }
      g.fillStyle = '#ff7eb0'; g.beginPath(); g.moveTo(Wd / 2, -T * .7); g.lineTo(Wd / 2, -T * 1.25); g.lineTo(Wd / 2 + T * .3, -T * 1.1); g.lineTo(Wd / 2, -T * .98); g.fill(); break;
    }
    case 'moko_house': {
      houseBody(g, Wd, Hd, T, look);
      g.fillStyle = '#ff6fae'; heart(g, Wd / 2, -T * .2, T * .2); g.fill();
      rr(g, Wd / 2 - T * .5, Hd - T * .32, T, T * .26, T * .08); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#ff8fb8'; g.lineWidth = T / 30; g.stroke();
      g.fillStyle = '#e0608f'; g.font = `800 ${T * .17}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('モコ', Wd / 2, Hd - T * .19);
      break;
    }
    case 'town_shop': {
      shadow(g, Wd / 2, Hd - T * .08, Wd / 2 - T * .1, T * .16);
      g.fillStyle = '#fff6e6'; line(g, '#e3c79f', T / 20); g.fillRect(T * .12, -T * .3, Wd - T * .24, Hd + T * .2 - T * .1); g.strokeRect(T * .12, -T * .3, Wd - T * .24, Hd + T * .2 - T * .1);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff8fb8'; g.beginPath(); const x0 = i * Wd / 6; g.moveTo(x0, -T * .4); g.lineTo(x0 + Wd / 6, -T * .4); g.lineTo(x0 + Wd / 6, T * .2); g.quadraticCurveTo(x0 + Wd / 12, T * .38, x0, T * .2); g.closePath(); g.fill(); }
      g.strokeStyle = '#e0608f'; g.lineWidth = T / 24; g.strokeRect(0, -T * .4, Wd, T * .6);
      rr(g, Wd / 2 - T * .75, -T * 1.0, T * 1.5, T * .5, T * .12); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#ff8fb8'; g.lineWidth = T / 24; g.stroke();
      g.fillStyle = '#e0608f'; g.font = `800 ${T * .22}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('おみせ', Wd / 2, -T * .75);
      g.fillStyle = '#bfe6ff'; g.strokeStyle = '#fff'; g.lineWidth = T / 18; [[T * .3, T * .55], [Wd - T * 1.0, T * .55]].forEach(([x, y]) => { g.fillRect(x, y, T * .7, T * .55); g.strokeRect(x, y, T * .7, T * .55); });
      g.fillStyle = '#ffd34f'; for (let i = 0; i < 3; i++) { circ(g, T * .45 + i * T * .2, T * 1.0, T * .07); g.fill(); }
      g.fillStyle = '#a86e45'; g.fillRect(Wd / 2 - T * .25, Hd - T * .78, T * .5, T * .7); break;
    }
    case 'school': {
      houseBody(g, Wd, Hd, T, { roof: 'red', wall: 'white', door: 'basic', window: 'square' }, { flat: true });
      g.fillStyle = '#fff'; circ(g, Wd / 2, -T * .15, T * .26); g.fill(); g.strokeStyle = '#555'; g.lineWidth = T / 30; g.stroke();
      g.beginPath(); g.moveTo(Wd / 2, -T * .15); g.lineTo(Wd / 2, -T * .32); g.moveTo(Wd / 2, -T * .15); g.lineTo(Wd / 2 + T * .12, -T * .12); g.stroke();
      g.strokeStyle = '#888'; g.beginPath(); g.moveTo(Wd - T * .3, -T * .3); g.lineTo(Wd - T * .3, -T * 1.4); g.stroke();
      g.fillStyle = '#ff6f6f'; g.fillRect(Wd - T * .3, -T * 1.4, T * .45, T * .3); break;
    }
    case 'cafe': {
      houseBody(g, Wd, Hd, T, { roof: 'pink', wall: 'cream', door: 'round', window: 'round' });
      g.fillStyle = '#fff'; rr(g, Wd / 2 - T * .45, -T * 1.05, T * .9, T * .42, T * .1); g.fill();
      g.fillStyle = '#ffc2d6'; g.fillRect(Wd / 2 - T * .3, -T * .98, T * .6, T * .26); g.fillStyle = '#ff4d6d'; circ(g, Wd / 2, -T * 1.05, T * .08); g.fill(); break;
    }
    case 'tree_basic': tree(g, T, 'basic', seed); break;
    case 'tree_round': tree(g, T, 'round', seed); break;
    case 'tree_pine': tree(g, T, 'pine', seed); break;
    case 'tree_sakura': tree(g, T, 'sakura', seed); break;
    case 'tree_apple': tree(g, T, 'apple', seed); break;
    case 'bush': shadow(g, T / 2, T * .8, T * .35, T * .1); g.fillStyle = '#5bb352'; line(g, '#41913b', T / 24); [[.3, .55], [.7, .55], [.5, .42]].forEach(([x, y]) => { circ(g, x * T, y * T, T * .24); g.fill(); g.stroke(); }); [[.3, .55], [.7, .55], [.5, .42]].forEach(([x, y]) => { circ(g, x * T, y * T, T * .22); g.fill(); }); break;
    case 'tuft': { const R = rnd(seed); g.strokeStyle = '#5fae49'; g.lineWidth = T / 18; for (let k = 0; k < 3; k++) { const x = T * (.25 + R() * .5), y = T * (.5 + R() * .3); for (const d of [-1, 0, 1]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + d * T * .04, y - T * .1, x + d * T * .1, y - T * .2); g.stroke(); } } break; }
    case 'flower_red': flower(g, T, '#ff6b7d', seed); break;
    case 'flower_yellow': flower(g, T, '#ffd34f', seed); break;
    case 'flower_pink': flower(g, T, '#ff9fd0', seed); break;
    case 'flower_tulip': flower(g, T, '#ff7aa8', seed, true); break;
    case 'flower_sun': {
      for (const [x, y] of [[.32, .3], [.68, .42]]) { g.strokeStyle = '#4fae4a'; g.lineWidth = T / 20; g.beginPath(); g.moveTo(x * T, y * T); g.lineTo(x * T, T * .9); g.stroke(); g.fillStyle = '#ffd34f'; for (let k = 0; k < 10; k++) { const a = k * .628; circ(g, x * T + Math.cos(a) * T * .1, y * T + Math.sin(a) * T * .1, T * .06); g.fill(); } g.fillStyle = '#9a6234'; circ(g, x * T, y * T, T * .07); g.fill(); }
      break;
    }
    case 'rock': shadow(g, T / 2, T * .78, T * .32, T * .1); g.fillStyle = '#b9bec8'; line(g, '#8d939f', T / 22); g.beginPath(); g.ellipse(T / 2, T * .6, T * .3, T * .22, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#d6dae2'; circ(g, T * .42, T * .52, T * .07); g.fill(); break;
    case 'bridge': {
      const v = o.r & 1; g.save(); if (v) { g.translate(T, 0); g.rotate(Math.PI / 2); }
      g.fillStyle = '#c98f55'; g.fillRect(0, T * .18, T, T * .64); g.strokeStyle = '#8f5e33'; g.lineWidth = T / 30;
      for (let i = 0; i <= 5; i++) { g.beginPath(); g.moveTo(i * T / 5, T * .18); g.lineTo(i * T / 5, T * .82); g.stroke(); }
      g.fillStyle = '#a86e45'; g.fillRect(0, T * .12, T, T * .07); g.fillRect(0, T * .81, T, T * .07); g.restore(); break;
    }
    case 'fence': {
      const v = o.r & 1; g.fillStyle = '#fffaf0'; line(g, '#cdbb9b', T / 30);
      if (!v) { for (const x of [.1, .5, .9]) { g.fillRect(x * T - T * .05, T * .35, T * .1, T * .45); g.strokeRect(x * T - T * .05, T * .35, T * .1, T * .45); } g.fillRect(0, T * .45, T, T * .08); g.fillRect(0, T * .63, T, T * .08); }
      else { for (const y of [.1, .5, .9]) { g.fillRect(T * .45, y * T - T * .3, T * .1, T * .45); g.strokeRect(T * .45, y * T - T * .3, T * .1, T * .45); } g.fillRect(T * .47, 0, T * .06, T); }
      break;
    }
    case 'flowerbed': { g.fillStyle = '#9a6a45'; line(g, '#744c2e', T / 22); rr(g, T * .06, T * .4, Wd - T * .12, T * .5, T * .1); g.fill(); g.stroke(); g.fillStyle = '#7a5232'; g.fillRect(T * .14, T * .46, Wd - T * .28, T * .14); const cs = ['#ff6b7d', '#ffd34f', '#ff9fd0', '#b48cff']; for (let i = 0; i < 6; i++) { g.fillStyle = cs[i % 4]; const x = T * (.25 + i * .3); for (let k = 0; k < 5; k++) { const a = k * 1.2566; circ(g, x + Math.cos(a) * T * .06, T * .4 + Math.sin(a) * T * .06, T * .055); g.fill(); } g.fillStyle = '#fff6a8'; circ(g, x, T * .4, T * .035); g.fill(); } break; }
    case 'bench': { shadow(g, Wd / 2, T * .85, Wd * .42, T * .1); g.fillStyle = '#c98f55'; line(g, '#8f5e33', T / 26); g.fillRect(T * .15, T * .2, Wd - T * .3, T * .2); g.strokeRect(T * .15, T * .2, Wd - T * .3, T * .2); g.fillRect(T * .1, T * .5, Wd - T * .2, T * .18); g.strokeRect(T * .1, T * .5, Wd - T * .2, T * .18); g.fillStyle = '#6b7380'; for (const x of [T * .25, Wd - T * .3]) g.fillRect(x, T * .68, T * .06, T * .2); break; }
    case 'post_silver': case 'mailbox': { const sv = o.type === 'post_silver'; g.fillStyle = '#8a8f99'; g.fillRect(T * .46, T * .4, T * .08, T * .45); g.fillStyle = sv ? '#dfe6f2' : '#ff6b6b'; line(g, sv ? '#8a96b0' : '#d64545', T / 24); rr(g, T * .26, T * .12, T * .48, T * .32, T * .14); g.fill(); g.stroke(); g.fillStyle = sv ? '#6a7690' : '#fff'; g.fillRect(T * .36, T * (sv ? .18 : .24), T * .28, T * .05); if (sv) { g.fillStyle = '#ff9fb8'; g.beginPath(); g.ellipse(T * .47, T * .31, T * .02, T * .05, -.2, 0, 7); g.ellipse(T * .53, T * .31, T * .02, T * .05, .2, 0, 7); g.arc(T * .5, T * .37, T * .045, 0, 7); g.fill(); } break; }
    case 'pot': g.fillStyle = '#d9825f'; line(g, '#b35f40', T / 24); g.beginPath(); g.moveTo(T * .28, T * .5); g.lineTo(T * .72, T * .5); g.lineTo(T * .64, T * .88); g.lineTo(T * .36, T * .88); g.closePath(); g.fill(); g.stroke(); flower(g, T * .9, '#ff9fd0', seed); break;
    case 'lamp': shadow(g, T / 2, T * .86, T * .18, T * .06); g.fillStyle = '#4d5d7a'; g.fillRect(T * .46, -T * .3, T * .08, T * 1.15); g.fillStyle = '#fff3a8'; line(g, '#4d5d7a', T / 24); circ(g, T / 2, -T * .38, T * .16); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,240,160,.35)'; circ(g, T / 2, -T * .38, T * .3); g.fill(); break;
    case 'sandbox': g.fillStyle = '#c98f55'; rr(g, T * .08, T * .08, Wd - T * .16, Hd - T * .16, T * .14); g.fill(); g.fillStyle = '#f5dc9f'; rr(g, T * .2, T * .2, Wd - T * .4, Hd - T * .4, T * .1); g.fill(); g.fillStyle = '#ff6b6b'; g.beginPath(); g.moveTo(T * .7, T * 1.1); g.lineTo(T * 1.0, T * .7); g.lineTo(T * 1.3, T * 1.1); g.closePath(); g.fill(); g.fillStyle = '#5a8fe0'; g.fillRect(T * 1.2, T * 1.15, T * .3, T * .2); break;
    case 'swing': { shadow(g, Wd / 2, T * .9, Wd * .45, T * .1); line(g, '#e8605a', T / 12); g.beginPath(); g.moveTo(T * .15, T * .9); g.lineTo(T * .3, -T * .5); g.lineTo(Wd - T * .3, -T * .5); g.lineTo(Wd - T * .15, T * .9); g.stroke(); line(g, '#888', T / 40); for (const x of [Wd * .33, Wd * .67]) { g.beginPath(); g.moveTo(x - T * .12, -T * .5); g.lineTo(x - T * .12, T * .5); g.moveTo(x + T * .12, -T * .5); g.lineTo(x + T * .12, T * .5); g.stroke(); g.fillStyle = '#ffd34f'; g.fillRect(x - T * .18, T * .48, T * .36, T * .08); } break; }
    case 'slide': { shadow(g, Wd / 2, Hd - T * .2, Wd * .45, T * .14); g.fillStyle = '#5a8fe0'; g.fillRect(T * .35, -T * .2, T * .5, Hd - T * .1); line(g, '#3d6fbd', T / 22); g.strokeRect(T * .35, -T * .2, T * .5, Hd - T * .1); for (let y = 0; y < Hd - T * .4; y += T * .25) { g.beginPath(); g.moveTo(T * .35, y); g.lineTo(T * .85, y); g.stroke(); } g.fillStyle = '#ff8fb8'; line(g, '#e0608f', T / 22); g.beginPath(); g.moveTo(T * .85, -T * .2); g.quadraticCurveTo(Wd - T * .2, T * .6, Wd - T * .1, Hd - T * .2); g.lineTo(Wd - T * .45, Hd - T * .2); g.quadraticCurveTo(Wd - T * .6, T * .8, T * .85, T * .2); g.closePath(); g.fill(); g.stroke(); break; }
    case 'fountain': { shadow(g, Wd / 2, Hd - T * .25, Wd * .46, T * .2); g.fillStyle = '#d6dae2'; line(g, '#a4aab6', T / 18); g.beginPath(); g.ellipse(Wd / 2, Hd * .62, Wd * .44, Hd * .3, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#86cdf2'; g.beginPath(); g.ellipse(Wd / 2, Hd * .6, Wd * .36, Hd * .22, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d6dae2'; g.fillRect(Wd / 2 - T * .1, Hd * .2, T * .2, Hd * .4); g.strokeRect(Wd / 2 - T * .1, Hd * .2, T * .2, Hd * .4); const tt = (t || 0) / 300; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = T / 16; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(Wd / 2, Hd * .2); g.quadraticCurveTo(Wd / 2 + d * T * .5, -T * .3 + Math.sin(tt) * T * .05, Wd / 2 + d * T * .7, Hd * .55); g.stroke(); } g.fillStyle = '#bfe6ff'; circ(g, Wd / 2, Hd * .18, T * .14); g.fill(); break; }
    case 'rainbow': { const cs = ['#ffadad', '#ffd29a', '#fff0a0', '#bfeab0', '#addcff', '#d4c2ff']; cs.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = T * .1; g.beginPath(); g.arc(Wd / 2, T * .9, Wd * .46 - i * T * .1, Math.PI, 0); g.stroke(); }); g.fillStyle = '#fff'; [[T * .2, T * .85], [Wd - T * .2, T * .85]].forEach(([x, y]) => { circ(g, x, y, T * .18); g.fill(); circ(g, x + T * .14, y + T * .04, T * .13); g.fill(); }); break; }
    // 🧱 1マスずつ つくる
    case 'wall_wood': case 'wall_white': case 'wall_brick': case 'wall_window': {
      const c = { wall_wood: ['#d9a066', '#b07a45', '#e8bd85'], wall_white: ['#f4f1ec', '#cfc8bd', '#ffffff'], wall_brick: ['#d9775f', '#a8503c', '#e89580'], wall_window: ['#f4f1ec', '#cfc8bd', '#ffffff'] }[o.type];
      const h = T * .65; // かべの たかさ（うえに はみだす）
      g.fillStyle = c[1]; g.fillRect(0, T * .35 - h + T * .3, T, h + T * .35); // まえの めん
      g.fillStyle = c[2]; g.fillRect(0, T * .35 - h, T, T * .3 + .5);          // うえの めん
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1; g.strokeRect(.5, T * .35 - h + .5, T - 1, h + T * .65 - 1);
      if (o.type === 'wall_brick') { g.strokeStyle = '#8f3f2e'; g.lineWidth = T / 40; for (let k = 0; k < 4; k++) { const yy = T * .35 - h + T * .3 + k * (h + T * .35) / 4; g.beginPath(); g.moveTo(0, yy); g.lineTo(T, yy); g.stroke(); } }
      if (o.type === 'wall_wood') { g.strokeStyle = '#9a6538'; g.lineWidth = T / 40; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(k * T / 4, T * .35 - h + T * .3); g.lineTo(k * T / 4, T); g.stroke(); } }
      if (o.type === 'wall_window') { g.fillStyle = '#bfe6ff'; g.strokeStyle = '#fff'; g.lineWidth = T / 16; g.fillRect(T * .2, T * .25, T * .6, T * .4); g.strokeRect(T * .2, T * .25, T * .6, T * .4); g.beginPath(); g.moveTo(T * .5, T * .25); g.lineTo(T * .5, T * .65); g.stroke(); }
      break;
    }
    case 'door1': { g.fillStyle = '#a86e45'; line(g, '#7a4b2c', T / 20); g.fillRect(T * .2, -T * .3, T * .6, T * 1.1); g.strokeRect(T * .2, -T * .3, T * .6, T * 1.1); g.fillStyle = '#ffd34f'; circ(g, T * .68, T * .3, T * .05); g.fill(); break; }
    case 'bed': { shadow(g, Wd / 2, Hd - T * .1, Wd * .45, T * .1); g.fillStyle = '#c98f55'; rr(g, T * .06, T * .02, Wd - T * .12, Hd - T * .1, T * .1); g.fill(); g.fillStyle = '#fff'; rr(g, T * .14, T * .1, Wd - T * .28, T * .42, T * .1); g.fill(); g.fillStyle = '#ffb3cf'; rr(g, T * .12, T * .6, Wd - T * .24, Hd - T * .78, T * .1); g.fill(); g.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { circ(g, T * .3 + k * T * .2, T * 1.2, T * .05); g.fill(); } break; }
    case 'table': { shadow(g, T / 2, T * .85, T * .36, T * .1); g.fillStyle = '#a86e45'; g.fillRect(T * .45, T * .45, T * .1, T * .4); g.fillStyle = '#e2b77e'; line(g, '#b8864e', T / 24); g.beginPath(); g.ellipse(T / 2, T * .42, T * .4, T * .24, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#ff8fb1'; circ(g, T * .5, T * .38, T * .07); g.fill(); break; }
    case 'chair': { g.fillStyle = '#c98f55'; line(g, '#8f5e33', T / 26); g.fillRect(T * .28, T * .1, T * .44, T * .3); g.strokeRect(T * .28, T * .1, T * .44, T * .3); g.fillRect(T * .25, T * .4, T * .5, T * .25); g.strokeRect(T * .25, T * .4, T * .5, T * .25); g.fillRect(T * .28, T * .65, T * .07, T * .2); g.fillRect(T * .65, T * .65, T * .07, T * .2); break; }
    case 'sofa': { shadow(g, Wd / 2, T * .88, Wd * .45, T * .1); g.fillStyle = '#8fc8ff'; line(g, '#5a96d8', T / 22); rr(g, T * .08, T * .05, Wd - T * .16, T * .45, T * .15); g.fill(); g.stroke(); rr(g, T * .04, T * .4, Wd - T * .08, T * .42, T * .14); g.fill(); g.stroke(); g.fillStyle = '#ffd6e2'; circ(g, T * .5, T * .55, T * .12); g.fill(); circ(g, Wd - T * .5, T * .55, T * .12); g.fill(); break; }
    case 'bookshelf': { g.fillStyle = '#a86e45'; line(g, '#7a4b2c', T / 24); g.fillRect(T * .1, -T * .4, T * .8, T * 1.2); g.strokeRect(T * .1, -T * .4, T * .8, T * 1.2); const cs = ['#ff8fb1', '#8fc8ff', '#ffd34f', '#8fd46d', '#c3a8ff']; for (let r2 = 0; r2 < 3; r2++) { g.fillStyle = '#7a4b2c'; g.fillRect(T * .1, -T * .4 + (r2 + 1) * T * .38, T * .8, T * .04); for (let k = 0; k < 4; k++) { g.fillStyle = cs[(k + r2) % 5]; g.fillRect(T * (.16 + k * .17), -T * .4 + r2 * T * .38 + T * .1, T * .12, T * .28); } } break; }
    // 🎁 おねがいの ごほうび
    case 'flower_rainbow': { const cs = ['#ff6b7d', '#ffb35a', '#ffe14f', '#7fd46a', '#6fb6ff', '#b48cff']; g.strokeStyle = '#4fae4a'; g.lineWidth = T / 20; g.beginPath(); g.moveTo(T / 2, T * .45); g.lineTo(T / 2, T * .9); g.stroke(); cs.forEach((c, k) => { const a = k * Math.PI / 3; g.fillStyle = c; circ(g, T / 2 + Math.cos(a) * T * .14, T * .4 + Math.sin(a) * T * .14, T * .1); g.fill(); }); g.fillStyle = '#fff6a8'; circ(g, T / 2, T * .4, T * .08); g.fill(); break; }
    case 'well': shadow(g, T / 2, T * .86, T * .38, T * .1); g.fillStyle = '#b9bec8'; line(g, '#8d939f', T / 24); g.beginPath(); g.ellipse(T / 2, T * .62, T * .36, T * .2, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#86cdf2'; g.beginPath(); g.ellipse(T / 2, T * .6, T * .26, T * .12, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#8f5e33'; g.lineWidth = T / 16; g.beginPath(); g.moveTo(T * .18, T * .62); g.lineTo(T * .18, T * .02); g.moveTo(T * .82, T * .62); g.lineTo(T * .82, T * .02); g.stroke(); g.fillStyle = '#e8605a'; g.beginPath(); g.moveTo(T * .05, T * .1); g.lineTo(T / 2, -T * .22); g.lineTo(T * .95, T * .1); g.closePath(); g.fill(); break;
    case 'statue': { shadow(g, T / 2, T * .88, T * .34, T * .1); g.fillStyle = '#d6dae2'; line(g, '#a4aab6', T / 24); g.fillRect(T * .2, T * .55, T * .6, T * .32); g.strokeRect(T * .2, T * .55, T * .6, T * .32); g.fillStyle = '#ffe9a8'; line(g, '#e5b95a', T / 24); circ(g, T / 2, T * .22, T * .22); g.fill(); g.stroke(); g.beginPath(); g.ellipse(T / 2, T * .45, T * .2, T * .14, 0, 0, Math.PI * 2); g.fill(); g.stroke(); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(T / 2 + d * T * .1, -T * .08, T * .06, T * .17, d * .25, 0, Math.PI * 2); g.fill(); g.stroke(); } g.fillStyle = '#8a6a3a'; circ(g, T * .43, T * .2, T * .025); g.fill(); circ(g, T * .57, T * .2, T * .025); g.fill(); break; }
    case 'ranch': { // ぼくじょう：くさの にわ・さく・こや（なかよし 10 の ペットが いると はた）
      g.fillStyle = '#b8e48a'; g.fillRect(T * .1, T * .1, Wd - T * .2, Hd - T * .2);
      g.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 14; k++) { const x = T * .3 + ((seed * (k + 3)) % 97) / 97 * (Wd - T * .6), y = T * 1.3 + ((seed * (k + 7)) % 89) / 89 * (Hd - T * 1.6); circ(g, x, y, T * .05); g.fill(); }
      // こや（ひだりうえ）
      g.fillStyle = '#d8584a'; g.fillRect(T * .2, -T * .05, T * 1.7, T * .95); g.strokeStyle = '#a8382e'; g.lineWidth = T / 24; g.strokeRect(T * .2, -T * .05, T * 1.7, T * .95);
      g.fillStyle = '#8a3a30'; g.beginPath(); g.moveTo(T * .05, -T * .02); g.lineTo(T * 1.05, -T * .6); g.lineTo(T * 2.05, -T * .02); g.closePath(); g.fill();
      g.fillStyle = '#fff4e0'; g.fillRect(T * .75, T * .3, T * .6, T * .6); g.strokeStyle = '#d8584a'; g.beginPath(); g.moveTo(T * .75, T * .3); g.lineTo(T * 1.35, T * .9); g.moveTo(T * 1.35, T * .3); g.lineTo(T * .75, T * .9); g.stroke();
      // さく
      g.strokeStyle = '#a8784a'; g.lineWidth = T / 14; g.lineCap = 'round';
      for (const yy of [T * .35, T * .6]) { g.beginPath(); g.moveTo(T * 2.1, yy); g.lineTo(Wd - T * .1, yy); g.lineTo(Wd - T * .1, Hd - T * .15 - (T * .6 - yy)); g.lineTo(T * .1, Hd - T * .15 - (T * .6 - yy)); g.lineTo(T * .1, T * 1); g.stroke(); }
      g.fillStyle = '#c89460'; for (let x = T * 2.1; x <= Wd - T * .05; x += T * .5) g.fillRect(x - T * .05, T * .15, T * .1, T * .55);
      for (let x = T * .1; x <= Wd - T * .05; x += T * .5) g.fillRect(x - T * .05, Hd - T * .75, T * .1, T * .6);
      for (let y = T * 1; y <= Hd - T * .5; y += T * .5) { g.fillRect(T * .05, y, T * .1, T * .45); g.fillRect(Wd - T * .15, y - T * .6, T * .1, T * .45); }
      // はた（なかよし 10）
      if (typeof S !== 'undefined' && S.pet && Object.values(S.pet.love || {}).some(v => v && v.n >= 10)) { g.strokeStyle = '#7a5a3a'; g.lineWidth = T / 20; g.beginPath(); g.moveTo(Wd - T * .5, T * .2); g.lineTo(Wd - T * .5, -T * 1); g.stroke(); g.fillStyle = '#ff6b9a'; g.beginPath(); g.moveTo(Wd - T * .5, -T * 1); g.lineTo(Wd + T * .15, -T * .82); g.lineTo(Wd - T * .5, -T * .62); g.closePath(); g.fill(); g.fillStyle = '#fff'; circ(g, Wd - T * .28, -T * .82, T * .06); g.fill(); }
      break;
    }
    // ぼくじょうで とれた もので こうかん する かざり
    case 'pinwheel': { shadow(g, T / 2, T * .86, T * .16, T * .06); g.fillStyle = '#a8784a'; g.fillRect(T * .47, T * .2, T * .06, T * .68);
      const a0 = (t || 0) * 2, cs = ['#ff6b9a', '#ffd34f', '#6ab8f0', '#7ad06a'];
      for (let k = 0; k < 4; k++) { const a = a0 + k * Math.PI / 2; g.fillStyle = cs[k]; g.beginPath(); g.moveTo(T / 2, T * .2); g.lineTo(T / 2 + Math.cos(a) * T * .42, T * .2 + Math.sin(a) * T * .42); g.lineTo(T / 2 + Math.cos(a + .9) * T * .28, T * .2 + Math.sin(a + .9) * T * .28); g.closePath(); g.fill(); }
      g.fillStyle = '#fff'; circ(g, T / 2, T * .2, T * .05); g.fill(); break; }
    case 'haystack': { shadow(g, T / 2, T * .84, T * .4, T * .1); g.fillStyle = '#f2cf5a'; line(g, '#c8a03a', T / 24); g.beginPath(); g.moveTo(T * .1, T * .84); g.quadraticCurveTo(T * .12, T * .05, T / 2, T * .08); g.quadraticCurveTo(T * .88, T * .05, T * .9, T * .84); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#d8b040'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(T * (.22 + k * .14), T * .8); g.lineTo(T * (.3 + k * .1), T * .3); g.stroke(); } g.fillStyle = '#a8784a'; g.fillRect(T * .62, T * .12, T * .04, T * .28); break; }
    case 'flowerfence': { g.fillStyle = '#c89460'; for (let x = T * .1; x < Wd; x += T * .45) g.fillRect(x, T * .3, T * .1, T * .55); line(g, '#a8784a', T / 14); for (const y of [T * .42, T * .66]) { g.beginPath(); g.moveTo(T * .05, y); g.lineTo(Wd - T * .05, y); g.stroke(); }
      const fc = ['#ff8fb1', '#ffd34f', '#ffffff', '#c3a8ff']; for (let k = 0, x = T * .3; x < Wd; x += T * .45, k++) { g.fillStyle = fc[k % 4]; for (let j = 0; j < 5; j++) { const a = j * Math.PI * 2 / 5; circ(g, x + Math.cos(a) * T * .07, T * .3 + Math.sin(a) * T * .07, T * .06); g.fill(); } g.fillStyle = '#ff9e3d'; circ(g, x, T * .3, T * .04); g.fill(); } break; }
    case 'milkstand': { shadow(g, Wd / 2, Hd - T * .12, Wd * .45, T * .14); g.fillStyle = '#c89460'; line(g, '#9a6a3a', T / 24); rr(g, T * .2, T * .9, Wd - T * .4, Hd - T * 1.05, T * .08); g.fill(); g.stroke();
      g.fillStyle = '#fff'; rr(g, T * .3, T * 1.1, Wd - T * .6, T * .35, T * .06); g.fill(); g.fillStyle = '#5a9fe0'; g.font = `900 ${T * .26}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('milk', Wd / 2, T * 1.29);
      g.fillStyle = '#a8784a'; g.fillRect(T * .25, T * .1, T * .08, T * .85); g.fillRect(Wd - T * .33, T * .1, T * .08, T * .85);
      for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#fff' : '#6ab8f0'; g.beginPath(); g.moveTo(T * .1 + k * (Wd - T * .2) / 5, T * .1); g.lineTo(T * .1 + (k + 1) * (Wd - T * .2) / 5, T * .1); g.lineTo(T * .1 + (k + 1) * (Wd - T * .2) / 5, T * .45); g.quadraticCurveTo(T * .1 + (k + .5) * (Wd - T * .2) / 5, T * .6, T * .1 + k * (Wd - T * .2) / 5, T * .45); g.closePath(); g.fill(); }
      for (let k = 0; k < 3; k++) { const x = T * .55 + k * T * .45; g.fillStyle = '#fff'; line(g, '#9ab8d8', T / 30); rr(g, x, T * .62, T * .24, T * .32, T * .05); g.fill(); g.stroke(); g.fillStyle = '#5a9fe0'; g.fillRect(x + T * .03, T * .58, T * .18, T * .07); } break; }
    case 'windmill': { shadow(g, Wd / 2, Hd - T * .15, Wd * .4, T * .15); g.fillStyle = '#fff6e6'; line(g, '#d6bf99', T / 20); g.beginPath(); g.moveTo(Wd * .25, Hd - T * .1); g.lineTo(Wd * .35, -T * .2); g.lineTo(Wd * .65, -T * .2); g.lineTo(Wd * .75, Hd - T * .1); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#e8605a'; g.beginPath(); g.moveTo(Wd * .3, -T * .2); g.lineTo(Wd / 2, -T * .75); g.lineTo(Wd * .7, -T * .2); g.closePath(); g.fill(); g.fillStyle = '#a86e45'; g.fillRect(Wd / 2 - T * .18, Hd - T * .65, T * .36, T * .55); const a0 = (t || 0) / 900; g.save(); g.translate(Wd / 2, -T * .25); g.rotate(a0); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.fillStyle = '#fffdf7'; g.strokeStyle = '#c9a67a'; g.lineWidth = T / 30; g.fillRect(-T * .1, -T * .95, T * .2, T * .8); g.strokeRect(-T * .1, -T * .95, T * .2, T * .8); } g.restore(); g.fillStyle = '#8f5e33'; circ(g, Wd / 2, -T * .25, T * .08); g.fill(); break; }
    case 'lamp_star': shadow(g, T / 2, T * .86, T * .18, T * .06); g.fillStyle = '#8a7ad6'; g.fillRect(T * .46, -T * .2, T * .08, T * 1.05); g.fillStyle = 'rgba(255,240,160,.4)'; circ(g, T / 2, -T * .35, T * .34); g.fill(); g.fillStyle = '#ffe14f'; g.strokeStyle = '#e5a91c'; g.lineWidth = T / 30; starP(g, T / 2, -T * .35, T * .22); g.fill(); g.stroke(); break;
    case 'carousel': { shadow(g, Wd / 2, Hd - T * .3, Wd * .45, T * .25); g.fillStyle = '#ffe0ec'; line(g, '#f08aa8', T / 20); g.beginPath(); g.ellipse(Wd / 2, Hd - T * .5, Wd * .44, T * .4, 0, 0, Math.PI * 2); g.fill(); g.stroke(); const cs = ['#ffb3cf', '#b3dcff', '#fff09a', '#d6c2ff']; for (let k = 0; k < 4; k++) { const x = Wd * (.2 + k * .2); g.strokeStyle = '#e5b95a'; g.lineWidth = T / 20; g.beginPath(); g.moveTo(x, -T * .2); g.lineTo(x, Hd - T * .55); g.stroke(); g.fillStyle = cs[k]; g.beginPath(); g.ellipse(x, Hd - T * (.9 + (k % 2) * .25), T * .22, T * .14, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; circ(g, x + T * .18, Hd - T * (1.0 + (k % 2) * .25), T * .09); g.fill(); } for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff8fb8'; g.beginPath(); g.moveTo(Wd / 2, -T * .9); g.lineTo(i * Wd / 8, -T * .1); g.lineTo((i + 1) * Wd / 8, -T * .1); g.closePath(); g.fill(); } g.fillStyle = '#ffd34f'; starP(g, Wd / 2, -T * .98, T * .2); g.fill(); break; }
    case 'tree_star': { shadow(g, T / 2, T * .85, T * .32, T * .1); g.fillStyle = '#a06a3e'; g.fillRect(T * .43, T * .4, T * .14, T * .46); g.fillStyle = '#5bb36a'; line(g, '#41913b', T / 24); for (let k = 0; k < 3; k++) { const y = T * (.45 - k * .26), w = T * (.42 - k * .1); g.beginPath(); g.moveTo(T / 2 - w, y + T * .1); g.lineTo(T / 2, y - T * .28); g.lineTo(T / 2 + w, y + T * .1); g.closePath(); g.fill(); g.stroke(); } [['#ff6b7d', .35, .32], ['#6fb6ff', .62, .2], ['#ffe14f', .45, 0]].forEach(([c, x, y]) => { g.fillStyle = c; circ(g, T * x, T * y, T * .05); g.fill(); }); g.fillStyle = '#ffe14f'; g.strokeStyle = '#e5a91c'; g.lineWidth = T / 30; starP(g, T / 2, -T * .38, T * .17); g.fill(); g.stroke(); break; }
    default: g.fillStyle = '#ccc'; g.fillRect(0, 0, Wd, Hd);
  }
}

// パレット・おみせ よう の ちいさな え（canvas に おさまる ように）
export function drawIcon(cv, id, look) {
  const g = cv.getContext('2d'), S = cv.width, p = PART[id];
  g.clearRect(0, 0, S, S);
  if (!p) return;
  if (p.layer === 'ground') {
    const T = S * .7; g.save(); g.translate(S * .15, S * .15); rr(g, 0, 0, T, T, T * .14); g.clip(); drawGround(g, id, 3, 5, T, {}); g.restore();
    g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 2; rr(g, S * .15, S * .15, S * .7, S * .7, S * .1); g.stroke(); return;
  }
  if (p.cat === 'look') {
    const T = S * .4;
    g.save(); g.translate(S * .1, S * .42);
    const lk = { roof: 'red', wall: 'cream', door: 'basic', window: 'square', deco: [] }, v = id.replace(p.kind + '_', ''); if (p.kind === 'deco') lk.deco = [v]; else lk[p.kind] = v;
    houseBody(g, T * 2, T * 2 * .9, T, lk); g.restore(); return;
  }
  const [w, h] = p.custom && look && look.size ? look.size : (p.size || [1, 1]), tall = /house_tall|windmill|carousel/.test(id) ? 2 : /house|school|cafe|moko|shop/.test(id) ? 1.3 : /lamp|swing|tree|statue|well/.test(id) ? .6 : .2;
  const T = Math.min(S * .86 / w, S * .86 / (h + tall));
  g.save(); g.translate((S - w * T) / 2, (S - (h + tall) * T) / 2 + tall * T);
  drawObject(g, { type: id, x: 3, y: 4, r: 0, look, size: look && look.size }, T, 0); g.restore();
}
