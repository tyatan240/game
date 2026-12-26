/* モコの キズナ：がめん（ずかん・プロフィール・いっしょに あそぶ・キズナトーク・けっか）。common/kizuna.js の あとに よむ */
'use strict';
const KZ_TOWN = /\/machi\//.test(location.pathname), KZ_MAP = /\/chizu\//.test(location.pathname);   // いま どこ か（リンクの みちが ちがう）
const kzTo = u => { location.href = (KZ_TOWN || KZ_MAP ? '../' : '') + u; };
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
const kzGainLine = r => (!r || !r.add ? '' : `<div class="kz-gain">💜 ${KZ_CH[r.a].n} と ${KZ_CH[r.b].n}　なかよし ＋${r.add}${r.lv1 > r.lv0 ? `<br><b>${KZ_LV[r.lv1][2]} ${KZ_LV[r.lv1][1]}に なったよ！</b>` : ''}</div>`) + (r && r.tkt ? `<div class="kz-gain tkt">🎫 りょこうけん を 1まい もらった！</div>` : '');

/* ---------- ずかん ---------- */
// おへや の ちいさな ボタン（はなまる・ペット・えほん・しんぶん の となり）。てがみ の へんじ が きたら「!」
const KZ_ICON = `<svg viewBox="0 0 60 44" width="34" height="26"><rect x="8" y="5" width="44" height="34" rx="4" fill="#efe6ff" stroke="#8a6ac8" stroke-width="3"/><path d="M30 5v34" stroke="#8a6ac8" stroke-width="2.5"/><path d="M19 27c-6-4-7-9-3-11 2-1 3 0 3 1 0-1 1-2 3-1 4 2 3 7-3 11z" fill="#ff7aa8"/><path d="M41 27c-6-4-7-9-3-11 2-1 3 0 3 1 0-1 1-2 3-1 4 2 3 7-3 11z" fill="#ff7aa8"/></svg>`;
function kzMini() { if (!S.kizuna) return ''; const m = kzMails().length; return `<button class="mini kz-mini ${m ? 'on' : ''}" data-act="kzBook" aria-label="なかま ずかん">${KZ_ICON}<span>なかま</span>${m ? '<i class="mb">!</i>' : ''}</button>`; }
function kzBook() {
  kzStop(); kzFresh();
  showPop(`${kzTabs('book')}<h3>📖 なかま ずかん</h3>${kzMailBtn()}${kzMystBtn()}${kzAlbumBtn()}<div class="kz-grid">${KZ_CHARS.map(c => {
    const has = kzHas(c.id), n = kzCount(c.id), nw = has && kzNew[c.id], nx = has && kzNextCard(c.id);
    return `<button class="kz-c ${has ? '' : 'no'}" data-act="kzProf" data-arg="${c.id}">${kzPic(c.id, has ? 'happy' : 'normal')}<b>${has ? c.n : '？？？'}</b><small>${has ? `${n} / ${KZ_CARDS.length}` : 'まだ だよ'}</small>${nw ? '<i class="kz-near new">NEW</i>' : nx && nx.have / nx.need >= .6 ? '<i class="kz-near">もうすぐ</i>' : ''}</button>`;
  }).join('')}</div><div class="btns"><button class="big gray" data-act="kzClose">とじる</button></div>`);
  kzWide();
}
const kzVal = (c, k) => { const C = KZ_CH[c]; return k === 'me' ? C.chara : k === 'like' ? C.like : k === 'skill' ? `とくい：${C.good}<br>にがて：${C.weak}` : k === 'home' ? `<b>${C.home.name}</b><br>${C.home.by ? C.home.x.join('<br>') : C.home.x[0]}` : k === 'tre' ? `<b>${C.tre.n}</b><br>${C.tre.fin && kzFin() ? C.tre.fin : C.tre.x}` : k === 'dream' ? C.dream : ''; };
function kzProf(c) {
  if (!KZ_CH[c]) return kzBook(); kzStop();
  const C = KZ_CH[c];
  if (!kzHas(c)) { showPop(`<div class="kz-sil">${kzPic(c, 'normal')}</div><h3>？？？</h3><div>なかまに なると プロフィールが よめるよ</div><div class="kz-hint">👉 ${kzHow(c)}</div><div class="btns"><button class="big gray" data-act="kzBook">ずかんへ</button></div>`); return; }
  kzFresh(); const nx = kzNextCard(c), fr = kzFriends(c), nw = kzNew[c] || {}; delete kzNew[c];
  const row = ([k, icon, name]) => {
    if (kzOpened(c, k)) return `<div class="kz-card on"><b>${icon} ${name}${k[0] === 'p' ? `「${C[k].t}」` : ''}${nw[k] ? '<i>NEW</i>' : ''}</b>${k[0] === 'p' ? `<button class="kz-go" data-act="kzRead" data-arg="${c}|${k}">よむ</button>` : `<span>${kzVal(c, k)}</span>`}</div>`;
    if (kzSoon(c, k)) return `<div class="kz-card soon"><b>${icon} ${name}</b><span>じゅんびちゅう。もうすぐ ひらくよ</span></div>`;
    const q = kzCard(c, k);
    return `<div class="kz-card lock ${nx && nx.k === k ? 'next' : ''}"><b>🔒 ${name}${nx && nx.k === k ? '<i>つぎは これ！</i>' : ''}</b><span>👉 ${q.text}</span><div class="kz-prog">${kzBar(q.have, q.need)}<small>あと ${Math.max(0, q.need - q.have) || 1}</small><button class="kz-go" data-act="${q.act}" data-arg="${q.arg}">いく</button></div></div>`;
  };
  showPop(`<div class="kz-top"><div class="kz-face">${kzPic(c, 'happy', 'sway')}</div><div><h3>${kzFull(c)}</h3><p>「${C.hi}」</p><small>わかった こと ${kzCount(c)} / ${KZ_CARDS.length}</small></div></div>
    <div class="kz-cards">${KZ_CARDS.map(row).join('')}</div>
    <h4>🤝 ともだち</h4><div class="kz-fr">${fr.length ? fr.map(f => `<button data-act="kzWith" data-arg="${c}|${f.id}">${kzPic(f.id)}<b>${KZ_CH[f.id].n}</b><small>${KZ_LV[kzLvOf(f.n)][2]}${KZ_LV[kzLvOf(f.n)][1]}</small></button>`).join('') : '<p class="muted">まだ これから。いっしょに あそんで なかよく なろう！</p>'}</div><button class="big sub kz-in" data-act="kzMap" data-arg="${c}">🕸️ キズナずを みる</button>
    ${kzAlbum(c)}${kzLetters(c)}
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
function kzWith(a, b, news) { kzStop(); kzWithSet(a, b, news); kzWithDraw(); }
function kzWithSet(a, b, news) {
  const mine = kzMine(), l = S.kizuna.last || [], ok = x => x && mine.includes(x);
  if (!ok(a)) { a = ok(l[0]) ? l[0] : S.equip.char; if (!ok(b)) b = l[1]; }
  if (!ok(b) || b === a) { const K = KZ_CH[a].key; b = ok(l[1]) && l[1] !== a ? l[1] : ok(l[0]) && l[0] !== a ? l[0] : ok(K) ? K : mine.find(x => x !== a && x.startsWith('mob_')); }
  kzW = { a, b, slot: 'b', news: !!news };
}
function kzWithDraw() {
  const { a, b, slot } = kzW, n = kzN(a, b), hwN = kzLeft(a, b, 'hw'), nwN = kzLeft(a, b, 'news'), k = kzDay(), read = !!((S.shinbun || {}).read || {})[k], r = S.kizuna.p[kzKey(a, b)], full = r && r.day === k && r.got >= KZ_CAP;
  const nx = kzPairTalks(a, b).find(t => !kzSeen(t.id)), rd = nx && kzTalkReady(nx);
  const slotBtn = s => `<button class="kz-slot ${slot === s ? 'on' : ''}" data-act="kzSlot" data-arg="${s}">${kzPic(kzW[s])}<b>${KZ_CH[kzW[s]].n}</b><small>${slot === s ? 'したから えらぶ' : 'かえる'}</small></button>`;
  const keep = (document.querySelector('#ov .kz-pick') || {}).scrollLeft || 0;
  const hw = hwN ? `<button class="kz-do" data-act="kzHw"><i>✏️</i><b>しゅくだい <em>＋${KZ_PTS.hw}</em></b><small>きょう あと ${hwN}かい</small></button>` : `<div class="kz-do off"><i>✏️</i><b>しゅくだい</b><small>また あした！</small></div>`;
  const nw = !nwN ? `<div class="kz-do off"><i>📰</i><b>しんぶん</b><small>また あした！</small></div>` : `<button class="kz-do ${kzW.news ? 'hot' : ''}" data-act="kzNews"><i>📰</i><b>しんぶん <em>＋${KZ_PTS.news}</em></b><small>${read ? 'きょうの ぶんを ふたりで よむ' : 'きょうの しんぶんを よみに いく'}</small></button>`;
  const cw = kzCanWrite(), tp = kzLeft(a, b, 'trip');
  const ts = kzTripState(), tkt = `🎫 ${ts.t}まい`;
  // なかまとの りょこう：1日 2かい まで（2かいめ は りょこうけん。しゅくだい で もらえる）
  const trip = !ts.can ? `<div class="kz-do off"><i>✈️</i><b>りょこう</b><small>${ts.why === 'day' ? 'きょうは 2かい いったよ。また あした！' : `✏️ しゅくだい で りょこうけん を もらおう（${tkt}）`}</small></div>`
    : `<button class="kz-do" data-act="kzTrip" data-arg="${a}|${b}"><i>✈️</i><b>りょこう${tp ? ` <em>＋${KZ_PTS.trip}</em>` : ''}</b><small>${ts.free ? 'きょう 1かいめ は そのまま いけるよ' : `りょこうけん を 1まい つかう（${tkt}）`}</small></button>`;
  const let_ = cw ? `<button class="kz-do" data-act="kzLetter" data-arg="${a}|${b}"><i>✉️</i><b>てがみ <em>＋${KZ_PTS.letter}</em></b><small>へんじは あした とどくよ</small></button>` : '<div class="kz-do off"><i>✉️</i><b>てがみ</b><small>また あした！</small></div>';
  showPop(`${kzTabs('with')}${kzMailBtn()}<div class="kz-two">${slotBtn('a')}<span class="kz-and">と</span>${slotBtn('b')}</div>${kzMeter(n)}
    <div class="kz-pick">${kzMine().map(id => `<button class="${id === a || id === b ? 'on' : ''}" data-act="kzPick" data-arg="${id}">${kzPic(id)}<b>${KZ_CH[id].n}</b></button>`).join('')}</div>
    ${rd ? `<button class="kz-ready" data-act="kzTalk" data-arg="${nx.id}">💜 キズナトーク「${nx.t}」が みられるよ！</button>` : nx ? `<div class="kz-hint">💜 ${KZ_LV[nx.lv][1]}に なると キズナトーク「${nx.t}」（あと ${KZ_LV[nx.lv][0] - n}）</div>` : ''}${kzCanPic(a, b) && !kzPics()[kzKey(a, b)] ? kzShotBtn(a, b) : !nx && n < KZ_LV[KZ_BEST][0] ? `<div class="kz-hint">🌈 ${KZ_LV[KZ_BEST][1]}に なると ふたりの しゃしんと おそろいの かざり（あと ${KZ_LV[KZ_BEST][0] - n}）</div>` : ''}
    ${full ? '<div class="kz-hint">きょうは たくさん あそんだね。つづきは また あした！</div>' : ''}
    <div class="kz-dos">${hw}${nw}${trip}${let_}</div><p class="muted">まちで ふたりが であったら ふきだしを タップ（＋${KZ_PTS.talk}）</p>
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
  kzKeep(); if (!KZ_TOWN) { return kzTo(`machi/index.html#kz=${kzW.a}|${kzW.b}`); }   // もんだいは まちで えらぶ
  kzHws = Object.fromEntries(KZ_SUBJ.map(([s]) => [s, window.kzMakeHw ? kzMakeHw(s) : null]));
  showPop(`<div class="kz-two sm">${kzPic(kzW.a)}${kzPic(kzW.b)}</div><h3>なんの しゅくだいを する？</h3><div class="kz-dos one">${KZ_SUBJ.map(([s, i, n]) => kzHws[s] ? `<button class="kz-do" data-act="kzHwGo" data-arg="${s}"><i>${i}</i><b>${n}</b><small>${kzHws[s].label}</small></button>` : `<div class="kz-do off"><i>${i}</i><b>${n}</b><small>${s === 'eigo' ? 'ABCぼうけんで もじを 3つ おぼえたら' : 'いまは おやすみ'}</small></div>`).join('')}</div>
    <p class="muted">さいごまで やれば だいじょうぶ。まちがえても なかよしに なれるよ。🎯 きょうの もくひょう も 1かい すすむよ</p><div class="btns"><button class="big gray" data-act="kzWithBack">もどる</button></div>`);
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
  if (!read) { if (KZ_TOWN || KZ_MAP) kzTo('index.html#shinbun'); else shinbunOpen(); return; }
  if (!kzCanDo(kzW.a, kzW.b, 'news')) return kzWithDraw();
  kzResult(kizAdd(kzW.a, kzW.b, 'news'));
}
const kzNewsBox = k => k === kzDay() && S.shinbun.read[k] && S.kizuna.news !== k ? '<button class="big kz-in" data-act="kzNewsWith">🤝 だれと いっしょに よむ？</button>' : '';
// まちから #shinbun で きた：きょうの しんぶんを ひらく（ほかの ポップアップが なければ）
function kzNewsHash() { const ehon = location.hash === '#ehon'; if (!ehon && location.hash !== '#shinbun') return; history.replaceState(null, '', location.pathname); let n = 0; const go = () => { if (document.querySelector('#ov').classList.contains('hide')) ehon ? bookOpen() : shinbunOpen(); else if (n++ < 60) setTimeout(go, 500); }; setTimeout(go, 300); }

/* ---------- けっか ---------- */
function kzResult(r) {
  if (!r) return; const A = KZ_CH[r.a], B = KZ_CH[r.b], up = r.lv1 > r.lv0, line = r.kind === 'news' ? 'news' : r.kind === 'hw' || r.kind === 'mob' ? 'hw' : 'meet', nx = kzPairTalks(r.a, r.b).find(t => !kzSeen(t.id)), rd = nx && kzTalkReady(nx);
  const says = r.says ? [[r.a, r.says[0]], [r.b, r.says[1]]] : r.kind === 'story' && !up ? [] : [[r.a, up ? A.fr : A[line]], [r.b, up ? B.fr : B[line]]];
  if (up) { beep(523); setTimeout(() => beep(659), 90); setTimeout(() => beep(784), 180); setTimeout(() => beep(1047, .15), 280); } else beep(784, .06);
  showPop(`<div class="srlabel">${up ? `${KZ_LV[r.lv1][2]} ${KZ_LV[r.lv1][1]}に なったよ！` : r.kind === 'story' ? '💜 キズナが ふかまった' : r.kind === 'news' ? '📰 いっしょに よんだよ' : r.kind === 'req' ? '💌 おねがいが かなったよ' : r.kind === 'letter' ? 'きもちが とどいたよ' : r.kind === 'trip' ? '✈️ いっしょに りょこうしたよ' : '✏️ いっしょに がんばったよ'}</div>
    <div class="kz-two ${up ? 'up' : ''}">${kzPic(r.a, 'happy', 'hop')}${kzPic(r.b, 'happy', 'hop')}</div>
    ${says.map(([c, t]) => `<div class="kz-line"><b>${KZ_CH[c].n}</b>「${t}」</div>`).join('')}
    <div class="kz-gain">なかよし ＋${r.add}</div>${r.tkt ? `<div class="kz-gain tkt">🎫 りょこうけん を 1まい もらった！（${(S.kizuna.tkt || {}).t || 0}まい）</div>` : ''}${kzMeter(r.n)}
    ${r.cards.length ? `<div class="kz-new"><b>あたらしく わかった こと！</b>${r.cards.map(([c, k]) => `<button data-act="${k[0] === 'p' ? 'kzRead' : 'kzProf'}" data-arg="${k[0] === 'p' ? `${c}|${k}` : c}">${KZ_CH[c].n}の「${KZ_CARDS.find(x => x[0] === k)[2]}」</button>`).join('')}</div>` : ''}
    ${r.m ? kzMystNote(r.m) : ''}${r.cards.some(([, k]) => k === 'dream') ? `<div class="kz-hint">✉️ ふうとうの かけらを みつけたよ！（${kzPieces()}まい）</div>${kzMystBtn()}` : ''}
    ${kzCanPic(r.a, r.b) && !kzPics()[kzKey(r.a, r.b)] ? kzShotBtn(r.a, r.b) : r.id ? `<button class="big sub kz-in" data-act="kzPhoto" data-arg="${r.id}">📷 アルバムに しゃしんが ふえたよ</button>` : ''}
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
  if (/^myst-/.test(id)) return kzMystOpen(id);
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
  kzStop(); const { t, ch } = kzT, r = t.myst ? kzMystDone(t.id, ch, t.pair[1]) : kzTalkDone(t.id, ch); kzT = null;
  if (r && t.myst) return kzMystResult(r);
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

/* ---------- なぞとき ノート「ぎんいろの ふうとう」（docs/kizuna-spec.md §8・§18）---------- */
const KZ_ENV = on => `<svg viewBox="0 0 40 28" aria-hidden="true"><rect x="2" y="2" width="36" height="24" rx="4" fill="${on ? '#e4e9f2' : '#f3f1f5'}" stroke="${on ? '#8a96b0' : '#d8d4dc'}" stroke-width="2.5"/><path d="M4 5 L20 16 L36 5" fill="none" stroke="${on ? '#8a96b0' : '#d8d4dc'}" stroke-width="2.5" stroke-linejoin="round"/>${on ? '<path d="M27 25 q-3 -5 0 -6 q-2 -6 1 -6 q2 1 2 5 q1 -4 3 -4 q2 1 -1 6 q3 2 0 5z" fill="#ff9fb8"/>' : ''}</svg>`;
const kzMystNews = () => { const nx = kzMystNext(); return (nx && nx.ready) || kzPosts() > (S.kizuna.myst || 0); };
const kzMystBtn = () => kzMystNews() ? '<button class="kz-ready mail" data-act="kzMyst">🔎 ぎんいろの ふうとうの なぞが すすむよ！</button>' : `<button class="big sub kz-in" data-act="kzMyst">🔎 ぎんいろの ふうとう（かけら ${kzPieces()}まい）</button>`;
const kzMystNote = m => `<div class="kz-new"><b>🔎 わかった こと</b>${m.note}</div>`;
// ホーホが まだ いない ときは、ポンが いっしょに なぞを とく（4ばんめの ことば）
function kzMystTalk(m) {
  const pon = m.who === 'c_owl' && !kzHas('c_owl'), b = pon ? 'mob_tanuki' : m.who, L = l => pon && l[0] === 'c_owl' ? [b, l[1], l[3]] : l;
  return { id: m.id, myst: true, pair: ['c_moko', b], bg: m.bg, t: m.t, lines: m.lines.map(l => l.ask ? { ask: l.ask, to: l.to.map(x => x.map(L)) } : L(l)) };
}
function kzMystOpen(id) {
  const m = KZ_MYST.find(x => x.id === id), nx = kzMystNext(); if (!m || (!kzSeen(id) && !(nx && nx.ready && nx.m === m) && !ADMIN())) return kzMyst();
  const t = kzMystTalk(m); kzT = { t, q: t.lines.slice(), i: 0, ch: [] }; kzTalkDraw();
}
function kzMystResult(r) {
  if (kzFin() && r.m === KZ_MYST[KZ_MYST.length - 1]) return kzFinShow(0);
  const nx = kzMystNext(); beep(784, .06);
  showPop(`<div class="srlabel">🔎 なぞが すすんだよ</div><div class="kz-two">${kzPic('c_moko', 'happy', 'hop')}${kzPic(r.b, 'happy', 'hop')}</div>${kzMystNote(r.m)}${kzGainLine(r)}
    ${r.cards.length ? `<div class="kz-new"><b>あたらしく わかった こと！</b>${r.cards.map(([c, k]) => `<button data-act="kzProf" data-arg="${c}">${KZ_CH[c].n}の「${KZ_CARDS.find(x => x[0] === k)[2]}」</button>`).join('')}</div>` : ''}
    ${nx ? kzMystHow(nx) : ''}<div class="btns"><button class="big gray" data-act="kzClose">とじる</button><button class="big sub" data-act="kzMyst">🔎 ノート</button></div>`); kzWide();
}
// さいごの はなしの あと：モコへの ふうとう → そよの てがみ → ごほうび
function kzFinShow(i) {
  i = +i; const F = KZ_FIN[i]; kzStop();
  if (F) {
    showPop(`<div class="srlabel">✉️ ${F.h}</div>${i ? '' : `<div class="kz-env silver">${KZ_ENV(true)}</div>`}<div class="kz-paper">${F.x.map(t => `<p>${t}</p>`).join('')}<p class="r">${F.r}</p></div><div class="btns"><button class="big" data-act="kzFinGo" data-arg="${i + 1}">つぎへ</button></div>`);
    kzWide(); return kzSay(F.x.join(' '));
  }
  beep(523); setTimeout(() => beep(784), 120); setTimeout(() => beep(1047, .15), 240);
  showPop(`<div class="srlabel">🌟 なぞが とけた！</div><div class="kz-two up">${kzPic('c_moko', 'happy', 'hop')}${kzPic('mob_robo', 'happy', 'hop')}</div><div class="kz-line"><b>モコ</b>「ぼくは、みんなを まって いる ひとだったんだね。……うん、あかりは ずっと つけて おくよ！」</div>
    <div class="kz-new"><b>🎁 ごほうび</b><p>👜 きせかえ「${ITEM.a_postbag.name}」</p><p>📮 まちの「ぎんいろの ポスト」</p><p>🤖 ド・ロボーが まちに すむよ</p></div>
    <div class="btns"><button class="big gray" data-act="kzClose">とじる</button><button class="big sub" data-act="kzMyst">🔎 ノート</button></div>`); kzWide();
}
// つぎに すすむには：なにを・あと いくつ・いく
function kzMystHow(nx) {
  if (nx.ready) return `<button class="kz-ready" data-act="kzTalk" data-arg="${nx.m.id}">🔎「${nx.m.t}」を みる</button>`;
  if (nx.trip) return `<div class="kz-card next lock"><b>🔒 つぎの はなし</b><span>👉 モコと いっしょに とっとりへ りょこうしよう</span><div class="kz-prog">${kzBar(0, 1)}<small>あと 1</small><button class="kz-go" data-act="kzTrip" data-arg="c_moko|${(kzFriends('c_moko')[0] || { id: 'mob_tanuki' }).id}">いく</button></div></div>`;
  return kzPieceHow(nx.m.need, 'つぎの はなし');
}
function kzPieceHow(need, name) {
  const n = kzPieces(), near = kzMine().filter(c => !(S.kizuna.open[c] || {}).dream && !kzSoon(c, 'dream')).map(c => [c, KZ_CARDS.filter(([k]) => k === 'me' || (S.kizuna.open[c] || {})[k]).length]).sort((a, b) => b[1] - a[1])[0];
  return `<div class="kz-card next lock"><b>🔒 ${name}</b><span>👉 ふうとうの かけらを ${need}まい あつめよう。${near ? `いちばん ちかいのは ${KZ_CH[near[0]].n}（カード ${near[1]} / ${KZ_CARDS.length}）` : 'あたらしい なかまに あいに いこう'}</span><div class="kz-prog">${kzBar(n, need)}<small>あと ${need - n}</small><button class="kz-go" data-act="${near ? 'kzProf' : 'kzBook'}" data-arg="${near ? near[0] : ''}">いく</button></div></div>`;
}
function kzMyst() {
  kzStop(); kzFresh(); const n = kzPieces(), nx = kzMystNext(), P = kzPosts(), old = S.kizuna.myst || 0, fin = kzFin(), last = KZ_MYST[KZ_MYST.length - 1].need;
  showPop(`<h3>🔎 ぎんいろの ふうとう</h3><p class="muted">なかまたちが もって いる、なまえの ない ふうとう。だれが だしたのかな？<br>だれかの プロフィールを「ゆめ」まで ぜんぶ ひらくと、かけらが 1まい みつかるよ</p>
    <div class="kz-pieces" role="img" aria-label="かけら ${n}まい">${KZ_CHARS.map((c, i) => KZ_ENV(i < n)).join('')}</div>
    <div class="kz-cards">${KZ_MYST.map((m, i) => kzSeen(m.id) || ADMIN() ? `<div class="kz-card on"><b>${i + 1}「${m.t}」</b><button class="kz-go" data-act="kzTalk" data-arg="${m.id}">みる</button>${kzSeen(m.id) ? `<span>${m.note}</span>` : ''}</div>` : '').join('')}${nx ? kzMystHow(nx) : `<div class="kz-card on"><b>✉️ モコへの ふうとう</b><button class="kz-go" data-act="kzFinGo" data-arg="0">よむ</button></div>`}</div>
    ${fin ? `<h4>📮 そよからの えはがき</h4><div class="kz-cards">${KZ_POST.slice(0, P).map((x, i) => `<div class="kz-card on"><b>${x.i} ${x.at}${i >= old ? '<i>NEW</i>' : ''}</b><span>${x.x}</span></div>`).join('')}${P < KZ_POST.length ? kzPieceHow(last + P + 1, 'つぎの えはがき') : ''}</div>` : ''}
    <div class="btns"><button class="big gray" data-act="kzBook">ずかんへ</button></div>`);
  kzWide(); if (P > old) { S.kizuna.myst = P; save(); }
}

/* ---------- りょこう：ちずの へやへ（#kz=A|B）---------- */
function kzTrip(arg) {
  const [a, b] = String(arg || '').split('|'); if (!kzW || a) kzWithSet(a, b); kzKeep();
  if (KZ_MAP && window.kzTripOpen) { closePop(); return kzTripOpen(kzW.a, kzW.b); }
  kzTo(`chizu/index.html#kz=${kzW.a}|${kzW.b}`);
}

/* ---------- てがみ ---------- */
let kzL = null;
const kzSmall = () => typeof GRADE === 'function' && GRADE() === 'nencho';   // ねんちょうは 2たく
// それぞれの だんの こうほ（した ことは、ほんとうに した ものを さきに）
function kzLetOpts(i) {
  const l = KZ_LETTER[i].x.map((x, k) => ({ ...x, k })), q = S.kizuna.cnt[kzL.a] || {}, p = S.kizuna.cnt[kzL.b] || {}, did = x => x.kind ? (q[x.kind] && p[x.kind] ? 2 : 0) : 1;
  return (i === 1 ? l.filter(did).sort((x, y) => did(y) - did(x)) : l).slice(0, kzSmall() ? 2 : 4);
}
const kzLetText = (l, n = 4) => `<p>${KZ_CH[l.to].n}へ</p>${l.w.slice(0, n).map((k, i) => `<p>${(KZ_LETTER[i].x[k] || KZ_LETTER[i].x[0]).t}</p>`).join('')}`;
const kzLetSay = l => `${KZ_CH[l.to].n}へ。 ${l.w.map((k, i) => (KZ_LETTER[i].x[k] || KZ_LETTER[i].x[0]).t).join(' ')} ${KZ_CH[l.from].n}より`;
function kzLetter(arg) {
  const [a, b] = String(arg || '').split('|'); if (!kzW || a) kzWithSet(a, b); kzKeep();
  if (!kzCanWrite()) return kzWithDraw(); kzL = { a: kzW.a, b: kzW.b, w: [] }; kzLetDraw();
}
function kzLetDraw() {
  const i = kzL.w.length, fin = i >= KZ_LETTER.length, l = { from: kzL.a, to: kzL.b, w: kzL.w }; kzStop();
  showPop(`<div class="kz-two sm">${kzPic(kzL.a)}<span class="kz-and">✉️</span>${kzPic(kzL.b)}</div>
    <div class="kz-paper">${kzLetText(l, i)}${fin ? `<p class="r">${KZ_CH[kzL.a].n}より</p>` : '<p class="kz-pen">…</p>'}</div>
    ${fin ? '<h3>これで だす？</h3>' : `<div class="kz-ask"><p>${i + 1} / ${KZ_LETTER.length}　${KZ_LETTER[i].q}</p>${kzLetOpts(i).map(x => `<button data-act="kzLetPick" data-arg="${x.k}">${x.t}</button>`).join('')}</div>`}
    <div class="btns">${i ? '<button class="big gray" data-act="kzLetBack">1つ もどす</button>' : '<button class="big gray" data-act="kzWithBack">やめる</button>'}${fin ? '<button class="big" data-act="kzLetSend">📮 だす</button>' : ''}</div>`);
  kzWide(); if (fin) kzSay(kzLetSay(l), kzL.a); else if (kzSmall()) kzSay(`${KZ_LETTER[i].q}。 ${kzLetOpts(i).map(x => x.t).join('。 それとも、 ')}`);
}
function kzLetSend() {
  const l = kzL && kzSend(kzL.a, kzL.b, kzL.w); if (!l) return kzWithDraw(); kzL = null; kzStop(); beep(784, .06);
  showPop(`<div class="srlabel">📮 てがみを だしたよ</div><div class="kz-two">${kzPic(l.from, 'happy', 'hop')}</div><div class="kz-line"><b>${KZ_CH[l.from].n}</b>「とどくかな。へんじ、くるかな」</div><div class="kz-hint">へんじは あした とどくよ。おうちか「なかま」で よめるよ</div><div class="btns"><button class="big gray" data-act="kzClose">とじる</button></div>`); kzWide();
}
const kzMailBtn = () => { const n = kzMails().length; return n ? `<button class="kz-ready mail" data-act="kzMail">✉️ てがみの へんじが とどいているよ！</button>` : ''; };
// へんじ：あいて（to）から。した こと・きもちに こたえる
function kzReplyLines(l) {
  const A = KZ_LETTER[1].x[l.w[1]] || {}, F = KZ_LETTER[2].x[l.w[2]] || {};
  return [`${KZ_CH[l.from].n}へ`, 'てがみ、ありがとう。', A.re || '', F.re || '', kzLv(l.from, l.to) >= 1 ? KZ_CH[l.to].fr.replace(/([^！？。])$/, '$1。') : 'また まちで あおうね。'].filter(Boolean);
}
function kzMail() {
  const l = kzMails()[0];
  if (!l) { const w = S.kizuna.letters.find(x => !x.ans); showPop(`<h3>✉️ へんじ</h3><div>${w ? `${KZ_CH[w.to].n}が へんじを かいて いるよ。<br>あした とどくから、まっててね` : 'いま とどいている てがみは ないよ'}</div><div class="btns"><button class="big gray" data-act="kzClose">とじる</button></div>`); return; }
  kzMailView(l, true);
}
function kzMailView(l, fresh) {
  const x = kzReplyLines(l), C = KZ_CH[l.to];
  showPop(`<div class="srlabel">${C.n}からの ${fresh ? 'へんじ' : 'てがみ'}</div><div class="kz-two sm">${kzPic(l.to, 'happy', 'sway')}</div><div class="kz-paper">${x.map(t => `<p>${t}</p>`).join('')}<p class="r">${C.n}より</p></div>
    ${fresh ? '' : `<h4>だした てがみ</h4><div class="kz-paper mine">${kzLetText(l)}<p class="r">${KZ_CH[l.from].n}より</p></div>`}
    <div class="btns">${fresh ? `<button class="big" data-act="kzMailOk" data-arg="${l.id}">よんだよ！</button>` : `<button class="big gray" data-act="kzProf" data-arg="${l.to}">もどる</button>`}</div>`);
  kzWide(); kzSay(x.join(' '), l.to);
}
// もらった てがみ（もういちど よめる）
function kzLetters(c) {
  const l = S.kizuna.letters.filter(x => x.ans && x.to === c && KZ_CH[x.from]).slice(-10).reverse(); if (!l.length) return '';
  return `<h4>✉️ ${KZ_CH[c].n}からの てがみ</h4><div class="kz-alb">${l.map(x => `<button data-act="kzMailOld" data-arg="${x.id}">${KZ_CH[x.from].n}へ「${(KZ_LETTER[1].x[x.w[1]] || {}).t || ''}」</button>`).join('')}</div>`;
}
// おうちを ひらいた とき：とどいた へんじを しらせる（パパ・ママの おてがみなど ほかの ポップアップの あと）
function kzMailCheck(tries = 0) {
  if (!kzMails().length) return; const ov = document.querySelector('#ov');
  if (!ov.classList.contains('hide') || (typeof hmUnseen === 'function' && hmUnseen().length && tries < 12)) { if (tries < 60) setTimeout(() => kzMailCheck(tries + 1), 800); return; }
  if (typeof view !== 'undefined' && view !== 'home') return;
  const l = kzMails()[0];
  showPop(`<div class="srlabel">てがみが とどいたよ</div><div class="kz-env"><svg viewBox="0 0 160 110" aria-hidden="true"><rect x="8" y="12" width="144" height="90" rx="10" fill="#e6d8ff" stroke="#9a78d0" stroke-width="4"/><path d="M12 20 L80 66 L148 20" fill="#f3ecff" stroke="#9a78d0" stroke-width="4" stroke-linejoin="round"/><path d="M80 78 C64 66 68 52 80 60 C92 52 96 66 80 78Z" fill="#a45cf0" stroke="#fff" stroke-width="2"/></svg></div><h3>${KZ_CH[l.to].n}から ${KZ_CH[l.from].n}へ</h3><div class="btns"><button class="big gray" data-act="kzClose">あとで</button><button class="big" data-act="kzMail">ひらく</button></div>`);
}

/* ---------- ふたりの おねがい ---------- */
const KZ_NEED = r => { const n = r.need; return n.town ? `まちに ${{ tree: 'き', flower: 'おはな', bench: 'ベンチ', water: 'みずべ' }[n.town]}を ${n.n}${{ tree: 'ほん', flower: 'こ', bench: 'こ', water: 'マス' }[n.town]}` : n.news ? `しんぶんを ${n.news}にちぶん よむ` : n.cnt === 'trip' ? `${KZ_CH[r.who].n}と いっしょに りょこう ${n.n}かい` : `${KZ_CH[r.who].n}と いっしょに しゅくだい ${n.n}かい`; };
function kzReq(c) {
  const l = kzReqList(c), done = Object.keys(S.kizuna.reqs).filter(i => KZ_REQ[i]).length;
  const go = ({ r, st, can }) => {
    if (!can) return `<div class="kz-hint">${KZ_CH[r.to].n}に あえたら できるよ（${kzHow(r.to)}）</div>`;
    if (st.ok) return `<button class="big" data-act="kzReqOk" data-arg="${r.id}">🎁 かなえた！</button>`;
    const n = r.need, b = n.town ? (KZ_TOWN ? ['kzBuild', ''] : ['kzReqTown', '']) : n.news ? ['kzNewsGo', ''] : n.cnt === 'trip' ? ['kzTrip', `${r.who}|${r.to}`] : ['kzWith', `${r.who}|${r.to}`];
    return `<div class="kz-prog">${st.have === null ? '<small>まちで かぞえるよ</small>' : `${kzBar(st.have, st.need)}<small>あと ${st.need - st.have}</small>`}<button class="kz-go" data-act="${b[0]}" data-arg="${b[1]}">いく</button></div>`;
  };
  showPop(`<h3>💌 ふたりの おねがい</h3><p class="muted">かなえると ふたりが なかよく なって、たからものを みせて くれるよ（＋${KZ_REQ_PTS}）</p>
    <div class="kz-reqs">${l.map(x => `<div class="kz-req ${x.can && x.st.ok ? 'ok' : ''}"><div class="kz-rq2">${kzPic(x.r.who)}${kzHas(x.r.to) ? kzPic(x.r.to) : ''}</div><div><b>${KZ_CH[x.r.who].n}</b>「${x.r.t}」<br><small>👉 ${KZ_NEED(x.r)}</small>${go(x)}</div></div>`).join('') || '<p>いまの おねがいは ぜんぶ かなえたよ！</p>'}</div>
    <p class="muted">かなえた おねがい：${done} / ${KZ_REQS.length}</p><div class="btns"><button class="big gray" data-act="kzClose">とじる</button></div>`);
  kzWide();
}

/* ---------- キズナず：えらんだ 子を まんなかに、なかよしの せん ---------- */
const KZ_LINE = [['#cfc8d8', 2, '4 5'], ['#8fce7a', 3, ''], ['#ffc94a', 5, ''], ['#ff9f43', 7, ''], ['#c05cf0', 9, '']];
function kzMap(c) {
  if (!kzHas(c)) c = S.equip.char; kzStop();
  // なかよしの じゅん → まだの ほんぺんの あいて
  const ids = [...kzFriends(c).map(f => f.id), ...KZ_CHARS.map(x => x.id).filter(x => KZ_REL[kzKey(c, x)])].filter((x, i, l) => l.indexOf(x) === i).slice(0, 8), R = 128, C = 180;
  const pos = ids.map((x, i) => { const t = -Math.PI / 2 + i * 2 * Math.PI / Math.max(ids.length, 1); return [C + R * Math.cos(t), C + R * Math.sin(t)]; });
  const face = (id, x, y, r) => `<g transform="translate(${x - r} ${y - r})"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff" stroke="#d9c6f5" stroke-width="3"/><g transform="translate(${r * .18} ${r * .02}) scale(${r * 1.64 / 200})" ${kzHas(id) ? '' : 'style="filter:brightness(0);opacity:.25"'}>${charInner(kzEq(id), 'happy')}</g></g><text x="${x}" y="${y + r + 13}" text-anchor="middle" class="kz-mt">${kzHas(id) ? KZ_CH[id].n : '？？？'}</text>`;
  showPop(`<h3>🕸️ ${KZ_CH[c].n}の キズナず</h3><svg class="kz-map" viewBox="0 0 360 372">
    ${ids.map((x, i) => { const [w, h, d] = KZ_LINE[kzLv(c, x)]; return `<line x1="${C}" y1="${C}" x2="${pos[i][0]}" y2="${pos[i][1]}" stroke="${w}" stroke-width="${h}" stroke-dasharray="${d}" stroke-linecap="round"/>`; }).join('')}
    ${ids.map((x, i) => `<g data-act="kzMap" data-arg="${x}" class="kz-mf">${face(x, pos[i][0], pos[i][1], 32)}</g>`).join('')}${face(c, C, C, 40)}
    ${ids.map((x, i) => { const mx = C + (pos[i][0] - C) * .53, my = C + (pos[i][1] - C) * .53; return `<g data-act="kzPair" data-arg="${c}|${x}" class="kz-mf"><circle cx="${mx}" cy="${my}" r="14" fill="#fff" stroke="${KZ_LINE[kzLv(c, x)][0]}" stroke-width="3"/><text x="${mx}" y="${my + 5}" text-anchor="middle" font-size="14">${KZ_LV[kzLv(c, x)][2]}</text></g>`; }).join('')}</svg>
    <p class="muted">${ids.length ? 'まるい しるしを おすと ふたりの こと、かおを おすと その子が まんなか' : 'まだ せんが ないよ。いっしょに あそぶと つながるよ'}</p>
    <div class="btns"><button class="big gray" data-act="kzProf" data-arg="${c}">プロフィール</button><button class="big" data-act="kzWith" data-arg="${c}">🤝 さそう</button></div>`);
  kzWide();
}
function kzPair(arg) {
  const [a, b] = arg.split('|'), n = kzN(a, b), lv = kzLvOf(n), rel = KZ_REL[kzKey(a, b)], ts = kzPairTalks(a, b), know = ts[0] && kzSeen(ts[0].id);
  if (!kzHas(b)) return kzProf(b);
  showPop(`<div class="kz-two">${kzPic(a)}${kzPic(b)}</div><h3>${KZ_CH[a].n} と ${KZ_CH[b].n}</h3>${rel ? `<div class="kz-hint">かんけい：${know ? `<b>${rel}</b>` : `？（キズナトーク「${ts[0].t}」を みると わかるよ）`}</div>` : ''}${kzMeter(n)}
    <h4>おたがいの こと</h4>${lv >= 1 ? [a, b].map(c => `<div class="kz-line"><b>${KZ_CH[c].n}</b>「${KZ_CH[c].fr}」</div>`).join('') : `<div class="kz-hint">ともだちに なると わかるよ（あと ${KZ_LV[1][0] - n}）</div>`}
    ${ts.length ? `<h4>💜 キズナトーク</h4><div class="kz-alb">${ts.map(t => kzSeen(t.id) || kzTalkReady(t) ? `<button data-act="kzTalk" data-arg="${t.id}">${kzSeen(t.id) ? '✔' : '💜'}「${t.t}」</button>` : `<div class="kz-tl">🔒「${t.t}」<small>${n < KZ_LV[t.lv][0] ? `${KZ_LV[t.lv][1]}まで あと ${KZ_LV[t.lv][0] - n}` : 'まえの はなしを みてから'}</small></div>`).join('')}</div>` : ''}
    <h4>📷 ふたりの しゃしん</h4>${kzPicBox(a, b)}
    <div class="btns"><button class="big gray" data-act="kzMap" data-arg="${a}">もどる</button><button class="big" data-act="kzWith" data-arg="${a}|${b}">🤝 いっしょに</button></div>`);
  kzWide();
}

Object.assign(ACT, {
  kzTrip: a => kzTrip(a), kzLetter: a => kzLetter(a), kzLetPick: k => { if (kzL && kzL.w.length < KZ_LETTER.length) { kzL.w.push(+k); beep(700, .03); kzLetDraw(); } }, kzLetBack: () => { kzL.w.pop(); kzLetDraw(); }, kzLetSend: () => kzLetSend(),
  kzMail: () => kzMail(), kzMailOk: id => kzResult(kzReply(+id)), kzMailOld: id => { const l = S.kizuna.letters.find(x => x.id === +id); if (l) kzMailView(l, false); },
  kzGoTo: u => kzTo(u), kzBookGo: () => { if (KZ_TOWN || KZ_MAP) kzTo('index.html#ehon'); else bookOpen(); },
  kzReq: c => kzReq(c), kzReqOk: id => kzResult(kzReqDone(id)), kzReqTown: () => kzTo('machi/index.html#kzreq'), kzBuild: () => { ACT.kzClose(); if (window.kzGoBuild) kzGoBuild(); }, kzNewsGo: () => { if (KZ_TOWN || KZ_MAP) kzTo('index.html#shinbun'); else shinbunOpen(); },
  kzMyst: () => kzMyst(), kzFinGo: i => { if (kzFin()) kzFinShow(i); },
  kzMap: c => kzMap(c), kzPair: a => kzPair(a),
  kzTown: () => { const b = document.getElementById('bFriends'); if (b) b.click(); }, kzBook: () => kzBook(), kzProf: c => kzProf(c), kzRead: a => kzRead(a), kzReadSay: () => kzReading && kzSay(kzReading.x.join(' ')),
  kzWith: a => { const [x, y] = String(a || '').split('|'); kzWith(x, y); }, kzWithBack: () => kzWithDraw(), kzSlot: s => { kzW.slot = s; kzWithDraw(); }, kzPick: id => kzPick(id),
  kzHw: () => kzHw(), kzHwGo: s => kzHwGo(s), kzNews: () => kzNews(), kzNewsWith: () => { if (typeof sbStop === 'function') sbStop(); kzWith('', '', true); },
  kzTalk: id => kzTalkOpen(id), kzNext: () => kzNext(), kzPrev: () => kzPrev(), kzAsk: k => kzAsk(k), kzVoice: () => { const L = kzT && kzT.q[kzT.i]; if (L && !L.ask) kzSay(L[2], L[0]); },
  kzClose: () => { kzStop(); kzT = null; closePop(); if (typeof render === 'function') render(); },
});
