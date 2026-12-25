/* うちゅう の けんきゅうしつ：まるい ほし の え（ちきゅう・つき）と 太陽の ひかり の けいさん。DOM は つかわない。
   ばしょ の ざひょう（world）：x＝みぎ、y＝おく、z＝きた（うえ）。カメラ は て まえ の うえ から e（ラジアン）だけ みおろす（e＝90°で ま うえ＝きた から みた ず） */
import { LAND } from './land.js';

export const RAD = Math.PI / 180, LAT_JP = 36, LON_JP = 138, TILT = 23.44;
const mod = (a, n) => ((a % n) + n) % n;
export const norm360 = a => mod(a, 360);

/* ---------- けいさん ---------- */
// きせつ：λ＝0 しゅんぶん・90 げし・180 しゅうぶん・270 とうじ → せきい δ（ど）
export const declination = (l, tilt = TILT) => Math.asin(Math.sin(tilt * RAD) * Math.sin(l * RAD)) / RAD;
export const noonAlt = (dec, lat = LAT_JP) => 90 - Math.abs(lat - dec);
export const dayHours = (dec, lat = LAT_JP) => { const c = -Math.tan(lat * RAD) * Math.tan(dec * RAD); return c <= -1 ? 24 : c >= 1 ? 0 : 2 / 15 * Math.acos(c) / RAD; };
// じかん h（0〜24）の 太陽の たかさ alt と ほうい az（きた 0・ひがし 90・みなみ 180。ど）
export function sunAt(h, dec, lat = LAT_JP) {
  const H = (h - 12) * 15 * RAD, f = lat * RAD, d = dec * RAD, s = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  return { alt: Math.asin(s) / RAD, az: 180 + Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(f) - Math.tan(d) * Math.cos(f)) / RAD };
}
// つき：θ＝太陽から はかった かくど（きた から みて はんとけいまわり）→ ひかって みえる わりあい
export const moonLit = th => (1 - Math.cos(th * RAD)) / 2;

/* ---------- え ---------- */
const disc = (ctx, R) => { ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); };
// まるい ほし の ひかって いる ところ（lit）か、かげ の ところ の かたち。sx,sy＝がめん で 太陽の ある ほう、sz＝て まえ（みる ひと）の ほう（-1〜1）
export function sidePath(ctx, R, sx, sy, sz, lit) {
  const a = Math.hypot(sx, sy) > 1e-6 ? Math.atan2(sy, sx) : 0, ca = Math.cos(a), sa = Math.sin(a), p = [];
  for (let i = 0; i <= 24; i++) { const t = (-90 + i * 7.5) * RAD; p.push([(lit ? 1 : -1) * R * Math.cos(t), R * Math.sin(t)]); }
  for (let i = 0; i <= 24; i++) { const t = (90 - i * 7.5) * RAD; p.push([-sz * R * Math.cos(t), R * Math.sin(t)]); }
  ctx.beginPath(); p.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * ca - y * sa, x * sa + y * ca)); ctx.closePath();
}
// ちきゅう。tilt＝ちじく の かたむき（ど。きた が みぎ に たおれる）、spin＝けいど 0 の むき（ど）、sun＝太陽の ほう（world の たんい ベクトル）
export function globeView(e, tilt = 0) {
  const c = Math.cos(tilt * RAD), s = Math.sin(tilt * RAD), ce = Math.cos(e), se = Math.sin(e);
  const V = {
    scr: (x, y, z) => ({ x, y: -(z * ce + y * se), d: z * se - y * ce }),
    at: (lon, lat, spin) => { const g = (lon + spin) * RAD, f = lat * RAD, a = Math.cos(f) * Math.cos(g), b = Math.cos(f) * Math.sin(g), n = Math.sin(f); return V.scr(a * c + n * s, b, n * c - a * s); },
    // 太陽の まうえ（おひる）に けいど lon が くる spin
    noonSpin: (sun, lon) => Math.atan2(sun[1], sun[0] * c - sun[2] * s) / RAD - lon,
    pole: () => V.scr(s, 0, c),
  };
  return V;
}
export function drawGlobe(ctx, R, V, spin, sun, o = {}) {
  ctx.save(); ctx.shadowColor = 'transparent';
  disc(ctx, R); const g = ctx.createRadialGradient(-R * .3, -R * .3, R * .1, 0, 0, R); g.addColorStop(0, '#7cc8f8'); g.addColorStop(1, '#3f8fe0'); ctx.fillStyle = g; ctx.fill();
  ctx.save(); disc(ctx, R); ctx.clip();
  LAND.forEach((ring, k) => {
    // みえない がわ（d≦0）は、ふち に そって つなぐ
    const P = ring.map(([lon, lat]) => V.at(lon, lat, spin)), n = P.length, st = P.findIndex((p, i) => p.d > 0 && P[(i + n - 1) % n].d <= 0), all = P.every(p => p.d > 0);
    if (st < 0 && !all) return;
    const edge = (a, b) => { const t = a.d / (a.d - b.d); return Math.atan2(a.y + (b.y - a.y) * t, a.x + (b.x - a.x) * t); }, s0 = Math.max(0, st); let out = null;
    ctx.beginPath(); const go = (x, y) => ctx.lineTo(x * R, y * R), first = all ? null : edge(P[s0], P[(s0 + n - 1) % n]); if (first != null) go(Math.cos(first), Math.sin(first));
    const arc = to => { let d = to - out; d = Math.atan2(Math.sin(d), Math.cos(d)); for (let k = 0; k <= 12; k++) go(Math.cos(out + d * k / 12), Math.sin(out + d * k / 12)); out = null; };
    for (let k = 0; k < n; k++) { const p = P[(s0 + k) % n], q = P[(s0 + k + n - 1) % n]; if (p.d > 0) { if (out != null) arc(edge(p, q)); go(p.x, p.y); } else if (q.d > 0) out = edge(q, p); }
    if (out != null) arc(first);
    ctx.closePath(); ctx.fillStyle = k === LAND.length - 1 ? '#f4faff' : '#6cc46a'; ctx.fill();
  });
  const s = V.scr(...sun); sidePath(ctx, R * 1.01, s.x, s.y, s.d, false); ctx.fillStyle = 'rgba(12,14,52,.66)'; ctx.fill(); ctx.restore();
  disc(ctx, R); ctx.strokeStyle = o.edge || '#bfe0ff'; ctx.lineWidth = R * .025; ctx.stroke(); ctx.restore();
}
// つき。sx,sy,sz は sidePath と おなじ。うさぎ の もよう つき
export function drawMoon(ctx, R, sx, sy, sz, o = {}) {
  ctx.save(); ctx.shadowColor = 'transparent'; disc(ctx, R); ctx.fillStyle = o.dark || '#34375c'; ctx.fill();
  ctx.save(); sidePath(ctx, R, sx, sy, sz, true); ctx.clip(); disc(ctx, R); ctx.fillStyle = '#fff2b8'; ctx.fill();
  if (o.face) { ctx.fillStyle = '#e2cd84'; for (const [x, y, a, b, r] of [[.12, .1, .3, .22, .2], [-.22, -.12, .2, .17, 0], [-.34, -.44, .08, .24, -.5], [-.1, -.5, .08, .24, .1], [.4, .36, .14, .1, 0], [-.4, .42, .16, .1, .3]]) { ctx.beginPath(); ctx.ellipse(x * R, y * R, a * R, b * R, r, 0, 7); ctx.fill(); } }
  ctx.restore(); disc(ctx, R); ctx.strokeStyle = o.edge || 'rgba(255,255,255,.35)'; ctx.lineWidth = R * .03; ctx.stroke(); ctx.restore();
}
export function drawSun(ctx, R, t = 0) {
  ctx.save(); ctx.shadowColor = 'transparent'; const g = ctx.createRadialGradient(0, 0, R * .6, 0, 0, R * 1.9); g.addColorStop(0, 'rgba(255,220,90,.75)'); g.addColorStop(1, 'rgba(255,200,60,0)'); ctx.fillStyle = g; disc(ctx, R * 1.9); ctx.fill();
  ctx.strokeStyle = '#ffd34f'; ctx.lineWidth = R * .1; ctx.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * 30 * RAD + t * .15; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 1.14, Math.sin(a) * R * 1.14); ctx.lineTo(Math.cos(a) * R * 1.32, Math.sin(a) * R * 1.32); ctx.stroke(); }
  disc(ctx, R); ctx.fillStyle = '#ffd94a'; ctx.fill(); ctx.strokeStyle = '#f0a020'; ctx.lineWidth = R * .06; ctx.stroke(); ctx.restore();
}
