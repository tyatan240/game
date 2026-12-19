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
