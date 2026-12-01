/* はじめての おべんきょう（ねんちょう むけ。docs/kids-profiles-spec.md 第2段階）
   core.js（S・save・showPop・ACT・charSVG・dailyOf）、learning-history.js（LH）、../chizu/js/art.js（artSVG：くだもの・どうぶつ の え）の あとに よむ。
   - かず：かぞえる・どっちが おおい・あわせて いくつ（5まで）・かたち・なんじ
   - ひらがな：1もじ・えと ことば・はじめの おと
   - めいろ
   もんだい は よみあげ（⚙️ の kidsVoice で オフ）。れんしゅう 5もん・🏆テスト 8もん（6もん で ごうかく・じかん なし）。
   ほぞん：⭐ と シール（S.kids.stk）は おうちの きろく（S）。学習履歴 は subject sansu／kokugo、topic は k*。 */
(function () {
  'use strict';
  const $v = () => document.getElementById('view');
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KT = {
    kcount: { n: 'かずを かぞえよう', g: 'kazu', sub: 'sansu', ic: '🍎' },
    kmore: { n: 'どっちが おおい？', g: 'kazu', sub: 'sansu', ic: '⚖️' },
    kadd: { n: 'あわせて いくつ？', g: 'kazu', sub: 'sansu', ic: '➕' },
    kshape: { n: 'かたち', g: 'kazu', sub: 'sansu', ic: '🔺' },
    kclock: { n: 'なんじ かな？', g: 'kazu', sub: 'sansu', ic: '🕐' },
    khira: { n: 'ひらがな', g: 'hira', sub: 'kokugo', ic: 'あ' },
    kword: { n: 'えと ことば', g: 'hira', sub: 'kokugo', ic: '🖼️' },
    kfirst: { n: 'はじめの おと', g: 'hira', sub: 'kokugo', ic: '👂' },
  };
  const FRUIT = ['apple', 'mikan', 'strawberry', 'cherry', 'peach', 'grape'];
  const FRUIT_N = { apple: 'りんご', mikan: 'みかん', strawberry: 'いちご', cherry: 'さくらんぼ', peach: 'もも', grape: 'ぶどう' };
  const WORDS = [['apple', 'りんご'], ['cherry', 'さくらんぼ'], ['peach', 'もも'], ['strawberry', 'いちご'], ['grape', 'ぶどう'], ['mikan', 'みかん'], ['watermelon', 'すいか'], ['pear', 'なし'],
    ['elephant', 'ぞう'], ['giraffe', 'きりん'], ['deer', 'しか'], ['camel', 'らくだ'], ['sushi', 'すし'], ['udon', 'うどん'], ['takoyaki', 'たこやき'], ['natto', 'なっとう'], ['maple', 'もみじ'], ['onsen', 'おんせん']]
    .filter(([id]) => typeof ART !== 'undefined' && ART[id]);
  const FIRST_OK = w => !/^[ぶぞ]/.test(w[1]);   // はじめの おと：だくてん の ない ことば
  const HIRA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'.split('');
  const SHAPES = { まる: 'M50 14 A36 36 0 1 1 49.9 14 Z', さんかく: 'M50 12 L88 84 L12 84 Z', しかく: 'M16 16 H84 V84 H16 Z', ほし: '', ハート: 'M50 86 C10 60 8 30 30 22 C42 18 50 28 50 34 C50 28 58 18 70 22 C92 30 90 60 50 86 Z' };
  const SHAPE_C = { まる: '#ff8fb1', さんかく: '#7ad0a0', しかく: '#8fc8ff', ほし: '#ffd34f', ハート: '#ff6f8a' };
  const shapeSVG = (k, size) => `<svg viewBox="0 0 100 100" width="${size}" height="${size}">${k === 'ほし' ? `<polygon points="${star(50, 52, 40, 17)}" fill="${SHAPE_C[k]}" stroke="#4a5a6a" stroke-width="3" stroke-linejoin="round"/>` : `<path d="${SHAPES[k]}" fill="${SHAPE_C[k]}" stroke="#4a5a6a" stroke-width="3" stroke-linejoin="round"/>`}</svg>`;
  const clockSVG = h => { const a = (h % 12) / 12 * Math.PI * 2; return `<svg viewBox="0 0 120 120" width="170" height="170"><circle cx="60" cy="60" r="54" fill="#fff" stroke="#e8a64a" stroke-width="6"/>${[...Array(12)].map((_, i) => { const t = (i + 1) / 12 * Math.PI * 2; return `<text x="${(60 + Math.sin(t) * 42).toFixed(1)}" y="${(64 - Math.cos(t) * 42).toFixed(1)}" font-size="12" font-weight="800" text-anchor="middle" fill="#5a4646">${i + 1}</text>`; }).join('')}<line x1="60" y1="60" x2="${(60 + Math.sin(a) * 26).toFixed(1)}" y2="${(60 - Math.cos(a) * 26).toFixed(1)}" stroke="#e05a86" stroke-width="7" stroke-linecap="round"/><line x1="60" y1="60" x2="60" y2="28" stroke="#4a8fe0" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="60" r="5" fill="#5a4646"/></svg>`; };
  const pics = (id, n, size) => `<div class="pics">${[...Array(n)].map(() => artSVG(id, size)).join('')}</div>`;
  const big = t => `<span class="bigc">${t}</span>`;

  // よみあげ（ja-JP。⚙️ の kidsVoice と おと の オフ で とめる）
  function say(t) {
    try { if (S.settings.sound === false || S.settings.kidsVoice === false || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = 0.85; u.pitch = 1.1; speechSynthesis.speak(u); } catch (e) { }
  }

  /* ---------- もんだい を つくる：{ say, main(html), ch:[{k, html}], ans, key } ---------- */
  function makeQ(t) {
    if (t === 'kcount') { const n = r(1, 10), f = pick(FRUIT), c = shuffle([...new Set([n, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(x => x !== n && Math.abs(x - n) <= 3)).slice(0, 2)])]); return { say: `${FRUIT_N[f]}は いくつ あるかな？`, main: pics(f, n, 54), ch: c.map(k => ({ k, html: big(k) })), ans: n, key: n }; }
    if (t === 'kmore') { let a = r(1, 8), b = r(1, 8); while (a === b) b = r(1, 8); const [f1, f2] = shuffle(FRUIT); return { say: 'おおいのは どっち？', main: '<div class="hint2">おおい ほうを タップしてね</div>', ch: [{ k: 'L', html: pics(f1, a, 34) }, { k: 'R', html: pics(f2, b, 34) }], ans: a > b ? 'L' : 'R', key: `${a}v${b}`, wide: true }; }
    if (t === 'kadd') { const a = r(1, 4), b = r(1, 5 - a), n = a + b, f = pick(FRUIT), c = shuffle([...new Set([n, ...shuffle([1, 2, 3, 4, 5].filter(x => x !== n)).slice(0, 2)])]); return { say: `${FRUIT_N[f]}が ${a}こ と ${b}こ。あわせて いくつ？`, main: `<div class="addrow">${pics(f, a, 50)}<b class="plus">＋</b>${pics(f, b, 50)}</div>`, ch: c.map(k => ({ k, html: big(k) })), ans: n, key: `${a}+${b}` }; }
    if (t === 'kshape') { const all = Object.keys(SHAPES), s = pick(all), c = shuffle([s, ...shuffle(all.filter(x => x !== s)).slice(0, 2)]); return { say: `${s}は どれ？`, main: `<div class="qbig">${s}は どれ？</div>`, ch: c.map(k => ({ k, html: shapeSVG(k, 84) })), ans: s, key: s }; }
    if (t === 'kclock') { const h = r(1, 12), c = shuffle([h, ...shuffle([...Array(12)].map((_, i) => i + 1).filter(x => x !== h)).slice(0, 2)]); return { say: 'なんじ かな？', main: clockSVG(h), ch: c.map(k => ({ k, html: big(k + 'じ') })), ans: h, key: h }; }
    if (t === 'khira') { const m = pick(HIRA), c = shuffle([m, ...shuffle(HIRA.filter(x => x !== m)).slice(0, 2)]); return { say: `「${m}」は どれ？`, sayAns: m, main: `<button class="speak" data-act="ksay">🔊 もういちど きく</button>`, ch: c.map(k => ({ k, html: big(k) })), ans: m, key: m }; }
    if (t === 'kword') { const w = pick(WORDS), c = shuffle([w, ...shuffle(WORDS.filter(x => x !== w)).slice(0, 2)]); return { say: 'これは なにかな？', sayAns: w[1], main: `<div class="pic1">${artSVG(w[0], 150)}</div>`, ch: c.map(x => ({ k: x[1], html: `<span class="word">${x[1]}</span>` })), ans: w[1], key: w[0] }; }
    if (t === 'kfirst') { const L = WORDS.filter(FIRST_OK), w = pick(L), m = w[1][0], c = shuffle([m, ...shuffle(HIRA.filter(x => x !== m)).slice(0, 2)]); return { say: `${w[1]}。はじめの おとは どれ？`, sayAns: m, main: `<div class="pic1">${artSVG(w[0], 150)}</div>`, ch: c.map(k => ({ k, html: big(k) })), ans: m, key: w[0] }; }
  }

  /* ---------- がめん ---------- */
  let Q = null, sec = location.hash.slice(1);
  function menu() {
    Q = null; const stk = S.kids.stk, card = t => `<div class="kcard"><div class="kic">${KT[t].ic}</div><b>${KT[t].n}</b>${stk[t] ? '<span class="stk">🏅</span>' : ''}
      <div class="kbtn"><button data-act="kstart" data-arg="${t}|p">れんしゅう</button><button class="tst" data-act="kstart" data-arg="${t}|t">🏆 テスト</button></div></div>`;
    const grp = (g, title) => `<h2 id="g-${g}">${title}</h2><div class="kgrid">${Object.keys(KT).filter(t => KT[t].g === g).map(card).join('')}</div>`;
    const n = Object.keys(KT).filter(t => stk[t]).length;
    $v().innerHTML = `<div class="card khello">${charSVG(S.equip, 'happy', 'sway')}<div><b>いっしょに やってみよう！</b><small>🏆テストに ごうかく すると 🏅シール。ぜんぶ あつめると とくべつな ぼうし！（${n} / ${Object.keys(KT).length}）</small></div></div>
      ${grp('kazu', '🔢 かず')}${grp('hira', 'あ ひらがな')}
      <h2>🌀 あそび</h2><div class="kgrid"><div class="kcard"><div class="kic">🌀</div><b>めいろ</b><small>${S.kids.maze ? `${S.kids.maze}かい ゴール` : ''}</small><div class="kbtn"><button data-act="kmaze">あそぶ</button></div></div></div>
      <div class="kfoot"><button data-act="kvoice">${S.settings.kidsVoice === false ? '🔇 よみあげ オフ' : '🔊 よみあげ オン'}</button></div>`;
    if (sec) { const e = document.getElementById('g-' + sec); if (e) setTimeout(() => e.scrollIntoView({ block: 'start' }), 50); sec = ''; }
  }
  function start(t, mode) {
    Q = { t, mode, n: mode === 't' ? 8 : 5, i: 0, ok: 0, earned: 0, cur: null, tries: 0, lock: false };
    next();
  }
  function next() {
    const q = makeQ(Q.t); q.iid = LH.newInstance(); LH.begin(q.iid); Q.cur = q; Q.tries = 0; Q.lock = false; draw(); setTimeout(() => say(q.say), 250);
  }
  function draw(msg) {
    const q = Q.cur;
    $v().innerHTML = `<div class="qtop"><button data-act="kquit">← もどる</button><span>${Q.mode === 't' ? '🏆 ' : ''}${KT[Q.t].n}</span><span>${Q.i + 1} / ${Q.n}</span></div>
      <div class="card kq" data-act="ksay">${q.main}</div><div class="kmsg">${msg || '&nbsp;'}</div>
      <div class="kch ${q.wide ? 'wide' : ''}">${q.ch.map(c => `<button class="${Q.lock && c.k === q.ans ? 'ok' : ''}" data-act="kpick" data-arg="${c.k}">${c.html}</button>`).join('')}</div>`;
  }
  function lhRec(q, pick, ok) {
    try { LH.recordAttempt({ questionInstanceId: q.iid, questionKey: `${KT[Q.t].sub}:${Q.t}:${q.key}`, subject: KT[Q.t].sub, topic: Q.t, skill: Q.t, difficulty: 0, mode: Q.mode === 't' ? 'test' : 'practice', questionText: q.say, correctAnswer: String(q.ans), userAnswer: String(pick), isCorrect: ok, attemptNumber: Q.tries + 1 }); } catch (e) { }
  }
  function pickA(k) {
    if (!Q || Q.lock) return; const q = Q.cur, ok = String(k) === String(q.ans);
    lhRec(q, k, ok);
    if (ok) {
      if (Q.tries === 0) Q.ok++;
      const pts = Q.mode === 'p' && Q.tries === 0 ? 1 : 0; if (pts) { S.points += pts; Q.earned += pts; save(); }
      sOk(); Q.lock = true; draw(`⭕ せいかい！${pts ? ' ⭐＋1' : ''}`); if (q.sayAns) say(q.sayAns); else say('せいかい！');
      setTimeout(() => { if (!Q) return; Q.i++; Q.i >= Q.n ? finish() : next(); }, 1300);
      return;
    }
    sNg(); Q.tries++;
    if (Q.mode === 't') { Q.lock = true; draw('❌ ざんねん'); setTimeout(() => { if (!Q) return; Q.i++; Q.i >= Q.n ? finish() : next(); }, 1300); return; }
    if (Q.tries >= 2) { Q.lock = true; draw('こたえは これ だよ'); if (q.sayAns) say(q.sayAns); setTimeout(() => { if (!Q) return; Q.i++; Q.i >= Q.n ? finish() : next(); }, 1800); return; }
    draw('もういちど やってみよう'); say('もういちど');
  }
  function finish() {
    const t = Q.t, test = Q.mode === 't', pass = test && Q.ok >= 6, first = pass && !S.kids.stk[t];
    let bonus = 0, hat = false;
    if (test) {
      dailyOf(S)[KT[t].sub]++;                       // きょうの もくひょう（かず＝さんすう・ひらがな＝こくご）
      if (pass) { bonus = first ? 10 : 3; S.kids.stk[t] = Date.now(); }
      if (Object.keys(KT).every(k => S.kids.stk[k]) && !S.owned.includes('h_kidhat')) { grantItem('h_kidhat'); hat = true; }
    }
    S.points += bonus; save(); (pass || !test) ? sBuy() : sNg();
    const ok = Q.ok, n = Q.n, earned = Q.earned + bonus; Q = null; menu();
    showPop(`${charSVG(hat ? { ...S.equip, hat: 'h_kidhat' } : S.equip, pass || !test ? 'happy' : 'oops', 'hop')}<h3>${test ? (pass ? 'ごうかく！' : 'おしい！') : 'できたね！'}</h3><div>${n}もん ちゅう ${ok}もん せいかい</div>
      ${first ? '<div class="stars">🏅 シールを もらったよ！</div>' : ''}${earned ? `<div class="stars">⭐＋${earned}</div>` : ''}${hat ? '<div class="stars">👒 ねんちょうさんの きいろい ぼうし を もらったよ！</div>' : ''}
      ${test && !pass ? '<div class="muted">6もん せいかいで ごうかく。れんしゅう して また ちょうせん しよう！</div>' : ''}<div class="btns"><button class="big" data-act="close">OK</button></div>`);
    say(test ? (pass ? 'ごうかく！ すごいね' : 'おしい！ また やってみよう') : 'よく できました');
  }

  /* ---------- めいろ（あなほり で つくる。おおきさ は クリア した かず で 4×4 → 6×6）---------- */
  let M = null;
  function mazeNew() {
    const w = Math.min(6, 4 + Math.floor((S.kids.maze || 0) / 3)), h = w, cells = [...Array(w * h)].map(() => ({ n: 0, e: 0, s: 0, w: 0, v: false }));
    const st = [[0, 0]]; cells[0].v = true;
    while (st.length) {
      const [x, y] = st[st.length - 1], nb = [[0, -1, 'n', 's'], [1, 0, 'e', 'w'], [0, 1, 's', 'n'], [-1, 0, 'w', 'e']].filter(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < w && Y < h && !cells[Y * w + X].v; });
      if (!nb.length) { st.pop(); continue; }
      const [dx, dy, a, b] = pick(nb), X = x + dx, Y = y + dy; cells[y * w + x][a] = 1; cells[Y * w + X][b] = 1; cells[Y * w + X].v = true; st.push([X, Y]);
    }
    M = { w, h, cells, x: 0, y: 0, goal: pick(FRUIT), steps: 0 }; mazeDraw(); say('モコを ゴールまで つれていってね');
  }
  function mazeDraw(done) {
    const { w, h, cells } = M, C = 60, W = w * C, H = h * C;
    let walls = ''; cells.forEach((c, i) => { const x = (i % w) * C, y = Math.floor(i / w) * C; if (!c.n) walls += `M${x} ${y}h${C}`; if (!c.w) walls += `M${x} ${y}v${C}`; if (!c.e) walls += `M${x + C} ${y}v${C}`; if (!c.s) walls += `M${x} ${y + C}h${C}`; });
    $v().innerHTML = `<div class="qtop"><button data-act="kquit">← もどる</button><span>🌀 めいろ</span><span>${M.w}×${M.h}</span></div>
      <div class="card maze"><svg viewBox="-6 -6 ${W + 12} ${H + 12}"><rect x="-6" y="-6" width="${W + 12}" height="${H + 12}" rx="10" fill="#f4fbe8"/>
      <g transform="translate(${W - C + 8} ${H - C + 8})">${artSVG(M.goal, C - 16).replace('<svg ', '<svg x="0" y="0" ')}</g>
      <path d="${walls}" stroke="#7a9b4f" stroke-width="6" stroke-linecap="round" fill="none"/>
      <g transform="translate(${M.x * C + 6} ${M.y * C + 2}) scale(${((C - 12) / 200).toFixed(3)})">${charInner(S.equip, done ? 'happy' : 'normal')}</g></svg></div>
      <div class="kmsg">${done ? '🎉 ゴール！' : 'やじるしで うごかそう'}</div>
      <div class="pad"><span></span><button data-act="kmv" data-arg="n">▲</button><span></span><button data-act="kmv" data-arg="w">◀</button><span></span><button data-act="kmv" data-arg="e">▶</button><span></span><button data-act="kmv" data-arg="s">▼</button><span></span></div>`;
  }
  function mazeMove(d) {
    if (!M || M.done) return; const c = M.cells[M.y * M.w + M.x]; if (!c[d]) { sNg(); return; }
    M.x += { e: 1, w: -1 }[d] || 0; M.y += { s: 1, n: -1 }[d] || 0; M.steps++; sTap();
    if (M.x === M.w - 1 && M.y === M.h - 1) {
      M.done = true; S.kids.maze = (S.kids.maze || 0) + 1; S.points += 1; save(); sBuy(); mazeDraw(true); say('ゴール！ すごいね');
      setTimeout(() => showPop(`${charSVG(S.equip, 'happy', 'hop')}<h3>ゴール！</h3><div class="stars">⭐＋1</div><div class="btns"><button class="big gray" data-act="kquit">おわる</button><button class="big" data-act="kmaze">つぎの めいろ</button></div>`), 600);
    } else mazeDraw();
  }

  Object.assign(ACT, {
    close: () => closePop(),   // ポップアップの OK・とじる（へやごとに つくる。2026-12：わすれていて けっかが きえなかった）
    kstart: a => { const [t, m] = a.split('|'); sTap(); start(t, m); },
    kpick: a => pickA(a),
    ksay: () => { if (Q && Q.cur) say(Q.cur.say); },
    kquit: () => { closePop(); if (typeof speechSynthesis !== 'undefined') try { speechSynthesis.cancel(); } catch (e) { } Q = null; M = null; menu(); },
    kmaze: () => { closePop(); sTap(); mazeNew(); },
    kmv: d => mazeMove(d),
    kvoice: () => { S.settings.kidsVoice = S.settings.kidsVoice === false; save(); sTap(); menu(); if (S.settings.kidsVoice) say('よみあげ オン'); },
  });
  document.addEventListener('keydown', e => { const d = { ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e' }[e.key]; if (d && M) { e.preventDefault(); mazeMove(d); } });
  window.__hajime = { KT, makeQ, start, pickA, get Q() { return Q; }, get M() { return M; }, mazeNew, mazeMove, WORDS };
  updPts(); ready.then(() => { updPts(); menu(); document.body.dataset.ready = '1'; });
})();
