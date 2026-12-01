/* おへや ＝ おうちで えらんだ キャラが まちで すんでいる いえの なか（index.html で つかう）
   - まちで いえに すんでいる キャラを えらぶと、おへやの かべ・ゆか・かぐ は その いえの なか（moko-town-v1 の objects[].room）に なる
   - おへやで かえると まちの いえにも かく。まちで かえた ものは おうちを ひらいた ときに よむ
   - いえの ない キャラ（はじめの モコ など）の おへやは S.baseRoom に とっておく（もとの おへや）
   データは たすだけ：moko-math-v1 の baseRoom・roomOwner、moko-town-v1 は もとから ある room を つかう */
const RL_KEY = PKEY('moko-town-v1');   // こどもごと（docs/kids-profiles-spec.md）
let rlReady = false; // まちから よみおわるまで まちへは かかない（ふるい へやで うわがき しない）
function rlTown() { try { const t = JSON.parse(localStorage.getItem(RL_KEY) || 'null'); return t && Array.isArray(t.objects) ? t : null; } catch (e) { return null; } }
function rlWrite(t) {
  t.t = Date.now(); try { localStorage.setItem(RL_KEY, JSON.stringify(t)); } catch (e) { }
  try { const q = indexedDB.open('moko-town', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => { try { q.result.transaction('kv', 'readwrite').objectStore('kv').put(t, RL_KEY); } catch (e) { } }; } catch (e) { }
}
// その キャラが すんでいる いえ（モコの おうち は のぞく。モコの おうちは もとの おへや）
function rlHouse(t, c) { return t ? t.objects.find(o => o.type !== 'moko_house' && Array.isArray(o.residents) && o.residents.includes(c)) || null : null; }
const rlOwn = id => !!ITEM[id] && S.owned.includes(id);
function rlRoomOf(o) { const r = o.room || {}; return { wall: r.wall && rlOwn(r.wall) ? r.wall : 'w_cream', floor: r.floor && rlOwn(r.floor) ? r.floor : 'f_wood', furn: (r.furn || []).filter(rlOwn) }; }
const rlCur = () => ({ wall: S.equip.wall, floor: S.equip.floor, furn: [...S.furn] });
function rlSet(r) { S.equip.wall = r.wall; S.equip.floor = r.floor; S.furn = [...r.furn]; }
const rlSame = (a, b) => a.wall === b.wall && a.floor === b.floor && a.furn.join() === b.furn.join();
// おうちを ひらいた とき：まちの いえの なかを おへやに よみこむ
function roomPull() {
  const t = rlTown(), h = rlHouse(t, S.equip.char), owner = S.roomOwner || null;
  if (h) { if (owner === null) S.baseRoom = rlCur(); rlSet(rlRoomOf(h)); if (S.roomOwner !== h.id) S.roomAt = 0; S.roomOwner = h.id; }
  else if (owner !== null) { if (S.baseRoom) rlSet(S.baseRoom); S.roomOwner = null; S.roomAt = 0; }
  rlReady = true; save();
}
// おへやを かえた あと（render）：まちの いえに かく。キャラが かわったら へやを いれかえる
function roomPush() {
  if (!rlReady) return;
  const t = rlTown(), owner = S.roomOwner || null, h = rlHouse(t, S.equip.char), target = h ? h.id : null;
  if (owner !== target) {
    if (owner === null) S.baseRoom = rlCur();
    else { const o = t && t.objects.find(x => x.id === owner); if (o) { o.room = rlCur(); rlWrite(t); } }
    if (h) rlSet(rlRoomOf(h)); else if (S.baseRoom) rlSet(S.baseRoom);
    S.roomOwner = target; S.roomAt = 0; save(); return;
  }
  if (h) { const r = rlCur(); if (!rlSame(r, rlRoomOf(h))) { h.room = r; rlWrite(t); } }
}
// いまの おへやが どの いえの なかか（ひょうじ よう）
function roomHouseName() { const t = rlTown(), h = rlHouse(t, S.equip.char); return h ? h : null; }

/* ---------- へやを ふやす（docs/house-rooms-spec.md 第1段階）----------
   1ばんめ の へや ＝ いままでの おへや（S.equip.wall・floor・S.furn。まちの いえ なら room）。いつも かわらない。
   2ばんめ いこう ＝ モコの おうち は S.baseRooms、まちの いえ は objects[].rooms（null ＝ まだ つくっていない）。
   S.roomAt ＝ いま みている へや。 */
function roomCtx() { const t = rlTown(), h = rlHouse(t, S.equip.char); return { t, h }; }
function roomCount(c = roomCtx()) { return c.h ? roomsOfHouse(c.h) : (ADMIN() ? 4 : Math.max(2, Math.min(4, S.baseRoomMax || 2))); }
function roomExtras(c) { if (c.h) { if (!Array.isArray(c.h.rooms)) c.h.rooms = []; return c.h.rooms; } return S.baseRooms; }
function roomIdx(c = roomCtx()) { const n = roomCount(c), i = S.roomAt | 0; return i < n ? i : 0; }
// i ばんめ の へや（0 は いままでの おへや）。まだ つくっていなければ null
function roomGet(i, c = roomCtx()) {
  if (!i) return { kind: 'main', wall: S.equip.wall, floor: S.equip.floor, furn: S.furn, guests: [] };
  const r = roomClean(roomExtras(c)[i - 1]); if (!r) return null;
  return { ...r, wall: rlOwn(r.wall) ? r.wall : 'w_cream', floor: rlOwn(r.floor) ? r.floor : 'f_wood', furn: r.furn.filter(rlOwn) };
}
const roomCur = () => roomGet(roomIdx()) || roomGet(0);
// roomSVG に わたす もの（いまの キャラ は どの へやにも いる）
function roomView() { const i = roomIdx(); if (!i) return S; const r = roomCur(); return { equip: { ...S.equip, wall: r.wall, floor: r.floor }, furn: r.furn }; }
function roomSave(c, i, r) {
  const ex = roomExtras(c); while (ex.length < i - 1) ex.push(null); ex[i - 1] = { kind: r.kind, wall: r.wall, floor: r.floor, furn: [...r.furn], guests: [...(r.guests || [])] };
  if (c.h) rlWrite(c.t); save();
}
// いま みている へや に かべ・ゆか を つける／かぐ を おく・しまう（place＝おく だけ）
function roomSetItem(id, place) {
  const it = ITEM[id]; if (!it) return; const c = roomCtx(), i = roomIdx(c);
  if (!i) { if (it.cat === 'furn') { if (!S.furn.includes(id)) S.furn.push(id); else if (!place) S.furn = S.furn.filter(x => x !== id); } else equipItem(id); return; }
  const r = roomGet(i, c); if (!r) return;
  if (it.cat === 'furn') r.furn = r.furn.includes(id) ? (place ? r.furn : r.furn.filter(x => x !== id)) : [...r.furn, id];
  else if (it.cat === 'wall' || it.cat === 'floor') r[it.cat] = id;
  roomSave(c, i, r);
}
const roomHas = id => { const r = roomCur(), it = ITEM[id]; return !!it && (it.cat === 'furn' ? r.furn.includes(id) : r[it.cat] === id); };
// へやを つくる・しゅるいを かえる（かぐ は そのまま）
function roomMake(i, kind) {
  const c = roomCtx(); if (i < 1 || i >= roomCount(c)) return;
  const old = roomGet(i, c);
  roomGifts(kind).forEach(id => { if (!S.owned.includes(id)) grantItem(id); });   // その しゅるいの はじめの かべ・ゆか を もらう
  if (old) { old.kind = kind; roomSave(c, i, old); } else roomSave(c, i, roomNew(kind, rlOwn));
  S.roomAt = i; save();
}
// えらべる しゅるい（おしろ だけ の へや は おしろの おうち）
function roomKinds(c = roomCtx()) { return Object.keys(ROOM_KINDS).filter(k => k !== 'main' && (!ROOM_KINDS[k].castle || (c.h && c.h.type === 'house_castle'))); }
function roomName(i, c = roomCtx()) { const r = roomGet(i, c); return r ? ROOM_KINDS[r.kind].i + ' ' + ROOM_KINDS[r.kind].n : '＋ あたらしい へや'; }

/* ---------- へやに あそびに きている なかま（2ばんめ の へや から・2にん まで）---------- */
const roomLook = c => ({ ...S.equip, ...(S.looks && S.looks[c] || {}), char: c });
// roomSVG の chars（なかまが いない ときは null ＝ いままでどおり）
function roomChars() { const i = roomIdx(); if (!i) return null; const g = (roomCur().guests || []).filter(c => c !== S.equip.char && rlOwn(c)); return g.length ? [S.equip, ...g.map(roomLook)] : null; }
function roomGuest(id) {
  const c = roomCtx(), i = roomIdx(c); if (!i || !rlOwn(id) || id === S.equip.char) return;
  const r = roomGet(i, c); if (!r) return; const g = (r.guests || []).filter(x => x !== S.equip.char);
  r.guests = g.includes(id) ? g.filter(x => x !== id) : g.length >= 2 ? [...g.slice(1), id] : [...g, id];
  roomSave(c, i, r);
}
// おしろの かぐ（castle:true）は まちの おしろに だれかが すむと おみせに でる
function castleShop() { const t = rlTown(); return ADMIN() || !!(t && t.objects.some(o => o.type === 'house_castle' && Array.isArray(o.residents) && o.residents.length)); }

// へやを つくりなおす（その へやの かべ・ゆか・かぐ・なかま を はずして「まだ つくっていない」に もどす。もっている アイテム は へらない）
function roomRemake(i) { const c = roomCtx(), ex = roomExtras(c); if (i < 1 || !ex[i - 1]) return; ex[i - 1] = null; if (c.h) rlWrite(c.t); S.roomAt = 0; save(); }
