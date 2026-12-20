/* ふしぎな じっけんしつ の ほぞん・⭐・学習きろく。
   ほぞん：localStorage と IndexedDB（moko-science / kv）の「moko-science-v1」（こどもごと：core.js の PKEY）
   ⭐：おうち の S.points に たす だけ（core.js の save()）。おなじ ごほうび は rewards の キーで 1かい だけ
   学習きろく：LH（common/learning-history.js）に subject 'rika' で かく。かけなくても じっけん は とめない */
const BASE = 'moko-science-v1';
export const KEY = typeof PKEY === 'function' ? PKEY(BASE) : BASE;
export const SCHEMA = 1;

export const defSci = () => ({
  v: 1, schema: SCHEMA, t: 0,
  settings: { level: 'easy', voice: true, sfx: true, flow: true, field: false, speed: 1 },
  exps: {},        // { M01:{ done, at, predict, predictOk, checkOk, tries } }
  missions: {},    // { MM01:{ done, at, tries } }
  disc: {},        // { はっけんid:{ at, lab, ws, result } }
  used: {},        // { どうぐid: つかった かず }
  free: [],        // [{ id, name, lab, at, ws }]（じゆう けんきゅう の ほぞん）
  rewards: {},     // { ごほうびの キー: もらった じこく }
  stats: { changes: 0, runs: 0, hints: 0 },
});
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export function normSci(v) {
  const d = defSci(); v = obj(v);
  return { ...d, ...v, schema: SCHEMA, settings: { ...d.settings, ...obj(v.settings) }, exps: { ...obj(v.exps) }, missions: { ...obj(v.missions) }, disc: { ...obj(v.disc) },
    used: { ...obj(v.used) }, free: Array.isArray(v.free) ? v.free.filter(x => x && x.ws).slice(0, 60) : [], rewards: { ...obj(v.rewards) }, stats: { ...d.stats, ...obj(v.stats) } };
}
function load() { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object') return normSci(v); } catch (e) { } return defSci(); }
export const SCI = load();

const DBN = 'moko-science'; let dbp = null;
const idb = () => dbp || (dbp = new Promise((ok, ng) => { try { const q = indexedDB.open(DBN, 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error); } catch (e) { ng(e); } }));
const idbPut = v => idb().then(db => { db.transaction('kv', 'readwrite').objectStore('kv').put(v, KEY); }).catch(() => { });
const idbGet = () => Promise.race([idb().then(db => new Promise(ok => { const r = db.transaction('kv', 'readonly').objectStore('kv').get(KEY); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); })).catch(() => null), new Promise(ok => setTimeout(() => ok(null), 1500))]);
export function saveSci() { SCI.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(SCI)); } catch (e) { } try { idbPut(JSON.parse(JSON.stringify(SCI))); } catch (e) { } }
// IndexedDB の ほうが あたらしければ つかう（よみこみに しっぱい しても ほかの へやの データ には さわらない）
export const sciReady = idbGet().then(d => {
  if (!d || typeof d !== 'object' || (d.t || 0) <= (SCI.t || 0)) return false;
  Object.assign(SCI, normSci(d)); try { localStorage.setItem(KEY, JSON.stringify(SCI)); } catch (e) { } return true;
});
addEventListener('pagehide', () => { try { if (SCI.t) localStorage.setItem(KEY, JSON.stringify(SCI)); } catch (e) { } });

/* ---------- ⭐ ---------- */
export const points = () => (typeof S !== 'undefined' && S ? S.points : 0);
export function giveStars(n, key) {
  if (!n || SCI.rewards[key]) return 0;
  SCI.rewards[key] = Date.now(); saveSci();
  try { if (typeof S !== 'undefined') { S.points += n; save(); } } catch (e) { }
  return n;
}

/* ---------- けんきゅういん ランク（はっけん・ミッション・じっけん で あがる。あそんだ じかん では あがらない）---------- */
export const RANKS = ['みならい けんきゅういん', 'ちびっこ かがくしゃ', 'はっけん けんきゅういん', 'ものしり かがくしゃ', 'ベテラン けんきゅういん', 'てんさい はつめいか', 'モコ はかせ'];
const RANK_AT = [0, 3, 7, 12, 18, 25, 33];
export function rankScore() { return Object.keys(SCI.disc).length + Object.values(SCI.missions).filter(m => m.done).length + Object.values(SCI.exps).filter(e => e.done).length; }
export function rank() { const s = rankScore(); let r = 0; RANK_AT.forEach((v, i) => { if (s >= v) r = i; }); return { lv: r + 1, name: RANKS[r], score: s, next: RANK_AT[r + 1] ?? null }; }

/* ---------- 学習きろく（じっけん かつどう と りかいど かくにん を わける）----------
   かつどう：subject 'rika'・mode 'experiment'|'mission'|'free'。isCorrect は「さいごまで できたか」（せいとうりつ には いれない）
   じかん：さわって いた じかん だけ（30びょう さわらないと かぞえない・がめんが かくれて いる ときも かぞえない）
   りかいど かくにん：mode 'check'。ふつうの もんだい と おなじ（はじめの こたえ で せいとうりつ） */
const IDLE = 30000;
let act = null, lastPoke = 0;
export const Learn = {
  start(o) {
    Learn.finish(false);
    act = { ...o, iid: null, t0: Date.now(), active: 0, runs: 0, changes: 0, hints: 0, predict: null, predictOk: null, inst: new Set(), disc: [], done: false };
    lastPoke = Date.now();
    try { if (typeof LH !== 'undefined') { LH.startSession({ subject: 'rika', mode: o.mode }); act.iid = LH.newInstance(); LH.begin(act.iid); } } catch (e) { }
    return act;
  },
  get cur() { return act; },
  poke() { lastPoke = Date.now(); },
  note(k, v = 1) { if (!act) return; if (k === 'inst') act.inst.add(v); else if (k === 'disc') act.disc.push(v); else act[k] = (act[k] || 0) + v; },
  predict(choice, ok) { if (act) { act.predict = choice; act.predictOk = ok; } },
  finish(done) {
    if (!act) return; const a = act; act = null;
    if (done) a.done = true;
    try {
      if (typeof LH === 'undefined' || !a.iid) return;
      if (a.active < 3000 && !a.done && !a.disc.length) { LH.endSession(); return; }   // すぐ でた ときは のこさない
      LH.recordAttempt({ questionInstanceId: a.iid, questionKey: `rika:${a.lab}:${a.id}`, subject: 'rika', topic: a.lab, skill: a.lab + '-' + a.mode, mode: a.mode,
        questionText: a.title, correctAnswer: '', userAnswer: a.done ? 'できた' : 'とちゅう', isCorrect: !!a.done, attemptNumber: 1, hintUsed: a.hints > 0,
        measuredMs: a.active, capMs: 2 * 3600000, earnedStars: a.stars || 0,
        params: { lab: a.lab, id: a.id, kind: a.mode, start: a.t0, end: Date.now(), runs: a.runs, changes: a.changes, hints: a.hints, predict: a.predict, predictOk: a.predictOk, instruments: [...a.inst], discoveries: a.disc } });
      LH.endSession();
    } catch (e) { }
  },
  // りかいど かくにん の 1もん
  check(q, lab, id, answer, ok, n) {
    try {
      if (typeof LH === 'undefined') return;
      if (!q.iid) { q.iid = LH.newInstance(); LH.begin(q.iid); }
      LH.recordAttempt({ questionInstanceId: q.iid, questionKey: `rika:${lab}:check:${id}`, subject: 'rika', topic: lab, skill: lab + '-check', mode: 'check',
        questionText: q.q, correctAnswer: q.c[q.a], userAnswer: answer, isCorrect: ok, attemptNumber: n });
    } catch (e) { }
  },
};
setInterval(() => { if (act && !document.hidden && Date.now() - lastPoke < IDLE) act.active += 1000; }, 1000);
addEventListener('pagehide', () => Learn.finish(false));

/* ---------- こえ・おと ---------- */
export function say(t) {
  try {
    if (!SCI.settings.voice || (typeof S !== 'undefined' && S.settings && S.settings.sound === false) || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/[⭐✨🔬🧲💡❓！]/g, '')); u.lang = 'ja-JP'; u.rate = 0.95; speechSynthesis.speak(u);
  } catch (e) { }
}
export function sfx(name) {
  try {
    if (!SCI.settings.sfx || typeof beep !== 'function') return;
    ({ tap: () => beep(520, .06, .06), place: () => beep(392, .08, .08), ok: () => (typeof sOk === 'function' ? sOk() : beep(880)), ng: () => beep(220, .15, .08),
      click: () => beep(1200, .03, .05), find: () => { beep(784, .1); setTimeout(() => beep(988, .1), 100); setTimeout(() => beep(1319, .3), 200); }, buzz: () => beep(110, .3, .08) }[name] || (() => { }))();
  } catch (e) { }
}
