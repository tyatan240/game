/* けんきゅう ノート（はっけん）と どうぐ ずかん。 */
import { SCI, points } from '../core/state.js';
import { LABS, LAB, findMission } from '../labs/registry.js';
import { thumbURL } from '../core/draw.js';
import { LAB_ICON } from './home.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = t => { const d = new Date(t); return `${d.getFullYear()}ねん ${d.getMonth() + 1}がつ ${d.getDate()}にち`; };
const adv = () => SCI.settings.level === 'adv';
const head = (t, back = 'home', ba = '') => `<header class="htop"><button class="xb" data-h="${back}" ${ba ? `data-a="${ba}"` : ''} aria-label="もどる">←</button><b class="httl">${t}</b><span class="chip">⭐ <b>${points()}</b></span><span></span></header>`;

export function notebookHTML() {
  return `<div class="hs">${head('📓 けんきゅう ノート')}<main class="hmain">${LABS.filter(l => l.ready).map(l => {
    const L = l.mod;
    return `<section><h2>${LAB_ICON[L.id]}${esc(L.name)}</h2>${discGrid(L)}</section>`;
  }).join('')}</main></div>`;
}
// はっけん の カード（ぜんたい の ノート と、けんきゅうしつ ごと の ノート で つかう。from＝もどる さき の けんきゅうしつ）
export function discGrid(L, from = '') {
  return `<div class="dgrid">${L.discoveries.map(d => {
    const got = SCI.disc[d.id], th = `<div class="dth">${d.instruments.slice(0, 3).map(i => L.instruments[i] ? `<img src="${thumbURL(L.instruments[i])}" alt="">` : '').join('')}</div>`;
    return got ? `<button class="dcard" data-h="disc" data-a="${d.id}${from ? '@' + from : ''}">${th}<b>${esc(d.title)}</b><small>${day(got.at)}</small></button>`
      : `<div class="dcard sil">${th}<b>？？？</b><small>まだ みつけて いない</small></div>`;
  }).join('')}</div>`;
}
export function discHTML(arg) {
  const [id, from] = String(arg || '').split('@');
  const L = LABS.filter(l => l.ready).map(l => l.mod).find(m => m.discoveries.some(d => d.id === id)); if (!L) return notebookHTML();
  const d = L.discoveries.find(x => x.id === id), got = SCI.disc[id]; if (!got) return notebookHTML();
  const cond = got.ws ? got.ws.instances.map(i => L.instruments[i.instrumentId] ? L.instruments[i.instrumentId].name : '').filter(Boolean) : [];
  const uniq = [...new Set(cond)];
  return `<div class="hs">${from ? head('📓 ' + esc(L.short) + ' の ノート', 'lab', from) : head('📓 けんきゅう ノート', 'notebook')}<main class="hmain"><div class="card dpage">
    <div class="dth big">${d.instruments.map(i => L.instruments[i] ? `<img src="${thumbURL(L.instruments[i], 128)}" alt="">` : '').join('')}</div>
    <h2>${esc(d.title)}</h2>
    <p class="muted left">${esc(L.name)} ・ ${day(got.at)} に はっけん</p>
    <h3>🧪 じっけん の じょうけん</h3><p>つかった どうぐ：${esc(uniq.join('・') || '—')}</p>
    <h3>👀 けっか</h3><ul>${(got.result || []).map(r => `<li>${esc(r)}</li>`).join('') || '<li>—</li>'}</ul>
    <h3>💬 モコ の せつめい</h3><p>${esc(d.kid)}</p>
    <details ${adv() ? 'open' : ''}><summary>くわしい せつめい（おうち の ひと と よもう）</summary><p>${esc(d.adv)}</p></details>
    ${d.missions && d.missions.length ? `<h3>🎯 かんけい する ミッション</h3><p>${d.missions.map(m => findMission(m)).filter(Boolean).map(m => `<button class="link" data-h="mis" data-a="${m.id}">${esc(m.title)}</button>`).join('')}</p>` : ''}
    ${got.ws ? `<button class="big" data-h="replay" data-a="${id}">🔁 もういちど ためす</button>` : ''}
  </div></main></div>`;
}

export function zukanHTML() {
  return `<div class="hs">${head('🔧 どうぐ ずかん')}<main class="hmain">${LABS.filter(l => l.ready).map(l => {
    const L = l.mod;
    return `<section><h2>${LAB_ICON[L.id]}${esc(L.name)}</h2><div class="zgrid">${Object.values(L.instruments).map(d => `<button class="zcard" data-h="tool" data-a="${L.id}|${d.id}"><img src="${thumbURL(d)}" alt=""><b>${esc(d.name)}</b><small>つかった ${SCI.used[d.id] || 0}かい</small></button>`).join('')}</div></section>`;
  }).join('')}</main></div>`;
}
export function toolHTML(arg) {
  const [lab, id] = arg.split('|'), L = LAB[lab], d = L && L.instruments[id]; if (!d) return zukanHTML();
  const rel = L.discoveries.filter(x => x.instruments.includes(id));
  return `<div class="hs">${head('🔧 どうぐ ずかん', 'zukan')}<main class="hmain"><div class="card dpage">
    <div class="dth big"><img src="${thumbURL(d, 160)}" alt=""></div><h2>${esc(d.name)}</h2>
    <p class="muted left">${esc(L.name)} ・ つかった かず ${SCI.used[d.id] || 0}かい ・ ✔ つかえる</p>
    <h3>✋ つかいかた</h3><p>${esc(d.desc || '')}</p>
    <h3>🔬 どうして うごく の？</h3><p>${esc(d.principle || '')}</p>
    ${d.adv ? `<details ${adv() ? 'open' : ''}><summary>くわしい せつめい</summary><p>${esc(d.adv)}</p></details>` : ''}
    ${rel.length ? `<h3>📓 かんけい する はっけん</h3><ul>${rel.map(x => `<li>${SCI.disc[x.id] ? esc(x.title) : '？？？'}</li>`).join('')}</ul>` : ''}
    <button class="big" data-h="playtool" data-a="${lab}|${id}">この どうぐ で じっけん する ▶</button>
  </div></main></div>`;
}
