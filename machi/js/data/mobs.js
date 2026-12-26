// まちの モブじゅうにん（4にん）：おべんきょうの「しゅくだい」を たのんでくる
// キャラの え は core.js の CH に ある（おへやの ITEMS には いれない＝かえない・もちものに ならない）
// しゅくだいは かなえてから 1じかん たつと また でる（HW_COOLDOWN）
import { LETTER } from '../../../abc/js/data/letters.js';
import { WORD } from '../../../abc/js/data/words.js';
import { knownOf } from '../../../abc/js/game/state.js';

export const HW_COOLDOWN = 60 * 60 * 1000;
export const HW_REWARD = 10; // おれいの ⭐
export const PROG_STAGES = 30; // プログラミングの ステージの かず（program/index.html の LEVELS）

export const MOBS = [
  { id: 'mob_pig', name: 'こぶたの ブブ', subj: 'sansu', sname: 'さんすう', page: '../sansu/index.html' },
  { id: 'mob_tanuki', name: 'たぬきの ポン', subj: 'kokugo', sname: 'こくご', page: '../kokugo/index.html' },
  { id: 'mob_chick', name: 'ひよこの ピヨ', subj: 'eigo', sname: 'えいご', page: '../eigo/index.html' },
  { id: 'mob_frog', name: 'かえるの ケロ', subj: 'prog', sname: 'プログラミング', page: '../program/index.html' },
];
export const MOB = Object.fromEntries(MOBS.map(m => [m.id, m]));

export const mobEquip = id => ({ char: id, outfit: 'o_none', hat: 'h_none', acc: 'a_none' });

// えいごの しゅくだいが できるか（ABCぼうけんで 3つ いじょう おぼえた しゅるい）
function abcSave() { try { return JSON.parse(localStorage.getItem(PKEY('abc-adventure-v1')) || 'null') || {}; } catch { return {}; } }
function eigoTypes() {
  const k = knownOf(abcSave()), letters = k.learned.filter(id => LETTER[id]).length, words = k.words.filter(id => WORD[id] && !WORD[id].future).length; // これまでに おぼえた もの（「はじめから」でも へらない）
  return ETYPES.filter(t => S.settings.etypes[t.id].on && (t.need === 'letters' ? letters : t.need === 'words' ? words : 0) >= 3); // ワールド3・はじめの おとは しゅくだいに しない
}
function progUnlocked() {
  let best = {}; try { best = (JSON.parse(localStorage.getItem(PKEY('piko-prog-v1')) || 'null') || {}).best || {}; } catch { }
  const out = []; for (let i = 0; i < PROG_STAGES; i++) { if (i === 0 || (best[i - 1] || 0) > 0) out.push(i); else break; }
  return out;
}
const pick = a => a[(Math.random() * a.length) | 0];

// ねんちょう（GRADE()==='nencho'）は やさしい しゅくだい（2026-12）：
//   さんすう・こくご → はじめての おべんきょう（hajime/）の もんだい 5もん（ひらいて いる ★ から）
//   えいご → もじを きいて えらぶ の テスト1 だけ、プログラミング → ステージ 1〜3 だけ
const NEN = () => typeof GRADE === 'function' && GRADE() === 'nencho';
const KIDS_HW = { sansu: ['kcount', 'kmore', 'kadd', 'kshape', 'kclock', 'kseq', 'kten', 'ksize', 'kmem', 'kpat'], kokugo: ['khira', 'kword', 'kfirst', 'kcollect', 'kshiri', 'ktwo'] };
const kidsLvOpen = (t, lv) => lv === 1 || !!((S.kids && S.kids.stk) || {})[lv === 2 ? t : `${t}@${lv - 1}`];
const NEN_PROG = 3;
// いまの がくねん に あう しゅくだい か（ねんちょう ⇔ 1ねんせい が かわったら つくりなおす）
export function hwFits(subj, key) {
  const k = String(key || ''), kids = /^k[a-z]+-[123]$/.test(k) && (KIDS_HW[subj] || []).includes(k.split('-')[0]);
  if (subj === 'sansu' || subj === 'kokugo') return NEN() ? kids : !kids;
  if (subj === 'eigo') return !NEN() || k === 'ealisten-1';
  if (subj === 'prog') return !NEN() || +k < NEN_PROG;
  return true;
}
export const hwPage = (m, key) => (m.subj === 'sansu' || m.subj === 'kokugo') && hwFits(m.subj, key) && NEN() ? '../hajime/index.html' : m.page;
// あたらしい しゅくだいを えらぶ（レベル・もんだいは ランダム）→ { key, label } / null（まだ できない）
export function newHomework(subj) {
  if (NEN()) {
    if (KIDS_HW[subj]) { const t = pick(KIDS_HW[subj]), lv = pick([1, 2, 3].filter(l => kidsLvOpen(t, l))); return { key: `${t}-${lv}`, label: `「${KIDS_TOPIC[t] || t}」（★${lv}）を 5もん` }; }
    if (subj === 'eigo') { if (!eigoTypes().some(t => t.id === 'ealisten')) return null; return { key: 'ealisten-1', label: `${ETYPE.ealisten.name}（${TLV[0].name}）の れんしゅう` }; }
    if (subj === 'prog') { const st = pick(progUnlocked().filter(i => i < NEN_PROG)); return { key: String(st), label: `ステージ ${st + 1} を クリア` }; }
  }
  // しゅくだい は 🏆テスト：ひらいて いる レベル から えらぶ（ひとつも なければ れんしゅう）
  const lvOf = id => { const op = [1, 2, 3].filter(l => typeof testUnlocked !== 'function' || testUnlocked(id + '-' + l)); return op.length ? pick(op) : 1 + ((Math.random() * 3) | 0); };
  const what = key => typeof testUnlocked === 'function' && testUnlocked(key) ? 'の 🏆テスト' : 'の れんしゅう';
  if (subj === 'sansu') { const ts = TYPES.filter(t => S.settings.types[t.id].on); if (!ts.length) return null; const t = pick(ts); const lv = lvOf(t.id), key = t.id + '-' + lv; return { key, label: `${t.name}（${TLV[lv - 1].name}）${what(key)}` }; }
  if (subj === 'kokugo') { const ts = KTYPES.filter(t => S.settings.ktypes[t.id].on); if (!ts.length) return null; const t = pick(ts); const lv = lvOf(t.id), key = t.id + '-' + lv; return { key, label: `${t.name}（${TLV[lv - 1].name}）${what(key)}` }; }
  if (subj === 'eigo') { const ts = eigoTypes(); if (!ts.length) return null; const t = pick(ts); const lv = lvOf(t.id), key = t.id + '-' + lv; return { key, label: `${t.name}（${TLV[lv - 1].name}）${what(key)}` }; }
  if (subj === 'prog') { const st = pick(progUnlocked()); return { key: String(st), label: `ステージ ${st + 1} を クリア` }; }
  return null;
}
export const NOT_YET = { eigo: 'ABCぼうけんで もじを 3つ おぼえたら てつだってね！', sansu: 'いまは もんだいが えらばれて いないみたい', kokugo: 'いまは もんだいが えらばれて いないみたい' };
