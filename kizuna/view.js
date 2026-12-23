/* モコの キズナ：がめん（ずかん・プロフィール・いっしょに あそぶ・キズナトーク・けっか）。common/kizuna.js の あとに よむ */
'use strict';
const KZ_TOWN = /\/machi\//.test(location.pathname);            // まちの なか か（リンクの みちが ちがう）
const KZ_NONE = { outfit: 'o_none', hat: 'h_none', acc: 'a_none' };
// きせかえ：いまの キャラは そのまま、ほかは おぼえている ふく
const kzEq = id => id.startsWith('mob_') ? { ...KZ_NONE, char: id } : id === S.equip.char ? { ...S.equip } : { ...KZ_NONE, ...((S.looks || {})[id] || {}), char: id };
const kzPic = (id, mood = 'happy', cls = '') => charSVG(kzEq(id), mood, cls);
const kzWide = c => { const p = document.querySelector('#ov .pop'); if (p) p.classList.add('kz-pop', ...(c ? [c] : [])); };
const kzEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- よみあげ（キャラごとに こえの たかさを かえる）---------- */
function kzStop() { try { speechSynthesis.cancel(); } catch (e) { } }
function kzSay(text, who) {
  try {
    if (S.settings.sound === false || !('speechSynthesis' in window)) return; speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[「」♪（）〜]/g, ' ')); u.lang = 'ja-JP'; u.rate = .95;
    u.pitch = who ? .85 + (KZ_CHARS.findIndex(c => c.id === who) * 7 % 11) * .07 : 1.1; speechSynthesis.speak(u);
  } catch (e) { }
}

/* ---------- ぶひん ---------- */
const kzTabs = on => `<div class="kz-tabs">${KZ_TOWN ? `<button class="${on === 'town' ? 'on' : ''}" data-act="kzTown">🐾 まち</button>` : ''}<button class="${on === 'book' ? 'on' : ''}" data-act="kzBook">📖 ずかん</button><button class="${on === 'with' ? 'on' : ''}" data-act="kzWith">🤝 いっしょに</button></div>`;
const kzBar = (have, need) => `<span class="kz-bar"><i style="width:${Math.min(100, have / need * 100)}%"></i></span>`;
function kzMeter(n) {
  const l = kzLvOf(n), nx = KZ_LV[l + 1], base = KZ_LV[l][0];
  return `<div class="kz-meter"><b>${KZ_LV[l][2]} ${KZ_LV[l][1]}</b>${kzBar(nx ? n - base : 1, nx ? nx[0] - base : 1)}<small>${nx ? `あと ${nx[0] - n}で ${nx[1]}` : 'さいこうの なかよし！'}</small></div>`;
}
const kzGainLine = r => !r || !r.add ? '' : `<div class="kz-gain">💜 ${KZ_CH[r.a].n} と ${KZ_CH[r.b].n}　なかよし ＋${r.add}${r.lv1 > r.lv0 ? `<br><b>${KZ_LV[r.lv1][2]} ${KZ_LV[r.lv1][1]}に なったよ！</b>` : ''}</div>`;

/* ---------- ずかん ---------- */
function kzBook() {
  kzStop();
  showPop(`${kzTabs('book')}<h3>📖 なかま ずかん</h3><div class="kz-grid">${KZ_CHARS.map(c => {
    const has = kzHas(c.id), n = kzCount(c.id), nx = has && kzNextCard(c.id);
    return `<button class="kz-c ${has ? '' : 'no'}" data-act="kzProf" data-arg="${c.id}">${kzPic(c.id, has ? 'happy' : 'normal')}<b>${has ? c.n : '？？？'}</b><small>${has ? `${n} / ${KZ_CARDS.length}` : 'まだ だよ'}</small>${nx && nx.have / nx.need >= .6 ? '<i class="kz-near">もうすぐ</i>' : ''}</button>`;
  }).join('')}</div><div class="btns"><button class="big gray" data-act="kzClose">とじる</button></div>`);
  kzWide();
}
const kzVal = (c, k) => { const C = KZ_CH[c]; return k === 'me' ? C.chara : k === 'like' ? C.like : k === 'skill' ? `とくい：${C.good}<br>にがて：${C.weak}` : ''; };
function kzProf(c) {
  if (!KZ_CH[c]) return kzBook(); kzStop();
  const C = KZ_CH[c];
  if (!kzHas(c)) { showPop(`<div class="kz-sil">${kzPic(c, 'normal')}</div><h3>？？？</h3><div>なかまに なると プロフィールが よめるよ</div><div class="kz-hint">👉 ${kzHow(c)}</div><div class="btns"><button class="big gray" data-act="kzBook">ずかんへ</button></div>`); return; }
  const nx = kzNextCard(c), fr = kzFriends(c);
  const row = ([k, icon, name]) => {
    if (kzOpened(c, k)) return `<div class="kz-card on"><b>${icon} ${name}${k[0] === 'p' ? `「${C[k].t}」` : ''}</b>${k[0] === 'p' ? `<button class="kz-go" data-act="kzRead" data-arg="${c}|${k}">よむ</button>` : `<span>${kzVal(c, k)}</span>`}</div>`;
    if (kzSoon(c, k)) return `<div class="kz-card soon"><b>${icon} ${name}</b><span>じゅんびちゅう。もうすぐ ひらくよ</span></div>`;
    const q = kzCard(c, k);
    return `<div class="kz-card lock ${nx && nx.k === k ? 'next' : ''}"><b>🔒 ${name}${nx && nx.k === k ? '<i>つぎは これ！</i>' : ''}</b><span>👉 ${q.text}</span><div class="kz-prog">${kzBar(q.have, q.need)}<small>あと ${Math.max(0, q.need - q.have) || 1}</small><button class="kz-go" data-act="${q.act}" data-arg="${q.arg}">いく</button></div></div>`;
  };
  showPop(`<div class="kz-top"><div class="kz-face">${kzPic(c, 'happy', 'sway')}</div><div><h3>${kzFull(c)}</h3><p>「${C.hi}」</p><small>わかった こと ${kzCount(c)} / ${KZ_CARDS.length}</small></div></div>
    <div class="kz-cards">${KZ_CARDS.map(row).join('')}</div>
    <h4>🤝 ともだち</h4><div class="kz-fr">${fr.length ? fr.map(f => `<button data-act="kzWith" data-arg="${c}|${f.id}">${kzPic(f.id)}<b>${KZ_CH[f.id].n}</b><small>${KZ_LV[kzLvOf(f.n)][2]}${KZ_LV[kzLvOf(f.n)][1]}</small></button>`).join('') : '<p class="muted">まだ これから。いっしょに あそんで なかよく なろう！</p>'}</div>
    ${kzAlbum(c)}
    <div class="btns"><button class="big gray" data-act="kzBook">ずかんへ</button><button class="big" data-act="kzWith" data-arg="${c}">🤝 さそう</button></div>`);
  kzWide();
}
// みた キズナトーク（もういちど みられる）
function kzAlbum(c) {
  const ts = KZ_TALKS.filter(t => t.pair.includes(c) && (kzSeen(t.id) || ADMIN())); if (!ts.length) return '';
  return `<h4>💜 キズナトーク</h4><div class="kz-alb">${ts.map(t => `<button data-act="kzTalk" data-arg="${t.id}">${KZ_CH[t.pair.find(x => x !== c)].n}「${t.t}」</button>`).join('')}</div>`;
}
let kzReading = null;
function kzRead(a) {
  const [c, k] = a.split('|'), P = kzOpened(c, k) && KZ_CH[c][k]; if (!P) return kzProf(c); kzReading = P;
  showPop(`<div class="kz-story"><div class="kz-face">${kzPic(c)}</div><h3>${P.t}</h3>${P.x.map(l => `<p>${l}</p>`).join('')}</div>
    <div class="btns"><button class="big sub" data-act="kzReadSay">🔊 よむ</button><button class="big gray" data-act="kzProf" data-arg="${c}">もどる</button></div>`);
  kzWide(); kzSay(P.x.join(' '));
}

/* ---------- いっしょに あそぶ ---------- */
let kzW = null;
function kzWith(a, b, news) {
  kzStop(); const mine = kzMine(), l = S.kizuna.last || [], ok = x => x && mine.includes(x);
  if (!ok(a)) { a = ok(l[0]) ? l[0] : S.equip.char; if (!ok(b)) b = l[1]; }
  if (!ok(b) || b === a) { const K = KZ_CH[a].key; b = ok(l[1]) && l[1] !== a ? l[1] : ok(l[0]) && l[0] !== a ? l[0] : ok(K) ? K : mine.find(x => x !== a && x.startsWith('mob_')); }
  kzW = { a, b, slot: 'b', news: !!news }; kzWithDraw();
}
function kzWithDraw() {
  const { a, b, slot } = kzW, n = kzN(a, b), hwN = kzLeft(a, b, 'hw'), nwN = kzLeft(a, b, 'news'), k = kzDay(), read = !!((S.shinbun || {}).read || {})[k], r = S.kizuna.p[kzKey(a, b)], full = r && r.day === k && r.got >= KZ_CAP;
  const nx = kzPairTalks(a, b).find(t => !kzSeen(t.id)), rd = nx && kzTalkReady(nx);
  const slotBtn = s => `<button class="kz-slot ${slot === s ? 'on' : ''}" data-act="kzSlot" data-arg="${s}">${kzPic(kzW[s])}<b>${KZ_CH[kzW[s]].n}</b><small>${slot === s ? 'したから えらぶ' : 'かえる'}</small></button>`;
  const keep = (document.querySelector('#ov .kz-pick') || {}).scrollLeft || 0;
  const hw = hwN ? `<button class="kz-do" data-act="kzHw"><i>✏️</i><b>しゅくだい <em>＋${KZ_PTS.hw}</em></b><small>きょう あと ${hwN}かい</small></button>` : `<div class="kz-do off"><i>✏️</i><b>しゅくだい</b><small>また あした！</small></div>`;
  const nw = !nwN ? `<div class="kz-do off"><i>📰</i><b>しんぶん</b><small>また あした！</small></div>` : `<button class="kz-do ${kzW.news ? 'hot' : ''}" data-act="kzNews"><i>📰</i><b>しんぶん <em>＋${KZ_PTS.news}</em></b><small>${read ? 'きょうの ぶんを ふたりで よむ' : 'きょうの しんぶんを よみに いく'}</small></button>`;
  showPop(`${kzTabs('with')}<div class="kz-two">${slotBtn('a')}<span class="kz-and">と</span>${slotBtn('b')}</div>${kzMeter(n)}
    <div class="kz-pick">${kzMine().map(id => `<button class="${id === a || id === b ? 'on' : ''}" data-act="kzPick" data-arg="${id}">${kzPic(id)}<b>${KZ_CH[id].n}</b></button>`).join('')}</div>
    ${rd ? `<button class="kz-ready" data-act="kzTalk" data-arg="${nx.id}">💜 キズナトーク「${nx.t}」が みられるよ！</button>` : nx ? `<div class="kz-hint">💜 ${KZ_LV[nx.lv][1]}に なると キズナトーク「${nx.t}」（あと ${KZ_LV[nx.lv][0] - n}）</div>` : ''}
    ${full ? '<div class="kz-hint">きょうは たくさん あそんだね。つづきは また あした！</div>' : ''}
    <div class="kz-dos">${hw}${nw}</div><p class="muted">まちで ふたりが であったら ふきだしを タップ（＋${KZ_PTS.talk}）</p>
    <div class="btns"><button class="big gray" data-act="kzClose">とじる</button></div>`);
  kzWide(); const pk = document.querySelector('#ov .kz-pick'); if (pk) pk.scrollLeft = keep;
}
function kzPick(id) {
  const s = kzW.slot, o = s === 'a' ? 'b' : 'a'; if (kzW[o] === id) kzW[o] = kzW[s]; kzW[s] = id;   // おなじ こ なら いれかえ
  kzWithDraw();
}
const kzKeep = () => { S.kizuna.last = [kzW.a, kzW.b]; save(); };
const KZ_SUBJ = [['sansu', '🔢', 'さんすう'], ['kokugo', '📖', 'こくご'], ['eigo', '🔤', 'えいご'], ['prog', '🤖', 'プログラミング']];
let kzHws = {};
function kzHw() {
  kzKeep(); if (!KZ_TOWN) { location.href = `machi/index.html#kz=${kzW.a}|${kzW.b}`; return; }   // もんだいは まちで えらぶ
  kzHws = Object.fromEntries(KZ_SUBJ.map(([s]) => [s, window.kzMakeHw ? kzMakeHw(s) : null]));
  showPop(`<div class="kz-two sm">${kzPic(kzW.a)}${kzPic(kzW.b)}</div><h3>なんの しゅくだいを する？</h3><div class="kz-dos one">${KZ_SUBJ.map(([s, i, n]) => kzHws[s] ? `<button class="kz-do" data-act="kzHwGo" data-arg="${s}"><i>${i}</i><b>${n}</b><small>${kzHws[s].label}</small></button>` : `<div class="kz-do off"><i>${i}</i><b>${n}</b><small>${s === 'eigo' ? 'ABCぼうけんで もじを 3つ おぼえたら' : 'いまは おやすみ'}</small></div>`).join('')}</div>
    <p class="muted">さいごまで やれば だいじょうぶ。まちがえても なかよしに なれるよ</p><div class="btns"><button class="big gray" data-act="kzWithBack">もどる</button></div>`);
  kzWide();
}
function kzHwGo(s) { const h = kzHws[s]; if (!h || !kzW) return; S.kizuna.now = { act: 'hw', a: kzW.a, b: kzW.b, key: h.key, at: Date.now() }; save(); location.href = h.url; }
// しゅくだいから もどって きた？（S.hw.kizuna に おわった じこくが はいる）
function kzHwCheck() {
  const w = S.kizuna.now; if (!w || !((S.hw || {}).kizuna > w.at) || !document.querySelector('#ov').classList.contains('hide')) return false;
  S.kizuna.now = null; if (!KZ_CH[w.a] || !KZ_CH[w.b]) { save(); return false; }
  kzResult(kizAdd(w.a, w.b, 'hw')); return true;
}
/* しんぶん */
function kzNews() {
  kzKeep(); const k = kzDay(), read = !!((S.shinbun || {}).read || {})[k];
  if (!read) { if (KZ_TOWN) location.href = '../index.html#shinbun'; else shinbunOpen(); return; }
  if (!kzCanDo(kzW.a, kzW.b, 'news')) return kzWithDraw();
  kzResult(kizAdd(kzW.a, kzW.b, 'news'));
}
const kzNewsBox = k => k === kzDay() && S.shinbun.read[k] && S.kizuna.news !== k ? '<button class="big kz-in" data-act="kzNewsWith">🤝 だれと いっしょに よむ？</button>' : '';
// まちから #shinbun で きた：きょうの しんぶんを ひらく（ほかの ポップアップが なければ）
function kzNewsHash() { if (location.hash !== '#shinbun') return; history.replaceState(null, '', location.pathname); let n = 0; const go = () => { if (document.querySelector('#ov').classList.contains('hide')) shinbunOpen(); else if (n++ < 60) setTimeout(go, 500); }; setTimeout(go, 300); }

/* ---------- けっか ---------- */
function kzResult(r) {
  if (!r) return; const A = KZ_CH[r.a], B = KZ_CH[r.b], up = r.lv1 > r.lv0, line = r.kind === 'news' ? 'news' : r.kind === 'talk' ? 'meet' : 'hw', nx = kzPairTalks(r.a, r.b).find(t => !kzSeen(t.id)), rd = nx && kzTalkReady(nx);
  const says = r.kind === 'story' && !up ? [] : [[r.a, up ? A.fr : A[line]], [r.b, up ? B.fr : B[line]]];
  if (up) { beep(523); setTimeout(() => beep(659), 90); setTimeout(() => beep(784), 180); setTimeout(() => beep(1047, .15), 280); } else beep(784, .06);
  showPop(`<div class="srlabel">${up ? `${KZ_LV[r.lv1][2]} ${KZ_LV[r.lv1][1]}に なったよ！` : r.kind === 'story' ? '💜 キズナが ふかまった' : r.kind === 'news' ? '📰 いっしょに よんだよ' : '✏️ いっしょに がんばったよ'}</div>
    <div class="kz-two ${up ? 'up' : ''}">${kzPic(r.a, 'happy', 'hop')}${kzPic(r.b, 'happy', 'hop')}</div>
    ${says.map(([c, t]) => `<div class="kz-line"><b>${KZ_CH[c].n}</b>「${t}」</div>`).join('')}
    <div class="kz-gain">なかよし ＋${r.add}</div>${kzMeter(r.n)}
    ${r.cards.length ? `<div class="kz-new"><b>あたらしく わかった こと！</b>${r.cards.map(([c, k]) => `<button data-act="${k[0] === 'p' ? 'kzRead' : 'kzProf'}" data-arg="${k[0] === 'p' ? `${c}|${k}` : c}">${KZ_CH[c].n}の「${KZ_CARDS.find(x => x[0] === k)[2]}」</button>`).join('')}</div>` : ''}
    ${rd ? `<button class="kz-ready" data-act="kzTalk" data-arg="${nx.id}">💜 キズナトーク「${nx.t}」が みられるよ！</button>` : ''}
    <div class="btns"><button class="big gray" data-act="kzClose">とじる</button><button class="big sub" data-act="kzWith" data-arg="${r.a}|${r.b}">🤝 つづける</button></div>`);
  kzWide();
}

/* ---------- キズナトーク ---------- */
function kzTalkInfo(id) {
  const t = KZ_TALK[id], [a, b] = t.pair, n = kzN(a, b), need = KZ_LV[t.lv][0];
  showPop(`<div class="srlabel">💜 キズナトーク</div><div class="kz-two">${kzPic(a, 'normal')}${kzPic(b, 'normal')}</div><h3>${t.t}</h3><div>${KZ_CH[a].n} と ${KZ_CH[b].n} が <b>${KZ_LV[t.lv][2]} ${KZ_LV[t.lv][1]}</b>に なると みられるよ</div>
    <div class="kz-prog mid">${kzBar(Math.min(n, need), need)}<small>あと ${need - n}</small></div>
    <div class="btns"><button class="big gray" data-act="kzClose">とじる</button><button class="big" data-act="kzWith" data-arg="${a}|${b}">🤝 いっしょに あそぶ</button></div>`);
  kzWide();
}
// うみべの はいけい（えほんの BK_BG に ない もの）
const KZ_SEA = '<rect width="320" height="200" fill="#cfeeff"/><circle cx="262" cy="36" r="18" fill="#ffe066"/><rect y="92" width="320" height="60" fill="#5ab8e8"/><path d="M0 104 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 M0 126 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M0 150 Q80 136 160 148 T320 144 V200 H0Z" fill="#ffe8b8"/><path d="M40 178 q8 -10 16 0z" fill="#ffb0c0"/><circle cx="286" cy="182" r="5" fill="#fff" opacity=".8"/>';
const kzBg = b => b === 'sea' ? KZ_SEA : (BK_BG[b] || BK_BG.park)();
let kzT = null;
function kzTalkOpen(id) {
  const t = KZ_TALK[id]; if (!t) return; if (!kzSeen(id) && !kzTalkReady(t) && !ADMIN()) return kzTalkInfo(id);
  kzT = { t, q: t.lines.slice(), i: 0, ch: [] }; kzTalkDraw();
}
function kzTalkDraw() {
  const { t, q, i } = kzT, L = q[i], [a, b] = t.pair, prev = L.ask ? q[i - 1] || [a, 'n', ''] : L, who = prev[0], M = { n: 'normal', h: 'happy', o: 'oops' };
  // いま はなして いない こは、その こが さいごに した かおの まま
  const mood = c => { for (let k = L.ask ? i - 1 : i; k >= 0; k--) if (!q[k].ask && q[k][0] === c) return M[q[k][1]]; return 'normal'; };
  const ch = (c, x, flip) => `<g transform="translate(${x + (flip ? 66 : -66)} 34) scale(${flip ? -.66 : .66} .66)" class="${L.ask || c === who ? '' : 'kz-quiet'}"><g class="${c === who && !L.ask ? 'kz-talkhop' : ''}">${charInner(kzEq(c), mood(c))}</g></g>`;
  showPop(`<div class="kz-talk"><div class="kz-thead"><b>💜 ${t.t}</b><small>${KZ_CH[a].n} と ${KZ_CH[b].n}</small></div>
    <svg viewBox="0 0 320 200" class="kz-scene" aria-hidden="true">${kzBg(t.bg)}${ch(a, 92, false)}${ch(b, 228, true)}</svg>
    ${L.ask ? `<div class="kz-ask"><p>なんて いう？</p>${L.ask.map((x, k) => `<button data-act="kzAsk" data-arg="${k}">${x}</button>`).join('')}</div>`
      : `<button class="kz-say ${who === b ? 'r' : ''}" data-act="kzNext"><b>${KZ_CH[who].n}</b><span>${kzEsc(L[2])}</span><i>▼</i></button>`}
    <div class="bk-nav"><button class="bk-arrow" data-act="kzPrev" ${i ? '' : 'disabled'}>◀</button>${L.ask ? '' : '<button class="bk-say" data-act="kzVoice">🔊</button><button class="bk-arrow" data-act="kzNext">▶</button>'}<button class="kz-x" data-act="kzClose">おわる</button></div></div>`);
  kzWide('kz-tpop'); if (L.ask) kzStop(); else kzSay(L[2], who);
}
function kzNext() {
  if (!kzT) return; if (kzT.q[kzT.i].ask) return;
  if (kzT.i + 1 < kzT.q.length) { kzT.i++; beep(700, .02); return kzTalkDraw(); }
  kzStop(); const { t, ch } = kzT, r = kzTalkDone(t.id, ch); kzT = null;
  if (r) return kzResult(r);
  showPop(`<div class="srlabel">💜 おしまい</div><h3>${t.t}</h3><p class="muted">ちがう ほうを えらぶと、べつの おはなしも きけるよ</p><div class="btns"><button class="big gray" data-act="kzClose">とじる</button><button class="big sub" data-act="kzTalk" data-arg="${t.id}">もういちど</button></div>`);
}
// えらんだ ほうの ことばを さしこむ（もどって えらびなおすことも できる）
function kzAsk(k) { const L = kzT && kzT.q[kzT.i]; if (!L || !L.ask) return; kzT.ch = [+k]; kzT.q = [...kzT.q.slice(0, kzT.i), ...L.to[+k], ...kzT.q.slice(kzT.i + 1)]; kzT.back = { i: kzT.i, L, n: L.to[+k].length }; beep(784, .05); kzTalkDraw(); }
function kzPrev() {
  if (!kzT || !kzT.i) return; const B = kzT.back;
  if (B && kzT.i === B.i) { kzT.q = [...kzT.q.slice(0, B.i), B.L, ...kzT.q.slice(B.i + B.n)]; kzT.back = null; } else kzT.i--;
  kzTalkDraw();
}

Object.assign(ACT, {
  kzTown: () => { const b = document.getElementById('bFriends'); if (b) b.click(); }, kzBook: () => kzBook(), kzProf: c => kzProf(c), kzRead: a => kzRead(a), kzReadSay: () => kzReading && kzSay(kzReading.x.join(' ')),
  kzWith: a => { const [x, y] = String(a || '').split('|'); kzWith(x, y); }, kzWithBack: () => kzWithDraw(), kzSlot: s => { kzW.slot = s; kzWithDraw(); }, kzPick: id => kzPick(id),
  kzHw: () => kzHw(), kzHwGo: s => kzHwGo(s), kzNews: () => kzNews(), kzNewsWith: () => { if (typeof sbStop === 'function') sbStop(); kzWith('', '', true); },
  kzTalk: id => kzTalkOpen(id), kzNext: () => kzNext(), kzPrev: () => kzPrev(), kzAsk: k => kzAsk(k), kzVoice: () => { const L = kzT && kzT.q[kzT.i]; if (L && !L.ask) kzSay(L[2], L[0]); },
  kzClose: () => { kzStop(); kzT = null; closePop(); if (typeof render === 'function') render(); },
});
