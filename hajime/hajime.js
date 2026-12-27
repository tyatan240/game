/* はじめての おべんきょう（ねんちょう むけ。docs/kids-profiles-spec.md §7・§9）
   core.js（S・save・showPop・ACT・charSVG・dailyOf）、learning-history.js（LH）、../chizu/js/art.js（artSVG：くだもの・どうぶつ の え）の あとに よむ。
   - もんだい は ★1〜★3（★1 で 5もん ちゅう 4もん いじょう いっかいで せいかい → ★2、★2 → ★3）。シールは ★ごと（S.kids.stk の キー：★1＝t、★2＝t@2、★3＝t@3）
   - かず：かぞえる・どっちが おおい・あわせて いくつ・かたち・なんじ・じゅんばん・10の まとまり・おおきさ くらべ
   - ひらがな：1もじ・えと ことば・はじめの おと・ことば あつめ・しりとり・ふたつの ことば（ぞうが あるく）
   - ちえ（かんがえる）：きおく・パターン・めいろ（ゆびで たどる）
   もんだい は よみあげ（⚙️ の kidsVoice で オフ）。ねんちょう は れんしゅう と テスト を わけない：5もん とけば きょうの もくひょう（2026-12）。
   ほぞん：⭐ と シール（S.kids.stk）・めいろ（S.kids.maze・S.kids.mz）は おうちの きろく（S）。学習履歴 は subject sansu／kokugo、topic は k*、difficulty は ★。 */
(function () {
  'use strict';
  const $v = () => document.getElementById('view');
  const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = a => [...new Set(a)];
  // よみあげ の かず（「3つめ」を「さんつめ」と よまない ように ひらがな で）
  const NTH = ['ひとつめ', 'ふたつめ', 'みっつめ', 'よっつめ', 'いつつめ', 'むっつめ', 'ななつめ', 'やっつめ', 'ここのつめ', 'とおめ'];
  // g：kazu（さんすう の もくひょう）・hira（こくご）・kan（かんがえる。さんすう の もくひょう に かぞえる）
  const KT = {
    kcount: { n: 'かずを かぞえよう', g: 'kazu', sub: 'sansu', ic: '🍎' },
    kmore: { n: 'どっちが おおい？', g: 'kazu', sub: 'sansu', ic: '⚖️' },
    kadd: { n: 'あわせて いくつ？', g: 'kazu', sub: 'sansu', ic: '➕' },
    kshape: { n: 'かたち', g: 'kazu', sub: 'sansu', ic: '🔺' },
    kclock: { n: 'なんじ かな？', g: 'kazu', sub: 'sansu', ic: '🕐' },
    kseq: { n: 'かずの じゅんばん', g: 'kazu', sub: 'sansu', ic: '🔢' },
    kten: { n: '10の まとまり', g: 'kazu', sub: 'sansu', ic: '🔟' },
    ksize: { n: 'おおきさ くらべ', g: 'kazu', sub: 'sansu', ic: '📏' },
    khira: { n: 'ひらがな', g: 'hira', sub: 'kokugo', ic: 'あ' },
    kword: { n: 'えと ことば', g: 'hira', sub: 'kokugo', ic: '🖼️' },
    kfirst: { n: 'はじめの おと', g: 'hira', sub: 'kokugo', ic: '👂' },
    kcollect: { n: 'ことば あつめ', g: 'hira', sub: 'kokugo', ic: '🧺' },
    kshiri: { n: 'しりとり', g: 'hira', sub: 'kokugo', ic: '🔗' },
    ktwo: { n: 'ふたつの ことば', g: 'hira', sub: 'kokugo', ic: '💬' },
    kmem: { n: 'きおく', g: 'kan', sub: 'sansu', ic: '🧠' },
    kpat: { n: 'パターン', g: 'kan', sub: 'sansu', ic: '🔷' },
  };
  const HAT_SET = ['kcount', 'kmore', 'kadd', 'kshape', 'kclock', 'khira', 'kword', 'kfirst'];   // ぜんぶ ★1 で きいろい ぼうし（まえ から の きまり）
  const LVN = { 1: '★1', 2: '★2', 3: '★3' };
  const stkKey = (t, lv) => lv === 1 ? t : `${t}@${lv}`;
  const lvOpen = (t, lv) => lv === 1 || !!S.kids.stk[stkKey(t, lv - 1)] || ADMIN();
  const Lsel = {};   // カードで えらんでいる ★（さいご に ひらいた いちばん うえ）
  const selOf = t => Lsel[t] || [3, 2, 1].find(l => lvOpen(t, l));

  /* ---------- え ---------- */
  const FRUIT = ['apple', 'mikan', 'strawberry', 'cherry', 'peach', 'grape'];
  const FRUIT_N = { apple: 'りんご', mikan: 'みかん', strawberry: 'いちご', cherry: 'さくらんぼ', peach: 'もも', grape: 'ぶどう' };
  // ことば と え（id は ART）。50おん の どの もじ からも はじまる ように（を・ん いがい）。ART に ない ものは つかわない
  const W0 = [['alpaca', 'あるぱか'], ['squid', 'いか'], ['akitadog', 'いぬ'], ['strawberry', 'いちご'], ['ume', 'うめ'], ['udon', 'うどん'], ['lobster', 'えび'], ['tea', 'おちゃ'], ['onsen', 'おんせん'],
    ['crab', 'かに'], ['kaki', 'かき'], ['kangaroo', 'かんがるー'], ['fox', 'きつね'], ['shiitake', 'きのこ'], ['giraffe', 'きりん'], ['cabbage', 'きゃべつ'], ['whale', 'くじら'], ['car', 'くるま'], ['kesigomu', 'けしごむ'], ['kokeshi', 'こけし'],
    ['saru', 'さる'], ['sanma', 'さんま'], ['cactus', 'さぼてん'], ['cherry', 'さくらんぼ'], ['deer', 'しか'], ['watermelon', 'すいか'], ['sushi', 'すし'], ['senbei', 'せんべい'], ['wanko', 'そば'],
    ['octopus', 'たこ'], ['tanuki', 'たぬき'], ['takoyaki', 'たこやき'], ['chikuwa', 'ちくわ'], ['crane', 'つる'], ['tsuki', 'つき'], ['temple', 'てら'], ['tegami', 'てがみ'], ['clock', 'とけい'], ['tomato', 'とまと'], ['corn', 'とうもろこし'],
    ['nasu', 'なす'], ['pear', 'なし'], ['natto', 'なっとう'], ['ninjin', 'にんじん'], ['nuigurumi', 'ぬいぐるみ'], ['negi', 'ねぎ'], ['neko', 'ねこ'], ['nori', 'のり'],
    ['flowers', 'はな'], ['bridge', 'はし'], ['plane', 'ひこうき'], ['fugu', 'ふぐ'], ['ship', 'ふね'], ['fuji', 'ふじさん'], ['hebi', 'へび'], ['hoshi', 'ほし'],
    ['mango', 'まんご'], ['mikan', 'みかん'], ['milk', 'みるく'], ['mushi', 'むし'], ['melon', 'めろん'], ['glasses', 'めがね'], ['peach', 'もも'], ['maple', 'もみじ'],
    ['kettle', 'やかん'], ['yatai', 'やたい'], ['yuzu', 'ゆず'], ['youfuku', 'ようふく'], ['camel', 'らくだ'], ['ramen', 'らーめん'], ['apple', 'りんご'], ['risu', 'りす'], ['ruupe', 'るーぺ'],
    ['remon', 'れもん'], ['lettuce', 'れたす'], ['rousoku', 'ろうそく'], ['rocket', 'ろけっと'], ['wakame', 'わかめ'], ['wani', 'わに'],
    ['elephant', 'ぞう'], ['grape', 'ぶどう'], ['potato', 'じゃがいも'], ['panda', 'ぱんだ'], ['banana', 'ばなな'], ['pizza', 'ぴざ'], ['piman', 'ぴーまん'], ['daruma', 'だるま'], ['train', 'でんしゃ'], ['dino', 'きょうりゅう']];
  const WORDS = W0.filter(([id]) => typeof ART !== 'undefined' && ART[id]);
  const SMALL = /[ゃゅょっー]/;   // ちいさい もじ・のばす ぼう
  const PLAIN = WORDS.filter(w => !SMALL.test(w[1]));   // ★1・★2 の えと ことば（ちいさい もじ なし）
  const FIRST_OK = w => !/^[がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ]/.test(w[1]);   // はじめの おと：だくてん の ない ことば
  const HIRA = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'.split('');
  const DAKU = 'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'.split('');
  const BASE = c => { const i = DAKU.indexOf(c); if (i < 0) return c; const b = 'かきくけこさしすせそたちつてとはひふへほはひふへほ'; return b[i]; };
  const DSET = c => { const b = BASE(c), i = 'かきくけこさしすせそたちつてとはひふへほ'.indexOf(b), s = [b]; if (i >= 0) s.push('がぎぐげござじずぜぞだぢづでどばびぶべぼ'[i]); if (i >= 15) s.push('ぱぴぷぺぽ'[i - 15]); return s; };
  const NEAR = [['ぬ', 'め'], ['る', 'ろ'], ['わ', 'ね', 'れ'], ['さ', 'ち'], ['は', 'ほ', 'ま'], ['い', 'こ', 'り'], ['あ', 'お', 'め'], ['き', 'さ'], ['う', 'つ', 'ら'], ['く', 'へ'], ['し', 'つ', 'し'], ['た', 'な'], ['ね', 'れ'], ['ほ', 'は']];
  const SH = { まる: 'M50 14 A36 36 0 1 1 49.9 14 Z', さんかく: 'M50 12 L88 84 L12 84 Z', しかく: 'M16 16 H84 V84 H16 Z', ほし: '', ハート: 'M50 86 C10 60 8 30 30 22 C42 18 50 28 50 34 C50 28 58 18 70 22 C92 30 90 60 50 86 Z',
    ながしかく: 'M8 30 H92 V70 H8 Z', ひしがた: 'M50 8 L90 50 L50 92 L10 50 Z', だえん: 'M50 26 A42 24 0 1 1 49.9 26 Z' };
  const SHC = { まる: '#ff8fb1', さんかく: '#7ad0a0', しかく: '#8fc8ff', ほし: '#ffd34f', ハート: '#ff6f8a', ながしかく: '#c3a8ff', ひしがた: '#ffb38a', だえん: '#9ad6ff' };
  const shapeIn = (k, c) => k === 'ほし' ? `<polygon points="${star(50, 52, 40, 17)}" fill="${c || SHC[k]}" stroke="#4a5a6a" stroke-width="3" stroke-linejoin="round"/>` : `<path d="${SH[k]}" fill="${c || SHC[k]}" stroke="#4a5a6a" stroke-width="3" stroke-linejoin="round"/>`;
  const shapeSVG = (k, size, c) => `<svg viewBox="0 0 100 100" width="${size}" height="${size}">${shapeIn(k, c)}</svg>`;
  function clockSVG(h, m) {
    const ha = ((h % 12) + m / 60) / 12 * Math.PI * 2, ma = m / 60 * Math.PI * 2;
    return `<svg viewBox="0 0 120 120" width="170" height="170"><circle cx="60" cy="60" r="54" fill="#fff" stroke="#e8a64a" stroke-width="6"/>${[...Array(12)].map((_, i) => { const t = (i + 1) / 12 * Math.PI * 2; return `<text x="${(60 + Math.sin(t) * 42).toFixed(1)}" y="${(64 - Math.cos(t) * 42).toFixed(1)}" font-size="12" font-weight="800" text-anchor="middle" fill="#5a4646">${i + 1}</text>`; }).join('')}
      <line x1="60" y1="60" x2="${(60 + Math.sin(ha) * 26).toFixed(1)}" y2="${(60 - Math.cos(ha) * 26).toFixed(1)}" stroke="#e05a86" stroke-width="7" stroke-linecap="round"/><line x1="60" y1="60" x2="${(60 + Math.sin(ma) * 32).toFixed(1)}" y2="${(60 - Math.cos(ma) * 32).toFixed(1)}" stroke="#4a8fe0" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="60" r="5" fill="#5a4646"/></svg>`;
  }
  const pics = (id, n, size, gone = 0) => `<div class="pics">${[...Array(n)].map((_, i) => `<span class="pk ${i >= n - gone ? 'gone' : ''}">${artSVG(id, size)}</span>`).join('')}</div>`;
  const rows5 = (id, n, size) => { let s = ''; for (let i = 0; i < n; i += 5) s += `<div class="pics row5">${[...Array(Math.min(5, n - i))].map(() => artSVG(id, size)).join('')}</div>`; return `<div class="rows">${s}</div>`; };
  // ばらばら に おく（かさならない ように）：items [{html, s}] → 320×210 の svg
  function scatter(items) {
    const P = [], W = 320, H = 210;
    for (const it of items) { let x, y, k = 0; do { x = r(4, W - it.s - 4); y = r(4, H - it.s - 4); k++; } while (k < 200 && P.some(p => Math.abs(p.x - x) < (p.s + it.s) / 2 + 4 && Math.abs(p.y - y) < (p.s + it.s) / 2 + 4)); P.push({ x, y, s: it.s, html: it.html }); }
    return `<svg class="scat" viewBox="0 0 ${W} ${H}">${P.map(p => p.html.replace('<svg ', `<svg x="${p.x}" y="${p.y}" `)).join('')}</svg>`;
  }
  const frame = (n, cells) => `<svg class="frame" viewBox="0 0 260 ${cells === 10 ? 108 : 56}">${[...Array(cells)].map((_, i) => { const x = 4 + (i % 5) * 50.8, y = 4 + Math.floor(i / 5) * 50; return `<rect x="${x}" y="${y}" width="48" height="48" rx="6" fill="#fff" stroke="#e8a64a" stroke-width="3"/>${i < n ? `<circle cx="${x + 24}" cy="${y + 24}" r="16" fill="#ff8fb1"/>` : ''}`; }).join('')}</svg>`;
  const pencil = (len, col) => `<svg viewBox="0 0 300 40" class="pencil"><rect x="10" y="8" width="${len}" height="24" rx="4" fill="${col}" stroke="#5a4646" stroke-width="2.5"/><path d="M${10 + len} 8 L${30 + len} 20 L${10 + len} 32 Z" fill="#f6d2a8" stroke="#5a4646" stroke-width="2.5" stroke-linejoin="round"/><path d="M${24 + len} 16.5 L${30 + len} 20 L${24 + len} 23.5 Z" fill="#5a4646"/></svg>`;
  const glass = lv => `<svg viewBox="0 0 80 110" width="80" height="110"><rect x="12" y="${100 - lv}" width="56" height="${lv}" fill="#8fc8ff"/><path d="M10 8 L14 102 H66 L70 8" fill="none" stroke="#5a7a9a" stroke-width="4" stroke-linejoin="round"/></svg>`;
  const big = t => `<span class="bigc">${t}</span>`;
  const picw = (w, sz = 84) => `<span class="pw">${artSVG(w[0], sz)}<small>${w[1]}</small></span>`;
  const numCh = (n, lo, hi, span = 3) => uniq([n, ...shuffle([...Array(hi - lo + 1)].map((_, i) => lo + i).filter(x => x !== n && Math.abs(x - n) <= span))]).slice(0, 3);
  const lastKana = w => { let c = w[w.length - 1]; if (c === 'ー') c = w[w.length - 2]; return ({ ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' })[c] || BASE(c); };
  const firstKana = w => BASE(w[0]);
  // ふたつの ことば（〇〇が ＿＿）：どうぶつ（L＝ひだりむき）× うごき。え は うごく（style.css の .a-*）
  const ANI = [['elephant', 'ぞう', 1], ['giraffe', 'きりん'], ['panda', 'ぱんだ'], ['camel', 'らくだ'], ['deer', 'しか'], ['fox', 'きつね'], ['saru', 'さる'], ['tanuki', 'たぬき'], ['akitadog', 'いぬ'], ['neko', 'ねこ'], ['wani', 'わに', 1], ['risu', 'りす', 1]].filter(a => typeof ART !== 'undefined' && ART[a[0]]);
  const VERB = ['あるく', 'はしる', 'ねる', 'たべる', 'とぶ', 'およぐ', 'うたう', 'のむ', 'よむ'];
  const NEARV = [['あるく', 'はしる'], ['たべる', 'のむ']];
  const note = (x, y, c, d) => `<g class="a-note" style="animation-delay:${d}s"><path d="M${x} ${y} v-16 l10 -3 v14" stroke="${c}" stroke-width="2.5" fill="none"/><ellipse cx="${x - 3}" cy="${y}" rx="4.5" ry="3.5" fill="${c}"/><ellipse cx="${x + 7}" cy="${y - 3}" rx="4.5" ry="3.5" fill="${c}"/></g>`;
  function actSVG(a, v, w = 220) {
    const flip = a[2] ? ' transform="translate(100 0) scale(-1 1)"' : '';   // みんな みぎ むき に そろえる
    const ani = cls => `<g class="${cls}"><svg x="34" y="8" width="92" height="92" viewBox="0 0 100 100"><g${flip}>${ART[a[0]]}</g></svg></g>`;
    const ground = '<rect x="0" y="92" width="160" height="28" fill="#cfeeb0"/><path d="M0 92 H160" stroke="#9ccc78" stroke-width="2"/>';
    let bg = '<rect width="160" height="120" fill="#eaf6ff"/>', fg = '', body = ani('a-walk');
    if (v === 'あるく') { bg += ground; fg = [14, 28].map((x, i) => `<ellipse cx="${x}" cy="${102 + i * 6}" rx="5" ry="3" fill="#9ccc78"/>`).join(''); }
    if (v === 'はしる') { bg += ground; body = `<g transform="rotate(-8 80 90)">${ani('a-run')}</g>`; fg = [40, 56, 72].map((y, i) => `<path class="a-line" style="animation-delay:${i * .1}s" d="M${8 + i * 4} ${y} h28" stroke="#7a9ab8" stroke-width="4" stroke-linecap="round"/>`).join('') + [[34, 92, 7], [22, 96, 5]].map(([x, y, r]) => circ(x, y, r, '#e8dcc8')).join(''); }
    if (v === 'ねる') { bg = `<rect width="160" height="120" fill="#2a3a6a"/><path d="M138 10 A12 12 0 1 0 138 34 A9 9 0 1 1 138 10Z" fill="#ffd34f"/>${[[20, 16], [60, 10], [100, 20]].map(([x, y]) => circ(x, y, 1.8, '#fff6c0')).join('')}<rect x="0" y="94" width="160" height="26" fill="#6a5aa8"/>`; body = ani('a-sleep'); fg = `<ellipse cx="52" cy="84" rx="18" ry="9" fill="#fff" stroke="#c8c0e0" stroke-width="2"/><path d="M30 76 Q80 64 132 76 L134 104 H28Z" fill="#ff9ab4" stroke="#d0607a" stroke-width="2.5"/>${[[46, 88], [70, 82], [94, 90], [116, 84]].map(([x, y]) => circ(x, y, 3.5, '#fff')).join('')}${['Z', 'z', 'z'].map((z, i) => `<text class="a-z" style="animation-delay:${i * .6}s" x="${112 + i * 10}" y="${40 - i * 10}" font-size="${18 - i * 3}" font-weight="900" fill="#fff">${z}</text>`).join('')}`; }
    if (v === 'たべる') { bg += ground; body = ani('a-eat'); fg = `<svg x="104" y="50" width="38" height="38" viewBox="0 0 100 100">${ART.apple}</svg><circle cx="140" cy="62" r="9" fill="#eaf6ff"/>${[[132, 96], [138, 100], [126, 100]].map(([x, y]) => circ(x, y, 2, '#e8434a')).join('')}`; }
    if (v === 'とぶ') { bg += ground; body = ani('a-jump'); fg = `<ellipse class="a-shadow" cx="80" cy="100" rx="26" ry="5" fill="#0002"/><path d="M22 70 q10 -30 24 -40 M138 70 q-10 -30 -24 -40" stroke="#ffb020" stroke-width="3" fill="none" stroke-dasharray="4 5" stroke-linecap="round"/>`; }
    if (v === 'およぐ') { body = ani('a-swim'); fg = `<path d="M0 74 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V120 H0Z" fill="#4aa8f0" opacity=".88"/><path d="M0 74 q10 -7 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#fff" stroke-width="3" fill="none"/>${[[24, 60, 4], [134, 52, 5], [142, 38, 3]].map(([x, y, r], i) => `<circle class="a-note" style="animation-delay:${i * .5}s" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#4aa8f0" stroke-width="2"/>`).join('')}`; }
    if (v === 'うたう') { bg += ground; body = ani('a-eat'); fg = note(122, 42, '#e05a86', 0) + note(138, 26, '#4a8fe0', .6) + note(18, 40, '#5cb85c', 1.2) + '<rect x="114" y="64" width="6" height="24" rx="3" fill="#5a5a6a"/><ellipse cx="117" cy="60" rx="7" ry="8" fill="#8a8a9a" stroke="#4a4a5a" stroke-width="2"/>'; }
    if (v === 'のむ') { bg += ground; body = ani('a-eat'); fg = '<path d="M110 58 h22 l-3 32 h-16Z" fill="#fff" stroke="#8ab0d0" stroke-width="2.5"/><path d="M112 68 h18 l-2 20 h-14Z" fill="#ff9a40"/><path d="M126 58 l6 -16 l-14 -6" stroke="#e05a86" stroke-width="3" fill="none" stroke-linecap="round"/>'; }
    if (v === 'よむ') { bg += ground; body = ani('a-eat'); fg = '<g transform="rotate(-6 80 84)"><path d="M48 76 Q64 70 80 78 Q96 70 112 76 V100 Q96 94 80 102 Q64 94 48 100Z" fill="#fff" stroke="#8a6a4a" stroke-width="2.5"/><path d="M80 78 V102" stroke="#8a6a4a" stroke-width="2"/><path d="M56 82 h16 M56 88 h16 M88 82 h16 M88 88 h12" stroke="#c8b8a0" stroke-width="2"/><path d="M46 78 V102 Q64 96 80 104 Q96 96 114 102 V78" fill="none" stroke="#4a8fe0" stroke-width="3"/></g>'; }
    return `<svg class="act" viewBox="0 0 160 120" width="${w}" height="${Math.round(w * .75)}">${bg}${body}${fg}</svg>`;
  }
  // おなじ もんだい ばかり に ならない ように：ふくろ から じゅんばんに とる（ぜんぶ でたら まぜなおす）
  const BAG = {};
  const fromBag = (name, arr) => { let b = BAG[name]; if (!b || !b.length) { b = BAG[name] = shuffle(arr); } return b.pop(); };
  // ことば を えらぶ：まず はじめの もじ を ふくろ から（50おん が まんべんなく）→ その もじ の ことば を ふくろ から
  const pickW = (list, name) => { const g = {}; list.forEach(w => (g[firstKana(w[1])] = g[firstKana(w[1])] || []).push(w)); const k = fromBag(name, Object.keys(g)); return fromBag(name + ':' + k, g[k]); };

  // よみあげ（ja-JP。⚙️ の kidsVoice と おと の オフ で とめる）
  function say(t) {
    try { if (S.settings.sound === false || S.settings.kidsVoice === false || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = 0.85; u.pitch = 1.1; speechSynthesis.speak(u); } catch (e) { }
  }

  /* ---------- もんだい を つくる：{ say, main(html), ch:[{k, html}], ans, key, wide?, multi?, build?, pre?, preMs? } ---------- */
  function makeQ(t, lv = 1) {
    const C = (ks, f) => shuffle(ks).map(k => ({ k, html: f(k) }));
    if (t === 'kcount') {
      if (lv === 1) { const n = r(1, 10), f = pick(FRUIT); return { say: `${FRUIT_N[f]}は いくつ あるかな？`, main: pics(f, n, 54), ch: C(numCh(n, 1, 10), big), ans: n, key: n }; }
      if (lv === 2) { const n = r(11, 20), f = pick(FRUIT); return { say: `${FRUIT_N[f]}は いくつ あるかな？ 5こずつ ならんで いるよ`, main: rows5(f, n, 30), ch: C(numCh(n, 10, 20, 2), big), ans: n, key: n }; }
      const [a, b] = shuffle(FRUIT), n = r(3, 9), m = r(3, 7), items = shuffle([...Array(n)].map(() => ({ html: artSVG(a, 34), s: 34 })).concat([...Array(m)].map(() => ({ html: artSVG(b, 34), s: 34 }))));
      return { say: `${FRUIT_N[a]}だけ かぞえてね。いくつ？`, main: `<div class="qlbl">${artSVG(a, 30)} だけ かぞえよう</div>${scatter(items)}`, ch: C(numCh(n, 1, 12, 2), big), ans: n, key: `${n}+${m}` };
    }
    if (t === 'kmore') {
      if (lv === 1) { let a = r(1, 8), b = r(1, 8); while (a === b) b = r(1, 8); const [f1, f2] = shuffle(FRUIT); return { say: 'おおいのは どっち？', main: '<div class="hint2">おおい ほうを タップしてね</div>', ch: [{ k: 'L', html: pics(f1, a, 34) }, { k: 'R', html: pics(f2, b, 34) }], ans: a > b ? 'L' : 'R', key: `${a}v${b}`, wide: true }; }
      if (lv === 2) { const ns = shuffle([...Array(9)].map((_, i) => i + 2)).slice(0, 3), fs = shuffle(FRUIT), mx = Math.max(...ns); return { say: 'いちばん おおいのは どれ？', main: '<div class="hint2">いちばん おおい ものを タップ</div>', ch: ns.map((n, i) => ({ k: 'g' + i, html: pics(fs[i], n, 26) })), ans: 'g' + ns.indexOf(mx), key: ns.join('v'), tall: true }; }
      let a = r(2, 9), b = r(1, a - 1); const [f1, f2] = shuffle(FRUIT), d = a - b;
      return { say: `${FRUIT_N[f1]}は ${FRUIT_N[f2]}より いくつ おおい？`, main: `<div class="cmp"><div>${pics(f1, a, 30)}</div><div>${pics(f2, b, 30)}</div></div>`, ch: C(numCh(d, 1, 8, 2), big), ans: d, key: `${a}-${b}` };
    }
    if (t === 'kadd') {
      if (lv < 3) { const mx = lv === 1 ? 5 : 10, a = r(1, mx - 1), b = r(1, mx - a), n = a + b, f = pick(FRUIT); return { say: `${FRUIT_N[f]}が ${a}こ と ${b}こ。あわせて いくつ？`, main: `<div class="addrow">${pics(f, a, lv === 1 ? 50 : 34)}<b class="plus">＋</b>${pics(f, b, lv === 1 ? 50 : 34)}</div>`, ch: C(numCh(n, 1, mx), big), ans: n, key: `${a}+${b}` }; }
      const n = r(3, 10), g = r(1, n - 1), f = pick(FRUIT);
      return { say: `${FRUIT_N[f]}が ${n}こ。${g}こ たべたよ。のこりは いくつ？`, main: `<div class="qlbl">${n}こ から ${g}こ たべたよ</div>${pics(f, n, 40, g)}`, ch: C(numCh(n - g, 0, 9), big), ans: n - g, key: `${n}-${g}` };
    }
    if (t === 'kshape') {
      if (lv === 1) { const all = ['まる', 'さんかく', 'しかく', 'ほし', 'ハート'], s = pick(all); return { say: `${s}は どれ？`, main: `<div class="qbig">${s}は どれ？</div>`, ch: C([s, ...shuffle(all.filter(x => x !== s)).slice(0, 2)], k => shapeSVG(k, 84)), ans: s, key: s }; }
      if (lv === 2) { const grp = pick([['まる', 'だえん', 'ほし'], ['しかく', 'ながしかく', 'ひしがた'], ['ひしがた', 'しかく', 'さんかく'], ['だえん', 'まる', 'ハート'], ['ながしかく', 'しかく', 'だえん']]), s = grp[0]; return { say: `${s}は どれ？`, main: `<div class="qbig">${s}は どれ？</div>`, ch: C(grp, k => shapeSVG(k, 84, '#fff3c2')), ans: s, key: s }; }
      const all = ['まる', 'さんかく', 'しかく', 'ほし', 'ハート'], s = pick(all), n = r(1, 5), others = [...Array(r(3, 5))].map(() => pick(all.filter(x => x !== s)));
      const items = shuffle([...Array(n)].map(() => s).concat(others)).map(k => ({ html: shapeSVG(k, 40), s: 40 }));
      return { say: `${s}は いくつ あるかな？`, main: `<div class="qlbl">${shapeSVG(s, 28)} は いくつ？</div>${scatter(items)}`, ch: C(numCh(n, 1, 6, 2), big), ans: n, key: `${s}${n}` };
    }
    if (t === 'kclock') {
      const h = r(1, 12), m = lv === 1 ? 0 : lv === 2 ? 30 : pick([15, 45]), lab = (hh, mm) => mm === 0 ? `${hh}じ` : mm === 30 ? `${hh}じはん` : `${hh}じ${mm}ふん`;
      const ks = uniq([lab(h, m), lab(h % 12 + 1, m), lv === 1 ? lab((h + 5) % 12 + 1, 0) : lab(h, lv === 2 ? 0 : 60 - m), lab((h + 9) % 12 + 1, m)]).slice(0, 3);
      return { say: 'なんじ かな？', main: clockSVG(h, m), ch: C(ks, k => `<span class="bigc sm">${k}</span>`), ans: lab(h, m), key: `${h}:${m}` };
    }
    if (t === 'kseq') {
      const step = lv === 3 ? pick([2, -1]) : 1, len = 4, st = lv === 1 ? r(1, 10 - 3) : lv === 2 ? r(8, 17) : (step === 2 ? r(1, 6) * 2 - (r(0, 1)) : r(len, 20)), seq = [...Array(len)].map((_, i) => st + i * step), hole = r(1, len - 1), n = seq[hole];
      return { say: step === -1 ? 'へって いくよ。□に はいる かずは？' : step === 2 ? '2つ とびだよ。□に はいる かずは？' : '□に はいる かずは？', main: `<div class="seq">${seq.map((x, i) => `<span class="${i === hole ? 'hole' : ''}">${i === hole ? '？' : x}</span>`).join('')}</div>`, ch: C(numCh(n, 0, 22, 3), big), ans: n, key: seq.join(',') };
    }
    if (t === 'kten') {
      if (lv === 1) { const n = r(1, 4); return { say: 'あと いくつで 5に なる？', main: frame(n, 5), ch: C(numCh(5 - n, 1, 4), big), ans: 5 - n, key: `5-${n}` }; }
      if (lv === 2) { const n = r(1, 9); return { say: 'あと いくつで 10に なる？', main: frame(n, 10), ch: C(numCh(10 - n, 1, 9), big), ans: 10 - n, key: `10-${n}` }; }
      const a = r(1, 9); return { say: `10は ${a}と いくつ？`, main: `<div class="qbig">10は ${a}と <span class="hole">？</span></div>`, ch: C(numCh(10 - a, 1, 9), big), ans: 10 - a, key: `10=${a}+` };
    }
    if (t === 'ksize') {
      if (lv === 1) { const a = r(80, 240); let b = r(80, 240); while (Math.abs(a - b) < 40) b = r(80, 240); const long = pick([true, false]), cols = shuffle(['#ff8fb1', '#8fc8ff', '#7ad0a0', '#ffd34f']); return { say: long ? 'ながいのは どっち？' : 'みじかいのは どっち？', main: `<div class="qbig">${long ? 'ながい' : 'みじかい'}のは どっち？</div>`, ch: [{ k: 'A', html: pencil(a, cols[0]) }, { k: 'B', html: pencil(b, cols[1]) }], ans: (long ? a > b : a < b) ? 'A' : 'B', key: `${a}v${b}`, wide: true, col1: true }; }
      if (lv === 2) { const w = pick(WORDS), s = shuffle([48, 100]), bigq = pick([true, false]); return { say: bigq ? 'おおきいのは どっち？' : 'ちいさいのは どっち？', main: `<div class="qbig">${bigq ? 'おおきい' : 'ちいさい'}のは どっち？</div>`, ch: s.map((z, i) => ({ k: 'S' + i, html: artSVG(w[0], z) })), ans: 'S' + s.indexOf(bigq ? 100 : 48), key: w[0], wide: true }; }
      const lvs = shuffle([30, 55, 80]); return { say: 'みずが いちばん おおいのは どれ？', main: '<div class="qbig">みずが いちばん おおいのは？</div>', ch: lvs.map((l, i) => ({ k: 'G' + i, html: glass(l) })), ans: 'G' + lvs.indexOf(80), key: lvs.join(',') };
    }
    if (t === 'khira') {
      if (lv === 1) { const m = fromBag('h1', HIRA); return { say: `「${m}」は どれ？`, sayAns: m, main: `<button class="speak" data-act="ksay">🔊 もういちど きく</button>`, ch: C([m, ...shuffle(HIRA.filter(x => x !== m)).slice(0, 2)], big), ans: m, key: m }; }
      if (lv === 2) { const g = pick(NEAR), m = pick(g), ks = uniq([m, ...g.filter(x => x !== m), ...shuffle(HIRA)]).slice(0, 3); return { say: `「${m}」は どれ？ にている もじに きをつけてね`, sayAns: m, main: `<button class="speak" data-act="ksay">🔊 もういちど きく</button>`, ch: C(ks, big), ans: m, key: m }; }
      const m = fromBag('h3', DAKU), ks = uniq([m, ...DSET(m).filter(x => x !== m), ...shuffle(DAKU)]).slice(0, 3); return { say: `「${m}」は どれ？`, sayAns: m, main: `<button class="speak" data-act="ksay">🔊 もういちど きく</button>`, ch: C(ks, big), ans: m, key: m };
    }
    if (t === 'kword') {
      if (lv < 3) { const L = lv === 1 ? PLAIN : PLAIN.filter(w => w[1].length >= 3), w = pickW(L, 'w' + lv), n = lv === 1 ? 3 : 4; return { say: 'これは なにかな？', sayAns: w[1], main: `<div class="pic1">${artSVG(w[0], 150)}</div>`, ch: C([w, ...shuffle(PLAIN.filter(x => x !== w)).slice(0, n - 1)], x => `<span class="word">${x[1]}</span>`).map(c => ({ k: c.k[1], html: c.html })), ans: w[1], key: w[0], four: n === 4 }; }
      const w = fromBag('w3', WORDS.filter(x => SMALL.test(x[1]))), bigv = w[1].replace(/[ゃゅょっ]/g, c => ({ ゃ: 'や', ゅ: 'ゆ', ょ: 'よ', っ: 'つ' })[c]), drop = w[1].replace(/[ゃゅょっー]/g, '');
      const alts = shuffle(uniq([bigv, drop, w[1].replace(/ー/g, 'っ'), w[1].replace(/[ゃゅょ]/g, '')]).filter(x => x !== w[1])).slice(0, 2);
      return { say: 'これは なにかな？ ちいさい もじ や のばす ぼうに きをつけてね', sayAns: w[1], main: `<div class="pic1">${artSVG(w[0], 150)}</div>`, ch: C([w[1], ...alts], x => `<span class="word">${x}</span>`), ans: w[1], key: w[0] };
    }
    if (t === 'kfirst') {
      const L = WORDS.filter(FIRST_OK);
      if (lv === 1) { const w = pickW(L, 'f1'), m = w[1][0]; return { say: `${w[1]}。はじめの おとは どれ？`, sayAns: m, main: `<div class="pic1">${artSVG(w[0], 150)}</div>`, ch: C([m, ...shuffle(HIRA.filter(x => x !== m)).slice(0, 2)], big), ans: m, key: w[0] }; }
      if (lv === 2) { const L2 = PLAIN.filter(w => HIRA.includes(w[1][w[1].length - 1])), w = fromBag('f2', L2), m = w[1][w[1].length - 1]; return { say: `${w[1]}。おわりの おとは どれ？`, sayAns: m, main: `<div class="pic1">${artSVG(w[0], 150)}</div>`, ch: C([m, ...shuffle(HIRA.filter(x => x !== m)).slice(0, 2)], big), ans: m, key: 'e:' + w[0] }; }
      const w = pickW(L, 'f3'), m = w[1][0], others = shuffle(WORDS.filter(x => firstKana(x[1]) !== BASE(m))).slice(0, 2);
      return { say: `「${m}」から はじまる ものは どれ？`, sayAns: w[1], main: `<div class="qbig">「${m}」から はじまる もの</div>`, ch: C([w, ...others], x => artSVG(x[0], 90)).map(c => ({ k: c.k[1], html: c.html })), ans: w[1], key: 'p:' + w[0] };
    }
    if (t === 'kcollect') {
      if (lv === 1) {
        const groups = {}; PLAIN.forEach(w => (groups[firstKana(w[1])] = groups[firstKana(w[1])] || []).push(w));
        const gk = Object.keys(groups).filter(k => groups[k].length >= 2), g = groups[fromBag('c1', gk)], m = firstKana(g[0][1]), hit = shuffle(g).slice(0, 2), others = shuffle(PLAIN.filter(w => firstKana(w[1]) !== m)).slice(0, 2);
        return { say: `「${m}」から はじまる ものを ぜんぶ さがそう`, main: `<div class="qbig">「${m}」から はじまる もの を ぜんぶ</div>`, ch: C([...hit, ...others], x => picw(x)).map(c => ({ k: c.k[1], html: c.html })), multi: hit.map(x => x[1]), ans: hit.map(x => x[1]).join('・'), key: 'c1:' + m, four: true };
      }
      if (lv === 2) {
        const cnt = {}; PLAIN.forEach(w => uniq([...w[1]]).forEach(c => (cnt[c] = cnt[c] || []).push(w)));
        const m = fromBag('c2', Object.keys(cnt).filter(c => cnt[c].length >= 2 && cnt[c].length <= 4 && HIRA.includes(c))), hit = shuffle(cnt[m]).slice(0, Math.min(3, cnt[m].length)), others = shuffle(PLAIN.filter(w => !w[1].includes(m))).slice(0, 5 - hit.length);
        return { say: `「${m}」が はいって いる ものを ぜんぶ さがそう`, main: `<div class="qbig">「${m}」が はいって いる もの</div>`, ch: C([...hit, ...others], x => picw(x, 70)).map(c => ({ k: c.k[1], html: c.html })), multi: hit.map(x => x[1]), ans: hit.map(x => x[1]).join('・'), key: 'c2:' + m, many: true };
      }
      const w = pickW(PLAIN.filter(x => x[1].length >= 2 && x[1].length <= 4), 'c3'), letters = [...w[1]], extra = pick(HIRA.filter(c => !letters.includes(c))), tiles = shuffle([...letters, extra]);
      return { say: `${w[1]}。もじを ならべて つくろう`, sayAns: w[1], main: `<div class="pic1">${artSVG(w[0], 110)}</div><div class="slots" id="slots">${letters.map(() => '<span>＿</span>').join('')}</div>`, ch: tiles.map((c, i) => ({ k: 'L' + i, html: big(c), c })), build: letters, ans: w[1], key: 'c3:' + w[0], many: true };
    }
    if (t === 'kshiri') {
      const pairs = []; WORDS.forEach(a => { if (/ん$/.test(a[1])) return; WORDS.forEach(b => { if (a !== b && firstKana(b[1]) === lastKana(a[1])) pairs.push([a, b]); }); });
      const [a, b] = fromBag('s' + (lv < 3 ? 1 : 3), pairs);
      if (lv < 3) {
        const n = lv === 1 ? 2 : 3, others = shuffle(WORDS.filter(x => x !== a && x !== b && firstKana(x[1]) !== lastKana(a[1]))).slice(0, n - 1);
        return { say: `${a[1]}。つぎに つづくのは どれ？`, sayAns: b[1], main: `<div class="shiri">${picw(a, 100)}<b>→</b><span class="hole">？</span></div>`, ch: C([b, ...others], x => picw(x)).map(c => ({ k: c.k[1], html: c.html })), ans: b[1], key: a[0] + '>' + b[0], wide: n === 2 };
      }
      const others = shuffle(WORDS.filter(x => x !== a && x !== b && lastKana(x[1]) !== firstKana(b[1]))).slice(0, 2);
      return { say: `${b[1]}。まえに くるのは どれ？`, sayAns: a[1], main: `<div class="shiri"><span class="hole">？</span><b>→</b>${picw(b, 100)}</div>`, ch: C([a, ...others], x => picw(x)).map(c => ({ k: c.k[1], html: c.html })), ans: a[1], key: a[0] + '<' + b[0] };
    }
    if (t === 'ktwo') {   // え を みて「〇〇が ＿＿」
      const a = fromBag('t' + lv + 'a', ANI), v = fromBag('t' + lv + 'v', VERB), sen = (x, y) => `${x[1]}が ${y}`, oa = shuffle(ANI.filter(x => x !== a)), ov = shuffle(VERB.filter(x => x !== v && !NEARV.some(g => g.includes(v) && g.includes(x))));   // にている うごき は まぜない
      if (lv === 1) { const ks = shuffle([sen(a, v), sen(oa[0], v), sen(a, ov[0])]); return { say: 'なにを して いるかな？', sayAns: sen(a, v), main: `<div class="pic1">${actSVG(a, v, 240)}</div>`, ch: ks.map(k => ({ k, html: `<span class="word">${k}</span>` })), ans: sen(a, v), key: `${a[0]}:${v}`, col1: true }; }
      if (lv === 2) {
        const tiles = shuffle([a[1] + 'が', oa[0][1] + 'が', oa[1][1] + 'が', v, ov[0], ov[1]]);
        return { say: 'だれが なにを して いるかな？ 2つ えらんでね', sayAns: sen(a, v), main: `<div class="pic1">${actSVG(a, v, 220)}</div><div class="slots two" id="slots"><span>＿</span><span>＿</span></div>`, ch: tiles.map((c, i) => ({ k: 'T' + i, html: `<span class="word sm">${c}</span>`, c })), build: [a[1] + 'が', v], ans: sen(a, v), key: `${a[0]}:${v}`, many: true };
      }
      const opts = shuffle([[a, v], [oa[0], v], [a, ov[0]]]);
      return { say: 'ぶんを よんで、あう えを えらんでね', sayAns: sen(a, v), main: `<div class="qbig">${sen(a, v)}</div>`, ch: opts.map(([x, y]) => ({ k: `${x[0]}:${y}`, html: actSVG(x, y, 150) })), ans: `${a[0]}:${v}`, key: `r:${a[0]}:${v}` };
    }
    if (t === 'kmem') {
      const n = lv === 1 ? 3 : lv === 2 ? 4 : 5, shown = shuffle(WORDS).slice(0, n), notShown = shuffle(WORDS.filter(w => !shown.includes(w)));
      const pre = `<div class="qbig">おぼえてね！</div><div class="mem">${shown.map(w => artSVG(w[0], n > 4 ? 64 : 80)).join('')}</div>`;
      if (lv < 3) { const a = pick(shown); return { pre, preMs: lv === 1 ? 4000 : 4500, say: 'あった ものは どれ？', preSay: 'よく みて おぼえてね', main: '<div class="qbig">あった ものは どれ？</div>', ch: C([a, ...notShown.slice(0, 2)], x => artSVG(x[0], 90)).map(c => ({ k: c.k[1], html: c.html })), ans: a[1], key: shown.map(w => w[0]).join(',') }; }
      const a = notShown[0]; return { pre, preMs: 5500, say: 'なかった ものは どれ？', preSay: 'よく みて おぼえてね', main: '<div class="qbig">なかった ものは どれ？</div>', ch: C([a, ...shuffle(shown).slice(0, 2)], x => artSVG(x[0], 90)).map(c => ({ k: c.k[1], html: c.html })), ans: a[1], key: shown.map(w => w[0]).join(',') };
    }
    if (t === 'kpat') {
      const all = ['まる', 'さんかく', 'しかく', 'ほし', 'ハート'], [A, B, Cc] = shuffle(all), unit = lv === 1 ? [A, B] : lv === 2 ? pick([[A, B, Cc], [A, A, B]]) : pick([[A, B, B], [A, A, B, B], [A, B, Cc, B]]);
      const len = unit.length * 2 + 1, seq = [...Array(len)].map((_, i) => unit[i % unit.length]), hole = lv === 1 ? len - 1 : r(Math.max(2, len - 3), len - 1), m = seq[hole];
      return { say: 'つぎの ？に はいるのは どれ？', main: `<div class="pat">${seq.map((k, i) => i === hole ? '<span class="hole">？</span>' : shapeSVG(k, 36)).join('')}</div>`, ch: C(uniq([m, ...shuffle(all.filter(x => x !== m))]).slice(0, 3), k => shapeSVG(k, 70)), ans: m, key: seq.join(',') };
    }
  }

  /* ---------- がめん ---------- */
  let Q = null, sec = location.hash.slice(1);
  // かず・ひらがな・ちえ は タブ で きりかえ（スクロール しなくても もんだい が みえる。#kazu・#hira・#kan で ひらく）
  const TABS = [['kazu', '🔢', 'かず'], ['hira', 'あ', 'ひらがな'], ['kan', '🧠', 'ちえ']];
  let tab = TABS.some(x => x[0] === sec) ? sec : 'kazu';
  function menu() {
    Q = null; stopMaze(); const stk = S.kids.stk;
    const card = t => { const sel = selOf(t);
      return `<div class="kcard"><div class="kic">${KT[t].ic}</div><b>${KT[t].n}</b>
      <div class="klv">${[1, 2, 3].map(l => `<button class="${l === sel ? 'on' : ''} ${lvOpen(t, l) ? '' : 'lock'}" data-act="klv" data-arg="${t}|${l}">${lvOpen(t, l) ? LVN[l] : '🔒'}${stk[stkKey(t, l)] ? '<i>🏅</i>' : ''}</button>`).join('')}</div>
      <div class="kbtn"><button data-act="kstart" data-arg="${t}|p">▶ やる</button></div></div>`; };
    const total = Object.keys(KT).length * 3, n = Object.keys(KT).reduce((a, t) => a + [1, 2, 3].filter(l => stk[stkKey(t, l)]).length, 0), mz = S.kids.mz || {};
    const mlv = [1, 2, 3].map(l => `<button class="${l === (Lsel.maze || mazeTop()) ? 'on' : ''} ${mazeOpen(l) ? '' : 'lock'}" data-act="klv" data-arg="maze|${l}">${mazeOpen(l) ? LVN[l] : '🔒'}${mz[l] ? `<i>${mz[l]}</i>` : ''}</button>`).join('');
    const mazeCard = `<div class="kcard"><div class="kic">🌀</div><b>めいろ</b><small>ゆびで たどろう</small><div class="klv">${mlv}</div><div class="kbtn"><button data-act="kmaze">あそぶ</button></div></div>`;
    $v().innerHTML = `<div class="card khello">${charSVG(S.equip, 'happy', 'sway')}<div><b>いっしょに やってみよう！</b><small>4もん せいかいで 🏅シール（${n} / ${total}）</small></div></div>
      <div class="ktabs">${TABS.map(([g, ic, nm]) => `<button class="${g === tab ? 'on' : ''}" data-act="ktab" data-arg="${g}"><i>${ic}</i>${nm}</button>`).join('')}</div>
      <div class="kgrid" id="g-${tab}">${Object.keys(KT).filter(t => KT[t].g === tab).map(card).join('')}${tab === 'kan' ? mazeCard : ''}</div>
      <div class="kfoot"><button data-act="kvoice">${S.settings.kidsVoice === false ? '🔇 よみあげ オフ' : '🔊 よみあげ オン'}</button></div>`;
  }
  function start(t, mode, lv) {
    mode = 'p';   // ねんちょう は テスト なし（まえ の 't' でも おなじ）
    lv = lv || selOf(t); if (!lvOpen(t, lv)) lv = 1;
    Q = { t, lv, mode, n: mode === 't' ? 8 : 5, i: 0, ok: 0, earned: 0, cur: null, tries: 0, lock: false };
    next();
  }
  let preT = null;
  function next() {
    const q = makeQ(Q.t, Q.lv); q.iid = LH.newInstance(); q.got = []; Q.cur = q; Q.tries = 0; Q.lock = false;
    if (q.pre) {   // きおく：さきに みせて から かくす
      Q.lock = true; $v().innerHTML = `${top()}<div class="card kq">${q.pre}</div><div class="kmsg">&nbsp;</div>`; setTimeout(() => say(q.preSay), 200);
      clearTimeout(preT); preT = setTimeout(() => { if (!Q || Q.cur !== q) return; Q.lock = false; LH.begin(q.iid); draw(); say(q.say); }, q.preMs); return;
    }
    LH.begin(q.iid); draw(); setTimeout(() => say(q.say), 250);
  }
  const top = () => `<div class="qtop"><button data-act="kquit">← もどる</button><span>${Q.mode === 't' ? '🏆 ' : ''}${KT[Q.t].n} ${LVN[Q.lv]}</span><span>${Q.i + 1} / ${Q.n}</span></div>`;
  function draw(msg) {
    const q = Q.cur, cls = q.col1 ? 'col1' : q.wide ? 'wide' : q.many ? 'many' : q.four ? 'four' : '';
    const okK = k => Q.lock && (q.multi ? q.multi.includes(k) : q.build ? false : String(k) === String(q.ans));
    $v().innerHTML = `${top()}<div class="card kq" data-act="ksay">${q.main}</div><div class="kmsg">${msg || '&nbsp;'}</div>
      <div class="kch ${cls}">${q.ch.map(c => `<button class="${okK(c.k) || q.got.includes(c.k) ? 'ok' : ''} ${q.build && q.got.includes(c.k) ? 'used' : ''}" data-act="kpick" data-arg="${c.k}">${c.html}</button>`).join('')}</div>`;
    if (q.build) { const sl = document.getElementById('slots'); if (sl) sl.innerHTML = q.build.map((c, i) => `<span>${i < q.got.length ? c : '＿'}</span>`).join(''); }
  }
  function lhRec(q, pick, ok) {
    try { LH.recordAttempt({ questionInstanceId: q.iid, questionKey: `${KT[Q.t].sub}:${Q.t}:${Q.lv}:${q.key}`, subject: KT[Q.t].sub, topic: Q.t, skill: Q.t, difficulty: Q.lv, mode: Q.mode === 't' ? 'test' : 'practice', questionText: q.say, correctAnswer: String(q.ans), userAnswer: String(pick), isCorrect: ok, attemptNumber: Q.tries + 1 }); } catch (e) { }
  }
  const after = ms => { const q0 = Q; setTimeout(() => { if (!Q || Q !== q0) return; Q.i++; Q.i >= Q.n ? finish() : next(); }, ms); };   // べつの もんだいを はじめて いたら なにも しない
  function right(q, pickV) {
    lhRec(q, pickV, true);
    if (Q.tries === 0) Q.ok++;
    const pts = Q.mode === 'p' && Q.tries === 0 ? 1 : 0; if (pts) { S.points += pts; Q.earned += pts; save(); }
    sOk(); Q.lock = true; draw(`⭕ せいかい！${pts ? ' ⭐＋1' : ''}`); if (q.sayAns) say(q.sayAns); else say('せいかい！');
    after(1300);
  }
  function wrong(q, pickV) {
    lhRec(q, pickV, false); sNg(); Q.tries++;
    if (Q.mode === 't') { Q.lock = true; draw(`❌ ざんねん${q.multi || q.build ? `（こたえ：${q.ans}）` : ''}`); after(1500); return; }
    if (Q.tries >= 2) { Q.lock = true; draw(`こたえは ${q.multi || q.build ? `「${q.ans}」` : 'これ'} だよ`); if (q.sayAns) say(q.sayAns); after(2000); return; }
    draw('もういちど やってみよう'); say('もういちど');
  }
  function pickA(k) {
    if (!Q || Q.lock) return; const q = Q.cur;
    if (q.multi) {   // ことば あつめ：あてはまる もの を ぜんぶ タップ
      if (q.got.includes(k)) return;
      if (!q.multi.includes(k)) return wrong(q, k);
      q.got.push(k); if (q.got.length >= q.multi.length) return right(q, q.got.join('・'));
      sTap(); draw(`あと ${q.multi.length - q.got.length}こ`); return;
    }
    if (q.build) {   // もじを ならべる：じゅんばんに タップ
      const c = q.ch.find(x => x.k === k); if (!c || q.got.includes(k)) return;
      if (c.c !== q.build[q.got.length]) return wrong(q, c.c);
      q.got.push(k); say(c.c); if (q.got.length >= q.build.length) return right(q, q.ans);
      sTap(); draw(); return;
    }
    String(k) === String(q.ans) ? right(q, k) : wrong(q, k);
  }
  function finish() {
    // ねんちょう は テスト なし：5もん とけば きょうの もくひょう。4もん いじょう いっかいで せいかい → 🏅シール と つぎの ★
    const t = Q.t, lv = Q.lv, pass = Q.ok >= Q.n - 1, key = stkKey(t, lv), first = pass && !S.kids.stk[key];
    let bonus = 0, hat = false, open = false;
    dailyOf(S)[KT[t].sub]++;                       // きょうの もくひょう（かず・かんがえる＝さんすう・ひらがな＝こくご）
    if (pass) { bonus = first ? [0, 10, 15, 20][lv] : 0; open = first && lv < 3; S.kids.stk[key] = S.kids.stk[key] || Date.now(); }
    if (HAT_SET.every(k => S.kids.stk[k]) && !S.owned.includes('h_kidhat')) { grantItem('h_kidhat'); hat = true; }
    if (open) Lsel[t] = lv + 1;
    S.points += bonus; save(); sBuy();
    const ok = Q.ok, n = Q.n, earned = Q.earned + bonus; Q = null; menu();
    showPop(`${charSVG(hat ? { ...S.equip, hat: 'h_kidhat' } : S.equip, 'happy', 'hop')}<h3>${pass ? 'よく できました！' : 'がんばったね！'}</h3><div>${n}もん ちゅう ${ok}もん いっかいで せいかい</div>
      ${first ? `<div class="stars">🏅 ${LVN[lv]} の シールを もらったよ！</div>` : ''}${open ? `<div class="stars">🔓 ${LVN[lv + 1]} が ひらいたよ！</div>` : ''}${earned ? `<div class="stars">⭐＋${earned}</div>` : ''}${hat ? '<div class="stars">👒 ねんちょうさんの きいろい ぼうし を もらったよ！</div>' : ''}
      ${hwDone() ? hwBack() : ''}${!pass && !S.kids.stk[key] ? `<div class="muted">${n - 1}もん いっかいで せいかい すると 🏅シール！ また やってみよう</div>` : ''}<div class="btns"><button class="big" data-act="close">OK</button></div>`);
    say(open ? 'よく できました！ つぎの ほしが ひらいたよ' : pass ? 'よく できました' : 'がんばったね');
  }

  /* ---------- めいろ（ゆびで たどる）
     ★1：4×4 → 3かい ゴール ごとに おおきく 6×6 まで。★2：7×7。★3：6×6 で ほし 3こ を ひろって から ゴール。
     ★2 は ★1 で 3かい、★3 は ★2 で 3かい ゴール で ひらく（S.kids.mz）。 ---------- */
  let M = null, drag = false;
  const mazeOpen = l => l === 1 || ((S.kids.mz || {})[l - 1] || 0) >= 3 || ADMIN();
  const mazeTop = () => [3, 2, 1].find(mazeOpen);
  function mazeNew(lv) {
    lv = lv || Lsel.maze || mazeTop(); if (!mazeOpen(lv)) lv = 1;
    const c1 = (S.kids.mz || {})[1] || 0, w = lv === 1 ? Math.min(6, 4 + Math.floor(c1 / 3)) : lv === 2 ? 7 : 6, h = w, cells = [...Array(w * h)].map(() => ({ n: 0, e: 0, s: 0, w: 0, v: false }));
    const st = [[0, 0]]; cells[0].v = true;
    while (st.length) {
      const [x, y] = st[st.length - 1], nb = [[0, -1, 'n', 's'], [1, 0, 'e', 'w'], [0, 1, 's', 'n'], [-1, 0, 'w', 'e']].filter(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < w && Y < h && !cells[Y * w + X].v; });
      if (!nb.length) { st.pop(); continue; }
      const [dx, dy, a, b] = pick(nb), X = x + dx, Y = y + dy; cells[y * w + x][a] = 1; cells[Y * w + X][b] = 1; cells[Y * w + X].v = true; st.push([X, Y]);
    }
    // ほし は ゴール（くだもの）を とおらずに いける ところ だけ に おく（ゴール の さき に ある と とおりすぎないと ひろえない）
    const G = w * h - 1, ok = new Set([0]), q = [0];
    while (q.length) { const i = q.shift(); if (i === G) continue; const x = i % w, y = Math.floor(i / w), c = cells[i]; for (const [k, j] of [['n', i - w], ['e', i + 1], ['s', i + w], ['w', i - 1]]) if (c[k] && !ok.has(j)) { ok.add(j); q.push(j); } }
    const free = [...ok].filter(i => i !== 0 && i !== G), far = free.filter(i => i > w);
    const items = lv === 3 ? shuffle(far.length >= 3 ? far : free).slice(0, 3) : [];
    M = { lv, w, h, cells, x: 0, y: 0, path: [[0, 0]], goal: pick(FRUIT), items, got: [], done: false };
    mazeDraw(); say(lv === 3 ? 'ほしを 3つ ひろって から ゴールしよう' : 'ゆびで みちを たどって、モコを ゴールまで つれていってね');
  }
  const C = 60;
  function mazeDraw() {
    const { w, h, cells } = M, W = w * C, H = h * C;
    let walls = ''; cells.forEach((c, i) => { const x = (i % w) * C, y = Math.floor(i / w) * C; if (!c.n) walls += `M${x} ${y}h${C}`; if (!c.w) walls += `M${x} ${y}v${C}`; if (!c.e) walls += `M${x + C} ${y}v${C}`; if (!c.s) walls += `M${x} ${y + C}h${C}`; });
    $v().innerHTML = `<div class="qtop"><button data-act="kquit">← もどる</button><span>🌀 めいろ ${LVN[M.lv]}</span><span>${M.w}×${M.h}</span></div>
      <div class="card maze"><svg id="mz" viewBox="-6 -6 ${W + 12} ${H + 12}"><rect x="-6" y="-6" width="${W + 12}" height="${H + 12}" rx="10" fill="#f4fbe8"/>
      <g transform="translate(${W - C + 8} ${H - C + 8})">${artSVG(M.goal, C - 16).replace('<svg ', '<svg x="0" y="0" ')}</g>
      <g id="mzit">${M.items.map(i => `<polygon data-i="${i}" points="${star((i % w) * C + C / 2, Math.floor(i / w) * C + C / 2, 20, 9)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/>`).join('')}</g>
      <polyline id="mztr" fill="none" stroke="#ff8fb1" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity=".55" points=""/>
      <path d="${walls}" stroke="#7a9b4f" stroke-width="6" stroke-linecap="round" fill="none"/>
      <g id="mzme">${charInner(S.equip, 'normal')}</g></svg></div>
      <div class="kmsg" id="mzmsg">ゆびで たどってね</div>
      <div class="pad sm"><span></span><button data-act="kmv" data-arg="n">▲</button><span></span><button data-act="kmv" data-arg="w">◀</button><span></span><button data-act="kmv" data-arg="e">▶</button><span></span><button data-act="kmv" data-arg="s">▼</button><span></span></div>`;
    const svg = document.getElementById('mz');
    svg.addEventListener('pointerdown', e => { drag = true; try { svg.setPointerCapture(e.pointerId); } catch (er) { } mazeTouch(e); e.preventDefault(); });
    svg.addEventListener('pointermove', e => { if (drag) { mazeTouch(e); e.preventDefault(); } });
    const up = () => { drag = false; }; svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    mazeUpd();
  }
  function mazeUpd() {
    const me = document.getElementById('mzme'); if (!me) return;
    me.setAttribute('transform', `translate(${M.x * C + 6} ${M.y * C + 2}) scale(${((C - 12) / 200).toFixed(3)})`);
    document.getElementById('mztr').setAttribute('points', M.path.map(([x, y]) => `${x * C + C / 2},${y * C + C / 2}`).join(' '));
    document.querySelectorAll('#mzit [data-i]').forEach(p => p.style.display = M.got.includes(+p.dataset.i) ? 'none' : '');
    const m = document.getElementById('mzmsg'); if (m && !M.done) m.textContent = M.lv === 3 ? `ほし ${M.got.length} / 3` : 'ゆびで たどってね';
  }
  // ゆびの ばしょ → マス。となり の マス（かべ が ない）なら すすむ。ひとつ まえ の マス なら もどる
  function mazeTouch(e) {
    if (!M || M.done) return; const svg = document.getElementById('mz'), b = svg.getBoundingClientRect(), W = M.w * C + 12, H = M.h * C + 12;
    const sx = (e.clientX - b.left) / b.width * W - 6, sy = (e.clientY - b.top) / b.height * H - 6, cx = Math.floor(sx / C), cy = Math.floor(sy / C);
    if (cx < 0 || cy < 0 || cx >= M.w || cy >= M.h) return;
    let k = 0; while ((cx !== M.x || cy !== M.y) && k++ < 3) { const dx = Math.sign(cx - M.x), dy = Math.sign(cy - M.y), d = Math.abs(cx - M.x) >= Math.abs(cy - M.y) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n'); if (!step(d)) break; }
  }
  function step(d) {
    const c = M.cells[M.y * M.w + M.x]; if (!c[d]) return false;
    const nx = M.x + ({ e: 1, w: -1 }[d] || 0), ny = M.y + ({ s: 1, n: -1 }[d] || 0), pv = M.path[M.path.length - 2];
    if (pv && pv[0] === nx && pv[1] === ny) M.path.pop(); else M.path.push([nx, ny]);
    M.x = nx; M.y = ny; const i = ny * M.w + nx;
    if (M.items.includes(i) && !M.got.includes(i)) { M.got.push(i); sOk(); say(NTH[M.got.length - 1] || `${M.got.length}こめ`); } else sTap();
    mazeUpd();
    if (nx === M.w - 1 && ny === M.h - 1) { if (M.lv === 3 && M.got.length < 3) { const m = document.getElementById('mzmsg'); if (m) m.textContent = 'ほしを ぜんぶ ひろってね'; say('ほしを ぜんぶ ひろってね'); } else goal(); }
    return true;
  }
  function mazeMove(d) { if (!M || M.done) return; if (!step(d)) sNg(); }
  function goal() {
    M.done = true; drag = false; S.kids.maze = (S.kids.maze || 0) + 1; S.kids.mz = S.kids.mz || {}; S.kids.mz[M.lv] = (S.kids.mz[M.lv] || 0) + 1;
    const pts = M.lv, opened = M.lv < 3 && S.kids.mz[M.lv] === 3; S.points += pts; save(); sBuy(); say('ゴール！ すごいね');
    const m = document.getElementById('mzmsg'); if (m) m.textContent = '🎉 ゴール！'; const me = document.getElementById('mzme'); if (me) me.innerHTML = charInner(S.equip, 'happy');
    if (opened) Lsel.maze = M.lv + 1;
    setTimeout(() => showPop(`${charSVG(S.equip, 'happy', 'hop')}<h3>ゴール！</h3><div class="stars">⭐＋${pts}</div>${opened ? `<div class="stars">🔓 めいろ ${LVN[M.lv + 1]} が ひらいたよ！</div>` : ''}<div class="btns"><button class="big gray" data-act="kquit">おわる</button><button class="big" data-act="kmaze">つぎの めいろ</button></div>`), 600);
  }
  function stopMaze() { M = null; drag = false; }

  Object.assign(ACT, {
    close: () => closePop(),   // ポップアップの OK・とじる（へやごとに つくる）
    klv: a => { const [t, l] = a.split('|'), lv = +l; if (t === 'maze' ? !mazeOpen(lv) : !lvOpen(t, lv)) { sNg(); return showPop(`<h3>🔒 まだ ひらいて いないよ</h3><div>${t === 'maze' ? `${LVN[lv - 1]} で 3かい ゴール` : `${LVN[lv - 1]} で 5もん ちゅう 4もん せいかい`} すると ひらくよ</div><div class="btns"><button class="big" data-act="close">OK</button></div>`); } Lsel[t] = lv; sTap(); menu(); },
    kstart: a => { const [t, m] = a.split('|'); sTap(); start(t, m); },
    kpick: a => pickA(a),
    ktab: g => { tab = g; sTap(); menu(); scrollTo(0, 0); },
    ksay: () => { if (Q && Q.cur && !Q.cur.pre) say(Q.cur.say); },
    kquit: () => { closePop(); if (typeof speechSynthesis !== 'undefined') try { speechSynthesis.cancel(); } catch (e) { } clearTimeout(preT); Q = null; stopMaze(); menu(); },
    kmaze: () => { closePop(); sTap(); mazeNew(); },
    kmv: d => mazeMove(d),
    kvoice: () => { S.settings.kidsVoice = S.settings.kidsVoice === false; save(); sTap(); menu(); if (S.settings.kidsVoice) say('よみあげ オン'); },
  });
  document.addEventListener('keydown', e => { const d = { ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e' }[e.key]; if (d && M) { e.preventDefault(); mazeMove(d); } });
  window.__hajime = { KT, makeQ, start, pickA, get Q() { return Q; }, get M() { return M; }, mazeNew, mazeMove, mazeTouch, WORDS, ANI, VERB, actSVG, lvOpen, stkKey };
  updPts(); ready.then(() => { updPts(); menu(); document.body.dataset.ready = '1';
    // まちの じゅうにん の しゅくだい（#hw=だれ|kcount-2）：その もんだい を すぐ はじめる
    if (typeof HW !== 'undefined' && HW) { const [t, l] = HW.key.split('-'); if (KT[t]) { tab = KT[t].g; start(t, 'p', +l || 1); } }
  });
})();
