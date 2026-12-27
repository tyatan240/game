/* モコの まいにち しんぶん。index.html で core.js・book.js・shinbun/*.js の あとに よむ（docs/shinbun-spec.md）
   きょうの しんぶん：「きょうは なんの日」（shinbun/days.js）＋ モコ ニュース（shinbun/news.js・でた日から 3日）
   よみおわって「ほんだなに いれる」と はんこ。きょうの 分 は ⭐1、ひとこと クイズ せいかい で ⭐1（1日1回）
   ほぞん：S.shinbun = { start, read:{day:1}, news:{id:1}, quiz:{day:1}, star:{day:1}, got:[10,30,100] }（core.js の defShinbun／merge） */
'use strict';
const SB_WEEK = ['にち', 'げつ', 'か', 'すい', 'もく', 'きん', 'ど'];
const SB_REWARD = [[10, 'h_press'], [30, 'a_paper'], [100, 'u_newsrack']];
const sbPad = n => String(n).padStart(2, '0');
const sbKey = d => `${d.getFullYear()}-${sbPad(d.getMonth() + 1)}-${sbPad(d.getDate())}`;
const sbDay = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const sbAdd = (k, n) => { const d = sbDay(k); d.setDate(d.getDate() + n); return sbKey(d); };
const sbToday = () => sbKey(new Date());
const sbSeason = m => m >= 3 && m <= 5 ? ['はる', '#ff9ab4'] : m >= 6 && m <= 8 ? ['なつ', '#4ab0ff'] : m >= 9 && m <= 11 ? ['あき', '#ff9a20'] : ['ふゆ', '#7ab8e8'];
function sbState() { if (!S.shinbun) S.shinbun = defShinbun(); return S.shinbun; }

/* ---------- その日 の きじ ---------- */
function sbItems(k) {
  const d = sbDay(k), y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate(), out = [];
  SB_SEKKI.forEach((s, i) => { if (s.m === m && sbSekkiDay(y, i) === dd && SB_SEKKI_ITEM[s.id]) out.push(SB_SEKKI_ITEM[s.id]); });
  SB_MONDAY.forEach(h => { if (h.m === m && d.getDay() === 1 && Math.ceil(dd / 7) === h.n) out.push(h.item); });
  const f = SB_DAYS[`${sbPad(m)}-${sbPad(dd)}`];
  if (f && f.length) out.push(f[y % f.length]);
  if (!out.length && SB_MONTH[m]) out.push(SB_MONTH[m]);
  return out;
}
// その日 の しんぶん に のる ニュース（でた日 から 3日・あたらしい じゅん に 2つ まで）
const sbNews = k => SB_NEWS.filter(n => n.date <= k && k < sbAdd(n.date, 3)).sort((a, b) => b.date < a.date ? -1 : 1).slice(0, 2).map(n => ({ ...n, kind: 'news' }));
const sbArticles = k => [...sbNews(k), ...sbItems(k)];
const sbShort = () => { try { return GRADE() === 'nencho'; } catch (e) { return false; } };
const sbLines = a => (sbShort() && a.s && a.s.length ? a.s : a.t);

/* ---------- おうちの ちいさな アイコン ---------- */
const SB_ICON = `<svg viewBox="0 0 60 44" width="48" height="36"><rect x="6" y="6" width="44" height="34" rx="3" fill="#fffaf0" stroke="#8a7a6a" stroke-width="3"/><rect x="12" y="11" width="32" height="7" rx="1.5" fill="#e8504a"/><path d="M12 24 H28 M12 29 H28 M12 34 H28" stroke="#a89a8a" stroke-width="2.4"/><rect x="32" y="22" width="12" height="13" rx="1.5" fill="#8fc8ff"/><path d="M50 12 H54 V36 Q54 40 50 40" fill="none" stroke="#8a7a6a" stroke-width="3"/></svg>`;
function sbMini() {
  const B = sbState(), t = sbToday(), unread = !B.read[t], news = sbNews(t).some(n => !B.news[n.id]);
  return `<button class="mini sb-mini ${unread || news ? 'on' : ''}" data-act="sbOpen" aria-label="しんぶん">${SB_ICON.replace('width="48" height="36"', 'width="34" height="26"')}<span>しんぶん</span>${news ? '<i class="mb">!</i>' : unread ? '<i class="mb">NEW</i>' : ''}</button>`;
}

/* ---------- よむ ---------- */
let sbCur = '', sbSpeakId = 0, sbQuizMiss = 0;
function sbFirst() { const B = sbState(); if (!B.start) { const t = sbDay(sbToday()); t.setDate(1); B.start = sbKey(t); save(); } return B.start; }
function shinbunOpen(k) {
  const start = sbFirst(), today = sbToday(), B = sbState();
  sbCur = k && k >= start && k <= today ? k : today; sbQuizMiss = 0;
  const d = sbDay(sbCur), m = d.getMonth() + 1, [sea, sc] = sbSeason(m), arts = sbArticles(sbCur), read = !!B.read[sbCur];
  const qa = arts.find(a => a.q), qdone = !!B.quiz[sbCur];
  showPop(`<div class="sb-paper">
    <div class="sb-mast"><b>モコ しんぶん</b><span class="sb-date">${d.getFullYear()}ねん ${m}がつ ${d.getDate()}にち（${SB_WEEK[d.getDay()]}）</span><i class="sb-sea" style="background:${sc}">${sea}</i></div>
    ${arts.map((a, ai) => `<article class="sb-art ${a.kind === 'news' ? 'news' : ''}"><div class="sb-kind">${SB_KIND[a.kind] || ''}</div>
      <div class="sb-pic">${sbScene(a.art)}</div><h3 class="sb-ttl">${a.title}</h3>
      <div class="sb-text">${sbLines(a).map((l, i) => `<span class="sb-l" data-a="${ai}" data-i="${i}">${l}</span>`).join('')}</div></article>`).join('')}
    ${qa ? `<div class="sb-quiz"><b>ひとこと クイズ</b><p>${qa.q.q}</p><div class="sb-qc">${sbShuffle(qa.q.c.map((c, i) => [c, i]), sbCur).map(([c, i]) => `<button class="sb-qb ${qdone && i === qa.q.a ? 'ok' : ''}" data-act="sbAns" data-arg="${i}" ${qdone ? 'disabled' : ''}>${c}</button>`).join('')}</div><div class="sb-qr">${qdone ? 'せいかい！' : ''}</div></div>` : ''}
    <div class="sb-nav"><button class="bk-arrow" data-act="sbGo" data-arg="-1" ${sbCur > start ? '' : 'disabled'}>◀</button>
      <button class="bk-say" data-act="sbSay">🔊 よむ</button>
      <button class="bk-arrow" data-act="sbGo" data-arg="1" ${sbCur < today ? '' : 'disabled'}>▶</button></div>
    <div class="sb-stampbox">${read ? `<span class="sb-stamp">${sbStampSVG(sbCur)}</span><small>しんぶんの たなに はいったよ</small>` : `<button class="big" data-act="sbStamp" id="sbStampBtn" disabled>📰 よんだ！</button><small id="sbStampTip">さいごまで よんだら おせるよ</small>`}</div>${typeof kzNewsBox === 'function' ? kzNewsBox(sbCur) : ''}
    <div class="btns"><button class="big sub" data-act="sbShelf">📚 たな</button><button class="big gray" data-act="sbClose">とじる</button></div></div>`);
  setTimeout(shinbunSay, 400);
  // 「よんだ！」は よんでから：よみあげ が さいごまで いく か、じぶんで よめる くらい の じかん が たったら おせる（◀ で まえの 日 を つぎつぎ おして ぜんぶ よんだ に ならない ように）
  if (!read) { const k = sbCur, chars = arts.reduce((n, a) => n + a.title.length + sbLines(a).join('').length, 0); clearTimeout(sbReadyT); sbReadyT = setTimeout(() => sbReady(k), Math.max(8000, chars * 110)); }
}
let sbReadyT = 0;
function sbReady(k) {
  if (k !== sbCur) return; const b = document.querySelector('#sbStampBtn'); if (!b || !b.disabled) return;
  const B = sbState(); b.disabled = false; b.classList.add('sb-ready');
  const t = document.querySelector('#sbStampTip'); if (t) t.textContent = k === sbToday() && !B.star[k] ? 'おすと たなに はいるよ（⭐1）' : 'おすと たなに はいるよ';
}
// クイズの ならび は その日 ごとに きまった じゅんばん（ひらく たびに かわらない）
function sbShuffle(arr, k) { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sbStampSVG = k => { const d = sbDay(k); return `<svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="27" fill="none" stroke="#e8504a" stroke-width="4"/><circle cx="32" cy="32" r="21" fill="none" stroke="#e8504a" stroke-width="1.5"/><text x="32" y="29" text-anchor="middle" font-size="10" font-weight="900" fill="#e8504a">よんだ</text><text x="32" y="43" text-anchor="middle" font-size="10" font-weight="900" fill="#e8504a">${d.getMonth() + 1}/${d.getDate()}</text></svg>`; };
// 1ぶんずつ ひからせて よみあげ（みだし も よむ）
function shinbunSay() {
  const arts = sbArticles(sbCur), id = ++sbSpeakId, seq = [];
  arts.forEach((a, ai) => { seq.push([ai, -1, (SB_KIND[a.kind] ? SB_KIND[a.kind] + '。' : '') + a.title]); sbLines(a).forEach((l, i) => seq.push([ai, i, l])); });
  try { if (S.settings.sound === false || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); } catch (e) { return; }
  const els = [...document.querySelectorAll('#ov .sb-l')];
  const step = n => {
    if (id !== sbSpeakId) return; const cur = seq[n];
    els.forEach(e => e.classList.toggle('on', !!cur && +e.dataset.a === cur[0] && +e.dataset.i === cur[1])); if (!cur) return sbReady(sbCur);
    const u = new SpeechSynthesisUtterance(cur[2].replace(/[「」]/g, '')); u.lang = 'ja-JP'; u.rate = 0.9; u.pitch = 1.1;
    let done = false; const next = () => { if (done) return; done = true; step(n + 1); };
    u.onend = next; u.onerror = next; setTimeout(next, 900 + cur[2].length * 260);
    speechSynthesis.speak(u);
  };
  step(0);
}
function sbStop() { sbSpeakId++; try { speechSynthesis.cancel(); } catch (e) { } }
function sbGive(n) { S.points += n; if (typeof updPts === 'function') updPts(); if (typeof sBuy === 'function') sBuy(); }
function shinbunStamp() {
  const B = sbState(), k = sbCur, today = sbToday(); if (B.read[k]) return;
  const btn = document.querySelector('#sbStampBtn'); if (btn && btn.disabled) return;
  B.read[k] = 1; sbNews(k).forEach(n => { B.news[n.id] = 1; });
  let msg = '';
  if (k === today && !B.star[today]) { B.star[today] = 1; sbGive(1); msg = '⭐1 もらったよ！'; }
  const n = Object.keys(B.read).length; let gift = '';
  for (const [need, id] of SB_REWARD) if (n >= need && !B.got.includes(need)) { B.got.push(need); grantItem(id); gift = `はんこが ${need}こ！「${ITEM[id] ? ITEM[id].name : id}」を もらったよ`; }
  save(); shinbunOpen(k);
  const box = document.querySelector('#ov .sb-stampbox'); if (box) { box.classList.add('pop'); box.scrollIntoView({ block: 'center' }); if (msg || gift) box.insertAdjacentHTML('beforeend', `<div class="sb-got">${[msg, gift].filter(Boolean).join('<br>')}</div>`); }
}
function shinbunAns(i) {
  const B = sbState(), a = sbArticles(sbCur).find(x => x.q); if (!a || B.quiz[sbCur]) return;
  const r = document.querySelector('#ov .sb-qr');
  if (+i === a.q.a) {
    B.quiz[sbCur] = 1; let got = '';
    if (sbCur === sbToday() && !B.qstar[sbCur]) { B.qstar[sbCur] = 1; sbGive(1); got = ' ⭐1'; }
    save(); document.querySelectorAll('#ov .sb-qb').forEach(b => { b.disabled = true; if (+b.dataset.arg === a.q.a) b.classList.add('ok'); });
    if (r) r.textContent = 'せいかい！' + got;
  } else { sbQuizMiss++; const b = document.querySelector(`#ov .sb-qb[data-arg="${i}"]`); if (b) { b.classList.add('ng'); b.disabled = true; } if (r) r.textContent = 'ざんねん。もういちど！'; }
}

/* ---------- しんぶんの たな（つき ごと の カレンダー）---------- */
let sbShelfMon = '';
function shinbunShelf(mon) {
  sbStop(); const B = sbState(), start = sbFirst(), today = sbToday();
  const months = []; for (let k = start.slice(0, 7); k <= today.slice(0, 7);) { months.push(k); const [y, m] = k.split('-').map(Number); k = m === 12 ? `${y + 1}-01` : `${y}-${sbPad(m + 1)}`; }
  sbShelfMon = mon && months.includes(mon) ? mon : months[months.length - 1];
  const [y, m] = sbShelfMon.split('-').map(Number), first = new Date(y, m - 1, 1), days = new Date(y, m, 0).getDate();
  let cells = ''; for (let i = 0; i < first.getDay(); i++) cells += '<span class="sb-c pad"></span>';
  for (let dd = 1; dd <= days; dd++) {
    const k = `${y}-${sbPad(m)}-${sbPad(dd)}`, ok = k >= start && k <= today, r = B.read[k], nw = SB_NEWS.some(x => x.date === k);
    cells += ok ? `<button class="sb-c ${r ? 'read' : ''} ${k === today ? 'today' : ''}" data-act="sbFrom" data-arg="${k}"><b>${dd}</b>${r ? '<i>よんだ</i>' : ''}${nw ? '<em>ニュース</em>' : ''}</button>` : `<span class="sb-c off"><b>${dd}</b></span>`;
  }
  const n = Object.keys(B.read).length, nx = SB_REWARD.find(([need]) => n < need);
  const news = SB_NEWS.filter(x => x.date <= today).slice().reverse();
  showPop(`<div class="sb-shelf"><h3>📰 しんぶんの たな</h3>
    <div class="sb-mons">${months.map(k => `<button class="${k === sbShelfMon ? 'on' : ''}" data-act="sbMon" data-arg="${k}">${+k.slice(5)}がつ</button>`).join('')}</div>
    <div class="sb-week">${SB_WEEK.map(w => `<span>${w}</span>`).join('')}</div><div class="sb-cal">${cells}</div>
    <p class="sb-count">はんこ ${n}こ${nx ? `　あと ${nx[0] - n}こ で ごほうび` : '　ぜんぶ もらったよ！'}</p>
    ${news.length ? `<h4>モコ ニュース</h4><div class="sb-nlist">${news.map(x => `<button data-act="sbFrom" data-arg="${x.date}"><small>${+x.date.slice(5, 7)}/${+x.date.slice(8)}</small> ${x.title}</button>`).join('')}</div>` : ''}
    <div class="btns"><button class="big sub" data-act="bkShelf">📖 えほん</button><button class="big gray" data-act="sbClose">とじる</button></div></div>`);
}

Object.assign(ACT, {
  sbOpen: () => shinbunOpen(),
  sbGo: n => { sbStop(); shinbunOpen(sbAdd(sbCur, +n)); },
  sbSay: () => shinbunSay(),
  sbStamp: () => { sbStop(); shinbunStamp(); },
  sbAns: i => shinbunAns(i),
  sbShelf: () => shinbunShelf(),
  sbMon: k => shinbunShelf(k),
  sbFrom: k => { sbStop(); shinbunOpen(k); },
  sbClose: () => { sbStop(); closePop(); if (typeof render === 'function') render(); },
});
