// もんだいを つくる（がめんに さわらない。node でも うごく）
import { FRUITS, FR, FRUIT_LV, FRUIT_KINDS, GRID_LV, PAIR_LV, KANA } from './data.js';
export const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ALL = FRUITS.map(f => f.id);

// id に にている もの を さきに、まだ つかっていない くだもの から n こ
const alike = (id, not, n) => { const ok = x => x !== id && !not.includes(x), near = shuffle(FR[id].like.filter(ok)); return [...near, ...shuffle(ALL.filter(x => ok(x) && !near.includes(x)))].slice(0, n); };

// ① くだものの おさら。scene＝おさらの ならび（null は あき）、after＝もう いちど みせる ならび（なければ null）
export function makeFruit(lv, last = '', force = '') {
  const L = FRUIT_LV[lv];
  const pool = FRUIT_KINDS.filter(k => k[1] <= lv && k[0] !== last).flatMap(k => k[1] >= lv - 3 ? [k[0], k[0]] : [k[0]]);   // あたらしい しゅるい を おおめに
  const kind = force || pick(pool);
  let n = L.n; if (kind === 'order') n = lv >= 10 ? 6 : lv >= 8 ? 5 : 4;   // じゅんに ぜんぶ こたえる ので すこし へらす
  const row = ['nth', 'order', 'swap'].includes(kind) || (lv >= 4 && kind !== 'added' && Math.random() < .4);
  let scene = shuffle(ALL).slice(0, n), after = null, q = { lv, kind, row, sec: L.sec };
  if (kind === 'count') {
    const c = r(1, Math.min(5, n - 1)), t = scene[0]; scene = shuffle([...Array(c).fill(t), ...scene.slice(1, 1 + n - c)]);
    return { ...q, scene, after, target: t, ans: c, choices: [1, 2, 3, 4, 5], say: `${FR[t].ja}は いくつ あった？` };
  }
  if (lv >= 3 && (kind === 'was' || kind === 'which') && Math.random() < .5) scene[1] = scene[0], scene = shuffle(scene);
  if (kind === 'was') {
    const yes = Math.random() < .5, t = yes ? pick(scene) : alike(pick(scene), scene, 1)[0];
    return { ...q, scene, after, target: t, ans: yes ? 'yes' : 'no', choices: ['yes', 'no'], say: `${FR[t].ja}は あった？` };
  }
  if (kind === 'which') { const t = pick(scene); return { ...q, scene, after, target: t, ans: t, choices: shuffle([t, ...alike(t, scene, lv === 1 ? 2 : 3)]), say: 'あった くだものを 1つ えらんでね' }; }
  if (kind === 'gone') { const i = r(0, n - 1), t = scene[i]; after = scene.map((x, k) => k === i ? null : x); return { ...q, scene, after, target: t, ans: t, choices: shuffle([t, ...alike(t, scene, lv <= 3 ? 2 : 3)]), say: 'なにが なくなった？' }; }
  if (kind === 'nth') {
    const right = lv >= 7 && Math.random() < .5, k = r(2, n - 1), i = right ? n - k : k - 1, t = scene[i];
    return { ...q, scene, after, at: i, target: t, ans: t, choices: shuffle([t, ...shuffle(scene.filter(x => x !== t)).slice(0, 3)]), say: `${right ? 'みぎ' : 'ひだり'}から ${k}ばんめは どれ？` };
  }
  if (kind === 'order') return { ...q, scene, after, ans: [...scene], choices: shuffle(scene), say: 'ひだりから じゅんばんに タップしてね' };
  if (kind === 'added') { const i = r(0, n), t = pick(ALL.filter(x => !scene.includes(x))); scene.splice(i, 0, null); after = scene.map((x, k) => k === i ? t : x); return { ...q, scene, after, target: t, ans: [i], tap: 1, say: 'ふえた くだものを タップしてね' }; }
  const [a, b] = shuffle(scene.map((_, i) => i)).slice(0, 2); after = [...scene]; after[a] = scene[b]; after[b] = scene[a];
  return { ...q, kind: 'swap', scene, after, ans: [a, b].sort((x, y) => x - y), tap: 2, say: 'いれかわった 2つを タップしてね' };
}

// ② マスの きおく。marks＝[{at,m}]（m は 0・1 の しゅるい）、ans＝タップする マス（じゅんばん の とき は その じゅん）
export const MARKS = ['ほし', 'ハート', 'クローバー', 'しずく'];
export function makeGrid(lv) {
  const L = GRID_LV[lv], [ma, mb] = shuffle([0, 1, 2, 3]), cells = shuffle([...Array(L.g * L.g).keys()]).slice(0, L.n);
  const t = L.two ? L.n === 5 ? 3 : r(L.n / 2, L.n / 2 + 1) : L.n;   // 2しゅるい：タップする ほうの かず
  const marks = cells.map((at, i) => ({ at, m: i < t ? ma : mb })), ans = cells.slice(0, t);
  return { lv, ...L, marks, ans, target: ma, say: L.seq ? 'ひかった じゅんばんに タップしてね' : L.two ? `${MARKS[ma]}だけ タップしてね` : `${MARKS[ma]}は どこに あった？`, look: L.seq ? 'ひかる じゅんばんを おぼえてね' : 'どこかな？ おぼえてね' };
}

// ③ ペアさがし。cards＝[{p:ペアの ばんごう, t:みせかた, v}]
export function makePair(lv, kind, words = []) {
  const n = PAIR_LV[lv]; let ps;
  if (kind === 'num') ps = shuffle([...Array(10).keys()].map(i => i + 1)).slice(0, n).map(k => [{ t: 'txt', v: String(k) }, { t: 'dots', v: k }]);
  else if (kind === 'kana') ps = shuffle(KANA).slice(0, n).map(([h, k]) => [{ t: 'txt', v: h }, { t: 'kata', v: k }]);
  else if (kind === 'en') ps = shuffle(words).slice(0, n).map(w => [{ t: 'word', v: w.art }, { t: 'eng', v: w.word.toLowerCase(), say: w.speak || w.word }]);
  else if (kind === 'add') ps = shuffle([...Array(11).keys()].map(i => i + 2)).slice(0, n).map(s => { const a = r(Math.max(1, s - 9), Math.min(9, s - 1)); return [{ t: 'txt', v: `${a}＋${s - a}` }, { t: 'sum', v: String(s) }]; });
  else ps = shuffle(ALL).slice(0, n).map(f => [{ t: 'fruit', v: f }, { t: 'fruit', v: f }]);
  return { lv, kind, pairs: ps.length, cards: shuffle(ps.flatMap((c, p) => c.map(x => ({ ...x, p })))) };
}
export const pairStars = (turns, pairs) => turns <= pairs * 1.5 ? 3 : turns <= pairs * 2.5 ? 2 : 1;
