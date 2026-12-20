/* え を かく ための ちいさな どうぐ（Canvas 2D。たんい は mm で かく：よびだしがわ で ctx を mm に あわせる） */
export function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
export function fillStroke(ctx, fill, stroke, lw = 1) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
export function text(ctx, s, x, y, size, color, weight = 800) { ctx.font = `${weight} ${size}px "M PLUS Rounded 1c", system-ui, sans-serif`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
export function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
// ていぎ の かたち（mm）が おさまる おおきさで ちいさな え（パレット・ずかん よう）を つくる
const thumbCache = new Map();
export function thumbURL(def, size = 96) {
  const k = def.id + ':' + size; if (thumbCache.has(k)) return thumbCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = size; const ctx = c.getContext('2d');
  const s = def.shape, w = s.type === 'circle' ? s.r * 2 : s.w, h = s.type === 'circle' ? s.r * 2 : s.h, ext = def.thumbExt || 1;
  const k2 = size * 0.8 / Math.max(w * ext, h * ext, 20);
  ctx.translate(size / 2, size / 2); ctx.scale(k2, k2);
  if (def.thumbRot) ctx.rotate(def.thumbRot);
  if (def.thumbOy) ctx.translate(0, -def.thumbOy);   // つりさげる どうぐ など：え の まんなか を あわせる
  try { def.draw(ctx, { instanceId: 'thumb', instrumentId: def.id, position: { x: 0, y: 0 }, rotation: 0, parameters: {}, state: { needle: -Math.PI / 2 } }, { thumb: true, t: 0 }); } catch (e) { }
  const u = c.toDataURL(); thumbCache.set(k, u); return u;
}
