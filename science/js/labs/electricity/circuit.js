/* ちょくりゅう かいろ の けいさん（せってん かいせき）。
   ・ぶひん の たんし（ポート）ひとつ ひとつ を「せってん」に して、オームの ほうそく と キルヒホッフの でんりゅうそく で れんりつ ほうていしき を とく
   ・でんち：でんあつ V と ないぶ ていこう r（テブナン → ノートン に なおす：でんりゅうげん V/r と コンダクタンス 1/r）
   ・でんせん・とじた スイッチ：とても ちいさな ていこう（でんせんごとの でんりゅうが わかる）
   ・どこにも つながって いない せってん：ごく ちいさな コンダクタンス gmin で 0V に つなぐ（ひらいた かいろ・みせつぞく でも とける）
   ・とけない／NaN の ときは null を かえす（よびだしがわで「けいさん できない かいろ」として あつかう）
   しょうらい：LED など ひせんけい の ぶひん は ここで くりかえし けいさん（ぶひん の じょうたい を かえて ときなおす）を たす。 */
export const GMIN = 1e-9;

// elements：[{ id, kind:'R', a, b, R } | { id, kind:'bat', pos, neg, V, r }]（a,b,pos,neg は たんしの キー）
export function solveCircuit(elements) {
  const idx = new Map(); const nodeOf = k => { if (!idx.has(k)) idx.set(k, idx.size); return idx.get(k); };
  for (const e of elements) { if (e.kind === 'R') { nodeOf(e.a); nodeOf(e.b); } else if (e.kind === 'bat') { nodeOf(e.pos); nodeOf(e.neg); } }
  const n = idx.size; if (!n) return { V: new Map(), cur: new Map(), ok: true };
  const A = Array.from({ length: n }, () => new Float64Array(n + 1));
  const stamp = (i, j, g) => { A[i][i] += g; A[j][j] += g; A[i][j] -= g; A[j][i] -= g; };
  for (let i = 0; i < n; i++) A[i][i] += GMIN;
  for (const e of elements) {
    if (e.kind === 'R') { const R = Math.max(1e-6, e.R); if (R >= 1e15) continue; stamp(idx.get(e.a), idx.get(e.b), 1 / R); }
    else if (e.kind === 'bat') { const p = idx.get(e.pos), q = idx.get(e.neg), g = 1 / Math.max(1e-3, e.r); stamp(p, q, g); A[p][n] += e.V * g; A[q][n] -= e.V * g; }
  }
  // ガウスの しょうきょほう（ピボット つき）
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-30) return null;
    if (p !== c) { const t = A[p]; A[p] = A[c]; A[c] = t; }
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (!f) continue; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; }
  if (!x.every(Number.isFinite)) return null;
  const V = new Map(); for (const [k, i] of idx) V.set(k, x[i]);
  const cur = new Map();
  for (const e of elements) {
    if (e.kind === 'R') cur.set(e.id, e.R >= 1e15 ? 0 : (V.get(e.a) - V.get(e.b)) / Math.max(1e-6, e.R));            // a → b
    else if (e.kind === 'bat') cur.set(e.id, (e.V - (V.get(e.pos) - V.get(e.neg))) / Math.max(1e-3, e.r));          // ＋たんし から そとへ
  }
  return { V, cur, ok: true };
}

/* つながり（でんせん・とじた スイッチ など ていこう が ほぼ 0 の みち）で たんし を まとめる（かいろの かたち を しらべる よう） */
export function groups(keys, links) {
  const par = new Map(keys.map(k => [k, k]));
  const f = k => { while (par.get(k) !== k) { par.set(k, par.get(par.get(k))); k = par.get(k); } return k; };
  for (const [a, b] of links) { if (!par.has(a)) par.set(a, a); if (!par.has(b)) par.set(b, b); par.set(f(a), f(b)); }
  return k => f(k);
}
