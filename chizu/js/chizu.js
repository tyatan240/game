/* ちずの へや：にほん（ちほう・けんの なまえ・めいぶつ）と せかい（たいりく・くに・こっき・めいぶつ）の クイズ
   ほぞん：localStorage と IndexedDB（moko-chizu / kv）の「moko-chizu-v1」{ v:1, t, jp:{ けんid: いっかいで せいかいした かず }, w:{ くにid: かず }, plays }
   ⭐：いっかいで せいかい ＋1、ぜんもん せいかい ＋3（おうちの points）。学習きろく：subject 'shakai' */
(() => {
  'use strict';
  const KEY = 'moko-chizu-v1';
  const $id = id => document.getElementById(id);
  const svg = $id('map'), side = $id('side');
  const snd = f => { try { if (typeof f === 'function') f(); } catch (e) { } };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const toast = t => { const e = $id('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { e.hidden = true; }, 1600); };

  /* ---------- ほぞん ---------- */
  const defP = () => ({ v: 1, t: 0, jp: {}, w: {}, plays: 0 });
  function loadP() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') { const d = defP(); return { ...d, ...v, jp: { ...(v.jp || {}) }, w: { ...(v.w || {}) } }; } } catch (e) { }
    return defP();
  }
  const P = loadP();
  // IndexedDB（moko-chizu / kv）にも ほぞん。ひらいた とき あたらしい ほうを つかう
  const DBN = 'moko-chizu';
  let dbp = null;
  const idb = () => dbp || (dbp = new Promise((ok, ng) => { try { const q = indexedDB.open(DBN, 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error); } catch (e) { ng(e); } }));
  const idbPut = v => idb().then(db => { db.transaction('kv', 'readwrite').objectStore('kv').put(v, KEY); }).catch(() => { });
  const idbGet = () => Promise.race([idb().then(db => new Promise(ok => { const r = db.transaction('kv', 'readonly').objectStore('kv').get(KEY); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); })).catch(() => null), new Promise(ok => setTimeout(() => ok(null), 1500))]);
  const saveP = () => { P.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } idbPut(JSON.parse(JSON.stringify(P))); };
  idbGet().then(d => {
    if (!d || typeof d !== 'object' || (d.t || 0) <= (P.t || 0)) return;
    Object.assign(P, { ...d, jp: { ...(d.jp || {}) }, w: { ...(d.w || {}) } });
    try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { }
    if (!st.quiz && !st.look) home();
  });

  /* ---------- ⭐（おうちの points に たす）と 学習きろく ---------- */
  const addStars = n => { if (!n || typeof S === 'undefined') return; S.points += n; save(); const e = $id('pts'); if (e) e.textContent = S.points; };
  const TOPIC = { region: 'jp-region', good: 'jp-goods', cont: 'w-cont', flag: 'w-flag', wgood: 'w-goods' };
  const topicOf = q => TOPIC[q.t] || (st.world === 'jp' ? 'jp-pref' : 'w-country');
  const ansName = (q, k) => q.t === 'region' ? REGION[k].name + 'ちほう' : q.t === 'cont' ? CONT[k].name : (st.world === 'jp' ? PREF[k] : COUNTRY[k])?.name || k;
  function lhRec(q, k, ok) {
    try {
      if (typeof LH === 'undefined') return;
      const qt = { region: 'ひかっている ちほう', cont: 'ひかっている たいりく', name: st.world === 'jp' ? 'ひかっている けん' : 'ひかっている くに', find: `${ansName(q, q.id)}は どこ？（ちずを タップ）`, good: q.good && q.good.q, flag: 'この はたの くには？', wgood: (COUNTRY[q.id] || {}).q }[q.t];
      LH.recordAttempt({ questionInstanceId: q.iid, questionKey: `shakai:${topicOf(q)}:${q.t}:${q.id}`, subject: 'shakai', topic: topicOf(q), skill: topicOf(q) + '-' + q.t, difficulty: 0, mode: 'quiz',
        questionText: qt, correctAnswer: ansName(q, q.id), userAnswer: ansName(q, k), isCorrect: ok, attemptNumber: q.miss + 1, earnedStars: ok && !q.miss ? 1 : 0, params: { id: q.id, world: st.world } });
    } catch (e) { }
  }

  /* ---------- こえ ---------- */
  function say(t) {
    try {
      if ((typeof S !== 'undefined' && S.settings && S.settings.sound === false) || !('speechSynthesis' in window)) return;
      speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .95; speechSynthesis.speak(u);
    } catch (e) { }
  }

  /* ---------- ちず ---------- */
  const W = {
    jp: { map: MAP_JP, info: PREF, fillKey: 'jp' },
    w: { map: MAP_WORLD, info: COUNTRY, fillKey: 'w' },
  };
  const st = { world: 'jp', view: null, anim: 0, q: null, quiz: null };
  const feat = {};   // world → id → { el, o }
  const pad = (b, p) => [b[0] - p, b[1] - p, b[2] + p * 2, b[3] + p * 2];
  const union = boxes => { const x0 = Math.min(...boxes.map(b => b[0])), y0 = Math.min(...boxes.map(b => b[1])), x1 = Math.max(...boxes.map(b => b[0] + b[2])), y1 = Math.max(...boxes.map(b => b[1] + b[3])); return [x0, y0, x1 - x0, y1 - y0]; };
  const minSize = (b, m) => { let [x, y, w, h] = b; if (w < m) { x -= (m - w) / 2; w = m; } if (h < m) { y -= (m - h) / 2; h = m; } return [x, y, w, h]; };
  // せかいちずの いち（make-maps.py と おなじ けいさん）
  const my = lat => { lat = Math.max(-58, Math.min(82, lat)); return 1.25 * Math.log(Math.tan(Math.PI / 4 + .4 * lat * Math.PI / 180)); };
  const wx = lon => ((lon < -25 ? lon + 360 : lon) + 25) * 2.9, wy = lat => (my(84) - my(lat)) * 180 / Math.PI * 2.9;
  const contBox = c => { const x0 = wx(c.lon[0]), x1 = wx(c.lon[1]), y0 = wy(c.lat[0]), y1 = wy(c.lat[1]); return [x0, y0, x1 - x0, y1 - y0]; };
  const jpBox = ids => union(ids.filter(id => id !== 'JP-47' || ids.length === 1).map(id => feat.jp[id].o.box));
  const fullBox = () => { const b = W[st.world].map.box; return pad([b[0], b[1], b[2] - b[0], b[3] - b[1]], st.world === 'jp' ? 14 : 4); };

  function buildMap(world) {
    const M = W[world].map; feat[world] = {};
    let h = `<rect x="-2000" y="-2000" width="6000" height="6000" fill="#bfe0fa"/>`;
    if (world === 'jp') { const b = M.list.find(o => o.id === 'JP-47').box; h += `<rect class="frame" x="${b[0] - 14}" y="${b[1] - 14}" width="${b[2] + 28}" height="${b[3] + 28}" rx="8"/>`; }
    h += `<g id="lands">${M.list.map(o => `<path class="land" data-id="${o.id}" d="${o.d}"/>`).join('')}</g><g id="labels"></g>`;
    svg.innerHTML = h;
    for (const el of svg.querySelectorAll('path.land')) feat[world][el.dataset.id] = { el, o: M.list.find(o => o.id === el.dataset.id) };
    if (world === 'w') for (const f of Object.values(feat.w)) {   // いちばん おおきい しま（フランスの みなみアメリカの ぶぶん など を のぞく）
      let best = null;
      for (const sp of f.o.d.split('M').filter(Boolean)) {
        const n = sp.replace(/Z/g, '').split('L').map(q => q.trim().split(' ').map(Number));
        const xs = n.map(q => q[0]), ys = n.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
        if (!best || w * h > best[2] * best[3]) best = [x0, y0, w, h];
      }
      f.lb = best;
      // data の ラベル いちが この しまの なかなら それを つかう
      if (best && f.o.lx >= best[0] && f.o.lx <= best[0] + best[2] && f.o.ly >= best[1] && f.o.ly <= best[1] + best[3]) Object.assign(best, { inside: true, lx: f.o.lx, ly: f.o.ly });
    }
  }
  function setView(b, now) {
    const to = b.slice(), from = (st.view || to).slice(); cancelAnimationFrame(st.anim);
    const t0 = performance.now(), D = now ? 0 : 450;
    const step = t => {
      const k = D ? Math.min(1, (t - t0) / D) : 1, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      st.view = from.map((v, i) => v + (to[i] - v) * e); svg.setAttribute('viewBox', st.view.map(v => v.toFixed(1)).join(' '));
      if (k < 1) st.anim = requestAnimationFrame(step);
    };
    if (D) st.anim = requestAnimationFrame(step); else step(t0);
    st.target = to;
  }
  // ラベル：いまの みえかたに あわせた おおきさ
  function label(id, text, cls = '') {
    const f = feat[st.world][id]; if (!f) return;
    const v = st.target || st.view || fullBox(), fs = Math.min(Math.max(v[2], v[3]) / 30, 26);
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', f.o.lx); t.setAttribute('y', f.o.ly); t.setAttribute('font-size', fs.toFixed(1)); t.setAttribute('class', cls); t.style.strokeWidth = (fs / 5).toFixed(1) + 'px';
    t.textContent = text; t.dataset.id = id; $id('labels').appendChild(t); return t;
  }
  const clearLabels = () => { $id('labels').innerHTML = ''; };
  const nameOf = id => (st.world === 'jp' ? PREF[id] : COUNTRY[id])?.name;
  const filled = id => (P[W[st.world].fillKey][id] || 0) > 0;
  const colOf = id => st.world === 'jp' ? REGION[PREF[id].region].col : (CONT[(COUNTRY[id] || {}).cont] || {}).col;

  // いろぬり：ふだんは うめた ところだけ いろ
  function paint(opts = {}) {
    const { focus = null, region = null, cont = null } = opts;
    for (const [id, f] of Object.entries(feat[st.world])) {
      const el = f.el; el.setAttribute('class', 'land'); el.style.fill = '';
      const known = st.world === 'jp' || COUNTRY[id];
      if (region && PREF[id] && PREF[id].region === region) { el.classList.add('tg'); continue; }
      if (cont && f.o.c === cont) { el.classList.add('tg'); continue; }
      if (known && (filled(id) || (st.quiz && st.quiz.seen.includes(id)))) { el.style.fill = colOf(id); continue; }
      el.classList.add(focus && !focus.includes(id) ? 'dim' : (known ? 'base' : 'dim'));
    }
  }

  /* ---------- メニュー ---------- */
  const count = (ids, key) => ids.filter(id => (P[key][id] || 0) > 0).length;
  function home() {
    st.quiz = null; st.q = null; st.look = null; svg.classList.remove('pz'); $id('zoomBtns').hidden = true; $id('worldTabs').classList.remove('lock');
    for (const b of document.querySelectorAll('#worldTabs button')) b.classList.toggle('on', b.dataset.world === st.world);
    if (!feat[st.world] || svg.dataset.world !== st.world) { buildMap(st.world); svg.dataset.world = st.world; st.view = null; }
    paint(); clearLabels(); setView(fullBox(), !st.view);
    if (st.world === 'jp') {
      const n = count(PREFS.map(p => p.id), 'jp');
      side.innerHTML = `<h3>🗾 にほんの ちず</h3>
        <div class="prog">ぬった けん<div class="bar"><i style="width:${n / 47 * 100}%"></i></div>${n} / 47</div>
        <div class="menu">
          <button class="wide look" data-act="czLook" data-arg="all">📖 ちずを みる <small>なまえ・めいぶつ</small></button>
          <button class="wide" data-act="czStart" data-arg="region">🗺️ ちほうを おぼえよう <small>8もん</small></button>
          <div class="sub">けんの なまえ</div>
          ${JP_GROUPS.map(g => { const c = count(g.prefs, 'jp'); return `<button data-act="czStart" data-arg="${g.id}" class="${c === g.prefs.length ? 'done' : ''}">${g.name}<small>${c === g.prefs.length ? '⭐ ' : ''}${c} / ${g.prefs.length}</small></button>`; }).join('')}
          <div class="sub">チャレンジ</div>
          <button data-act="czStart" data-arg="goods">🍎 めいぶつ クイズ<small>10もん</small></button>
          <button data-act="czStart" data-arg="all">🏆 ぜんこく クイズ<small>10もん</small></button>
        </div>
        <p class="tip">けんを タップすると めいぶつや ゆうめいな ばしょが みられるよ</p>`;
    } else {
      const n = count(COUNTRIES.map(c => c.id), 'w');
      side.innerHTML = `<h3>🌏 せかいの ちず</h3>
        <div class="prog">ぬった くに<div class="bar"><i style="width:${n / COUNTRIES.length * 100}%"></i></div>${n} / ${COUNTRIES.length}</div>
        <div class="menu">
          <button class="wide look" data-act="czLook" data-arg="all">📖 ちずを みる <small>くにの なまえ・ゆうめいな もの</small></button>
          <button class="wide" data-act="czStart" data-arg="cont">🌏 たいりくを おぼえよう <small>6もん</small></button>
          <button data-act="czStart" data-arg="country">📍 くにの なまえ<small>10もん</small></button>
          <button data-act="czStart" data-arg="flag">🚩 こっき クイズ<small>10もん</small></button>
          <button data-act="czStart" data-arg="wgoods">🍕 めいぶつ クイズ<small>10もん</small></button>
          <button data-act="czStart" data-arg="wall">🏆 ぜんぶ まぜて<small>10もん</small></button>
        </div>
        <p class="tip">くにを タップすると なまえと ゆうめいな ものが みられるよ</p>`;
    }
  }

  /* ---------- ちずを みる（なまえ つき・クイズなし）---------- */
  const shortName = id => PREF[id].name.replace(/(けん|ふ|と)$/, '');
  function look(g) {
    snd(sTap); st.look = g;
    if (st.world === 'w') return lookW(g);
    const grp = JP_GROUPS.find(x => x.id === g);
    setView(grp ? minSize(pad(jpBox(grp.prefs), 22), 150) : fullBox());
    for (const [id, f] of Object.entries(feat.jp)) { f.el.setAttribute('class', 'land'); f.el.style.fill = REGION[PREF[id].region].col; }
    lookLabels(st.target);
    svg.classList.add('pz'); $id('zoomBtns').hidden = false;
    side.innerHTML = `<div class="qhead"><span>📖 ちずを みる</span><button data-act="czQuit">もどる</button></div>
      <p class="tip" style="margin:0 0 8px">けんを タップすると めいぶつや<br>ゆうめいな ばしょが みられるよ</p>
      <div class="menu">
        <button class="wide${g === 'all' ? '' : ' off'}" data-act="czLook" data-arg="all">🗾 ぜんこく</button>
        ${JP_GROUPS.map(x => `<button class="${x.id === g ? 'on' : ''}" data-act="czLook" data-arg="${x.id}">${x.name}</button>`).join('')}
      </div>
      <p class="tip">ゆび 2ほんで ひろげると おおきく なるよ（ゆび 1ぽんで うごかす）</p>
      <div class="legend">${REGIONS.map(r => `<span><i style="background:${r.col}"></i>${r.name}</span>`).join('')}</div>`;
  }
  // せかい：たいりくの いろ。かくだいすると くにの なまえ
  function lookW(g) {
    const c = CONT[g];
    setView(c ? pad(contBox(c), 6) : fullBox());
    for (const f of Object.values(feat.w)) { f.el.setAttribute('class', 'land'); f.el.style.fill = (CONT[f.o.c] || {}).col || '#d8dce0'; }
    lookLabels(st.target);
    svg.classList.add('pz'); $id('zoomBtns').hidden = false;
    side.innerHTML = `<div class="qhead"><span>📖 せかいの ちずを みる</span><button data-act="czQuit">もどる</button></div>
      <p class="tip" style="margin:0 0 8px">くにを タップすると なまえと<br>ゆうめいな ものが みられるよ</p>
      <div class="menu">
        <button class="wide${g === 'all' ? '' : ' off'}" data-act="czLook" data-arg="all">🌏 せかい ぜんぶ</button>
        ${CONTS.map(x => `<button class="${x.id === g ? 'on' : ''}" data-act="czLook" data-arg="${x.id}">${x.name}</button>`).join('')}
      </div>
      <p class="tip">ゆび 2ほんで ひろげると くにの なまえが でるよ（ゆび 1ぽんで うごかす）</p>
      <div class="legend">${CONTS.map(r => `<span><i style="background:${r.col}"></i>${r.name}</span>`).join('')}</div>`;
  }

  /* ---------- もんだいを つくる ---------- */
  const prefChoices = (id, pool, ng = []) => shuffle([id, ...pick(pool.filter(x => x !== id && !ng.includes(x)), 2)]);
  const isGroup = k => JP_GROUPS.some(g => g.id === k);   // g1〜g6（'goods' と まちがえない）
  function makeQuiz(kind) {
    const qs = [];
    if (kind === 'region') {
      for (const r of shuffle(REGIONS)) qs.push({ t: 'region', id: r.id, choices: shuffle([r.id, ...pick(REGIONS.filter(x => x.id !== r.id).map(x => x.id), 2)]) });
    } else if (isGroup(kind)) {
      const g = JP_GROUPS.find(x => x.id === kind);
      shuffle(g.prefs).forEach((id, i) => qs.push({ t: i % 2 ? 'find' : 'name', id, pool: g.prefs, view: g.prefs, choices: prefChoices(id, g.prefs) }));
    } else if (kind === 'goods') {
      for (const g of pick(JP_GOODS, 10)) qs.push({ t: 'good', id: g.at, good: g, choices: prefChoices(g.at, PREFS.map(p => p.id), g.ng) });
    } else if (kind === 'all') {
      for (const id of pick(PREFS.map(p => p.id), 10)) { const rg = PREFS.filter(p => p.region === PREF[id].region).map(p => p.id); qs.push({ t: 'name', id, view: rg, choices: prefChoices(id, rg.length >= 3 ? rg : PREFS.map(p => p.id)) }); }
    } else if (kind === 'cont') {
      for (const c of shuffle(CONTS)) qs.push({ t: 'cont', id: c.id, choices: shuffle([c.id, ...pick(CONTS.filter(x => x.id !== c.id).map(x => x.id), 2)]) });
    } else {
      const ids = COUNTRIES.map(c => c.id), types = { country: ['name', 'find'], flag: ['flag'], wgoods: ['wgood'], wall: ['name', 'flag', 'wgood', 'find'] }[kind];
      pick(ids, 10).forEach((id, i) => qs.push({ t: kind === 'wall' ? types[Math.random() * 4 | 0] : types[i % types.length], id, choices: prefChoices(id, ids) }));
    }
    return { kind, qs, i: 0, first: 0, got: [], seen: [] };
  }

  /* ---------- クイズ ---------- */
  function start(kind) {
    snd(sTap); st.quiz = makeQuiz(kind); $id('worldTabs').classList.add('lock'); clearLabels();
    try { if (typeof LH !== 'undefined') LH.startSession({ subject: 'shakai', mode: 'quiz' }); } catch (e) { }
    show();
  }
  function qView(q) {
    if (st.world === 'jp') {
      if (q.t === 'region' || q.t === 'good') return fullBox();
      const ids = q.id === 'JP-47' ? ['JP-47'] : (q.view || [q.id]);
      return minSize(pad(jpBox(ids), 22), 150);
    }
    if (q.t === 'cont') return fullBox();
    const c = COUNTRY[q.id]; if (q.id === 'RUS') return fullBox();
    return pad(contBox(CONT[c.cont]), 6);
  }
  const optLabel = (q, k) => {
    if (q.t === 'region') return `${REGION[k].name}<small>${REGION[k].kanji}ちほう</small>`;
    if (q.t === 'cont') return CONT[k].name;
    if (st.world === 'jp') return `${PREF[k].name}<small>${PREF[k].kanji}</small>`;
    return `${COUNTRY[k].name}${COUNTRY[k].kanji ? `<small>${COUNTRY[k].kanji}</small>` : ''}`;
  };
  function show() {
    const Z = st.quiz, q = Z.qs[Z.i]; st.q = q; q.miss = 0; q.done = false;
    try { if (typeof LH !== 'undefined') { q.iid = LH.newInstance(); LH.begin(q.iid); } } catch (e) { }
    const keep = isGroup(Z.kind) || Z.kind === 'region' || Z.kind === 'cont';
    if (!keep) clearLabels();
    setView(qView(q));
    if (q.t === 'region') paint({ region: q.id });
    else if (q.t === 'cont') paint({ cont: q.id });
    else paint({ focus: q.pool || null });
    if (q.t === 'name') feat[st.world][q.id].el.setAttribute('class', 'land tg');
    let text = '', art = '';
    if (q.t === 'region') text = 'ひかっている ところは なにちほう？';
    else if (q.t === 'cont') text = 'ひかっている たいりくは どこ？';
    else if (q.t === 'name') text = st.world === 'jp' ? 'ひかっている けんは どこ？' : 'ひかっている くには どこ？';
    else if (q.t === 'find') text = `<b style="color:#e0507a">${nameOf(q.id)}</b>は どこ？<br><small style="font-size:14px;color:#8aa0b4">ちずを タップしてね</small>`;
    else if (q.t === 'good') { text = q.good.q; art = artSVG(q.good.art, 92); }
    else if (q.t === 'flag') { text = 'この はたの くには？'; art = flagSVG(q.id, 150); }
    else if (q.t === 'wgood') { const c = COUNTRY[q.id]; text = c.q; art = artSVG(c.art, 92); }
    side.innerHTML = `<div class="qhead"><span>もんだい ${Z.i + 1} / ${Z.qs.length}　⭕ ${Z.first}</span><button data-act="czQuit">やめる</button></div>
      ${art ? `<div class="qart">${art}</div>` : ''}<div class="qtext">${text}</div>
      ${q.t === 'find' ? '' : `<div class="choices">${q.choices.map(k => `<button data-act="czAns" data-arg="${k}">${optLabel(q, k)}</button>`).join('')}</div>`}
      <div class="fb" id="fb"></div><div id="nextBox"></div>`;
    if (q.t === 'find') say(nameOf(q.id) + 'は どこ？');
  }
  function answer(k, btn) {
    const Z = st.quiz, q = st.q; if (!q || q.done) return;
    if (k !== q.id) {
      lhRec(q, k, false); q.miss++; snd(sNg);
      if (btn) { btn.classList.add('ng'); btn.disabled = true; }
      const fb = $id('fb'); fb.className = 'fb';
      if (q.t === 'find') {
        const f = feat[st.world][k];
        if (f && (st.world === 'jp' || COUNTRY[k])) { f.el.classList.add('miss'); const t = label(k, nameOf(k), 'ng'); setTimeout(() => t && t.remove(), 1500); fb.textContent = `そこは ${nameOf(k)}。もういちど！`; }
        else fb.textContent = 'そこじゃ ないよ。もういちど！';
        if (q.miss >= 2) feat[st.world][q.id].el.setAttribute('class', 'land tg hint');
      } else fb.textContent = 'ちがうよ。もういちど！';
      return;
    }
    q.done = true; snd(sOk); Z.seen.push(q.id); lhRec(q, k, true);
    if (!q.miss) {
      Z.first++; addStars(1);
      if (q.t !== 'region' && q.t !== 'cont') { const key = W[st.world].fillKey; P[key][q.id] = (P[key][q.id] || 0) + 1; if (P[key][q.id] === 1) Z.got.push(q.id); saveP(); }
    }
    // こたえを みせる
    let name = '', kj = '';
    if (q.t === 'region') { name = REGION[q.id].name + 'ちほう'; kj = REGION[q.id].kanji + '地方'; for (const p of PREFS.filter(p => p.region === q.id)) feat.jp[p.id].el.style.fill = REGION[q.id].col; }
    else if (q.t === 'cont') { name = CONT[q.id].name; for (const f of Object.values(feat.w)) if (f.o.c === q.id) f.el.style.fill = CONT[q.id].col; }
    else { name = nameOf(q.id); kj = st.world === 'jp' ? PREF[q.id].kanji : COUNTRY[q.id].kanji; }
    if (q.t === 'region' || q.t === 'cont') { for (const f of Object.values(feat[st.world])) f.el.classList.remove('tg'); }
    else {
      paint({ focus: q.pool || null }); const el = feat[st.world][q.id].el; el.style.fill = colOf(q.id) || '#7fd6a0';
      // めいぶつ・こっきは こたえの ばしょへ ズーム
      if (q.t === 'good') setView(qView({ t: 'name', id: q.id, view: PREFS.filter(p => p.region === PREF[q.id].region).map(p => p.id) }));
      if (q.t === 'flag' || q.t === 'wgood') setView(qView({ t: 'name', id: q.id }));
      setTimeout(() => label(q.id, name), q.t === 'name' || q.t === 'find' ? 0 : 460);
    }
    if (btn) btn.classList.add('ok');
    for (const b of side.querySelectorAll('.choices button')) b.disabled = true;
    const fb = $id('fb'); fb.className = 'fb ok';
    fb.innerHTML = `${q.miss ? 'できたね！' : 'せいかい！ ⭐＋1'} ${name}${kj ? `<span class="kj">${kj}</span>` : ''}`;
    say(name);
    const last = Z.i >= Z.qs.length - 1;
    $id('nextBox').innerHTML = `<button class="big next" data-act="czNext">${last ? 'けっかを みる' : 'つぎへ ▶'}</button>`;
  }
  function next() {
    const Z = st.quiz; if (!Z) return; snd(sTap);
    if (Z.i < Z.qs.length - 1) { Z.i++; show(); return; }
    P.plays++; saveP(); st.quiz = null; st.q = null;   // おわり（つぎは メニューか もういちど）
    try { if (typeof LH !== 'undefined') LH.endSession(); } catch (e) { }
    const n = Z.qs.length, r = Z.first / n, stars = r === 1 ? 3 : r >= .6 ? 2 : 1, bonus = r === 1 ? 3 : 0;
    addStars(bonus);
    showPop(`<h3>${stars === 3 ? 'ぜんもん せいかい！' : 'よく がんばったね！'}</h3>
      <div class="res">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <p>${n}もんの うち ${Z.first}もん<br>いっかいで せいかい！</p>
      <p>⭐＋${Z.first + bonus}${bonus ? `（ぜんもん せいかい ボーナス ⭐＋${bonus}）` : ''}</p>
      ${Z.got.length ? `<p>あたらしく ぬった ${st.world === 'jp' ? 'けん' : 'くに'}：<b>${Z.got.length}</b></p>` : ''}
      <div class="btns"><button class="big gray" data-act="czMenu">メニュー</button><button class="big" data-act="czAgain" data-arg="${Z.kind}">もういちど</button></div>`);
  }

  /* ---------- ちずを みる：ゆびで かくだい・うごかす ---------- */
  // ちずの みえる はんいを がめんの よこ・たての わりあいに あわせる（ゆびの いちと ちずの いちを あわせやすく）
  const fitBox = b => { const r = svg.getBoundingClientRect(); if (!r.width || !r.height) return b; const a = r.width / r.height; let [x, y, w, h] = b; if (w / h < a) { const nw = h * a; x -= (nw - w) / 2; w = nw; } else { const nh = w / a; y -= (nh - h) / 2; h = nh; } return [x, y, w, h]; };
  function lookLabels(v) {
    clearLabels();
    const r = svg.getBoundingClientRect(), fb = fitBox(fullBox()), vb = fitBox(v), upp = vb[2] / (r.width || 1);   // 1px あたりの ちずの おおきさ
    const zoom = Math.min(1, vb[2] / fb[2]), px = 12 + 4 * (1 - zoom), fs = upp * px, full = zoom < .55;
    if (st.world === 'w') {   // くにの おおきさが がめんで なまえより おおきい ときだけ だす（かくだいすると ふえる）
      for (const [id, f] of Object.entries(feat.w)) {
        const nm = WORLD_NAME[id]; if (!nm) continue;
        const b = f.lb || f.o.box, wpx = b[2] / upp, hpx = b[3] / upp, tpx = nm.length * px * .95;
        if (wpx < tpx * .8 || hpx < px * 1.2) continue;
        const t = label(id, nm); t.setAttribute('x', (b[0] + b[2] / 2).toFixed(1)); t.setAttribute('y', (b[1] + b[3] / 2).toFixed(1));
        if (f.lb && f.lb.inside) { t.setAttribute('x', f.lb.lx.toFixed(1)); t.setAttribute('y', f.lb.ly.toFixed(1)); }
        t.setAttribute('font-size', fs.toFixed(2)); t.style.strokeWidth = (fs / 5).toFixed(2) + 'px';
      }
      return;
    }
    for (const p of PREFS) { const t = label(p.id, full || p.id === 'JP-01' ? p.name : shortName(p.id)); t.setAttribute('font-size', fs.toFixed(2)); t.style.strokeWidth = (fs / 5).toFixed(2) + 'px'; }
  }
  const ptrs = new Map(); let gest = null, lblRaf = 0;
  function applyView(v) {
    const fb = fitBox(fullBox()); let [x, y, w, h] = v;
    const nw = Math.min(fb[2] * 1.15, Math.max(fb[2] * .06, w));   // ちいさすぎ・おおきすぎ に しない
    x += (w - nw) / 2; y += (h - h * nw / w) / 2; h = h * nw / w; w = nw;
    const cx = Math.min(fb[0] + fb[2], Math.max(fb[0], x + w / 2)), cy = Math.min(fb[1] + fb[3], Math.max(fb[1], y + h / 2));
    st.view = st.target = [cx - w / 2, cy - h / 2, w, h]; cancelAnimationFrame(st.anim);
    svg.setAttribute('viewBox', st.view.map(n => n.toFixed(1)).join(' '));
    cancelAnimationFrame(lblRaf); lblRaf = requestAnimationFrame(() => lookLabels(st.view));
  }
  function gestStart() {
    const r = svg.getBoundingClientRect(), v = fitBox(st.view), pts = [...ptrs.values()];
    const m = pts.length > 1 ? [(pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2] : [pts[0].x, pts[0].y];
    gest = { r, v, m, d: pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0, P: [v[0] + (m[0] - r.left) * v[2] / r.width, v[1] + (m[1] - r.top) * v[3] / r.height] };
  }
  function zoomAt(f, cx, cy) {   // f > 1 で おおきく
    const r = svg.getBoundingClientRect(), v = fitBox(st.view), P = [v[0] + (cx - r.left) * v[2] / r.width, v[1] + (cy - r.top) * v[3] / r.height];
    const w = v[2] / f, h = v[3] / f; applyView([P[0] - (cx - r.left) * w / r.width, P[1] - (cy - r.top) * h / r.height, w, h]);
  }
  svg.addEventListener('pointerdown', e => {
    if (!st.look) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); st.moved = ptrs.size > 1 ? true : false; gestStart();
  });
  window.addEventListener('pointermove', e => {
    if (!st.look || !ptrs.has(e.pointerId) || !gest) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...ptrs.values()], { r, v } = gest;
    if (pts.length > 1) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1, m = [(pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2];
      const w = v[2] * gest.d / d, h = v[3] * gest.d / d;
      applyView([gest.P[0] - (m[0] - r.left) * w / r.width, gest.P[1] - (m[1] - r.top) * h / r.height, w, h]); st.moved = true;
    } else {
      const dx = pts[0].x - gest.m[0], dy = pts[0].y - gest.m[1];
      if (!st.moved && Math.hypot(dx, dy) < 8) return;
      st.moved = true; applyView([v[0] - dx * v[2] / r.width, v[1] - dy * v[3] / r.height, v[2], v[3]]);
    }
  });
  const ptrEnd = e => { if (!ptrs.delete(e.pointerId)) return; if (ptrs.size) gestStart(); else gest = null; };
  window.addEventListener('pointerup', ptrEnd); window.addEventListener('pointercancel', ptrEnd);
  svg.addEventListener('wheel', e => { if (!st.look) return; e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
  $id('zoomBtns').addEventListener('click', e => {
    const b = e.target.closest('[data-z]'); if (!b || !st.look) return; snd(sTap);
    const r = svg.getBoundingClientRect(); zoomAt(b.dataset.z === 'in' ? 1.5 : 1 / 1.5, r.left + r.width / 2, r.top + r.height / 2);
  });

  /* ---------- ちずを タップ ---------- */
  svg.addEventListener('click', e => {
    if (st.moved) { st.moved = false; return; }   // うごかした あとは タップに しない
    const p = e.target.closest('path.land'); if (!p) return;
    const id = p.dataset.id;
    if (st.q && st.q.t === 'find' && !st.q.done) return answer(id, null);
    if (st.quiz) return;
    infoPop(id);
  });
  function infoPop(id) {
    if (st.world === 'jp') {
      const p = PREF[id], r = REGION[p.region], items = PREF_INFO[id] || [];
      snd(sTap); say(p.name);
      const sec = (k, title) => { const a = items.filter(x => x[2] === k); return a.length ? `<div class="isec">${title}</div><div class="goods${a.length > 2 ? ' many' : ''}">${a.map(([art, nm]) => `<div>${artSVG(art, 72)}<span>${nm}</span></div>`).join('')}</div>` : ''; };
      showPop(`<div class="info"><div class="nm">${p.name}</div><div class="kj">${p.kanji}</div>
        <span class="rg" style="background:${r.col}">${r.name}ちほう</span>
        ${sec('g', '🍎 めいぶつ')}${sec('p', '📍 ゆうめいな ばしょ')}${sec('o', '🎎 まつり・いきもの・ひと')}
        <p class="muted">${filled(id) ? '✅ クイズで ぬったよ' : 'クイズで せいかいすると いろが つくよ'}</p></div>
        <div class="btns"><button class="big gray" data-act="czSay" data-arg="${id}">🔊</button><button class="big" data-act="close">とじる</button></div>`);
    } else {
      const nm = WORLD_NAME[id]; if (!nm) return;
      const c = COUNTRY[id], cont = CONT[(feat.w[id] && feat.w[id].o.c) || (c && c.cont)], items = [...(c ? [[c.art, c.good]] : []), ...(WORLD_INFO[id] || [])];
      snd(sTap); say(nm);
      showPop(`<div class="info">${FLAG[id] ? flagSVG(id, 120) : ''}<div class="nm">${nm}</div>${c && c.kanji ? `<div class="kj">${c.kanji}</div>` : ''}
        ${cont ? `<span class="rg" style="background:${cont.col}">${cont.name}</span>` : ''}
        ${items.length ? `<div class="isec">⭐ ゆうめいな もの</div><div class="goods${items.length > 2 ? ' many' : ''}">${items.map(([art, t]) => `<div>${artSVG(art, 72)}<span>${t}</span></div>`).join('')}</div>` : ''}
        ${c ? `<p class="muted">${filled(id) ? '✅ クイズで ぬったよ' : 'クイズで せいかいすると いろが つくよ'}</p>` : ''}</div>
        <div class="btns"><button class="big gray" data-act="czSay" data-arg="${id}">🔊</button><button class="big" data-act="close">とじる</button></div>`);
    }
  }

  /* ---------- ボタン ---------- */
  Object.assign(ACT, {
    close: () => closePop(),
    czStart: k => start(k),
    czLook: g => look(g),
    czAns: (k, b) => answer(k, b),
    czNext: () => next(),
    czQuit: () => { snd(sTap); try { if (st.quiz && typeof LH !== 'undefined') LH.endSession(); } catch (e) { } home(); },
    czMenu: () => { closePop(); home(); },
    czAgain: k => { closePop(); start(k); },
    czSay: id => say(nameOf(id) || WORLD_NAME[id]),
  });
  $id('worldTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-world]'); if (!b || st.quiz || b.dataset.world === st.world) return;
    snd(sTap); st.world = b.dataset.world; home();
  });
  window.addEventListener('resize', () => { if (st.target) setView(st.target, true); if (st.look) lookLabels(st.view); });

  if (/[?&#]w(orld)?=w\b/.test(location.href)) st.world = 'w';
  if (typeof S !== 'undefined' && $id('pts')) $id('pts').textContent = S.points;
  home();
  window.__cz = { st, P, feat, answer: k => answer(k, side.querySelector(`.choices [data-arg="${k}"]`)), start, home };
  document.body.dataset.ready = '1';
})();
