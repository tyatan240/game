// ③ ペアさがし。ペアの しゅるい は えらべる（えいご は ABCぼうけんで おぼえた ことば だけ）
import { makePair, pairStars } from './make.js';
import { PAIR_KINDS, PAIR_LV, PEEK_LV } from './data.js';
import { KS, GN, speed, say, later, lhNew, lhRec } from './state.js';
import { fruit, dots, BACK, wrap } from './pics.js';

let Q = null, EN = null; export const q = () => Q;
const $ = s => document.querySelector(s), card = i => $(`.pc[data-i="${i}"]`);
// えいごの ことば（ABCぼうけんの データ と え）。よめなければ えいご は えらべない だけ
async function loadEn() {
  if (EN) return EN;
  try {
    const [w, st, art, , , , au] = await Promise.all(['data/words.js', 'game/state.js', 'engine/art.js', 'engine/art2.js', 'engine/art3.js', 'engine/art4.js', 'engine/audio.js'].map(f => import('../../abc/js/' + f)));
    let d = {}; try { d = JSON.parse(localStorage.getItem(PKEY('abc-adventure-v1')) || 'null') || {}; } catch (e) { }
    const seen = new Set(), known = st.knownOf(d).words.map(id => w.WORD[id]).filter(x => x && !x.future && art.WORD_ART[x.art] && x.word.length <= 9 && !seen.has(x.word) && !seen.has(x.art) && seen.add(x.word) && seen.add(x.art));
    EN = { words: known, wordArt: art.wordArt, speak: t => { if (S.settings.sound !== false) try { au.speak(t); } catch (e) { } } };
  } catch (e) { EN = { words: [], err: 1 }; }
  return EN;
}
// いま えらべない わけ（えらべる なら ''）
function why(k) {
  const lv = KS().pair.lv; if (k.lv && KS().pair.best < k.lv) return `レベル${k.lv}から`;
  if (k.id === 'en') { if (!EN) return 'よみこみちゅう'; const d = PAIR_LV[lv] - EN.words.length; if (d > 0) return `ABCぼうけんで ことばを あと ${d}こ`; }
  return '';
}
const kindNow = () => { const id = (KS().pair.kinds || [])[0], k = PAIR_KINDS.find(x => x.id === id); return k && !why(k) ? k.id : 'same'; };
export async function menu(c) {
  const draw = () => { const now = kindNow(), lv = KS().pair.lv;
    c.view().innerHTML = `<div class="qtop"><button data-act="ktitle">もどる</button><b>${GN.pair}</b><span class="lvb">レベル ${lv}</span></div><div class="card pmenu"><h3>どの カードで あそぶ？</h3>
    <div class="kinds">${PAIR_KINDS.map(k => { const w = why(k); return `<button class="${k.id === now ? 'on' : ''}" ${w ? 'disabled' : ''} data-act="kpkind" data-arg="${k.id}"><b>${wrap(k.n)}</b><small>${wrap(w || k.ex)}</small></button>`; }).join('')}</div>
    <p class="muted">カードは ${PAIR_LV[lv] * 2}まい。${lv <= PEEK_LV ? 'さいしょに ちらっと みせるよ' : '2まい めくって ペアを さがそう'}</p><button class="big" data-act="kpgo">はじめる</button></div>`; };
  draw(); if (!EN) { await loadEn(); if ($('.pmenu')) draw(); }
}
const face = x => x.t === 'fruit' ? fruit(x.v) : x.t === 'dots' ? dots(x.v) : x.t === 'word' ? `<i data-art="${x.v}"></i>` : `<b class="t-${x.t} l${Math.min(9, [...x.v].length)}">${x.v}</b>`;
export async function start(c) {
  const R0 = c.R; if ((KS().pair.kinds || [])[0] === 'en') { await loadEn(); if (c.R !== R0) return; }   // よみこみの あいだに やめた
  Q = makePair(KS().pair.lv, kindNow(), EN ? EN.words : []); Object.assign(Q, { iid: lhNew(), up: [], got: 0, turns: 0, open: false });
  c.view().innerHTML = `${c.top()}<div class="play one"><div class="cards c${Q.cards.length} k-${Q.kind}">${Q.cards.map((x, i) => `<button class="pc" data-act="kans" data-arg="${i}" data-i="${i}" aria-label="カード"><span class="in"><span class="bk">${BACK}</span><span class="ft">${face(x)}</span></span></button>`).join('')}</div>
  <div class="pinfo"><span>めくった <b id="turns">0</b>かい</span><span>とった <b id="got">0</b>／${Q.pairs}</span></div></div>`;
  c.view().scrollTop = 0;
  document.querySelectorAll('[data-art]').forEach(e => { const cv = EN.wordArt(e.dataset.art, 96); cv.style.width = cv.style.height = ''; e.appendChild(cv); });
  if (Q.lv <= PEEK_LV) { say('ちらっと みせるよ'); later(() => all(true), 250); later(() => { all(false); Q.open = true; }, 250 + 2000 * speed()); } else { say('ペアを さがしてね'); Q.open = true; }
}
const all = on => document.querySelectorAll('.pc').forEach(e => e.classList.toggle('up', on));
export function answer(c, a) {
  const i = +a; if (!Q || !Q.open || Q.up.includes(i) || Q.cards[i].done) return;
  sTap(); Q.up.push(i); card(i).classList.add('up'); const x = Q.cards[i]; if (x.say && EN) EN.speak(x.say);
  if (Q.up.length < 2) return;
  Q.turns++; $('#turns').textContent = Q.turns; const [p, s] = Q.up;
  if (Q.cards[p].p === Q.cards[s].p) {
    Q.cards[p].done = Q.cards[s].done = true; Q.up = []; Q.got++; $('#got').textContent = Q.got;
    later(() => { sOk(); [p, s].forEach(k => card(k).classList.add('got')); }, 380);
    if (Q.got === Q.pairs) { Q.open = false; later(() => clear(c), 1300); }
  } else { Q.open = false; later(() => { [p, s].forEach(k => card(k).classList.remove('up')); Q.up = []; Q.open = true; }, 1100 * speed()); }
}
function clear(c) {
  const st = pairStars(Q.turns, Q.pairs), ok = st >= 2, k = PAIR_KINDS.find(x => x.id === Q.kind);
  lhRec(Q.iid, { questionKey: `kioku:pair:${Q.kind}:${Q.lv}`, topic: 'pair', skill: 'pair-' + Q.kind, difficulty: Q.lv, questionText: `ペアさがし（${k.n}・${Q.pairs * 2}まい）`, correctAnswer: `${Math.floor(Q.pairs * 2.5)}かい いないで ぜんぶ とる`, userAnswer: `${Q.turns}かい`, isCorrect: ok, capMs: 600000, params: { kind: Q.kind, pairs: Q.pairs, turns: Q.turns, stars: st } });
  c.star(st * 2); c.done(ok ? 1 : -1, 2);   // 1かいが ながい ので ⭐2いじょう が 2かい つづいたら レベル アップ
  const best = Math.floor(Q.pairs * 1.5);
  c.finish({ head: st === 3 ? 'すごい きおくりょく！' : st === 2 ? 'よく おぼえたね！' : 'ぜんぶ とれたね！', sub: `<span class="rate" role="img" aria-label="ほし ${st}つ">${[1, 2, 3].map(n => `<svg viewBox="0 0 40 40"><polygon points="${star(20, 21, 17, 7.4)}" fill="${n <= st ? '#ffc93c' : '#eee4dc'}" stroke="${n <= st ? '#d99a1a' : '#d8ccc2'}" stroke-width="2.5" stroke-linejoin="round"/></svg>`).join('')}</span><br>${Q.turns}かいで ${Q.pairs}ペア とったよ${st < 3 ? `<br><small>${best}かい までで とると ほし 3つ</small>` : ''}` });
}
