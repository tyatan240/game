/* モコの キズナ：しくみ（docs/kizuna-spec.md）。core.js・kizuna/chars.js・kizuna/talks.js の あとに よむ（index.html・machi/）
   ふたりの なかよし度（へらない）・プロフィールの カードが ひらく じょうけん・キズナトークが みられるか
   ほぞん：S.kizuna（core.js の defKizuna／merge） */
'use strict';
const KZ_LV = [[0, 'しりあい', '🤝'], [10, 'ともだち', '🌱'], [30, 'なかよし', '🌼'], [60, 'しんゆう', '💛'], [100, 'こころの とも', '🌈']];
const KZ_PTS = { hw: 4, mob: 4, news: 2, talk: 1 };      // いっしょに する こと → ポイント
const KZ_LIMIT = { hw: 2, mob: 9, news: 1, talk: 1 };    // 1くみ 1日 なんかい まで
const KZ_CAP = 12, KZ_TALK_PTS = 5;                       // 1くみ 1日の じょうげん（キズナトークは べつ）
const kzDay = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const kzKey = (a, b) => [a, b].sort().join('|');
const kzHas = id => !!KZ_CH[id] && (id.startsWith('mob_') || S.owned.includes(id));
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
// ふたりが なにかを した → ポイントを たす。けっか { a, b, kind, add, n, lv0, lv1, cards:[[だれ, カード]] }
function kizAdd(a, b, kind) {
  const out = { a, b, kind, add: 0, n: 0, lv0: 0, lv1: 0, cards: [] };
  if (a === b || !kzHas(a) || !kzHas(b)) return out;
  const can = kzLeft(a, b, kind) > 0, r = kzRec(a, b); out.lv0 = kzLvOf(r.n);
  if (can) { out.add = Math.min(KZ_PTS[kind], KZ_CAP - r.got); r.n += out.add; r.got += out.add; r.c[kind] = (r.c[kind] || 0) + 1; }
  if (kind === 'news') S.kizuna.news = kzDay();
  for (const c of [a, b]) { const q = S.kizuna.cnt[c] || (S.kizuna.cnt[c] = {}); q.any = (q.any || 0) + 1; if (kind === 'hw' || kind === 'mob') q.hw = (q.hw || 0) + 1; }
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
  return { a, b, kind: 'story', add: KZ_TALK_PTS, n: r.n, lv0, lv1: kzLvOf(r.n), cards };
}

/* ---------- プロフィールの カード ---------- */
const KZ_CARDS = [['me', '👋', 'せいかく'], ['like', '💗', 'すきな もの'], ['skill', '💪', 'とくい・にがて'], ['home', '🏡', 'ふるさと'], ['tre', '🎁', 'たからもの'], ['p1', '📖', 'むかしの はなし①'], ['p2', '📖', 'むかしの はなし②'], ['p3', '📖', 'むかしの はなし③'], ['dream', '🌟', 'ゆめ']];
const kzSoon = (c, k) => ['home', 'tre', 'p2', 'dream'].includes(k) || ((k === 'p1' || k === 'p3') && !KZ_CH[c][k]);   // まだ つくって いない（第2段階〜）
const kzOpened = (c, k) => !kzSoon(c, k) && (k === 'me' ? kzHas(c) : !!(S.kizuna.open[c] || {})[k] || ADMIN());
const kzHow = id => { const i = ITEM[id]; return !i ? '' : i.price ? `おみせで ⭐${i.price}` : i.gacha ? 'ガチャで あえるよ' : lockHint(i); };
// じょうけん：{ ok, have, need, text, act, arg }（まだの カードには かならず「なにを・あと いくつ・いく」を だす）
function kzCard(c, k) {
  const q = S.kizuna.cnt[c] || {}, C = KZ_CH[c];
  if (k === 'me') return { ok: kzHas(c), have: 0, need: 1, text: kzHow(c) };
  if (k === 'like') return { ok: (q.any || 0) >= 1, have: Math.min(1, q.any || 0), need: 1, text: `${C.n}を さそって、だれかと いっしょに あそぼう`, act: 'kzWith', arg: c };
  if (k === 'skill') return { ok: (q.hw || 0) >= 2, have: Math.min(2, q.hw || 0), need: 2, text: `${C.n}と だれかで しゅくだいを しよう`, act: 'kzWith', arg: c };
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
const kzCount = c => KZ_CARDS.filter(([k]) => kzOpened(c, k)).length;
// いちばん ちかい つぎの カード
function kzNextCard(c) {
  return KZ_CARDS.map(([k]) => k).filter(k => k !== 'me' && !kzSoon(c, k) && !kzOpened(c, k)).map(k => ({ k, ...kzCard(c, k) })).sort((a, b) => b.have / b.need - a.have / a.need)[0] || null;
}
// はじめの 1かい：まちで おなじ いえに すんでいる ふたりは「ともだち」から
function kzHouseInit(houses) {
  if (S.kizuna.init) return; S.kizuna.init = true;
  for (const r of houses) if (r.length === 2 && kzHas(r[0]) && kzHas(r[1])) { const q = kzRec(r[0], r[1]); q.n = Math.max(q.n, KZ_LV[1][0]); }
  kzScan(); save();
}
