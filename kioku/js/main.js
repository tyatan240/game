/* モコの きおく ゲーム（docs/memory-game-spec.md）。タイトル・1かい 5もんの ながれ・けっか。
   もんだいづくりは make.js、がめんは fruit.js・grid.js・pair.js、ほぞんと ⭐は state.js */
import { GAMES, GN, KS, capLeft, addStars, judge, played, prize, say, later, stopAll } from './state.js';
import { ICON } from './pics.js';
import * as fruitG from './fruit.js';
import * as gridG from './grid.js';
import * as pairG from './pair.js';

const N = 5, G = { fruit: fruitG, grid: gridG, pair: pairG }, $v = () => document.getElementById('view');
const DESC = { fruit: 'おさらの くだものを おぼえよう', grid: 'マークが あった マスは どこ？', pair: 'おなじ なかまの カードを さがそう' };
let R = null;   // いまの 1かい {game,i,ok,earned,full,up,down,bonus}
export const meter = (g, n = KS()[g].lv) => `<span class="meter" role="img" aria-label="レベル ${n}">${[...Array(10)].map((_, i) => `<i class="${i < n ? 'on' : i < KS()[g].best ? 'was' : ''}"></i>`).join('')}</span>`;

function title() {
  stopAll(); R = null; document.body.classList.remove('playing');
  $v().innerHTML = `<div class="card khello">${charSVG(S.equip, 'happy')}<div><b>どれで あそぶ？</b><small>${capLeft() ? 'よく みて、おぼえて、こたえよう' : 'きょうの ⭐は もう いっぱい！ あそぶのは いくらでも できるよ'}</small></div></div>
  <div class="kgames">${GAMES.map(g => `<button class="kgame ${g}" data-act="kplay" data-arg="${g}"><span class="kic">${ICON[g]()}</span><span class="ktx"><b>${GN[g]}</b><small>${DESC[g]}</small><span class="klv">レベル ${KS()[g].lv} ${meter(g)}</span></span></button>`).join('')}</div>
  <p class="muted">${GAMES.every(g => KS()[g].best >= 10) ? 'ぜんぶ レベル10 たっせい！ ものしりだね' : '3つとも レベル10に なると、とくべつな メガネが もらえるよ'}</p>
  <a class="big gray khome" href="../index.html">おうちへ</a>`;
  $v().scrollTop = 0;
}
function start(game) { stopAll(); R = { game, i: 0, ok: 0, earned: 0, full: false, up: 0, bonus: 0, lv0: KS()[game].lv }; document.body.classList.add('playing'); G[game].start(ctx); }

// ゲームから つかう どうぐ
const ctx = {
  get R() { return R; }, N, view: $v,
  // うえの だん（やめる・なんもんめ・レベル）
  top: () => `<div class="qtop"><button data-act="kstop">やめる</button><b>${R.game === 'pair' ? GN.pair : `もんだい ${R.i + 1}／${N}`}</b><span class="lvb">レベル ${KS()[R.game].lv}</span></div>`,
  // 1もん おわり。res：1 せいかい・0 おしい・-1 まちがい。レベルの うごき を かえす
  done(res, up) { const ch = judge(R.game, res, up); if (res > 0) R.ok++; if (ch === 2) R.up++; if (ch) R.last = ch; return ch; },
  star(n) { const g = addStars(n); if (g < n) R.full = true; R.earned += g; updPts(); return g; },
  next() { stopAll(); if (++R.i < N) G[R.game].start(ctx); else finish(); },
  finish: o => finish(o), title,
  moko: (ok, txt) => `<div class="say ${ok ? 'good' : 'soso'}"><span class="face">${charSVG(S.equip, ok ? 'happy' : 'normal', ok ? 'hop' : '')}</span><b>${txt}</b></div>`,
};

function finish(o = {}) {
  stopAll(); const g = R.game, k = KS()[g]; played(g);
  if (g !== 'pair' && R.ok === N) R.bonus = ctx.star(3);
  if (R.up) ctx.star(2 * R.up);
  const got = prize(), up = k.lv > R.lv0, dn = k.lv < R.lv0; (up || got) ? sBuy() : sOk();
  const head = o.head || (R.ok === N ? 'ぜんぶ せいかい！' : R.ok >= 3 ? 'よく おぼえたね！' : 'さいごまで がんばったね！');
  say(up ? `レベル ${k.lv} に あがったよ！` : head);
  $v().innerHTML = `<div class="card kres">${charSVG(S.equip, 'happy', 'hop')}<h3>${head}</h3><div>${o.sub || `${N}もん ちゅう ${R.ok}もん せいかい`}</div>
  <div class="stars">⭐＋${R.earned}</div>${R.bonus ? `<div class="muted">ぜんぶ せいかいの ボーナス ＋${R.bonus} いり</div>` : ''}${R.full ? '<div class="kfull">きょうの ⭐は もう いっぱい！ また あした もらえるよ</div>' : ''}
  <div class="klvup ${up ? 'up' : ''}"><b>${up ? 'レベル アップ！' : dn ? 'すこし やさしく したよ' : 'いまの レベル'}　レベル ${k.lv}</b>${meter(g)}</div>
  <div class="btns"><button class="big" data-act="kplay" data-arg="${g}">もういちど</button><button class="big sub" data-act="ktitle">ほかの ゲーム</button></div></div>`;
  document.body.classList.remove('playing');
  if (got) later(() => showPop(`<div style="width:150px;margin:0 auto">${charSVG({ ...S.equip, acc: 'a_kioku' }, 'happy', 'hop')}</div><h3>ものしり メガネ</h3><div>3つとも レベル10！<br>とくべつな メガネを もらったよ</div><div class="btns"><button class="big gray" data-act="close">とじる</button><button class="big" data-act="kwear">つけてみる</button></div>`), 700);
}

Object.assign(ACT, {
  close: () => { sTap(); closePop(); },
  kplay: g => { sTap(); if (g === 'pair') { stopAll(); document.body.classList.remove('playing'); R = null; pairG.menu(ctx); } else start(g); },
  kpgo: () => { sTap(); start('pair'); },
  kpkind: k => { sTap(); KS().pair.kinds = [k]; save(); pairG.menu(ctx); },
  ktitle: () => { sTap(); title(); },
  kstop: () => { sTap(); showPop('<h3>やめる？</h3><div>ここまでの ⭐と レベルは のこるよ</div><div class="btns"><button class="big gray" data-act="kquit">やめる</button><button class="big" data-act="close">つづける</button></div>'); },
  kquit: () => { closePop(); title(); },
  knext: () => { sTap(); ctx.next(); },
  ksay: () => { const e = document.querySelector('[data-say]'); if (e) say(e.dataset.say, true); },
  kwear: () => { sBuy(); S.equip.acc = 'a_kioku'; save(); closePop(); },
  kans: a => { if (R) G[R.game].answer(ctx, a); },
});
addEventListener('pagehide', stopAll);
try { LH.startSession({ subject: 'kioku', mode: 'practice' }); } catch (e) { }
updPts(); title(); document.body.dataset.ready = '1';
window.__kioku = { get R() { return R; }, G, KS, start, title, finish, judge, prize, addStars };   // テスト用
