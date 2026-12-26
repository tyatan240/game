// ほぞん（S.kioku）・⭐・レベル・よみあげ・学習きろく。core.js の S／save を つかう
export const GAMES = ['fruit', 'grid', 'pair'];
export const GN = { fruit: 'くだものの おさら', grid: 'マスの きおく', pair: 'ペアさがし' };
export const KS = () => S.kioku;
export const speed = () => S.settings.kiokuSpeed || 1;
const day = () => { const d = KS().day; if (d.d !== todayStr()) { d.d = todayStr(); d.pts = 0; } return d; };
export const capLeft = () => S.settings.kiokuDaily > 0 ? Math.max(0, S.settings.kiokuDaily - day().pts) : Infinity;   // 0 は せいげん なし
// ⭐を 足す（1日の じょうげん まで）。もらえた かず を かえす
export function addStars(n) { const g = Math.min(n, capLeft()); if (g > 0) { S.points += g; day().pts += g; } save(); return g; }
// せいかい が up こ つづくと レベル＋1、まちがい が 2こ つづくと −1。res：1 せいかい・0 おしい（つづきが きれる だけ）・-1 まちがい
export function judge(game, res, up = 3) {
  const g = KS()[game]; g.run = res === 0 ? 0 : res > 0 ? Math.max(0, g.run) + 1 : Math.min(0, g.run) - 1; let ch = 0;
  if (g.run >= up) { g.run = 0; if (g.lv < 10) { g.lv++; ch = 1; if (g.lv > g.best) { g.best = g.lv; ch = 2; } } }   // ch 2：はじめての レベル（⭐＋2 は この とき だけ）
  else if (g.run <= -2) { g.run = 0; if (g.lv > 1) { g.lv--; ch = -1; } }
  save(); return ch;
}
export function played(game) { KS()[game].plays++; save(); }
// 3つ とも Lv10 に なった → ものしり メガネ（1かい だけ）
export function prize() { if (S.owned.includes('a_kioku') && !(S.settings.admin && S.adminBackup && !S.adminBackup.includes('a_kioku'))) return false; if (!GAMES.every(g => KS()[g].best >= 10)) return false; grantItem('a_kioku'); save(); return true; }

const voiceOn = () => S.settings.sound !== false && S.settings.kidsVoice !== false;
export function say(t, force) {
  try { if (!(force || voiceOn()) || !('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = .9; u.pitch = 1.1; speechSynthesis.speak(u); } catch (e) { }
}
export const hush = () => { try { speechSynthesis.cancel(); } catch (e) { } };
export const lhNew = () => { try { const id = LH.newInstance(); LH.begin(id); return id; } catch (e) { return ''; } };
export function lhRec(iid, o) { try { LH.recordAttempt({ questionInstanceId: iid, subject: 'kioku', mode: 'practice', attemptNumber: 1, ...o }); } catch (e) { /* きろく できなくても ゲームは つづける */ } }

// じかんの しごと（がめんを かえたら ぜんぶ とめる）。テストは window.__kiokuFast で はやく できる
let ts = [];
export const ms = n => window.__kiokuFast ? Math.min(n, 30) : n;
export const later = (f, n) => { ts.push(setTimeout(f, ms(n))); };
export const stopAll = () => { ts.forEach(clearTimeout); ts = []; hush(); };
