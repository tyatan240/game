/* モコの おえかき：かいた えが「おえかきの たまご」に なって ペットに なる（docs/oekaki-spec.md）
   core.js（S・save・showPop・ACT）と pet.js（petArtGet/petArtPut・eggSVG・petSVG）の あとに よむ
   え は ops（ペン・けしゴム・ぬる・スタンプ）の ならび。まいかい さいしょから かきなおす */
'use strict';
(() => {
  if (typeof goalGate === 'function' && goalGate('おえかき')) return;   // きょうの もくひょうが ぜんぶ おわってから
  const N = 512, cv = document.getElementById('cv'), ctx = cv.getContext('2d', { willReadFrequently: true }), ui = document.getElementById('ui'), uctx = ui.getContext('2d');
  const COLORS = ['#4a3a3a', '#ffffff', '#ff5a5a', '#ff9ec0', '#ffb347', '#ffd34f', '#b6e36a', '#5ac87a', '#7fd6e8', '#5a9fe0', '#a98ae8', '#c99a6c', '#8a8a8a', '#ffd9b8'];
  const st = { ops: [], sel: -1, tool: 'pen', w: 14, color: '#ff9ec0', scat: 'body', stamp: null, guide: true };
  const $id = id => document.getElementById(id);
  const toast = t => { const e = $id('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { e.hidden = true; }, 1800); };

  /* ---------- スタンプの え（いろごとに Image を つくって おく）---------- */
  const imgs = new Map();
  const stampW = o => o.s * (100 + 2 * (o.g || 0)) / 100;   // ふたつで ひとくみ は あいだの ぶん ひろい
  function stampImg(id, c, g = 0) {
    const key = id + '|' + c + '|' + g; let im = imgs.get(key);
    if (!im) { im = new Image(); im.onload = () => draw(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(stampSVG(id, c, 100, g)); imgs.set(key, im); }
    return im;
  }

  /* ---------- かく ---------- */
  function strokePath(g, pts) {
    g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 1) g.lineTo(pts[0][0] + .1, pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
    if (pts.length > 1) g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    g.stroke();
  }
  function drawOp(o) {
    if (o.t === 'base') { if (o.img.complete) ctx.drawImage(o.img, 0, 0, N, N); return; }
    if (o.t === 'pen' || o.t === 'erase') {
      ctx.save(); ctx.globalCompositeOperation = o.t === 'erase' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = o.c || '#000'; ctx.lineWidth = o.w; ctx.lineCap = ctx.lineJoin = 'round'; strokePath(ctx, o.pts); ctx.restore(); return;
    }
    if (o.t === 'fill') return flood(o.x, o.y, o.c);
    if (o.t === 'stamp') {
      const im = stampImg(o.id, o.c, o.g || 0); if (!im.complete || !im.naturalWidth) return;
      const w = stampW(o);
      ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.r * Math.PI / 180); ctx.scale(o.f ? -1 : 1, 1); ctx.drawImage(im, -w / 2, -o.s / 2, w, o.s); ctx.restore();
    }
  }
  function draw() {
    ctx.clearRect(0, 0, N, N); for (const o of st.ops) drawOp(o);
    uctx.clearRect(0, 0, N, N);
    const o = st.ops[st.sel];
    if (o && o.t === 'stamp') { uctx.save(); uctx.translate(o.x, o.y); uctx.rotate(o.r * Math.PI / 180); uctx.strokeStyle = '#ff6b9a'; uctx.lineWidth = 3; uctx.setLineDash([10, 8]); uctx.strokeRect(-stampW(o) / 2, -o.s / 2, stampW(o), o.s); uctx.restore(); }
  }
  // ぬる：おなじ いろの ところを ひろげて ぬる（ふちの すきまが でないよう 1px ふとらせる）
  function flood(x0, y0, col) {
    x0 = Math.round(x0); y0 = Math.round(y0); if (x0 < 0 || y0 < 0 || x0 >= N || y0 >= N) return;
    const im = ctx.getImageData(0, 0, N, N), d = im.data, i0 = (y0 * N + x0) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
    const n = parseInt(col.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    const same = i => t[3] < 40 ? d[i + 3] < 40 : Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) + Math.abs(d[i + 3] - t[3]) < 90;
    const mark = new Uint8Array(N * N), stack = [y0 * N + x0]; mark[y0 * N + x0] = 1;
    while (stack.length) {
      const p = stack.pop(), x = p % N, y = (p - x) / N;
      for (const q of [x > 0 ? p - 1 : -1, x < N - 1 ? p + 1 : -1, y > 0 ? p - N : -1, y < N - 1 ? p + N : -1]) if (q >= 0 && !mark[q] && same(q * 4)) { mark[q] = 1; stack.push(q); }
    }
    const grow = mark.slice();
    for (let p = 0; p < N * N; p++) if (mark[p]) { const x = p % N; if (x > 0) grow[p - 1] = 1; if (x < N - 1) grow[p + 1] = 1; if (p >= N) grow[p - N] = 1; if (p < N * N - N) grow[p + N] = 1; }
    for (let p = 0; p < N * N; p++) if (grow[p]) { const i = p * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
    ctx.putImageData(im, 0, 0);
  }

  /* ---------- ゆびの うごき ---------- */
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * N / r.width, (e.clientY - r.top) * N / r.height]; };
  const inStamp = (o, x, y) => { const a = -o.r * Math.PI / 180, dx = x - o.x, dy = y - o.y, rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a); return Math.abs(rx) < stampW(o) / 2 && Math.abs(ry) < o.s / 2; };
  let drag = null;
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); cv.setPointerCapture(e.pointerId); const [x, y] = pos(e);
    if (st.tool === 'pen' || st.tool === 'erase') { selectStamp(-1); const o = { t: st.tool, c: st.color, w: st.w, pts: [[x, y]] }; st.ops.push(o); drag = { o }; draw(); return; }
    if (st.tool === 'fill') {
      selectStamp(-1); st.ops.push({ t: 'fill', x, y, c: st.color }); draw(); changed(); if (typeof sTap === 'function') sTap();
      if (ctx.getImageData(1, 1, 1, 1).data[3] > 10) toast('まわりを ぬると しかくい ペットに なるよ（もどす で もどせるよ）');
      return;
    }
    // スタンプ：えらんでいる スタンプを うごかす → したで えらんだ スタンプを おく（armed）→ おいた スタンプを えらぶ
    let i = st.sel >= 0 && inStamp(st.ops[st.sel], x, y) ? st.sel : -1;
    if (i < 0 && !st.armed) for (let k = st.ops.length - 1; k >= 0; k--) if (st.ops[k].t === 'stamp' && inStamp(st.ops[k], x, y)) { i = k; break; }
    if (i < 0) {
      if (!st.stamp || !st.armed) return toast('スタンプを えらんでね');
      st.ops.push({ t: 'stamp', id: st.stamp, c: st.color, x, y, s: st.stamp.startsWith('b_') ? 280 : 150, r: 0, f: false }); i = st.ops.length - 1; if (typeof sTap === 'function') sTap();
    }
    selectStamp(i); const o = st.ops[i]; drag = { o, dx: x - o.x, dy: y - o.y, stamp: true }; draw();
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return; const [x, y] = pos(e);
    if (drag.stamp) { drag.o.x = Math.max(0, Math.min(N, x - drag.dx)); drag.o.y = Math.max(0, Math.min(N, y - drag.dy)); draw(); return; }
    const pts = drag.o.pts, l = pts[pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) < 2) return;
    pts.push([x, y]);
    // さいごの ところだけ かく（はやい）
    ctx.save(); ctx.globalCompositeOperation = drag.o.t === 'erase' ? 'destination-out' : 'source-over'; ctx.strokeStyle = drag.o.c; ctx.lineWidth = drag.o.w; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
  });
  const up = () => { if (!drag) return; drag = null; draw(); changed(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  /* ---------- スタンプの へんしゅう ---------- */
  function selectStamp(i) {
    st.sel = i; $id('sedit').hidden = i < 0;
    const o = st.ops[i], pr = !!(o && o.t === 'stamp' && STAMP[o.id] && STAMP[o.id].pr);
    for (const b of document.querySelectorAll('#sedit .pr')) b.hidden = !pr;
    draw();
  }
  $id('sedit').addEventListener('click', e => {
    const b = e.target.closest('[data-se]'), o = st.ops[st.sel]; if (!b || !o) return;
    const k = b.dataset.se;
    if (k === 'small') o.s = Math.max(40, o.s / 1.2); if (k === 'big') o.s = Math.min(560, o.s * 1.2);
    if (k === 'rot') o.r = (o.r + 15) % 360; if (k === 'flip') o.f = !o.f; if (k === 'color') o.c = st.color;
    if (k === 'apart' || k === 'near') {
      const g = (o.g || 0) + (k === 'apart' ? 4 : -4);
      if (g > PAIR_MAX || g < PAIR_MIN) return toast(k === 'apart' ? 'これ いじょう はなれないよ' : 'これ いじょう ちかく ならないよ');
      o.g = g;
    }
    if (k === 'del') { st.ops.splice(st.sel, 1); selectStamp(-1); changed(); return; }
    if (k === 'ok') { st.armed = false; selectStamp(-1); renderStamps(); changed(); return; }
    if (typeof sTap === 'function') sTap(); draw(); changed();
  });

  /* ---------- どうぐ・いろ・スタンプの えらびかた ---------- */
  function setTool(b) {
    st.tool = b.dataset.tool; if (b.dataset.w) st.w = +b.dataset.w;
    document.querySelectorAll('#tools [data-tool]').forEach(x => x.classList.toggle('on', x === b));
    $id('stamps').hidden = st.tool !== 'stamp'; if (st.tool !== 'stamp') selectStamp(-1); else renderStamps();
  }
  $id('tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) { setTool(b); if (typeof sTap === 'function') sTap(); } });
  $id('colors').innerHTML = COLORS.map(c => `<button style="background:${c}" data-c="${c}" aria-label="いろ" class="${c === st.color ? 'on' : ''}"></button>`).join('');
  $id('colors').addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; st.color = b.dataset.c;
    document.querySelectorAll('#colors button').forEach(x => x.classList.toggle('on', x === b));
    const o = st.ops[st.sel]; if (o && o.t === 'stamp' && STAMP[o.id].col) { o.c = st.color; draw(); changed(); }
    if (st.tool === 'stamp') renderStamps();
  });
  function renderStamps() {
    $id('scats').innerHTML = STAMP_CATS.map(([k, n]) => `<button data-sc="${k}" class="${k === st.scat ? 'on' : ''}">${n}</button>`).join('');
    $id('sgrid').innerHTML = STAMPS.filter(s => s.cat === st.scat).map(s => `<button data-st="${s.id}" class="${s.id === st.stamp && st.armed ? 'on' : ''}">${stampSVG(s.id, st.color, 40)}${s.name}</button>`).join('');
  }
  $id('stamps').addEventListener('click', e => {
    const c = e.target.closest('[data-sc]'); if (c) { st.scat = c.dataset.sc; renderStamps(); return; }
    const b = e.target.closest('[data-st]'); if (!b) return; st.stamp = b.dataset.st; st.armed = true; selectStamp(-1); renderStamps(); toast('がようしを タップして おいてね'); if (typeof sTap === 'function') sTap();
  });
  $id('undoBtn').addEventListener('click', () => {
    if (!st.ops.length || (st.ops.length === 1 && st.ops[0].t === 'base')) return toast('もう もどせないよ');
    st.ops.pop(); if (st.sel >= st.ops.length) selectStamp(-1); draw(); changed(); if (typeof sTap === 'function') sTap();
  });
  $id('clearBtn').addEventListener('click', () => showPop(`<h3>ぜんぶ けす？</h3><p>いま かいている えが ぜんぶ きえるよ<br><small class="muted">（ペットに した えは きえないよ）</small></p><div class="btns"><button class="big gray" data-act="close">やめる</button><button class="big" data-act="oeClear">けす</button></div>`));
  $id('guideBtn').addEventListener('click', () => { st.guide = !st.guide; $id('guide').classList.toggle('hide', !st.guide); $id('guideBtn').classList.toggle('off', !st.guide); });

  /* ---------- とちゅう ほぞん（IndexedDB の draft）---------- */
  let draftT = 0;
  function changed() { clearTimeout(draftT); draftT = setTimeout(saveDraft, 1200); }
  async function saveDraft() {
    const v = await petArtGet(); v.draft = st.ops.length ? { png: cv.toDataURL('image/png') } : null;
    try { await petArtPut(v); } catch (e) { }
  }
  async function loadDraft() {
    const v = await petArtGet(); if (!v.draft || !v.draft.png) return;
    const img = new Image(); img.onload = () => draw(); img.src = v.draft.png; st.ops = [{ t: 'base', img }];
  }

  /* ---------- できた！ → なまえ・おおきさ → おえかきの たまご ---------- */
  // えの ある ところを きりとって 256×256 に（まわりに すこし よゆう）
  function exportPNG() {
    selectStamp(-1); draw();
    const d = ctx.getImageData(0, 0, N, N).data; let x0 = N, y0 = N, x1 = -1, y1 = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const w = x1 - x0 + 1, h = y1 - y0 + 1, side = Math.max(w, h) * 1.08, cx = (x0 + x1) / 2, out = document.createElement('canvas'); out.width = out.height = 256;
    const g = out.getContext('2d'), sc = 256 / side;
    // あしもと（した）に そろえる：よこは まんなか、たては したに つける
    g.drawImage(cv, x0, y0, w, h, (256 - w * sc) / 2, 256 - h * sc - 256 * .02, w * sc, h * sc);
    return out.toDataURL('image/png');
  }
  let pending = null;
  function donePop() {
    const png = pending.png, sz = pending.size;
    showPop(`<h3>ペットに する</h3><img class="oprev" src="${png}" alt="">
      <p style="margin:6px 0 2px">なまえ（5もじ まで）</p><input id="oeName" maxlength="5" value="${petEsc(pending.name)}" placeholder="なまえ">
      <div class="pet-names">${PET_NAMES.map(n => `<button data-act="oeNamePick" data-arg="${n}">${n}</button>`).join('')}</div>
      <p style="margin:8px 0 0">おおきさ</p><div class="osizes">${Object.entries(PET_SIZE).map(([k, v]) => `<button class="${k === sz ? 'on' : ''}" data-act="oeSize" data-arg="${k}"><span class="sz"><img src="${png}" alt="" style="width:${Math.round(60 * v.k)}px;height:${Math.round(60 * v.k)}px"></span>${v.name}</button>`).join('')}</div>
      <div class="btns"><button class="big gray" data-act="close">もどる</button><button class="big" data-act="oeMake">たまごに する！</button></div>`);
  }
  $id('doneBtn').addEventListener('click', () => {
    const png = exportPNG(); if (!png) return toast('なにか かいてね！');
    pending = { png, size: 'm', name: '' }; donePop(); if (typeof sTap === 'function') sTap();
  });
  async function makeEgg() {
    if (!pending) return closePop();
    const nm = $id('oeName'); pending.name = (nm && nm.value.trim().slice(0, 5)) || '';
    const id = 'a' + Date.now().toString(36), v = await petArtGet();
    v.arts[id] = { png: pending.png, at: Date.now() }; v.draft = null;
    try { await petArtPut(v); } catch (e) { return showPop('<h3>ほぞん できなかったよ</h3><p>もう いちど ためしてね</p><div class="btns"><button class="big" data-act="close">とじる</button></div>'); }
    const p = S.pet; p.started = true;
    p.eggs.push({ kind: 'draw', art: id, size: pending.size, name: pending.name, warm: 0, last: '', at: Date.now() }); save();
    const egg = p.eggs[p.eggs.length - 1]; pending = null; st.ops = []; selectStamp(-1); draw();
    if (typeof sBuy === 'function') sBuy();
    showPop(`<div class="pet-pop"><h3>おえかきの たまごが できた！</h3>${eggSVG(egg, 120)}<p>おうちに とどけたよ。<br>べんきょうした 日 ${EGG_DAYS}日で かえるよ！${p.eggs.length > 1 ? `<br><small class="muted">（たまごは じゅんばんに かえるよ。いま ${p.eggs.length}こ）</small>` : ''}</p>
      <div class="btns"><button class="big gray" data-act="close">もっと かく</button><a class="big" href="../index.html">おうちへ</a></div></div>`);
  }

  /* ---------- えの いちらん ---------- */
  async function gallery() {
    const v = await petArtGet(), p = S.pet, ids = Object.keys(v.arts).sort((a, b) => v.arts[b].at - v.arts[a].at);
    const who = id => { const pt = p.pets.find(x => x.art === id); if (pt) return { t: petEsc(pt.name || 'ペット'), pt }; return p.eggs.some(x => x.art === id) ? { t: 'たまご' } : { t: '' }; };
    showPop(`<h3>🖼️ えの いちらん</h3>${ids.length ? `<div class="ogal">${ids.map(id => { const w = who(id); return `<button ${w.pt ? `data-act="petOpen" data-arg="${w.pt.id}"` : ''}><img src="${v.arts[id].png}" alt="">${w.t}</button>`; }).join('')}</div>` : '<p>まだ ないよ。かいて「できた！」を おしてね</p>'}
      <div class="btns"><button class="big gray" data-act="close">とじる</button></div>`);
  }
  $id('galBtn').addEventListener('click', gallery);

  Object.assign(ACT, {
    close: () => closePop(),
    oeClear: () => { st.ops = []; selectStamp(-1); draw(); closePop(); changed(); },
    oeNamePick: n => { const i = $id('oeName'); if (i) i.value = n; },
    oeSize: k => { if (!pending) return; const i = $id('oeName'); if (i) pending.name = i.value; pending.size = k; donePop(); if (typeof sTap === 'function') sTap(); },
    oeMake: () => makeEgg(),
  });
  // pet.js の petClose は render() を よぶ（ここでは なにも しない）
  loadDraft().then(draw);
  window.__oe = { st, draw, exportPNG, makeEgg, gallery, flood, get pending() { return pending; }, set pending(v) { pending = v; } };
  document.body.dataset.ready = '1';
})();
