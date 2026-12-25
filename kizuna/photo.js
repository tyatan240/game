/* モコの キズナ：ふたりの しゃしん・おそろいの かざり・おもいで アルバム（docs/kizuna-spec.md §19）。view.js の あとに よむ
   こころの とも（Lv4）に なると「しゃしんやさん」で かざり（core.js の PINS）と ばしょを えらんで 1まい とる。なんどでも とりなおせる（1くみ 1まい）
   みた キズナトークも しゃしんに なる（S.kizuna.talks から つくる。ほぞんは ふえない）
   ほぞん：S.kizuna.pics = { 'a|b': { at, bg, pin, eq:{キャラid:{outfit,hat,acc}} } }・S.kizuna.wear = { キャラid: 'a|b' }（いま つけて いる かざり） */
'use strict';
const KZ_SPOTS = [['park', '🌳', 'こうえん'], ['room', '🏠', 'おへや'], ['town', '🏘️', 'まち'], ['sea', '🌊', 'うみ'], ['sky', '☁️', 'そら'], ['night', '🌙', 'よる'], ['shop', '🍎', 'おみせ']];
const KZ_BEST = KZ_LV.length - 1;
const kzPics = () => S.kizuna.pics;
const kzCanPic = (a, b) => a !== b && kzHas(a) && kzHas(b) && kzLv(a, b) >= KZ_BEST;
// こころの ともに なったのに まだ しゃしんを とって いない くみ
const kzNoPic = () => Object.keys(S.kizuna.p).map(k => k.split('|')).filter(([a, b]) => kzCanPic(a, b) && !kzPics()[kzKey(a, b)]);
const kzDate = at => { const d = new Date(at); return `${d.getMonth() + 1}がつ ${d.getDate()}にち`; };
const kzWorn = k => k.split('|').every(c => S.kizuna.wear[c] === k);

/* ---------- しゃしんの え：しろい わく（こころの ともは にじの わく）---------- */
const KZ_RAIN = ['#ff9aa8', '#ffc27a', '#ffe680', '#a8e6a0', '#8fd0ff', '#c8a8ff'];
function kzPhotoSVG(P) {
  const ch = (c, x, flip) => `<g transform="translate(${x + (flip ? 72 : -72)} 24) scale(${flip ? -.72 : .72} .72)">${charInner({ ...KZ_NONE, ...(P.eq ? P.eq[c] : kzEq(c)), char: c, pin: P.pin || '' }, 'happy')}</g>`;
  const hole = 'M0 0 H340 V262 H0Z M12 12 V212 H328 V12Z';
  return `<svg viewBox="0 0 340 262" class="kz-photo" role="img" aria-label="${KZ_CH[P.a].n}と ${KZ_CH[P.b].n}の しゃしん"><g transform="translate(10 12)">${kzBg(P.bg)}${ch(P.a, 106, false)}${ch(P.b, 214, true)}</g>
    <path d="${hole}" fill="#fff" fill-rule="evenodd"/>${P.pin ? `${KZ_RAIN.map((c, i) => `<rect x="${2 + i}" y="${2 + i}" width="${336 - i * 2}" height="${258 - i * 2}" rx="${10 - i}" fill="none" stroke="${c}" stroke-width="1.6"/>`).join('')}<g transform="translate(34 236)">${pinArt(P.pin)}</g><g transform="translate(306 236)">${pinArt(P.pin)}</g>` : '<rect x="1" y="1" width="338" height="260" rx="6" fill="none" stroke="#e4dcea" stroke-width="2"/>'}
    <text x="170" y="236" text-anchor="middle" font-size="17" font-weight="800" fill="#6a4a7a">${P.t}</text><text x="170" y="252" text-anchor="middle" font-size="12" font-weight="800" fill="#7a6a86">${kzDate(P.at)}</text></svg>`;
}
// アルバムの 1まい。id＝'a|b'（ふたりの しゃしん）か トークの id
function kzPhotoOf(id) {
  const p = kzPics()[id], ks = id.split('|');
  if (p && KZ_CH[ks[0]] && KZ_CH[ks[1]]) return { id, best: true, a: ks[0], b: ks[1], t: 'ずっと こころの とも', ...p };
  const tk = S.kizuna.talks[id], m = KZ_MYST.find(x => x.id === id), t = tk && (m ? kzMystTalk(m) : KZ_TALK[id]);
  return t ? { id, a: t.pair[0], b: t.pair[1], t: t.t, bg: t.bg, at: tk.at } : null;
}
const kzPhotos = f => [...Object.keys(kzPics()), ...Object.keys(S.kizuna.talks)].map(kzPhotoOf).filter(p => p && (!f || kzKey(p.a, p.b) === f)).sort((x, y) => (y.best ? 1 : 0) - (x.best ? 1 : 0) || y.at - x.at);

/* ---------- いりぐち ---------- */
const kzShotBtn = (a, b) => `<button class="kz-ready" data-act="kzStudio" data-arg="${a}|${b}">📷 ${KZ_CH[a].n}と ${KZ_CH[b].n}の しゃしんを とろう！</button>`;
const kzAlbumBtn = () => { const no = kzNoPic()[0]; return no ? kzShotBtn(...no) : `<button class="big sub kz-in" data-act="kzPhotos">📷 おもいで アルバム（${kzPhotos().length}まい）</button>`; };
// ふたりの がめんに だす：とれる・とった・あと いくつ
function kzPicBox(a, b) {
  const k = kzKey(a, b), n = kzN(a, b), need = KZ_LV[KZ_BEST][0];
  if (kzPics()[k]) return `<button class="kz-shot" data-act="kzPhoto" data-arg="${k}">${kzPhotoSVG(kzPhotoOf(k))}</button>`;
  if (kzCanPic(a, b)) return kzShotBtn(a, b);
  return `<div class="kz-tl">🔒 ふたりの しゃしんと おそろいの かざり<small>${KZ_LV[KZ_BEST][1]}まで あと ${need - n}</small></div>${ADMIN() ? `<button class="big sub kz-in" data-act="kzStudio" data-arg="${a}|${b}">📷 ためしに とる（管理者モード）</button>` : ''}`;
}

/* ---------- しゃしんやさん ---------- */
let kzS = null;
function kzStudio(arg) {
  const [a, b] = String(arg).split('|'); if (!KZ_CH[a] || !KZ_CH[b]) return kzPhotosPop(0); if (!kzCanPic(a, b) && !(ADMIN() && kzHas(a) && kzHas(b))) return kzPair(`${a}|${b}`);
  const [x, y] = kzKey(a, b).split('|'), old = kzPics()[kzKey(a, b)] || {}; kzStop();
  kzS = { a: x, b: y, pin: PINS[old.pin] ? old.pin : Object.keys(PINS)[0], bg: old.bg || 'park' }; kzStudioDraw();
}
function kzStudioDraw() {
  const s = kzS, keep = [...document.querySelectorAll('#ov .kz-opt')].map(e => e.scrollLeft);
  showPop(`<h3>📷 しゃしんやさん</h3>${kzPhotoSVG({ ...s, t: 'ずっと こころの とも', at: Date.now() })}
    <h4>おそろいの かざり</h4><div class="kz-opt">${Object.keys(PINS).map(i => `<button class="${s.pin === i ? 'on' : ''}" data-act="kzSet" data-arg="pin|${i}"><svg viewBox="-20 -20 40 40" aria-hidden="true">${pinArt(i)}</svg><b>${PINS[i].name}</b></button>`).join('')}</div>
    <h4>ばしょ</h4><div class="kz-opt">${KZ_SPOTS.map(([i, e, n]) => `<button class="${s.bg === i ? 'on' : ''}" data-act="kzSet" data-arg="bg|${i}"><i>${e}</i><b>${n}</b></button>`).join('')}</div>
    <div class="btns"><button class="big gray" data-act="kzClose">やめる</button><button class="big" data-act="kzShot">📷 パシャ！</button></div>`);
  kzWide(); document.querySelectorAll('#ov .kz-opt').forEach((e, i) => { e.scrollLeft = keep[i] || 0; });
}
function kzSet(arg) { const [k, v] = arg.split('|'); if (!kzS || (k === 'pin' ? !PINS[v] : k !== 'bg' || !KZ_SPOTS.some(x => x[0] === v))) return; kzS[k] = v; beep(784, .04); kzStudioDraw(); }
// とる：いまの ふくの まま のこす。ふたりとも おそろいを つける。管理者モードの おためしは きろくしない
function kzShot() {
  if (!kzS) return; const { a, b, pin, bg } = kzS, k = kzKey(a, b), look = c => { const e = kzEq(c); return { outfit: e.outfit, hat: e.hat, acc: e.acc }; }, P = { at: Date.now(), bg, pin, eq: { [a]: look(a), [b]: look(b) } }, real = kzCanPic(a, b); kzS = null;
  if (real) { kzPics()[k] = P; for (const c of [a, b]) S.kizuna.wear[c] = k; save(); if (window.kzRefresh) kzRefresh(); }
  beep(1200, .03); setTimeout(() => beep(1568, .12), 90);
  showPop(`<div class="srlabel">📷 パシャ！</div><div class="kz-flash">${kzPhotoSVG({ a, b, t: 'ずっと こころの とも', ...P })}</div><div>${real ? `ふたりで おそろいの「${PINS[pin].name}」を つけたよ！<br>おへやや まちでも つけて いるよ` : '管理者モードの おためし（きろくは しません）'}</div>
    <div class="btns"><button class="big gray" data-act="kzClose">とじる</button>${real ? '<button class="big sub" data-act="kzPhotos">📷 アルバム</button>' : ''}</div>`); kzWide();
}

/* ---------- アルバム ---------- */
const KZ_PER = 6; let kzPg = 0;
function kzPhotosPop(p) {
  kzStop(); const all = kzPhotos(), max = Math.max(0, Math.ceil(all.length / KZ_PER) - 1), no = kzNoPic()[0]; kzPg = Math.max(0, Math.min(max, +p || 0));
  const near = no ? null : Object.entries(S.kizuna.p).filter(([k, r]) => { const [a, b] = k.split('|'); return r.n < KZ_LV[KZ_BEST][0] && kzHas(a) && kzHas(b); }).sort((x, y) => y[1].n - x[1].n)[0], nk = near && near[0].split('|');
  showPop(`<h3>📷 おもいで アルバム</h3>${no ? kzShotBtn(...no) : ''}
    ${all.length ? `<div class="kz-phs">${all.slice(kzPg * KZ_PER, (kzPg + 1) * KZ_PER).map(x => `<button class="kz-shot" data-act="kzPhoto" data-arg="${x.id}">${kzPhotoSVG(x)}</button>`).join('')}</div>` : '<p class="muted">キズナトークを みると、しゃしんが 1まいずつ ふえるよ</p>'}
    ${max ? `<div class="bk-nav"><button class="bk-arrow" data-act="kzPhotos" data-arg="${kzPg - 1}" ${kzPg ? '' : 'disabled'}>◀</button><b>${kzPg + 1} / ${max + 1}</b><button class="bk-arrow" data-act="kzPhotos" data-arg="${kzPg + 1}" ${kzPg < max ? '' : 'disabled'}>▶</button></div>` : ''}
    ${no ? '' : `<div class="kz-card next lock"><b>🔒 ふたりの しゃしんと おそろい</b><span>👉 だれかと「${KZ_LV[KZ_BEST][1]}」に なろう。${nk ? `いちばん ちかいのは ${KZ_CH[nk[0]].n}と ${KZ_CH[nk[1]].n}` : ''}</span><div class="kz-prog">${kzBar(near ? near[1].n : 0, KZ_LV[KZ_BEST][0])}<small>あと ${KZ_LV[KZ_BEST][0] - (near ? near[1].n : 0)}</small><button class="kz-go" data-act="kzWith" data-arg="${near ? near[0] : ''}">いく</button></div></div>`}
    <div class="btns"><button class="big gray" data-act="kzBook">ずかんへ</button></div>`); kzWide();
}
function kzPhotoPop(id) {
  const P = kzPhotoOf(id); if (!P) return kzPhotosPop(kzPg); const on = P.best && kzWorn(id);
  showPop(`<h3>${KZ_CH[P.a].n} と ${KZ_CH[P.b].n}</h3>${kzPhotoSVG(P)}
    ${P.best ? `<button class="big ${on ? 'gray' : ''} kz-in" data-act="kzWear" data-arg="${id}">🎀 おそろいを ${on ? 'はずす' : 'つける'}</button><button class="big sub kz-in" data-act="kzStudio" data-arg="${id}">📷 とりなおす</button>` : `<button class="big sub kz-in" data-act="kzTalk" data-arg="${id}">💜 もういちど みる</button>`}
    <div class="btns"><button class="big gray" data-act="kzPhotos" data-arg="${kzPg}">アルバムへ</button></div>`); kzWide();
}
function kzWear(k) {
  if (!kzPics()[k]) return; const on = kzWorn(k), W = S.kizuna.wear;
  for (const c of k.split('|')) if (on) delete W[c]; else W[c] = k;
  save(); beep(784, .05); if (window.kzRefresh) kzRefresh(); kzPhotoPop(k);
}
Object.assign(ACT, { kzStudio: a => kzStudio(a), kzSet: a => kzSet(a), kzShot: () => kzShot(), kzPhotos: p => kzPhotosPop(p), kzPhoto: id => kzPhotoPop(id), kzWear: k => kzWear(k) });
