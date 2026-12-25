/* じっけん・ミッション・よそう の えらびかた を え で みせる（SVG を コード で かく）。
   SCENE[id]：カード と はじまり の え（160×100）
   CHOICE[id]：よそう の えらびかた の え（100×70、predict.c と おなじ じゅんばん）
   CHECK[id]：たしかめ クイズ の え（100×70、check.c と おなじ じゅんばん）
   え が ない id は いままで どおり もじ だけ で でる。 */

const svg = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const T = (x, y, s, fill = '#fff', size = 9, w = 800) => `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${w}" text-anchor="middle" dominant-baseline="central" font-family="sans-serif">${s}</text>`;

/* ---------- ぶひん ---------- */
// ぼうじしゃく（中心 x,y・ながさ w・あつさ h・まわす r・left='N' なら ひだり が N）
function bar(x, y, w = 50, h = 14, r = 0, left = 'S') {
  const a = left === 'N' ? ['#ef5a5a', '#4f86e8'] : ['#4f86e8', '#ef5a5a'], L = left === 'N' ? ['N', 'S'] : ['S', 'N'];
  return `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-w / 2}" y="${-h / 2}" width="${w / 2}" height="${h}" rx="2" fill="${a[0]}"/><rect x="0" y="${-h / 2}" width="${w / 2}" height="${h}" rx="2" fill="${a[1]}"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2" fill="none" stroke="#3a3a4a" stroke-width="1.4"/><rect x="${-w / 2 + 2}" y="${-h / 2 + 2}" width="${w - 4}" height="2.5" rx="1" fill="#fff" opacity=".35"/>${T(-w / 4, 0, L[0], '#fff', h * .62)}${T(w / 4, 0, L[1], '#fff', h * .62)}</g>`;
}
function nail(x, y, len = 34, r = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M${-len / 2} -1.6 L${len / 2 - 5} -1.6 L${len / 2} 0 L${len / 2 - 5} 1.6 L${-len / 2} 1.6 Z" fill="#9aa0aa" stroke="#555b66" stroke-width="1"/><rect x="${-len / 2 - 2}" y="-4" width="3" height="8" rx="1" fill="#80868f" stroke="#555b66" stroke-width="1"/></g>`;
}
function clip(x, y, s = 1, r = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-12 -3 h20 a3 3 0 0 1 0 6 h-18 a2 2 0 0 1 0 -4 h15" fill="none" stroke="#8d96a3" stroke-width="2" stroke-linecap="round"/></g>`;
}
function plate(x, y, kind, w = 24, h = 18) {
  const c = { copper: ['#e08a50', '#a85a28', 'どう'], aluminum: ['#dfe5ec', '#8d96a3', 'アルミ'] }[kind];
  return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2.5" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.4"/><path d="M${-w / 2 + 3} ${-h / 2 + 3} l5 0 l-5 5z" fill="#fff" opacity=".55"/>${T(0, 1, c[2], kind === 'aluminum' ? '#5a6370' : '#fff', 6.5)}</g>`;
}
function wood(x, y, w = 24, h = 16) {
  return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="2" fill="#dcae6e" stroke="#9a6a34" stroke-width="1.4"/><path d="M${-w / 2 + 3} ${-2} q${w / 4} -4 ${w / 2} 0 t${w / 2 - 6} 0 M${-w / 2 + 3} 3 q${w / 4} -3 ${w / 2} 0 t${w / 2 - 6} 0" fill="none" stroke="#b8844a" stroke-width="1"/></g>`;
}
const paper = (x, y) => `<g transform="translate(${x} ${y}) rotate(-6)"><rect x="-10" y="-12" width="20" height="24" fill="#fff" stroke="#9a9aa8" stroke-width="1.3"/><path d="M-6 -6h12M-6 -1h12M-6 4h8" stroke="#c8c8d4" stroke-width="1.2"/></g>`;
const coin = (x, y, r = 10) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#d9844a" stroke="#9a5a28" stroke-width="1.5"/><circle r="${r * .7}" fill="none" stroke="#b86a34" stroke-width="1"/>${T(0, .5, '10', '#fff', r * .8)}</g>`;
const can = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-10" y="-15" width="20" height="30" rx="3" fill="#dfe5ec" stroke="#8d96a3" stroke-width="1.5"/><ellipse cx="0" cy="-15" rx="10" ry="2.5" fill="#c8d0da" stroke="#8d96a3" stroke-width="1.2"/><rect x="-10" y="-5" width="20" height="10" fill="#7fc8f0"/><rect x="-7" y="-12" width="3" height="24" fill="#fff" opacity=".5"/></g>`;
function compass(x, y, r = 14, ang = -90) {
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="#7a808c" stroke-width="2"/><circle r="${r - 3}" fill="none" stroke="#e0e3e8" stroke-width="1"/><g transform="rotate(${ang})"><path d="M0 -2.5 L${r - 3} 0 L0 2.5z" fill="#ef5a5a"/><path d="M0 -2.5 L${-(r - 3)} 0 L0 2.5z" fill="#4f86e8"/></g><circle r="1.8" fill="#3a3a4a"/></g>`;
}
// うごく ほうこう の やじるし
const arrow = (x1, y1, x2, y2, c = '#f08a20', w = 3) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 5 + w; return `<g stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="${c}"><path d="M${x1} ${y1} L${x2 - Math.cos(a) * h * .6} ${y2 - Math.sin(a) * h * .6}" fill="none"/><path d="M${x2} ${y2} L${x2 - Math.cos(a - .5) * h} ${y2 - Math.sin(a - .5) * h} L${x2 - Math.cos(a + .5) * h} ${y2 - Math.sin(a + .5) * h} Z" stroke-width="1"/></g>`; };
const dash = (x1, y1, x2, y2, c = '#f08a20') => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="2.4" stroke-dasharray="4 3" stroke-linecap="round"/>`;
const ok = (x, y, r = 7) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="#3cae5a" stroke-width="2.6"/></g>`;
const ng = (x, y, r = 6) => `<g transform="translate(${x} ${y})" stroke="#e8504a" stroke-width="2.8" stroke-linecap="round"><path d="M${-r} ${-r} L${r} ${r} M${r} ${-r} L${-r} ${r}"/></g>`;
const ques = (x, y, r = 9, c = '#8a6ac8') => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="${c}" stroke-width="2"/>${T(0, .5, '?', c, r * 1.3, 900)}</g>`;
const sparks = (x, y, r = 22, c = '#f0c020') => [0, 45, 90, 135, 180, 225, 270, 315].map(a => { const k = a * Math.PI / 180; return `<path d="M${x + Math.cos(k) * r * .7} ${y + Math.sin(k) * r * .7} L${x + Math.cos(k) * r} ${y + Math.sin(k) * r}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`; }).join('');
const glass = (x, y, w, h) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#bfe6ff" opacity=".55" stroke="#6fb2e0" stroke-width="1.6"/><path d="M${x + 2} ${y + 10} l${w - 4} -6 M${x + 2} ${y + 24} l${w - 4} -6" stroke="#fff" stroke-width="1.4" opacity=".8"/></g>`;
// さわれない しるし（て に ばつ）
const noHand = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 6 v-9 a1.6 1.6 0 0 1 3.2 0 v5 v-8 a1.6 1.6 0 0 1 3.2 0 v8 v-6 a1.6 1.6 0 0 1 3.2 0 v7 v-3 a1.6 1.6 0 0 1 3.2 0 v6 q0 7 -7 7 h-1 q-5 0 -8 -5 l-3 -5 a1.6 1.6 0 0 1 2.6 -1.8z" fill="#ffe0c8" stroke="#b07a5a" stroke-width="1.1"/><circle r="11" fill="none" stroke="#e8504a" stroke-width="2.4"/><path d="M-8 -8 L8 8" stroke="#e8504a" stroke-width="2.4"/></g>`;

/* でんき の ぶひん */
function bulb(x, y, lit = false, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${lit ? `<circle cy="-6" r="17" fill="#fff6a0" opacity=".75"/>${sparks(0, -6, 24)}` : ''}<circle cy="-6" r="10" fill="${lit ? '#fff1a0' : '#eef2f6'}" stroke="${lit ? '#e0a020' : '#9aa3ad'}" stroke-width="1.8"/><path d="M-3 -5 l1.5 -4 1.5 4 1.5 -4 1.5 4" fill="none" stroke="${lit ? '#e07a20' : '#9aa3ad'}" stroke-width="1.3" stroke-linejoin="round" transform="translate(-1.5 0)"/><rect x="-6" y="3" width="12" height="8" rx="1.5" fill="#c9c9c9" stroke="#888" stroke-width="1.4"/><path d="M-6 6h12M-6 9h12" stroke="#999" stroke-width=".9"/><circle cx="-4" cy="11" r="1.6" fill="#666"/><circle cx="4" cy="11" r="1.6" fill="#666"/></g>`;
}
// かんでんち（よこむき。ひだり が －、みぎ が ＋）
function battery(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-20" y="-8" width="36" height="16" rx="3" fill="#3a3a4a" stroke="#22222c" stroke-width="1.4"/><rect x="-6" y="-8" width="22" height="16" rx="2" fill="#f0b030"/><rect x="16" y="-3.5" width="4" height="7" rx="1" fill="#b8b8c0" stroke="#666" stroke-width="1"/>${T(-13, 0, '－', '#fff', 9)}${T(6, .5, '＋', '#7a4a10', 9)}</g>`;
}
const wire = (d, c = '#e8504a') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
function sw(x, y, on = true) {
  return `<g transform="translate(${x} ${y})"><rect x="-13" y="-4" width="26" height="9" rx="2" fill="#d9e0e8" stroke="#7a808c" stroke-width="1.3"/><circle cx="-8" cy="0" r="2" fill="#555"/><circle cx="8" cy="0" r="2" fill="#555"/><path d="M-8 0 L${on ? '8 0' : '6 -9'}" stroke="#333" stroke-width="2.4" stroke-linecap="round"/></g>`;
}
const pencil = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-16" y="-3.5" width="26" height="7" fill="#f0c040" stroke="#a07a20" stroke-width="1"/><path d="M10 -3.5 L18 0 L10 3.5z" fill="#f2d7a8" stroke="#a07a20" stroke-width="1"/><path d="M15 -1.3 L18 0 L15 1.3z" fill="#333"/><rect x="-19" y="-3.5" width="4" height="7" rx="1" fill="#f08aa0"/></g>`;
const chop = (x, y) => `<g transform="translate(${x} ${y}) rotate(-8)"><rect x="-22" y="-5" width="44" height="3.6" rx="1.5" fill="#e8c48a" stroke="#a8844a" stroke-width="1"/><rect x="-22" y="1" width="44" height="3.6" rx="1.5" fill="#e8c48a" stroke="#a8844a" stroke-width="1"/></g>`;
const foil = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-16 -10 l9 -3 9 4 8 -3 6 5 -2 9 3 8 -8 4 -9 -3 -9 3 -6 -6 2 -8z" fill="#e6ebf0" stroke="#8d96a3" stroke-width="1.3" stroke-linejoin="round"/><path d="M-8 -4 l6 3 5 -3 M-6 5 l7 -2" stroke="#fff" stroke-width="1.4"/></g>`;
const eraser = (x, y) => `<g transform="translate(${x} ${y}) rotate(-6)"><rect x="-15" y="-8" width="30" height="16" rx="2.5" fill="#fff" stroke="#9a9aa8" stroke-width="1.3"/><rect x="-6" y="-8" width="21" height="16" fill="#7fb0f0"/>${T(4.5, 0, 'けし', '#fff', 6)}</g>`;
function house(x, y, lit) {
  return `<g transform="translate(${x} ${y})"><path d="M-34 -8 L0 -34 L34 -8" fill="#c8a0e8" stroke="#8a6ac8" stroke-width="2" stroke-linejoin="round"/><rect x="-28" y="-9" width="56" height="42" fill="${lit ? '#fff7d0' : '#3d3a5a'}" stroke="#8a6ac8" stroke-width="2"/>${bulb(0, 6, lit, .8)}</g>`;
}
const desk = (w = 160, h = 100, c = '#eaf5e6', st = '#9cc69a') => `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="8" fill="${c}" stroke="${st}" stroke-width="2"/><path d="M${w / 4} 4v${h - 8}M${w / 2} 4v${h - 8}M${w * 3 / 4} 4v${h - 8}M4 ${h / 3}h${w - 8}M4 ${h * 2 / 3}h${w - 8}" stroke="${st}" stroke-width=".6" opacity=".55"/>`;
const sandbox = (x, y, w, h) => `<g><ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h / 2}" fill="#f2dca0" stroke="#c8a860" stroke-width="2"/>${[...Array(18)].map((_, i) => `<circle cx="${x + Math.cos(i * 2.4) * w * .38 * ((i % 3 + 1) / 3)}" cy="${y + Math.sin(i * 2.4) * h * .36 * ((i % 3 + 1) / 3)}" r="1" fill="#c8a860"/>`).join('')}</g>`;

/* ---------- じっけん・ミッション の え ---------- */
export const SCENE = {
  M01: svg('0 0 160 100', desk() + bar(34, 50, 46, 14, 0, 'S') + arrow(62, 50, 74, 50) +
    nail(104, 22, 30) + clip(140, 22) + plate(96, 52, 'copper') + plate(130, 52, 'aluminum') + wood(98, 80) + paper(132, 80) +
    ques(108, 44, 6) + ques(142, 44, 6)),
  M02: svg('0 0 160 100', desk() + bar(42, 50, 52, 16, 0, 'S') + bar(118, 50, 52, 16, 0, 'N') + ques(80, 30, 11) + dash(70, 50, 90, 50, '#8a6ac8')),
  MM01: svg('0 0 160 100', desk() + bar(46, 50, 46, 14, 90, 'N') + arrow(30, 82, 30, 60, '#f08a20', 2.4) + glass(66, 10, 10, 80) + clip(106, 50, 1.3) + dash(118, 50, 146, 50) + arrow(140, 50, 150, 50, '#f08a20', 2.4) + noHand(118, 22, .9)),
  MM02: svg('0 0 160 100', desk() + bar(38, 50, 46, 14, 0, 'N') + bar(110, 50, 46, 14, 0, 'S') + dash(136, 50, 150, 50) + arrow(146, 50, 154, 50, '#f08a20', 2.4) + noHand(110, 24, .9)),
  MM03: svg('0 0 160 100', desk(160, 100, '#f6efe0', '#d8c8a0') + sandbox(80, 60, 110, 56) + nail(58, 62, 26, 18) + clip(98, 72) + wood(104, 50, 18, 12) + coin(70, 46, 6) + bar(124, 18, 42, 13, 0, 'S') + arrow(76, 32, 100, 18, '#f08a20', 2.4) + noHand(36, 30, .8)),
  free_magnet: svg('0 0 160 100', desk() + bar(46, 40, 46, 14, -15, 'S') + bar(54, 74, 40, 12, 10, 'N') + nail(110, 22, 30, 10) + clip(140, 46) + compass(110, 66, 15, -30) + plate(140, 80, 'copper', 18, 14) + wood(138, 18, 16, 12)),
  E01: svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + battery(48, 62, 1.3) + bulb(112, 52, false, 1.4) + dash(76, 62, 100, 70, '#e8504a') + dash(20, 62, 20, 86, '#e8504a') + dash(20, 86, 120, 86, '#e8504a') + ques(80, 28, 11, '#e0a020')),
  E03: svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + battery(40, 74, 1.1) + bulb(120, 40, false, 1.2) + wire('M64 74 H128 V54') + wire('M18 74 V20 H60') + pencil(80, 20) + wire('M98 20 H112 V54') + ques(80, 44, 10, '#e0a020')),
  EM01: svg('0 0 160 100', desk(160, 100, '#efeaff', '#c8b8e8') + house(56, 58, false) + battery(124, 74, 1.1) + arrow(118, 40, 84, 50, '#f0b030', 2.6) + sparks(124, 40, 10)),
  EM02: svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + bulb(48, 46, true, 1.1) + bulb(116, 46, false, 1.1) + sw(48, 80, true) + sw(116, 80, false) + arrow(70, 60, 94, 60, '#8a6ac8', 2.4) + arrow(94, 68, 70, 68, '#8a6ac8', 2.4)),
  EM03: svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + wire('M30 22 H104 M30 22 V84 H58 M56 70 H130 V84 H102 M56 22 V29 M56 58 V70 M104 22 V29 M104 58 V70') + battery(80, 84, 1.1) + bulb(56, 46, true, 1.1) + bulb(104, 46, false, 1.1) + ng(104, 40, 9)),
  free_electricity: svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + battery(44, 72, 1.2) + bulb(110, 44, true, 1.2) + sw(110, 80, true) + wire('M68 72 H96 V80') + wire('M124 80 H140 V56 H116') + wire('M20 72 V22 H104 V34')),
};

export const CHOICE = {
  M01: [
    svg('0 0 100 70', bar(14, 35, 44, 13, 90, 'N') + nail(54, 14, 30) + plate(46, 42, 'copper', 24, 18) + plate(80, 42, 'aluminum', 24, 18) + ok(84, 14, 6) + ok(46, 62, 5.5) + ok(80, 62, 5.5)),
    svg('0 0 100 70', bar(14, 35, 44, 13, 90, 'N') + nail(54, 14, 30) + plate(46, 42, 'copper', 24, 18) + plate(80, 42, 'aluminum', 24, 18) + ok(84, 14, 6) + ng(46, 62, 5) + ng(80, 62, 5)),
    svg('0 0 100 70', bar(22, 35, 44, 13, 90, 'N') + plate(64, 40, 'copper', 30, 22) + ques(64, 13, 9)),
  ],
  M02: [
    svg('0 0 100 70', bar(26, 35, 38, 13, 0, 'S') + bar(74, 35, 38, 13, 0, 'N') + arrow(30, 56, 46, 56, '#3cae5a', 2.4) + arrow(70, 56, 54, 56, '#3cae5a', 2.4)),
    svg('0 0 100 70', bar(26, 35, 38, 13, 0, 'S') + bar(74, 35, 38, 13, 0, 'N') + arrow(44, 56, 26, 56, '#e8504a', 2.4) + arrow(56, 56, 74, 56, '#e8504a', 2.4)),
    svg('0 0 100 70', bar(26, 35, 38, 13, 0, 'S') + bar(74, 35, 38, 13, 0, 'N') + T(50, 58, '・・・', '#9a9aa8', 12)),
  ],
  E01: [
    svg('0 0 100 70', battery(34, 44, 1) + bulb(74, 40, false, 1)),
    svg('0 0 100 70', battery(34, 54, 1) + bulb(70, 30, true, .9) + wire('M54 54 H74 V40') + wire('M14 54 V16 H66 V40')),
    svg('0 0 100 70', battery(34, 54, 1) + bulb(74, 34, false, 1) + wire('M54 54 H78 V44')),
  ],
  E03: [
    svg('0 0 100 70', battery(24, 56, .9) + wire('M42 56 H82 V40') + pencil(50, 18) + wire('M6 56 V18 H32 M68 18 H76 V30') + bulb(80, 34, true, .85)),
    svg('0 0 100 70', battery(24, 56, .9) + wire('M42 56 H82 V40') + pencil(50, 18) + wire('M6 56 V18 H32 M68 18 H76 V30') + bulb(80, 34, false, .85)),
    svg('0 0 100 70', pencil(50, 40, -10) + ques(50, 14, 8, '#e0a020')),
  ],
};

export const CHECK = {
  M01: [svg('0 0 100 70', coin(50, 35, 18)), svg('0 0 100 70', nail(50, 35, 60, -10)), svg('0 0 100 70', can(50, 35).replace('translate(50 35)', 'translate(50 35) scale(1.5)'))],
  M02: [
    svg('0 0 100 70', bar(26, 35, 38, 13, 0, 'N') + bar(74, 35, 38, 13, 0, 'S') + arrow(30, 56, 46, 56, '#3cae5a', 2.4) + arrow(70, 56, 54, 56, '#3cae5a', 2.4)),
    svg('0 0 100 70', bar(26, 35, 38, 13, 0, 'N') + bar(74, 35, 38, 13, 0, 'S') + arrow(44, 56, 26, 56, '#e8504a', 2.4) + arrow(56, 56, 74, 56, '#e8504a', 2.4)),
    svg('0 0 100 70', bar(31, 35, 38, 13, 0, 'N') + bar(69, 35, 38, 13, 0, 'S') + T(50, 58, 'ぴたっ', '#8a6ac8', 9)),
  ],
  E01: [
    svg('0 0 100 70', battery(34, 54, 1) + bulb(74, 30, true, .9) + wire('M54 54 H78 V40') + wire('M14 54 V16 H40 M50 16 H70 V40')),
    svg('0 0 100 70', battery(34, 54, 1) + bulb(74, 30, false, .9) + wire('M54 54 H78 V40') + wire('M14 54 V16 H40 M50 16 H70 V40')),
    svg('0 0 100 70', battery(34, 54, 1) + bulb(74, 30, true, 1.1) + wire('M54 54 H78 V40') + wire('M14 54 V16 H40 M50 16 H70 V40') + sparks(74, 24, 30, '#f08a20')),
  ],
  E03: [svg('0 0 100 70', foil(50, 35).replace('translate(50 35)', 'translate(50 35) scale(1.5)')), svg('0 0 100 70', chop(50, 35).replace('rotate(-8)', 'rotate(-8) scale(1.4)')), svg('0 0 100 70', eraser(50, 35).replace('rotate(-6)', 'rotate(-6) scale(1.6)'))],
};

// ミッション の「やること」「さわれない」しるし（ちいさい え）
export const ICON = {
  goal: svg('0 0 24 24', '<circle cx="12" cy="12" r="10" fill="#fff" stroke="#e8504a" stroke-width="2.4"/><circle cx="12" cy="12" r="6" fill="#fff" stroke="#e8504a" stroke-width="2.4"/><circle cx="12" cy="12" r="2.4" fill="#e8504a"/>'),
  rule: svg('-12 -12 24 24', noHand(0, 0, .95)),
  note: svg('0 0 24 24', '<circle cx="12" cy="12" r="10" fill="#ffd34f" stroke="#e0a020" stroke-width="2"/><path d="M12 6v8" stroke="#7a4a10" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="18" r="1.8" fill="#7a4a10"/>'),
};

export const scene = id => SCENE[id] || '';

/* ---------- やりかた の え（うごく。SVG の アニメーション） ---------- */
// ゆび（ゆびさき が 0,0）
const finger = (c = '#ffe0c8') => `<path d="M0 0c-1.8 0-3 1.4-3 3v11l-3.5-2.6c-1.8-1.3-4.2.9-2.8 2.8l6.8 8.8h11.5l2.8-9.5v-6c0-1.8-3-1.8-3 0v-1c0-1.8-3-1.8-3 0v-1c0-1.8-3-1.8-3 0V3c0-1.6-1.2-3-2.8-3z" fill="${c}" stroke="#b07a5a" stroke-width="1.2" stroke-linejoin="round"/>`;
const anim = (values, dur = 2.6, kt = '0;.15;.6;.85;1') => `<animateTransform attributeName="transform" type="translate" values="${values}" keyTimes="${kt}" dur="${dur}s" repeatCount="indefinite"/>`;
// もの を ゆび で はこぶ（from → to、とまって もどる）
const carry = (obj, fx, fy, tx, ty, dur) => `<g>${anim(`${fx} ${fy};${fx} ${fy};${tx} ${ty};${tx} ${ty};${fx} ${fy}`, dur)}${obj}<g transform="translate(4 3)">${finger()}</g></g>`;
const tapAt = (x, y, dur = 1.4) => `<g transform="translate(${x} ${y})"><circle r="6" fill="none" stroke="#f08a20" stroke-width="2"><animate attributeName="r" values="2;9;9" keyTimes="0;.5;1" dur="${dur}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;0" keyTimes="0;.5;1" dur="${dur}s" repeatCount="indefinite"/></circle><g transform="translate(2 2)">${finger()}</g></g>`;
const HB = (body, bg = '#f4fbf2') => svg('0 0 120 72', `<rect x="1" y="1" width="118" height="70" rx="10" fill="${bg}" stroke="#d8e8d4" stroke-width="1.5"/>${body}`);

const howWire = (lit = true) => HB(battery(32, 50, 1) + bulb(92, 30, false, 1) + `<g opacity="0">${bulb(92, 30, true, 1)}<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.7;.75;1" dur="3s" repeatCount="indefinite"/></g>` +
  `<circle cx="52" cy="50" r="3.2" fill="#e8504a"/><circle cx="96" cy="41" r="3.2" fill="#e8504a"/><circle cx="12" cy="50" r="3.2" fill="#3a3a4a"/><circle cx="88" cy="41" r="3.2" fill="#3a3a4a"/>` +
  `<path d="M52 50 H96 V41" fill="none" stroke="#e8504a" stroke-width="2.6" stroke-dasharray="60" stroke-dashoffset="60"><animate attributeName="stroke-dashoffset" values="60;60;0;0" keyTimes="0;.1;.35;1" dur="3s" repeatCount="indefinite"/></path>` +
  `<path d="M12 50 V62 H80 V48 L88 41" fill="none" stroke="#3a3a4a" stroke-width="2.6" stroke-dasharray="110" stroke-dashoffset="110"><animate attributeName="stroke-dashoffset" values="110;110;0;0" keyTimes="0;.4;.65;1" dur="3s" repeatCount="indefinite"/></path>` +
  `<g>${anim('52 50;96 41;12 50;88 41;88 41', 3, '0;.35;.4;.65;1')}<g transform="translate(1 1)">${finger()}</g></g>`, '#fffaf0');

export const HOW = {
  M01: HB(nail(98, 36, 26) + clip(98, 56, .8) + carry(bar(0, 0, 34, 11, 0, 'S'), 26, 36, 70, 36)),
  M02: HB(bar(92, 36, 36, 12, 0, 'N') + carry(bar(0, 0, 36, 12, 0, 'S'), 22, 36, 50, 36)),
  rotate: HB(`<g transform="translate(46 36)"><g>${bar(0, 0, 40, 13, 0, 'S')}<animateTransform attributeName="transform" type="rotate" values="0;0;180;180" keyTimes="0;.3;.7;1" dur="2.6s" repeatCount="indefinite"/></g></g><g transform="translate(96 36)"><circle r="13" fill="#fff" stroke="#8a6ac8" stroke-width="2"/>${T(0, .5, '↻', '#8a6ac8', 16, 900)}</g>` + tapAt(98, 38, 2.6)),
  E01: howWire(),
  E03: HB(battery(30, 58, .8) + `<path d="M46 58 H100 V44" fill="none" stroke="#e8504a" stroke-width="2.4"/><path d="M14 58 V22 H34" fill="none" stroke="#e8504a" stroke-width="2.4"/>` + `<rect x="34" y="17" width="8" height="10" rx="2" fill="#9aa0aa" stroke="#555b66"/><rect x="74" y="17" width="8" height="10" rx="2" fill="#9aa0aa" stroke="#555b66"/><path d="M82 22 H92 V30" fill="none" stroke="#e8504a" stroke-width="2.4"/>` + bulb(96, 36, false, .7) + carry(pencil(0, 0), 58, 52, 58, 22, 2.6), '#fffaf0'),
  MM01: HB(glass(56, 6, 8, 60) + `<g>${anim('84 52;84 52;84 22;84 22;84 52')}${clip(0, 0, 1.1)}</g>` + carry(bar(0, 0, 34, 11, 90, 'N'), 36, 52, 36, 22)),
  MM03: HB(sandbox(52, 40, 80, 46) + `<g>${anim('48 44;48 44;48 44;100 18;48 44', 3, '0;.3;.45;.85;1')}${nail(0, 0, 22, 15)}</g>` + `<g>${anim('100 12;48 34;48 34;100 12;100 12', 3, '0;.3;.45;.85;1')}${bar(0, 0, 32, 10, 0, 'S')}<g transform="translate(4 3)">${finger()}</g></g>`, '#fbf6ea'),
  EM02: HB(sw(40, 44, true) + bulb(90, 36, false, 1) + `<g>${bulb(90, 36, true, 1)}<animate attributeName="opacity" values="1;1;0;0;1" keyTimes="0;.45;.5;.95;1" dur="2.8s" repeatCount="indefinite"/></g>` + tapAt(46, 46, 1.4), '#fffaf0'),
  add: HB(`<rect x="6" y="10" width="26" height="52" rx="6" fill="#fff" stroke="#d8cdea" stroke-width="1.5"/>` + bar(19, 22, 18, 7, 0, 'S') + nail(19, 38, 16) + clip(19, 52, .6) + carry(bar(0, 0, 30, 10, 0, 'S'), 19, 22, 80, 36)),
};
HOW.MM02 = HOW.rotate; HOW.EM01 = HOW.E01; HOW.EM03 = HOW.E01; HOW.free_magnet = HOW.add;
HOW.free_electricity = HB(`<rect x="6" y="10" width="26" height="52" rx="6" fill="#fff" stroke="#f0dfb8" stroke-width="1.5"/>` + battery(19, 24, .5) + bulb(19, 48, false, .55) + carry(bulb(0, 0, false, .8), 19, 48, 84, 40), '#fffaf0');

/* ---------- けっか の しるし（ためした もの の いちらん） ---------- */
export const MARK = {
  yes: svg('0 0 24 24', '<circle cx="12" cy="12" r="9" fill="none" stroke="#e0407a" stroke-width="3.4"/>'),
  no: svg('0 0 24 24', '<path d="M5 5 L19 19 M19 5 L5 19" stroke="#3a7ac8" stroke-width="3.4" stroke-linecap="round"/>'),
  wait: svg('0 0 24 24', '<circle cx="12" cy="12" r="10" fill="#f1ecf6"/><text x="12" y="13" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="900" fill="#b8a8cc" font-family="sans-serif">?</text>'),
  lit: svg('0 0 24 24', bulb(12, 15, true, .7)),
  dark: svg('0 0 24 24', bulb(12, 15, false, .7)),
};

/* ---------- でんじしゃく ---------- */
// コイル（中心 x,y）。on なら N・S の しるし（Nr：みぎ が N）
function coilP(x, y, s = 1, on = false, Nr = true) {
  let w = '';
  for (let i = 1; i < 10; i++) w += `<path d="M${-18 + 36 * i / 10 - .8} -9 L${-18 + 36 * i / 10 + .8} 9" stroke="#a8642a" stroke-width="1.1" opacity=".8"/>`;
  const tag = (cx, n) => `<g transform="translate(${cx} -12)"><circle r="5.5" fill="${n === 'N' ? '#ef5a5a' : '#4f86e8'}" stroke="#fff" stroke-width="1.2"/>${T(0, .3, n, '#fff', 6.5)}</g>`;
  return `<g transform="translate(${x} ${y}) scale(${s})">${on ? `<circle r="30" fill="#ffb060" opacity=".22"/>` : ''}<rect x="-27" y="-4.5" width="54" height="9" rx="2" fill="#a9b0ba" stroke="#5d6673" stroke-width="1"/><rect x="-30" y="-7" width="4" height="14" rx="1" fill="#8d96a3" stroke="#4d5663" stroke-width="1"/><rect x="-18" y="-9" width="36" height="18" rx="3" fill="#e7a15a" stroke="#a8642a" stroke-width="1.2"/>${w}${on ? tag(Nr ? 33 : -33, 'N') + tag(Nr ? -33 : 33, 'S') : ''}</g>`;
}
SCENE.E04 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + coilP(70, 40, 1.1, true, true) + clip(122, 36, 1) + clip(124, 46, 1, 15) + arrow(140, 30, 128, 34, '#f08a20', 2.2) + battery(46, 82, 1) + sw(110, 84, true) + wire('M70 82 H97') + wire('M123 84 H140 V58 H96 V52') + wire('M24 82 H14 V58 H48 V52'));
SCENE.EM04 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + `<rect x="108" y="10" width="46" height="40" rx="6" fill="#ffd68c" opacity=".55" stroke="#d0902a" stroke-width="2" stroke-dasharray="5 4"/>` + T(131, 18, 'はこ', '#a8701a', 8) + clip(20, 22) + clip(24, 32, 1, 20) + clip(18, 42, 1, -15) + coilP(74, 30, .9, true, false) + clip(43, 30, .9, 90) + dash(96, 30, 118, 30) + arrow(112, 30, 122, 30, '#f08a20', 2.2) + noHand(22, 64, .8) + battery(60, 84, .9) + sw(118, 84, true));
SCENE.EM05 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + coilP(64, 42, 1.1, true, true) + compass(124, 42, 16, 0) + `<path d="M106 18 a22 22 0 0 1 36 0" fill="none" stroke="#8a6ac8" stroke-width="2.4"/><path d="M142 18 l-1 -7 l-5 5z" fill="#8a6ac8"/>` + battery(64, 84, 1) + wire('M88 84 H96 V58 H82 V56') + wire('M40 84 H30 V58 H46 V56'));
SCENE.EM06 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + coilP(56, 42, 1.1, true, true) + clip(130, 42, 1.1) + dash(122, 52, 100, 52) + arrow(104, 52, 96, 52, '#f08a20', 2.2) + T(80, 16, '100かい → 200かい', '#a8642a', 8) + battery(46, 84, .9) + battery(96, 84, .9) + T(126, 84, '＋1こ', '#3a8a4a', 9));
SCENE.free_electricity = SCENE.free_electricity.replace('</svg>', `${coilP(40, 22, .55, false)}</svg>`);
CHOICE.E04 = [
  svg('0 0 100 70', coilP(38, 35, .9, true) + clip(78, 33, 1) + arrow(92, 46, 80, 46, '#3cae5a', 2.2)),
  svg('0 0 100 70', coilP(34, 35, .9, true) + clip(80, 35, 1) + T(80, 52, '・・・', '#9a9aa8', 12)),
  svg('0 0 100 70', coilP(34, 35, .9, false) + clip(80, 35, 1) + ques(80, 14, 8)),
];
CHECK.E04 = [
  svg('0 0 100 70', coilP(36, 30, .9, false) + clip(76, 40, 1, 30) + arrow(66, 22, 82, 22, '#9a9aa8', 2) + T(50, 60, 'OFF', '#9a9aa8', 9)),
  svg('0 0 100 70', coilP(40, 35, .9, true) + sparks(40, 35, 34, '#f08a20') + T(50, 62, 'OFF', '#9a9aa8', 9)),
  svg('0 0 100 70', coilP(36, 35, .9, true) + clip(72, 35, 1) + T(50, 60, 'OFF', '#9a9aa8', 9)),
];
HOW.E04 = HB(coilP(46, 30, .85, false) + `<g opacity="0">${coilP(46, 30, .85, true)}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.3;.32;.85;.87" dur="3s" repeatCount="indefinite"/></g>` + `<g>${anim('100 30;100 30;84 30;84 30;100 30', 3, '0;.32;.4;.85;1')}${clip(0, 0, .9)}</g>` + sw(30, 60, false) + `<g opacity="0">${sw(30, 60, true)}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.3;.32;.85;.87" dur="3s" repeatCount="indefinite"/></g>` + tapAt(36, 62, 3), '#fffaf0');
HOW.EM04 = HB(`<rect x="82" y="6" width="34" height="30" rx="5" fill="#ffd68c" opacity=".55" stroke="#d0902a" stroke-dasharray="4 3"/>` + `<g>${anim('34 46;34 46;84 20;84 20;34 46', 3.2)}${clip(-27, 0, .8, 90)}${coilP(0, 0, .6, true, false)}<g transform="translate(6 4)">${finger()}</g></g>`, '#fffaf0');
HOW.EM05 = howWire();
HOW.EM06 = HB(coilP(40, 30, .9, false) + `<g transform="translate(92 26)"><rect x="-20" y="-10" width="40" height="20" rx="8" fill="#ffd34f" stroke="#d8a820" stroke-width="1.5"/>${T(0, .5, '200', '#6a4a00', 9)}</g>` + tapAt(96, 30, 1.6) + battery(40, 60, .6) + `<g opacity="0">${battery(78, 60, .6)}<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.5;.55;1" dur="3.2s" repeatCount="indefinite"/></g>`, '#fffaf0');

/* ---------- LED・けんりゅうけい・でんあつけい ---------- */
// LED（中心 x,y。lit で ひかる。ひだり の ながい あし が ＋）
function ledP(x, y, lit = false, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${lit ? `<circle cy="-8" r="16" fill="#ff7080" opacity=".35"/>${sparks(0, -8, 22, '#ff5a6a')}` : ''}<path d="M-4 2 L-7 16 M4 2 L6 11" stroke="#9aa3ae" stroke-width="1.8" stroke-linecap="round"/><path d="M-8 2 V-8 A8 8 0 0 1 8 -8 V2 Z" fill="${lit ? '#ff6a7a' : '#ffc0c8'}" stroke="#c0505a" stroke-width="1.4"/><rect x="-10" y="1" width="20" height="3.5" rx="1" fill="#ffb0b8" stroke="#c0505a" stroke-width="1"/><rect x="-5" y="-12" width="2" height="8" fill="#fff" opacity=".6"/>${T(-12, 12, '＋', '#c0505a', 7)}</g>`;
}
// メーター（けんりゅうけい／でんあつけい。d：はり -1〜1）
function meterP(x, y, d = 0, s = 1, kind = 'A') {
  const a = (-90 + d * 50) * Math.PI / 180;
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-22" y="-17" width="44" height="32" rx="5" fill="#f4f6fa" stroke="#7a8494" stroke-width="1.6"/><path d="M-16 4 A17 17 0 0 1 16 4" fill="none" stroke="#c8ced8" stroke-width="4"/>${T(0, -9, '0', '#6a7484', 5.5)}<path d="M0 9 L${(Math.cos(a) * 17).toFixed(1)} ${(9 + Math.sin(a) * 17).toFixed(1)}" stroke="${kind === 'V' ? '#3a6ac8' : '#e2483d'}" stroke-width="2" stroke-linecap="round"/><circle cy="9" r="2" fill="#555"/>${T(0, 12.5, kind === 'V' ? 'V' : '', '#3a6ac8', 5)}</g>`;
}
const flipBtn = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-17" y="-9" width="34" height="18" rx="8" fill="#ffd34f" stroke="#d8a820" stroke-width="1.5"/>${T(0, .5, '⇄', '#6a4a00', 11, 900)}</g>`;
const B2 = (x, y, s = .8) => battery(x, y, s) + battery(x + 34 * s, y, s);

SCENE.E05 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + ledP(52, 44, false, 1.4) + ledP(112, 44, true, 1.4) + arrow(70, 44, 92, 44, '#8a6ac8', 2.4) + T(80, 32, '⇄', '#8a6ac8', 12, 900) + B2(54, 84, .9));
SCENE.E06 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + meterP(50, 40, -.6, 1.3) + meterP(112, 40, .6, 1.3) + T(81, 40, '⇄', '#8a6ac8', 12, 900) + battery(50, 84, .9) + bulb(112, 88, true, .7));
SCENE.EM07 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + ledP(40, 34, true, 1.1) + meterP(40, 72, .25, .9) + bulb(118, 34, true, 1.1) + meterP(118, 72, .85, .9) + T(80, 50, '？', '#8a6ac8', 16, 900));
SCENE.EM08 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + ledP(50, 40, false, 1.3) + battery(50, 82, .9) + arrow(76, 50, 96, 50, '#8a6ac8', 2.4) + ledP(122, 40, true, 1.3) + B2(108, 82, .7));
SCENE.EM09 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + meterP(44, 38, .3, 1.2, 'V') + T(44, 62, '1.5V', '#3a6ac8', 9) + battery(44, 82, .8) + meterP(116, 38, .6, 1.2, 'V') + T(116, 62, '3V', '#3a6ac8', 9) + B2(102, 82, .7));
CHOICE.E05 = [
  svg('0 0 100 70', ledP(50, 38, true, 1.3)),
  svg('0 0 100 70', ledP(50, 38, false, 1.3) + T(76, 20, '・・・', '#9a9aa8', 12)),
  svg('0 0 100 70', ledP(50, 38, false, 1.3) + ques(78, 18, 8)),
];
CHECK.E05 = [
  svg('0 0 100 70', ledP(34, 36, true, 1.1) + ok(34, 62, 5) + ledP(70, 36, false, 1.1) + ng(70, 62, 4)),
  svg('0 0 100 70', battery(50, 50, .7) + `<path d="M12 50 q0 -40 38 -40 q38 0 38 40" fill="none" stroke="#e8504a" stroke-width="2.6"/>`),
  svg('0 0 100 70', battery(32, 36, .7) + `<g transform="translate(72 36)"><rect x="-14" y="-8" width="28" height="16" rx="3" fill="#7fc8f0" stroke="#3a7ac8"/></g>`),
];
CHOICE.E06 = [
  svg('0 0 100 70', meterP(30, 35, .6, 1) + meterP(72, 35, -.6, 1)),
  svg('0 0 100 70', meterP(30, 35, .6, 1) + meterP(72, 35, .6, 1)),
  svg('0 0 100 70', meterP(30, 35, .6, 1) + meterP(72, 35, 0, 1)),
];
CHECK.E06 = [
  svg('0 0 100 70', meterP(50, 32, .6, 1.2) + arrow(30, 60, 70, 60, '#f0c020', 2.4)),
  svg('0 0 100 70', battery(36, 36, .8) + `<circle cx="74" cy="36" r="10" fill="#f0b030"/><circle cx="74" cy="36" r="10" fill="none" stroke="#a87a20"/>`),
  svg('0 0 100 70', `<path d="M12 40 q20 -20 40 0 t40 0" fill="none" stroke="#e8504a" stroke-width="2.6"/>` + arrow(14, 58, 88, 58, '#9a9aa8', 2)),
];
const howFlip = obj => HB(obj(false) + `<g opacity="0">${obj(true)}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.4;.42;.9;.92" dur="3s" repeatCount="indefinite"/></g>` + flipBtn(92, 52) + tapAt(96, 54, 3), '#fffaf0');
HOW.E05 = howFlip(on => ledP(44, 34, on, 1.3));
HOW.E06 = howFlip(on => meterP(44, 26, on ? -.6 : .6, 1) + battery(44, 58, .7));
HOW.EM07 = HB(battery(26, 56, .6) + meterP(60, 26, .3, .8) + ledP(98, 32, true, .9) + wire('M38 56 H60 V40') + wire('M74 26 H94 V40') + wire('M14 56 V64 H102 V44'), '#fffaf0');
HOW.EM08 = HB(ledP(88, 30, false, 1.1) + `<g opacity="0">${ledP(88, 30, true, 1.1)}<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.55;.6;1" dur="3s" repeatCount="indefinite"/></g>` + battery(30, 54, .6) + carry(battery(0, 0, .6), 22, 20, 54, 54, 3), '#fffaf0');
HOW.EM09 = HB(meterP(60, 24, .3, .9, 'V') + battery(60, 56, .7) + wire('M42 56 V36 H48', '#3a3a4a') + wire('M76 56 V36 H72'), '#fffaf0');

/* ---------- モーター ---------- */
// モーター（中心 x,y。dir：1 みぎ まわり・-1 ひだり・0 とまる。spin で うごく）
function motorP(x, y, s = 1, dir = 0, spin = true, dur = 0.8) {
  const blades = [0, 120, 240].map((a, k) => `<ellipse cx="0" cy="-8" rx="4" ry="8" transform="rotate(${a})" fill="${['#ef5a5a', '#4f86e8', '#f2b632'][k]}" stroke="rgba(0,0,0,.35)" stroke-width=".8"/>`).join('');
  const rot = dir && spin ? `<animateTransform attributeName="transform" type="rotate" from="0" to="${dir * 360}" dur="${dur}s" repeatCount="indefinite"/>` : '';
  const arc = dir ? `<path d="${dir > 0 ? 'M8 -15 A16 16 0 0 1 16 0' : 'M-8 -15 A16 16 0 0 0 -16 0'}" fill="none" stroke="#5a7ac8" stroke-width="1.6" transform="translate(20 0)"/><path d="${dir > 0 ? 'M36 0 l-3 -4 l5 0z' : 'M4 0 l-2 -4 l5 1z'}" fill="#5a7ac8"/>` : '';
  return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-11" width="34" height="22" rx="6" fill="#b8c0ca" stroke="#5d6673" stroke-width="1.2"/><rect x="-26" y="-11" width="8" height="22" rx="4" fill="#8d96a3"/><rect x="8" y="-2" width="8" height="4" fill="#d0d4da" stroke="#666" stroke-width=".8"/><g transform="translate(20 0)"><g>${blades}${rot}</g><circle r="2.6" fill="#fff" stroke="#666" stroke-width=".8"/></g>${arc}</g>`;
}
SCENE.E07 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + motorP(40, 40, .9, 1) + motorP(110, 40, .9, -1) + T(80, 40, '⇄', '#8a6ac8', 12, 900) + battery(52, 84, .9) + sw(112, 84, true));
SCENE.EM10 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + motorP(70, 42, 1.5, 1, true, .25) + `<path d="M118 30 q8 4 16 0 M118 42 q8 4 16 0 M118 54 q8 4 16 0" fill="none" stroke="#7ab8e8" stroke-width="2.4" stroke-linecap="round"/>` + B2(54, 84, .8));
SCENE.EM11 = svg('0 0 160 100', desk(160, 100, '#fff8e6', '#e8cf9a') + motorP(64, 42, 1.4, 1, true, 3) + `<g transform="translate(128 44)"><ellipse rx="14" ry="9" fill="#7cc28a" stroke="#3a8a4a" stroke-width="1.6"/><circle cx="14" cy="-3" r="5" fill="#9ad6a6" stroke="#3a8a4a" stroke-width="1.4"/></g>` + B2(40, 84, .7) + bulb(120, 88, true, .6));
CHOICE.E07 = [
  svg('0 0 100 70', motorP(26, 35, .8, 1) + motorP(66, 35, .8, -1)),
  svg('0 0 100 70', motorP(26, 35, .8, 1) + motorP(66, 35, .8, 1)),
  svg('0 0 100 70', motorP(26, 35, .8, 1) + motorP(66, 35, .8, 0)),
];
CHECK.E07 = [
  svg('0 0 100 70', coilP(36, 35, .7, true) + bar(80, 35, 28, 10, 90, 'N')),
  svg('0 0 100 70', bulb(50, 42, false, 1.2)),
  svg('0 0 100 70', pencil(50, 35, -10)),
];
HOW.E07 = HB(motorP(44, 28, .9, 0) + `<g opacity="0">${motorP(44, 28, .9, 1)}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.3;.32;.9;.92" dur="3s" repeatCount="indefinite"/></g>` + sw(34, 60, false) + `<g opacity="0">${sw(34, 60, true)}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.3;.32;.9;.92" dur="3s" repeatCount="indefinite"/></g>` + flipBtn(96, 56) + tapAt(40, 62, 3), '#fffaf0');
HOW.EM10 = HB(motorP(80, 26, .9, 1, true, .3) + battery(30, 54, .6) + carry(battery(0, 0, .6), 22, 18, 56, 54, 3), '#fffaf0');
HOW.EM11 = HB(motorP(84, 26, .9, 1, true, 2.5) + battery(26, 56, .55) + carry(bulb(0, 0, false, .7), 30, 24, 60, 56, 3), '#fffaf0');

/* ---------- ひかり ---------- */
const dk = () => desk(160, 100, '#23263a', '#4a5070');
const beam = (pts, c = '#fff6c8', w = 2.2, o = .95) => `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="${w * 3}" stroke-opacity=".18" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
const band = (pts, c = '#fff6c8', w = 12) => `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity=".32" stroke-linejoin="round"/>`;
const torchP = (x, y, r = 0, c = '#fff6c8', s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-14" y="-6" width="18" height="12" rx="3" fill="#5a6070" stroke="#2e323c"/><path d="M4 -6 L12 -9 L12 9 L4 6z" fill="#7a8090" stroke="#2e323c"/><rect x="11" y="-9" width="3" height="18" rx="1" fill="${c}"/></g>`;
const laserP = (x, y, r = 0, c = '#fff6c8', s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-13" y="-4" width="26" height="8" rx="3.5" fill="#3a3e4a" stroke="#1e2028"/><rect x="9" y="-2.6" width="4" height="5.2" rx="1" fill="#9aa0aa"/><circle cx="13" cy="0" r="1.6" fill="${c}"/></g>`;
const mirrorP = (x, y, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-18" y="-2.2" width="36" height="4.4" rx="1" fill="#8a6a4a"/><rect x="-17" y="-1.3" width="34" height="2.2" rx=".8" fill="#e8f4ff"/><rect x="-14" y="-1" width="8" height=".8" fill="#fff"/></g>`;
const lensP = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -16 Q6 0 0 16 Q-6 0 0 -16z" fill="#bfe6ff" fill-opacity=".6" stroke="#6fb2e0" stroke-width="1.4"/></g>`;
const prismP = (x, y, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 -17 L15 9 L-15 9z" fill="#c8ebff" fill-opacity=".45" stroke="#7ec0ee" stroke-width="1.6" stroke-linejoin="round"/><path d="M-4 -8 L-9 1" stroke="#fff" stroke-width="1.2" opacity=".8"/></g>`;
const glassP = (x, y, r = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-15" y="-9" width="30" height="18" rx="1" fill="#c8ebff" fill-opacity=".45" stroke="#7ec0ee" stroke-width="1.6"/></g>`;
const screenP = (x, y, h = 70) => `<rect x="${x - 2.5}" y="${y - h / 2}" width="5" height="${h}" rx="1" fill="#f6f6f0" stroke="#9a9a90"/>`;
const blockP = (x, y, h = 14) => `<rect x="${x - 3}" y="${y - h / 2}" width="6" height="${h}" rx="1" fill="#c8955a" stroke="#7a5430"/>`;
const targetP = (x, y, r = 8) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="#c03a3a"/><circle r="${r * .66}" fill="#e8504a"/><circle r="${r * .36}" fill="#fff"/><circle r="${r * .14}" fill="#e8504a"/></g>`;
const glow = (x, y, c = '#fff6c8', r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".85"/>`;
const RAIN = ['#ff3c32', '#ff9a1e', '#ffeb28', '#46dc50', '#3cb4ff', '#9650ff'];
const rainbowFan = (x, y, x2, y0, dy) => RAIN.map((c, i) => beam(`${x},${y} ${x2},${y0 + i * dy}`, c, 1.6)).join('');
const W2 = '<g style="mix-blend-mode:screen">', W2e = '</g>';

SCENE.O01 = svg('0 0 160 100', dk() + torchP(22, 50) + band('36,44 74,44', '#fff6c8', 6) + band('36,56 140,56', '#fff6c8', 6) + blockP(80, 42, 16) + screenP(142, 50) + glow(140, 56, '#fff6c8', 4) + `<rect x="138" y="36" width="5" height="14" fill="#23263a" opacity=".6"/>` + T(118, 30, 'かげ', '#c8c8e0', 8));
SCENE.O02 = svg('0 0 160 100', dk() + laserP(22, 76) + beam('35,76 92,76 92,20') + mirrorP(92, 76, -45) + targetP(92, 18) + `<path d="M74 76 A18 18 0 0 1 79 63" fill="none" stroke="#fff3a0" stroke-width="1.2" stroke-dasharray="2 2"/>`);
SCENE.O03 = svg('0 0 160 100', dk() + torchP(18, 50) + band('32,40 70,40 100,50 130,60', '#fff6c8', 5) + band('32,50 130,50', '#fff6c8', 5) + band('32,60 70,60 100,50 130,40', '#fff6c8', 5) + lensP(70, 50, 1.3) + glow(100, 50, '#fffbe0', 5) + screenP(132, 50, 60) + T(100, 76, 'しょうてん', '#fff3a0', 7));
SCENE.O04 = svg('0 0 160 100', dk() + laserP(18, 34) + beam('31,34 66,34') + prismP(74, 40, 15, 1.3) + rainbowFan(84, 44, 140, 52, 6) + screenP(142, 64, 64));
SCENE.O05 = svg('0 0 160 100', dk() + torchP(22, 22, 18, '#ff3c32') + torchP(22, 50, 0, '#3ce650') + torchP(22, 78, -18, '#466eff') + band('36,26 130,50', '#ff3c32', 8) + band('36,50 130,50', '#3ce650', 8) + band('36,74 130,50', '#466eff', 8) + screenP(134, 50) + glow(132, 50, '#ffffff', 7));
SCENE.OM01 = svg('0 0 160 100', dk() + laserP(18, 82) + `<rect x="92" y="44" width="6" height="56" fill="#a88a6a" stroke="#6a5034"/>` + targetP(132, 82) + beam('31,82 56,82 56,20 132,20 132,74', '#fff6c8', 2, .5) + mirrorP(56, 82, -45, .8) + mirrorP(56, 20, -45, .8) + mirrorP(132, 20, 45, .8) + ques(56, 50, 7));
SCENE.OM02 = svg('0 0 160 100', dk() + torchP(22, 28, 0, '#ff3c32') + torchP(22, 76, 0, '#3ce650') + band('36,28 124,28', '#ff3c32', 8) + band('36,76 126,76 126,36', '#3ce650', 8) + mirrorP(126, 76, -45, .9) + targetP(126, 28, 9) + `<circle cx="126" cy="28" r="12" fill="none" stroke="#ffeb28" stroke-width="2.4"/>` + T(146, 28, '？', '#ffeb28', 11));
SCENE.OM03 = svg('0 0 160 100', dk() + torchP(20, 50) + band('34,40 96,40 128,50', '#fff6c8', 5) + band('34,50 128,50', '#fff6c8', 5) + band('34,60 96,60 128,50', '#fff6c8', 5) + lensP(96, 50, 1.2) + targetP(130, 50, 4) + sparks(130, 50, 12, '#fff3a0'));
SCENE.OM04 = svg('0 0 160 100', dk() + laserP(18, 40) + beam('31,40 66,40 92,56 140,56') + glassP(79, 48, 30, 1.2) + targetP(140, 57, 4) + dash(120, 40, 150, 40, '#8a8ab0'));
SCENE.free_optics = svg('0 0 160 100', dk() + laserP(20, 70) + beam('33,70 70,70 70,30 104,30') + mirrorP(70, 70, -45, .9) + mirrorP(70, 30, -45, .9) + prismP(112, 34, 15, 1) + rainbowFan(120, 38, 150, 50, 4) + lensP(36, 28, .8) + torchP(132, 84, 180, '#3ce650', .7));
CHOICE.O01 = [svg('0 0 100 70', screenP(80, 35, 56) + glow(78, 22, '#fff6c8', 6) + glow(78, 50, '#fff6c8', 6) + blockP(50, 35, 14) + band('10,22 78,22', '#fff6c8', 6) + band('10,50 78,50', '#fff6c8', 6)), svg('0 0 100 70', screenP(80, 35, 56) + glow(78, 35, '#fff6c8', 14) + blockP(50, 35, 14)), svg('0 0 100 70', screenP(80, 35, 56) + blockP(50, 35, 14) + T(78, 62, '・・・', '#8a8ab0', 10))].map(s => s.replace('<svg ', '<svg style="background:#23263a" '));
CHECK.O01 = [svg('0 0 100 70', torchP(16, 35) + band('28,35 92,35', '#fff6c8', 8) + arrow(40, 56, 80, 56, '#3cae5a', 2)), svg('0 0 100 70', torchP(16, 35) + band('28,35 50,35 80,15', '#fff6c8', 8)), svg('0 0 100 70', blockP(50, 35, 30) + T(50, 60, 'くろ', '#555', 8))];
CHOICE.O02 = [svg('0 0 100 70', mirrorP(56, 52, -35) + beam('10,52 56,52 80,14')), svg('0 0 100 70', mirrorP(56, 52, -35) + beam('10,52 92,52')), svg('0 0 100 70', mirrorP(56, 52, -35) + beam('10,52 54,52') + T(78, 30, '？', '#8a8ab0', 12))].map(s => s.replace('<svg ', '<svg style="background:#23263a" '));
CHECK.O02 = [svg('0 0 100 70', mirrorP(50, 58, 0, 1.4) + beam('18,18 50,56 82,18') + T(34, 46, '45°', '#e0a020', 7) + T(66, 46, '45°', '#e0a020', 7)), svg('0 0 100 70', mirrorP(50, 58, 0, 1.4) + beam('18,18 50,56 50,8')), svg('0 0 100 70', mirrorP(50, 58, 0, 1.4) + beam('18,18 50,56 90,46') + T(76, 20, '？', '#8a8ab0', 12))];
CHOICE.O03 = [svg('0 0 100 70', lensP(30, 35) + band('10,25 30,25 60,35', '#fff6c8', 4) + band('10,45 30,45 60,35', '#fff6c8', 4) + glow(62, 35, '#fffbe0', 4) + screenP(64, 35, 50)), svg('0 0 100 70', lensP(30, 35) + band('10,25 80,25', '#fff6c8', 4) + band('10,45 80,45', '#fff6c8', 4) + screenP(82, 35, 50)), svg('0 0 100 70', lensP(30, 35) + band('10,25 30,25', '#fff6c8', 4) + band('10,45 30,45', '#fff6c8', 4) + screenP(64, 35, 50) + T(64, 64, '・・・', '#8a8ab0', 10))].map(s => s.replace('<svg ', '<svg style="background:#23263a" '));
CHECK.O03 = [svg('0 0 100 70', lensP(34, 35) + band('10,25 34,25 64,35', '#e0a020', 4) + band('10,45 34,45 64,35', '#e0a020', 4) + `<circle cx="64" cy="35" r="4" fill="#e0a020"/>`), svg('0 0 100 70', blockP(50, 35, 30) + `<rect x="56" y="20" width="30" height="30" fill="#555" opacity=".35"/>`), svg('0 0 100 70', rainbowFan(20, 35, 85, 20, 6))];
CHOICE.O04 = [svg('0 0 100 70', beam('6,30 34,30') + prismP(42, 34, 15) + rainbowFan(50, 38, 94, 40, 5)), svg('0 0 100 70', beam('6,30 34,30') + prismP(42, 34, 15) + beam('50,38 94,48')), svg('0 0 100 70', beam('6,30 34,30') + prismP(42, 34, 15) + T(74, 44, '・・・', '#8a8ab0', 10))].map(s => s.replace('<svg ', '<svg style="background:#23263a" '));
CHECK.O04 = [svg('0 0 100 70', RAIN.map((c, i) => `<rect x="${14 + i * 12}" y="22" width="12" height="26" fill="${c}"/>`).join('')), svg('0 0 100 70', `<rect x="20" y="20" width="60" height="30" rx="4" fill="#f4f4f8" stroke="#c8c8d4"/>`), svg('0 0 100 70', `<rect x="20" y="20" width="60" height="30" rx="4" fill="#222"/>`)];
const mix2 = (a, b, m) => `<circle cx="40" cy="35" r="17" fill="${a}"/><circle cx="60" cy="35" r="17" fill="${b}"/><path d="M50 21a17 17 0 0 1 0 28a17 17 0 0 1 0-28z" fill="${m}"/>`;
CHOICE.O05 = [svg('0 0 100 70', mix2('#ff3c32', '#3ce650', '#ffeb28')), svg('0 0 100 70', mix2('#ff3c32', '#3ce650', '#8a5a2a')), svg('0 0 100 70', mix2('#ff3c32', '#3ce650', '#111'))].map(s => s.replace('<svg ', '<svg style="background:#23263a" '));
CHECK.O05 = [svg('0 0 100 70', `<rect width="100" height="70" rx="8" fill="#23263a"/><circle cx="50" cy="35" r="18" fill="#fff"/>`), svg('0 0 100 70', `<circle cx="50" cy="35" r="18" fill="#111"/>`), svg('0 0 100 70', `<circle cx="50" cy="35" r="18" fill="#8a5a2a"/>`)];
const HD = body => HB(body, '#2a2d45');
HOW.O01 = HD(torchP(18, 36) + band('30,36 100,36', '#fff6c8', 10) + screenP(104, 36, 50) + `<g>${anim('60 62;60 62;60 36;60 36;60 62', 3)}${blockP(0, 0, 12)}<g transform="translate(4 3)">${finger()}</g></g>`);
HOW.O02 = HD(laserP(18, 54) + targetP(76, 14, 6) + `<g transform="translate(76 54)"><g>${mirrorP(0, 0, 0, .9)}<animateTransform attributeName="transform" type="rotate" values="-10;-10;-45;-45;-10" keyTimes="0;.2;.6;.9;1" dur="3s" repeatCount="indefinite"/></g></g>` + `<g opacity="0">${beam('31,54 76,54 76,22')}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.58;.6;.9;.92" dur="3s" repeatCount="indefinite"/></g>` + beam('31,54 70,54', '#fff6c8', 2, .7) + flipBtn(102, 56).replace('⇄', '↻'));
HOW.O03 = HD(torchP(14, 36) + lensP(40, 36) + band('26,28 40,28 70,36', '#fff6c8', 4) + band('26,44 40,44 70,36', '#fff6c8', 4) + `<g>${anim('100 36;100 36;72 36;72 36;100 36', 3)}${screenP(0, 0, 40)}<g transform="translate(4 6)">${finger()}</g></g>`);
HOW.O04 = HD(laserP(14, 26) + beam('27,26 50,26', '#fff6c8', 2, .8) + `<g>${anim('56 60;56 60;56 32;56 32;56 60', 3)}${prismP(0, 0, 15, .9)}<g transform="translate(4 8)">${finger()}</g></g>` + `<g opacity="0">${rainbowFan(64, 34, 112, 40, 4)}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.55;.6;.9;.92" dur="3s" repeatCount="indefinite"/></g>`);
HOW.O05 = HD(torchP(16, 18, 0, '#ff3c32') + torchP(16, 54, 0, '#3ce650') + `<g transform="translate(16 18)"><g>${band('12,0 90,0', '#ff3c32', 8)}<animateTransform attributeName="transform" type="rotate" values="0;0;24;24;0" keyTimes="0;.2;.6;.9;1" dur="3s" repeatCount="indefinite"/></g></g>` + band('28,54 106,54', '#3ce650', 8) + screenP(108, 40, 56) + tapAt(20, 20, 3));
HOW.OM01 = HOW.O02; HOW.OM02 = HD(torchP(16, 54, 0, '#3ce650') + band('28,54 84,54 84,18', '#3ce650', 7) + targetP(84, 14, 6) + carry(mirrorP(0, 0, -45, .8), 40, 20, 84, 54, 3));
HOW.OM03 = HD(torchP(14, 36) + band('26,28 104,28', '#fff6c8', 4) + band('26,44 104,44', '#fff6c8', 4) + targetP(104, 36, 4) + carry(lensP(0, 0, .9), 30, 62, 74, 36, 3));
HOW.OM04 = HD(laserP(14, 30) + beam('27,30 110,30', '#fff6c8', 2, .7) + targetP(110, 40, 4) + `<g transform="translate(66 34)"><g>${glassP(0, 0, 0, .9)}<animateTransform attributeName="transform" type="rotate" values="0;0;30;30;0" keyTimes="0;.2;.6;.9;1" dur="3s" repeatCount="indefinite"/></g></g>`);
HOW.free_optics = HD(`<rect x="6" y="10" width="26" height="52" rx="6" fill="#33374f" stroke="#4a5070" stroke-width="1.5"/>` + laserP(19, 24, 0, '#fff6c8', .5) + mirrorP(19, 48, 0, .5) + carry(mirrorP(0, 0, -45, .8), 19, 48, 84, 40, 3));
for (const k of ['O01', 'O02', 'O03', 'O04', 'O05']) CHECK[k] = CHECK[k].map(s => s.includes('background') ? s : s.replace('<svg ', '<svg style="background:#23263a" '));
CHECK.O05[1] = CHECK.O05[1].replace('fill="#111"', 'fill="#000" stroke="#8a8ab0" stroke-width="1.5"'); CHECK.O04[2] = CHECK.O04[2].replace('fill="#222"', 'fill="#000" stroke="#8a8ab0"');

/* ---------- からくり（よこ から みた ず） ---------- */
const sd = (w = 160, h = 100) => `<rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="8" fill="#e6f1f8" stroke="#a8c4d8" stroke-width="2"/><rect x="3" y="${h - 12}" width="${w - 6}" height="9" rx="3" fill="#c8955a"/><rect x="3" y="3" width="${w - 6}" height="5" rx="2" fill="#8a6a4a"/>`;
const wt = (x, y, n = 1, s = 1, rock = false) => { const w = [0, 11, 13, 15][n] * s, h = [0, 11, 16, 21][n] * s; return rock ? `<path d="M${x - w / 2} ${y} L${x - w / 2 - 1} ${y - h * .65} L${x - w / 4} ${y - h} L${x + w / 4} ${y - h + 1} L${x + w / 2 + 1} ${y - h * .6} L${x + w / 2} ${y}z" fill="#9a9aa4" stroke="#5a5a64" stroke-width="1.2"/>` : `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="2" fill="#e8c050" stroke="#9a7420" stroke-width="1.2"/>${T(x, y - h / 2 + .5, n, '#7a5410', Math.min(9, h * .6) * 1, 900)}`; };
// てこ（ささえ x,y：ぼう の まんなか・はば w・かたむき t（ど）・おもり [k, n, rock]）
function leverS(x, y, w = 100, t = 0, ws = [], s = 1) {
  const st = w / 12;
  return `<path d="M${x} ${y} L${x + 9 * s} ${y + 20 * s} L${x - 9 * s} ${y + 20 * s}z" fill="#8aa0b8" stroke="#4f6478" stroke-width="1.2"/><g transform="rotate(${t} ${x} ${y})"><rect x="${x - w / 2}" y="${y - 2.5 * s}" width="${w}" height="${5 * s}" rx="1.5" fill="#d9a866" stroke="#8a6236" stroke-width="1.2"/>${[-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map(k => `<circle cx="${x + k * st}" cy="${y}" r=".9" fill="#7a5430"/>`).join('')}${ws.map(([k, n, r]) => wt(x + k * st, y - 2.5 * s, n, s, r)).join('')}</g>`;
}
function gearD(r, n) {
  const p = Math.PI * 2 / n, ro = r + r * .13, ri = r - r * .13; let d = '';
  for (let i = 0; i < n; i++) { const a = i * p; [[a - p * .5, ri], [a - p * .28, ri], [a - p * .16, ro], [a + p * .16, ro], [a + p * .28, ri]].forEach(([b, q], j) => { d += `${!i && !j ? 'M' : 'L'}${(Math.cos(b) * q).toFixed(1)} ${(Math.sin(b) * q).toFixed(1)}`; }); }
  return d + 'z';
}
const GC = { s: ['#f6a04a', '#b8661e'], m: ['#7cc88a', '#3a8a4a'], l: ['#7ab0ec', '#3a6ab0'], h: ['#e8828a', '#a84a54'] };
// はぐるま（x,y・はんけい r・は の かず n・いろ c・dir：1 みぎ／-1 ひだり／0・dur びょう・handle・flag）
function gearS(x, y, r, n, c = 'm', dir = 0, dur = 3, o = {}) {
  const [f, e] = GC[c], spin = dir ? `<animateTransform attributeName="transform" type="rotate" from="${o.ph || 0}" to="${(o.ph || 0) + dir * 360}" dur="${dur}s" repeatCount="indefinite"/>` : '';
  const arw = o.arrow && dir ? `<path d="M${-r * .55} ${-r - 5} A${r + 5} ${r + 5} 0 0 1 ${r * .55} ${-r - 5}" fill="none" stroke="#5a6ec8" stroke-width="1.6" transform="${dir < 0 ? 'scale(-1 1)' : ''}"/><path d="M${r * .55 + 3} ${-r - 3} l-5 -3 l1 5z" fill="#5a6ec8" transform="${dir < 0 ? 'scale(-1 1)' : ''}"/>` : '';
  return `<g transform="translate(${x} ${y})">${arw}<g transform="rotate(${o.ph || 0})"><g>${spin}<path d="${gearD(r, n)}" fill="${f}" stroke="${e}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="${r * .68}" cy="0" r="${Math.max(1.3, r * .1)}" fill="#fff" stroke="${e}" stroke-width=".8"/><circle r="${Math.max(2.4, r * .24)}" fill="#f4f4f0" stroke="${e}" stroke-width=".9"/>${o.handle ? `<path d="M0 0 V${-r * .6}" stroke="#6a4a3a" stroke-width="2.6" stroke-linecap="round"/><circle cy="${-r * .6}" r="2.8" fill="#e2483d"/>` : ''}${o.flag ? `<path d="M0 0 V${-r * .95}" stroke="#6a5a4a" stroke-width="1.4"/><path d="M0 ${-r * .95} l8 3 l-8 3z" fill="#ff5a5a"/>` : ''}</g></g></g>`;
}
// かっしゃ（つりさげ x,y・type 0/1・lift・おもり n・ばねばかり の かず F）
function pulleyS(x, y, type = 0, lift = 0, n = 2, s = 1, F = null) {
  const sc = (sx, sy, v, up) => `<rect x="${sx - 3.5}" y="${sy - 15}" width="7" height="15" rx="1.5" fill="#f4f4f8" stroke="#6a7080"/><rect x="${sx - 1}" y="${sy - 13}" width="2" height="${3 + v * 3}" fill="#e8504a"/>${up ? `<rect x="${sx - 4}" y="${sy - 22}" width="8" height="7" rx="3" fill="#ffe0c8" stroke="#b07a5a" stroke-width=".8"/>` : `<rect x="${sx - 4}" y="${sy}" width="8" height="7" rx="3" fill="#ffe0c8" stroke="#b07a5a" stroke-width=".8"/>`}`;
  const wheel = (wx, wy) => `<circle cx="${wx}" cy="${wy}" r="9" fill="#c8ccd6" stroke="#5d6673" stroke-width="1.2"/><circle cx="${wx}" cy="${wy}" r="2" fill="#5d6673"/>`;
  const R = '#b08850', f = F ?? (type ? n / 2 : n);
  return `<g transform="translate(${x} ${y}) scale(${s})">${!type
    ? `<path d="M0 0 V14" stroke="#5d6673" stroke-width="2"/><path d="M-9 14 V${60 - lift}M9 14 V${40 + lift}" stroke="${R}" stroke-width="1.4"/>${wheel(0, 14)}${sc(9, 55 + lift, f, false)}${wt(-9, 76 - lift, n, 1)}`
    : `<path d="M-9 0 V${52 - lift}M9 ${52 - lift} V${32 - lift * 2}" stroke="${R}" stroke-width="1.4"/><path d="M-9 ${52 - lift} A9 9 0 0 0 9 ${52 - lift}" fill="none" stroke="${R}" stroke-width="1.4"/>${wheel(0, 52 - lift)}<path d="M0 ${52 - lift} V${62 - lift}" stroke="#5d6673" stroke-width="1.6"/>${sc(9, 32 - lift * 2, f, true)}${wt(0, 78 - lift, n, 1)}`}</g>`;
}
const rampS = (x, y, w = 70, h = 30) => `<path d="M${x} ${y} H${x + w} L${x} ${y - h}z" fill="#e2b878" stroke="#8a6236" stroke-width="1.3" stroke-linejoin="round"/>`;
const ballS = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4f86e8" stroke="#2a5ab0" stroke-width="1.1"/><path d="M${x - r} ${y} q${r} -2.5 ${r * 2} 0" stroke="#fff" stroke-width="1.2" fill="none"/>`;
const goalS = (x, y) => `<rect x="${x - 10}" y="${y - 1.5}" width="20" height="2" fill="#ffc828"/><path d="M${x + 8} ${y} V${y - 18}" stroke="#6a5a4a" stroke-width="1.3"/><path d="M${x + 8} ${y - 18} l-8 3 l8 3z" fill="#ff5a5a"/>`;
const carpetS = (x, y, w = 36) => `<rect x="${x - w / 2}" y="${y - 3}" width="${w}" height="3.5" rx="1" fill="#d0505a" stroke="#8a2a34" stroke-width=".8"/>`;
// ふりこ（つりさげ x,y・ながさ L・ゆれ の ふれはば a（ど）・dur びょう・おもり の おおきさ br）
function pendS(x, y, L, a = 20, dur = 1.4, br = 4, still = false) {
  const sw = still ? '' : `<animateTransform attributeName="transform" type="rotate" values="${a};${-a};${a}" dur="${dur}s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/>`;
  return `<g transform="translate(${x} ${y})"><rect x="-6" y="-2" width="12" height="4" rx="1" fill="#8a8f9a"/><g transform="rotate(${still ? a : 0})"><g>${sw}<path d="M0 0 V${L}" stroke="#6a6a70" stroke-width="1"/><circle cy="${L}" r="${br}" fill="#e8c050" stroke="#9a7420" stroke-width="1.1"/></g></g></g>`;
}
const clockS = (x, y, r, frac, c = '#5a6ec8') => { const a = frac * Math.PI * 2 - Math.PI / 2; return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="#6a7080" stroke-width="1.4"/><path d="M0 0 L0 ${-r + 2} A${r - 2} ${r - 2} 0 ${frac > .5 ? 1 : 0} 1 ${Math.cos(a) * (r - 2)} ${Math.sin(a) * (r - 2)}z" fill="${c}" opacity=".45"/><path d="M0 0 L${Math.cos(a) * (r - 3)} ${Math.sin(a) * (r - 3)}" stroke="#333" stroke-width="1.4" stroke-linecap="round"/></g>`; };
const HK = body => HB(body, '#f0f7fc');

SCENE.K01 = svg('0 0 160 100', sd() + leverS(80, 66, 120, 0, [[-2, 2], [4, 1]]) + T(50, 26, '2×2', '#7a5410', 8) + T(120, 26, '1×4', '#7a5410', 8) + T(85, 26, '＝', '#3cae5a', 12, 900));
SCENE.K02 = svg('0 0 160 100', sd() + gearS(58, 52, 26, 15, 'h', 1, 3, { handle: 1, arrow: 1 }) + gearS(102.5, 52, 17.3, 10, 's', -1, 2, { arrow: 1, ph: 18 }));
SCENE.K03 = svg('0 0 160 100', sd() + pulleyS(50, 8, 0, 0, 2) + pulleyS(110, 8, 1, 0, 2));
SCENE.K04 = svg('0 0 160 100', sd() + rampS(8, 88, 60, 40) + ballS(14, 44) + dash(70, 82, 140, 82, '#4f86e8') + ballS(140, 83));
SCENE.K05 = svg('0 0 160 100', sd() + pendS(50, 8, 30, 22, .9) + pendS(110, 8, 66, 22, 1.6, 5));
SCENE.KM01 = svg('0 0 160 100', sd() + leverS(76, 66, 120, 9, [[-1, 3, 1], [5, 1]]) + arrow(126, 40, 126, 58, '#e8504a', 2));
SCENE.KM02 = svg('0 0 160 100', sd() + gearS(34, 54, 22, 15, 'h', 1, 3, { handle: 1, arrow: 1 }) + gearS(128, 54, 15, 10, 's', 1, 2, { flag: 1, arrow: 1 }) + ques(80, 54, 11));
SCENE.KM03 = svg('0 0 160 100', sd() + rampS(8, 88, 56, 52) + ballS(14, 33) + carpetS(92, 88, 34) + goalS(118, 88) + dash(66, 82, 112, 82, '#4f86e8'));
SCENE.KM04 = svg('0 0 160 100', sd() + pendS(64, 8, 58, 20, 2) + clockS(124, 46, 18, .17) + T(124, 76, '1びょう', '#5a4a7a', 9));
SCENE.free_mechanics = svg('0 0 160 100', sd() + gearS(36, 36, 17, 15, 'h', 1, 3, { handle: 1 }) + gearS(36 + 17 + 11.3, 36, 11.3, 10, 's', -1, 2) + leverS(100, 72, 76, -6, [[-4, 1], [2, 2]]) + pendS(130, 8, 34, 20, 1.2) + rampS(10, 88, 36, 18) + ballS(52, 83, 4));

CHOICE.K01 = [svg('0 0 100 70', leverS(50, 46, 84, 0, [[-2, 2], [4, 1]])), svg('0 0 100 70', leverS(50, 46, 84, 0, [[-2, 2], [1, 1]])), svg('0 0 100 70', leverS(50, 46, 84, -9, [[-2, 2], [3, 1]]) + ng(84, 18))];
CHECK.K01 = [svg('0 0 100 70', leverS(50, 46, 84, 0, [[-2, 2], [4, 1]]) + arrow(60, 60, 82, 60, '#3cae5a', 2)), svg('0 0 100 70', leverS(50, 46, 84, 0, [[-2, 2], [1, 1]]) + arrow(80, 60, 58, 60, '#e08a20', 2)), svg('0 0 100 70', leverS(50, 46, 84, 0, [[-2, 2], [3, 1]]) + `<path d="M22 14 q4 -4 8 0 t8 0 M62 14 q4 -4 8 0 t8 0" fill="none" stroke="#8a6ac8" stroke-width="1.6"/>`)];
CHOICE.K02 = [svg('0 0 100 70', gearS(34, 38, 18, 15, 'h', 1, 3, { handle: 1, arrow: 1 }) + gearS(64, 38, 12, 10, 's', -1, 2, { arrow: 1, ph: 18 })), svg('0 0 100 70', gearS(34, 38, 18, 15, 'h', 1, 3, { handle: 1, arrow: 1 }) + gearS(64, 38, 12, 10, 's', 1, 2, { arrow: 1, ph: 18 })), svg('0 0 100 70', gearS(34, 38, 18, 15, 'h', 1, 3, { handle: 1, arrow: 1 }) + gearS(64, 38, 12, 10, 's', 0, 2, { ph: 18 }) + ng(80, 16))];
CHECK.K02 = CHOICE.K02.map(s => s);
const scaleCmp = (v, lab) => svg('0 0 100 70', wt(28, 56, 2, 1.6) + T(28, 64, 'おもり', '#7a5410', 7) + `<rect x="56" y="10" width="22" height="50" rx="4" fill="#f4f4f8" stroke="#6a7080" stroke-width="1.4"/><rect x="63" y="16" width="8" height="${8 + v * 16}" fill="#e8504a"/>` + T(67, 64, lab, '#3a4050', 7));
CHOICE.K03 = [scaleCmp(1, 'はんぶん'), scaleCmp(2, 'おなじ'), scaleCmp(2.4, '2ばい')];
CHECK.K03 = [scaleCmp(1, 'はんぶん'), scaleCmp(2.4, '2ばい'), scaleCmp(2, 'おなじ')];
const slopeRun = (far, h = 30) => svg('0 0 100 70', `<rect x="2" y="58" width="96" height="6" rx="2" fill="#c8955a"/>` + rampS(6, 58, 36, h) + ballS(10, 58 - h - 4, 4) + dash(44, 54, far, 54, '#4f86e8') + ballS(far + 4, 54, 4));
CHOICE.K04 = [slopeRun(84, 36), slopeRun(50, 36), svg('0 0 100 70', `<rect x="2" y="58" width="96" height="6" rx="2" fill="#c8955a"/>` + rampS(4, 58, 30, 18) + rampS(52, 58, 30, 36) + ballS(66, 50, 3.5) + ballS(18, 50, 3.5) + T(48, 22, '＝', '#8a6ac8', 14, 900))];
CHECK.K04 = [slopeRun(84, 36), slopeRun(50, 36), svg('0 0 100 70', `<rect x="2" y="58" width="96" height="6" rx="2" fill="#c8955a"/>` + rampS(6, 58, 36, 36) + ballS(10, 18, 4) + ng(70, 34))];
CHOICE.K05 = [svg('0 0 100 70', pendS(30, 6, 50, 18, 2, 4) + clockS(74, 36, 16, .6)), svg('0 0 100 70', pendS(30, 6, 50, 18, 2, 4) + clockS(74, 36, 16, .2)), svg('0 0 100 70', pendS(26, 6, 24, 18, 1.2, 4) + pendS(54, 6, 50, 18, 1.2, 4) + T(80, 34, '＝', '#8a6ac8', 14, 900))];
CHECK.K05 = [svg('0 0 100 70', pendS(50, 6, 46, 14, 1.6, 5) + `<path d="M50 6 V52" stroke="#e8504a" stroke-width="2.6" opacity=".6"/>`), svg('0 0 100 70', pendS(50, 6, 40, 14, 1.6, 9) + T(78, 52, 'おもい', '#7a5410', 8)), svg('0 0 100 70', pendS(46, 6, 44, 24, 1.6, 5) + `<g transform="translate(76 46)">${finger()}</g>` + arrow(72, 40, 62, 40, '#e08a20', 2))];

HOW.K01 = HK(leverS(60, 46, 100, 0, [[-2, 2]]) + carry(wt(0, 0, 1, 1), 70, 43, 93, 43, 3));
HOW.K02 = HK(gearS(38, 38, 22, 15, 'h', 1, 3, { handle: 1 }) + carry(gearS(0, 0, 14.6, 10, 's'), 98, 56, 75, 38, 3));
HOW.K03 = HK(`<g transform="translate(60 4) scale(.8)">${pulleyS(0, 0, 0, 0, 2)}</g>` + tapAt(68, 46, 1.6));
HOW.K04 = HK(`<rect x="2" y="60" width="116" height="8" rx="2" fill="#c8955a"/>` + rampS(6, 60, 44, 30) + `<g>${ballS(0, 0, 4)}<animateMotion path="M12 27 L50 55 L104 56 L104 56" keyTimes="0;.35;.85;1" keyPoints="0;.4;1;1" calcMode="linear" dur="3s" repeatCount="indefinite"/></g>` + tapAt(14, 30, 3));
HOW.K05 = HK(pendS(40, 6, 22, 22, .9) + pendS(84, 6, 50, 22, 1.5) + tapAt(90, 56, 1.5));
HOW.KM01 = HK(leverS(56, 46, 100, 0, [[-1, 3, 1]]) + carry(wt(0, 0, 1, 1), 66, 43, 98, 43, 3));
HOW.KM02 = HK(gearS(26, 36, 17, 15, 'h', 1, 3, { handle: 1 }) + gearS(100, 36, 11, 10, 's', 0, 2, { flag: 1 }) + carry(gearS(0, 0, 14, 10, 'm'), 60, 64, 56, 36, 3));
HOW.KM03 = HK(`<rect x="2" y="60" width="116" height="8" rx="2" fill="#c8955a"/>` + rampS(6, 60, 40, 34) + ballS(11, 23, 4) + goalS(96, 60) + carry(carpetS(0, 0, 30), 74, 20, 74, 60, 3));
HOW.KM04 = HK(pendS(40, 6, 40, 20, 1.3) + `<rect x="74" y="30" width="36" height="14" rx="4" fill="#fff" stroke="#c8a0d8"/>` + T(92, 37.5, '25cm', '#7a4a9a', 8) + tapAt(92, 38, 1.6));
HOW.free_mechanics = HK(`<rect x="6" y="10" width="26" height="52" rx="6" fill="#fff" stroke="#c8d8e4" stroke-width="1.5"/>` + gearS(19, 24, 7, 10, 's') + wt(19, 52, 1, .9) + carry(gearS(0, 0, 14, 10, 's'), 19, 24, 84, 38, 3));

/* ---------- みず と おんど ---------- */
const tankS = (x, y, w = 90, h = 56, salt = false) => `<g><rect x="${x - w / 2}" y="${y - h * .82}" width="${w}" height="${h * .82}" fill="${salt ? '#b4dcf4' : '#9ed2f4'}" opacity=".75"/><path d="M${x - w / 2} ${y - h * .82} H${x + w / 2}" stroke="#fff" stroke-width="1.6"/><path d="M${x - w / 2 - 2} ${y - h} V${y} H${x + w / 2 + 2} V${y - h}" fill="none" stroke="#7aa8c8" stroke-width="2.6" stroke-linejoin="round"/>${salt ? T(x, y - 6, 'しおみず', '#3a7aa8', 7) : ''}</g>`;
const OBJC = { wood: ['#dcae6e', '#9a6a34', 18, 11], iron: ['#8d96a3', '#4d5663', 14, 10], cap: ['#4fb0e8', '#2a7ab0', 12, 7], stone: ['#a8a8b0', '#6a6a74', 14, 10], ice: ['#e4f4ff', '#8ac4e8', 12, 12], egg: ['#fff4e0', '#c8a878', 12, 16], clay: ['#e0907a', '#a8584a', 13, 13] };
const objS = (k, x, y, s = 1) => { const [f, e, w0, h0] = OBJC[k], w = w0 * s, h = h0 * s; return k === 'egg' || k === 'stone' ? `<ellipse cx="${x}" cy="${y}" rx="${w / 2}" ry="${h / 2}" fill="${f}" stroke="${e}" stroke-width="1.2"/>` : k === 'clay' ? `<circle cx="${x}" cy="${y}" r="${w / 2}" fill="${f}" stroke="${e}" stroke-width="1.2"/>` : `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${k === 'ice' ? 3 : 1.5}" fill="${f}" stroke="${e}" stroke-width="1.2"/>`; };
const boatS = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-14 -5 Q-12 6 0 6 Q12 6 14 -5 L11 -5 Q10 3 0 3 Q-10 3 -11 -5z" fill="#e0907a" stroke="#a8584a" stroke-width="1.1"/>`;
const marbleS = (x, y, r = 3.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#78c8a0" stroke="#3a8a6a" stroke-width=".9"/><circle cx="${x - 1}" cy="${y - 1}" r=".9" fill="#fff"/>`;
function beakerS(x, y, s = 1, o = {}) {
  const w = 26 * s, h = 34 * s, lv = (o.lv || 20) * s * (o.ice ? 1.09 : 1);
  let b = `<rect x="${x - w / 2 + 1}" y="${y - lv}" width="${w - 2}" height="${lv}" fill="${o.ice ? '#e4f4ff' : o.hot ? '#a8d4f4' : '#9ed2f4'}" opacity=".85"/>`;
  if (o.ice) b += `<path d="M${x - w / 4} ${y - lv + 3} l3 6 M${x + 2} ${y - lv + 3} l3 7" stroke="#8ac4e8" stroke-width="1"/>`;
  if (o.grains) b += [...Array(o.grains)].map((_, i) => `<rect x="${x - w / 2 + 3 + (i * 7) % (w - 6)}" y="${y - 3 - (i % 3) * 1.6}" width="2.2" height="2.2" fill="#fff" stroke="#9aaabb" stroke-width=".4"/>`).join('');
  if (o.crystal) b += [...Array(5)].map((_, i) => `<path transform="translate(${x - w / 2 + 5 + i * (w - 10) / 4} ${y - 4}) rotate(45)" d="M-2.4 -2.4h4.8v4.8h-4.8z" fill="#eef6ff" stroke="#7a9ad8" stroke-width=".8"/>`).join('');
  if (o.boil) b += [0, 1, 2, 3].map(i => `<circle cx="${x - w / 3 + i * w / 4.5}" cy="${y - 4}" r="${1.4 * s}" fill="#fff" stroke="#7ab0d8" stroke-width=".6"><animate attributeName="cy" values="${y - 3};${y - lv + 2}" dur="${.8 + i * .17}s" repeatCount="indefinite"/></circle>`).join('') + `<path d="M${x - 5} ${y - h - 3} q4 -5 0 -10 M${x + 5} ${y - h - 3} q4 -5 0 -10" stroke="#c8d0d8" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  if (o.cloudy) b += `<rect x="${x - w / 2 + 1}" y="${y - lv}" width="${w - 2}" height="${lv}" fill="#fff" opacity=".7"/>`;
  return b + `<path d="M${x - w / 2 - 2} ${y - h} L${x - w / 2} ${y - h + 2} V${y} H${x + w / 2} V${y - h}" fill="none" stroke="#7aa0b8" stroke-width="1.8" stroke-linejoin="round"/>`;
}
const thermoS = (x, y, Tc, h = 40, lab = true) => { const k = Math.max(0, Math.min(1, (Tc + 20) / 120)); return `<g><rect x="${x - 2.5}" y="${y - h}" width="5" height="${h}" rx="2.5" fill="#fff" stroke="#8a8f9a" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="3.6" fill="#e8504a"/><rect x="${x - 1}" y="${y - 3 - (h - 6) * k}" width="2" height="${(h - 6) * k + 3}" fill="#e8504a"/>${lab ? `<rect x="${x + 4}" y="${y - h - 2}" width="22" height="11" rx="3" fill="#fff" stroke="#e8504a"/>${T(x + 15, y - h + 3.5, Tc + '℃', '#c03a3a', 7, 900)}` : ''}</g>`; };
const plateS = (x, y, kind, on = true, g = '') => { const c = { heat: ['#5a6070', '#2e323c'], cold: ['#8ad0f6', '#3a8ac0'], scale: ['#e8ecf2', '#7a8090'] }[kind]; return `<rect x="${x - 20}" y="${y - 8}" width="40" height="8" rx="2" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.1"/>` + (kind === 'heat' ? `<rect x="${x - 15}" y="${y - 10}" width="30" height="2.4" rx="1" fill="${on ? '#ff6a3a' : '#8a8f9a'}"/>` : kind === 'cold' ? `<path d="M${x - 4} ${y - 4} h8 M${x} ${y - 7.5} v7 M${x - 3} ${y - 6.5} l6 5 M${x + 3} ${y - 6.5} l-6 5" stroke="#fff" stroke-width="1"/>` : `<rect x="${x - 11}" y="${y - 6.5}" width="22" height="5" rx="1" fill="#203828"/>${T(x, y - 4, g, '#7af0a0', 4.6, 900)}`); };
const spoonS = (x, y, alum = false) => `<g transform="translate(${x} ${y})"><path d="M-14 1 L2 0" stroke="#9aa0aa" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="8" cy="0" rx="7" ry="4" fill="#c8ccd6" stroke="#7a808c" stroke-width="1"/><ellipse cx="8" cy="-1.2" rx="5" ry="2.6" fill="${alum ? '#eaf2ff' : '#fff'}"/></g>`;
const bagS = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 -12 H9 L11 12 H-11z" fill="#f4f0e6" stroke="#a89a7a" stroke-width="1.2"/>${T(0, 1, 'しお', '#3a7aa8', 6.5, 900)}</g>`;
const HW = body => HB(body, '#eef7ff');
const FL = 86;   // え の ゆか

SCENE.W01 = svg('0 0 160 100', sd() + tankS(80, FL, 110, 66) + objS('wood', 52, 39, 1.2) + objS('ice', 76, 38, 1.1) + objS('cap', 98, 37) + objS('iron', 64, 80, 1.1) + objS('stone', 98, 80, 1.1) + arrow(58, 50, 58, 42, '#3cae5a', 2) + arrow(76, 62, 76, 74, '#e8504a', 2));
SCENE.W02 = svg('0 0 160 100', sd() + tankS(80, FL, 110, 66) + objS('clay', 52, 80, 1) + ng(52, 64) + boatS(100, 36, 1.2) + ok(100, 20) + arrow(64, 70, 86, 46, '#f08a20', 2));
SCENE.W03 = svg('0 0 160 100', sd() + plateS(70, FL, 'scale', true, '150g') + beakerS(70, FL - 8, 1.2, { grains: 4 }) + spoonS(104, 30) + arrow(98, 36, 82, 44, '#f08a20', 2) + ques(130, 60, 10));
SCENE.W04 = svg('0 0 160 100', sd() + plateS(70, FL, 'cold') + beakerS(70, FL - 8, 1.2, { ice: true }) + thermoS(82, FL - 16, 0, 46));
SCENE.W05 = svg('0 0 160 100', sd() + plateS(70, FL, 'heat') + beakerS(70, FL - 8, 1.2, { boil: true, hot: true }) + thermoS(82, FL - 16, 100, 46));
SCENE.WM01 = svg('0 0 160 100', sd() + tankS(70, FL, 100, 66, true) + objS('egg', 70, 38, 1.2) + arrow(70, 66, 70, 50, '#3cae5a', 2) + bagS(134, 40, 1.3) + arrow(120, 40, 104, 40, '#f08a20', 2));
SCENE.WM02 = svg('0 0 160 100', sd() + plateS(46, FL, 'heat') + beakerS(46, FL - 8, 1.1, { hot: true }) + arrow(70, 60, 92, 60, '#f08a20', 2) + plateS(116, FL, 'cold') + beakerS(116, FL - 8, 1.1, { crystal: true }) + sparks(116, 66, 18, '#9ab0f0'));
SCENE.WM03 = svg('0 0 160 100', sd() + tankS(80, FL, 120, 66) + boatS(80, 36, 1.6) + marbleS(72, 34) + marbleS(80, 34) + marbleS(88, 34) + ok(124, 22));
SCENE.free_water = svg('0 0 160 100', sd() + tankS(46, FL, 72, 54) + objS('wood', 36, 50) + objS('iron', 54, 80) + plateS(110, FL, 'heat') + beakerS(110, FL - 8, 1.1, { boil: true }) + thermoS(120, FL - 16, 100, 40, false) + spoonS(136, 26));

const fs = (a, b) => svg('0 0 100 70', tankS(50, 64, 80, 54) + objS('wood', 36, a ? 26 : 56, 1.2) + objS('iron', 64, b ? 26 : 57, 1.2));
CHOICE.W01 = [fs(1, 0), fs(1, 1), fs(0, 0)];
CHECK.W01 = [svg('0 0 100 70', tankS(50, 64, 80, 54) + objS('wood', 50, 26, 1.4) + T(50, 12, 'かるい', '#3cae5a', 8)), svg('0 0 100 70', tankS(50, 64, 80, 54) + objS('wood', 50, 26, 2.2) + T(50, 10, 'おおきい', '#e08a20', 8)), svg('0 0 100 70', tankS(50, 64, 80, 54) + objS('ice', 50, 26, 1.4) + T(50, 12, 'しろい', '#8a6ac8', 8))];
CHOICE.W02 = [svg('0 0 100 70', tankS(50, 64, 80, 54) + boatS(50, 25, 1.3) + ok(80, 14)), svg('0 0 100 70', tankS(50, 64, 80, 54) + boatS(50, 57, 1.3)), svg('0 0 100 70', tankS(50, 64, 80, 54) + `<ellipse cx="50" cy="58" rx="14" ry="3" fill="#e0907a" opacity=".5"/>`)];
CHECK.W02 = [svg('0 0 100 70', tankS(50, 64, 80, 54) + boatS(50, 25, 1.5) + arrow(50, 48, 50, 34, '#3a9ad8', 2.4)), svg('0 0 100 70', boatS(50, 34, 1.5) + T(50, 54, 'かるく？', '#e08a20', 8)), svg('0 0 100 70', tankS(50, 64, 80, 30) + boatS(50, 44, 1.5))];
CHOICE.W03 = [svg('0 0 100 70', beakerS(50, 62, 1.4)), svg('0 0 100 70', beakerS(50, 62, 1.4, { grains: 10 })), svg('0 0 100 70', beakerS(50, 62, 1.4, { cloudy: true }))];
CHECK.W03 = [svg('0 0 100 70', beakerS(50, 62, 1.4) + [...Array(12)].map((_, i) => `<circle cx="${36 + (i * 7) % 28}" cy="${40 + (i * 5) % 18}" r=".9" fill="#5a8ab0"/>`).join('')), svg('0 0 100 70', beakerS(50, 62, 1.4) + ng(80, 20)), svg('0 0 100 70', beakerS(50, 62, 1.4) + arrow(50, 22, 50, 6, '#8a6ac8', 2))];
CHOICE.W04 = [svg('0 0 100 70', beakerS(50, 62, 1.4, { ice: true }) + arrow(80, 40, 80, 28, '#3cae5a', 2)), svg('0 0 100 70', beakerS(50, 62, 1.4, { ice: true, lv: 16 }) + arrow(80, 28, 80, 40, '#e08a20', 2)), svg('0 0 100 70', beakerS(50, 62, 1.4, { ice: true, lv: 18.3 }) + T(80, 34, '＝', '#8a6ac8', 14, 900))];
CHECK.W04 = [svg('0 0 100 70', thermoS(50, 62, 0, 48)), svg('0 0 100 70', thermoS(50, 62, 100, 48)), svg('0 0 100 70', thermoS(50, 62, 50, 48))];
const tline = (pts, c = '#e8504a') => svg('0 0 100 70', `<path d="M10 6 V62 H94" fill="none" stroke="#8a8f9a" stroke-width="1.2"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`);
CHOICE.W05 = [tline('12,56 50,18 92,18') , tline('12,56 92,6'), tline('12,56 40,38 92,38')];
CHOICE.W05[0] = CHOICE.W05[0].replace('</svg>', T(70, 11, '100℃', '#c03a3a', 7) + '</svg>');
CHOICE.W05[2] = CHOICE.W05[2].replace('</svg>', T(70, 31, '50℃', '#c03a3a', 7) + '</svg>');
CHECK.W05 = [svg('0 0 100 70', thermoS(50, 62, 100, 48)), svg('0 0 100 70', thermoS(50, 62, 0, 48)), svg('0 0 100 70', thermoS(50, 62, 30, 48))];

HOW.W01 = HW(tankS(70, 64, 76, 50) + objS('iron', 16, 60) + carry(objS('wood', 0, 0), 16, 44, 62, 30, 3));
HOW.W02 = HW(tankS(70, 64, 76, 50) + objS('clay', 70, 56) + tapAt(72, 58, 1.6) + `<g opacity="0">${boatS(70, 32, 1.1)}<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;.5;.55;1" dur="3s" repeatCount="indefinite"/></g>`);
HOW.W03 = HW(plateS(70, 66, 'scale', true, '150g') + beakerS(70, 58, 1) + carry(spoonS(0, 0), 22, 30, 64, 20, 3));
HOW.W04 = HW(plateS(88, 66, 'cold') + carry(beakerS(0, 0, .9), 30, 66, 88, 58, 3));
HOW.W05 = HW(plateS(60, 66, 'heat') + beakerS(60, 58, 1, { boil: true }) + thermoS(70, 50, 100, 34, false) + tapAt(60, 62, 1.6));
HOW.WM01 = HW(tankS(54, 64, 76, 50, true) + objS('egg', 54, 58) + carry(bagS(0, 0, .8), 104, 30, 56, 14, 3));
HOW.WM02 = HW(plateS(34, 66, 'heat') + beakerS(34, 58, .9, { hot: true }) + plateS(92, 66, 'cold') + carry(spoonS(0, 0, true), 60, 20, 34, 14, 3));
HOW.WM03 = HW(tankS(60, 64, 90, 50) + boatS(60, 26, 1.2) + marbleS(54, 25) + carry(marbleS(0, 0), 108, 60, 64, 18, 3));
HOW.free_water = HW(`<rect x="6" y="10" width="26" height="52" rx="6" fill="#fff" stroke="#c8d8e4" stroke-width="1.5"/>` + beakerS(19, 34, .6) + objS('wood', 19, 50) + carry(beakerS(0, 0, .8), 19, 34, 84, 58, 3) + plateS(84, 66, 'heat'));

/* ---------- しょくぶつ ---------- */
// potS(x, y, o)：o = { h（たかさ）, dark（きいろ）, flower, seeds, bud, bend（-1〜1）, wilt, seed（たね だけ）, wet, cot（だっしめん）, s（おおきさ） }
function potS(x, y, o = {}) {
  const s = o.s || 1, g = o.dark ? ['#d8cc60', '#a89a30'] : ['#5ac070', '#2e8a4a'], h = (o.h || 0) * s, top = y - 18 * s;
  let b = `<path d="M${x - 14 * s} ${top + 3 * s} H${x + 14 * s} L${x + 10.5 * s} ${y} H${x - 10.5 * s}z" fill="#e08a5a" stroke="#a85a32" stroke-width="1.1"/><rect x="${x - 16 * s}" y="${top}" width="${32 * s}" height="${4.5 * s}" rx="1.5" fill="#e89a6a" stroke="#a85a32" stroke-width="1.1"/><path d="M${x - 14 * s} ${top + .3 * s} Q${x} ${top - 2.6 * s} ${x + 14 * s} ${top + .3 * s}z" fill="${o.cot ? '#f4f8fc' : o.wet ? '#7a5a3a' : '#c8a070'}"/>` + (o.cot ? T(x, y - 7 * s, 'わた', '#fff', 5 * s, 900) : '');
  if (o.seed) b += `<ellipse cx="${x}" cy="${top - 1.6 * s}" rx="${2.6 * s}" ry="${1.8 * s}" fill="#5a3a24" stroke="#2e1e12" stroke-width=".5"/>`;
  if (h) {
    const bend = (o.bend || 0) * h * .5, tx = o.wilt ? x + h * .45 : x + bend, ty = o.wilt ? top - h * .6 : top - h, w = (o.dark ? 1.2 : 2) * s;
    b += `<path d="M${x} ${top} Q${x + (tx - x) * .1} ${top - h * .55} ${tx} ${ty}" stroke="${g[0]}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const lf = (lx, ly, d, k = 1) => `<path transform="translate(${lx} ${ly}) scale(${d * s * k} ${s * k}) rotate(${o.wilt ? 40 : -10})" d="M0 0 C3 -3 8 -5 10 -2 C11 0 9 3 6 4 C4 4.5 1.5 3 0 0z" fill="${g[0]}" stroke="${g[1]}" stroke-width=".6"/>`;
    const n = Math.max(0, Math.floor((h / s - 10) / 12));
    for (let k = 1; k <= n; k++) { const t = Math.min(.9, k * 12 * s / h), lx = x + (tx - x) * t * t, ly = top - (top - ty) * t; b += lf(lx, ly, k % 2 ? 1 : -1, o.dark ? .6 : 1); }
    if (h / s < 22) b += lf(tx, ty, 1, o.dark ? .5 : .7) + lf(tx, ty, -1, o.dark ? .5 : .7);
    if (o.seeds) b += [-3, 0, 3].map(d => `<circle cx="${tx + d * s}" cy="${ty - 1.5 * s}" r="${2.6 * s}" fill="#c8a060" stroke="#7a5a2a" stroke-width=".7"/>`).join('');
    else if (o.flower) b += `<path transform="translate(${tx} ${ty})" d="M${-1.4 * s} ${1.5 * s} L${-7 * s} ${-7 * s} Q0 ${-10 * s} ${7 * s} ${-7 * s} L${1.4 * s} ${1.5 * s}z" fill="#7c8cf8" stroke="#4a4ac8" stroke-width=".8"/><ellipse cx="${tx}" cy="${ty - 7 * s}" rx="${7 * s}" ry="${2.4 * s}" fill="#9aa8ff" stroke="#4a4ac8" stroke-width=".8"/>`;
    else if (o.bud) b += `<ellipse cx="${tx}" cy="${ty - 3 * s}" rx="${1.6 * s}" ry="${4 * s}" fill="#9ab0f8" stroke="#4a6ac8" stroke-width=".7"/>`;
  }
  return b;
}
const boxS = (x, y, w = 36, h = 70) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="rgba(40,30,30,.5)" stroke="#5a4030" stroke-width="1.6"/>`;
const lampS = (x, y, on = true, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${on ? `<circle cx="0" cy="-50" r="26" fill="#fff36a" opacity=".35"/>` : ''}<rect x="-7" y="-3" width="14" height="3" rx="1.5" fill="#7a808c"/><path d="M0 -3 V-46" stroke="#7a808c" stroke-width="2"/><circle cx="0" cy="-50" r="4.5" fill="${on ? '#fff36a' : '#e8e8e0'}" stroke="${on ? '#e0a020' : '#9a9a90'}" stroke-width="1"/><path d="M-6 -52 H6 L4 -58 H-4z" fill="#ff8a5a" stroke="#c85a32" stroke-width=".8"/></g>`;
const canS = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-8" y="-6" width="12" height="11" rx="2.5" fill="#5ab0f0" stroke="#2a7ab0" stroke-width="1"/><path d="M-7 -5 Q-12 0 -7 4" stroke="#2a7ab0" stroke-width="1.4" fill="none"/><path d="M3 1.5 L10 -5" stroke="#2a7ab0" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="11" cy="-6" rx="2.2" ry="1.4" fill="#8fd0ff" stroke="#2a7ab0" stroke-width=".7"/></g>`;
const dropsS = (x, y) => [0, 1, 2].map(i => `<path d="M${x + i * 3} ${y + i * 2} q1.4 2 0 3 q-1.4 -1 0 -3z" fill="#8fd0ff" stroke="#4a90c8" stroke-width=".5"/>`).join('');
const fertS = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 -8 H6 L7 8 H-7z" fill="#fff6dc" stroke="#b89a5a" stroke-width="1"/><ellipse cx="0" cy="-1" rx="3" ry="1.8" fill="#7cd18a"/></g>`;
const cupS = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-9" y="-26" width="18" height="25" fill="#9ed2f4" opacity=".8"/><ellipse cx="0" cy="-5" rx="2.2" ry="1.5" fill="#5a3a24"/><path d="M-10 -30 L-9 0 H9 L10 -30" fill="none" stroke="#7aa0b8" stroke-width="1.4"/></g>`;
const coldS = (x, y, w = 40) => `<rect x="${x - w / 2}" y="${y - 7}" width="${w}" height="7" rx="2" fill="#8ad0f6" stroke="#3a8ac0" stroke-width="1"/>`;
const sdB = () => sd() + `<rect x="10" y="12" width="26" height="22" fill="#cfeeff" stroke="#c8a070" stroke-width="1.6"/><circle cx="29" cy="19" r="3" fill="#ffe066"/>`;
const HP = body => HB(body, '#eef8ee');

SCENE.P01 = svg('0 0 160 100', sdB() + potS(56, FL, { h: 14, wet: true, s: 1.3 }) + canS(70, 24, 1.4) + dropsS(84, 32) + potS(116, FL, { seed: true, s: 1.3 }) + ques(116, 40, 8));
SCENE.P02 = svg('0 0 160 100', sdB() + potS(26, FL, { h: 12, wet: true }) + coldS(62, FL) + potS(62, FL - 7, { seed: true, wet: true }) + cupS(96, FL) + boxS(132, FL, 30, 58) + potS(132, FL, { h: 14, dark: true, wet: true }) + ques(80, 30, 9));
SCENE.P03 = svg('0 0 160 100', sdB() + potS(52, FL, { h: 40, wet: true, s: 1.2 }) + boxS(112, FL, 40, 76) + potS(112, FL, { h: 50, dark: true, wet: true, s: 1.2 }));
SCENE.P04 = svg('0 0 160 100', sdB() + potS(66, FL, { h: 36, bend: .7, wet: true, s: 1.3 }) + lampS(120, FL, true, 1.1));
SCENE.P05 = svg('0 0 160 100', sdB() + potS(60, FL, { h: 52, flower: true, wet: true, s: 1.2 }) + arrow(84, 40, 100, 40, '#f08a20', 2) + potS(124, FL, { h: 52, seeds: true, wet: true, s: 1.2 }));
SCENE.PM01 = svg('0 0 160 100', sdB() + potS(70, FL, { h: 44, wilt: true, s: 1.3 }) + canS(124, 34, 1.5) + dropsS(108, 44));
SCENE.PM02 = svg('0 0 160 100', sdB() + potS(66, FL, { h: 40, cot: true, wet: true, s: 1.3 }) + fertS(118, 40, 1.6) + arrow(108, 46, 90, 54, '#f08a20', 2));
SCENE.PM03 = svg('0 0 160 100', sdB() + potS(70, FL, { h: 42, dark: true, wet: true, s: 1.3 }) + `<g opacity=".8">${boxS(116, FL - 6, 34, 70)}</g>` + arrow(96, 30, 110, 30, '#f08a20', 2));
SCENE.free_biology = svg('0 0 160 100', sdB() + potS(40, FL, { h: 30, wet: true }) + potS(82, FL, { h: 46, flower: true, wet: true }) + lampS(124, FL, true, 1) + canS(140, 72, 1.1));

CHOICE.P01 = [svg('0 0 100 70', potS(50, 66, { h: 16, wet: true, s: 1.4 })), svg('0 0 100 70', potS(50, 66, { seed: true, wet: true, s: 1.4 })), svg('0 0 100 70', potS(50, 66, { wet: true, s: 1.4 }) + ques(50, 22, 7))];
CHECK.P01 = [svg('0 0 100 70', canS(50, 34, 2.4) + dropsS(70, 44)), svg('0 0 100 70', `<ellipse cx="50" cy="46" rx="24" ry="8" fill="#f0d8a0"/>` + T(50, 22, 'すな', '#a8884a', 9)), svg('0 0 100 70', T(50, 36, '♪', '#8a6ac8', 30))];
CHOICE.P02 = [svg('0 0 100 70', lampS(50, 66, true, 1.1)), svg('0 0 100 70', canS(50, 36, 2.4) + dropsS(70, 46)), svg('0 0 100 70', T(50, 36, '20℃', '#e8504a', 16, 900))];
CHECK.P02 = CHOICE.P02;
CHOICE.P03 = [svg('0 0 100 70', boxS(50, 66, 40, 64) + potS(50, 66, { h: 26, dark: true, s: 1.1 })), svg('0 0 100 70', boxS(50, 66, 40, 64) + potS(50, 66, { h: 20, s: 1.1 })), svg('0 0 100 70', boxS(50, 66, 40, 64) + potS(50, 66, { h: 20, flower: true, s: 1.1 }))];
CHECK.P03 = [svg('0 0 100 70', sparks(50, 30, 18, '#f0c020') + `<circle cx="50" cy="30" r="9" fill="#ffd34f"/>`), svg('0 0 100 70', `<rect x="20" y="8" width="60" height="54" rx="6" fill="#2a2d5a"/>`), svg('0 0 100 70', T(50, 36, '♪♪', '#8a6ac8', 24))];
CHOICE.P04 = [svg('0 0 100 70', potS(40, 66, { h: 26, bend: .7, s: 1.1 }) + lampS(78, 66, true, .8)), svg('0 0 100 70', potS(40, 66, { h: 26, bend: -.7, s: 1.1 }) + lampS(78, 66, true, .8)), svg('0 0 100 70', potS(40, 66, { h: 26, s: 1.1 }) + lampS(78, 66, true, .8))];
CHECK.P04 = [svg('0 0 100 70', potS(40, 66, { h: 26, bend: .7, s: 1.1 }) + lampS(78, 66, true, .8)), svg('0 0 100 70', potS(40, 66, { h: 26, bend: -.7, s: 1.1 }) + lampS(78, 66, true, .8)), svg('0 0 100 70', potS(50, 66, { h: 20, s: 1.3 }) + arrow(50, 30, 50, 60, '#e8504a', 2))];
CHOICE.P05 = [svg('0 0 100 70', potS(50, 66, { h: 26, seeds: true, s: 1.1 })), svg('0 0 100 70', potS(50, 66, { h: 26, s: 1.1 })), svg('0 0 100 70', potS(50, 66, { h: 12, s: 1.3 }))];
CHECK.P05 = [svg('0 0 100 70', [-10, 0, 10].map(d => `<ellipse cx="${50 + d}" cy="36" rx="4.5" ry="3.2" fill="#5a3a24"/>`).join('')), svg('0 0 100 70', `<ellipse cx="50" cy="38" rx="16" ry="11" fill="#a8a8b0" stroke="#6a6a74" stroke-width="1.4"/>`), svg('0 0 100 70', `<rect x="36" y="24" width="28" height="26" rx="5" fill="#e4f4ff" stroke="#8ac4e8" stroke-width="1.4"/>`)];

HOW.P01 = HP(potS(60, 66, { seed: true }) + carry(canS(0, 0, 1.2), 100, 56, 62, 28, 3));
HOW.P02 = HP(potS(30, 66, { h: 12, wet: true }) + coldS(64, 66, 30) + potS(64, 60, { seed: true }) + cupS(96, 66, .9) + `<g transform="translate(100 14)"><rect x="-14" y="-8" width="28" height="16" rx="5" fill="#fff" stroke="#c8a0d8"/><path d="M-7 -4 L-1 0 L-7 4z M0 -4 L6 0 L0 4z" fill="#7a4a9a"/></g>` + tapAt(100, 14, 1.6));
HOW.P03 = HP(potS(36, 66, { h: 30, wet: true }) + boxS(86, 66, 30, 56) + potS(86, 66, { h: 36, dark: true, wet: true }));
HOW.P04 = HP(potS(46, 66, { h: 30, bend: .5 }) + lampS(92, 66, true, .9) + tapAt(92, 30, 1.6));
HOW.P05 = HP(potS(56, 66, { h: 40, flower: true, wet: true }) + carry(canS(0, 0, 1.2), 104, 56, 66, 22, 3));
HOW.PM01 = HP(potS(56, 66, { h: 34, wilt: true }) + carry(canS(0, 0, 1.2), 104, 56, 66, 22, 3));
HOW.PM02 = HP(potS(56, 66, { h: 26, cot: true, wet: true }) + carry(fertS(0, 0, 1.2), 104, 56, 58, 24, 3));
HOW.PM03 = HP(potS(56, 66, { h: 34, dark: true, wet: true }) + carry(boxS(0, 0, 30, 56), 56, 66, 100, 66, 3));
HOW.free_biology = HP(`<rect x="6" y="10" width="26" height="52" rx="6" fill="#fff" stroke="#c8d8e4" stroke-width="1.5"/>` + canS(19, 26, .9) + potS(19, 56, { h: 10, s: .6 }) + carry(potS(0, 0, { h: 16, s: .8 }), 19, 56, 80, 66, 3));

/* ---------- うちゅう ---------- */
// よる の そら の はいけい・ちきゅう（かげ の むき a：ど。0＝ひだり から ひかり）・つき（θ：しんげつ 0〜まんげつ 180）・たいよう
const night = (w, h, x = 2, y = 2) => `<rect x="${x}" y="${y}" width="${w - 2 * x}" height="${h - 2 * y}" rx="8" fill="#23255a"/>` + [...Array(12)].map((_, i) => `<circle cx="${x + 6 + (i * 37) % (w - 2 * x - 12)}" cy="${y + 5 + (i * 23) % (h - 2 * y - 10)}" r="${.5 + (i % 3) * .3}" fill="#fff6c8"/>`).join('');
const sunS = (x, y, r) => sparks(x, y, r * 1.7) + `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd94a" stroke="#f0a020" stroke-width="1.2"/>`;
const earthS = (x, y, r, o = {}) => { const p = r / 20; return `<g transform="translate(${x} ${y}) scale(${p})"><circle r="20" fill="#5ab0f0" stroke="#bfe0ff"/><g fill="#6cc46a" transform="rotate(${o.rot || 0})"><path d="M-3 -17 q10 -1 14 7 q1 8 -6 8 q-6 5 -9 -1 q-7 -6 1 -14z M-13 -4 q6 1 6 7 q-2 8 -6 7 q-6 -6 0 -14z M4 8 q6 -1 6 4 q-3 5 -7 3z"/></g>${o.day ? '' : `<path d="M0 -20 A20 20 0 0 1 0 20z" transform="rotate(${o.a || 0})" fill="#0c0e34" opacity=".6"/>`}${o.home != null ? `<g transform="rotate(${o.home}) translate(0 -20)"><rect x="-4.5" y="-6" width="9" height="7" fill="#fff" stroke="#5a4a5a" stroke-width=".8"/><path d="M-6.5 -6 L0 -12 L6.5 -6z" fill="#ff6b6b" stroke="#5a4a5a" stroke-width=".8"/></g>` : ''}</g>`; };
const moonS = (x, y, r, th) => { const c = Math.cos(th * Math.PI / 180), w = th <= 180 ? 1 : 0; return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#3c4070" stroke="#8a90c8" stroke-width=".8"/>${Math.abs(c) > .995 && c > 0 ? '' : `<path d="M0 ${-r} A${r} ${r} 0 0 ${w} 0 ${r} A${Math.max(.01, Math.abs(c) * r)} ${r} 0 0 ${(c > 0) === !!w ? 0 : 1} 0 ${-r}z" fill="#fff2b8"/>`}</g>`; };
const orbitS = (x, y, rx, ry = rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="3 3" opacity=".5"/>`;
// そら の まど：たいよう の たかさ（alt 0〜1）・かげ の ながさ
const skyS = (x, y, w, h, alt, o = {}) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="5" fill="${o.night ? '#1a1c4a' : '#a8dcff'}"/><rect y="${h * .74}" width="${w}" height="${h * .26}" rx="3" fill="${o.snow ? '#f2f8ff' : o.night ? '#2c5a44' : '#8ad06a'}"/>${o.night ? `<circle cx="${w * .3}" cy="${h * .25}" r="1" fill="#fff"/><circle cx="${w * .7}" cy="${h * .4}" r="1" fill="#fff"/>` : sunS(w * .42, h * (.68 - alt * .5), 4.6)}<path d="M${w * .76} ${h * .8} V${h * .52}" stroke="#c85a4a" stroke-width="2.4"/>${o.night ? '' : `<path d="M${w * .76} ${h * .8} l0 ${o.sh ?? 3}" stroke="#4a4a7a" stroke-width="2.4" opacity=".6"/>`}<rect width="${w}" height="${h}" rx="5" fill="none" stroke="#fff" stroke-width="1.6"/></g>`;
const HU = body => HB(night(120, 72, 1, 1) + body, '#23255a'), nb = body => svg('0 0 100 70', night(100, 70) + body);
const seaS = (x, y, ex, ey, r = 9) => orbitS(x, y, 44, 22) + sunS(x, y, 8) + `<g transform="translate(${ex} ${ey})"><path d="M${-r * .6} ${r * 1.35} L${r * .6} ${-r * 1.35}" stroke="#ff8fb0" stroke-width="1.8"/></g>` + earthS(ex, ey, r, { a: ex < x ? 180 : 0 });

SCENE.S01 = svg('0 0 160 100', night(160, 100) + sunS(18, 50, 14) + arrow(42, 50, 56, 50, '#ffd94a', 2) + earthS(100, 50, 30, { home: -90 }));
SCENE.S02 = svg('0 0 160 100', night(160, 100) + sunS(14, 50, 11) + orbitS(84, 50, 36) + earthS(84, 50, 13) + moonS(120, 50, 7, 90).replace('<g transform="translate(120 50)">', '<g transform="translate(120 50) rotate(180)">') + moonS(140, 24, 12, 180) + moonS(140, 76, 12, 50));
SCENE.S03 = svg('0 0 160 100', night(160, 100) + seaS(56, 50, 12, 50) + earthS(100, 50, 9) + skyS(114, 8, 40, 40, 1, { sh: 1 }) + skyS(114, 53, 40, 40, .15, { sh: 8, snow: true }));
SCENE.SM01 = svg('0 0 160 100', night(160, 100) + sunS(18, 50, 14) + earthS(92, 50, 28, { home: 90 }) + ques(46, 22, 8) + `<path d="M104 8 A44 44 0 0 0 64 24" fill="none" stroke="#fff" stroke-width="2.4"/>` + arrow(66, 22, 60, 30, '#fff', 2));
SCENE.SM02 = svg('0 0 160 100', night(160, 100) + sunS(18, 50, 14) + earthS(92, 50, 28, { home: -90 }) + ques(142, 50, 9) + arrow(70, 88, 96, 92, '#fff', 2));
SCENE.SM03 = svg('0 0 160 100', night(160, 100) + moonS(80, 46, 30, 180) + `<circle cx="72" cy="42" r="6" fill="#e2cd84"/><ellipse cx="86" cy="50" rx="9" ry="7" fill="#e2cd84"/><path d="M68 36 l-3 -10 M74 35 l1 -10" stroke="#e2cd84" stroke-width="4" stroke-linecap="round"/><path d="M20 92 q3 -26 10 -34 M26 92 q0 -20 -6 -30 M32 92 q4 -18 14 -24" stroke="#e8c860" stroke-width="2" fill="none"/>`);
SCENE.SM04 = svg('0 0 160 100', night(160, 100) + moonS(80, 46, 28, 48) + ques(130, 24, 9));
SCENE.SM05 = svg('0 0 160 100', night(160, 100) + skyS(12, 24, 56, 52, .15, { sh: 9, snow: true }) + arrow(74, 50, 88, 50, '#ffd94a', 3) + skyS(94, 24, 56, 52, 1, { sh: 1 }));
SCENE.free_space = svg('0 0 160 100', night(160, 100) + sunS(26, 50, 14) + orbitS(26, 50, 74, 60) + earthS(100, 50, 16, { home: -40 }) + orbitS(100, 50, 30) + moonS(126, 34, 7, 180));

CHOICE.S01 = [nb(sunS(12, 35, 8) + earthS(62, 35, 20, { home: -90 })), nb(sunS(12, 35, 8) + earthS(62, 35, 20, { home: 90 })), nb(sunS(12, 35, 8) + earthS(62, 35, 20, { day: true, home: 0 }))];
CHECK.S01 = [CHOICE.S01[1], CHOICE.S01[0], nb(moonS(50, 40, 20, 180) + `<g transform="translate(50 20)"><rect x="-5" y="-7" width="10" height="8" fill="#fff" stroke="#5a4a5a"/><path d="M-7 -7 L0 -14 L7 -7z" fill="#ff6b6b" stroke="#5a4a5a"/></g>`)];
CHOICE.S02 = [nb(moonS(20, 35, 11, 45) + moonS(50, 35, 11, 90) + moonS(80, 35, 11, 180)), nb(moonS(20, 35, 11, 180) + moonS(50, 35, 11, 180) + moonS(80, 35, 11, 180)), nb([['#ff9ab4', 20], ['#8fd0ff', 50], ['#9fe0a6', 80]].map(([c, x]) => `<circle cx="${x}" cy="35" r="11" fill="${c}"/>`).join(''))];
CHECK.S02 = [nb(sunS(14, 35, 9) + arrow(34, 35, 50, 35, '#ffd94a', 2.4) + moonS(72, 35, 15, 270)), nb(bulb(50, 40, true, 1.4)), nb(`<path d="M50 12 q20 18 14 36 q-4 12 -14 12 q-10 0 -14 -12 q-2 -10 6 -16 q2 8 6 6 q4 -12 2 -26z" fill="#ff8a3a" stroke="#e0502a" stroke-width="1.6"/>`)];
const hiLo = (a, b) => svg('0 0 100 70', skyS(4, 14, 44, 46, a, { sh: a > .5 ? 1 : 8 }) + skyS(52, 14, 44, 46, b, { sh: b > .5 ? 1 : 8, snow: true }) + T(26, 7, 'なつ', '#e0502a', 9) + T(74, 7, 'ふゆ', '#3a7ac0', 9));
CHOICE.S03 = [hiLo(1, .15), hiLo(.15, 1), hiLo(.6, .6)];
const dayBar = (l, c, w) => svg('0 0 100 70', T(50, 18, l, c, 14, 900) + `<rect x="8" y="34" width="84" height="16" rx="8" fill="#4a4a8a"/><rect x="${50 - w / 2}" y="34" width="${w}" height="16" rx="8" fill="#ffd94a"/>`);
CHECK.S03 = [dayBar('なつ', '#e0502a', 58), dayBar('ふゆ', '#3a7ac0', 30), dayBar('＝', '#8a6ac8', 42)];

const spinH = (x, y, r, from, dur = 5) => `<g transform="translate(${x} ${y})">${earthS(0, 0, r)}<g><animateTransform attributeName="transform" type="rotate" values="${from};${from - 360}" dur="${dur}s" repeatCount="indefinite"/><g transform="translate(0 ${-r})"><rect x="-4.5" y="-6" width="9" height="7" fill="#fff" stroke="#5a4a5a" stroke-width=".8"/><path d="M-6.5 -6 L0 -12 L6.5 -6z" fill="#ff6b6b" stroke="#5a4a5a" stroke-width=".8"/><g transform="translate(2 -2)">${finger()}</g></g></g></g>`;
const orbH = (x, y, r, body, dur = 5) => `<g transform="translate(${x} ${y})"><g><animateTransform attributeName="transform" type="rotate" values="-20;-380" dur="${dur}s" repeatCount="indefinite"/><g transform="translate(${r} 0)"><g><animateTransform attributeName="transform" type="rotate" values="20;380" dur="${dur}s" repeatCount="indefinite"/>${body}<g transform="translate(3 3)">${finger()}</g></g></g></g></g>`;
const sunL = sunS(10, 36, 8) + arrow(26, 36, 36, 36, '#ffd94a', 1.6);
HOW.S01 = HOW.SM01 = HOW.SM02 = HU(sunL + spinH(74, 36, 19, -20));
HOW.S02 = HOW.SM03 = HOW.SM04 = HU(sunL + orbitS(76, 36, 26) + earthS(76, 36, 9) + orbH(76, 36, 26, moonS(0, 0, 5.5, 270)));
HOW.S03 = HOW.SM05 = HU(sunS(60, 36, 8) + orbitS(60, 36, 27) + orbH(60, 36, 27, `<path d="M-3 9 L3 -9" stroke="#ff8fb0" stroke-width="1.6"/>` + earthS(0, 0, 6.5, { day: true })));
HOW.free_space = HU(`<rect x="6" y="10" width="26" height="52" rx="6" fill="#fff" stroke="#c8d8e4" stroke-width="1.5"/>` + sunS(19, 24, 4) + earthS(19, 48, 8) + carry(earthS(0, 0, 10), 19, 48, 80, 38, 3));

/* たいようけい・ジャンプ・えいせい */
const PLC = { mercury: '#b8aa9c', venus: '#f0c878', earth: '#5ab0f0', mars: '#e0744a', jupiter: '#e4b88a', saturn: '#ecd49a', uranus: '#9ae0e4', neptune: '#5a7af0' };
const plS = (k, x, y, r) => `<g transform="translate(${x} ${y}) scale(${r / 10})">${k === 'saturn' ? '<ellipse rx="17" ry="5" transform="rotate(-20)" fill="none" stroke="#d8b878" stroke-width="2.6"/>' : ''}<circle r="10" fill="${PLC[k]}"/>${k === 'jupiter' ? '<path d="M-9 -4 H9 M-9.6 2.6 H9.6 M-8 6 H8" stroke="#b87848" stroke-width="2"/><ellipse cx="4" cy="3" rx="2.6" ry="1.7" fill="#d8583a"/>' : ''}${k === 'saturn' ? '<path d="M-16 5.8 A17 5 -20 0 0 16 -5.8" fill="none" stroke="#d8b878" stroke-width="2.6"/>' : ''}${k === 'earth' ? '<path d="M-3 -8 q7 -1 8 5 q-2 5 -6 4 q-6 -4 -2 -9z M-6 1 q5 1 4 5 q-4 1 -4 -5z" fill="#6cc46a"/>' : ''}${k === 'mercury' ? '<circle cx="-3" cy="-3" r="2" fill="#94867a"/><circle cx="4" cy="3" r="1.6" fill="#94867a"/>' : ''}</g>`;
const satS = (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-14 -3 h9 v6 h-9z M5 -3 h9 v6 h-9z" fill="#5a8af0" stroke="#c8d4ff" stroke-width=".8"/><rect x="-5" y="-5" width="10" height="10" fill="#f4f4fa" stroke="#6a70a0" stroke-width=".8"/></g>`;
const bunS = (x, y, s = 1, helm = false) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="-5" rx="5" ry="6" fill="#fff" stroke="#d8b8b8" stroke-width=".8"/><path d="M-4 -17 q-3 -10 0 -10 q3 0 2 9 M4 -17 q3 -10 0 -10 q-3 0 -2 9" fill="#fff" stroke="#d8b8b8" stroke-width=".8"/><circle cy="-14" r="6" fill="#fff" stroke="#d8b8b8" stroke-width=".8"/><circle cx="-2.2" cy="-14.5" r=".9" fill="#5a3a3a"/><circle cx="2.2" cy="-14.5" r=".9" fill="#5a3a3a"/>${helm ? '<ellipse cy="-17" rx="9" ry="11" fill="#c8ebff" fill-opacity=".3" stroke="#fff" stroke-width="1.2"/>' : ''}</g>`;
const G3 = { jupiter: ['#b0764e', '#9aa4b8'], earth: ['#a8dcff', '#8ad06a'], moon: ['#14183c', '#b8bcc8'] };
const padS = (k, x, w, h, up, body = '') => `<g><rect x="${x}" y="6" width="${w}" height="${h}" rx="5" fill="${G3[k][0]}"/><rect x="${x}" y="${h - 8}" width="${w}" height="14" rx="3" fill="${G3[k][1]}"/>${up > 6 ? arrow(x + 7, h - 10, x + 7, h - 10 - up, '#ff5fa0', 1.6) : ''}${bunS(x + w / 2 + 3, h - 7 - up, w / 46, k !== 'earth')}${body}<rect x="${x}" y="6" width="${w}" height="${h}" rx="5" fill="none" stroke="#fff" stroke-width="1.6"/></g>`;
const solS = (cx, cy, k) => sunS(cx, cy, 6 * k) + [[16, 200, 'mercury', 2.4], [24, 60, 'earth', 3.4], [34, 320, 'jupiter', 6], [45, 170, 'saturn', 4.6]].map(([r, a, p, s]) => orbitS(cx, cy, r * k) + plS(p, cx + Math.cos(a * Math.PI / 180) * r * k, cy - Math.sin(a * Math.PI / 180) * r * k, s * k)).join('');
SCENE.S04 = svg('0 0 160 100', night(160, 100) + sunS(4, 50, 14) + ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].map((k, i) => plS(k, [30, 41, 54, 66, 85, 111, 133, 148][i], 50, [2.6, 4, 4.4, 3.2, 11, 8, 5.4, 5.2][i])).join(''));
SCENE.S05 = svg('0 0 160 100', night(160, 100) + padS('jupiter', 8, 44, 88, 3) + padS('earth', 58, 44, 88, 9) + padS('moon', 108, 44, 88, 44));
SCENE.S06 = svg('0 0 160 100', night(160, 100) + orbitS(80, 50, 38) + earthS(80, 50, 21) + satS(107, 23, 1.1, 45) + arrow(94, 16, 78, 11, '#ffd94a', 2));
SCENE.SM06 = svg('0 0 160 100', night(160, 100) + plS('jupiter', 100, 50, 34) + plS('earth', 34, 50, 3.1) + ques(34, 24, 8));
SCENE.SM07 = svg('0 0 160 100', night(160, 100) + plS('saturn', 80, 50, 24) + ques(136, 24, 9));
SCENE.SM08 = svg('0 0 160 100', night(160, 100) + earthS(34, 68, 20) + `<path d="M34 40 Q78 34 112 18" fill="none" stroke="#ffe066" stroke-width="2" stroke-dasharray="4 3"/>` + satS(120, 16, 1.2, -20) + plS('mars', 142, 44, 6));
CHOICE.S04 = [nb(plS('jupiter', 50, 35, 24)), nb(plS('earth', 50, 35, 24)), nb(plS('mercury', 50, 35, 24))];
CHECK.S04 = [nb(solS(50, 35, .8)), nb(orbitS(50, 35, 26) + moonS(50, 35, 9, 180)), nb(orbitS(50, 35, 26) + plS('earth', 50, 35, 9))];
const two = (a, b) => svg('0 0 100 70', padS('earth', 4, 44, 62, a) + padS('moon', 52, 44, 62, b));
CHOICE.S05 = [two(7, 26), two(22, 3), two(12, 12)];
CHECK.S05 = [svg('0 0 100 70', padS('moon', 22, 56, 62, 22)), svg('0 0 100 70', padS('earth', 22, 56, 62, 9)), svg('0 0 100 70', padS('jupiter', 22, 56, 62, 2))];
CHOICE.S06 = [nb(orbitS(50, 37, 25) + earthS(50, 37, 14) + satS(68, 19, .9, 45)), nb(earthS(50, 42, 16) + `<path d="M50 12 Q34 14 34 28" fill="none" stroke="#ffe066" stroke-width="2"/>` + sparks(35, 32, 8, '#ff9a3a')), nb(earthS(50, 46, 16) + satS(50, 15, 1) + `<path d="M34 10 v10 M66 10 v10" stroke="#fff" stroke-width="2.4"/>`)];
CHECK.S06 = [CHOICE.S06[1], nb(sunS(74, 35, 13) + satS(34, 35, 1.1) + arrow(48, 35, 56, 35, '#fff', 2)), CHOICE.S06[2]];
HOW.S04 = HOW.SM06 = HOW.SM07 = HU(solS(60, 36, .74) + tapAt(60 + 34 * .74 * .766, 36 + 34 * .74 * .643, 1.6));
HOW.S05 = HB(`<rect x="1" y="1" width="118" height="70" rx="10" fill="#23255a"/>` + ['jupiter', 'earth', 'moon'].map((k, i) => `<rect x="${5 + i * 38}" y="6" width="34" height="60" rx="4" fill="${G3[k][0]}"/><rect x="${5 + i * 38}" y="56" width="34" height="10" rx="3" fill="${G3[k][1]}"/><g>${anim(`0 0;0 0;0 ${[-2, -5, -26][i]};0 0;0 0`, 2.4)}${bunS(22 + i * 38, 57, .7, i !== 1)}</g>`).join('') + tapAt(60, 40, 2.4));
HOW.S06 = HOW.SM08 = HU(earthS(38, 42, 13) + orbitS(38, 42, 22) + satS(38, 19, .8) + [0, 1, 2, 3].map(i => `<rect x="82" y="${40 - i * 9}" width="20" height="7" rx="2" fill="${['#6cc4f0', '#6cd4a0', '#ffd34f', '#ff6b6b'][i]}"/>`).join('') + `<rect x="74" y="51" width="36" height="13" rx="5" fill="#ff8fb0"/>${T(92, 58, 'とばす', '#fff', 7)}` + tapAt(94, 58, 1.8));
