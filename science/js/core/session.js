/* 1かい の じっけん（はじめて の じっけん・ミッション・じゆう けんきゅう）の じょうたい。
   かんさつ（シミュレーション の けっか から でる できごと）を あつめて、はっけん を はんてい する。
   はっけん は どうぐ を おいた だけ では なく、シミュレーション の けっか で きまる。 */
import { Workspace } from './workspace.js';
import { thumbURL } from './draw.js';
import { SCI, saveSci, giveStars, Learn } from './state.js';

export const DISC_STARS = 2;

export function makeSession({ lab, kind, def = null, ws, onDiscover = () => { }, toast = () => { } }) {
  const wsObj = new Workspace(ws, lab.id);
  const found = new Set();
  const sess = {
    lab, kind, def, wsObj, obs: [], keys: new Set(), locked: new Set((def && def.locked) || []), origin: {}, thumb: d => thumbURL(d), toast, newDisc: [],
    get ws() { return wsObj.ws; },
    emit(o) {
      if (sess.keys.has(o.key)) return; sess.keys.add(o.key); sess.obs.push({ ...o, at: Date.now() });
      checkDisc();
    },
    goal() { const f = def && def.goal && lab.conditions[def.goal]; if (!f) return null; try { return f(sess); } catch (e) { console.error(e); return null; } },
  };
  for (const i of wsObj.ws.instances) sess.origin[i.instanceId] = { ...i.position };
  function checkDisc() {
    for (const d of lab.discoveries) {
      if (found.has(d.id)) continue;
      let ok = false; try { ok = d.cond(sess); } catch (e) { }
      if (!ok) continue;
      found.add(d.id);
      if (SCI.disc[d.id]) continue;   // もう ノート に ある
      let result = []; try { result = d.result(sess); } catch (e) { }
      SCI.disc[d.id] = { at: Date.now(), lab: lab.id, ws: JSON.parse(JSON.stringify(wsObj.ws)), result, mode: kind, from: def ? def.id : null };
      saveSci();
      const stars = giveStars(DISC_STARS, 'disc:' + d.id);
      Learn.note('disc', d.id); sess.newDisc.push(d.id);
      onDiscover(d, stars);
    }
  }
  return sess;
}
