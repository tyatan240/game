// ② マスの きおく
import { makeGrid } from './make.js';
import { KS, speed, say, later, ms, lhNew, lhRec } from './state.js';
import { mark, CROSS, ask } from './pics.js';
import { after } from './fruit.js';

let Q = null; export const q = () => Q;
const $ = s => document.querySelector(s), cell = i => $(`.cell[data-i="${i}"]`);

export function start(c) {
  Q = makeGrid(KS().grid.lv); Q.iid = lhNew(); Q.sel = []; Q.open = false; const sec = Q.sec * speed();
  c.view().innerHTML = `${c.top()}<div class="play"><div class="stage sq"><div class="mgrid" style="grid-template-columns:repeat(${Q.g},1fr)">${[...Array(Q.g * Q.g)].map((_, i) => `<button class="cell" data-act="kans" data-arg="${i}" data-i="${i}" aria-label="${(i / Q.g | 0) + 1}だんめ ${i % Q.g + 1}ばんめの マス"></button>`).join('')}</div></div><div id="panel"></div></div>`;
  c.view().scrollTop = 0; $('#panel').innerHTML = `${ask(Q.look)}<div class="tbar"><i style="animation-duration:${ms(sec * 1000)}ms"></i></div>`; say(Q.look);
  if (Q.seq) Q.marks.forEach((m, k) => { const u = sec * 1000 / Q.n; later(() => { cell(m.at).innerHTML = mark(m.m); cell(m.at).classList.add('lit'); }, 300 + u * k); later(() => { cell(m.at).innerHTML = ''; cell(m.at).classList.remove('lit'); }, 300 + u * k + u * .82); });
  else Q.marks.forEach(m => { cell(m.at).innerHTML = mark(m.m); cell(m.at).classList.add('lit'); });
  later(() => { document.querySelectorAll('.cell').forEach(e => { e.innerHTML = ''; e.classList.remove('lit'); }); later(() => { $('.mgrid').classList.add('tap'); $('#panel').innerHTML = `${ask(Q.say, mark(Q.target))}<div class="hint" id="left"></div>`; left(); Q.open = true; say(Q.say); }, 500); }, sec * 1000 + (Q.seq ? 400 : 0));
}
const left = () => { $('#left').textContent = `あと ${Q.ans.length - Q.sel.length}つ えらんでね`; };
export function answer(c, a) {
  if (!Q || !Q.open) return; const i = +a, at = Q.sel.indexOf(i); sTap();
  if (at >= 0) { if (Q.seq && at !== Q.sel.length - 1) return; Q.sel.splice(at, 1); cell(i).classList.remove('sel'); cell(i).innerHTML = ''; return left(); }   // もういちど タップで もどせる
  Q.sel.push(i); cell(i).classList.add('sel'); if (Q.seq) cell(i).innerHTML = `<em>${Q.sel.length}</em>`; left();
  if (Q.sel.length === Q.ans.length) { Q.open = false; later(() => judge(c), 350); }
}
function judge(c) {
  const right = Q.sel.filter((x, k) => Q.seq ? Q.ans[k] === x : Q.ans.includes(x)).length, n = Q.ans.length, ok = right === n, half = right * 2 >= n; ok ? sOk() : sNg();
  $('.mgrid').classList.remove('tap');
  document.querySelectorAll('.cell').forEach(e => { const i = +e.dataset.i, k = Q.sel.indexOf(i), m = Q.marks.find(x => x.at === i), t = Q.ans.indexOf(i), good = k >= 0 && (Q.seq ? t === k : t >= 0); e.classList.remove('sel');
    e.innerHTML = (m ? mark(m.m) : '') + (Q.seq && t >= 0 ? `<em>${t + 1}</em>` : '') + (k >= 0 && !good ? CROSS : ''); e.classList.add(good ? 'hit' : k >= 0 ? 'miss' : t >= 0 ? 'was' : 'off'); });
  const pt = i => `${(i / Q.g | 0) + 1}-${i % Q.g + 1}`;
  lhRec(Q.iid, { questionKey: `kioku:grid:${Q.seq ? 'seq' : Q.two ? 'two' : 'one'}:${Q.lv}`, topic: 'grid', skill: Q.seq ? 'grid-seq' : Q.two ? 'grid-two' : 'grid-one', difficulty: Q.lv, questionText: `${Q.g}×${Q.g}の マス：${Q.say}`, correctAnswer: Q.ans.map(pt).join('、'), userAnswer: Q.sel.map(pt).join('、'), isCorrect: ok, params: { n, right } });
  const g = ok ? c.star(1) : 0, ch = c.done(ok ? 1 : half ? 0 : -1);
  after(c, ok || half, ok ? 'ぜんぶ あたり！' : half ? 'おしい！' : 'ざんねん！', ok ? 'よく おぼえていたね' : `${n}つの うち ${right}つ あたり。ひかっている マスが せいかいだよ`, g, ch);
}
