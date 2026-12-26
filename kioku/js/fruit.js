// ① くだものの おさら
import { makeFruit } from './make.js';
import { FR } from './data.js';
import { KS, speed, say, later, ms, lhNew, lhRec } from './state.js';
import { fruit, PLATE, TRAY, CLOTH, ask, wrap } from './pics.js';

const POS = { 3: [[50, 27], [30, 66], [70, 66]], 4: [[33, 32], [67, 32], [33, 70], [67, 70]], 5: [[30, 30], [70, 30], [50, 50], [30, 71], [70, 71]], 6: [[25, 34], [50, 28], [75, 34], [25, 68], [50, 74], [75, 68]],
  7: [[36, 24], [64, 24], [20, 50], [50, 50], [80, 50], [36, 77], [64, 77]], 8: [[27, 27], [50, 22], [73, 27], [35, 51], [65, 51], [27, 75], [50, 80], [73, 75]] };
POS[9] = [[27, 26], [50, 21], [73, 26], [19, 51], [50, 51], [81, 51], [27, 76], [50, 81], [73, 76]];
let Q = null; export const q = () => Q;

function plate(list) {
  const n = list.length, size = Q.row ? Math.min(20, 92 / n) : [0, 0, 0, 27, 26, 24, 22, 19.5, 18.5, 17.5][n];
  return list.map((f, i) => { if (!f) return ''; const [x, y] = Q.row ? [4 + 92 * (i + .5) / n, 49] : POS[n][i];
    return `<button class="fb" data-act="kans" data-arg="@${i}" data-i="${i}" style="left:${x}%;top:${y}%;width:${size}%" aria-label="${FR[f].ja}">${fruit(f)}</button>`; }).join('');
}
const $ = s => document.querySelector(s), stage = () => $('#stage');
const put = list => { $('#plate').innerHTML = plate(list); };
const cover = on => stage().classList.toggle('cov', on);
const panel = h => { $('#panel').innerHTML = h; };

export function start(c, force) {
  Q = makeFruit(KS().fruit.lv, Q && Q.kind, force); Q.iid = lhNew(); Q.sel = []; Q.open = false;
  const sec = Q.sec * speed();
  c.view().innerHTML = `${c.top()}<div class="play"><div class="stage" id="stage">${Q.row ? TRAY : PLATE}<div id="plate"></div>${CLOTH}</div><div id="panel"></div></div>`;
  put(Q.scene); c.view().scrollTop = 0;
  panel(`${ask('よーく みてね')}<div class="tbar"><i style="animation-duration:${ms(sec * 1000)}ms"></i></div>`);
  say('よーく みてね');
  later(() => { cover(true); panel('<div class="ask"><b>かくしちゃうよ…</b></div>'); later(() => question(c), 900); }, sec * 1000);
}
function question(c) {
  if (Q.after) { put(Q.after); cover(false); }
  const pics = l => l.map(f => `<button data-act="kans" data-arg="${f}" aria-label="${FR[f].ja}">${fruit(f)}<span>${FR[f].ja}</span></button>`).join('');
  let h = ask(Q.say, Q.target && (Q.kind === 'was' || Q.kind === 'count') ? fruit(Q.target) : '');
  if (Q.kind === 'was') h += '<div class="ch two"><button class="yes" data-act="kans" data-arg="yes">あった</button><button class="no" data-act="kans" data-arg="no">なかった</button></div>';
  else if (Q.kind === 'count') h += `<div class="ch five">${Q.choices.map(n => `<button data-act="kans" data-arg="${n}">${n}</button>`).join('')}</div>`;
  else if (Q.tap) h += `<div class="hint">うえの くだものを ${Q.tap}つ タップ</div>`;
  else if (Q.kind === 'order') h += `<div class="slots">${Q.ans.map((_, i) => `<span>${i + 1}</span>`).join('')}</div><div class="ch pics n${Q.choices.length}">${pics(Q.choices)}</div>`;
  else h += `<div class="ch pics n${Q.choices.length}">${pics(Q.choices)}</div>`;
  panel(h); Q.open = true; if (Q.tap) stage().classList.add('tap'); say(Q.say);
}
export function answer(c, a) {
  if (!Q || !Q.open) return;
  const pos = a[0] === '@';
  if (pos !== !!Q.tap) return;
  if (Q.tap) {
    const i = +a.slice(1), at = Q.sel.indexOf(i), b = $(`.fb[data-i="${i}"]`); sTap();
    if (at >= 0) { Q.sel.splice(at, 1); b.classList.remove('sel'); return; }
    Q.sel.push(i); b.classList.add('sel'); if (Q.sel.length < Q.tap) return;
    return judge(c, [...Q.sel].sort((x, y) => x - y).join() === Q.ans.join(), Q.sel.map(k => FR[Q.after[k]].ja).join('・'));
  }
  if (Q.kind === 'order') {
    const at = Q.sel.indexOf(a); sTap(); if (at >= 0) { if (at !== Q.sel.length - 1) return; Q.sel.pop(); } else Q.sel.push(a);   // さいごの 1つ は もういちど タップで もどせる
    document.querySelectorAll('.slots span').forEach((e, i) => { e.innerHTML = Q.sel[i] ? fruit(Q.sel[i]) : i + 1; });
    document.querySelectorAll('.ch button').forEach(e => e.classList.toggle('sel', Q.sel.includes(e.dataset.arg)));
    if (Q.sel.length < Q.ans.length) return;
    return judge(c, Q.sel.join() === Q.ans.join(), Q.sel.map(f => FR[f].ja).join('→'));
  }
  Q.sel = [a]; judge(c, a === String(Q.ans), Q.kind === 'was' ? (a === 'yes' ? 'あった' : 'なかった') : FR[a] ? FR[a].ja : a);
}
function judge(c, ok, ua) {
  Q.open = false; stage().classList.remove('tap'); ok ? sOk() : sNg();
  const t = Q.target && FR[Q.target].ja;
  const ca = { was: Q.ans === 'yes' ? 'あった' : 'なかった', order: Q.kind === 'order' && Q.ans.map(f => FR[f].ja).join('→'), swap: Q.kind === 'swap' && Q.ans.map(i => FR[Q.scene[i]].ja).join('・'), count: String(Q.ans) }[Q.kind] || t;
  lhRec(Q.iid, { questionKey: `kioku:fruit:${Q.kind}:${Q.lv}`, topic: 'fruit', skill: 'fruit-' + Q.kind, difficulty: Q.lv, questionText: Q.say, correctAnswer: ca, userAnswer: ua, isCorrect: ok, params: { n: Q.scene.filter(Boolean).length } });
  const g = ok ? c.star(1) : 0, ch = c.done(ok ? 1 : -1);
  // こたえあわせ：ぬのを とって せいかいを ひからせる（ふえた・いれかわった は いまの ならび のまま）
  if (!Q.tap) put(Q.scene); cover(false);
  const list = Q.tap ? Q.after : Q.scene, hit = i => Q.tap ? Q.ans.includes(i) : Q.kind === 'nth' ? i === Q.at : Q.kind === 'order' || (Q.kind === 'was' && Q.ans === 'no') ? false : list[i] === Q.target;
  document.querySelectorAll('.fb').forEach(b => { const i = +b.dataset.i; b.classList.toggle('hit', hit(i)); b.classList.toggle('dim', !hit(i) && list.some((x, k) => x && hit(k))); if (Q.kind === 'order') b.insertAdjacentHTML('beforeend', `<em>${i + 1}</em>`); });
  const why = { was: Q.ans === 'yes' ? `${t}は あったよ` : `${t}は なかったよ`, which: `${t}が あったよ`, gone: `なくなったのは ${t}`, count: `${t}は ${Q.ans}こ`, nth: `こたえは ${t}`, order: 'ばんごうの じゅんばんだよ', added: `ふえたのは ${t}`, swap: `いれかわったのは ${ca.split('・').join(' と ')}` }[Q.kind];
  after(c, ok, ok ? 'せいかい！' : 'ざんねん！', why, g, ch);
}
// こたえの あとの ひとこと と「つぎへ」（マスの きおく でも つかう）
export function after(c, ok, head, why, g, ch) {
  panel(`${c.moko(ok, `${head}${g ? ` ⭐＋${g}` : ''}<small>${wrap(why)}</small>`)}${ch ? `<div class="lvch ${ch > 0 ? 'up' : ''}">${ch > 0 ? 'レベル アップ！' : 'つぎは すこし やさしく するね'}　レベル ${KS()[c.R.game].lv}</div>` : ''}<button class="big" data-act="knext">${c.R.i + 1 < c.N ? 'つぎへ' : 'けっかを みる'}</button>`);
  if (ch > 0) later(sBuy, 500); say(`${head} ${why}`);
}
