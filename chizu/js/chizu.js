/* ちずの へや：にほん（ちほう・けんの なまえ・めいぶつ）と せかい（たいりく・くに・こっき・めいぶつ）の クイズ
   ほぞん：localStorage と IndexedDB（moko-chizu / kv）の「moko-chizu-v1」{ v:1, t, jp:{ けんid: いっかいで せいかいした かず }, w:{ くにid: かず }, plays }
   ⭐：いっかいで せいかい ＋1、ぜんもん せいかい ＋3（おうちの points）。学習きろく：subject 'shakai' */
(() => {
  'use strict';
  const KEY = PKEY('moko-chizu-v1');   // こどもごと（2人目は @p2。docs/kids-profiles-spec.md）
  const $id = id => document.getElementById(id);
  const svg = $id('map'), side = $id('side');
  // ちきゅうぎ（globe.js）：せかい の「ちずを みる」で つかう
  let globe = null;
  // いろ は ひらいた ちず の path の class（tg＝ひかる・hint・miss・dim・base）と いろ を そのまま つかう
  const gMix = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
  const gColor = (id, c, t) => {
    const f = feat[st.world] && feat[st.world][id];
    if (!f) return c === 'an' ? '#f4f8fb' : st.look && CONT[c] ? CONT[c].col : '#dfe6ec';   // ちきゅうぎ だけ の くに（なんきょく・ちいさな くに）
    const k = f.el.classList;
    if (k.contains('tg')) return gMix('#ff6b9a', '#ffc4d8', (Math.sin(t / (k.contains('hint') ? 110 : 330)) + 1) / 2);
    if (k.contains('miss')) return '#b8c0c8'; if (k.contains('dim')) return '#dfe6ec'; if (k.contains('base')) return '#f6f0e2';
    return f.el.style.fill || '#d8dce0';
  };
  const gObj = () => globe || (globe = window.CzGlobe ? CzGlobe($id('globe'), { color: gColor, name: id => st.world === 'w' ? WORLD_NAME[id] || '' : PREF[id] ? shortName(id) : '', onTap: id => tapLand(id), labels: () => !st.quiz, live: () => !!st.quiz || !!svg.querySelector('path.tg') }) : null);
  // ちきゅうぎ だけ の くに の なまえ（タップ で なまえ が でる）
  if (typeof MAP_EXTRA !== 'undefined') for (const o of MAP_EXTRA) if (!WORLD_NAME[o.id]) WORLD_NAME[o.id] = o.n;
  function gOff() { if (globe) globe.hide(); document.body.classList.remove('globe'); gBtn(); }
  // ちきゅうぎ を つかう とき：せかい の「ちずを みる」と クイズ・テスト（すごろく・であう は ひらいた ちず）
  // にほん・せかい の「ちずを みる」と クイズ・テスト で つかう（すごろく・であう・すむ ところ えらび は ひらいた ちず）
  const gCan = () => !st.trip && !st.meet && !st.pickHome && !!window.CzGlobe;
  const gWant = () => st.globe && (st.look || st.quiz) && gCan();
  function gSync() { const g = gWant() && gObj(); if (g) { g.mode = st.world; g.show(); document.body.classList.add('globe'); g.redraw(); } else if (globe && globe.on) { globe.hide(); document.body.classList.remove('globe'); } gBtn(); }
  // がめん が かわった とき（すごろく・であう など）も ボタン と ちきゅうぎ を あわせる
  setInterval(() => { const b = $id('globeBtn'), on = !!(globe && globe.on); if (b && (b.hidden !== !gCan() || gWant() !== on)) gSync(); }, 300);
  function gBtn() { const b = $id('globeBtn'); if (!b) return; b.hidden = !gCan(); b.innerHTML = st.globe && (st.look || st.quiz) ? '🗺️<small>ひらいた ちず</small>' : '🌍<small>ちきゅうぎ で みる</small>'; }
  const snd = f => { try { if (typeof f === 'function') f(); } catch (e) { } };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const toast = t => { const e = $id('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { e.hidden = true; }, 1600); };

  /* ---------- ほぞん ---------- */
  // learn：くにごとの おぼえ レベル { くにid:{ name|place|flag:{lv,ok,day} } }、steps：{ s1:{passed,best,at} }、stamps：ごうかくした ステップ
  // home：すんでいる ところ（けん JP-xx か くに。はじめは しが）、trip：とちゅうの すごろく、trips：かち・まけ、souv：おみやげ（id）、robo：ド・ロボーの つよさ、wlv：せかいの チャレンジの むずかしさ（easy／hard）
  const defP = () => ({ v: 1, t: 0, jp: {}, w: {}, plays: 0, learn: {}, steps: {}, stamps: [], home: 'JP-25', trip: null, trips: { n: 0, win: 0, lose: 0 }, souv: [], robo: 'normal', wlv: 'easy' });
  const normP = v => ({ ...defP(), ...v, jp: { ...(v.jp || {}) }, w: { ...(v.w || {}) }, learn: { ...(v.learn || {}) }, steps: { ...(v.steps || {}) }, stamps: Array.isArray(v.stamps) ? v.stamps.slice() : [], home: typeof v.home === 'string' ? v.home : 'JP-25', trips: { n: 0, win: 0, lose: 0, ...(v.trips || {}) }, souv: Array.isArray(v.souv) ? v.souv.slice() : [], trip: v.trip && typeof v.trip === 'object' && Array.isArray(v.trip.pts) ? v.trip : null });
  function loadP() {
    try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') return normP(v); } catch (e) { }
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
    Object.assign(P, normP(d));
    try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { }
    if (!st.quiz && !st.look && !st.meet && !st.trip) home();
  });

  /* ---------- ⭐（おうちの points に たす）と 学習きろく ---------- */
  const goalDone = () => { try { if (typeof dailyAdd === 'function') dailyAdd('chizu'); } catch (e) { } };   // きょうの もくひょう
  const addStars = n => { if (!n || typeof S === 'undefined') return; S.points += n; save(); const e = $id('pts'); if (e) e.textContent = S.points; };
  const TOPIC = { region: 'jp-region', good: 'jp-goods', cont: 'w-cont', flag: 'w-flag', wgood: 'w-goods' };
  const topicOf = q => q.ctm ? q.tid : q.trip ? (/^JP-/.test(q.id) ? 'j' : 'w') + '-trip' : q.learn ? (/^JP-/.test(q.id) ? 'j' : 'w') + (q.test ? '-learn-test' : '-learn') : TOPIC[q.t] || (st.world === 'jp' ? 'jp-pref' : 'w-country');
  const ansName = (q, k) => q.t === 'region' ? REGION[k].name + 'ちほう' : q.t === 'cont' ? CONT[k].name : (st.world === 'jp' ? PREF[k] : ctry(k))?.name || k;
  function lhRec(q, k, ok) {
    try {
      if (typeof LH === 'undefined') return;
      const qt = { region: 'ひかっている ちほう', cont: 'ひかっている たいりく', name: st.world === 'jp' ? 'ひかっている けん' : 'ひかっている くに', find: `${ansName(q, q.id)}は どこ？（ちずを タップ）`, good: q.good && q.good.q, flag: 'この はたの くには？', wgood: (q.good || COUNTRY[q.id] || {}).q, flagpick: `${ansName(q, q.id)}の こっきは どれ？`, flagfind: 'この はたの くには どこ？（ちずを タップ）', goodpick: `${ansName(q, q.id)}の ゆうめいな ものは どれ？`, goodfind: q.good && `「${q.good.name}」は どこ？（ちずを タップ）` }[q.t];
      LH.recordAttempt({ questionInstanceId: q.iid, questionKey: `shakai:${topicOf(q)}:${q.t}:${q.id}`, subject: 'shakai', topic: topicOf(q), skill: q.sk ? q.sk.join('+') : topicOf(q) + '-' + q.t, difficulty: q.lvl || 0, mode: q.ctm ? q.ctm : q.trip ? 'adventure' : q.learn ? (q.test ? 'test' : 'practice') : 'quiz',
        questionText: qt, correctAnswer: ansName(q, q.id), userAnswer: ansName(q, k), isCorrect: ok, attemptNumber: q.miss + 1, earnedStars: q.ctm ? (q.es || 0) : ok && !q.miss ? 1 : 0, params: { id: q.id, world: st.world } });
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
  // せかいの チャレンジの むずかしさ（P.wlv）：easy＝おもな 23かこく（COUNTRIES）・hard＝なまえの でる くに ぜんぶ（なんきょくは くに では ないので ださない）
  const hardW = () => P.wlv === 'hard';
  const XPOS = {}; if (typeof MAP_EXTRA !== 'undefined') for (const o of MAP_EXTRA) XPOS[o.id] = o;   // ひらいた ちずに かたちが ない ちいさな くに
  const CT_X = {}, WC = () => window.WORLD_CONT2 || {};
  // おもな くに いがいも おなじ かたちで つかう { id, name, kanji, cont }
  const ctry = id => COUNTRY[id] || CT_X[id] || (WORLD_NAME[id] ? (CT_X[id] = { id, name: WORLD_NAME[id], kanji: '', cont: (MAP_WORLD.list.find(o => o.id === id) || XPOS[id] || {}).c || WC()[id] }) : undefined);
  const hardIds = () => Object.keys(WORLD_NAME).filter(id => WORLD_NAME[id] && id !== 'ATA' && CONT[ctry(id).cont] && placeItems(id).length);
  const st = { world: 'jp', view: null, anim: 0, q: null, quiz: null, meet: null, lblT: [] };
  const feat = {};   // world → id → { el, o }
  const pad = (b, p) => [b[0] - p, b[1] - p, b[2] + p * 2, b[3] + p * 2];
  const union = boxes => { const x0 = Math.min(...boxes.map(b => b[0])), y0 = Math.min(...boxes.map(b => b[1])), x1 = Math.max(...boxes.map(b => b[0] + b[2])), y1 = Math.max(...boxes.map(b => b[1] + b[3])); return [x0, y0, x1 - x0, y1 - y0]; };
  const minSize = (b, m) => { let [x, y, w, h] = b; if (w < m) { x -= (m - w) / 2; w = m; } if (h < m) { y -= (m - h) / 2; h = m; } return [x, y, w, h]; };
  // せかいちずの いち（make-maps.py と おなじ けいさん）
  const my = lat => { lat = Math.max(-58, Math.min(82, lat)); return 1.25 * Math.log(Math.tan(Math.PI / 4 + .4 * lat * Math.PI / 180)); };
  const wx = lon => ((lon < -25 ? lon + 360 : lon) + 25) * 2.9, wy = lat => (my(84) - my(lat)) * 180 / Math.PI * 2.9;
  const contBox = c => { const x0 = wx(c.lon[0]), x1 = wx(c.lon[1]), y0 = wy(c.lat[0]), y1 = wy(c.lat[1]); return [x0, y0, x1 - x0, y1 - y0]; };
  const jpBox = ids => union(ids.map(id => feat.jp[id].o.box));
  const fullBox = () => { const b = W[st.world].map.box; return pad([b[0], b[1], b[2] - b[0], b[3] - b[1]], st.world === 'jp' ? 14 : 4); };

  function buildMap(world) {
    const M = W[world].map; feat[world] = {};
    let h = `<rect x="-2000" y="-2000" width="6000" height="6000" fill="#bfe0fa"/>`;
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
    if (globe && globe.on && !st.look) globe.focusBox(to);
  }
  // ラベル：いまの みえかたに あわせた おおきさ
  function label(id, text, cls = '') {
    let f = feat[st.world][id];
    if (!f && st.world === 'w' && XPOS[id]) {   // ちいさな くに：まるい しるしを つけて なまえ
      const x = wx(XPOS[id].lab[0]), y = wy(XPOS[id].lab[1]), r = (st.target || fullBox())[2] / 60, c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      for (const [k, v] of Object.entries({ cx: x, cy: y, r, fill: colOf(id) || '#7fd6a0', stroke: '#ff6b9a', 'stroke-width': r / 3 })) c.setAttribute(k, v);
      $id('labels').appendChild(c); f = { o: { lx: x, ly: y + r * 3.4 } };
    }
    if (!f) return;
    const v = st.target || st.view || fullBox(), fs = Math.min(Math.max(v[2], v[3]) / 30, 26);
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', f.o.lx); t.setAttribute('y', f.o.ly); t.setAttribute('font-size', fs.toFixed(1)); t.setAttribute('class', cls); t.style.strokeWidth = (fs / 5).toFixed(1) + 'px';
    t.textContent = text; t.dataset.id = id; $id('labels').appendChild(t); return t;
  }
  const later = (f, ms) => { const t = setTimeout(() => { st.lblT = st.lblT.filter(x => x !== t); f(); }, ms); st.lblT.push(t); };   // あとから だす ラベル（がめんを かえたら けす）
  const clearLabels = () => { for (const t of st.lblT) clearTimeout(t); st.lblT = []; st.lab = false; cancelAnimationFrame(lblRaf); $id('labels').innerHTML = ''; };
  let lblRaf = 0;
  const nameOf = id => (st.world === 'jp' ? PREF[id] : ctry(id))?.name;
  const filled = id => (P[W[st.world].fillKey][id] || 0) > 0;
  const colOf = id => st.world === 'jp' ? REGION[PREF[id].region].col : (CONT[(ctry(id) || {}).cont] || {}).col;

  // いろぬり：ふだんは うめた ところだけ いろ
  function paint(opts = {}) {
    const { focus = null, region = null, cont = null } = opts;
    for (const [id, f] of Object.entries(feat[st.world])) {
      const el = f.el; el.setAttribute('class', 'land'); el.style.fill = '';
      const known = st.world === 'jp' || COUNTRY[id] || (WORLD_NAME[id] && (filled(id) || (st.quiz ? st.quiz.hard : hardW())));
      if (region && PREF[id] && PREF[id].region === region) { el.classList.add('tg'); continue; }
      if (cont && f.o.c === cont) { el.classList.add('tg'); continue; }
      if (known && (filled(id) || (st.quiz && st.quiz.seen.includes(id)))) { el.style.fill = colOf(id); continue; }
      el.classList.add(focus && !focus.includes(id) ? 'dim' : (known ? 'base' : 'dim'));
    }
  }

  /* ---------- メニュー ---------- */
  const count = (ids, key) => ids.filter(id => (P[key][id] || 0) > 0).length;
  const navOn = v => { for (const b of document.querySelectorAll('#cnav button')) b.classList.toggle('on', b.dataset.arg === v); };
  function home() {
    navOn('study');
    if (st.gPrev != null) { st.globe = st.gPrev; st.gPrev = null; }   // 「ちずを みる」タブで だした ちきゅうぎ は クイズに もちこさない
    st.quiz = null; st.q = null; st.look = null; gOff(); st.meet = null; st.trip = null; st.pickHome = false; svg.classList.add('pz'); $id('zoomBtns').hidden = false; $id('worldTabs').classList.remove('lock');
    for (const b of document.querySelectorAll('#worldTabs button')) b.classList.toggle('on', b.dataset.world === st.world);
    gBtn();
    if (!feat[st.world] || svg.dataset.world !== st.world) { buildMap(st.world); svg.dataset.world = st.world; st.view = null; }
    paint(); clearLabels(); setView(fullBox(), !st.view);
    if (st.world === 'jp') {
      const n = count(PREFS.map(p => p.id), 'jp');
      side.innerHTML = `<h3>🗾 にほんの ちず</h3>
        <div class="prog">ぬった けん<div class="bar"><i style="width:${n / 47 * 100}%"></i></div>${n} / 47</div>
        <div class="menu">
          <button class="wide trip" data-act="czTrip">🎲 りょこう すごろく <small>ド・ロボーと きょうそう</small></button>
          <button class="wide learn" data-act="czLearn">📚 けんを おぼえよう <small>${JSTEPS.filter(x => P.steps[x.id] && P.steps[x.id].passed).length} / ${JSTEPS.length} ステップ</small></button>
          <button class="wide look" data-act="czLook" data-arg="all">📖 ちずを みる <small>なまえ・めいぶつ</small></button>
          <button class="wide pass" data-act="czPass">🛂 パスポート <small>おぼえた けん・スタンプ</small></button>
          <button class="wide ctest" data-act="czTests">🏆 テスト <small>ばしょ・めいぶつ（れんしゅう も）</small></button>
          <div class="sub">チャレンジ</div>
          <button class="wide" data-act="czStart" data-arg="region">🗺️ ちほうを おぼえよう <small>8もん</small></button>
          <div class="sub">けんの なまえ</div>
          ${JP_GROUPS.map(g => { const c = count(g.prefs, 'jp'); return `<button data-act="czStart" data-arg="${g.id}" class="${c === g.prefs.length ? 'done' : ''}">${g.name}<small>${c === g.prefs.length ? '⭐ ' : ''}${c} / ${g.prefs.length}</small></button>`; }).join('')}
          <div class="sub">チャレンジ</div>
          <button data-act="czStart" data-arg="goods">🍎 めいぶつ クイズ<small>10もん</small></button>
          <button data-act="czStart" data-arg="all">🗾 ぜんこく クイズ<small>10もん</small></button>
        </div>
        <p class="tip">けんを タップすると めいぶつや ゆうめいな ばしょが みられるよ</p>`;
    } else {
      const hd = hardW(), wl = hd ? hardIds() : COUNTRIES.map(c => c.id), n = count(wl, 'w');
      side.innerHTML = `<h3>🌏 せかいの ちず</h3>
        <div class="prog">ぬった くに<div class="bar"><i style="width:${n / wl.length * 100}%"></i></div>${n} / ${wl.length}</div>
        <div class="menu">
          <button class="wide trip" data-act="czTrip">🎲 りょこう すごろく <small>ド・ロボーと きょうそう</small></button>
          <button class="wide learn" data-act="czLearn">📚 くにを おぼえよう <small>${STEPS.filter(x => P.steps[x.id] && P.steps[x.id].passed).length} / ${STEPS.length} ステップ</small></button>
          <button class="wide look" data-act="czLook" data-arg="all">📖 ちずを みる <small>くにの なまえ・ゆうめいな もの</small></button>
          <button class="wide pass" data-act="czPass">🛂 パスポート <small>おぼえた くに・スタンプ</small></button>
          <button class="wide ctest" data-act="czTests">🏆 テスト <small>ばしょ・こっき・めいぶつ（れんしゅう も）</small></button>
          <div class="sub">チャレンジ</div>
          <button class="wide" data-act="czStart" data-arg="cont">🌏 たいりくを おぼえよう <small>6もん</small></button>
          <div class="lvsel" role="group" aria-label="むずかしさ"><button class="${hd ? '' : 'on'}" data-act="czWlv" data-arg="easy">🌱 かんたん<small>おもな ${COUNTRIES.length}かこく</small></button><button class="${hd ? 'on' : ''}" data-act="czWlv" data-arg="hard">🔥 むずかしい<small>せかい ぜんぶ</small></button></div>
          <button data-act="czStart" data-arg="country">📍 くにの なまえ<small>10もん</small></button>
          <button data-act="czStart" data-arg="flag">🚩 こっき クイズ<small>10もん</small></button>
          <button data-act="czStart" data-arg="wgoods">🍕 めいぶつ クイズ<small>10もん</small></button>
          <button data-act="czStart" data-arg="wall">🌈 ぜんぶ まぜて<small>10もん</small></button>
        </div>
        <p class="tip">くにを タップすると なまえと ゆうめいな ものが みられるよ</p>`;
    }
    lookLabels(st.target); st.lab = true;   // メニューの ちず にも なまえ（パネルが できて ちずの おおきさが きまって から）
  }

  /* ---------- ちずを みる（なまえ つき・クイズなし）---------- */
  // したの タブ「ちずを みる」：にほん は ひらいた ちず、せかい は ちきゅうぎ で
  function openLook() { home(); st.gPrev = !!st.globe; st.globe = st.world === 'w' && !!gObj(); look('all'); }
  const shortName = id => PREF[id].name.replace(/(けん|ふ|と)$/, '');
  function look(g) {
    snd(sTap); st.look = g; navOn('look');
    if (st.world === 'w') return lookW(g);
    const grp = JP_GROUPS.find(x => x.id === g);
    setView(grp ? minSize(pad(jpBox(grp.prefs), 22), 150) : fullBox());
    gSync(); if (globe && globe.on) globe.focusBox(st.target);
    for (const [id, f] of Object.entries(feat.jp)) { f.el.setAttribute('class', 'land'); f.el.style.fill = REGION[PREF[id].region].col; }
    svg.classList.add('pz'); $id('zoomBtns').hidden = false;
    side.innerHTML = `<div class="qhead"><span>📖 ちずを みる</span><button data-act="czQuit">もどる</button></div>
      <p class="tip" style="margin:0 0 8px">けんを タップすると めいぶつや<br>ゆうめいな ばしょが みられるよ</p>
      <div class="menu">
        <button class="wide${g === 'all' ? '' : ' off'}" data-act="czLook" data-arg="all">🗾 ぜんこく</button>
        ${JP_GROUPS.map(x => `<button class="${x.id === g ? 'on' : ''}" data-act="czLook" data-arg="${x.id}">${x.name}</button>`).join('')}
      </div>
      <p class="tip">ゆび 2ほんで ひろげると おおきく なるよ（ゆび 1ぽんで うごかす）</p>
      <div class="legend">${REGIONS.map(r => `<span><i style="background:${r.col}"></i>${r.name}</span>`).join('')}</div>`;
    lookLabels(st.target);
  }
  // せかい：たいりくの いろ。かくだいすると くにの なまえ
  function lookW(g) {
    const c = CONT[g];
    setView(c ? pad(contBox(c), 6) : fullBox());
    gSync(); const gl = globe && globe.on ? globe : null;
    if (gl) gl.focus(c ? (c.lon[0] + c.lon[1]) / 2 : 135, c ? (c.lat[0] + c.lat[1]) / 2 : 25, c ? 1.5 : 1);
    for (const f of Object.values(feat.w)) { f.el.setAttribute('class', 'land'); f.el.style.fill = (CONT[f.o.c] || {}).col || '#d8dce0'; }
    svg.classList.add('pz'); $id('zoomBtns').hidden = false;
    side.innerHTML = `<div class="qhead"><span>📖 せかいの ちずを みる</span><button data-act="czQuit">もどる</button></div>
      <p class="tip" style="margin:0 0 8px">くにを タップすると なまえと<br>ゆうめいな ものが みられるよ</p>
      <div class="menu">
        <button class="wide${g === 'all' ? '' : ' off'}" data-act="czLook" data-arg="all">🌏 せかい ぜんぶ</button>
        ${CONTS.map(x => `<button class="${x.id === g ? 'on' : ''}" data-act="czLook" data-arg="${x.id}">${x.name}</button>`).join('')}
      </div>
      <p class="tip">${gl ? 'ゆび 1ぽんで くるくる まわる よ。ゆび 2ほんで ひろげると くにの なまえが ふえるよ' : 'ゆび 2ほんで ひろげると くにの なまえが ふえるよ（ゆび 1ぽんで うごかす）'}</p>
      <div class="legend">${CONTS.map(r => `<span><i style="background:${r.col}"></i>${r.name}</span>`).join('')}</div>`;
    lookLabels(st.target);
  }

  /* ---------- もんだいを つくる ---------- */
  const prefChoices = (id, pool, ng = []) => shuffle([id, ...pick(pool.filter(x => x !== id && !ng.includes(x)), 2)]);
  const isGroup = k => JP_GROUPS.some(g => g.id === k);   // g1〜g6（'goods' と まちがえない）
  // むずかしい：せかいの くに ぜんぶ から（ばしょの もんだいは ひらいた ちずに かたちの ある くに。タップは ゆびで おせる おおきさの くに）
  function hardQs(kind, types) {
    const all = hardIds(), land = all.filter(id => feat.w[id]);
    const big = land.filter(id => { const b = feat.w[id].lb, v = contBox(CONT[ctry(id).cont]); return b && Math.min(b[2], b[3]) >= Math.max(v[2], v[3]) * .035; });
    const used = new Set(), one = l => { const id = pick(l.filter(x => !used.has(x)), 1)[0]; used.add(id); return id; };
    return Array.from({ length: 10 }, (_, i) => {
      const t = kind === 'wall' ? types[Math.random() * types.length | 0] : types[i % types.length];
      const pool = { name: land, find: big, wgood: all, flag: all.filter(x => FLAG[x]) }[t], id = one(pool), q = { t, id, lvl: 2 };
      if (t === 'flag') { q.choices = prefChoices(id, pool.filter(x => !flagSim(x, id))); return q; }   // そっくりな はた（モナコと インドネシア など）は いっしょに ださない
      if (t !== 'wgood') { q.choices = prefChoices(id, pool); return q; }
      // なまえで こたえが わかる もの（「カメルーンさん」など）は さける。おなじ ものが ある くには せんたくしに ださない
      const l = placeItems(id), c3 = nameOf(id).slice(0, 3), ok = l.filter(x => !x[1].includes(c3)), it = pick(ok.length ? ok : l, 1)[0];
      q.good = { art: it[0], name: it[1], q: `「${it[1]}」で ゆうめいな くには？` };
      q.choices = prefChoices(id, all.filter(x => !sameItem(x, id)));
      return q;
    });
  }
  function makeQuiz(kind) {
    if (/^[LT]:/.test(kind)) return makeLearn(kind);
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
      if (hardW()) return { kind, qs: hardQs(kind, types), i: 0, first: 0, got: [], seen: [], hard: true };
      pick(ids, 10).forEach((id, i) => qs.push({ t: kind === 'wall' ? types[Math.random() * 4 | 0] : types[i % types.length], id, choices: prefChoices(id, ids) }));
    }
    return { kind, qs, i: 0, first: 0, got: [], seen: [] };
  }

  /* ---------- クイズ ---------- */
  function start(kind) {
    snd(sTap); st.quiz = makeQuiz(kind); $id('worldTabs').classList.add('lock'); clearLabels();
    try { if (typeof LH !== 'undefined') LH.startSession({ subject: 'shakai', mode: /^T:/.test(kind) ? 'test' : /^L:/.test(kind) ? 'practice' : 'quiz' }); } catch (e) { }
    show();
  }
  function qView(q) {
    if (q.full) return fullBox();   // テスト：こたえの たいりくを みせない（ゆびや ＋で ひろげて こたえる）
    if (st.world === 'jp') {
      if (q.t === 'region' || q.t === 'good') return fullBox();
      const ids = q.id === 'JP-47' ? ['JP-47'] : (q.view || [q.id]);
      return minSize(pad(jpBox(ids), 22), 150);
    }
    if (q.t === 'cont') return fullBox();
    const c = ctry(q.id); if (q.id === 'RUS') return fullBox();
    if (st.quiz && st.quiz.hard && (q.t === 'wgood' || q.t === 'flag')) return fullBox();   // こたえる まえに ばしょを おしえない
    if (st.quiz && st.quiz.hard && q.t !== 'find') {   // むずかしい：その くにの まわりを おおきく（ちいさい くにも みえる ように）
      const f = feat.w[q.id], b = f ? f.lb : [wx(XPOS[q.id].lab[0]), wy(XPOS[q.id].lab[1]), 0, 0];
      return minSize(pad(b.slice(0, 4), Math.max(b[2], b[3]) * .4), 110);
    }
    return pad(contBox(CONT[c.cont]), 6);
  }
  const optLabel = (q, k) => {
    if (q.t === 'flagpick') return flagSVG(k, 96);
    if (q.t === 'goodpick') return `<span class="gp">${artSVG(q.items[k][0], 72)}<small>${q.items[k][1]}</small></span>`;
    if (q.t === 'region') return `${REGION[k].name}<small>${REGION[k].kanji}ちほう</small>`;
    if (q.t === 'cont') return CONT[k].name;
    if (st.world === 'jp') return `${PREF[k].name}<small>${PREF[k].kanji}</small>`;
    return `${ctry(k).name}${ctry(k).kanji ? `<small>${ctry(k).kanji}</small>` : ''}`;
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
    if (q.t === 'name' || q.t === 'goodpick' || q.t === 'flagpick') feat[st.world][q.id].el.setAttribute('class', 'land tg');   // えらぶ もんだいは ばしょも みせる
    gSync(); if (globe && globe.on) globe.focusBox(qView(q));
    let text = '', art = '';
    if (q.t === 'region') text = 'ひかっている ところは なにちほう？';
    else if (q.t === 'cont') text = 'ひかっている たいりくは どこ？';
    else if (q.t === 'name') text = st.world === 'jp' ? 'ひかっている けんは どこ？' : 'ひかっている くには どこ？';
    else if (q.t === 'find') text = `<b style="color:#e0507a">${nameOf(q.id)}</b>は どこ？<br><small style="font-size:14px;color:#8aa0b4">ちずを タップしてね</small>`;
    else if (q.t === 'good') { text = q.good.q; art = artSVG(q.good.art, 92); }
    else if (q.t === 'flag') { text = 'この はたの くには？'; art = flagSVG(q.id, 150); }
    else if (q.t === 'wgood') { const c = q.good || COUNTRY[q.id]; text = c.q; art = artSVG(c.art, 92); }
    else if (q.t === 'flagpick') text = `<b style="color:#e0507a">${nameOf(q.id)}</b>の こっきは どれ？ <button class="sayb" data-act="czSay" data-arg="${q.id}">🔊</button>`;
    else if (q.t === 'goodpick') text = `<b style="color:#e0507a">${nameOf(q.id)}</b>の ゆうめいな ものは どれ？ <button class="sayb" data-act="czSay" data-arg="${q.id}">🔊</button>`;
    else if (q.t === 'goodfind') { text = `「${q.good.name}」で ゆうめいなのは どこ？<br><small style="font-size:14px;color:#8aa0b4">ちずを タップしてね</small>`; art = artSVG(q.good.art, 92); }
    else if (q.t === 'flagfind') { text = 'この はたの くには どこ？<br><small style="font-size:14px;color:#8aa0b4">ちずを タップしてね</small>'; art = flagSVG(q.id, 150); }
    const tap = q.t === 'find' || q.t === 'flagfind' || q.t === 'goodfind';
    const T = Z.ct;
    side.innerHTML = `${T ? `<div class="qhead"><span>${T.prac ? '✏️ れんしゅう' : TLV[T.lv].medal + ' テスト'} ${Z.i + 1} / ${T.n}　⭕ ${T.ok}</span><button data-act="czQuit">やめる</button></div><div class="cttime"><i id="ctbar" style="width:${ctLeft(T) * 100}%"></i></div>`
      : `<div class="qhead"><span>${q.test ? 'テスト ' : ''}もんだい ${Z.i + 1} / ${Z.qs.length}　⭕ ${Z.first}</span><button data-act="czQuit">やめる</button></div>`}
      ${art ? `<div class="qart">${art}</div>` : ''}<div class="qtext">${text}</div>
      ${tap ? '' : `<div class="choices${q.t === 'flagpick' || q.t === 'goodpick' ? ' flags' : ''}"${q.t === 'flagpick' || q.t === 'goodpick' ? ` style="grid-template-columns:repeat(${q.choices.length},minmax(0,1fr))"` : ''}>${q.choices.map(k => `<button data-act="czAns" data-arg="${k}">${optLabel(q, k)}</button>`).join('')}</div>`}
      <div class="fb" id="fb"></div><div id="nextBox"></div>`;
    if (q.t === 'find') say(nameOf(q.id) + 'は どこ？');
    if (q.t === 'flagpick') say(nameOf(q.id) + 'の こっきは どれ？');
    if (q.t === 'goodpick') say(nameOf(q.id) + 'の ゆうめいな ものは どれ？');
  }
  function answer(k, btn) {
    const Z = st.quiz, q = st.q; if (!q || q.done) return;
    if (Z.ct) return ctAnswer(k, btn);
    if (k !== q.id) {
      lhRec(q, k, false); q.miss++; snd(sNg);
      if (btn) { btn.classList.add('ng'); btn.disabled = true; }
      const fb = $id('fb'); fb.className = 'fb';
      if (q.t === 'find' || q.t === 'flagfind' || q.t === 'goodfind') {
        const f = feat[st.world][k];
        if (f && (st.world === 'jp' || COUNTRY[k] || (Z.hard && WORLD_NAME[k]))) { f.el.classList.add('miss'); const t = label(k, nameOf(k), 'ng'); setTimeout(() => t && t.remove(), 1500); fb.textContent = `そこは ${nameOf(k)}。もういちど！`; }
        else fb.textContent = 'そこじゃ ないよ。もういちど！';
        if (q.miss >= 2) feat[st.world][q.id].el.setAttribute('class', 'land tg hint');
      } else fb.textContent = 'ちがうよ。もういちど！';
      return;
    }
    q.done = true; snd(sOk); Z.seen.push(q.id); lhRec(q, k, true);
    if (!q.miss) {
      Z.first++; addStars(1);
      if (q.learn) { for (const sk of q.sk) gotLv(q.id, sk, Z); saveP(); }
      else if (q.t !== 'region' && q.t !== 'cont') { const key = W[st.world].fillKey; P[key][q.id] = (P[key][q.id] || 0) + 1; if (P[key][q.id] === 1) Z.got.push(q.id); saveP(); }
    }
    // こたえを みせる
    let name = '', kj = '';
    if (q.t === 'region') { name = REGION[q.id].name + 'ちほう'; kj = REGION[q.id].kanji + '地方'; for (const p of PREFS.filter(p => p.region === q.id)) feat.jp[p.id].el.style.fill = REGION[q.id].col; }
    else if (q.t === 'cont') { name = CONT[q.id].name; for (const f of Object.values(feat.w)) if (f.o.c === q.id) f.el.style.fill = CONT[q.id].col; }
    else { name = nameOf(q.id); kj = st.world === 'jp' ? PREF[q.id].kanji : ctry(q.id).kanji; }
    if (q.t === 'region' || q.t === 'cont') { for (const f of Object.values(feat[st.world])) f.el.classList.remove('tg'); }
    else {
      paint({ focus: q.pool || null }); const ft = feat[st.world][q.id]; if (ft) ft.el.style.fill = colOf(q.id) || '#7fd6a0';
      // めいぶつ・こっきは こたえの ばしょへ ズーム
      if (q.t === 'good') setView(qView({ t: 'name', id: q.id, view: PREFS.filter(p => p.region === PREF[q.id].region).map(p => p.id) }));
      if (q.t === 'flag' || q.t === 'wgood') setView(qView({ t: 'name', id: q.id }));
      if (q.t === 'flagpick' || q.t === 'goodpick') setView(qView({ t: 'name', id: q.id, view: q.view }));
      later(() => label(q.id, name), q.t === 'name' || q.t === 'find' || q.t === 'flagfind' || q.t === 'goodfind' ? 0 : 460);
    }
    if (btn) btn.classList.add('ok');
    for (const b of side.querySelectorAll('.choices button')) b.disabled = true;
    const fb = $id('fb'); fb.className = 'fb ok';
    fb.innerHTML = `${q.miss ? 'できたね！' : 'せいかい！ ⭐＋1'} ${name}${kj ? `<span class="kj">${kj}</span>` : ''}`;
    say(name);
    const last = Z.i >= Z.qs.length - 1;
    $id('nextBox').innerHTML = `<button class="big next" data-act="czNext">${last ? 'けっかを みる' : 'つぎへ ▶'}</button>${Z.hard && q.good && descOf(q.good.name) ? `<div class="idesc">${descOf(q.good.name)}</div>` : ''}`;
  }
  function next() {
    const Z = st.quiz; if (!Z) return; snd(sTap);
    if (Z.i < Z.qs.length - 1) { Z.i++; show(); return; }
    if (Z.onDone) { st.quiz = null; st.q = null; return Z.onDone(Z.first > 0); }   // すごろくの クイズ
    P.plays++; saveP(); st.quiz = null; st.q = null;   // おわり（つぎは メニューか もういちど）
    try { if (typeof LH !== 'undefined') LH.endSession(); } catch (e) { }
    goalDone();
    if (Z.step != null) return learnEnd(Z);
    const n = Z.qs.length, r = Z.first / n, stars = r === 1 ? 3 : r >= .6 ? 2 : 1, bonus = r === 1 ? 3 : 0;
    addStars(bonus);
    showPop(`<h3>${stars === 3 ? 'ぜんもん せいかい！' : 'よく がんばったね！'}</h3>
      <div class="res">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <p>${n}もんの うち ${Z.first}もん<br>いっかいで せいかい！</p>
      <p>⭐＋${Z.first + bonus}${bonus ? `（ぜんもん せいかい ボーナス ⭐＋${bonus}）` : ''}</p>
      ${Z.got.length ? `<p>あたらしく ぬった ${st.world === 'jp' ? 'けん' : 'くに'}：<b>${Z.got.length}</b></p>` : ''}
      <div class="btns"><button class="big gray" data-act="czMenu">メニュー</button><button class="big" data-act="czAgain" data-arg="${Z.kind}">もういちど</button></div>`);
  }

  /* ---------- 🏆テスト（さんすう・こくご・えいご と おなじ ルール。core の CZTYPES・ctReadyPop・ctListCard・ctFinish）---------- */
  // ちずの テスト：ばしょ（jplace）・めいぶつ（jgoods）。いっかいで こたえる（まちがえたら こたえを みせて つぎへ）。じかん せいげん あり
  const ctTypes = () => (typeof CZTYPES === 'undefined' ? [] : CZTYPES.filter(t => t.world === st.world));
  const ctLeft = T => Math.max(0, 1 - (performance.now() - T.t0) / (T.limit * 1000));
  function testMenu(focus, quiet) {
    if (!quiet) snd(sTap); navOn('tests'); st.quiz = null; st.q = null; st.look = null; gOff(); clearLabels(); $id('worldTabs').classList.remove('lock'); document.body.classList.remove('intest');
    paint(); setView(fullBox());
    side.innerHTML = `<div class="qhead"><span>🏆 ${st.world === 'jp' ? 'にほんの' : 'せかいの'} テスト</span><button data-act="czMenu">もどる</button></div>
      <p class="tip" style="margin:0 0 6px">✏️ れんしゅうで ⭐を ためて、🏆 テストに ごうかくすると とくべつな アイテムが もらえるよ</p>
      <div class="cttests">${ctTypes().map(t => `<div id="ct-${t.id}">${ctListCard(t)}</div>`).join('') || '<p class="tip">じゅんびちゅう</p>'}</div>`;
    side.scrollTop = 0;
    if (focus) { const e = $id('ct-' + focus); if (e) e.scrollIntoView({ block: 'start' }); }
  }
  // もんだいを つくる（lv：0〜2）
  function makeCT(tid, lv) {
    if (tid[0] === 'w') return makeCTW(tid, lv);
    const n = TLV[lv].n, ids = PREFS.map(p => p.id), qs = [];
    const rg = id => PREFS.filter(p => p.region === PREF[id].region).map(p => p.id);
    pick(ids, n).forEach((id, i) => {
      const r = rg(id), nc = lv === 2 && tid === 'jgoods' ? 4 : 3;
      if (tid === 'jplace') {
        const t = lv === 0 ? 'name' : lv === 1 ? (i % 2 ? 'find' : 'name') : 'find';
        qs.push({ t, id, view: r, choices: prefChoices(id, r.length >= 3 ? r : ids) });
        return;
      }
      const it = pick(uniqItems(id), 1)[0], ng = it && ARTN[it[0]] ? [...ARTN[it[0]]] : [];
      const t = lv === 0 ? 'good' : lv === 1 ? (i % 2 ? 'goodpick' : 'good') : (i % 2 ? 'goodpick' : 'goodfind');
      let pool = r.filter(x => x !== id && !ng.includes(x)); if (pool.length < nc - 1) pool = ids.filter(x => x !== id && !ng.includes(x));
      const q = { t, id, view: r, choices: shuffle([id, ...pick(pool, nc - 1)]) };
      if (t === 'good' || t === 'goodfind') q.good = { art: it[0], name: it[1], q: `「${it[1]}」で ゆうめいなのは どこの けん？` };
      if (t === 'goodpick') {
        q.items = { [id]: it };
        for (const k of q.choices) if (k !== id) q.items[k] = pick(uniqItems(k).filter(a => !ARTN[a[0]].has(id)), 1)[0] || pick(PREF_INFO[k].filter(a => !ARTN[a[0]].has(id)), 1)[0] || pick(PREF_INFO[k], 1)[0];
      }
      qs.push(q);
    });
    return qs;
  }
  // せかい：ばしょ（wplace）・こっき（wflag）・めいぶつ（wgoods）
  // おなじ ゆうめいな ものが ある くには いっしょに えらばせない（こたえが 2つに なる）
  const sameItem = (a, b) => placeItems(a).some(x => placeItems(b).some(y => x[0] === y[0] || x[1] === y[1]));
  function makeCTW(tid, lv) {
    const n = TLV[lv].n, ids = COUNTRIES.map(c => c.id), qs = [];
    pick(ids, n).forEach((id, i) => {
      const nc = lv === 2 && tid !== 'wplace' ? 4 : 3;
      const t = tid === 'wplace' ? (lv === 0 ? 'name' : lv === 1 ? (i % 2 ? 'find' : 'name') : 'find')
        : tid === 'wflag' ? (lv === 0 ? 'flag' : lv === 1 ? (i % 2 ? 'flagpick' : 'flag') : (i % 2 ? 'flagpick' : 'flagfind'))
        : (lv === 0 ? 'wgood' : lv === 1 ? (i % 2 ? 'goodpick' : 'good') : (i % 2 ? 'goodpick' : 'goodfind'));
      const q = { t, id, full: !['name', 'flagpick', 'goodpick'].includes(t), choices: shuffle([id, ...pick(ids.filter(x => x !== id && (tid !== 'wgoods' || !sameItem(x, id))), nc - 1)]) };
      if (t === 'good' || t === 'goodfind') { const l = placeItems(id), only = t === 'goodfind' ? l.filter(x => !Object.keys(WORLD_INFO).some(k => k !== id && placeItems(k).some(y => y[1] === x[1]))) : l, it = pick(only.length ? only : l, 1)[0]; q.good = { art: it[0], name: it[1], q: `「${it[1]}」で ゆうめいな くには？` }; }
      if (t === 'goodpick') { q.items = {}; for (const k of q.choices) q.items[k] = k === id ? pick(placeItems(k), 1)[0] : placeItems(k)[0]; }
      qs.push(q);
    });
    return qs;
  }
  function ctStart(key, prac) {
    const { tid, lv } = parseKey(key), L = TLV[lv];
    if (!CZTYPE[tid] || (!prac && !testUnlocked(key))) return;
    snd(sTap); clearLabels(); st.look = null; gOff();
    const T = { key, tid, lv, prac, ok: 0, miss: 0, i: 0, n: L.n, need: L.need, earned: 0, rep: repMark(tid), limit: testLimit(tid, lv), t0: performance.now() };
    save();
    const qs = makeCT(tid, lv); for (const q of qs) { q.ctm = prac ? 'testprac' : 'test'; q.tid = tid; q.lvl = lv + 1; }
    st.quiz = { kind: 'ct', qs, i: 0, first: 0, got: [], seen: [], ct: T };
    $id('worldTabs').classList.add('lock'); document.body.classList.add('intest');
    try { if (typeof LH !== 'undefined') LH.startSession({ subject: 'shakai', mode: q0mode(prac) }); } catch (e) { }
    T.tm = setInterval(() => {
      if (!st.quiz || st.quiz.ct !== T) return clearInterval(T.tm);
      const left = ctLeft(T), b = $id('ctbar');
      if (b) { b.style.width = left * 100 + '%'; b.classList.toggle('low', left < .25); }
      if (left <= 0) ctEnd(true);
    }, 200);
    show();
  }
  const q0mode = prac => prac ? 'testprac' : 'test';
  function ctAnswer(k, btn) {
    const Z = st.quiz, q = st.q, T = Z.ct; if (T.end) return;
    q.done = true; const ok = k === q.id; T.i++;
    if (ok) { T.ok++; snd(sOk); if (T.prac) { q.es = repPts(ctPracPts(T.tid), T.rep); T.earned += q.es; addStars(q.es); } }
    else {
      T.miss++; snd(sNg); if (btn) btn.classList.add('ng');
      const f = feat[st.world][k]; if (f && q.t.endsWith('find')) f.el.classList.add('miss');
    }
    lhRec(q, k, ok);
    // こたえを みせる
    paint({ focus: null }); const el = feat[st.world][q.id].el; el.style.fill = ok ? (colOf(q.id) || '#7fd6a0') : '#ffb3b3';
    const zoom = q.t === 'good' || q.t === 'flag' || q.t === 'wgood';
    if (zoom) setView(qView({ t: 'name', id: q.id, view: q.view }));
    later(() => label(q.id, nameOf(q.id)), zoom ? 460 : 0);
    for (const b of side.querySelectorAll('.choices button')) { b.disabled = true; if (b.dataset.arg === q.id) b.classList.add('ok'); }
    const fb = $id('fb'); fb.className = 'fb' + (ok ? ' ok' : '');
    fb.innerHTML = ok ? `せいかい！${T.prac ? ` ⭐＋${q.es}` : ''} ${nameOf(q.id)}` : `ざんねん… こたえは <b>${nameOf(q.id)}</b>`;
    const fail = !T.prac && T.miss > T.n - T.need;
    setTimeout(() => {
      if (st.quiz !== Z || T.end) return;
      if (fail || T.i >= T.n) return ctEnd(false);
      Z.i++; show();
    }, ok ? 900 : 1600);
  }
  function ctStop() {
    const Z = st.quiz; if (!Z || !Z.ct) return; Z.ct.end = true; clearInterval(Z.ct.tm);
    st.quiz = null; st.q = null; document.body.classList.remove('intest'); $id('worldTabs').classList.remove('lock');
    try { if (typeof LH !== 'undefined') LH.endSession(); } catch (e) { }
  }
  function ctEnd(timeout) {
    const Z = st.quiz; if (!Z || !Z.ct || Z.ct.end) return; const T = Z.ct;
    ctStop(); P.plays++; saveP();
    ctFinish(T, { goal: goalDone, types: ctTypes(), timeout });
    testMenu(T.tid, true);
    const e = $id('pts'); if (e && typeof S !== 'undefined') e.textContent = S.points;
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
    // おおきい けん から おく。かさなって よめない なまえは ださない（かくだいすると でる）
    const area = p => { const b = feat.jp[p.id].o.box; return b[2] * b[3]; }, ord = PREFS.slice().sort((a, b) => area(b) - area(a)), h = fs * 1.02;
    const lay = long => {
      const put = [], out = [];
      for (const p of ord) {
        const o = feat.jp[p.id].o, nm = long || p.id === 'JP-01' ? p.name : shortName(p.id), w = nm.length * fs * .96;
        for (const [dx, dy] of full ? [[0, 0], [0, -.9], [0, .9], [-1.6, 0], [1.6, 0]] : [[0, 0]]) {   // ちほうを みる とき は すこし ずらして でも だす
          const x = o.lx + dx * fs, y = o.ly + dy * fs, q = [x - w / 2, y - h / 2, w, h];
          if (put.some(z => q[0] < z[0] + z[2] && z[0] < q[0] + q[2] && q[1] < z[1] + z[3] && z[1] < q[1] + q[3])) continue;
          put.push(q); out.push([p.id, nm, x, y]); break;
        }
      }
      return out;
    };
    let L = lay(full);
    const inV = l => new Set(l.map(e => e[0])), miss = l => { const d = inV(l); return ord.filter(p => { const o = feat.jp[p.id].o; return !d.has(p.id) && o.lx > v[0] && o.lx < v[0] + v[2] && o.ly > v[1] && o.ly < v[1] + v[3]; }).length; };
    if (full && miss(L)) { const l2 = lay(false); if (miss(l2) < miss(L)) L = l2; }   // 「やまがたけん」が はいらない とき は みんな みじかい なまえ
    for (const [id, nm, x, y] of L) { const t = label(id, nm); t.setAttribute('x', x.toFixed(1)); t.setAttribute('y', y.toFixed(1)); t.setAttribute('font-size', fs.toFixed(2)); t.style.strokeWidth = (fs / 5).toFixed(2) + 'px'; }
  }
  const ptrs = new Map(); let gest = null;
  function applyView(v) {
    const fb = fitBox(fullBox()); let [x, y, w, h] = v;
    const nw = Math.min(fb[2] * 1.15, Math.max(fb[2] * .06, w));   // ちいさすぎ・おおきすぎ に しない
    x += (w - nw) / 2; y += (h - h * nw / w) / 2; h = h * nw / w; w = nw;
    const cx = Math.min(fb[0] + fb[2], Math.max(fb[0], x + w / 2)), cy = Math.min(fb[1] + fb[3], Math.max(fb[1], y + h / 2));
    st.view = st.target = [cx - w / 2, cy - h / 2, w, h]; cancelAnimationFrame(st.anim);
    svg.setAttribute('viewBox', st.view.map(n => n.toFixed(1)).join(' '));
    if (st.look || st.lab) { cancelAnimationFrame(lblRaf); lblRaf = requestAnimationFrame(() => { const l = st.lab; lookLabels(st.view); st.lab = l; }); }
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
  svg.addEventListener('pointerdown', e => {   // どの がめんでも ゆびで かくだい・うごかす
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); st.moved = ptrs.size > 1 ? true : false; gestStart();
  });
  window.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId) || !gest) return;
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
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY); }, { passive: false });
  $id('zoomBtns').addEventListener('click', e => {
    const b = e.target.closest('[data-z]'); if (!b) return; snd(sTap);
    if (globe && globe.on) { const G = globe.state; G.zoom = Math.max(0.8, Math.min(5, G.zoom * (b.dataset.z === 'in' ? 1.5 : 1 / 1.5))); return globe.redraw(); }
    const r = svg.getBoundingClientRect(); zoomAt(b.dataset.z === 'in' ? 1.5 : 1 / 1.5, r.left + r.width / 2, r.top + r.height / 2);
  });

  /* ---------- ちずを タップ ---------- */
  svg.addEventListener('click', e => {
    if (st.moved) { st.moved = false; return; }   // うごかした あとは タップに しない
    const p = e.target.closest('path.land'); if (!p) return;
    tapLand(p.dataset.id);
  });
  function tapLand(id) {
    if (st.q && (st.q.t === 'find' || st.q.t === 'flagfind' || st.q.t === 'goodfind') && !st.q.done) return answer(id, null);
    if (st.quiz) return;
    if (st.pickHome) return setHome(id);
    if (st.trip) return;
    infoPop(id);
  }
  // え を タップ → せつめい（desc.js）
  const itemCell = (art, nm, size, place) => `<div class="itm" data-act="czItem" data-arg="${encodeURIComponent([art, nm, place || ''].join('|'))}">${artSVG(art, size)}<span>${nm}</span></div>`;
  function itemPop(arg) {
    const [art, nm, place] = decodeURIComponent(arg).split('|'), d = descOf(nm), where = place ? placeName(place) : '';
    snd(sTap); say(`${nm}。${d}`);
    showPop(`<div class="info"><div class="qart">${artSVG(art, 140)}</div><div class="nm" style="font-size:24px">${nm}</div>${where ? `<span class="rg" style="background:#8ab0d0">${where}</span>` : ''}
      ${d ? `<p class="idesc">${d}</p>` : ''}</div>
      <div class="btns"><button class="big gray" data-act="czSayT" data-arg="${encodeURIComponent(nm + '。' + d)}">🔊</button>${place ? `<button class="big gray" data-act="czInfo" data-arg="${place}">もどる</button>` : ''}<button class="big" data-act="close">とじる</button></div>`);
  }
  function infoPop(id) {
    if (st.world === 'jp') {
      const p = PREF[id], r = REGION[p.region], items = PREF_INFO[id] || [];
      snd(sTap); say(p.name);
      const sec = (k, title) => { const a = items.filter(x => x[2] === k); return a.length ? `<div class="isec">${title}</div><div class="goods${a.length > 2 ? ' many' : ''}">${a.map(([art, nm]) => itemCell(art, nm, 72, id)).join('')}</div>` : ''; };
      showPop(`<div class="info"><div class="nm">${p.name}</div><div class="kj">${p.kanji}</div>
        <span class="rg" style="background:${r.col}">${r.name}ちほう</span>
        ${sec('g', '🍎 めいぶつ')}${sec('p', '📍 ゆうめいな ばしょ')}${sec('o', '🎎 まつり・いきもの・ひと')}
        <p class="muted">えを タップすると せつめいが でるよ<br>${filled(id) ? '✅ クイズで ぬったよ' : 'クイズで せいかいすると いろが つくよ'}</p></div>
        <div class="btns"><button class="big gray" data-act="czSay" data-arg="${id}">🔊</button><button class="big" data-act="close">とじる</button></div>`);
    } else {
      const nm = WORLD_NAME[id]; if (!nm) return;
      const c = COUNTRY[id], cont = CONT[(feat.w[id] && feat.w[id].o.c) || (c && c.cont)], items = [...(c ? [[c.art, c.good]] : []), ...(WORLD_INFO[id] || [])];
      snd(sTap); say(nm);
      showPop(`<div class="info">${FLAG[id] ? flagSVG(id, 120) : ''}<div class="nm">${nm}</div>${c && c.kanji ? `<div class="kj">${c.kanji}</div>` : ''}
        ${cont ? `<span class="rg" style="background:${cont.col}">${cont.name}</span>` : ''}
        ${items.length ? `<div class="isec">⭐ ゆうめいな もの</div><div class="goods${items.length > 2 ? ' many' : ''}">${items.map(([art, t]) => itemCell(art, t, 72, id)).join('')}</div>` : ''}
        ${c ? `<p class="muted">${filled(id) ? '✅ クイズで ぬったよ' : 'クイズで せいかいすると いろが つくよ'}</p>` : ''}</div>
        <div class="btns"><button class="big gray" data-act="czSay" data-arg="${id}">🔊</button><button class="big" data-act="close">とじる</button></div>`);
    }
  }

  /* ---------- くに・けんを まなぶ（ステップ・であう・れんしゅう・テスト・パスポート）docs/chizu-learn-spec.md ---------- */
  // せかいは なまえ・ばしょ・こっき、にほんは なまえ・ばしょ・めいぶつ
  const isJ = () => st.world === 'jp';
  const LST = () => isJ() ? JSTEPS : STEPS;
  const SKS = () => isJ() ? ['name', 'place', 'good'] : ['name', 'place', 'flag'];
  const SKI = { name: '🗣️', place: '📍', flag: '🚩', good: '🍎' };
  const QSK = { wgood: ['name'], flag: ['flag', 'name'], flagpick: ['flag', 'name'], name: ['place', 'name'], find: ['place', 'name'], flagfind: ['flag', 'place'], good: ['good', 'name'], goodpick: ['good', 'name'], goodfind: ['good', 'place'] };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const lvOf = (id, sk) => ((P.learn[id] || {})[sk] || {}).lv || 0;
  const skOf = id => /^JP-/.test(id) ? ['name', 'place', 'good'] : ['name', 'place', 'flag'];
  const minLv = id => Math.min(...skOf(id).map(sk => lvOf(id, sk)));
  const recOf = (id, sk) => { const c = P.learn[id] || (P.learn[id] = {}); return c[sk] || (c[sk] = { lv: 0, ok: 0, day: '' }); };
  const metLv = id => { for (const sk of skOf(id)) { const r = recOf(id, sk); if (r.lv < 1) r.lv = 1; } };
  // いっかいで せいかい：まだなら「できた」(2)。ちがう 日に もういちど できたら「おぼえた」(3)
  function gotLv(id, sk, Z) {
    const r = recOf(id, sk), d = today(); r.ok++;
    if (r.lv < 2) r.lv = 2; else if (r.day && r.day !== d) r.lv = 3;
    r.day = d;
    const key = /^JP-/.test(id) ? 'jp' : 'w';
    if (skOf(id).every(k => lvOf(id, k) >= 2) && !(P[key][id] > 0)) { P[key][id] = 1; if (Z) Z.got.push(id); }   // 3つ とも できたら ちずに いろ
  }
  const isAdmin = () => { try { return typeof ADMIN === 'function' && ADMIN(); } catch (e) { return false; } };
  const passed = i => !!(P.steps[LST()[i].id] && P.steps[LST()[i].id].passed);
  const unlocked = i => i === 0 || passed(i - 1) || isAdmin();
  const marks = id => skOf(id).map(sk => `<i class="mk l${lvOf(id, sk)}">${SKI[sk]}</i>`).join('');
  // けんの かたち（こっきの かわり。150×100 の なかに）
  const shapeIn = id => { const o = MAP_JP.list.find(x => x.id === id), b = pad(o.box, Math.max(o.box[2], o.box[3]) * .08); return `<rect width="150" height="100" rx="6" fill="#eaf5ff"/><svg x="4" y="4" width="142" height="92" viewBox="${b.map(v => v.toFixed(1)).join(' ')}"><path d="${o.d}" fill="${REGION[PREF[id].region].col}" stroke="#5a7a9a" stroke-width="${(Math.max(b[2], b[3]) / 60).toFixed(2)}" stroke-linejoin="round"/></svg>`; };
  const badgeIn = id => /^JP-/.test(id) ? shapeIn(id) : (FLAG[id] || '');
  const badge = (id, w) => /^JP-/.test(id) ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100" width="${w}" height="${w * 2 / 3}" class="flag">${shapeIn(id)}</svg>` : flagSVG(id, w);
  const stampSVG = (i, size = 56) => { const s = LST()[i], c = isJ() ? '#3a8a5a' : '#e0507a'; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><circle cx="50" cy="50" r="44" fill="#fff6f0" stroke="${c}" stroke-width="5"/><circle cx="50" cy="50" r="36" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="4 3"/><g transform="translate(28 26) scale(.29)">${badgeIn(s.ids[0])}</g><text x="50" y="80" font-size="18" font-weight="900" text-anchor="middle" fill="${c}" font-family="sans-serif">${isJ() ? i + 1 : i}</text></svg>`; };
  const stepOf = id => LST().find(x => x.ids.includes(id));
  // けんの めいぶつ：ほかの けんと おなじ え では ない もの（もんだいで まよわない）
  const ARTN = {}; for (const [pid, list] of Object.entries(PREF_INFO)) for (const a of list) (ARTN[a[0]] || (ARTN[a[0]] = new Set())).add(pid);
  const uniqItems = id => { const l = (PREF_INFO[id] || []).filter(a => ARTN[a[0]].size === 1); return l.length ? l : (PREF_INFO[id] || []); };
  function stepPaint(ids) {
    for (const [id, f] of Object.entries(feat[st.world])) {
      f.el.setAttribute('class', 'land'); f.el.style.fill = '';
      if (ids.includes(id)) f.el.style.fill = isJ() ? REGION[PREF[id].region].col : (CONT[f.o.c] || {}).col || '#ffd46a';
      else f.el.classList.add((isJ() || COUNTRY[id]) && minLv(id) >= 2 ? 'base' : 'dim');
    }
  }
  const stepView = ids => isJ() ? minSize(pad(jpBox(ids), 22), 150) : ids.length === 1 ? qView({ t: 'name', id: ids[0] }) : fullBox();
  function learnMenu() {
    snd(sTap); st.quiz = null; st.q = null; st.meet = null; clearLabels(); $id('worldTabs').classList.remove('lock');
    stepPaint([]); setView(fullBox());
    side.innerHTML = `<div class="qhead"><span>📚 ${isJ() ? 'けん' : 'くに'}を おぼえよう</span><button data-act="czMenu">もどる</button></div>
      <p class="tip" style="margin:0 0 8px">すこしずつ おぼえよう。ステップの テストに ごうかくすると つぎの ステップが ひらくよ</p>
      <div class="steps">${LST().map((s, i) => { const op = unlocked(i), ok = passed(i); return `<button class="stp${ok ? ' ok' : ''}${op ? '' : ' lock'}" data-act="czStep" data-arg="${i}" ${op ? '' : 'disabled'}>
        <span class="sn">${ok ? stampSVG(i, 40) : op ? `<b>${isJ() ? i + 1 : i}</b>` : '🔒'}</span><span class="st"><b>${s.name}</b><span class="fl">${s.ids.map(id => op ? badge(id, 30) : '').join('')}</span></span></button>`; }).join('')}</div>`;
  }
  function stepMenu(i) {
    snd(sTap); st.quiz = null; st.q = null; st.meet = null; clearLabels(); $id('worldTabs').classList.remove('lock');
    const s = LST()[i], best = (P.steps[s.id] || {}).best, n = isJ() ? 8 : i === 0 ? 5 : 8;
    stepPaint(s.ids); setView(stepView(s.ids));
    for (const id of s.ids) if (minLv(id) >= 1) label(id, nameOf(id));
    side.innerHTML = `<div class="qhead"><span>ステップ ${isJ() ? i + 1 : i}</span><button data-act="czLearn">もどる</button></div>
      <h3 style="margin:0 0 6px">${s.name}</h3>
      <div class="ccards">${s.ids.map(id => `<div class="cc">${badge(id, 64)}<b>${minLv(id) ? nameOf(id) : '？'}</b><span>${marks(id)}</span></div>`).join('')}</div>
      <div class="menu">
        <button class="wide look" data-act="czMeet" data-arg="${i}">① であう <small>${isJ() ? 'けん' : 'くに'}を みてみよう</small></button>
        <button class="wide" data-act="czStart" data-arg="L:${i}">② れんしゅう <small>${n}もん</small></button>
        <button class="wide test" data-act="czStart" data-arg="T:${i}">③ ステップの テスト <small>${passed(i) ? 'ごうかく！' : best != null ? `さいこう ${best}もん` : 'ごうかくで スタンプ'}</small></button>
      </div>
      <p class="tip">${skOf(s.ids[0]).map(k => SKI[k] + ' ' + { name: 'なまえ', place: 'ばしょ', flag: 'こっき', good: 'めいぶつ' }[k]).join('　')}（いろが つくと おぼえた しるし）</p>`;
  }
  function meet(i, j = 0) {
    const s = LST()[i], id = s.ids[j]; st.meet = { i, j }; st.quiz = null; st.q = null;
    snd(sTap); metLv(id); saveP();
    stepPaint(s.ids); feat[st.world][id].el.setAttribute('class', 'land tg'); clearLabels();
    setView(isJ() ? stepView(s.ids) : qView({ t: 'name', id })); later(() => label(id, nameOf(id)), 460);
    const last = j >= s.ids.length - 1;
    let body, words;
    if (isJ()) {
      const p = PREF[id], r = REGION[p.region], items = uniqItems(id).slice(0, 3);
      body = `<div class="qart">${badge(id, 150)}</div><div class="nm">${p.name} <button class="sayb" data-act="czSay" data-arg="${id}">🔊</button></div><div class="kj">${p.kanji}</div>
        <span class="rg" style="background:${r.col}">${r.name}ちほうの けん</span>
        <div class="goods${items.length > 2 ? ' many' : ''}">${items.map(([a, t]) => itemCell(a, t, 72)).join('')}</div>`;
      words = `${p.name}。${r.name}ちほうの けん だよ`;
    } else {
      const c = COUNTRY[id], more = WORLD_INFO[id] || [];
      body = `<div class="qart">${flagSVG(id, 160)}</div><div class="nm">${c.name} <button class="sayb" data-act="czSay" data-arg="${id}">🔊</button></div>
        <span class="rg" style="background:${CONT[c.cont].col}">${CONT[c.cont].name}に ある くに</span>
        <div class="goods">${[[c.art, c.good], ...more.slice(0, 1)].map(([a, t]) => itemCell(a, t, 72)).join('')}</div>`;
      words = `${c.name}。${CONT[c.cont].name}に ある くに だよ`;
    }
    side.innerHTML = `<div class="qhead"><span>① であう ${j + 1} / ${s.ids.length}</span><button data-act="czStep" data-arg="${i}">もどる</button></div>
      <div class="info meet">${body}</div>
      <button class="big next" data-act="${last ? 'czStart' : 'czMeet'}" data-arg="${last ? `L:${i}` : `${i}|${j + 1}`}">${last ? '② れんしゅうへ ▶' : `つぎの ${isJ() ? 'けん' : 'くに'} ▶`}</button>`;
    say(words);
  }
  function makeLearn(kind) {
    const test = kind[0] === 'T', i = +kind.slice(2), L = LST(), s = L[i], prev = L.slice(0, i).flatMap(x => x.ids), J = isJ();
    const all = J ? PREFS.map(p => p.id) : COUNTRIES.map(c => c.id), near = [...s.ids, ...prev], qs = [];
    const mk = (id, t, nc) => {
      const it = J ? pick(uniqItems(id), 1)[0] : null;   // にほん：この けんの めいぶつ（せんたくしには おなじ え の けんを ださない）
      const pool = (near.length > nc ? near : all).filter(x => x !== id && !(it && ARTN[it[0]].has(x)));
      const q = { t, id, learn: true, test, sk: QSK[t], lvl: minLv(id), choices: shuffle([id, ...pick(pool, nc - 1)]) };
      if (J) {
        q.view = stepOf(id).ids;
        if (t === 'good' || t === 'goodfind') q.good = { art: it[0], name: it[1], q: `「${it[1]}」で ゆうめいなのは どこの けん？` };
        if (t === 'goodpick') {   // せんたくしの けんごとに ちがう え
          q.items = { [id]: it };
          for (const k of q.choices) if (k !== id) q.items[k] = pick(uniqItems(k).filter(a => !ARTN[a[0]].has(id)), 1)[0] || pick(PREF_INFO[k].filter(a => !ARTN[a[0]].has(id)), 1)[0] || pick(PREF_INFO[k], 1)[0];
        }
      }
      return q;
    };
    if (!J && i === 0) for (const t of test ? ['flag', 'flagpick', 'name', 'find'] : ['wgood', 'flag', 'flagpick', 'name', 'find']) qs.push(mk('JPN', t, test ? 3 : 2));
    else if (test) {
      for (const id of s.ids) for (const t of J ? ['name', 'find', Math.random() < .5 ? 'good' : 'goodpick'] : ['name', 'find', Math.random() < .5 ? 'flag' : 'flagpick']) qs.push(mk(id, t, 3));
      for (const id of pick(prev, 2)) qs.push(mk(id, J ? (Math.random() < .5 ? 'name' : 'good') : (Math.random() < .5 ? 'name' : 'flag'), 3));
    } else {
      const ids = []; while (ids.length < 6) ids.push(...shuffle(s.ids)); ids.length = 6; ids.push(...pick(prev, 2));
      while (ids.length < 8) ids.push(pick(s.ids, 1)[0]);
      for (const id of ids) {
        const l = minLv(id), ts = J ? (l <= 1 ? ['good', 'name'] : l === 2 ? ['goodpick', 'name', 'find'] : ['find', 'goodfind', 'goodpick'])
          : (l <= 1 ? ['wgood', 'flag', 'name'] : l === 2 ? ['flagpick', 'name', 'find'] : ['find', 'flagfind', 'flagpick']);
        qs.push(mk(id, ts[Math.random() * ts.length | 0], l <= 1 ? 2 : 3));
      }
    }
    const list = !J && i === 0 ? qs : shuffle(qs);
    return { kind, qs: test ? list.slice(0, Math.max(4, Math.min(list.length, 8 + (s.ids.length > 3 ? 2 : 0)))) : list, i: 0, first: 0, got: [], seen: [], step: i, test };
  }
  function learnEnd(Z) {
    const s = LST()[Z.step], n = Z.qs.length, rec = P.steps[s.id] || (P.steps[s.id] = { passed: false, best: 0, at: 0 });
    rec.best = Math.max(rec.best || 0, Z.first);
    if (!Z.test) {
      saveP();
      return showPop(`<h3>れんしゅう おわり！</h3><div class="res">${'⭐'.repeat(Z.first >= n ? 3 : Z.first >= n * .6 ? 2 : 1)}</div>
        <p>${n}もんの うち ${Z.first}もん いっかいで せいかい！<br>⭐＋${Z.first}</p>
        <div class="btns"><button class="big gray" data-act="czStep" data-arg="${Z.step}">ステップへ</button><button class="big" data-act="czAgain" data-arg="T:${Z.step}">ステップの テストへ</button></div>`);
    }
    const need = Math.ceil(n * .75), ok = Z.first >= need, first = ok && !rec.passed;
    if (ok) { rec.passed = true; rec.at = Date.now(); if (!P.stamps.includes(s.id)) P.stamps.push(s.id); addStars(5); }
    saveP();
    const nx = Z.step + 1 < LST().length ? Z.step + 1 : null;
    showPop(ok ? `<h3>ごうかく！ 🎉</h3><div class="stampin">${stampSVG(Z.step, 110)}</div>
        <p>${n}もんの うち ${Z.first}もん せいかい！<br>${first ? 'パスポートに スタンプ！ ' : ''}⭐＋${Z.first + 5}</p>
        <div class="btns"><button class="big gray" data-act="czLearn">ステップ いちらん</button>${nx != null ? `<button class="big" data-act="czStep" data-arg="${nx}">つぎの ステップ ▶</button>` : `<button class="big" data-act="czPass">🛂 パスポート</button>`}</div>`
      : `<h3>あと すこし！</h3><p>${n}もんの うち ${Z.first}もん せいかい<br>（${need}もん で ごうかく）<br>⭐＋${Z.first}</p>
        <div class="btns"><button class="big gray" data-act="czAgain" data-arg="L:${Z.step}">② れんしゅう</button><button class="big" data-act="czAgain" data-arg="T:${Z.step}">もういちど</button></div>`);
  }
  function passport() {
    snd(sTap); st.quiz = null; st.q = null; st.meet = null; clearLabels(); $id('worldTabs').classList.remove('lock');
    const ids = LST().flatMap(x => x.ids), gold = id => skOf(id).every(sk => lvOf(id, sk) >= 3), done = ids.filter(gold).length;
    stepPaint(ids.filter(id => minLv(id) >= 2)); setView(fullBox());
    side.innerHTML = `<div class="qhead"><span>🛂 パスポート（${isJ() ? 'にほん' : 'せかい'}）</span><button data-act="czMenu">もどる</button></div>
      <div class="stamps">${LST().map((x, i) => `<span class="${passed(i) ? '' : 'none'}">${stampSVG(i, 44)}</span>`).join('')}</div>
      <p class="tip">ぜんぶ おぼえた ${isJ() ? 'けん' : 'くに'}：${done} / ${ids.length}</p>
      <div class="ccards pp">${ids.map(id => { const m = minLv(id); return `<div class="cc${gold(id) ? ' gold' : ''}"${m ? ` data-act="czInfo" data-arg="${id}"` : ''}>${m ? badge(id, 52) : '<i class="qm">？</i>'}<b>${m ? nameOf(id) : '？？？'}</b><span>${marks(id)}</span></div>`; }).join('')}</div>
      <p class="tip">${skOf(ids[0]).map(k => SKI[k] + ' ' + { name: 'なまえ', place: 'ばしょ', flag: 'こっき', good: 'めいぶつ' }[k]).join('　')}<br>うすい：であった　こい：できた　きん：おぼえた（ちがう 日にも できた）</p>`;
  }

  /* ---------- 🎲 りょこう すごろく（docs/chizu-learn-spec.md §3）---------- */
  // ド・ロボーの つよさ（2026-11 ユーザー）：やさしい＝サイコロ 1〜4、ふつう＝1〜6、つよい＝1〜6 ＋ クイズの マスで ときどき ＋2
  const ROBO = { easy: { max: 4, name: 'やさしい' }, normal: { max: 6, name: 'ふつう' }, hard: { max: 6, name: 'つよい', quiz: true } };
  const roboOf = () => ROBO[P.robo] || ROBO.normal;
  // のりもの（コードで かく）：しんかんせん・ひこうき
  const VEH = {
    rail: `<g><path d="M4 30 C4 18 20 12 44 12 H92 V34 H10 C6 34 4 32 4 30Z" fill="#fff" stroke="#4a5a6a" stroke-width="3" stroke-linejoin="round"/><path d="M8 27 C14 24 24 22 40 22 H92 V27 H8Z" fill="#3a6ac8"/><path d="M20 16 C28 14 36 14 40 14 L40 20 H22Z" fill="#2a3a5a"/>${[52, 64, 76].map(x => `<rect x="${x}" y="15" width="8" height="5" rx="1" fill="#9ad0f0"/>`).join('')}<circle cx="30" cy="36" r="3" fill="#4a5a6a"/><circle cx="78" cy="36" r="3" fill="#4a5a6a"/></g>`,
    plane: `<g><path d="M8 26 C8 22 14 20 22 20 H80 C92 20 96 24 96 26 C96 28 92 32 80 32 H22 C14 32 8 30 8 26Z" fill="#fff" stroke="#4a6a9a" stroke-width="3"/><path d="M44 22 L30 2 H40 L62 22Z M44 30 L34 50 H44 L62 30Z M14 22 L8 8 H16 L26 22Z" fill="#5aa8e8" stroke="#3a78b8" stroke-width="2" stroke-linejoin="round"/>${[56, 64, 72, 80].map(x => `<circle cx="${x}" cy="26" r="2.2" fill="#9ad0f0"/>`).join('')}</g>`,
  };
  const VNAME = { rail: 'しんかんせん', plane: 'ひこうき' }, VPLACE = { rail: 'えき', plane: 'くうこう' };
  const GREET = { JPN: 'こんにちは', KOR: 'アンニョンハセヨ', CHN: 'ニーハオ', RUS: 'ズドラーストヴィチェ', USA: 'ハロー', GBR: 'ハロー', CAN: 'ハロー', AUS: 'ハロー', NZL: 'ハロー', BRA: 'オラ', MEX: 'オラ', PER: 'オラ', FRA: 'ボンジュール', ITA: 'ボンジョルノ', DEU: 'グーテン ターク', NLD: 'ハロー', FIN: 'モイ', IND: 'ナマステ', THA: 'サワディー', PHL: 'クムスタ', SAU: 'アッサラーム アライクム', EGY: 'アッサラーム アライクム', KEN: 'ジャンボ' };
  const placeName = id => /^JP-/.test(id) ? PREF[id].name : (WORLD_NAME[id] || (COUNTRY[id] || {}).name || id);
  const placeItems = id => /^JP-/.test(id) ? uniqItems(id) : [...(COUNTRY[id] ? [[COUNTRY[id].art, COUNTRY[id].good]] : []), ...(WORLD_INFO[id] || [])];
  // ド・ロボー（いたずら ずきの ロボット。コードで かく）
  const roboIn = () => `<g><path d="M50 14 q-6 -10 2 -12 q8 2 2 8" stroke="#6a7a8a" stroke-width="3" fill="none"/><circle cx="52" cy="4" r="4" fill="#ff5a6a"/><rect x="18" y="16" width="64" height="50" rx="20" fill="#a8b4c4" stroke="#5a6a7a" stroke-width="4"/><rect x="18" y="30" width="64" height="16" fill="#2a2a3a"/><circle cx="38" cy="38" r="6" fill="#fff"/><circle cx="62" cy="38" r="6" fill="#fff"/><circle cx="39" cy="39" r="3" fill="#2a2a3a"/><circle cx="63" cy="39" r="3" fill="#2a2a3a"/><path d="M38 54 q12 8 24 0" stroke="#2a2a3a" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="28" y="66" width="44" height="26" rx="10" fill="#8a96a8" stroke="#5a6a7a" stroke-width="4"/><rect x="40" y="72" width="20" height="10" rx="3" fill="#ffd34f"/><path d="M28 74 l-12 8 M72 74 l12 8" stroke="#5a6a7a" stroke-width="5" stroke-linecap="round"/></g>`;
  const roboSVG = (w = 80) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 96" width="${w}" height="${w * .96}">${roboIn()}</svg>`;
  const dieSVG = (n, w = 64) => { const P = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] }[n] || []; return `<svg viewBox="0 0 100 100" width="${w}" height="${w}"><rect x="6" y="6" width="88" height="88" rx="18" fill="#fff" stroke="#c4d0dc" stroke-width="5"/>${P.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${n === 1 ? '#e8403a' : '#3a3a4a'}"/>`).join('')}</svg>`; };
  const SQ = { station: { c: '#ffe0e8', t: '' }, airport: { c: '#dceeff', t: '' }, arrive: { c: '#f2f4f8', t: '' }, ride: { c: '#fff', t: '' }, quiz: { c: '#5aa8e8', t: '?' }, star: { c: '#ffc830', t: '★' }, jet: { c: '#7ad0a0', t: '≫' }, storm: { c: '#9a8ac8', t: '〜' }, trick: { c: '#e8705a', t: '!' }, normal: { c: '#fff', t: '' } };
  const SQNAME = { quiz: 'クイズ（せいかいで ＋2）', star: '⭐ ＋1', jet: 'ジェット（＋3）', storm: 'あらし（1かい やすみ）', trick: 'ド・ロボーの いたずら' };
  const maxIdx = L => { let k = 0; while (k < L.length - 1 && (P.steps[L[k].id] && P.steps[L[k].id].passed || isAdmin())) k++; return k; };
  // もくてきち：ぜんぶの けん（47）と くに（23）から（すんでいる ところ いがい）。まだ おみやげを もらって いない ところを さきに
  function destPool() {
    const h = P.home, all = [...PREFS.map(p => p.id), ...COUNTRIES.map(c => c.id)].filter(id => id !== h && !(id === 'JPN' && /^JP-/.test(h)));
    const fresh = all.filter(id => !P.souv.includes(id));
    return fresh.length >= 2 ? fresh : all;
  }
  // すごろくの ちず：にほんの なかなら にほんちず、そうでなければ せかいちず
  const boardWorld = (a, b) => /^JP-/.test(a) && /^JP-/.test(b) ? 'jp' : 'w';
  function ensureMap(world) { st.world = world; if (svg.dataset.world !== world) { buildMap(world); svg.dataset.world = world; } for (const b of document.querySelectorAll('#worldTabs button')) b.classList.toggle('on', b.dataset.world === world); }
  function posOf(id, world) {
    if (world === 'w' && /^JP-/.test(id)) id = 'JPN';
    const f = feat[world][id]; if (!f) return [0, 0];
    return f.lb && f.lb.inside ? [f.lb.lx, f.lb.ly] : [f.o.lx, f.o.ly];
  }
  function tripMenu() {
    snd(sTap); closePop(); st.quiz = null; st.q = null; st.look = null; gOff(); st.meet = null; st.trip = null; st.pickHome = false;
    $id('worldTabs').classList.remove('lock'); clearLabels(); clearBoard();
    const hw = /^JP-/.test(P.home) ? 'jp' : 'w'; ensureMap(hw); paint();
    feat[hw][P.home] && (feat[hw][P.home].el.style.fill = '#ff8fb1'); setView(hw === 'jp' ? minSize(pad(jpBox(PREF[P.home] ? [P.home] : ['JP-25']), 60), 260) : fullBox());
    label(P.home, placeName(P.home));
    const T = P.trips;
    side.innerHTML = `<div class="qhead"><span>🎲 りょこう すごろく</span><button data-act="czMenu">もどる</button></div>
      <div class="robo">${roboSVG(70)}<p><b>ド・ロボー</b>「${kzFin() ? 'きょうも しょうぶだロボー！ おみやげは あとで みんなで わけるロボー！' : 'さきに つくのは ぼくだロボー！ おみやげも ぼくが もらうロボー！'}」</p></div>
      <div class="homebox">🏠 すんでいる ところ：<b>${placeName(P.home)}</b><button class="sayb" data-act="czHome">かえる</button></div>
      <div class="menu">
        ${P.trip ? `<button class="wide test" data-act="czTripGo" data-arg="resume">▶ つづきから <small>${placeName(P.trip.dest)} へ</small></button>` : ''}
        <button class="wide" data-act="czTripGo" data-arg="trip">✈️ りょこう <small>いって かえる・おみやげ</small></button>
        <button class="wide trip" data-act="czTripGo" data-arg="move">🏡 ひっこし <small>すむ ところが かわる・まちの けしきも</small></button>
        <button class="wide" data-act="czKz">💜 ふたりで りょこう <small>なかまの ふるさとへ・なかよし ＋6</small></button>
        <button class="wide pass" data-act="czShelf">🎁 おみやげ だな <small>${P.souv.length}こ</small></button>
      </div>
      <div class="robosel">ド・ロボーの つよさ：${Object.keys(ROBO).map(k => `<button class="${(P.robo || 'normal') === k ? 'on' : ''}" data-act="czRobo" data-arg="${k}">${ROBO[k].name}</button>`).join('')}<small>${{ easy: 'ド・ロボーの サイコロは 1〜4', normal: 'ド・ロボーの サイコロは 1〜6', hard: 'サイコロ 1〜6。クイズの マスで ときどき ＋2' }[P.robo || 'normal']}</small></div>
      <p class="tip">かち ${T.win || 0}　まけ ${T.lose || 0}</p>`;
  }
  // すんでいる ところを えらぶ：にほんの けん か、ゆうめいな ものが ある くに
  const canLive = id => !!(PREF[id] || (WORLD_NAME[id] && placeItems(id).length));
  function homePick(world) {
    world = world === 'w' || world === 'jp' ? world : (/^JP-/.test(P.home) ? 'jp' : 'w');
    snd(sTap); clearBoard(); ensureMap(world); clearLabels(); setView(fullBox()); st.pickHome = true; st.trip = null;
    for (const [id, f] of Object.entries(feat[world])) { f.el.setAttribute('class', 'land'); f.el.style.fill = ''; f.el.classList.add(canLive(id) ? 'base' : 'dim'); }
    if (feat[world][P.home]) feat[world][P.home].el.style.fill = '#ff8fb1';
    side.innerHTML = `<div class="qhead"><span>🏠 すんでいる ところ</span><button data-act="czTrip">もどる</button></div>
      <div class="menu"><button class="${world === 'jp' ? 'on' : ''}" data-act="czHome" data-arg="jp">🗾 にほんの けん</button><button class="${world === 'w' ? 'on' : ''}" data-act="czHome" data-arg="w">🌏 せかいの くに</button></div>
      <p class="qtext">すんでいる ${world === 'jp' ? 'けん' : 'くに'}を ちずで タップしてね</p><p class="tip">いまは ${placeName(P.home)}${world === 'w' ? '<br>（いろの ついた くにを えらべるよ。ゆびで かくだい できるよ）' : ''}</p>`;
  }
  function setHome(id) {
    if (!canLive(id)) return toast('その くには まだ えらべないよ');
    P.home = id; saveP(); say(placeName(id)); toast(`🏠 ${placeName(id)}に したよ`); tripMenu();
  }
  // もくてきちを ルーレットで きめる
  function roulette(mode) {
    if (mode === 'resume' && P.trip) { st.trip = P.trip; return drawBoardTurn('つづきから はじめよう！'); }
    const pool = destPool(), dest = pick(pool, 1)[0], show8 = [...pick(pool, Math.min(7, pool.length)), dest];
    snd(sTap); let k = 0;
    side.innerHTML = `<div class="qhead"><span>${mode === 'move' ? '🏡 ひっこし' : '✈️ りょこう'}</span></div><div class="roul" id="roul"></div><p class="qtext">どこに いくのかな？</p>`;
    const tick = () => {
      const id = show8[k]; $id('roul').innerHTML = `${badge(id, 120)}<b>${placeName(id)}</b>`; snd(sTap);
      if (++k < show8.length) setTimeout(tick, 120 + k * 25); else setTimeout(() => destCard(mode, dest), 300);
    };
    tick();
  }
  function destCard(mode, dest) {
    const items = placeItems(dest).slice(0, 2);
    side.innerHTML = `<div class="qhead"><span>${mode === 'move' ? '🏡 ひっこし' : '✈️ りょこう'}</span><button data-act="czTrip">やめる</button></div>
      <div class="info"><div class="qart">${badge(dest, 140)}</div><div class="nm">${placeName(dest)} <button class="sayb" data-act="czSayP" data-arg="${dest}">🔊</button></div>
        <div class="goods">${items.map(([a, t]) => `<div>${artSVG(a, 64)}<span>${t}</span></div>`).join('')}</div></div>
      <p class="qtext">${placeName(dest)}へ ${mode === 'move' ? 'ひっこし' : 'りょこう'}！<br>ド・ロボーより さきに つこう！</p>
      <button class="big next" data-act="czBoard" data-arg="${mode}|${dest}">🎲 しゅっぱつ！</button>`;
    say(`${placeName(dest)}へ ${mode === 'move' ? 'ひっこし' : 'りょこう'} だよ`);
  }
  /* モコの キズナ：ふたりで りょこう（docs/kizuna-spec.md）。st.pair＝えらんでいる ふたり → T.with に のこす */
  function kzTripMenu(a, b) {
    tripMenu(); const l = S.kizuna.last || [], mine = kzMine(); if (!mine.includes(a)) a = mine.includes(l[0]) ? l[0] : S.equip.char; if (!mine.includes(b) || a === b) b = [l[1], l[0], KZ_CH[a].key, 'mob_chick', 'mob_pig'].find(x => x !== a && mine.includes(x));
    st.pair = [a, b]; const left = kzLeft(a, b, 'trip'), ts = kzTripState();
    const row = c => { const h = KZ_CH[c].home; if (!h) return ''; if (kzHomeWait(c)) return `<p class="tip">🔎 ${KZ_CH[c].n}の ふるさとは まだ なぞ。👉 ${kzCard(c, 'home').text}</p>`; if (h.by) return kzOpened(c, 'home') ? '' : `<p class="tip">🌈 ${KZ_CH[c].n}の ふるさとは ちずに のって いないよ。👉 ${kzCard(c, 'home').text}</p>`; const op = kzOpened(c, 'home'), here = h.at === P.home; return here ? `<p class="tip">🏠 ${KZ_CH[c].n}の ふるさとは すんでいる ところ と おなじ！ どこへ りょこうしても ふるさとの はなしが きけるよ</p>` : `<button class="wide trip kzrow" data-act="czKzGo" data-arg="${h.at}">🏡 ${KZ_CH[c].n}の ふるさとへ <small>${op ? h.name : `ヒント：${h.hint}`}</small></button>`; };
    side.innerHTML = `<div class="qhead"><span>💜 ふたりで りょこう</span><button data-act="czTrip">もどる</button></div>
      <div class="kz-two">${[a, b].map(c => `<div class="czp">${kzPic(c)}<b>${KZ_CH[c].n}</b></div>`).join('<span class="kz-and">と</span>')}</div>
      <button class="sayb wide2" data-act="kzWith" data-arg="${a}|${b}">🤝 ふたりを かえる</button>
      ${ts.can ? `<div class="menu">${row(a)}${row(b)}<button class="wide" data-act="czKzGo">✈️ どこかへ りょこう <small>ルーレットで きめる</small></button></div>
      <p class="tip">${ts.free ? 'きょう 1かいめ は そのまま いけるよ' : `🎫 りょこうけん を 1まい つかうよ（いま ${ts.t}まい）`}　${left ? `かつと なかよし ＋${KZ_PTS.trip}・まけても ＋${KZ_LOSE_PTS}` : 'この ふたり の なかよし度 は きょうは もう もらったよ'}</p>`
        : `<p class="tip"><b>${ts.why === 'day' ? '✈️ なかまとの りょこうは きょうは 2かい いったよ。また あした！' : `🎫 りょこうけん が ないよ。<br>✏️ なかまと いっしょに しゅくだい を すると 1まい もらえるよ`}</b></p><p class="tip">ひとりで いく りょこう・ひっこし は 「もどる」から できるよ</p>`}`;
  }
  window.kzTripOpen = kzTripMenu;
  function kzTripGo(dest) { if (!st.pair) return kzTripMenu(); dest ? destCard('trip', dest) : roulette('trip'); }
  // おわった とき：なかよし度と ふるさとの はなし
  function kzTripEnd(T, win) {
    const r = T.with && kzTripDone(T.with, win, T.dest, T.home); if (!r) return '';
    st.kzRes = r;
    return `${r.at.map(c => `<div class="kz-line"><b>${KZ_CH[c].n}</b>${KZ_CH[c].home.x.map(t => `「${t}」`).join('<br>')}</div>`).join('')}${kzGainLine(r) || '<div class="kz-gain">ふたりの りょこう、たのしかったね</div>'}${r.cards.length || r.lv1 > r.lv0 ? '<button class="kz-ready" data-act="czKzRes">💜 あたらしく わかった ことが あるよ！</button>' : ''}`;
  }
  // マスを つくる（すんでいる ところ → もくてきち）
  const plen = ps => ps.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - ps[i][0], q[1] - ps[i][1]), 0);
  // おれせん ps を ながさが おなじ n こ に わけた n+1 この てん
  function resample(ps, n) {
    const L = plen(ps), out = [ps[0]]; let acc = 0;
    for (let k = 1, i = 1; k < n; k++) {
      const want = L * k / n;
      for (; i < ps.length; i++) { const sl = Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1]); if (acc + sl >= want) { const t = sl ? (want - acc) / sl : 0; out.push([ps[i - 1][0] + (ps[i][0] - ps[i - 1][0]) * t, ps[i - 1][1] + (ps[i][1] - ps[i - 1][1]) * t]); break; } acc += sl; }
    }
    out.push(ps[ps.length - 1]); return out;
  }
  // A → B の くねくね みち（ちかくても マスが つまらない ように ながさ n×gap いじょう）を n+1 この てん に
  function curvePts(A, B, n, gap) {
    const d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / d, ny = (B[0] - A[0]) / d;
    const make = amp => { const ps = []; for (let i = 0; i <= 200; i++) { const t = i / 200, o = d * .18 * 4 * t * (1 - t) + amp * Math.sin(t * Math.PI * 2); ps.push([A[0] + (B[0] - A[0]) * t + nx * o, A[1] + (B[1] - A[1]) * t + ny * o]); } return ps; };
    let amp = 0, dense = make(0); while (plen(dense) < n * gap && amp < 300) { amp += Math.max(1, gap / 5); dense = make(amp); }
    return resample(dense, n);
  }
  // にほんの なかの JRの みち：いちばん ながく つづく しんかんせんの ところ に のる（2026-11 ユーザー：ほんとうの せんろ を とおる）
  function railPlan(home, dest) {
    const rt = typeof railRoute === 'function' ? railRoute(RAIL_PREF[home], RAIL_PREF[dest]) : null; if (!rt) return null;
    const xy = id => railXY(RAIL_ST[id][1], RAIL_ST[id][2]);
    let best = null, cur = null;
    for (let i = 1; i < rt.length; i++) {
      if (rt[i].line !== 'S') { cur = null; continue; }
      const sl = Math.hypot(...[0, 1].map(j => xy(rt[i].id)[j] - xy(rt[i - 1].id)[j]));
      if (!cur) cur = { s: i - 1, e: i, len: 0, names: [] };
      cur.e = i; cur.len += sl; if (!cur.names.includes(rt[i].name)) cur.names.push(rt[i].name);
      if (!best || cur.len > best.len) best = { ...cur, names: [...cur.names] };
    }
    return { rt, run: best, total: plen(rt.map(o => xy(o.id))), xy };
  }
  function newBoard(mode, dest) {
    const world = boardWorld(P.home, dest); ensureMap(world);
    const A = posOf(P.home, world), B = posOf(dest, world), d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
    // のりもの：がいこくは ひこうき。にほんの なかは JRで しんかんせんに ながく のれる ときは しんかんせん、
    // おきなわ・せんろで とても とおい ときは ひこうき、ちかい ときは なし
    const oki = P.home === 'JP-47' || dest === 'JP-47', plan = world === 'jp' && !oki ? railPlan(P.home, dest) : null;
    const tr = world === 'w' || oki ? 'plane' : plan ? (plan.total > 900 ? 'plane' : plan.run && plan.run.len >= 70 ? 'rail' : null) : d > 520 ? 'plane' : null;
    let pts, N, T2 = null;
    if (tr === 'rail') {
      // しんかんせんの ところ は ほんとうの えき が マス（おおすぎる ときは だいたい おなじ かんかくで 10えき まで）
      const { rt, run, xy } = plan, all = rt.slice(run.s, run.e + 1).map(o => o.id);
      let ids = all;
      if (all.length > 10) {   // おおきな えき（のりかえの えき）を さきに のこす
        const HUB = ['tokyo', 'nagoya', 'kyoto', 'shinosaka', 'okayama', 'hiroshima', 'hakata', 'omiya', 'sendai', 'morioka', 'shinaomori', 'takasaki', 'kanazawa', 'kumamoto', 'shizuoka', 'fukushima'];
        const keep = new Set([0, all.length - 1]); all.forEach((id, i) => { if (keep.size < 10 && HUB.includes(id)) keep.add(i); });
        for (let k = 1; keep.size < 10 && k < 40; k++) for (let j = 1; j < k && keep.size < 10; j++) keep.add(Math.round(j * (all.length - 1) / k));
        ids = [...keep].sort((x, y) => x - y).map(i => all[i]);
      }
      const pre = [A, ...rt.slice(0, run.s + 1).map(o => xy(o.id))], line = all.map(xy), post = [...rt.slice(run.e).map(o => xy(o.id)), B];
      const ps = [...pre, ...line, ...post], xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
      const gap = Math.max(6, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 160) * 1.3 / 24);
      const part = (q, n) => plen(q) >= n * gap ? resample(q, n) : curvePts(q[0], q[q.length - 1], n, gap);
      const na = Math.max(2, Math.min(6, Math.round(plen(pre) / gap))), nb = Math.max(2, Math.min(6, Math.round(plen(post) / gap)));
      pts = [...part(pre, na), ...ids.slice(1).map(xy), ...part(post, nb).slice(1)]; N = na + ids.length - 1 + nb;
      T2 = { kind: 'rail', s: na, e: na + ids.length - 1, ids, line: line.map(p => p.map(v => +v.toFixed(1))), name: run.names[0], names: run.names };
    } else {
      if (world === 'w') {
        // せかい：ひこうきの ように まっすぐ とぶ（とおい ときだけ きた へ すこし ふくらむ＝ほんとうの ひこうきの みち）。
        // くねくね みちに すると ちかい くに（かんこく・フィリピン）でも ほかの くにを まわって しまう ので しない（2026-11 ユーザー）
        const dense = []; let nx = -(B[1] - A[1]) / d, ny = (B[0] - A[0]) / d; if (ny > 0) { nx = -nx; ny = -ny; }
        const bulge = d < 150 ? 0 : d * .1;
        for (let i = 0; i <= 100; i++) { const t = i / 100, o = bulge * 4 * t * (1 - t); dense.push([A[0] + (B[0] - A[0]) * t + nx * o, A[1] + (B[1] - A[1]) * t + ny * o]); }
        const L = plen(dense), V = Math.max(L * 1.15 + 40, 70);   // drawBoard の みえる はば と だいたい おなじ
        N = Math.max(10, Math.min(22, Math.round(L / (V / 24))));
        pts = resample(dense, N);
        if (d >= 150) {   // とおい とき：くうこう は いえ と もくてきち の ちかく（4マス）。あいだ は ずっと ひこうき
          const gap = V / 24, at = x => { let acc = 0; for (let i = 1; i < dense.length; i++) { const sl = Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]); if (acc + sl >= x) { const t = (x - acc) / sl; return [dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * t, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * t]; } acc += sl; } return dense[dense.length - 1]; };
          const nr = Math.max(4, Math.min(12, Math.round((L - 8 * gap) / gap / 2)));
          N = 8 + nr; pts = [];
          for (let k = 0; k <= 4; k++) pts.push(at(k * gap));
          for (let k = 1; k < nr; k++) pts.push(at(4 * gap + (L - 8 * gap) * k / nr));
          for (let k = 0; k <= 4; k++) pts.push(at(L - (4 - k) * gap));
          T2 = { kind: tr, s: 4, e: 4 + nr };
        }
      } else {
        N = Math.max(10, Math.min(tr ? 22 : 18, Math.round(d / 40) + 9 + (tr ? 4 : 0)));
        pts = curvePts(A, B, N, 14);
      }
      if (tr && !T2) T2 = { kind: tr, s: Math.round(N * .3), e: Math.round(N * .72) };
    }
    pts = pts.map(p => p.map(v => +v.toFixed(1)));
    const sq = pts.map((_, i) => { if (i < 2 || i >= N) return 'normal'; const r = Math.random(); return r < .32 ? 'quiz' : r < .44 ? 'star' : r < .54 ? 'jet' : r < .64 ? 'storm' : r < .74 ? 'trick' : 'normal'; });
    if (T2) {   // えき（くうこう）→ のりもの → おりる えき（くうこう）
      const a = T2.s, b = T2.e;
      sq[a] = T2.kind === 'rail' ? 'station' : 'airport'; for (let i = a + 1; i < b; i++) sq[i] = 'ride'; sq[b] = 'arrive';
      if (sq.filter(x => x === 'quiz').length < 2) { if (a - 1 >= 2) sq[a - 1] = 'quiz'; if (b + 1 <= N - 1) sq[b + 1] = 'quiz'; }   // えき・くうこう は うわがき しない
    } else if (sq.filter(x => x === 'quiz').length < 2) { sq[3] = 'quiz'; sq[Math.floor(N * .7)] = 'quiz'; }
    return { mode, dest, home: P.home, world, pts, sq, N, tr: T2, me: 0, robo: 0, meRest: 0, roboRest: 0, at: Date.now() };
  }
  const trLine = T => T.tr.line || T.pts.slice(T.tr.s, T.tr.e + 1);
  const stName = (T, end) => T.tr.ids ? RAIL_ST[T.tr.ids[end ? T.tr.ids.length - 1 : 0]][0] : '';
  const clearBoard = () => { const b = $id('board'); if (b) b.remove(); };
  function drawBoard() {
    const T = st.trip; clearBoard(); ensureMap(T.world); clearLabels();
    const xs = T.pts.map(p => p[0]), ys = T.pts.map(p => p[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    const view = minSize(pad(bb, Math.max(bb[2], bb[3]) * .15 + 20), T.world === 'jp' ? 160 : 70), r = Math.max(view[2], view[3]) / 60;
    T.r = r; colorEnds();
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'board';
    const base = T.tr && T.tr.ids ? [T.pts.slice(0, T.tr.s + 1), T.pts.slice(T.tr.e)] : [T.pts];
    g.innerHTML = `${base.map(ps => `<polyline points="${ps.map(p => p.join(',')).join(' ')}" fill="none" stroke="#fff" stroke-width="${(r * .5).toFixed(2)}" stroke-dasharray="${r * .6} ${r * .4}" stroke-linecap="round" opacity=".9"/>`).join('')}
      ${T.tr ? (T.tr.kind === 'rail'
        ? `<polyline points="${trLine(T).map(p => p.join(',')).join(' ')}" fill="none" stroke="#5a6070" stroke-width="${(r * .9).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${trLine(T).map(p => p.join(',')).join(' ')}" fill="none" stroke="#fff" stroke-width="${(r * .25).toFixed(2)}" stroke-dasharray="${(r * .5).toFixed(2)} ${(r * .4).toFixed(2)}"/>${(T.tr.ids || []).slice(1, -1).map(id => { const q = railXY(RAIL_ST[id][1], RAIL_ST[id][2]); return `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(r * .32).toFixed(2)}" fill="#fff" stroke="#5a6070" stroke-width="${(r * .12).toFixed(2)}"/>`; }).join('')}`
        : `<polyline points="${trLine(T).map(p => p.join(',')).join(' ')}" fill="none" stroke="#3a88d8" stroke-width="${(r * .35).toFixed(2)}" stroke-dasharray="${(r * .9).toFixed(2)} ${(r * .6).toFixed(2)}" stroke-linecap="round" opacity=".85"/>`) : ''}
      ${T.pts.map((p, i) => { if (T.sq[i] === 'ride') return T.tr.ids ? `<g class="sq"><circle cx="${p[0]}" cy="${p[1]}" r="${(r * .62).toFixed(2)}" fill="#fff" stroke="#3a6ac8" stroke-width="${(r * .2).toFixed(2)}"/></g>` : ''; const k = i === 0 ? 'home' : i === T.N ? 'goal' : T.sq[i], c = k === 'home' ? '#ff8fb1' : k === 'goal' ? '#ffd46a' : SQ[k].c, rr = (k === 'home' || k === 'goal') ? r * 1.35 : r;
        return `<g class="sq"><circle cx="${p[0]}" cy="${p[1]}" r="${rr.toFixed(2)}" fill="${c}" stroke="#4a5a6a" stroke-width="${(r * .16).toFixed(2)}"/>${k === 'home' ? `<path d="M${p[0] - rr * .55} ${p[1] + rr * .5}V${p[1] - rr * .05}L${p[0]} ${p[1] - rr * .6}L${p[0] + rr * .55} ${p[1] - rr * .05}V${p[1] + rr * .5}Z" fill="#fff" stroke="#c84a7a" stroke-width="${(r * .14).toFixed(2)}" stroke-linejoin="round"/>` : k === 'goal' ? `<path d="M${p[0] - rr * .35} ${p[1] + rr * .6}V${p[1] - rr * .65}M${p[0] - rr * .35} ${p[1] - rr * .65}H${p[0] + rr * .5}L${p[0] + rr * .3} ${p[1] - rr * .35}L${p[0] + rr * .5} ${p[1] - rr * .05}H${p[0] - rr * .35}" fill="#e8403a" stroke="#4a3a3a" stroke-width="${(r * .14).toFixed(2)}" stroke-linejoin="round"/>` : (k === 'station' || k === 'airport' || k === 'arrive') ? `<g transform="translate(${(p[0] - rr * .85).toFixed(2)} ${(p[1] - rr * .5).toFixed(2)}) scale(${(rr * 1.7 / 100).toFixed(4)})">${VEH[T.tr.kind]}</g>${T.tr.ids ? `<text class="stn" x="${p[0]}" y="${(p[1] + rr * 2.1).toFixed(1)}" font-size="${(rr * .85).toFixed(2)}" style="stroke-width:${(r * .25).toFixed(2)}px">${stName(T, k === 'arrive')}えき</text>` : ''}` : SQ[k].t ? `<text x="${p[0]}" y="${(p[1] + rr * .05).toFixed(1)}" font-size="${(rr * 1.15).toFixed(2)}" style="stroke-width:${(r * .15).toFixed(2)}px">${SQ[k].t}</text>` : ''}</g>`; }).join('')}
      <g id="tkRobo"><g class="tkv" transform="translate(${(-r * 1.3).toFixed(2)} ${(r * 1.2).toFixed(2)}) scale(${(r * 5 / 100).toFixed(4)})" style="display:none">${T.tr ? VEH[T.tr.kind] : ''}</g><g transform="scale(${(r * 2.4 / 100).toFixed(4)})">${roboIn()}</g></g>
      <g id="tkMe"><g class="tkv" transform="translate(${(-r * 1.2).toFixed(2)} ${(r * 1.7).toFixed(2)}) scale(${(r * 5 / 100).toFixed(4)})" style="display:none">${T.tr ? VEH[T.tr.kind] : ''}</g><g transform="scale(${(r * 2.6 / 200).toFixed(4)})">${typeof charInner === 'function' && typeof S !== 'undefined' ? (T.with ? `<g transform="translate(-105 -10)">${charInner(kzEq(T.with[1]), 'happy')}</g>${charInner(kzEq(T.with[0]), 'happy')}` : charInner(S.equip, 'happy')) : '<circle cx="100" cy="120" r="80" fill="#ffb8d0"/>'}</g></g>`;
    svg.appendChild(g); setView(view); placeTokens();
  }
  function colorEnds() { const T = st.trip; paint(); for (const id of [T.home, T.dest]) { const f = feat[T.world][T.world === 'w' && /^JP-/.test(id) ? 'JPN' : id]; if (f) f.el.style.fill = id === T.dest ? '#ffd46a' : '#ff8fb1'; } }
  function placeTokens() {
    const T = st.trip, r = T.r, a = T.pts[Math.min(T.me, T.N)], b = T.pts[Math.min(T.robo, T.N)], same = Math.min(T.me, T.N) === Math.min(T.robo, T.N);
    $id('tkMe').setAttribute('transform', `translate(${(a[0] - r * 1.3 - (same ? r * .7 : 0)).toFixed(2)} ${(a[1] - r * 2.9).toFixed(2)})`);
    $id('tkRobo').setAttribute('transform', `translate(${(b[0] - r * 1.2 + (same ? r * .9 : 0)).toFixed(2)} ${(b[1] - r * 2.5).toFixed(2)})`);
    if (T.tr && T.tr.ids) for (const who of ['me', 'robo']) { const v = $id(who === 'me' ? 'tkMe' : 'tkRobo').querySelector('.tkv'); if (v) v.style.display = onTrain(T, T[who]) ? '' : 'none'; }
  }
  const onTrain = (T, i) => !!(T.tr && T.tr.ids && i >= T.tr.s && i < T.tr.e);
  // えき（ほんとうの えき の マス）の ある けん：ちずの かたち に はいって いるか しらべる（だめ なら いちばん ちかい けん）
  function prefAt(pt) {
    for (const el of svg.querySelectorAll('path[data-id^="JP-"]')) { try { if (el.isPointInFill && el.isPointInFill(new DOMPoint(pt[0], pt[1]))) return el.dataset.id; } catch (e) { } }
    let best = null, bd = 1e9; for (const [id, f] of Object.entries(feat.jp)) { const d = Math.hypot(f.o.lx - pt[0], f.o.ly - pt[1]); if (d < bd) { bd = d; best = id; } } return best;
  }
  function startBoard(mode, dest) { if (st.pair && mode === 'trip' && !kzTripUse()) return kzTripMenu(...st.pair); snd(sTap); P.trips.n = (P.trips.n || 0) + 1; st.trip = newBoard(mode, dest); if (st.pair && mode === 'trip') { st.trip.with = st.pair; S.kizuna.last = st.pair.slice(); save(); } P.trip = st.trip; saveP(); drawBoardTurn(`${placeName(dest)}を めざして しゅっぱつ！`); }
  function drawBoardTurn(msg) {
    const T = st.trip; st.pickHome = false; $id('worldTabs').classList.add('lock');
    if (!$id('board')) drawBoard(); else { colorEnds(); clearLabels(); drawBoardView(); placeTokens(); }
    const bar = (n, c) => `<div class="bar"><i style="width:${Math.min(100, n / T.N * 100)}%;background:${c}"></i></div>`;
    side.innerHTML = `<div class="qhead"><span>${T.mode === 'move' ? '🏡 ひっこし' : '✈️ りょこう'}：${placeName(T.dest)}</span><button data-act="czTripStop">やめる</button></div>
      <div class="race"><div><b>${T.with ? T.with.map(c => KZ_CH[c].n).join('と ') : 'モコ'}</b>${bar(T.me, '#ff8fb1')}<span>${Math.min(T.me, T.N)} / ${T.N}</span></div><div><b>ド・ロボー</b>${bar(T.robo, '#8a96a8')}<span>${Math.min(T.robo, T.N)} / ${T.N}</span></div></div>
      <div class="dice" id="dice">${dieSVG(T.last || 1, 72)}</div>
      <p class="qtext" id="tmsg">${msg || 'サイコロを ふってね'}</p>
      <button class="big next" id="rollBtn" data-act="czRoll">🎲 サイコロを ふる</button>
      <div class="legend">${T.tr ? `<span><i style="background:${T.tr.kind === 'rail' ? '#5a6070' : '#3a88d8'}"></i>${T.tr.ids ? `${stName(T)}えき で しんかんせんに のる（${(T.tr.names || [T.tr.name]).join('→')}。えき を 1つずつ すすんで ${stName(T, true)}えき で おりる）` : `${VPLACE[T.tr.kind]}で ${VNAME[T.tr.kind]}に のって びゅーん！（とおると かならず のる）`}</span>` : ''}${Object.keys(SQNAME).map(k => `<span><i style="background:${SQ[k].c}"></i>${SQ[k].t} ${SQNAME[k]}</span>`).join('')}</div>`;
    if (T.meRest) { $id('rollBtn').textContent = '🌀 やすみ（つぎへ）'; }
  }
  function drawBoardView() { const T = st.trip, xs = T.pts.map(p => p[0]), ys = T.pts.map(p => p[1]), bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; setView(minSize(pad(bb, Math.max(bb[2], bb[3]) * .15 + 20), T.world === 'jp' ? 160 : 70)); }
  const tmsg = t => { const e = $id('tmsg'); if (e) e.innerHTML = t; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function stepTo(who, n) {   // 1マスずつ うごく。えき・くうこう を とおると とまって のりものに のる
    const T = st.trip, dir = Math.sign(n), tr = T.tr;
    for (let k = 0; k < Math.abs(n); k++) {
      const nx = Math.max(0, T[who] + dir);
      if (tr && !tr.ids && dir < 0 && nx > tr.s && nx < tr.e) break;   // うしろに もどる ときは のりものの みちには はいらない
      if (tr && tr.ids && dir < 0 && T[who] === tr.e) break;   // おりた あとは でんしゃに もどらない
      T[who] = nx; placeTokens(); snd(sTap); await wait(230);
      if (T[who] >= T.N) break;
      if (tr && dir > 0 && T[who] === tr.s) { if (tr.ids) await board(who); else await ride(who); break; }
      if (tr && tr.ids && dir > 0 && T[who] === tr.e) { await alight(who); break; }
    }
  }
  // のりものに のる：えき（くうこう）→ おりる ところ まで いっきに。モコの ときは まどから みえた ところ も
  // しんかんせん（ほんとうの えき を 1えきずつ すすむ）：のる・おりる
  async function board(who) {
    const T = st.trip, tr = T.tr, me = who === 'me', from = `${stName(T)}えき`;
    T.rides = (T.rides || 0) + (me ? 1 : 0); placeTokens(); beep(me ? 880 : 520, .12, .08);
    tmsg(me ? `🚄 ${from}に ついた！ <b>${tr.name}</b>に のるよ！` : `ド・ロボーも ${from}で しんかんせんに のった！`);
    if (me) say(`${from}に ついた！ ${tr.name}に のるよ`);
    await wait(me ? 1200 : 700);
  }
  async function alight(who) {
    const T = st.trip, me = who === 'me', to = `${stName(T, true)}えき`; placeTokens(); beep(me ? 660 : 440, .12, .08);
    tmsg(me ? `${to}に ついた！ しんかんせんを おりたよ` : `ド・ロボーも ${to}で おりた！`); if (me) say(`${to}に ついた！`);
    await wait(me ? 1000 : 600);
  }
  // しんかんせんで とまった えき：えきの なまえ と その けんの めいぶつ
  async function stopAt(i) {
    const T = st.trip, id = T.tr.ids[i - T.tr.s], pref = prefAt(T.pts[i]), items = pref ? placeItems(pref) : [], it = items.length ? items[Math.floor(Math.random() * items.length)] : null;
    tmsg(`🚄 <b>${RAIL_ST[id][0]}えき</b>${pref ? `（${placeName(pref)}）` : ''}${it ? `<br>まどから「${it[1]}」が みえたよ！ ${artSVG(it[0], 40)}` : ''}`);
    say(`${RAIL_ST[id][0]}えき。${it ? `まどから ${it[1]}が みえたよ` : ''}`);
    await wait(1400);
  }
  async function ride(who) {
    const T = st.trip, tr = T.tr, me = who === 'me', tk = $id(me ? 'tkMe' : 'tkRobo'), r = T.r, line = trLine(T), ids = tr.ids || [];
    T.rides = (T.rides || 0) + 1;
    const seen = me ? seenFrom(resample(line, 2)[1]) : null, vn = tr.name || VNAME[tr.kind], from = ids.length ? `${stName(T)}えき` : VPLACE[tr.kind];
    tmsg(me ? `${tr.kind === 'rail' ? '🚄' : '✈️'} ${from}に ついた！ <b>${vn}</b>に のるよ` : `ド・ロボーも ${vn}に のった！`);
    if (me) say(`${from}に ついた！ ${vn}に のるよ`);
    await wait(me ? 900 : 600);
    // えきと えきの あいだを こまかく わけて はしる
    const step = Math.max(plen(line) / 36, 2), fr = [];
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1], q = line[i], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
      for (let j = 0; j < n; j++) fr.push({ p: [p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n], q, st: j === 0 && i > 1 ? ids[i - 1] : null });
    }
    fr.push({ p: line[line.length - 1], q: line[line.length - 1], st: null });
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); $id('board').appendChild(g); if (tk) tk.style.opacity = '0';
    g.innerHTML = VEH[tr.kind] + `<g transform="translate(64 -30) scale(.32)">${me ? (typeof charInner === 'function' && typeof S !== 'undefined' ? charInner(T.with ? kzEq(T.with[0]) : S.equip, 'happy') : '') : roboIn()}</g>`;
    let lastA = 0, half = Math.floor(fr.length / 2);
    for (let i = 0; i < fr.length; i++) {
      const { p, q } = fr[i]; let a = lastA;
      if (q[0] !== p[0] || q[1] !== p[1]) a = lastA = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
      const flip = Math.abs(a) > 90;
      g.setAttribute('transform', `translate(${p[0]} ${p[1]}) rotate(${flip ? a + 180 : a}) scale(${flip ? -1 : 1} 1) translate(${-r * 2.5} ${-r * 2.2}) scale(${(r * 5 / 100).toFixed(4)})`);
      if (me && i === half && seen) { tmsg(`まどから <b>${seen.name}</b>の「${seen.item[1]}」が みえたよ！ ${artSVG(seen.item[0], 40)}`); say(`まどから ${seen.name}の ${seen.item[1]}が みえたよ`); }
      else if (me && fr[i].st && Math.abs(i - half) > 4) tmsg(`🚄 ${RAIL_ST[fr[i].st][0]}えき を とおるよ`);
      if (i % 3 === 0) beep(me ? 700 : 500, .05, .05);
      await wait(me ? 110 : 45);
    }
    T[who] = tr.e; g.remove(); if (tk) tk.style.opacity = ''; placeTokens();
    const to = ids.length ? `${stName(T, true)}えき` : VPLACE[tr.kind];
    tmsg(me ? `${to}で ${VNAME[tr.kind]}を おりたよ！` : `ド・ロボーも ${to}で おりた！`); if (me) say(`${to}に ついたよ`); await wait(me ? 800 : 500);
  }
  // のりものの まどから みえる ところ（みちの まんなかに いちばん ちかい けん・くに。すんでいる ところ と もくてきち いがい）
  function seenFrom(pt) {
    const T = st.trip; let best = null;
    for (const [id, f] of Object.entries(feat[T.world])) {
      if (id === T.home || id === T.dest || (T.world === 'w' && id === 'JPN' && /^JP-/.test(T.home))) continue;
      const items = placeItems(id); if (!items.length) continue;
      const x = f.lb && f.lb.inside ? f.lb.lx : f.o.lx, y = f.lb && f.lb.inside ? f.lb.ly : f.o.ly, dd = Math.hypot(x - pt[0], y - pt[1]);
      if (!best || dd < best.d) best = { d: dd, id, name: placeName(id), item: items[0] };
    }
    return best;
  }
  async function rollDie(max) { let n = 1; for (let k = 0; k < 7; k++) { n = 1 + (Math.random() * max | 0); const d = $id('dice'); if (d) d.innerHTML = dieSVG(n, 72); await wait(70); } st.trip.last = n; return n; }
  function tripQuiz(id) {   // その ばしょの もんだい（いま おぼえている レベルに あわせる）
    const T = st.trip, J = T.world === 'jp';
    if (!J && /^JP-/.test(id)) id = 'JPN';
    const pool = J ? JSTEPS.slice(0, maxIdx(JSTEPS) + 1).flatMap(x => x.ids) : STEPS.slice(0, maxIdx(STEPS) + 1).flatMap(x => x.ids);
    if (Math.random() < .4) { const known = pool.filter(x => minLv(x) >= 1 && x !== id); if (known.length) id = pick(known, 1)[0]; }
    const l = minLv(id), ts = J ? (l <= 1 ? ['good', 'name'] : ['goodpick', 'name', 'good']) : (l <= 1 ? ['wgood', 'flag'] : ['flag', 'flagpick', 'name']), t = ts[Math.random() * ts.length | 0], nc = l <= 1 ? 2 : 3;
    const all = J ? PREFS.map(p => p.id) : COUNTRIES.map(c => c.id), it = J ? pick(uniqItems(id), 1)[0] : null;
    const near = [...new Set([...pool, ...all])].filter(x => x !== id && !(it && ARTN[it[0]].has(x)));
    const q = { t, id, trip: true, learn: true, sk: QSK[t], lvl: l, choices: shuffle([id, ...pick(near.filter(x => pool.includes(x)).length >= nc - 1 ? near.filter(x => pool.includes(x)) : near, nc - 1)]) };
    if (J) { q.view = (stepOf(id) || { ids: [id] }).ids; if (t === 'good') q.good = { art: it[0], name: it[1], q: `「${it[1]}」で ゆうめいなのは どこの けん？` }; if (t === 'goodpick') { q.items = { [id]: it }; for (const k of q.choices) if (k !== id) q.items[k] = pick(uniqItems(k).filter(a => !ARTN[a[0]].has(id)), 1)[0] || pick(PREF_INFO[k], 1)[0]; } }
    return q;
  }
  const runQuiz = q => new Promise(ok => { st.quiz = { kind: 'trip', qs: [q], i: 0, first: 0, got: [], seen: [], onDone: res => { ok(res); } }; show(); });
  async function roll() {
    const T = st.trip; if (!T || T.busy) return; T.busy = true; $id('rollBtn').disabled = true;
    if (T.meRest) { T.meRest = 0; tmsg('🌀 あらしで 1かい やすみ…'); await wait(800); }
    else {
      const n = await rollDie(6); tmsg(`<b>${n}</b> が でた！`); say(String(n)); await stepTo('me', n);
      if (T.me >= T.N) return finish(true);
      const k = T.sq[T.me];
      if (k === 'ride' && T.tr && T.tr.ids) await stopAt(T.me);
      else if (k === 'quiz' || k === 'trick') {
        tmsg(k === 'quiz' ? '❓ クイズ！ せいかいで 2マス すすむよ' : '❗ ド・ロボーの いたずら！ クイズに せいかいすれば ふせげるよ'); await wait(900);
        const ok = await runQuiz(tripQuiz(T.dest)); drawBoardTurn(); $id('rollBtn').disabled = true;
        if (k === 'quiz' && ok) { tmsg('せいかい！ 2マス すすむ！'); await stepTo('me', 2); }
        else if (k === 'trick' && !ok) { tmsg('ド・ロボーに 1マス もどされた！'); await stepTo('me', -1); }
        else tmsg(k === 'trick' ? 'いたずらを ふせいだ！' : 'ざんねん。つぎ がんばろう');
        if (T.me >= T.N) return finish(true);
      } else if (k === 'star') { addStars(1); tmsg('⭐ ＋1！'); }
      else if (k === 'jet') { tmsg('≫ ジェット！ 3マス すすむ！'); await wait(400); await stepTo('me', 3); if (T.me >= T.N) return finish(true); }
      else if (k === 'storm') { T.meRest = 1; tmsg('〜 あらし！ つぎは 1かい やすみ'); }
      await wait(700);
    }
    // ド・ロボーの ばん
    if (T.roboRest) { T.roboRest = 0; tmsg('ド・ロボーは あらしで やすみ！'); await wait(800); }
    else {
      tmsg('ド・ロボーの ばん…'); await wait(500);
      const n = await rollDie(roboOf().max); tmsg(`ド・ロボーは <b>${n}</b>`); await stepTo('robo', n);
      if (T.robo >= T.N) return finish(false);
      const k = T.sq[T.robo];
      if (k === 'jet') { tmsg('ド・ロボーが ジェットで 3マス！'); await stepTo('robo', 3); if (T.robo >= T.N) return finish(false); }
      else if (k === 'quiz' && roboOf().quiz && Math.random() < .5) { tmsg('ド・ロボーが クイズに せいかい！ 2マス すすんだ'); await stepTo('robo', 2); if (T.robo >= T.N) return finish(false); }
      else if (k === 'storm') { T.roboRest = 1; tmsg('ド・ロボーは あらしに あった！'); }
      await wait(500);
    }
    T.busy = false; P.trip = T; saveP(); drawBoardTurn(T.meRest ? 'あらしで やすみ。つぎへ を おしてね' : `${T.with ? 'ふたり' : 'モコ'}の ばん！ サイコロを ふってね`);
  }
  async function finish(win) {
    const T = st.trip; T.busy = false; P.trip = null; goalDone();
    if (!win) {
      P.trips.lose = (P.trips.lose || 0) + 1; saveP(); $id('worldTabs').classList.remove('lock');
      const items = placeItems(T.dest).slice(0, 2);
      say('ド・ロボーに さきを こされた');
      const kz = kzTripEnd(T, false); st.pair = T.with || null;
      showPop(`<h3>ド・ロボーに さきを こされた！</h3>${kz}<div class="robo pop">${roboSVG(90)}</div><p>「${placeName(T.dest)}の おみやげは ${kzFin() ? 'みんなで わけるロボー！' : 'ぼくが もらうロボー！'}」</p>
        <div class="info"><div class="qart">${badge(T.dest, 110)}</div><b>${placeName(T.dest)}</b><div class="goods">${items.map(([a, t]) => `<div>${artSVG(a, 56)}<span>${t}</span></div>`).join('')}</div></div>
        <div class="btns"><button class="big gray" data-act="czTrip">メニュー</button><button class="big" data-act="czBoard" data-arg="${T.mode}|${T.dest}">もういちど</button></div>`);
      if (kz) kzWide(); return;
    }
    tmsg('とうちゃく！'); await wait(500);
    // にゅうこく（こっき・めいぶつを えらぶ）
    const J = T.world === 'jp' || /^JP-/.test(T.dest), d = T.world === 'w' && /^JP-/.test(T.dest) ? null : T.dest;
    if (d && (J ? PREF_INFO[d] : FLAG[d])) {
      side.querySelector('#tmsg') && tmsg(J ? 'まちの いりぐちで クイズ！' : 'くうこうで にゅうこく チェック！'); await wait(700);
      const q = { id: d, trip: true, learn: true, lvl: minLv(d), view: (stepOf(d) || { ids: [d] }).ids };
      if (J) { const it = pick(uniqItems(d), 1)[0]; Object.assign(q, { t: 'goodpick', sk: QSK.goodpick, items: { [d]: it } }); q.choices = shuffle([d, ...pick(PREFS.map(p => p.id).filter(x => x !== d && !ARTN[it[0]].has(x)), 2)]); for (const k of q.choices) if (k !== d) q.items[k] = pick(uniqItems(k).filter(a => !ARTN[a[0]].has(d)), 1)[0] || pick(PREF_INFO[k], 1)[0]; }
      else { Object.assign(q, { t: 'flagpick', sk: QSK.flagpick }); q.choices = shuffle([d, ...pick(COUNTRIES.map(c => c.id).filter(x => x !== d), 2)]); }
      await runQuiz(q);
    }
    P.trips.win = (P.trips.win || 0) + 1; addStars(3);
    const it = placeItems(T.dest)[0], isNew = !P.souv.includes(T.dest);
    if (isNew) P.souv.push(T.dest);
    if (T.mode === 'move') P.home = T.dest;
    saveP(); $id('worldTabs').classList.remove('lock');
    const hi = GREET[T.dest] || (/^JP-/.test(T.dest) ? 'ようこそ' : 'ハロー');
    say(`${hi}！ ${placeName(T.dest)}に ついたよ`);
    const kz = kzTripEnd(T, true); st.pair = T.with || null;
    showPop(`<h3>${placeName(T.dest)}に とうちゃく！ 🎉</h3>${kz}<div class="qart">${badge(T.dest, 120)}</div>
      <p class="greet">「${hi}！」</p>
      ${it ? `<div class="goods">${artSVG(it[0], 80)}</div><p>${isNew ? `おみやげ「${it[1]}」を もらった！<br>` : ''}⭐＋3</p>` : '<p>⭐＋3</p>'}
      ${T.mode === 'move' ? `<p><b>${placeName(T.dest)}に ひっこしたよ！</b><br>まちの けしきが かわるよ</p>` : ''}
      <div class="btns"><button class="big gray" data-act="czTrip">メニュー</button><button class="big" data-act="czTripGo" data-arg="trip">つぎの りょこう</button></div>`);
    if (kz) kzWide();
  }
  function shelf() {
    snd(sTap);
    showPop(`<h3>🎁 おみやげ だな</h3>${P.souv.length ? `<div class="shelf">${P.souv.map(id => { const it = placeItems(id)[0]; return `<div>${it ? artSVG(it[0], 56) : badge(id, 56)}<span>${placeName(id)}</span></div>`; }).join('')}</div>` : '<p>まだ ないよ。りょこうで もらおう！</p>'}
      <div class="btns"><button class="big" data-act="close">とじる</button></div>`);
  }

  /* ---------- ボタン ---------- */
  Object.assign(ACT, {
    close: () => closePop(),
    czStart: k => start(k),
    czLook: g => look(g),
    czGlobe: () => {
      if (!st.look && !st.quiz) { st.globe = !!gObj(); return look('all'); }   // メニュー から：「ちずを みる」を ちきゅうぎ で
      snd(sTap); st.gPrev = null; st.globe = !st.globe; if (st.globe && !gObj()) st.globe = false; if (st.look) return look(st.look); gSync(); if (globe && globe.on && st.q) globe.focusBox(qView(st.q));
    },
    czAns: (k, b) => answer(k, b),
    czNext: () => next(),
    czQuit: () => { snd(sTap); const z = st.quiz; if (z && z.ct) return showPop(`<h3>テストを やめる？</h3><div>ここまでの こたえは きろく されないよ</div><div class="btns"><button class="big gray" data-act="close">つづける</button><button class="big" data-act="czCtQuit">やめる</button></div>`); if (z && z.onDone) { st.quiz = null; st.q = null; return z.onDone(false); } try { if (st.quiz && typeof LH !== 'undefined') LH.endSession(); } catch (e) { } if (z && z.step != null) return stepMenu(z.step); home(); },
    czMenu: () => { closePop(); home(); },
    czTests: () => testMenu(),
    // したの タブ：すごろくの とちゅうは のこして、クイズは おわりに する
    czNav: v => {
      closePop(); if (st.trip && st.trip.busy) return;
      if (st.trip) { P.trip = st.trip; saveP(); }
      try { if (st.quiz && typeof LH !== 'undefined') LH.endSession(); } catch (e) { }
      if (v === 'tests') testMenu(); else if (v === 'look') openLook(); else { snd(sTap); home(); }
    },
    czCtQuit: () => { closePop(); ctStop(); testMenu(); },
    ctready: a => { const [key, p] = String(a).split('|'); ctReadyPop(key, p === 'p'); },
    ctstart: a => { closePop(); const [key, p] = String(a).split('|'); ctStart(key, p === 'p'); },
    tsug: tid => { closePop(); testMenu(tid); },
    czAgain: k => { closePop(); start(k); },
    czSay: id => say(nameOf(id) || WORLD_NAME[id]),
    czLearn: () => { closePop(); learnMenu(); },
    czStep: i => { closePop(); stepMenu(+i); },
    czMeet: a => { const [i, j] = String(a).split('|').map(Number); meet(i, j || 0); },
    czPass: () => { closePop(); passport(); },
    czInfo: id => { closePop(); infoPop(id); },
    czItem: a => itemPop(a),
    czSayT: t => say(decodeURIComponent(t)),
    czTrip: () => { st.pair = null; tripMenu(); },
    czHome: w => homePick(w),
    czTripGo: m => { closePop(); if (m === 'move') st.pair = null; roulette(m); },
    czKz: () => kzTripMenu(), czKzGo: d => kzTripGo(d), czKzRes: () => { const r = st.kzRes; kzTripMenu(r.a, r.b); kzResult(r); },
    czBoard: a => { closePop(); const [m, d] = String(a).split('|'); clearBoard(); startBoard(m, d); },
    czRoll: () => roll(),
    czTripStop: () => { if (st.trip && st.trip.busy) return; P.trip = st.trip; saveP(); toast('つづきは「つづきから」で できるよ'); tripMenu(); },
    czShelf: () => shelf(),
    czSayP: id => say(placeName(id)),
    czWlv: k => { snd(sTap); P.wlv = k === 'hard' ? 'hard' : 'easy'; saveP(); const y = side.scrollTop; home(); side.scrollTop = y; },
    czRobo: k => { if (ROBO[k]) { P.robo = k; saveP(); } tripMenu(); },
  });
  $id('worldTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-world]'); if (!b || st.quiz || b.dataset.world === st.world) return;
    snd(sTap); const lk = st.look; st.world = b.dataset.world; lk ? openLook() : home();
  });
  window.addEventListener('resize', () => { if (st.target) setView(st.target, true); const l = st.lab; if (st.look || l) { lookLabels(st.view); st.lab = l; } });

  if (/[?&#]w(orld)?=w\b/.test(location.href)) st.world = 'w';
  if (typeof S !== 'undefined' && $id('pts')) $id('pts').textContent = S.points;
  home();
  { const m = /^#kz=(\w*)\|?(\w*)/.exec(decodeURIComponent(location.hash)); if (m) { history.replaceState(null, '', location.pathname); kzTripMenu(m[1], m[2]); } }
  if (/#tests\b/.test(location.href)) testMenu(null, true);
  window.__cz = { makeQuiz, hardIds, sameItem,  get globe() { return globe; }, st, P, feat, ctEnd, makeCT, makeCTW, answer: k => answer(k, side.querySelector(`.choices [data-arg="${k}"]`)), start, home, minLv, lvOf, destPool, roll, newBoard };
  document.body.dataset.ready = '1';
})();
