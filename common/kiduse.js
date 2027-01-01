/* さいごに つかった じかん（docs/kids-profiles-spec.md §15）
   30ぷん いじょう あいたら「だれが あそぶ？」を きく しるし（ask）を つける。きくのは おうち（index.html）だけ
   ＝ べんきょう や ゲームの とちゅうでは きかない。ぜんぶの へやで よみこむ（core.js が なくても うごく）
   localStorage `moko-kid-use`：{ t: さいごに さわった じかん(ms), ask: 1 }（iPad ぜんたいで 1つ。こどもの きろくでは ない） */
(() => {
  if (window.KIDUSE) return;
  const KEY = 'moko-kid-use', GAP = 30 * 60000, STEP = 10000;
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const write = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { } };
  let wrote = 0;
  // つかった：まえから 30ぷん いじょう なら しるしを つける
  function touch(force) {
    const now = Date.now(); if (!force && now >= wrote && now - wrote < STEP) return;
    const v = read(), gap = now - (v.t || now); wrote = now;
    write({ t: now, ...(v.ask || gap >= GAP ? { ask: 1 } : {}) });
    if (gap >= GAP) window.dispatchEvent(new Event('kiduse'));
  }
  window.KIDUSE = { touch, get ask() { return !!read().ask; }, clear() { write({ t: Date.now() }); } };
  const seen = () => { if (document.visibilityState !== 'hidden') touch(true); };
  document.addEventListener('visibilitychange', seen); window.addEventListener('pageshow', seen);
  for (const n of ['pointerdown', 'keydown']) window.addEventListener(n, () => touch(), { capture: true, passive: true });
  seen();
})();
