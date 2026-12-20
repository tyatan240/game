/* じっけん スペース の データ（どうぐ の ていぎ と、おいた どうぐ の じょうたい を わける）。
   ws = { v:1, lab, instances:[{ instanceId, instrumentId, position:{x,y}(m), rotation(rad), parameters, state }],
          connections:[{ id, type:'electrical', from:{instanceId,portId}, to:{instanceId,portId} }] }
   もどす（Undo）・やりなおす（Redo）：かくてい した そうさ ごとに ws の スナップショット を つむ */
export const MAX_INST = 40, MAX_CONN = 60, MAX_UNDO = 60;
const clone = o => JSON.parse(JSON.stringify(o));
let seq = 0;
export const newId = p => `${p}_${Date.now().toString(36)}${(seq++).toString(36)}`;

export function emptyWS(lab) { return { v: 1, lab, instances: [], connections: [] }; }
export function normWS(w, lab) {
  w = w && typeof w === 'object' ? w : {};
  const inst = (Array.isArray(w.instances) ? w.instances : []).filter(i => i && i.instanceId && i.instrumentId && i.position && Number.isFinite(i.position.x) && Number.isFinite(i.position.y))
    .slice(0, MAX_INST).map(i => ({ instanceId: i.instanceId, instrumentId: i.instrumentId, position: { x: i.position.x, y: i.position.y }, rotation: Number.isFinite(i.rotation) ? i.rotation : 0, parameters: { ...(i.parameters || {}) }, state: { ...(i.state || {}) } }));
  const ids = new Set(inst.map(i => i.instanceId));
  const conn = (Array.isArray(w.connections) ? w.connections : []).filter(c => c && c.from && c.to && ids.has(c.from.instanceId) && ids.has(c.to.instanceId)).slice(0, MAX_CONN).map(c => ({ id: c.id || newId('c'), type: c.type || 'electrical', from: { ...c.from }, to: { ...c.to } }));
  return { v: 1, lab: w.lab || lab, instances: inst, connections: conn };
}

export class Workspace {
  constructor(ws, lab) { this.lab = lab; this.ws = normWS(ws, lab); this.undoS = []; this.redoS = []; this.listeners = []; }
  get instances() { return this.ws.instances; }
  get connections() { return this.ws.connections; }
  inst(id) { return this.ws.instances.find(i => i.instanceId === id) || null; }
  snapshot() { return clone(this.ws); }
  // そうさ を かくてい する まえ に よぶ（もどせる ように）
  commit() { this.undoS.push(this.snapshot()); if (this.undoS.length > MAX_UNDO) this.undoS.shift(); this.redoS = []; }
  undo() { if (!this.undoS.length) return false; this.redoS.push(this.snapshot()); this.ws = this.undoS.pop(); this.changed('undo'); return true; }
  redo() { if (!this.redoS.length) return false; this.undoS.push(this.snapshot()); this.ws = this.redoS.pop(); this.changed('redo'); return true; }
  load(ws) { this.ws = normWS(clone(ws), this.lab); this.undoS = []; this.redoS = []; this.changed('load'); }
  on(f) { this.listeners.push(f); }
  changed(why, info) { for (const f of this.listeners) try { f(why, info); } catch (e) { console.error(e); } }

  add(instrumentId, x, y, o = {}) {
    if (this.ws.instances.length >= MAX_INST) return null;
    this.commit();
    const i = { instanceId: o.instanceId || newId('i'), instrumentId, position: { x, y }, rotation: o.rotation || 0, parameters: { ...(o.parameters || {}) }, state: { ...(o.state || {}) } };
    this.ws.instances.push(i); this.changed('add', i); return i;
  }
  remove(id) {
    const i = this.inst(id); if (!i) return; this.commit();
    this.ws.instances = this.ws.instances.filter(x => x !== i);
    this.ws.connections = this.ws.connections.filter(c => c.from.instanceId !== id && c.to.instanceId !== id);
    this.changed('remove', i);
  }
  duplicate(id, dx = 0.02, dy = 0.02) { const i = this.inst(id); if (!i) return null; return this.add(i.instrumentId, i.position.x + dx, i.position.y + dy, { rotation: i.rotation, parameters: clone(i.parameters) }); }
  rotate(id, da) { const i = this.inst(id); if (!i) return; this.commit(); i.rotation = ((i.rotation + da) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); this.changed('rotate', i); }
  setParam(id, k, v) { const i = this.inst(id); if (!i) return; this.commit(); i.parameters[k] = v; this.changed('param', i); }
  // むき を ぎゃく に する（でんち・LED など）：その どうぐ に つながって いる でんせん の たんし を いれかえる
  flip(id, [p, q]) {
    const i = this.inst(id); if (!i) return; this.commit();
    for (const c of this.ws.connections) for (const e of [c.from, c.to]) if (e.instanceId === id) e.portId = e.portId === p ? q : e.portId === q ? p : e.portId;
    this.changed('flip', i);
  }
  setState(id, k, v, undoable = true) { const i = this.inst(id); if (!i) return; if (undoable) this.commit(); i.state[k] = v; this.changed('state', i); }
  connect(from, to, type = 'electrical') {
    if (from.instanceId === to.instanceId && from.portId === to.portId) return null;
    if (this.ws.connections.length >= MAX_CONN) return null;
    const same = c => (c.from.instanceId === from.instanceId && c.from.portId === from.portId && c.to.instanceId === to.instanceId && c.to.portId === to.portId) || (c.to.instanceId === from.instanceId && c.to.portId === from.portId && c.from.instanceId === to.instanceId && c.from.portId === to.portId);
    if (this.ws.connections.some(same)) return null;
    this.commit(); const c = { id: newId('c'), type, from: { ...from }, to: { ...to } };
    this.ws.connections.push(c); this.changed('connect', c); return c;
  }
  disconnect(cid) { const c = this.ws.connections.find(x => x.id === cid); if (!c) return; this.commit(); this.ws.connections = this.ws.connections.filter(x => x !== c); this.changed('disconnect', c); }
}
