/* モコ の ふしぎな じっけんしつ：はじまり と がめん の きりかえ。
   #lab=magnet・#exp=M01・#mis=MM01・#free=magnet・#note・#zukan・#saved で ちょくせつ ひらける。 */
import { SCI, saveSci, sciReady, points, Learn } from './core/state.js';
import { LAB, findExp, findMission, labInfo } from './labs/registry.js';
import { homeHTML, labHTML, savedHTML } from './ui/home.js';
import { notebookHTML, discHTML, zukanHTML, toolHTML } from './ui/notebook.js';
import { openScreen, closeScreen, screenState } from './ui/screen.js';
import { newId } from './core/workspace.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.__sci = { SCI, LAB, Learn, saveSci };

let view = 'home', arg = null;
function show(v, a = null, push = true) {
  closeScreen(); closePop2(); view = v; arg = a;
  const el = $('#view'); el.onclick = null;
  if (v === 'home') el.innerHTML = homeHTML();
  else if (v === 'lab') el.innerHTML = labHTML(a);
  else if (v === 'note') el.innerHTML = notebookHTML();
  else if (v === 'disc') el.innerHTML = discHTML(a);
  else if (v === 'zukan') el.innerHTML = zukanHTML();
  else if (v === 'tool') el.innerHTML = toolHTML(a);
  else if (v === 'saved') el.innerHTML = savedHTML();
  el.scrollTop = 0;
  if (push) try { history.replaceState(null, '', v === 'home' ? location.pathname : `#${v}${a ? '=' + a : ''}`); } catch (e) { }
}
const nav = {
  lab: id => show('lab', id),
  home: () => show('home'),
  open: o => { closePop2(); view = 'x'; openScreen(o, nav); try { history.replaceState(null, '', o.kind === 'free' ? `#free=${o.lab}` : `#${o.kind}=${o.def.id}`); } catch (e) { } },
  settings: then => settings(then),
};
function closePop2() { const o = $('#ov'); o.onclick = null; o.classList.add('hide'); o.innerHTML = ''; }

/* ---------- せってい ---------- */
function settings(then) {
  const s = SCI.settings, b = (k, v, l) => `<button class="big ${s[k] === v ? '' : 'gray'}" data-s="${k}" data-v="${v}">${l}</button>`;
  const o = $('#ov');
  o.innerHTML = `<div class="pop xpop"><h3>⚙️ せってい</h3>
   <div class="ptxt"><b>モード</b></div><div class="pchoice row">${b('level', 'easy', 'はじめて')}${b('level', 'adv', 'くわしく')}</div>
   <div class="ptxt small">くわしく：じっけん の まえ に よそう を する。すうじ・たんい・しき・くわしい せつめい も でるよ（けいさん の しかた は おなじ）</div>
   <div class="ptxt"><b>よみあげ</b></div><div class="pchoice row">${b('voice', true, 'オン')}${b('voice', false, 'オフ')}</div>
   <div class="ptxt"><b>こうかおん</b></div><div class="pchoice row">${b('sfx', true, 'オン')}${b('sfx', false, 'オフ')}</div>
   <div class="btns"><button class="big" data-s="close">とじる</button></div></div>`;
  o.classList.remove('hide');
  o.onclick = e => {
    const t = e.target.closest('[data-s]'); if (!t) return;
    if (t.dataset.s === 'close') { o.onclick = null; closePop2(); if (then) then(); else show(view === 'x' ? 'home' : view, arg); return; }
    let v = t.dataset.v; v = v === 'true' ? true : v === 'false' ? false : v; s[t.dataset.s] = v; saveSci();
    if (t.dataset.s === 'voice' && !v) try { speechSynthesis.cancel(); } catch (er) { }
    settings(then);
  };
}

/* ---------- ホーム・ノート の ボタン ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-h]'); if (!b || screenState()) return;
  const a = b.dataset.a;
  try { if (typeof sTap === 'function' && SCI.settings.sfx) sTap(); } catch (er) { }
  ({
    home: () => show('home'),
    settings: () => settings(),
    lab: () => { const L = labInfo(a); if (L && LAB[a]) show('lab', a); else popMsg(`<h3>${esc(L.name)}</h3><div class="ptxt">${esc(L.topic)} を しらべる へや。いま じゅんび ちゅう だよ。たのしみ に まってて ね！</div>`); },
    exp: () => nav.open({ lab: findExp(a).labId, kind: 'exp', def: findExp(a) }),
    mis: () => nav.open({ lab: findMission(a).labId, kind: 'mis', def: findMission(a) }),
    free: () => nav.open({ lab: a, kind: 'free' }),
    openfree: () => { const f = SCI.free.find(x => x.id === a); if (f && LAB[f.lab]) nav.open({ lab: f.lab, kind: 'free', ws: f.ws, saveId: f.id, msg: `「${f.name}」の つづき だよ` }); },
    dupfree: () => { const f = SCI.free.find(x => x.id === a); if (!f || SCI.free.length >= 60) return; SCI.free.unshift({ ...JSON.parse(JSON.stringify(f)), id: newId('f'), name: (f.name + ' の コピー').slice(0, 20), at: Date.now() }); saveSci(); show(view, arg); },
    delfree: () => { const f = SCI.free.find(x => x.id === a); if (!f) return; popMsg(`<h3>けす？</h3><div class="ptxt">「${esc(f.name)}」を けすと もどせないよ</div>`, `<button class="big" data-h="delok" data-a="${a}">けす</button>`); },
    delok: () => { SCI.free = SCI.free.filter(x => x.id !== a); saveSci(); closePop2(); show(view, arg); },
    pclose: () => closePop2(),
    notebook: () => show('note'),
    zukan: () => show('zukan'),
    saved: () => show('saved'),
    disc: () => show('disc', a),
    tool: () => show('tool', a),
    replay: () => { const d = SCI.disc[a]; if (d && d.ws && LAB[d.lab]) nav.open({ lab: d.lab, kind: 'free', ws: d.ws, msg: 'はっけん した とき の じっけん だよ。もういちど ためして みよう！' }); },
    playtool: () => { const [lab, id] = a.split('|'); if (!LAB[lab]) return; const D = LAB[lab].desk; nav.open({ lab, kind: 'free', ws: { instances: [{ instanceId: newId('i'), instrumentId: id, position: { x: D.w / 2, y: D.h / 2 }, rotation: 0, parameters: {}, state: {} }], connections: [] } }); },
  }[b.dataset.h] || (() => { }))();
});
function popMsg(h, extra = '') { const o = $('#ov'); o.onclick = null; o.innerHTML = `<div class="pop xpop">${h}<div class="btns"><button class="big gray" data-h="pclose">とじる</button>${extra}</div></div>`; o.classList.remove('hide'); }

/* ---------- はじまり ---------- */
function route() {
  const h = decodeURIComponent(location.hash.slice(1)); const [k, v] = h.split('=');
  if (k === 'lab' && LAB[v]) return show('lab', v, false);
  if (k === 'exp' && findExp(v)) return nav.open({ lab: findExp(v).labId, kind: 'exp', def: findExp(v) });
  if (k === 'mis' && findMission(v)) return nav.open({ lab: findMission(v).labId, kind: 'mis', def: findMission(v) });
  if (k === 'free' && LAB[v]) return nav.open({ lab: v, kind: 'free' });
  if (k === 'note') return show('note', null, false);
  if (k === 'zukan') return show('zukan', null, false);
  if (k === 'saved') return show('saved', null, false);
  show('home', null, false);
}
// おうち の データ（⭐・きせかえ）と じっけんしつ の データ を よみおわって から ひらく（まちすぎない）
Promise.race([Promise.all([typeof ready !== 'undefined' ? ready : null, sciReady]), new Promise(ok => setTimeout(ok, 1600))]).then(() => { route(); document.body.dataset.ready = '1'; });
addEventListener('pageshow', e => { if (e.persisted) { try { if (typeof resync === 'function') resync(); } catch (er) { } if (!screenState()) show(view === 'x' ? 'home' : view, arg, false); } });
addEventListener('hashchange', () => route());
