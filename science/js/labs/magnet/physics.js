/* じしゃくの ちから（じきょく モデル）。
   ・じしゃく は りょうはしに「じきょく」（N：+q、S：−q。たんい A·m）を もつ
   ・じば B(p) = (μ0/4π) Σ q (p − r)/(|p − r|² + ε²)^(3/2)  ＋ ちきゅうの じば（きた＝がめんの うえ）
     ε（なんきょり の やわらげ）で ちかすぎる ときに はっさん しない。ちかい ところ では きんじ（げんみつな じば かいせき では ない）
   ・じしゃく どうし：じきょく の くみ ごとに クーロン がたの ちから（おなじ きょく は しりぞけあい、ちがう きょく は ひきあう）
   ・てつ など：そとの じば で じかされる（ゆうどう）。m = χV/μ0·|B|（ほうわ ms·V で とまる）、ちから F = m ∇|B|
     → じばの つよい ほう（じしゃくの ちかく）へ ひかれる。どう・アルミ・き など は χ が とても ちいさい ので ちからは ほぼ 0
   ・さよう はんさよう：てつ が うける ちからの はんたいを、じばを つくった じしゃく に わけて かえす */
import { MU0 } from '../../core/materials.js';
import { applyForceAt, localToWorld } from '../../core/rigid.js';

export const KM = 1e-7;          // μ0/4π
export const EPS = 0.004;        // やわらげの きょり（4mm）
export const EARTH = { x: 0, y: -3e-5 };   // ちきゅうの じば（すいへい ぶん。にほん で だいたい 0.03mT、きた むき）

export function polesOf(m) { return m.def.poles.map(p => { const w = localToWorld(m.body, p.x / 1000, p.y / 1000); return { x: w.x, y: w.y, q: p.q * (m.inst.parameters.strength || 1), n: p.q > 0 ? 'N' : 'S', m }; }); }

export function fieldAt(px, py, poles, earth = true) {
  let bx = earth ? EARTH.x : 0, by = earth ? EARTH.y : 0;
  for (const p of poles) {
    const dx = px - p.x, dy = py - p.y, r2 = dx * dx + dy * dy + EPS * EPS, k = KM * p.q / (r2 * Math.sqrt(r2));
    bx += k * dx; by += k * dy;
  }
  return { x: bx, y: by };
}
export const fieldMag = (px, py, poles) => { const b = fieldAt(px, py, poles); return Math.hypot(b.x, b.y); };

/* てつ など の かたまり の なかの けいさん てん（ほそながい ものは ながさ ほうこうに 3てん） */
export function samplePoints(o) {
  const s = o.def.shape; if (s.type === 'circle') return [{ x: 0, y: 0 }];   // かたち は mm → m に なおす
  if (s.w > s.h * 2.2) return [-0.33, 0, 0.33].map(f => ({ x: f * s.w / 1000, y: 0 }));
  if (s.h > s.w * 2.2) return [-0.33, 0, 0.33].map(f => ({ x: 0, y: f * s.h / 1000 }));
  return [{ x: 0, y: 0 }];
}

/* ぜんぶの じきてきな ちからを からだ に つみあげる。
   magnets：[{inst,def,body}]、objs：じかされる もの [{inst,def,body,mat,vol}]
   かえす：{ poles, pair:Map('a|b'→{fx,fy}：b が a から うける ちから), induced:Map(id→{fx,fy}) } */
export function applyMagneticForces(magnets, objs) {
  const poles = magnets.flatMap(polesOf);
  const pair = new Map(), induced = new Map();
  // じしゃく どうし
  for (let i = 0; i < magnets.length; i++) for (let j = 0; j < magnets.length; j++) {
    if (i === j) continue;
    const A = magnets[i], B = magnets[j];   // B が A から うける ちから
    const pa = polesOf(A), pb = polesOf(B); let sx = 0, sy = 0;
    for (const q of pb) for (const p of pa) {
      const dx = q.x - p.x, dy = q.y - p.y, r2 = dx * dx + dy * dy + EPS * EPS, k = KM * q.q * p.q / (r2 * Math.sqrt(r2));
      const fx = k * dx, fy = k * dy; applyForceAt(B.body, fx, fy, q.x, q.y); sx += fx; sy += fy;
    }
    pair.set(A.inst.instanceId + '|' + B.inst.instanceId, { fx: sx, fy: sy });
  }
  // じかされる もの
  const h = 0.0005;
  for (const o of objs) {
    const pts = samplePoints(o), vSub = o.vol / pts.length, chi = o.mat.chi;
    let sx = 0, sy = 0;
    for (const lp of pts) {
      const p = localToWorld(o.body, lp.x, lp.y);
      const B = fieldAt(p.x, p.y, poles), Bm = Math.hypot(B.x, B.y);
      const gx = (fieldMag(p.x + h, p.y, poles) - fieldMag(p.x - h, p.y, poles)) / (2 * h);
      const gy = (fieldMag(p.x, p.y + h, poles) - fieldMag(p.x, p.y - h, poles)) / (2 * h);
      let m = chi * vSub / MU0 * Bm;
      if (o.mat.ms > 0) m = Math.min(m, o.mat.ms * vSub);
      const fx = m * gx, fy = m * gy;
      if (!Number.isFinite(fx) || !Number.isFinite(fy)) continue;
      applyForceAt(o.body, fx, fy, p.x, p.y); sx += fx; sy += fy;
      // はんさよう：じばへの きよ（B と おなじ むきの ぶん）で じしゃく に わける
      if (Math.abs(fx) + Math.abs(fy) < 1e-7) continue;
      const parts = magnets.map(M => { const b = fieldAt(p.x, p.y, polesOf(M), false); return Math.max(0, b.x * B.x + b.y * B.y); });
      const tot = parts.reduce((a, b) => a + b, 0); if (!tot) continue;
      magnets.forEach((M, k) => {
        if (!parts[k]) return; const w = parts[k] / tot;
        const near = polesOf(M).reduce((a, q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? q : a);
        applyForceAt(M.body, -fx * w, -fy * w, near.x, near.y);
      });
    }
    induced.set(o.inst.instanceId, { fx: sx, fy: sy });
  }
  return { poles, pair, induced };
}

/* ほういじしん の はり（N の はし の むき θ）：トルク m|B|sin(φ−θ)、ゆれは だんだん とまる */
export function stepNeedle(st, B, dt) {
  const Bm = Math.hypot(B.x, B.y); if (!Bm) return;
  const phi = Math.atan2(B.y, B.x); let d = phi - st.needle; d = Math.atan2(Math.sin(d), Math.cos(d));
  const k = 1.3e6 * Bm, w0 = Math.sqrt(k);   // m/I（ちきゅうの じば で 1びょう くらいで ゆれる）
  const wdt = Math.min(w0 * dt, 1.5); const kk = (wdt / dt) ** 2;
  st.needleW = (st.needleW || 0) + (kk * Math.sin(d) - 2 * 0.5 * Math.sqrt(kk) * (st.needleW || 0)) * dt;
  st.needle += st.needleW * dt;
  if (!Number.isFinite(st.needle)) { st.needle = phi; st.needleW = 0; }
}
