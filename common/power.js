/* でんちを つかいすぎない しくみ（docs/architecture.md「しょうでんりょく」）
   - PW.loop(fn, opt)：まいフレームの えがきなおし。ふつうは 1びょうに 30かい、さわって いない とき・まどが ひらいて いる ときは へらす
   - しばらく（30びょう）さわらないと <html> に pw-rest が つき、ゆらゆら などの CSS アニメが とまる。さわると すぐ もどる
   ふつうの script でも module の import でも つかえる（window.PW） */
(() => {
  if (window.PW) return;
  const REST = 30000;                       // これだけ さわらないと おやすみ
  let last = performance.now(), held = 0;   // held：ゆびや キーを おして いる あいだは おやすみ しない
  const keys = new Set(), ptrs = new Set(), root = document.documentElement;
  let timer = null;
  const resting = () => !held && performance.now() - last >= REST;
  const check = () => { timer = null; if (resting()) root.classList.add('pw-rest'); else timer = setTimeout(check, held ? REST : Math.max(50, REST - (performance.now() - last) + 20)); };
  const poke = () => { last = performance.now(); held = keys.size + ptrs.size; if (root.classList.contains('pw-rest')) root.classList.remove('pw-rest'); if (!timer) timer = setTimeout(check, REST + 20); };
  const on = (n, f) => window.addEventListener(n, f, { capture: true, passive: true });
  on('pointerdown', e => { ptrs.add(e.pointerId); poke(); });
  for (const n of ['pointerup', 'pointercancel']) on(n, e => { ptrs.delete(e.pointerId); poke(); });
  on('keydown', e => { keys.add(e.code); poke(); }); on('keyup', e => { keys.delete(e.code); poke(); });
  for (const n of ['pointermove', 'wheel', 'scroll']) on(n, poke);
  const clear = () => { keys.clear(); ptrs.clear(); poke(); };
  window.addEventListener('blur', clear); window.addEventListener('pageshow', clear);
  document.addEventListener('visibilitychange', clear);
  poke();

  /* opt.fps ふつう（30）／ opt.touch ゆびで さわって いる あいだ（なければ fps）
     opt.rest おやすみの とき（10。0 なら へらさない）／ opt.slow() が true の とき 1びょうに 4かい（まどで かくれて いる など） */
  function loop(fn, opt = {}) {
    let prev = -1e9, raf = 0, tm = 0, dead = false;
    const rate = () => (opt.slow && opt.slow() ? 4 : resting() && opt.rest !== 0 ? opt.rest || 10 : ptrs.size && opt.touch || opt.fps || 30);
    const next = () => { if (dead) return; if (rate() <= 10) tm = setTimeout(() => { raf = requestAnimationFrame(step); }, 80); else raf = requestAnimationFrame(step); };
    const step = t => { if (dead) return; if (t - prev >= 1000 / rate() - 5) { prev = t; try { fn(t); } finally { next(); } } else next(); };
    raf = requestAnimationFrame(step);
    return () => { dead = true; cancelAnimationFrame(raf); clearTimeout(tm); };
  }
  window.PW = { loop, resting, poke, test: ms => { last -= ms; if (timer) { clearTimeout(timer); timer = null; } check(); } };
})();
