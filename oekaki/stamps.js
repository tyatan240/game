/* おえかきの スタンプ（コードで かいた SVG。0〜100 の なかに かく）
   col:true … えらんだ いろ（c）で ぬる。d は c を すこし こく した ふち の いろ
   ふたつで ひとくみ の もの（め・みみ・はね など）は りょうほう いっしょに かく */
'use strict';
const OK_INK = '#4a3a3a';
const STAMP_CATS = [['body', 'からだ'], ['eye', 'め'], ['mouth', 'くち'], ['ear', 'みみ・つの'], ['limb', 'て・しっぽ'], ['deco', 'かざり']];
// PAIR_G … ふたつの あいだを ひろげる（＋）／せばめる（−）。stampSVG の g で きまる
let PAIR_G = 0;
const pair = (s, cx = 50) => `<g transform="translate(${-PAIR_G} 0)">${s}</g><g transform="translate(${cx * 2 + PAIR_G} 0) scale(-1 1)">${s}</g>`;
const STAMPS = [
  // からだ
  { id: 'b_round', cat: 'body', name: 'まる', col: true, svg: (c, d) => `<circle cx="50" cy="52" r="42" fill="${c}" stroke="${d}" stroke-width="4"/><ellipse cx="50" cy="66" rx="22" ry="16" fill="#fff" opacity=".35"/>` },
  { id: 'b_egg', cat: 'body', name: 'たまご', col: true, svg: (c, d) => `<path d="M50 6 C76 6 88 46 86 62 C84 84 68 94 50 94 C32 94 16 84 14 62 C12 46 24 6 50 6Z" fill="${c}" stroke="${d}" stroke-width="4"/><ellipse cx="50" cy="70" rx="20" ry="15" fill="#fff" opacity=".35"/>` },
  { id: 'b_square', cat: 'body', name: 'しかく', col: true, svg: (c, d) => `<rect x="10" y="12" width="80" height="78" rx="20" fill="${c}" stroke="${d}" stroke-width="4"/><ellipse cx="50" cy="70" rx="22" ry="12" fill="#fff" opacity=".35"/>` },
  { id: 'b_star', cat: 'body', name: 'ほし', col: true, svg: (c, d) => `<path d="M50 6 L62 36 L94 38 L69 58 L78 92 L50 73 L22 92 L31 58 L6 38 L38 36Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>` },
  { id: 'b_heart', cat: 'body', name: 'ハート', col: true, svg: (c, d) => `<path d="M50 90 C16 66 6 46 10 30 C14 12 38 8 50 28 C62 8 86 12 90 30 C94 46 84 66 50 90Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>` },
  { id: 'b_cloud', cat: 'body', name: 'くも', col: true, svg: (c, d) => `<g fill="${c}" stroke="${d}" stroke-width="4">${[[30, 40, 20], [52, 30, 22], [72, 42, 19], [78, 64, 16], [58, 74, 20], [34, 72, 20], [20, 58, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><ellipse cx="50" cy="54" rx="30" ry="22" fill="${c}"/>` },
  { id: 'b_drop', cat: 'body', name: 'しずく', col: true, svg: (c, d) => `<path d="M50 4 C62 30 86 46 86 64 C86 84 70 94 50 94 C30 94 14 84 14 64 C14 46 38 30 50 4Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>` },
  { id: 'b_tri', cat: 'body', name: 'おにぎり', col: true, svg: (c, d) => `<path d="M50 8 C58 8 92 72 90 82 C88 92 12 92 10 82 C8 72 42 8 50 8Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>` },
  { id: 'b_fish', cat: 'body', name: 'さかな', col: true, svg: (c, d) => `<path d="M8 50 C20 22 64 18 78 50 C64 82 20 78 8 50Z M76 50 L96 32 L94 68Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>` },
  // め
  { id: 'e_round', cat: 'eye', name: 'まるい め', svg: () => pair(`<circle cx="32" cy="50" r="9" fill="${OK_INK}"/><circle cx="35" cy="46" r="3.2" fill="#fff"/>`) },
  { id: 'e_sparkle', cat: 'eye', name: 'キラキラ め', svg: () => pair(`<ellipse cx="30" cy="50" rx="12" ry="15" fill="${OK_INK}"/><circle cx="34" cy="43" r="5" fill="#fff"/><circle cx="26" cy="56" r="2.4" fill="#fff"/>`) },
  { id: 'e_smile', cat: 'eye', name: 'にこにこ め', svg: () => pair(`<path d="M20 54 q10 -14 20 0" stroke="${OK_INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`) },
  { id: 'e_sleep', cat: 'eye', name: 'ねむい め', svg: () => pair(`<path d="M20 50 q10 8 20 0" stroke="${OK_INK}" stroke-width="5" fill="none" stroke-linecap="round"/>`) },
  { id: 'e_star', cat: 'eye', name: 'ほしの め', svg: () => pair(`<path d="M30 38 L33 46 L42 47 L35 52 L37 61 L30 56 L23 61 L25 52 L18 47 L27 46Z" fill="#ffc83a" stroke="#d89a1a" stroke-width="2" stroke-linejoin="round"/>`) },
  { id: 'e_heart', cat: 'eye', name: 'ハートの め', svg: () => pair(`<path d="M30 60 C18 52 16 44 20 40 C24 36 28 38 30 42 C32 38 36 36 40 40 C44 44 42 52 30 60Z" fill="#ff5a8a"/>`) },
  { id: 'e_one', cat: 'eye', name: 'ひとつめ', svg: () => `<circle cx="50" cy="50" r="22" fill="#fff" stroke="${OK_INK}" stroke-width="4"/><circle cx="50" cy="52" r="12" fill="${OK_INK}"/><circle cx="55" cy="46" r="4" fill="#fff"/>` },
  { id: 'e_droopy', cat: 'eye', name: 'たれめ', svg: () => pair(`<circle cx="30" cy="54" r="7" fill="${OK_INK}"/><path d="M20 42 q10 -2 18 6" stroke="${OK_INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`) },
  { id: 'e_glasses', cat: 'eye', name: 'めがね', svg: () => `${pair(`<circle cx="30" cy="50" r="15" fill="#e8f6ff" fill-opacity=".5" stroke="#6a4a2a" stroke-width="4"/><circle cx="30" cy="50" r="5" fill="${OK_INK}"/>`)}<path d="M45 48 q5 -4 10 0" stroke="#6a4a2a" stroke-width="4" fill="none"/>` },
  // くち・はな
  { id: 'm_smile', cat: 'mouth', name: 'にこっ', svg: () => `<path d="M34 46 q16 16 32 0" stroke="${OK_INK}" stroke-width="5" fill="none" stroke-linecap="round"/>` },
  { id: 'm_open', cat: 'mouth', name: 'あーん', svg: () => `<path d="M30 40 q20 4 40 0 q-4 28 -20 28 q-16 0 -20 -28Z" fill="#c8384f" stroke="${OK_INK}" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="50" cy="60" rx="9" ry="5" fill="#ff8aa0"/>` },
  { id: 'm_cat', cat: 'mouth', name: 'ねこの くち', svg: () => `<path d="M30 46 q10 10 20 0 q10 10 20 0" stroke="${OK_INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M45 36 h10 l-5 6z" fill="#ff8aa0"/>` },
  { id: 'm_tongue', cat: 'mouth', name: 'べー', svg: () => `<path d="M32 44 q18 10 36 0" stroke="${OK_INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M44 48 q0 16 8 16 q8 0 8 -16z" fill="#ff7a9a" stroke="#d84a6a" stroke-width="2.5"/>` },
  { id: 'm_beak', cat: 'mouth', name: 'くちばし', svg: () => `<path d="M32 42 L68 42 L50 64Z" fill="#ffb020" stroke="#d88a10" stroke-width="3" stroke-linejoin="round"/><path d="M34 44 L66 44" stroke="#d88a10" stroke-width="2"/>` },
  { id: 'm_pig', cat: 'mouth', name: 'ぶたの はな', svg: () => `<ellipse cx="50" cy="50" rx="18" ry="13" fill="#ffb8c8" stroke="#e0809a" stroke-width="3.5"/><ellipse cx="44" cy="50" rx="3" ry="5" fill="#c86a84"/><ellipse cx="56" cy="50" rx="3" ry="5" fill="#c86a84"/>` },
  { id: 'm_cheek', cat: 'mouth', name: 'ほっぺ', svg: () => pair(`<ellipse cx="22" cy="50" rx="11" ry="7" fill="#ff9ab4" opacity=".75"/>`) },
  { id: 'm_whisker', cat: 'mouth', name: 'ひげ', svg: () => pair(`<path d="M6 40 L34 46 M4 52 L34 52 M6 64 L34 58" stroke="${OK_INK}" stroke-width="3" stroke-linecap="round"/>`) },
  { id: 'm_fang', cat: 'mouth', name: 'きば', svg: () => `<path d="M30 40 q20 12 40 0" stroke="${OK_INK}" stroke-width="4.5" fill="none" stroke-linecap="round"/>${pair('<path d="M38 44 l4 12 l4 -10z" fill="#fff" stroke="#4a3a3a" stroke-width="2" stroke-linejoin="round"/>')}` },
  // みみ・つの（ふたつ ひとくみ は からだの うえに おく）
  { id: 'r_cat', cat: 'ear', name: 'ねこの みみ', col: true, svg: (c, d) => pair(`<path d="M10 70 L18 20 L44 52Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><path d="M18 60 L21 34 L34 52Z" fill="#ffb8c8"/>`) },
  { id: 'r_rabbit', cat: 'ear', name: 'うさぎの みみ', col: true, svg: (c, d) => pair(`<ellipse cx="32" cy="46" rx="11" ry="40" transform="rotate(-10 32 46)" fill="${c}" stroke="${d}" stroke-width="4"/><ellipse cx="32" cy="48" rx="5" ry="28" transform="rotate(-10 32 48)" fill="#ffb8c8"/>`) },
  { id: 'r_bear', cat: 'ear', name: 'くまの みみ', col: true, svg: (c, d) => pair(`<circle cx="20" cy="50" r="16" fill="${c}" stroke="${d}" stroke-width="4"/><circle cx="20" cy="50" r="8" fill="#ffd0b0"/>`) },
  { id: 'r_dog', cat: 'ear', name: 'いぬの みみ', col: true, svg: (c, d) => pair(`<path d="M30 20 C10 18 4 40 8 66 C10 80 22 78 26 64 C30 50 36 34 30 20Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>`) },
  { id: 'r_fox', cat: 'ear', name: 'きつねの みみ', col: true, svg: (c, d) => pair(`<path d="M8 80 L14 8 L46 56Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><path d="M14 40 L16 16 L32 50Z" fill="#fff"/>`) },
  { id: 'r_unicorn', cat: 'ear', name: 'ユニコーンの つの', svg: () => `<path d="M38 92 L50 6 L62 92Z" fill="#ffe680" stroke="#e0b030" stroke-width="3.5" stroke-linejoin="round"/><path d="M42 70 L58 62 M44 52 L56 44 M46 34 L54 28" stroke="#ff9ec0" stroke-width="4" stroke-linecap="round"/>` },
  { id: 'r_oni', cat: 'ear', name: 'おにの つの', col: true, svg: (c, d) => pair(`<path d="M14 84 C12 50 20 26 34 12 C34 40 40 62 40 84Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>`) },
  { id: 'r_antenna', cat: 'ear', name: 'アンテナ', col: true, svg: (c, d) => pair(`<path d="M42 92 Q36 50 22 26" stroke="${OK_INK}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="22" cy="22" r="11" fill="${c}" stroke="${d}" stroke-width="3.5"/>`) },
  { id: 'r_leaf', cat: 'ear', name: 'はっぱ', svg: () => `<path d="M50 94 Q50 60 50 46" stroke="#5a9a3a" stroke-width="5" fill="none"/><path d="M50 50 C30 50 14 34 16 12 C38 12 52 26 50 50Z" fill="#7ad06a" stroke="#4a9a3a" stroke-width="3.5"/><path d="M50 56 C66 56 84 44 86 24 C66 22 52 36 50 56Z" fill="#8ee07a" stroke="#4a9a3a" stroke-width="3.5"/>` },
  // て・あし・しっぽ・はね
  { id: 'l_hand', cat: 'limb', name: 'て', col: true, svg: (c, d) => pair(`<ellipse cx="14" cy="50" rx="11" ry="15" transform="rotate(25 14 50)" fill="${c}" stroke="${d}" stroke-width="4"/>`) },
  { id: 'l_foot', cat: 'limb', name: 'あし', col: true, svg: (c, d) => pair(`<ellipse cx="28" cy="70" rx="17" ry="11" fill="${c}" stroke="${d}" stroke-width="4"/><path d="M20 66 v6 M28 64 v8 M36 66 v6" stroke="${d}" stroke-width="2.5" stroke-linecap="round"/>`) },
  { id: 'l_curl', cat: 'limb', name: 'くるん しっぽ', col: true, svg: (c, d) => `<path d="M10 80 C40 82 70 70 70 44 C70 22 44 20 42 40 C40 54 56 58 60 46" stroke="${d}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M10 80 C40 82 70 70 70 44 C70 22 44 20 42 40 C40 54 56 58 60 46" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>` },
  { id: 'l_fluffy', cat: 'limb', name: 'ふさふさ しっぽ', col: true, svg: (c, d) => `<path d="M10 82 C20 50 50 30 78 12 C94 30 82 70 46 86 C30 92 16 90 10 82Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><path d="M70 22 C86 30 84 50 74 60 C80 44 78 32 70 22Z" fill="#fff"/>` },
  { id: 'l_fishtail', cat: 'limb', name: 'さかなの しっぽ', col: true, svg: (c, d) => `<path d="M46 92 C44 70 48 56 50 46 C30 40 14 24 12 8 C30 14 44 24 50 36 C56 24 70 14 88 8 C86 24 70 40 50 46 C52 56 56 70 54 92Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>` },
  { id: 'l_angel', cat: 'limb', name: 'てんしの はね', svg: () => pair(`<path d="M40 40 C24 14 4 18 4 36 C4 46 12 50 8 58 C14 64 22 60 22 68 C30 72 38 60 40 40Z" fill="#fff" stroke="#9ab8e0" stroke-width="3.5" stroke-linejoin="round"/>`) },
  { id: 'l_bat', cat: 'limb', name: 'こうもりの はね', col: true, svg: (c, d) => pair(`<path d="M42 40 L6 20 C8 34 4 44 2 56 C10 52 14 56 14 64 C20 58 26 60 28 68 C32 58 38 52 42 52Z" fill="${c}" stroke="${d}" stroke-width="3.5" stroke-linejoin="round"/>`) },
  { id: 'l_butterfly', cat: 'limb', name: 'ちょうの はね', col: true, svg: (c, d) => pair(`<path d="M46 48 C30 18 6 14 6 32 C6 46 26 50 46 50 C26 52 12 62 16 76 C22 90 40 72 46 52Z" fill="${c}" stroke="${d}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="22" cy="32" r="6" fill="#fff" opacity=".8"/>`) },
  { id: 'l_fin', cat: 'limb', name: 'ひれ', col: true, svg: (c, d) => `<path d="M14 84 C20 40 46 14 80 8 C70 30 70 60 84 84Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><path d="M30 76 C34 50 50 30 70 20 M50 80 C52 60 60 44 72 36" stroke="${d}" stroke-width="2.5" fill="none"/>` },
  // かざり
  { id: 'd_ribbon', cat: 'deco', name: 'リボン', col: true, svg: (c, d) => `<path d="M50 50 L12 26 C6 36 6 64 12 74Z M50 50 L88 26 C94 36 94 64 88 74Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="50" r="11" fill="${c}" stroke="${d}" stroke-width="4"/>` },
  { id: 'd_crown', cat: 'deco', name: 'おうかん', svg: () => `<path d="M12 78 L12 30 L32 52 L50 18 L68 52 L88 30 L88 78Z" fill="#ffd34f" stroke="#c8901a" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="62" r="7" fill="#ff5a8a"/><circle cx="28" cy="66" r="5" fill="#6ab8f0"/><circle cx="72" cy="66" r="5" fill="#7ad06a"/>` },
  { id: 'd_hat', cat: 'deco', name: 'ぼうし', col: true, svg: (c, d) => `<ellipse cx="50" cy="76" rx="44" ry="12" fill="${c}" stroke="${d}" stroke-width="4"/><path d="M24 74 C24 30 34 18 50 18 C66 18 76 30 76 74Z" fill="${c}" stroke="${d}" stroke-width="4"/><rect x="24" y="58" width="52" height="10" fill="#fff" opacity=".7"/>` },
  { id: 'd_flower', cat: 'deco', name: 'はな', col: true, svg: (c, d) => `${[0, 72, 144, 216, 288].map(a => `<circle cx="${(50 + 24 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(50 + 24 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="18" fill="${c}" stroke="${d}" stroke-width="3"/>`).join('')}<circle cx="50" cy="50" r="14" fill="#ffd34f" stroke="#e0a020" stroke-width="3"/>` },
  { id: 'd_star', cat: 'deco', name: 'ほし', col: true, svg: (c, d) => `<path d="M50 8 L61 38 L92 40 L68 60 L76 92 L50 74 L24 92 L32 60 L8 40 L39 38Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/>` },
  { id: 'd_heart', cat: 'deco', name: 'ハート', col: true, svg: (c, d) => `<path d="M50 88 C18 66 8 46 12 30 C16 14 38 10 50 30 C62 10 84 14 88 30 C92 46 82 66 50 88Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><ellipse cx="32" cy="34" rx="6" ry="9" fill="#fff" opacity=".6"/>` },
  { id: 'd_wand', cat: 'deco', name: 'まほうの つえ', svg: () => `<path d="M22 92 L60 40" stroke="#c99a6c" stroke-width="7" stroke-linecap="round"/><path d="M66 6 L72 24 L92 26 L76 38 L82 58 L66 46 L50 58 L56 38 L40 26 L60 24Z" fill="#ffd34f" stroke="#e0a020" stroke-width="3.5" stroke-linejoin="round"/>` },
  { id: 'd_scarf', cat: 'deco', name: 'マフラー', col: true, svg: (c, d) => `<path d="M6 36 C30 50 70 50 94 36 L94 54 C70 66 30 66 6 54Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><path d="M62 58 L60 92 L78 90 L76 56Z" fill="${c}" stroke="${d}" stroke-width="4" stroke-linejoin="round"/><path d="M62 84 h16 M30 44 v14 M50 46 v14" stroke="#fff" stroke-width="3" opacity=".7"/>` },
];
for (const s of STAMPS) s.pr = String(s.svg).includes('pair(');   // ふたつで ひとくみ（あいだを かえられる）
const STAMP = Object.fromEntries(STAMPS.map(s => [s.id, s]));
const PAIR_MIN = -12, PAIR_MAX = 40;
// いろを こく する（ふちの いろ）
function okDark(hex, k = .72) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return '#' + [r, g, b].map(v => Math.round(v * k).toString(16).padStart(2, '0')).join('');
}
// g … ふたつの あいだ（pr の スタンプだけ）。よこはばは size × (100 + 2g) / 100
function stampSVG(id, c = '#ffb8d0', size = 100, g = 0) {
  const s = STAMP[id]; if (!s) return '';
  if (!s.pr) g = 0;
  PAIR_G = g; const body = s.svg(c, okDark(c)); PAIR_G = 0;
  const w = 100 + 2 * g;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-g} 0 ${w} 100" width="${size * w / 100}" height="${size}">${body}</svg>`;
}
