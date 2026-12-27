/* モコの キズナ：しくみ（docs/kizuna-spec.md）。core.js・kizuna/（chars・talks・letters・requests）.js の あとに よむ（index.html・machi/・chizu/）
   ふたりの なかよし度（へらない）・プロフィールの カードが ひらく じょうけん・キズナトークが みられるか
   ほぞん：S.kizuna（core.js の defKizuna／merge） */
'use strict';
const KZ_LV = [[0, 'しりあい', '🤝'], [10, 'ともだち', '🌱'], [30, 'なかよし', '🌼'], [60, 'しんゆう', '💛'], [100, 'こころの とも', '🌈']];
const KZ_PTS = { hw: 6, mob: 4, news: 2, talk: 1, trip: 3, letter: 3 };      // いっしょに する こと → ポイント
const KZ_LIMIT = { hw: 2, mob: 9, news: 1, talk: 1, trip: 1, letter: 9 };    // 1くみ 1日 なんかい まで
const KZ_CAP = 12, KZ_TALK_PTS = 5, KZ_REQ_PTS = 5, KZ_LOSE_PTS = 1;
// なかまとの りょこう：ぜんぶの くみ あわせて 1日 2かい まで。1かいめ は そのまま、2かいめ は りょこうけん（しゅくだい 1かい で 1まい・3まい まで）
const KZ_TRIP_DAY = 2, KZ_TKT_MAX = 3;   // 1くみ 1日の じょうげん（1かいきりの キズナトーク・おねがいは べつ）
const kzDay = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const kzKey = (a, b) => [a, b].sort().join('|');
const kzHas = id => !!KZ_CH[id] && !KZ_CH[id].guest && (id.startsWith('mob_') || S.owned.includes(id));
const kzMine = () => KZ_CHARS.map(c => c.id).filter(kzHas);
const kzFull = id => KZ_CH[id].full || ITEM[id].name;
const kzN = (a, b) => (S.kizuna.p[kzKey(a, b)] || {}).n || 0;
const kzLvOf = n => { let l = 0; KZ_LV.forEach(([need], i) => { if (n >= need) l = i; }); return l; };
const kzLv = (a, b) => kzLvOf(kzN(a, b));
const kzNeed = n => { const nx = KZ_LV[kzLvOf(n) + 1]; return nx ? nx[0] - n : 0; };   // つぎの レベルまで
// なかよしの じゅん（だれと なんポイント）
const kzFriends = c => kzMine().filter(x => x !== c).map(x => ({ id: x, n: kzN(c, x) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n);

function kzRec(a, b) {
  const k = kzKey(a, b), r = S.kizuna.p[k] || (S.kizuna.p[k] = { n: 0, day: '', got: 0, c: {} }), d = kzDay();
  if (r.day !== d) { r.day = d; r.got = 0; r.c = {}; } return r;
}
// きょう まだ できるか（よむ だけ。ほぞんは かえない）
function kzLeft(a, b, kind) {
  if (kind === 'news' && S.kizuna.news === kzDay()) return 0;   // しんぶんは ぜんぶで 1日 1くみ
  const r = S.kizuna.p[kzKey(a, b)]; if (!r || r.day !== kzDay()) return KZ_LIMIT[kind];
  return r.got >= KZ_CAP ? 0 : Math.max(0, KZ_LIMIT[kind] - ((r.c || {})[kind] || 0));
}
const kzCanDo = (a, b, kind) => a !== b && kzHas(a) && kzHas(b) && kzLeft(a, b, kind) > 0;
function kzTkt() { const T = S.kizuna.tkt || (S.kizuna.tkt = { t: 0, day: '', n: 0 }); if (T.day !== kzDay()) { T.day = kzDay(); T.n = 0; } return T; }
// よむ だけ：{ n＝きょう いった かず, t＝りょこうけん, free＝けん なしで いける, can＝いける, why＝いけない わけ }
function kzTripState() {
  const T = S.kizuna.tkt || {}, n = T.day === kzDay() ? T.n || 0 : 0, t = T.t || 0, free = n === 0, can = n < KZ_TRIP_DAY && (free || t > 0);
  return { n, t, free, can, why: can ? '' : n >= KZ_TRIP_DAY ? 'day' : 'tkt' };
}
// りょこうに でる とき：かず を たして、2かいめ は けん を つかう。いけなければ false
function kzTripUse() { const T = kzTkt(); if (T.n >= KZ_TRIP_DAY) return false; if (T.n > 0) { if (!(T.t > 0)) return false; T.t--; } T.n++; save(); return true; }
// ふたりが なにかを した → ポイントを たす。けっか { a, b, kind, add, n, lv0, lv1, cards:[[だれ, カード]] }
function kizAdd(a, b, kind, pts = KZ_PTS[kind]) {
  const out = { a, b, kind, add: 0, n: 0, lv0: 0, lv1: 0, cards: [] };
  if (a === b || !kzHas(a) || !kzHas(b)) return out;
  const can = kzLeft(a, b, kind) > 0, r = kzRec(a, b); out.lv0 = kzLvOf(r.n);
  if (can) { out.add = Math.min(pts, KZ_CAP - r.got); r.n += out.add; r.got += out.add; r.c[kind] = (r.c[kind] || 0) + 1; }
  if (kind === 'news') S.kizuna.news = kzDay();
  if (kind === 'hw' || kind === 'mob') { const T = kzTkt(); if (T.t < KZ_TKT_MAX) { T.t++; out.tkt = 1; } }   // しゅくだい → りょこうけん
  for (const c of [a, b]) { const q = S.kizuna.cnt[c] || (S.kizuna.cnt[c] = {}); q.any = (q.any || 0) + 1; const k = kind === 'mob' ? 'hw' : kind; q[k] = (q[k] || 0) + 1; }
  out.n = r.n; out.lv1 = kzLvOf(r.n); out.cards = kzScan(); save(); if (window.kzRefresh) kzRefresh();
  return out;
}

/* ---------- キズナトーク ---------- */
const kzPairTalks = (a, b) => KZ_TALKS.filter(t => t.pair.includes(a) && t.pair.includes(b)).sort((x, y) => x.lv - y.lv);
const kzSeen = id => !!S.kizuna.talks[id];
const kzTalkReady = t => kzHas(t.pair[0]) && kzHas(t.pair[1]) && kzLv(...t.pair) >= t.lv && kzPairTalks(...t.pair).every(x => x.lv >= t.lv || kzSeen(x.id));
// くみごとに つぎの 1わ（まちの ハート）。open＝いま みられる
function kzNextTalks() {
  const out = [], done = new Set();
  for (const t of KZ_TALKS) { const k = kzKey(...t.pair); if (done.has(k) || !kzHas(t.pair[0]) || !kzHas(t.pair[1])) continue; const nx = kzPairTalks(...t.pair).find(x => !kzSeen(x.id)); done.add(k); if (nx) out.push({ t: nx, open: kzTalkReady(nx) }); }
  return out;
}
// みおわった（はじめての ときだけ ＋5・きろく）。管理者モードで さきに みた ものは きろくしない
function kzTalkDone(id, ch) {
  const t = KZ_TALK[id], first = !kzSeen(id) && kzTalkReady(t); if (!first) return null;
  const [a, b] = t.pair, r = kzRec(a, b), lv0 = kzLvOf(r.n); r.n += KZ_TALK_PTS;
  S.kizuna.talks[id] = { at: Date.now(), ch }; const cards = kzScan(); save(); if (window.kzRefresh) kzRefresh();
  return { id, a, b, kind: 'story', add: KZ_TALK_PTS, n: r.n, lv0, lv1: kzLvOf(r.n), cards };
}

/* ---------- プロフィールの カード ---------- */
const KZ_CARDS = [['me', '👋', 'せいかく'], ['like', '💗', 'すきな もの'], ['skill', '💪', 'とくい・にがて'], ['home', '🏡', 'ふるさと'], ['tre', '🎁', 'たからもの'], ['p1', '📖', 'むかしの はなし①'], ['p2', '📖', 'むかしの はなし②'], ['p3', '📖', 'むかしの はなし③'], ['dream', '🌟', 'ゆめ']];
const KZ_STORY = ['home', 'tre', 'p1', 'p2', 'p3', 'dream'];
const kzSoon = (c, k) => KZ_STORY.includes(k) && !KZ_CH[c][k];   // まだ つくって いない（のこりの なかまは 第3段階、モコの ふるさと・ゆめは 第4段階）
const kzOpened = (c, k) => !kzSoon(c, k) && (k === 'me' ? kzHas(c) : !!(S.kizuna.open[c] || {})[k] || ADMIN());
const kzHow = id => { const i = ITEM[id]; return !i ? '' : i.price ? `おみせで ⭐${i.price}` : i.gacha ? 'ガチャで あえるよ' : lockHint(i); };
// ちずに ない ふるさと（くうそうの くに）の じょうけん。ほかの へやの きろくは よむ だけ（こどもごと）
const kzRead1 = k => { try { return JSON.parse(localStorage.getItem(PKEY(k)) || 'null') || {}; } catch (e) { return {}; } };
const KZ_HOME = {
  sci: () => { const e = (kzRead1('moko-science-v1').exps || {}).O04; return { have: e && e.done ? 1 : 0, need: 1, text: 'じっけんしつの「プリズムで にじを つくろう」を やって みよう', act: 'kzGoTo', arg: 'science/index.html#exp=O04' }; },
  book: () => ({ have: Math.min(1, ((S.book || {}).rewarded || []).length), need: 1, text: 'まいにち えほんを 1さつ さいごまで よもう', act: 'kzBookGo', arg: 'home' }),
  news: () => ({ have: Math.min(5, Object.keys((S.shinbun || {}).read || {}).length), need: 5, text: 'まいにち しんぶんを 5にちぶん よもう', act: 'kzNewsGo', arg: 'home' }),
  letter: c => ({ have: Math.min(3, S.kizuna.letters.length), need: 3, text: 'てがみを 3つう だそう（だれから だれでも いいよ。1にちに 1つう）', act: kzCanWrite() ? 'kzLetter' : 'kzWith', arg: `${c}|${(kzFriends(c)[0] || {}).id || ''}` }),
  abc: c => {
    const n = kzN(c, 'c_lulucanadark'), spell = (kzRead1('abc-adventure-v1').combos || []).length > 0, twin = kzHas('c_lulucanadark'), need = KZ_LV[1][0];
    return spell || !twin ? { have: spell ? 1 : 0, need: 1, text: 'ABCぼうけんで ことばを くみあわせて まほうを つかおう', act: 'kzGoTo', arg: 'abc/index.html' }
      : { have: Math.min(n, need), need, text: 'ダークと ともだちに なろう。または ABCぼうけんで ことばの まほうを つかおう', act: 'kzWith', arg: `${c}|c_lulucanadark` };
  },
  twin: c => {
    const n = kzN(c, 'c_lulucana'), t = (S.kizuna.cnt[c] || {}).trip || 0, need = KZ_LV[1][0];
    return t >= 3 || !kzHas('c_lulucana') ? { have: Math.min(3, t), need: 3, text: 'ダークと だれかで りょこうに 3かい いこう', act: 'kzTrip', arg: `${c}|${(kzFriends(c)[0] || {}).id || ''}` }
      : { have: Math.min(n, need), need, text: `ルルカナと ともだちに なろう。または りょこうに 3かい いこう（いま ${t}かい）`, act: 'kzWith', arg: `${c}|c_lulucana` };
  },
};
// じょうけん：{ ok, have, need, text, act, arg }（まだの カードには かならず「なにを・あと いくつ・いく」を だす）
function kzCard(c, k) {
  const q = S.kizuna.cnt[c] || {}, C = KZ_CH[c];
  if (k === 'me') return { ok: kzHas(c), have: 0, need: 1, text: kzHow(c) };
  if (k === 'like') return { ok: (q.any || 0) >= 1, have: Math.min(1, q.any || 0), need: 1, text: `${C.n}を さそって、だれかと いっしょに あそぼう`, act: 'kzWith', arg: c };
  if (k === 'skill') return { ok: (q.hw || 0) >= 2, have: Math.min(2, q.hw || 0), need: 2, text: `${C.n}と だれかで しゅくだいを しよう`, act: 'kzWith', arg: c };
  if (k === 'home' && C.home && C.home.by) { const h = KZ_HOME[C.home.by](c); return { ok: h.have >= h.need, ...h }; }
  if (k === 'home' && kzHomeWait(c)) { const n = kzPieces(), need = KZ_MYST.find(m => m.id === C.home.wait).need; return { ok: false, have: Math.min(n, need), need, text: `ふうとうの かけらを ${need}まい あつめて、なぞとき ノートを すすめよう`, act: 'kzMyst', arg: 'home' }; }
  if (k === 'home') return { ok: (q.home || 0) >= 1, have: Math.min(1, q.home || 0), need: 1, text: `${C.n}の ふるさとへ いっしょに りょこうしよう。ヒント：${C.home.hint}`, act: 'kzTrip', arg: `${c}|${(kzFriends(c)[0] || {}).id || ''}` };
  if (k === 'tre') return { ok: KZ_REQS.some(r => r.who === c && S.kizuna.reqs[r.id]), have: 0, need: 1, text: `${C.n}の おねがいを 1つ かなえよう`, act: 'kzReq', arg: c };
  if (k === 'p2') {
    const f = kzFriends(c)[0], n = f ? f.n : 0, min = KZ_LV[2][0], w = S.kizuna.letters.find(l => !l.ans && (l.from === c || l.to === c));
    if (q.let || n >= min) return { ok: !!q.let, have: 0, need: 1, text: w ? 'へんじを まとう。あした とどくよ' : `なかよしの ${KZ_CH[f ? f.id : 'c_moko'].n}と てがみを かこう`, act: w ? 'kzMail' : 'kzLetter', arg: `${c}|${f ? f.id : ''}` };
    return { ok: false, have: n, need: min, text: f ? `${KZ_CH[f.id].n}と なかよしに なって てがみを かこう` : 'だれかと なかよしに なって てがみを かこう', act: 'kzWith', arg: `${c}|${f ? f.id : ''}` };
  }
  if (k === 'dream') { const ks = KZ_CARDS.map(x => x[0]).filter(x => x !== 'me' && x !== 'dream'), n = ks.filter(x => (S.kizuna.open[c] || {})[x]).length, nx = kzNextCard(c) || {}; return { ok: n >= ks.length, have: n, need: ks.length, text: 'のこりの カードを ぜんぶ あけよう', act: nx.act || 'kzProf', arg: nx.arg || c }; }
  if (k === 'p1') { const f = kzFriends(c)[0], n = f ? f.n : 0; return { ok: n >= KZ_LV[1][0], have: Math.min(n, KZ_LV[1][0]), need: KZ_LV[1][0], text: f ? `だれかと ともだちに なろう（いちばん ちかいのは ${KZ_CH[f.id].n}）` : 'だれかと ともだちに なろう', act: 'kzWith', arg: `${c}|${f ? f.id : ''}` }; }
  if (k === 'p3') {
    const K = C.key, ts = kzPairTalks(c, K), t3 = ts.find(t => t.lv === 3), oth = kzFriends(c).find(f => f.id !== K), on = oth ? oth.n : 0, max = KZ_LV[4][0], ok = !!(t3 && kzSeen(t3.id)) || on >= max;
    if (!kzHas(K)) return { ok, have: Math.min(on, max), need: max, text: `${KZ_CH[K].n}と なかまに なろう（${kzHow(K)}）。または だれかと「こころの とも」に なろう`, act: 'kzWith', arg: `${c}|${oth ? oth.id : ''}` };
    const nx = ts.find(t => !kzSeen(t.id));
    if (nx && kzTalkReady(nx)) return { ok, have: KZ_LV[nx.lv][0], need: KZ_LV[3][0], text: `${KZ_CH[K].n}との キズナトーク「${nx.t}」を みよう`, act: 'kzTalk', arg: nx.id };
    return { ok, have: Math.min(kzN(c, K), KZ_LV[3][0]), need: KZ_LV[3][0], text: `${KZ_CH[K].n}と しんゆうに なって キズナトークを みよう`, act: 'kzWith', arg: `${c}|${K}` };
  }
  return { ok: false, have: 0, need: 1, text: 'じゅんびちゅう。もうすぐ ひらくよ' };
}
// あたらしく じょうけんを みたした カードを ひらく（ひらいた カードは とじない）→ [[だれ, カード]]
function kzScan() {
  const out = [];
  for (const c of kzMine()) for (const [k] of KZ_CARDS) {
    if (k === 'me' || kzSoon(c, k) || (S.kizuna.open[c] || {})[k] || !kzCard(c, k).ok) continue;
    (S.kizuna.open[c] || (S.kizuna.open[c] = {}))[k] = 1; out.push([c, k]);
  }
  return out;
}
// ほかの へやで じょうけんを みたして きた ぶん（ずかん・プロフィールを ひらいた とき）。NEW は 1かい みるまで
const kzNew = {};
function kzFresh() { const l = kzScan(); l.forEach(([c, k]) => { (kzNew[c] || (kzNew[c] = {}))[k] = 1; }); if (l.length) save(); }
const kzCount = c => KZ_CARDS.filter(([k]) => kzOpened(c, k)).length;
// いちばん ちかい つぎの カード
function kzNextCard(c) {
  return KZ_CARDS.map(([k]) => k).filter(k => k !== 'me' && k !== 'dream' && !kzSoon(c, k) && !kzOpened(c, k)).map(k => ({ k, ...kzCard(c, k) })).sort((a, b) => b.have / b.need - a.have / a.need)[0] || null;
}
/* ---------- 大きな なぞ「ぎんいろの ふうとう」（kizuna/myst.js）---------- */
// ふうとうの かけら＝だれかの「ゆめ」が ひらいた かず（さいだい 26）
const kzPieces = () => KZ_CHARS.filter(c => (S.kizuna.open[c.id] || {}).dream).length;
const kzHomeWait = c => { const h = KZ_CH[c].home; return !!(h && h.wait && !kzSeen(h.wait)); };
const kzFin = () => kzSeen(KZ_MYST[KZ_MYST.length - 1].id);
// つぎの はなし：{ m, ready, trip }（trip＝さきに モコの ふるさとへ）。ぜんぶ みたら null
function kzMystNext() {
  const i = KZ_MYST.findIndex(m => !kzSeen(m.id)); if (i < 0) return null;
  const m = KZ_MYST[i], trip = i > 0 && KZ_CH.c_moko.home.wait === KZ_MYST[i - 1].id && !(S.kizuna.open.c_moko || {}).home;
  return { m, trip, ready: !trip && kzPieces() >= m.need };
}
// みおわった：はじめての ときだけ きろく（ホーホ・ポンとは ＋5）。さいごは ごほうび
function kzMystDone(id, ch, b) {
  const nx = kzMystNext(); if (!nx || !nx.ready || nx.m.id !== id) return null;
  S.kizuna.talks[id] = { at: Date.now(), ch }; const out = { a: 'c_moko', b, kind: 'story', add: 0, n: 0, lv0: 0, lv1: 0, cards: [], m: nx.m };
  if (kzHas(b)) { const r = kzRec('c_moko', b); out.lv0 = kzLvOf(r.n); r.n += KZ_TALK_PTS; out.add = KZ_TALK_PTS; out.n = r.n; out.lv1 = kzLvOf(r.n); out.cards = kzScan(); }
  if (kzFin()) kzFinGift(); save(); if (window.kzRefresh) kzRefresh(); return out;
}
function kzFinGift() { if (kzFin() && !(S.adminBackup || S.owned).includes('a_postbag')) grantItem('a_postbag'); }
// そよからの えはがき：なぞが とけた あと、かけら 21まいめ から 1まいずつ
const kzPosts = () => kzFin() ? Math.max(0, Math.min(KZ_POST.length, kzPieces() - KZ_MYST[KZ_MYST.length - 1].need)) : 0;

/* ---------- りょこう（chizu/ の すごろく。with＝のっている ふたり）---------- */
// かち ＋3・まけ ＋1（りょこう より しゅくだい が ちかみち）。ふるさとに ついたら カードが ひらく（すんでいる ところが ふるさと なら どこへ いっても）
function kzTripDone(w, win, dest, homeId) {
  if (!Array.isArray(w) || !KZ_CH[w[0]] || !KZ_CH[w[1]]) return null;
  const at = [];
  if (win) for (const c of w) { const h = KZ_CH[c].home; if (h && h.at && !kzHomeWait(c) && (h.at === dest || h.at === homeId)) { const q = S.kizuna.cnt[c] || (S.kizuna.cnt[c] = {}); q.home = (q.home || 0) + 1; at.push(c); } }
  return { ...kizAdd(w[0], w[1], 'trip', win ? KZ_PTS.trip : KZ_LOSE_PTS), at };
}

/* ---------- てがみ（ぜんぶで 1日 1つう。へんじは つぎの 日）---------- */
const kzCanWrite = () => !S.kizuna.letters.some(l => l.day === kzDay());
const kzMails = () => S.kizuna.letters.filter(l => !l.ans && l.day !== kzDay() && kzHas(l.from) && kzHas(l.to));
function kzSend(from, to, w) {
  if (!kzCanWrite() || from === to || !kzHas(from) || !kzHas(to)) return null;
  const l = { id: S.kizuna.letters.length + 1, from, to, day: kzDay(), w: w.slice(), ans: '' }; S.kizuna.letters.push(l); save(); return l;
}
// へんじを よんだ：＋3。なかよし どうし なら、ふたりの「むかしの はなし②」が ひらく
function kzReply(id) {
  const l = S.kizuna.letters.find(x => x.id === id); if (!l || l.ans || l.day === kzDay()) return null;
  l.ans = kzDay();
  if (kzLv(l.from, l.to) >= 2) for (const c of [l.from, l.to]) { const q = S.kizuna.cnt[c] || (S.kizuna.cnt[c] = {}); q.let = (q.let || 0) + 1; }
  return kizAdd(l.from, l.to, 'letter');
}

/* ---------- ふたりの おねがい ---------- */
// まちの かずは まちの なか だけで わかる（window.kzTown(しゅるい)）。ほかの へやでは have が null
function kzReqState(r) {
  const n = r.need, need = n.town ? n.n : n.news || n.n;
  const have = n.town ? (window.kzTown ? kzTown(n.town) : null) : n.news ? Object.keys((S.shinbun || {}).read || {}).length : (S.kizuna.cnt[r.who] || {})[n.cnt] || 0;
  return { done: !!S.kizuna.reqs[r.id], have: have === null ? null : Math.min(have, need), need, ok: have !== null && have >= need };
}
// 1人に 1つずつ（まだの もの・あいてが いる もの から）
function kzReqList(first) {
  return KZ_CHARS.map(c => c.id).filter(kzHas).map(c => { const l = KZ_REQS.filter(r => r.who === c && !S.kizuna.reqs[r.id]); return l.find(r => kzHas(r.to)) || l[0]; }).filter(Boolean)
    .map(r => ({ r, st: kzReqState(r), can: kzHas(r.to) })).sort((a, b) => (b.r.who === first) - (a.r.who === first) || (b.can && b.st.ok) - (a.can && a.st.ok));
}
function kzReqDone(id) {
  const r = KZ_REQ[id]; if (!r || S.kizuna.reqs[id] || !kzHas(r.who) || !kzHas(r.to) || !kzReqState(r).ok) return null;
  const q = kzRec(r.who, r.to), lv0 = kzLvOf(q.n); q.n += KZ_REQ_PTS; S.kizuna.reqs[id] = Date.now();
  const cards = kzScan(); save(); if (window.kzRefresh) kzRefresh();
  return { a: r.who, b: r.to, kind: 'req', add: KZ_REQ_PTS, n: q.n, lv0, lv1: kzLvOf(q.n), cards, says: r.ok };
}

// はじめの 1かい：まちで おなじ いえに すんでいる ふたりは「ともだち」から
function kzHouseInit(houses) {
  if (S.kizuna.init) return; S.kizuna.init = true;
  for (const r of houses) if (r.length === 2 && kzHas(r[0]) && kzHas(r[1])) { const q = kzRec(r[0], r[1]); q.n = Math.max(q.n, KZ_LV[1][0]); }
  kzScan(); save();
}
