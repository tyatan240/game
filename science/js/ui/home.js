/* けんきゅうじょ の ホーム と、けんきゅうしつ の へや（はじめて の じっけん・ミッション・じゆう けんきゅう）。 */
import { SCI, saveSci, rank, points } from '../core/state.js';
import { scene } from './pics.js';
import { LABS, LAB, allDiscoveries } from '../labs/registry.js';
import { discGrid } from './notebook.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const LAB_ICON = {
  magnet: `<svg viewBox="0 0 64 64"><path d="M14 10h12v22a6 6 0 0 0 12 0V10h12v22a18 18 0 0 1-36 0z" fill="#c9cdd6" stroke="#7a808c" stroke-width="2.5" stroke-linejoin="round"/><rect x="14" y="10" width="12" height="10" fill="#ef5a5a" stroke="#b83a3a" stroke-width="2.5"/><rect x="38" y="10" width="12" height="10" fill="#4f86e8" stroke="#2f5fb8" stroke-width="2.5"/><path d="M8 48l4-3M56 48l-4-3M32 58v-4" stroke="#f0a020" stroke-width="3" stroke-linecap="round"/></svg>`,
  electricity: `<svg viewBox="0 0 64 64"><circle cx="32" cy="26" r="16" fill="#fff1a0" stroke="#e0a020" stroke-width="2.5"/><path d="M26 30l3-6 3 6 3-6 3 6" fill="none" stroke="#e07a20" stroke-width="2.2" stroke-linejoin="round"/><rect x="24" y="42" width="16" height="12" rx="3" fill="#c9c9c9" stroke="#888" stroke-width="2.5"/><path d="M24 47h16" stroke="#888" stroke-width="2"/><path d="M8 20l6 2M56 20l-6 2M12 6l5 5M52 6l-5 5" stroke="#f0c020" stroke-width="3" stroke-linecap="round"/></svg>`,
  optics: `<svg viewBox="0 0 64 64"><path d="M4 30h22" stroke="#fff" stroke-width="5"/><path d="M4 30h22" stroke="#bbb" stroke-width="1.5"/><path d="M32 12l16 34H16z" fill="#dff3ff" stroke="#6fb2e0" stroke-width="2.5" stroke-linejoin="round"/><path d="M40 32l20-8M40 34l20-3M40 36l20 2M40 38l20 7" stroke-width="3" stroke-linecap="round"/><path d="M40 32l20-8" stroke="#ef5a5a"/><path d="M40 34l20-3" stroke="#f0c020"/><path d="M40 36l20 2" stroke="#4aa860"/><path d="M40 38l20 7" stroke="#4f86e8"/></svg>`,
  mechanics: `<svg viewBox="0 0 64 64"><g fill="#d9b48a" stroke="#8a6a4a" stroke-width="2.5" stroke-linejoin="round"><path d="M24 8h6l1 6 5 2 5-4 4 4-4 5 2 5 6 1v6l-6 1-2 5 4 5-4 4-5-4-5 2-1 6h-6l-1-6-5-2-5 4-4-4 4-5-2-5-6-1v-6l6-1 2-5-4-5 4-4 5 4 5-2z"/><circle cx="27" cy="30" r="6" fill="#fff"/></g><circle cx="50" cy="50" r="9" fill="#c9cdd6" stroke="#7a808c" stroke-width="2.5"/></svg>`,
  water: `<svg viewBox="0 0 64 64"><path d="M26 6C18 20 12 28 12 38a14 14 0 0 0 28 0c0-10-6-18-14-32z" fill="#8fd0ff" stroke="#3a9ad8" stroke-width="2.5"/><path d="M19 38a7 7 0 0 0 7 7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="46" y="10" width="8" height="38" rx="4" fill="#fff" stroke="#999" stroke-width="2"/><circle cx="50" cy="52" r="6" fill="#ef5a5a" stroke="#b83a3a" stroke-width="2"/><rect x="48.5" y="28" width="3" height="22" fill="#ef5a5a"/></svg>`,
  biology: `<svg viewBox="0 0 64 64"><path d="M18 44h28l-4 16H22z" fill="#e08a5a" stroke="#b8643a" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 44V24" stroke="#4aa860" stroke-width="4" stroke-linecap="round"/><path d="M32 30c-12 0-18-8-18-16 10 0 18 6 18 16z" fill="#7cd18a" stroke="#4aa860" stroke-width="2.5"/><path d="M32 24c10 0 18-8 18-16-10 0-18 6-18 16z" fill="#9fe0a6" stroke="#4aa860" stroke-width="2.5"/></svg>`,
  space: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="16" fill="#8fa6ff" stroke="#5a5ac8" stroke-width="2.5"/><ellipse cx="32" cy="34" rx="28" ry="8" fill="none" stroke="#f0c020" stroke-width="3" transform="rotate(-15 32 34)"/><circle cx="26" cy="26" r="4" fill="#b8c8ff"/><path d="M8 10l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ffd34f"/></svg>`,
};
export const FLASK = `<svg viewBox="0 0 64 64"><path d="M24 6h16M27 6v18L12 50a6 6 0 0 0 5 9h30a6 6 0 0 0 5-9L37 24V6" fill="#e8f7ff" stroke="#5a8ab8" stroke-width="3" stroke-linejoin="round"/><path d="M17 46l10-16h10l10 16z" fill="#9fe0a6"/><circle cx="28" cy="42" r="3" fill="#fff"/><circle cx="36" cy="48" r="2" fill="#fff"/></svg>`;

export function homeHTML() {
  const r = rank(), nd = Object.keys(SCI.disc).length, td = allDiscoveries().length;
  return `<div class="hs">
  <header class="htop"><a class="xb" href="../index.html" aria-label="おうち へ">🏠</a><b class="httl">モコ の ふしぎな じっけんしつ</b><span class="chip">⭐ <b>${points()}</b></span><button class="xb" data-h="settings" aria-label="せってい">⚙️</button></header>
  <main class="hmain">
    <div class="hstat">
      <div class="hrank"><div class="hmoko">${typeof charSVG === 'function' && typeof S !== 'undefined' ? charSVG(S.equip, 'happy', 'sway') : ''}</div><div><small>けんきゅういん ランク ${r.lv}</small><b>${esc(r.name)}</b>${r.next != null ? `<i class="rbar"><i style="width:${Math.min(100, (r.score / r.next) * 100)}%"></i></i><small>つぎ の ランク まで あと ${r.next - r.score}</small>` : '<small>さいこう ランク！</small>'}</div></div>
      <div class="hcount"><span>📓 はっけん</span><b>${nd} / ${td}</b></div>
    </div>
    <div class="lab-building">
      <div class="roof"><svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 60 L200 4 L400 60 Z" fill="#b8a0e8" stroke="#8a6ac8" stroke-width="4"/></svg><div class="sign">${FLASK}<span>モコ の けんきゅうじょ</span></div></div>
      <div class="rooms">${LABS.map(l => { const m = l.ready ? l.mod : l; return `<button class="room ${l.ready ? '' : 'soon'}" data-h="lab" data-a="${l.id}" style="--c:${m.color};--b:${m.bg}">${LAB_ICON[l.id]}<b>${esc(m.short)}</b>${l.ready ? labProg(l.id) : '<small>じゅんび ちゅう</small>'}</button>`; }).join('')}</div>
    </div>
    <div class="hbtns">
      <button class="hb" data-h="notebook">📓<b>けんきゅう ノート</b><small>はっけん ${nd}こ</small></button>
      <button class="hb" data-h="zukan">🔧<b>どうぐ ずかん</b><small>つかった どうぐ</small></button>
      <button class="hb" data-h="saved">💾<b>ほぞん した じっけん</b><small>${SCI.free.length}こ</small></button>
    </div>
    <p class="muted">じしゃく・でんき・ひかり・からくり・みず の けんきゅうしつ で あそべるよ。ほかの へや は じゅんび ちゅう！</p>
  </main></div>`;
}
function labProg(id) {
  const L = LAB[id], e = L.experiments.filter(x => SCI.exps[x.id]?.done).length, m = L.missions.filter(x => SCI.missions[x.id]?.done).length, d = L.discoveries.filter(x => SCI.disc[x.id]).length;
  return `<small>じっけん ${e}/${L.experiments.length}・ミッション ${m}/${L.missions.length}</small><small>はっけん ${d}/${L.discoveries.length}</small>`;
}

export function labHTML(id) {
  const L = LAB[id];
  const card = (k, x, done) => `<button class="pcard ${done ? 'done' : ''}" data-h="${k}" data-a="${x.id}" aria-label="${esc(x.title)}"><span class="pimg">${scene(x.id) || LAB_ICON[id]}</span><b>${esc(x.title)}</b>${k === 'mis' ? `<i class="pstar">⭐${x.rewardStars || 3}</i>` : ''}${done ? '<i class="ok">✔</i>' : ''}</button>`;
  const saved = SCI.free.filter(f => f.lab === id);
  return `<div class="hs" style="--c:${L.color};--b:${L.bg}">
  <header class="htop"><button class="xb" data-h="home" aria-label="もどる">←</button><b class="httl">${LAB_ICON[id]}${esc(L.name)}</b><span class="chip">⭐ <b>${points()}</b></span><button class="xb" data-h="settings" aria-label="せってい">⚙️</button></header>
  <main class="hmain">
    <section><h2 class="sh"><span class="sn">1</span>はじめて の じっけん</h2><div class="pgrid">${L.experiments.map(x => card('exp', x, SCI.exps[x.id]?.done)).join('')}</div></section>
    <section><h2 class="sh"><span class="sn">2</span>けんきゅう ミッション</h2><div class="pgrid">${L.missions.map(x => card('mis', x, SCI.missions[x.id]?.done)).join('')}</div></section>
    <section><h2 class="sh"><span class="sn">3</span>じゆう けんきゅう</h2><div class="pgrid"><button class="pcard free" data-h="free" data-a="${id}"><span class="pimg">${scene('free_' + id)}</span><b>じゆう に じっけん する ▶</b></button></div>
      ${saved.length ? `<div class="slist">${saved.map(savedRow).join('')}</div>` : ''}</section>
    <section><h2 class="sh"><span class="sn">4</span>📓 この へや の ノート <small class="shn">はっけん ${L.discoveries.filter(d => SCI.disc[d.id]).length} / ${L.discoveries.length}</small></h2>${discGrid(L, id)}</section>
  </main></div>`;
}
export const savedRow = f => `<div class="srow"><button class="sopen" data-h="openfree" data-a="${f.id}"><b>${esc(f.name)}</b><small>${esc(LAB[f.lab] ? LAB[f.lab].short : '')} ・ ${new Date(f.at).getMonth() + 1}/${new Date(f.at).getDate()} ・ どうぐ ${f.ws.instances.length}こ</small></button><button class="xs2" data-h="dupfree" data-a="${f.id}" aria-label="コピー">📋</button><button class="xs2" data-h="delfree" data-a="${f.id}" aria-label="けす">🗑️</button></div>`;
export function savedHTML() {
  return `<div class="hs"><header class="htop"><button class="xb" data-h="home" aria-label="もどる">←</button><b class="httl">💾 ほぞん した じっけん</b><span class="chip">⭐ <b>${points()}</b></span><span></span></header>
  <main class="hmain">${SCI.free.length ? `<div class="slist">${SCI.free.map(savedRow).join('')}</div>` : '<p class="muted">まだ ないよ。じゆう けんきゅう で「💾 ほぞん」を おしてね</p>'}</main></div>`;
}
