// かんたんな どうさ かくにん（スモークテスト）
//   node tests/smoke.js
// リポジトリを その場で ローカル サーバーに して、Playwright（Chromium）で おもな ながれを ためす。
// Playwright が ない かんきょうでは  npm i -D playwright && npx playwright install chromium
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

let failed = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✔ ' : '  ✘ ') + msg); if (!cond) failed++; };

(async () => {
  await new Promise(r => server.listen(0, r));
  const B = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  // イングリッシュダンジョン・おえかきは「きょうの もくひょう」が ぜんぶ おわるまで かぎ。ふだんの テストでは かぎを とばす（かぎの テストは 14f）
  const newCtxRaw = browser.newContext.bind(browser);
  browser.newContext = async o => { const c = await newCtxRaw(o); await c.addInitScript(() => { window.__noGate = true; window.__allTabs = true; window.__kana = true; }); return c; };
  const page = async (vp = { width: 390, height: 844 }) => {
    const ctx = await browser.newContext({ viewport: vp, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message));
    return p;
  };
  const pts = p => p.evaluate(() => JSON.parse(localStorage.getItem('moko-math-v1') || '{}').points || 0);

  console.log('1. どの ページも エラーなく ひらく');
  for (const u of ['index.html', 'sansu/index.html', 'kokugo/index.html', 'program/index.html', 'eigo/index.html', 'abc/index.html', 'machi/index.html', 'dungeon/index.html', 'oekaki/index.html', 'chizu/index.html', 'science/index.html', 'kioku/index.html']) {
    const p = await page(); await p.goto(B + u); await p.waitForTimeout(500);
    ok(p.errs.length === 0, `${u} ${p.errs.join(' / ')}`); await p.context().close();
  }

  console.log('2. ポイントが へやを こえて きょうつう');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(400); await p.evaluate(() => { closePop(); S.settings.goalPts = 0; S.settings.goalAll = 0; save(); }); // もくひょうの ごほうびは べつの テストで
    const p0 = await pts(p);
    await p.goto(B + 'sansu/index.html'); await p.click('[data-act=start] >> nth=0');
    for (let i = 0; i < 5; i++) {
      await p.waitForFunction(() => quiz && !quiz.lock && view === 'quiz');
      const a = await p.evaluate(() => quiz.cur.ans);
      for (const ch of String(a)) await p.click(`.pad [data-act=key][data-arg="${ch}"]`);
      await p.click('.pad [data-act=answer]');
    }
    await p.waitForFunction(() => view === 'result');
    const p1 = await pts(p); ok(p1 > p0, `さんすう ${p0} → ${p1}`);
    await p.goto(B + 'kokugo/index.html'); await p.click('[data-act=start] >> nth=0');
    for (let i = 0; i < 5; i++) {
      await p.waitForFunction(() => quiz && !quiz.lock && view === 'quiz');
      await p.click(`[data-act=pick][data-arg="${await p.evaluate(() => quiz.cur.choices.indexOf(quiz.cur.ans))}"]`);
    }
    await p.waitForFunction(() => view === 'result');
    const p2 = await pts(p); ok(p2 > p1, `こくご ${p1} → ${p2}`);
    await p.goto(B + 'program/index.html');
    await p.evaluate(() => { openLv(0); prog = [{ t: 'R' }, { t: 'R' }, { t: 'R' }, { t: 'R' }]; render(); run(); });
    await p.waitForSelector('#pop', { timeout: 10000 }); await p.waitForTimeout(300);
    const p3 = await pts(p); ok(p3 > p2, `プログラミング ${p2} → ${p3}`);
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    ok(Number(await p.textContent('#pts')) === p3, 'おうちの ひょうじと いっち');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('3. ガチャ・おみせ');
  {
    const p = await page(); await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 500; save(); go('gacha'); });
    const before = await p.evaluate(() => S.owned.length);
    await p.click('[data-act=spin]'); await p.waitForSelector('#ov .pop', { timeout: 5000 });
    const after = await p.evaluate(() => [S.owned.length, S.points]);
    ok(after[0] === before + 1 || after[1] === 410, `1かい まわすと アイテム＋1 か ⭐10 もどる（${JSON.stringify(after)}）`);
    ok(await p.evaluate(() => !ITEMS.filter(i => i.gacha).some(i => i.price > 0)), 'ガチャの アイテムは おみせで うらない');
    await p.context().close();
  }

  console.log('4. ふるい セーブデータを よみこめる');
  {
    const p = await page(); await p.goto(B + 'manifest.json');
    await p.evaluate(() => localStorage.setItem('moko-math-v1', JSON.stringify({ v: 1, t: 1, points: 123, owned: ['o_pink', 'u_bed'], equip: { outfit: 'o_pink' }, furn: ['u_bed'], settings: { perRound: 7 }, tests: { 'add1-1': { pass: true, best: 10 } } })));
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    const s = await p.evaluate(() => [S.points, S.owned.includes('o_pink'), S.equip.outfit, S.settings.perRound, !!S.tests['add1-1']]);
    ok(s[0] >= 123 && s[1] && s[2] === 'o_pink' && s[3] === 7 && s[4], 'ポイント・もちもの・せってい・テスト きろくが のこる ' + JSON.stringify(s));
    await p.context().close();
  }

  console.log('5. ABCぼうけん');
  {
    const p = await page({ width: 844, height: 390 }); await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400);
    await p.click('#start'); await p.waitForTimeout(500);
    for (let k = 0; k < 30 && await p.$('.dlg'); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(50); }
    await p.keyboard.down('ArrowUp'); await p.waitForTimeout(300); await p.keyboard.up('ArrowUp');
    ok(await p.evaluate(() => __abc.hero.dir === 'up'), 'キーボードで あるける');
    await p.evaluate(() => __abc.tp(5, 8, 'up')); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    for (let k = 0; k < 10 && await p.$('.dlg'); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(80); }
    await p.click('.teach .go'); await p.waitForTimeout(300);
    await p.click(`.ch:text-is("${await p.evaluate(() => __abcQ.answer)}")`);
    await p.waitForFunction(() => __abc.S.stars === 1, null, { timeout: 5000 }).catch(() => {});
    ok(await p.evaluate(() => __abc.S.stars === 1 && __abc.S.learned.includes('A')), 'ありさんの クイズで ほし＋1・A を おぼえる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('6. ABCぼうけん：まえの ばんの セーブ（MVP クリアずみ）から つづきを あそべる');
  {
    const p = await page({ width: 844, height: 390 }); await p.goto(B + 'abc/index.html');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, hero: { x: 33.5, y: 11.8, dir: 'right' }, stars: 9, learned: ['A', 'B', 'C', 'D', 'E'], flags: { intro: true, bossCleared: true, bridgeOpen: true, ending: true }, chests: { chest1: true }, items: ['scarf'], wear: { scarf: true, hat: false }, records: { A: { asked: 3, correct: 3, streak: 3, level: 2, due: 0 } }, settings: { bgm: false, se: true, voice: true } })));
    await p.reload(); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(400);
    const r = await p.evaluate(() => ({ stars: __abc.S.stars, x: Math.floor(__abc.hero.x / 32), goal: __abc.objective().text, rec: __abc.S.records.A.correct, scarf: __abc.S.wear.scarf, bgm: __abc.S.settings.bgm }));
    ok(r.stars === 9 && r.rec === 3 && r.scarf && r.bgm === false, 'ほし・きろく・きがえ・せっていが のこる ' + JSON.stringify(r));
    ok(r.x < 28 && r.goal.includes('ラビ'), 'もんの てまえに もどり、つぎの もくてきが でる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('7. ABCぼうけん：つぎの エリアへ いける（F〜Z）');
  {
    const p = await page({ width: 844, height: 390 }); await p.goto(B + 'abc/index.html');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, hero: { x: 53.5, y: 11.8, dir: 'right', area: 'island' }, stars: 20, learned: ['A', 'B', 'C', 'D', 'E'], flags: { intro: true, bossCleared: true, bridgeOpen: true }, quests: { apple: 'done', flowers: 'done', bee: 'done' }, world: { gate: 'open', flowerbed: 'bloom', vines: 'open', bees: true }, words: { apple: { at: 1 }, water: { at: 1 }, flower: { at: 1 }, bee: { at: 1 } } })));
    await p.reload(); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(500);
    await p.keyboard.down('ArrowRight'); for (let i = 0; i < 20 && await p.evaluate(() => __abc.area()) === 'island'; i++) await p.waitForTimeout(100); await p.keyboard.up('ArrowRight');
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ area: __abc.area(), goal: __abc.objective().text, areas: __abc.S.areas }));
    ok(r.area === 'forest' && r.goal.includes('もじ'), 'しまの みぎはしから もりの こみちへ ' + JSON.stringify(r));
    await p.evaluate(() => __abc.approach('frog')); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    for (let k = 0; k < 10 && await p.$('.dlg'); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); }
    ok(!!await p.$('.teach'), 'かえるさんが F を おしえてくれる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('8. おうち ⇄ ABCぼうけん（いりぐち・でぐち・ほしの うけとり）');
  {
    const p = await page({ width: 844, height: 390 });
    const housePts = () => p.evaluate(() => JSON.parse(localStorage.getItem('moko-math-v1') || '{}').points || 0);
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 100; S.settings.goalPts = 0; S.settings.goalAll = 0; save(); go('study'); });
    ok(!!await p.$('a.study[href="eigo/index.html"]'), 'おうちの おべんきょうに えいごの いりぐち');
    await p.click('a.study[href="eigo/index.html"]'); await p.waitForLoadState(); await p.waitForTimeout(400);
    ok(!!await p.$('a.bigchoice.adv') && !!await p.$('button.bigchoice.study'), 'えいごの へやで「ぼうけん」か「べんきょう」を えらべる');
    await p.click('a.bigchoice.adv'); await p.waitForLoadState(); await p.waitForTimeout(400);
    ok(p.url().endsWith('abc/index.html') && await p.isVisible('#title'), 'いりぐちから ABCぼうけんの タイトルへ');
    ok(await p.textContent('#housePts') === '100', 'タイトルに おうちの ⭐が でる');
    // まえの ばんの ABC データ（★20、まだ とどけていない）
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, hero: { x: 8.5, y: 12.8, dir: 'down', area: 'island' }, stars: 20, learned: ['A'], flags: { intro: true } })));
    await p.reload(); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    ok(await housePts() === 300, `たまっていた ★20 が ⭐200 に なって おうちに とどく（${await housePts()}）`);
    await p.reload(); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    ok(await housePts() === 300, 'もういちど ひらいても 2かい とどかない');
    // ★を 1こ ふやす（ありさん）
    await p.evaluate(() => __abc.approach('bear')); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    for (let k = 0; k < 10 && await p.$('.dlg'); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); }
    await p.click('.teach .go'); await p.waitForTimeout(300); await p.click(`.ch[data-v="${await p.evaluate(() => __abcQ.answer)}"]`);
    await p.waitForFunction(() => __abc.S.stars === 21, null, { timeout: 5000 }).catch(() => {});
    for (let k = 0; k < 20 && await p.$('.dlg, .notice, .flystar'); k++) { if (await p.$('.dlg')) await p.keyboard.press('Enter'); await p.waitForTimeout(150); }
    await p.waitForTimeout(500);
    ok(await housePts() === 310, `あたらしい ★1 も ⭐10 で とどく（${await housePts()}）`);
    const idb = await p.evaluate(() => new Promise(ok => { const q = indexedDB.open('moko-house', 1); q.onsuccess = () => { const r = q.result.transaction('kv').objectStore('kv').get('moko-math-v1'); r.onsuccess = () => ok(r.result && r.result.points); }; }));
    ok(idb === 310, 'IndexedDB にも かいている');
    // メニューの「おうちへ」
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.click('.menu [data-a=home]'); await p.waitForLoadState(); await p.waitForTimeout(500);
    ok(p.url().endsWith('/index.html') && !p.url().includes('abc'), 'メニューの「おうちへ」で おうちに もどる');
    ok(await p.evaluate(() => S.points) === 310, 'おうちの ⭐に はんえい されている');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('8e. ABCぼうけん：ねんちょうは にほんごの よみあげ（かいわ・クイズ・つぎは）');
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      window.__said = [];
      if (window.speechSynthesis) { speechSynthesis.speak = u => { window.__said.push((u.lang || '') + '|' + u.text); setTimeout(() => u.onend && u.onend(), 30); }; speechSynthesis.cancel = () => {}; }
      if (!sessionStorage.getItem('g1')) localStorage.setItem('moko-profiles-v1', JSON.stringify({ v: 1, t: 1, cur: 'p2', list: [{ id: 'p1', name: 'はな', grade: 'g1', color: '#ff8fb1' }, { id: 'p2', name: 'さくら', grade: 'nencho', color: '#7cc6ff' }] }));
    });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => __abc.S.settings.jaVoice === true), 'ねんちょうは はじめから よみあげ オン');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1@p2', JSON.stringify({ v: 1, t: 1, started: true, hero: { x: 8.5, y: 12.8, dir: 'down', area: 'island' }, stars: 0, learned: ['A'], flags: { intro: true } })));
    await p.reload(); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    await p.evaluate(() => { __said.length = 0; __abc.approach('bear'); }); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    const dlg = await p.evaluate(() => __said.filter(x => x.startsWith('ja')).length);
    for (let k = 0; k < 10 && await p.$('.dlg'); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(80); }
    await p.click('.teach .go'); await p.waitForTimeout(900);
    const said = await p.evaluate(() => __said.slice());
    const qi = said.findIndex(x => x.startsWith('ja') && /さがして|どれ/.test(x));
    ok(dlg > 0 && qi >= 0 && said.slice(qi + 1).some(x => x.startsWith('en')), 'かいわを よむ・クイズの もんだいぶんを よんでから えいごの こえ ' + said.join(' / ').slice(0, 200));
    await p.click(`.ch[data-v="${await p.evaluate(() => __abcQ.answer)}"]`); await p.waitForTimeout(1700);
    for (let k = 0; k < 30 && await p.$('.dlg, .notice, .flystar, .quiz'); k++) { if (await p.$('.dlg')) await p.keyboard.press('Enter'); if (await p.$('.notice .go')) await p.click('.notice .go').catch(() => {}); await p.waitForTimeout(150); }
    await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __said.some(x => /^ja.*\|つぎは/.test(x))), '「つぎは」も よむ');
    await p.evaluate(() => sessionStorage.setItem('g1', '1')); await p.evaluate(() => { localStorage.setItem('moko-profiles-v1', JSON.stringify({ v: 1, t: 1, cur: 'p1', list: [{ id: 'p1', name: 'はな', grade: 'g1' }, { id: 'p2', name: 'さくら', grade: 'nencho' }] })); });
    await p.reload(); await p.waitForTimeout(400);
    ok(await p.evaluate(() => __abc.S.settings.jaVoice === false), '1ねんせいは よみあげ オフ（せっていで オンに できる）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('9. ABCぼうけん：クリアしたら もういちど さいしょから あそべる');
  {
    const p = await page({ width: 844, height: 390 }); await p.goto(B + 'abc/index.html');
    const ALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    // おしろの もんの まえ（さいごの おさらい まえ）
    await p.evaluate(ALL => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, hero: { x: 38.5, y: 10.8, dir: 'right', area: 'garden' }, stars: 70, starsSent: 70, learned: ALL, items: ['scarf'], wear: { scarf: true, hat: false },
      flags: { intro: true, bossCleared: true, bridgeOpen: true }, records: { A: { asked: 5, correct: 5, streak: 5, level: 2, due: 0 } }, words: { apple: { at: 1 } },
      quests: { apple: 'done', flowers: 'done', bee: 'done', sun: 'done', dog: 'done', pie: 'done', cat: 'done', fish: 'done', bird: 'done', colors: 'done' },
      world: { gate: 'open', gate_forest: 'open', gate_village: 'open', gate_lake: 'open' }, areas: ['island', 'forest', 'village', 'lake', 'garden'] })), ALL);
    await p.reload(); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(600);
    await p.evaluate(() => __abc.approach('castle')); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    for (let k = 0; k < 200 && !await p.$('.ending'); k++) {
      if (await p.$('.dlg')) await p.keyboard.press('Enter');
      else if (await p.$('.quiz') && !await p.$('.ch.ok')) await p.click(`.ch[data-v="${await p.evaluate(() => __abcQ.answer)}"]`, { timeout: 1000 }).catch(() => {});
      await p.waitForTimeout(120);
    }
    ok(!!await p.$('.ending') && await p.evaluate(() => __abc.S.clears === 1), 'さいごの おさらいで クリア（1かいめ）');
    await p.click('.ending [data-a=replay]'); await p.waitForTimeout(900);
    for (let k = 0; k < 20 && await p.$('.dlg'); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); }
    await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const S = __abc.S; return { area: __abc.area(), learned: S.learned.length, quests: Object.keys(S.quests).length, gate: S.world.gate, stars: S.stars, sent: S.starsSent, rec: S.records.A && S.records.A.correct, items: S.items, clears: S.clears, goal: __abc.objective().text }; });
    ok(r.area === 'island' && r.learned === 0 && r.quests === 0 && !r.gate, 'すすみは さいしょに もどる ' + JSON.stringify(r));
    ok(r.stars === 73 && r.sent === 73 && r.rec >= 5 && r.items.includes('scarf') && r.clears === 1, 'ほし・がくしゅう きろく・きがえ・クリア かいすうは のこる');
    ok(r.goal.includes('もじ'), 'もういちど もじを おぼえる ところから');
    await p.keyboard.press('Escape'); await p.click('.menu [data-a=title]'); await p.waitForTimeout(300);
    ok(await p.isVisible('#start1') && await p.isVisible('#start2') && (await p.textContent('#clears')).includes('1'), 'タイトルに クリア かいすう');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('10. えいごの べんきょう（れんしゅう・テスト）');
  {
    const p = await page();
    await p.goto(B + 'eigo/index.html');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, learned: ['A', 'B'], words: { apple: { at: 1 }, water: { at: 1 }, flower: { at: 1 } }, records: {} })));
    await p.reload(); await p.waitForTimeout(400); await p.click('button.bigchoice.study'); await p.waitForTimeout(300);
    ok(!!await p.$('[data-act=start][data-arg=ewpic]') && !await p.$('[data-act=start][data-arg=ealisten]'), 'おぼえた かずが たりない もんだいは まだ えらべない');
    await p.click('[data-act=start][data-arg=ewpic]'); const p0 = await p.evaluate(() => S.points);
    for (let i = 0; i < 5; i++) { await p.waitForFunction(() => __eigo.quiz && !__eigo.quiz.lock && __eigo.view === 'quiz'); await p.click(`[data-act=pick][data-arg="${await p.evaluate(() => __eigo.quiz.cur.choicesId.indexOf(__eigo.quiz.cur.ans))}"]`); }
    await p.waitForFunction(() => __eigo.view === 'result');
    ok(await p.evaluate(() => S.points) > p0, 'せいかいで おうちの ⭐が ふえる');
    const rec = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('abc-adventure-v1')).records));
    ok(rec.some(k => k.startsWith('w:')), 'けっかが ABCぼうけんの がくしゅう きろくに はいる ' + rec.join(','));
    await p.evaluate(() => __eigo.go('tests')); ok(!!await p.$('[data-act=tready][data-arg="ewpic-1"]'), 'えいごの 🏆テストが ある');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('11. きょうの もくひょう');
  {
    const p = await page();
    const daily = () => p.evaluate(() => (JSON.parse(localStorage.getItem('moko-math-v1') || '{}').daily) || {});
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 0; save(); });
    ok(!!await p.$('.goals') && (await p.$$('.goal')).length === 5, 'おうちに きょうの もくひょう（5つ：ちず も）');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, learned: ['A', 'B', 'C'], words: { apple: { at: 1 }, water: { at: 1 }, flower: { at: 1 } }, stars: 0, starsSent: 0 })));
    // さんすう・こくご・えいごの 🏆テストを 2かいずつ（じかんぎれで おわらせる）
    for (const [room, key, g] of [['sansu', 'add1-1', 0], ['kokugo', 'k1yomi-1', 0], ['eigo', 'ealisten-1', 1]]) {
      await p.goto(B + room + '/index.html#tests'); await p.waitForTimeout(400);
      for (let i = 0; i < 2; i++) {
        await p.click(`[data-act=tready][data-arg="${key}"]`); await p.click('#ov [data-act=tstart]');
        await p.waitForFunction(g => { const t = g ? __eigo.test : test; return t && t.phase === 'run'; }, g, { timeout: 8000 });
        await p.evaluate(g => { const t = g ? __eigo.test : test; t.t0 = performance.now() - t.limit; }, g);
        await p.waitForSelector('#ov .pop'); await p.click('#ov [data-act=close] >> nth=0');
      }
    }
    let d = await daily(); ok(d.sansu === 2 && d.kokugo === 2 && d.eigo === 2, 'テストの かいすう ' + JSON.stringify(d));
    // テスト形式の れんしゅうも かぞえる
    await p.click('[data-act=tready][data-arg="ealisten-1|p"]'); await p.click('#ov [data-act=tstart]');
    await p.waitForFunction(() => __eigo.test && __eigo.test.phase === 'run', null, { timeout: 8000 });
    await p.evaluate(() => { __eigo.test.t0 = performance.now() - __eigo.test.limit; }); await p.waitForSelector('#ov .pop');
    d = await daily(); ok(d.eigo === 2, 'れんしゅうは かぞえない（せってい オフ）' + JSON.stringify(d));
    await p.click('#ov [data-act=close] >> nth=0').catch(() => {});
    // ⚙️で オンに すると れんしゅうも かぞえる
    await p.evaluate(() => { S.settings.pracGoal = true; save(); });
    await p.click('[data-act=tready][data-arg="ealisten-1|p"]'); await p.click('#ov [data-act=tstart]');
    await p.waitForFunction(() => __eigo.test && __eigo.test.phase === 'run', null, { timeout: 8000 });
    await p.evaluate(() => { __eigo.test.t0 = performance.now() - __eigo.test.limit; }); await p.waitForSelector('#ov .pop');
    d = await daily(); ok(d.eigo === 3, 'せってい オンなら れんしゅうも かぞえる ' + JSON.stringify(d));
    await p.evaluate(() => { S.settings.pracGoal = false; save(); });
    await p.click('#ov [data-act=close] >> nth=0').catch(() => {});
    // プログラミング
    await p.goto(B + 'program/index.html'); await p.evaluate(() => { openLv(0); prog = [{ t: 'R' }, { t: 'R' }, { t: 'R' }, { t: 'R' }]; render(); run(); });
    await p.waitForSelector('#pop', { timeout: 10000 }); await p.waitForTimeout(600);
    // ABCぼうけん（クリア まえ → ★2こ で たっせい）
    await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('abc-adventure-v1')); a.stars = 2; a.hero = { x: 8.5, y: 12.8, area: 'island' }; a.flags = { intro: true }; localStorage.setItem('abc-adventure-v1', JSON.stringify(a)); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(900);
    d = await daily(); ok(d.prog === 1 && d.abc === 2, 'プログラミング・ぼうけんも かぞえる ' + JSON.stringify(d));
    // ちずの へや（もんだいを 1かい）
    await p.goto(B + 'chizu/index.html'); await p.waitForSelector('body[data-ready="1"]'); await p.click('[data-act=czStart][data-arg=region]');
    for (let i = 0; i < 8; i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
    d = await daily(); ok(d.chizu === 1, 'ちずも かぞえる');
    // おうちに もどると ごほうび
    await p.goto(B + 'index.html'); await p.waitForTimeout(800);
    for (let k = 0; k < 5 && await p.$('#ov .pop'); k++) { await p.click('#ov [data-act=close], #ov [data-act=petClose] >> nth=0'); await p.waitForTimeout(400); } // ペットの たまごの おしらせも とじる
    const r = await p.evaluate(() => ({ pts: S.points, got: S.daily.got, all: S.daily.all }));
    ok(r.all && Object.keys(r.got).length === 5, 'ぜんぶ たっせいで ごほうび ' + JSON.stringify(r));
    await p.reload(); await p.waitForTimeout(800);
    ok(await p.evaluate(() => S.points) === r.pts && !await p.$('#ov .pop'), 'ごほうびは 1かいだけ');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('8b. IndexedDB が へんじしない ときも ABC の ★が おうちに とどく（iPad たいさく）');
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 50; S.settings.goalPts = 0; S.settings.goalAll = 0; save(); });
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, hero: { x: 8.5, y: 12.8, dir: 'down', area: 'island' }, stars: 3, starsSent: 3, learned: ['A'], flags: { intro: true } })));
    // ABC の ページだけ IndexedDB を こたえない ように する
    await p.addInitScript(() => { if (location.pathname.includes('/abc/')) indexedDB.open = () => ({}); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(600);
    // ★を もらって すぐ「おうちへ」
    await p.evaluate(() => { __abc.S.stars += 2; });
    await p.keyboard.press('Escape'); await p.waitForTimeout(150); await p.click('.menu [data-a=home]'); await p.waitForLoadState(); await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ pts: S.points, abc: S.daily.abc }));
    ok(r.pts === 70 && r.abc === 2, 'おうちの ⭐と きょうの もくひょうに はいる ' + JSON.stringify(r));
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('8c. IndexedDB が へんじしない ときも プログラミングの ⭐と もくひょうが とどく');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 50; S.settings.goalPts = 0; S.settings.goalAll = 0; save(); });
    await p.addInitScript(() => { if (location.pathname.includes('/program/')) indexedDB.open = () => ({}); });
    await p.goto(B + 'program/index.html');
    await p.evaluate(() => { openLv(0); prog = [{ t: 'R' }, { t: 'R' }, { t: 'R' }, { t: 'R' }]; render(); run(); });
    await p.waitForSelector('#pop', { timeout: 10000 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(800);
    const r = await p.evaluate(() => ({ pts: S.points, prog: S.daily.prog }));
    ok(r.pts > 50 && r.prog === 1, '⭐も「プログラミング 1ステージ」も はいる ' + JSON.stringify(r));
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('8d. ゆめの ごほうび・ひみつの なかま');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    await p.evaluate(() => { closePop(); S.points = 3500; S.settings.goalPts = 0; S.settings.goalAll = 0; S.tests = {}; save(); });
    ok(await p.evaluate(() => ITEMS.filter(i => i.dream).every(i => i.price >= 1000) && ITEMS.filter(i => i.dream).length >= 10 && SECRETS.length === 12), 'ゆめの ごほうび（⭐1000〜）と ひみつの なかま 12（テスト・ほかの へや・がんばり カレンダー）');
    ok(await p.evaluate(() => ITEMS.filter(i => i.dream || i.secret).every(i => thumb(i).includes('<svg'))), 'ぜんぶ え が ある');
    await p.evaluate(() => { shopCat = 'special'; go('shop'); });
    ok(await p.isVisible('h2.dreamh') && await p.locator('.item.secret.lock').count() === 12, 'おみせに ゆめの ごほうび・ひみつ（？？？）');
    ok(await p.evaluate(() => { const nx = [...document.querySelectorAll('.item.secret.next')]; const r1 = nx.length === 1 && nx[0].dataset.arg === 'o_idol' && !!nx[0].querySelector('.sil.peek') && /あと 5かい/.test(nx[0].textContent) && document.querySelectorAll('.sil.peek').length === 1; shopCat = 'char'; go('shop'); const c = [...document.querySelectorAll('.item.secret.next')]; const r2 = c.length === 1 && c[0].dataset.arg === 'c_starfox'; shopCat = 'special'; go('shop'); return r1 && r2; }), 'つぎに あえる ひみつ だけ うすく みえる（キャラの たな では つぎの キャラ）');
    await p.waitForTimeout(1200); await p.evaluate(() => closePop());   // ペットの おしらせ（ひらいて 1びょう ごろ）を とじてから
    await p.click('[data-act=buy][data-arg=c_lily]'); await p.click('#ov [data-act=dobuy]');
    ok(await p.evaluate(() => S.owned.includes('c_lily') && S.points === 500 && S.equip.char === 'c_lily'), '⭐3000 の おひめさまを かえる');
    await p.click('#ov [data-act=close] >> nth=0').catch(() => {});
    await p.click('[data-act=sinfo][data-arg=c_starfox]');
    ok(/あと 10かい/.test(await p.textContent('#ov')), 'ひみつは あと なんかいで あえるか わかる');
    await p.evaluate(() => { closePop(); ['add1-1', 'add1-2', 'add21-1', 'k1yomi-1', 'sub1-1', 'sub1-2', 'ealisten-1', 'k1kaki-1', 'k2yomi-1', 'add22-1'].forEach(k => S.tests[k] = { pass: true, best: 10 }); S.tests['yomi-1'] = { pass: false, best: 3 }; save(); });
    await p.reload(); await p.waitForTimeout(900);
    ok(await p.evaluate(() => S.owned.includes('o_idol')) && /ひみつ/.test(await p.textContent('#ov')), 'ごうかく 5かいで ひみつの アイテム');
    await p.click('#ov [data-act=close] >> nth=0'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => S.owned.includes('c_starfox')) && /ほしぎつね/.test(await p.textContent('#ov')), 'つづけて 10かいの ひみつの なかま');
    await p.click('#ov [data-act=close] >> nth=0'); await p.waitForTimeout(400);
    ok(!await p.evaluate(() => S.owned.includes('h_startiara')) && await p.evaluate(() => passCount()) === 10, 'まだの ものは でない（ふごうかくは かぞえない）');
    await p.reload(); await p.waitForTimeout(900);
    ok(await p.evaluate(() => S.owned.includes('o_idol') && S.owned.includes('c_starfox')) && !/ひみつ/.test(await p.textContent('#ov').catch(() => '')), 'もらったものは のこる・2かい でない');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('8e. キャラごとに ふくを おぼえる');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    await p.evaluate(() => { closePop(); S.settings.goalPts = 0; S.settings.goalAll = 0; S.owned.push('c_lily', 'c_sheep', 'o_heartdress', 'h_heartbow', 'o_moondress', 'a_wand'); save(); go('dress'); });
    const wear = async id => { await p.evaluate(i => ACT.dresscat(ITEM[i].cat), id); await p.click(`[data-act=wear][data-arg=${id}]`); };
    await wear('o_heartdress'); await wear('h_heartbow');           // モコ：ハートの ドレス＋リボン
    await wear('c_lily'); await wear('o_moondress'); await wear('a_wand'); // リリィ：おつきさまの ドレス＋ステッキ
    await wear('c_sheep');                                           // はじめての ひつじ：いまの ふくの まま
    const e1 = await p.evaluate(() => ({ ...S.equip }));
    await wear('c_moko'); const e2 = await p.evaluate(() => ({ ...S.equip }));
    await wear('c_lily'); const e3 = await p.evaluate(() => ({ ...S.equip }));
    ok(e1.outfit === 'o_moondress' && e2.outfit === 'o_heartdress' && e2.hat === 'h_heartbow' && e2.acc === 'a_none' && e3.outfit === 'o_moondress' && e3.acc === 'a_wand', 'キャラを かえると その キャラの ふくに きがえる');
    await p.reload(); await p.waitForTimeout(600);
    await p.evaluate(() => { closePop(); go('dress'); }); await wear('c_moko');
    ok(await p.evaluate(() => S.equip.outfit === 'o_heartdress' && S.looks.c_lily.outfit === 'o_moondress'), 'とじても おぼえている');
    ok(await p.evaluate(() => thumb(ITEM.c_lily).includes(charSVG({ ...S.equip, ...S.looks.c_lily, char: 'c_lily' }, 'happy').slice(30, 200))), 'きせかえの キャラの えも その キャラの ふく');
    // キャラ・おへやの え は うごかず、アイテムだけ スクロール
    const fx = await p.evaluate(async () => { closePop(); for (let i = 0; i < 30; i++) S.owned.push(...ITEMS.filter(x => ['outfit', 'hat', 'acc'].includes(x.cat)).map(x => x.id)); S.owned = [...new Set([...S.owned, ...ITEMS.filter(x => x.cat === 'hat').map(x => x.id)])]; dressCat.moko = 'hat'; go('dress');
      const l = document.querySelector('#view .dlist'); l.scrollTop = 400; const y0 = document.querySelector('#view .dpv').getBoundingClientRect().top;
      ACT.wear(ITEMS.find(x => x.cat === 'hat' && x.id !== 'h_none').id); closePop(); const l2 = document.querySelector('#view .dlist'), pv = document.querySelector('#view .dpv').getBoundingClientRect();
      return { y0, y1: pv.top, vis: pv.bottom <= innerHeight, keep: l2.scrollTop, main: document.getElementById('view').scrollTop }; });
    ok(fx.y0 === fx.y1 && fx.vis && fx.keep > 300 && fx.main === 0, 'きせかえ：キャラの え は うえに こてい・えらんでも スクロールが もどらない ' + JSON.stringify(fx));
    // おみせ：もじと ボタンは うごかない（したの アイテム だけ スクロール）
    { const r = await p.evaluate(() => { shopCat = 'special'; go('shop'); const pos = () => [...document.querySelectorAll('.shtop h2, .shtop button')].map(x => Math.round(x.getBoundingClientRect().top)).join(), v = document.getElementById('view'), l = document.querySelector('.dlist'), a = pos(); l.scrollTop = 900; v.scrollTop = 900;
        const y = l.scrollTop, same = a === pos() && v.scrollTop === 0, n = document.querySelectorAll('.shtop button').length === CATS.length; document.querySelector('.shtop [data-arg=char]').click(); const top = document.querySelector('.dlist').scrollTop; go('dress'); return { same, n, y, top }; });
      ok(r.same && r.n && r.y > 500 && r.top === 0, 'おみせ：もじと ボタンは かんぜんに こてい・きりかえると いちばん うえから ' + JSON.stringify(r)); }
    // なかまわけ（キャラ・ふく・ぼうし・こもの／かぐ・かべ・ゆか）と、えの おおきさ
    { const cats = async () => p.evaluate(() => [...new Set([...document.querySelectorAll('.dlist [data-act=wear]')].map(x => ITEM[x.dataset.arg].cat))].join());
      const got = []; for (const c of ['char', 'outfit', 'hat', 'acc']) { await p.click(`[data-act=dresscat][data-arg=${c}]`); got.push(await cats()); }
      const h = () => p.evaluate(() => [document.querySelector('.dlist').clientHeight / document.querySelector('#view').clientHeight, document.querySelector('.dpv').offsetHeight]);
      const a = await h(); await p.click('[data-act=dressbig]'); const b = await h(); await p.click('[data-act=dressbig]');
      await p.click('[data-act=dresstab][data-arg=room]'); for (const c of ['wall', 'floor']) { await p.click(`[data-act=dresscat][data-arg=${c}]`); got.push(await cats()); } const rm = await h(); await p.click('[data-act=dresstab][data-arg=moko]');
      // Safari は width:auto の svg が 0 に なる → えの よこはばを きめて おく（よこむきも）
      const vp = p.viewportSize(), sz = []; for (const [w, hh] of [[390, 844], [820, 1180], [1180, 820]]) { await p.setViewportSize({ width: w, height: hh }); sz.push(await p.evaluate(() => { dressTab = 'room'; render(); const e = document.querySelector('.dpv svg'), r = e.getBoundingClientRect(), v = document.querySelector('#view').getBoundingClientRect(); const ok = r.width > 120 && r.height > 100 && document.querySelector('.dcats button').offsetWidth > 60 && r.bottom <= v.bottom && [...document.styleSheets].every(s => { try { return ![...s.cssRules].some(c => c.selectorText && /dpv svg/.test(c.selectorText) && c.style.width === 'auto'); } catch (e) { return true; } }); dressTab = 'moko'; render(); return ok; })); } await p.setViewportSize(vp);
      ok(sz.every(Boolean), 'おへやの えが みえる（スマホ・iPad たて・よこ） ' + sz);
      ok(got.join('|') === 'char|outfit|hat|acc|wall|floor', 'きせかえ・おへや：なかまごとに きりかえ ' + got.join('|'));
      ok(a[0] > .55 && rm[0] > .55 && b[1] > a[1], 'えらぶ ところが ひろい（はんぶん いじょう）・えを タップで おおきく ' + [a, b, rm].join('/')); }
    // ふるい データ（looks なし）でも だいじょうぶ
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); delete d.looks; d.t = Date.now() + 5000; localStorage.setItem('moko-math-v1', JSON.stringify(d)); });
    await p.reload(); await p.waitForTimeout(600);
    ok(await p.evaluate(() => typeof S.looks === 'object' && S.equip.outfit === 'o_heartdress'), 'ふるい データ（looks なし）も よめる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('8f. おみせの タブは よこスクロール なしで ぜんぶ みえる');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    await p.evaluate(() => { closePop(); go('shop'); });
    // おみせの ボタンは よこスクロール なしで ぜんぶ みえる
    const over = await p.evaluate(() => { const t = document.querySelector('#view .tabs'); return t.scrollWidth - t.clientWidth; });
    await p.click('#view .tabs [data-arg=furn]');
    ok(over <= 1 && await p.evaluate(() => { const v = document.querySelector('#view').getBoundingClientRect(), b = document.querySelector('#view .tabs .on').getBoundingClientRect(); return shopCat === 'furn' && b.right <= v.right && b.left >= v.left; }), `みぎの タブも そのまま みえて えらべる（はみだし ${over}）`);
    await p.context().close();
  }

  console.log('8g. プログラミングの もっと ステージ（ぜんぶ クリアできて ⭐3 が とれる）');
  {
    const sols = JSON.parse(fs.readFileSync(path.join(__dirname, 'program-solutions.json'), 'utf8'));
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, Math.min(t || 0, 10), ...a); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'program/index.html'); await p.waitForTimeout(300);
    const first = await p.evaluate(() => LEVELS.findIndex(l => l.set === 2));
    ok(first === 12 && await p.evaluate(() => LEVELS.filter(l => l.set === 2).length) === 18 && await p.evaluate(() => LEVELS[29].set === 2), `ステージ 13〜30 を うしろに ついか（${first}〜）`);
    const res = [];
    for (let k = 0; k < sols.length; k++) {
      const i = first + k;
      await p.evaluate(([i, prg]) => { closePop(); openLv(i); prog = prg; render(); run(); }, [i, sols[k].prog]);
      await p.waitForSelector('#pop', { timeout: 15000 });
      res.push(await p.evaluate(([i, par]) => ({ i: i + 1, best: S.best[i] || 0, par: LEVELS[i].par === par, max: LEVELS[i].max > LEVELS[i].par }), [i, sols[k].par]));
    }
    const bad = res.filter(r => r.best !== 3 || !r.par || !r.max);
    ok(bad.length === 0, 'ぜんぶの ステージが ⭐3 で クリアできる ' + JSON.stringify(bad));
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    // iPad よこ：やじるしと じっこうボタンが スクロール しなくても みえる
    await p.evaluate(() => { closePop(); openLv(28); });
    const vis = await p.evaluate(() => [...document.querySelectorAll('.pbtn, .big')].every(b => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; }));
    ok(vis, 'iPad よこで やじるし・じっこうが がめんに おさまる');
    await ctx.close();
  }

  console.log('8i. 🏆テストに もう いちど ごうかく すると ⭐');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, learned: ['A', 'B', 'C'], words: { apple: { at: 1 } }, stars: 0, starsSent: 0 })); });
    ok(await p.evaluate(() => S.settings.retestPts === 10), 'せっていの はじめは ⭐10');
    const res = [];
    for (const [room, key, g] of [['sansu', 'add1-1', 0], ['kokugo', 'k1yomi-1', 0], ['eigo', 'ealisten-1', 1]]) {
      await p.goto(B + room + '/index.html#tests'); await p.waitForTimeout(400);
      await p.evaluate(k => { closePop(); S.tests[k] = { pass: true, best: 1 }; S.settings.goalPts = 0; S.settings.goalAll = 0; save(); }, key);
      for (const full of [false, true]) {
        await p.evaluate(() => { S.points = 0; save(); });
        await p.click(`[data-act=tready][data-arg="${key}"]`); await p.click('#ov [data-act=tstart]');
        await p.waitForFunction(g => { const t = g ? __eigo.test : test; return t && t.phase === 'run'; }, g, { timeout: 8000 });
        // れんしゅうで おなじ せいかい かずなら もらえる ⭐（1もんずつ＋ごうかくライン ボーナス）を さきに けいさん
        const prac = await p.evaluate(([g, full, room]) => { const t = g ? __eigo.test : test; t.ok = full ? t.n : t.need; const grp = { sansu: 'types', kokugo: 'ktypes', eigo: 'etypes' }[room];
          const v = t.ok * S.settings[grp][t.tid].pts * S.settings.practiceMul + S.settings.practiceBonus; t.i = t.n; t.t0 = performance.now() - t.limit; return v; }, [g, full, room]);
        await p.waitForSelector('#ov .pop');
        res.push([room, full, await p.evaluate(() => S.points), /テストボーナス ⭐10/.test(await p.textContent('#ov')), prac]);
        await p.click('#ov [data-act=close] >> nth=0');
      }
    }
    ok(res.every(([, full, pts, shown, prac]) => pts === prac + 10 + (full ? 3 : 0) && pts >= prac + 10 && shown), 'さんすう・こくご・えいご：2かいめ からの ごうかくは れんしゅうぶん ＋ テストボーナス ⭐10（ぜんもん せいかいは ＋3）' + JSON.stringify(res));
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('8j. イングリッシュダンジョン：よこがめんで やじるし・メッセージ・ボタンが かさならない');
  {
    const res = [];
    for (const [w, h] of [[1180, 820], [1024, 768], [1366, 1024], [800, 600], [700, 520], [683, 512], [820, 1180], [768, 1024]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      await p.goto(B + 'dungeon/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
      await p.addStyleTag({ content: 'button{padding:1px 1em}' }); // iPad の Safari の ボタンの よこの すきまを まねる
      await p.evaluate(() => { __dg.D.tutDone = true; __dg.start(); dispatchEvent(new Event('resize')); }); await p.waitForTimeout(300);
      res.push([w, h, await p.evaluate(() => { const R = id => document.getElementById(id).getBoundingClientRect(), a = R('pad'), d = R('dock'), c = R('acts');
        const ov = (x, y) => !(x.right <= y.left || y.right <= x.left || x.bottom <= y.top || y.bottom <= x.top);
        const btn = [...document.querySelectorAll('#pad button, #acts button')].every(b => !ov(b.getBoundingClientRect(), d));
        return btn && !ov(a, d) && !ov(d, c) && !ov(a, c) && d.left >= 0 && d.right <= innerWidth && d.width >= 240; })]);
      await ctx.close();
    }
    ok(res.every(r => r[2]), 'いろいろな がめんの おおきさで かさならない ' + JSON.stringify(res.filter(r => !r[2])));
  }

  console.log('8h. プログラミングの あたらしい しゅるい（むしとり・いろぬり・かぎと とびら）');
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, Math.min(t || 0, 10), ...a); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'program/index.html'); await p.waitForTimeout(300);
    const info = await p.evaluate(() => ({ first: LEVELS.findIndex(l => l.set === 3), n: LEVELS.filter(l => l.set === 3).length, kinds: ['bug', 'paint', 'key'].map(k => LEVELS.filter(l => l.kind === k).length) }));
    ok(info.first === 30 && info.n === 21 && info.kinds.join() === '7,8,6', 'うしろに たすだけ（31〜。むしとり7・いろぬり8・かぎ6）' + JSON.stringify(info));
    ok(await p.evaluate(() => !unlocked(30) && !unlocked(37) && !unlocked(45)), 'はじめは かぎが かかっている');
    await p.evaluate(() => { S.best = { 5: 1 }; save(); render(); });
    ok(await p.evaluate(() => unlocked(30) && unlocked(37) && unlocked(45) && !unlocked(31)), '➡️ ステージ6 を クリアすると 3つの しゅるいの 1つめが ひらく');
    // むしとり：もとは しっぱい、1か所 なおすと クリア
    const bug = await p.evaluate(() => LEVELS.map((l, i) => [l, i]).filter(([l]) => l.kind === 'bug').map(([l, i]) => {
      const P = parse(l); if (simulate(P, l.bugProg).win) return i;
      const pr = l.bugProg; let fix = false;
      pr.forEach((b, ii) => { if (b.t === 'loop') { for (let n = 2; n <= 9; n++) { const q = clone(pr); q[ii].n = n; if (simulate(P, q).win) fix = true }
        b.body.forEach((x, j) => 'UDLR'.split('').forEach(d => { const q = clone(pr); q[ii].body[j].t = d; if (simulate(P, q).win) fix = true })) }
        else 'UDLR'.split('').forEach(d => { const q = clone(pr); q[ii].t = d; if (simulate(P, q).win) fix = true }) });
      return fix ? null : i }).filter(x => x !== null));
    ok(bug.length === 0, 'むしとり：もとの プログラムは しっぱい・1か所 なおすと クリア ' + JSON.stringify(bug));
    // いろぬり・かぎ：てほんの こたえで ⭐3（par と おなじ かず）
    const sols = { 37: 'RPRPRP', 38: 'DRPRPDPLP', 39: 'UURPRPUPDRPDLP', 40: 'DRPDPRPDPURPUP', 41: '6(RP)', 42: '4(DRP)', 43: '4(RPR)', 44: 'P3(RP)3(DP)3(LP)2(UP)', 45: 'RRDDLL', 46: 'UURDRRRD', 47: 'RRRRDDLLLL', 48: 'RRDDRR', 49: 'DDRUURRR', 50: 'RRDDLLRRRRUU' };
    const sres = await p.evaluate(sols => Object.entries(sols).map(([i, t]) => { const pr = parseProg(t), n = pr.reduce((n, b) => n + (b.t === 'loop' ? 1 + b.body.length : 1), 0); return { i: +i, win: simulate(parse(LEVELS[i]), pr).win, n, par: LEVELS[i].par } }).filter(r => !r.win || r.n !== r.par), sols);
    ok(sres.length === 0, 'いろぬり・かぎと とびら：ぜんぶ ⭐3 の こたえが ある ' + JSON.stringify(sres));
    ok(await p.evaluate(() => { const P = parse(LEVELS[46]); const r1 = simulate(P, parseProg('URR')), P2 = parse(LEVELS[48]); const r2 = simulate(P2, parseProg('DD')); const P3 = parse(LEVELS[40]); const r3 = simulate(P3, parseProg('P')); return /かぎ/.test(r1.msg) && /みず/.test(r2.msg) && /おてほんに ない/.test(r3.msg) }), 'かぎが ない とびら・みず・ちがう ところを ぬる は しっぱい');
    // むしとり を がめんで：まちがいを タップ → ただしい やじるし → じっこう
    await p.evaluate(() => { closePop(); openLv(30); });
    await p.click('#b2'); ok(await p.evaluate(() => document.querySelector('#b2').classList.contains('sel')), 'ブロックを タップで えらぶ');
    await p.click('.pal .pbtn >> nth=3');
    ok(await p.evaluate(() => prog.map(b => b.t).join('') === 'RRRR' && changes() === 1 && document.querySelector('#b2').classList.contains('fixed')), 'えらんだ ブロックが → に かわる（なおした かず 1）');
    await p.evaluate(() => run()); await p.waitForSelector('#pop', { timeout: 15000 });
    ok(await p.evaluate(() => S.best[30] === 3 && /1かい なおして/.test(document.querySelector('#pop').textContent)), 'むしとり クリア ⭐3');
    // いろぬり を がめんで（🖌 ボタン）
    await p.evaluate(() => { closePop(); openLv(37); });
    for (const k of ['R', 'P', 'R', 'P', 'R', 'P']) await p.evaluate(k => add(k), k);
    ok(await p.evaluate(() => !!document.querySelector('.pbtn.paint') && document.querySelectorAll('#prog .blk.paint').length === 3), '🖌 ぬる ブロックが ある');
    await p.evaluate(() => run()); await p.waitForSelector('#pop', { timeout: 15000 });
    ok(await p.evaluate(() => S.best[37] === 3 && document.querySelectorAll('.cell.painted').length === 3 && /「せん」が かけた/.test(document.querySelector('#pop').textContent)), 'いろぬり クリア：ぬった マスに いろ');
    // かぎと とびら を がめんで
    await p.evaluate(() => { closePop(); openLv(50); prog = parseProg('RRDDLLRRRRUU'); render(); run(); }); await p.waitForSelector('#pop', { timeout: 15000 });
    ok(await p.evaluate(() => S.best[50] === 3 && vis.sw && vis.open.size === 1 && !!document.querySelector('.legend')), 'かぎと とびら クリア（とびらが あき、はしが かかる）');
    const lh = await p.evaluate(async () => { await LH.flushed(); return (await LH.getAttempts()).filter(a => a.subject === 'prog').map(a => a.topic) });
    ok(['bug', 'paint', 'key'].every(t => lh.includes(t)), 'がくしゅう きろくに しゅるいが のこる ' + JSON.stringify([...new Set(lh)]));
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('14. モコの まち（machi/）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(1600);
    await p.evaluate(() => { closePop(); petShown = true; S.points = 150; S.settings.goalPts = 0; S.settings.goalAll = 0; S.owned.push('c_hamster', 'c_cat', 'u_bed', 'w_dots'); save(); render(); });
    const owned0 = await p.evaluate(() => [...S.owned].sort().join());
    ok(await p.isVisible('.room .todoor'), 'おへやに「まちへ」の ドア');
    await p.click('.room .todoor'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
    ok(p.url().endsWith('machi/index.html') && await p.evaluate(() => ['moko_house', 'town_shop'].every(t => __town.town.objects.some(o => o.type === t))), 'ドアから まちへ（モコの おうち・まちの おみせ が ある）');
    const T = (f, a) => p.evaluate(f, a);
    // おく・うごかす・けす・もどす
    await T(() => { __town.setMode('build'); __town.chooseTool({ kind: 'part', id: 'house_basic', r: 0 }); __town.tapBuild(10.5, 10.5); __town.tapBuild(10.5, 10.5); });
    ok(await T(() => __town.town.objects.some(o => o.type === 'house_basic' && o.x === 10 && o.y === 9)), 'おうちを おく（タップ 2かい）');
    await T(() => { __town.chooseTool({ kind: 'part', id: 'tree_basic', r: 0 }); __town.tapBuild(10.5, 9.5); });
    ok(await T(() => __town.ui.pending && !__town.ui.pending.ok), 'かさなる ところは おけない（あかい プレビュー）');
    await T(() => { __town.chooseTool({ kind: 'part', id: 'road_dirt' }); __town.cam.x = 15; __town.cam.y = 12; __town.cam.zoom = 1; });
    const s1 = await T(() => __town.toScreen(13.5, 12.5)), s2 = await T(() => __town.toScreen(16.5, 12.5));
    await p.mouse.move(s1[0], s1[1]); await p.mouse.down(); await p.mouse.move(s2[0], s2[1], { steps: 8 }); await p.mouse.up();
    ok(await T(() => [13, 14, 15, 16].every(x => __town.town.ground[x + ',12'] === 'road_dirt')), 'みちを なぞって ぬる');
    await T(() => { __town.chooseTool({ kind: 'select' }); __town.tapBuild(10.5, 10.5); });
    await p.click('#act [data-a=move]'); await T(() => { __town.tapBuild(12.5, 13.5); __town.tapBuild(12.5, 13.5); });
    ok(await T(() => __town.town.objects.some(o => o.type === 'house_basic' && o.x === 12 && o.y === 12)), 'うごかす');
    await T(() => { __town.chooseTool({ kind: 'select' }); __town.tapBuild(12.5, 13.5); }); await p.click('#act [data-a=del]');
    ok(await T(() => !__town.town.objects.some(o => o.type === 'house_basic')), 'けす');
    await p.click('#tUndo');
    ok(await T(() => __town.town.objects.some(o => o.type === 'house_basic' && o.x === 12)), 'もどす');
    // まちの おみせ（⭐は おうちと きょうつう）
    await T(() => __town.setMode('view')); await p.click('#bShop');
    ok(/まちの おみせ/.test(await p.textContent('#ov')), 'まちの おみせが ひらく');
    await p.click('[data-act=tpart] >> nth=0'); await p.click('#ov [data-act=tshop]');
    ok(/まちの おみせ/.test(await p.textContent('#ov')), '「もどる」で おみせの いちらんに もどる');
    await p.click('#ov [data-act=close]');
    ok(await p.evaluate(() => document.getElementById('ov').classList.contains('hide')), '「とじる」で とじる');
    await p.evaluate(() => __town.tapView(19.5, 17.5)); await p.click('#ov [data-act=close]');
    ok(await p.evaluate(() => document.getElementById('ov').classList.contains('hide')), 'モコの おうちの「まちに いる」で とじる');
    await p.evaluate(() => { const h = __town.town.objects.find(o => o.type === 'moko_house'); ACT.tlooks(h.id); }); await p.click('#ov [data-act=close]');
    ok(await p.evaluate(() => document.getElementById('ov').classList.contains('hide')), 'みための「おわり」で とじる');
    await p.click('#bShop');
    await p.click('[data-act=tshopcat][data-arg=park]'); await p.click('[data-act=tpart][data-arg=lamp]'); await p.click('[data-act=tbuy]');
    ok(await T(() => S.points === 90 && JSON.parse(localStorage.getItem('moko-math-v1')).points === 90 && __town.town.unlockedParts.includes('lamp')), 'かうと ⭐が へって つかえる ように なる');
    await T(() => __town.buy('lamp')); ok(await T(() => S.points === 90), 'おなじ ものは 2かい かえない');
    await T(() => __town.buy('fountain')); ok(await T(() => S.points === 90 && !__town.town.unlockedParts.includes('fountain')), '⭐が たりないと かえない');
    await T(() => { closePop(); __town.setMode('build'); __town.chooseTool({ kind: 'part', id: 'lamp', r: 0 }); __town.tapBuild(24.5, 26.5); __town.tapBuild(24.5, 26.5); __town.setMode('view'); });
    ok(await T(() => __town.town.objects.some(o => o.type === 'lamp')), 'かった パーツを おける');
    // じゅうにん
    await T(() => { const h = __town.town.objects.find(o => o.type === 'house_basic'); __town.toggleResident(h.id, 'c_hamster'); __town.toggleResident(h.id, 'c_unicorn'); closePop(); });
    ok(await T(() => JSON.stringify(__town.town.objects.find(o => o.type === 'house_basic').residents)) === '["c_hamster"]', 'もっている キャラだけ すめる');
    await T(() => __town.people.list.forEach(q => { q.wait = 0; })); await p.waitForTimeout(2500);
    ok(await T(() => __town.people.list.some(q => q.id === 'c_hamster' && q.state !== 'home')), 'じゅうにんが まちを あるく');
    // まちレベル・あたらしい とち
    ok(await T(() => __town.town.townLevel === 1 && !__town.town.unlockedAreas.includes('forest')), 'さいしょは Lv1・まんなかだけ');
    await T(() => { __town.setMode('build'); __town.chooseTool({ kind: 'part', id: 'tree_basic', r: 0 }); __town.tapBuild(15.5, 3.5); });
    ok(await T(() => __town.ui.pending && __town.ui.pending.reason === 'lock'), 'ひらいて いない とちには おけない');
    await T(() => { const add = (type, x, y) => __town.town.objects.push({ id: 'z' + x + y, type, x, y, r: 0, residents: [] }); add('house_basic', 9, 26); add('house_basic', 12, 26); add('flowerbed', 9, 29); add('swing', 12, 29); add('tree_pine', 15, 29); add('mailbox', 16, 29); add('rock', 17, 29); __town.changed(); });
    ok(await T(() => __town.town.townLevel >= 2 && !__town.town.unlockedAreas.includes('forest')), 'レベルが あがっても とちは ひらかない（⭐で かう） ' + await T(() => JSON.stringify(__town.levelInfo())));
    ok(/レベル アップ/.test(await p.textContent('#ov')), 'レベル アップの おしらせ');
    await T(() => { closePop(); __town.setMode('view'); __town.tapView(15.5, 3.5); });
    ok(/もりの エリア/.test(await p.textContent('#ov')) && /あと ⭐/.test(await p.textContent('#ov')) && !(await p.$('#ov [data-act=tbuyland]')), 'くもを タップ → とちの ねだん（⭐が たりないと かえない）');
    await T(() => { closePop(); __town.buyLand('forest'); closePop(); });
    ok(await T(() => !__town.town.unlockedAreas.includes('forest') && S.points === 90), '⭐が たりないと ひらかない');
    await T(() => { S.points += 3000; save(); ACT.tshopcat('land'); });
    ok(/⭐3000/.test(await p.textContent('#ov')) && /⭐6000/.test(await p.textContent('#ov')), 'おみせの「とち」に ねだん（3000〜）');
    await p.click('#ov [data-act=tland][data-arg=forest]'); await p.click('#ov [data-act=tbuyland]');
    ok(await T(() => __town.town.unlockedAreas.includes('forest') && S.points === 90 && JSON.parse(localStorage.getItem('moko-math-v1')).points === 90 && __town.town.objects.some(o => o.y <= 7 && /tree/.test(o.type))), '⭐3000 で もりの エリアを かって ひらく');
    await T(() => { closePop(); __town.setMode('view'); });
    // おうちの なか（おへやで もっている かぐ）
    await T(() => { const h = __town.town.objects.find(o => o.type === 'house_basic' && o.residents && o.residents.includes('c_hamster')); __town.setInside(h.id, 'u_bed'); __town.setInside(h.id, 'w_dots'); __town.setInside(h.id, 'u_castle'); __town.openInside(h); });
    ok(await T(() => { const h = __town.town.objects.find(o => o.residents && o.residents.includes('c_hamster')); return JSON.stringify(h.room); }) === '{"wall":"w_dots","floor":"f_wood","furn":["u_bed"]}', 'おうちの なかに もっている かぐ・かべを おける（もっていない ものは おけない）');
    ok(/ハムスター/.test(await p.textContent('#ov')) && await p.locator('#ov .inroom svg').count() === 1, 'おうちの なかに すんでいる キャラ');
    await T(() => closePop());
    // じゅうにんの おねがい（フェーズ4）
    await T(() => { const add = (type, x, y) => __town.town.objects.push({ id: 'f' + x + y, type, x, y, r: 0 }); for (let i = 0; i < 5; i++) add('flower_red', 9 + i, 31); __town.changed(); });
    const q0 = await T(() => __town.activeQuests().find(a => a.q.id === 'flowers'));
    ok(q0 && q0.ok && await T(() => !document.getElementById('qbadge').hidden), 'おはなを 5こ うえると おねがい たっせい（バッジ）');
    ok(await T(() => !__town.town.unlockedParts.includes('flower_rainbow')) && !/にじいろの はな/.test(await T(() => { ACT.tshopcat('nature'); const t = document.getElementById('ov').textContent; closePop(); return t; })), 'ごほうびの パーツは おみせに ない');
    await p.click('#bQuest'); await p.click('[data-act=tclaim][data-arg=flowers]');
    ok(await T(() => __town.town.quests.done.includes('flowers') && __town.town.unlockedParts.includes('flower_rainbow')), 'うけとると ごほうびの パーツが つかえる');
    await T(() => closePop());
    // ほんかくてきな いえづくり（フェーズ5）
    await T(() => { __town.town.unlockedParts.push('house_custom', 'shape_round', 'deco_heart'); __town.setMode('build'); __town.chooseTool({ kind: 'part', id: 'house_custom', r: 0 }); __town.tapBuild(25.5, 29.5); __town.tapBuild(25.5, 29.5); __town.setMode('view'); });
    await T(() => { const h = __town.town.objects.find(o => o.type === 'house_custom'); __town.openLooks(h); });
    await p.click('[data-act=tlook][data-arg$="size|3x2"]'); await p.click('[data-act=tlook][data-arg$="shape|round"]'); await p.click('[data-act=tlook][data-arg$="deco|heart"]');
    ok(await T(() => { const h = __town.town.objects.find(o => o.type === 'house_custom'); return h.size.join() === '3,2' && h.look.shape === 'round' && h.look.deco.includes('heart'); }), 'じぶんで つくる おうち：おおきさ・やねの かたち・かざり');
    await p.click('[data-act=ttpl]'); await T(() => closePop());
    await T(() => { __town.setMode('build'); __town.ui.cat = 'house'; __town.chooseTool({ kind: 'select' }); });
    await p.click('#bparts [data-tpl]'); await T(() => { __town.tapBuild(18.5, 26.5); __town.tapBuild(18.5, 26.5); __town.setMode('view'); });
    ok(await T(() => __town.town.objects.filter(o => o.type === 'house_custom' && o.look.shape === 'round' && o.size.join() === '3,2').length === 2), 'おきにいりから おなじ おうちを たてる');
    // 1マスずつ つくる（かべ・ゆか・ドア・ベッド）
    await T(() => { __town.setMode('build'); __town.chooseTool({ kind: 'part', id: 'wall_wood' }); __town.cam.x = 20; __town.cam.y = 22; __town.cam.zoom = 1; });
    const w1 = await T(() => __town.toScreen(18.5, 22.5)), w2 = await T(() => __town.toScreen(22.5, 22.5));
    await p.mouse.move(w1[0], w1[1]); await p.mouse.down(); await p.mouse.move(w2[0], w2[1], { steps: 10 }); await p.mouse.up();
    ok(await T(() => [18, 19, 20, 21, 22].every(x => __town.town.objects.some(o => o.type === 'wall_wood' && o.x === x && o.y === 22))), 'かべを なぞって 1マスずつ おく');
    await T(() => { __town.chooseTool({ kind: 'part', id: 'floor_wood' }); });
    const f1 = await T(() => __town.toScreen(19.5, 23.5)), f2 = await T(() => __town.toScreen(21.5, 23.5));
    await p.mouse.move(f1[0], f1[1]); await p.mouse.down(); await p.mouse.move(f2[0], f2[1], { steps: 8 }); await p.mouse.up();
    ok(await T(() => [19, 20, 21].every(x => __town.town.ground[x + ',23'] === 'floor_wood')), 'ゆかを ぬる');
    await T(() => { __town.town.unlockedParts.push('bed'); __town.chooseTool({ kind: 'part', id: 'bed', r: 0 }); __town.tapBuild(20.5, 24.5); __town.tapBuild(20.5, 24.5); __town.chooseTool({ kind: 'part', id: 'door1', r: 0 }); __town.tapBuild(23.5, 23.5); __town.tapBuild(23.5, 23.5); __town.setMode('view'); });
    ok(await T(() => { const b = __town.town.objects.find(o => o.type === 'bed'); return !!b && Array.isArray(b.residents) && __town.town.objects.some(o => o.type === 'door1'); }), 'ベッドに すめる・ドアを おける');
    // ほぞん・もどる
    await T(() => __town.saveNow()); await p.reload(); await p.waitForSelector('body[data-ready="1"]');
    ok(await T(() => __town.town.objects.some(o => o.type === 'lamp') && __town.town.templates.length === 1 && __town.town.quests.done.includes('flowers') && __town.town.unlockedAreas.includes('forest') && __town.town.objects.find(o => o.room).room.furn[0] === 'u_bed' && __town.town.ground['14,12'] === 'road_dirt' && __town.town.objects.find(o => o.type === 'house_basic').residents[0] === 'c_hamster'), 'とじても のこる（たてもの・みち・すむひと）');
    await p.click('#toRoom'); await p.waitForLoadState(); await p.waitForTimeout(500);
    ok(!p.url().includes('machi') && await T(() => S.points) === 90, 'おへやに もどる（⭐が いっしょ）');
    await T(() => { closePop(); go('shop'); });
    ok(await T(() => !/がいとう|ふんすい|いしだたみ|まちの/.test(document.getElementById('view').textContent) && !ITEMS.some(i => ['lamp', 'fountain', 'house_basic', 'road_stone', 'tree_sakura'].includes(i.id))), 'おへやの おみせに まちの しょうひんは ない');
    ok(await T(() => [...S.owned].sort().join()) === owned0, 'おへやの もちものは かわらない');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('14c. IndexedDB が へんじしない ときも まちが ひらく（iPad たいさく）');
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { indexedDB.open = () => ({}); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('.room .todoor').click());   // ログインボーナスの ポップアップが でていても まちへ
    const t0 = Date.now(); const okTown = await p.waitForSelector('body[data-ready="1"]', { timeout: 6000 }).then(() => true).catch(() => false);
    ok(okTown && Date.now() - t0 < 4000, `まちが ひらく（${Date.now() - t0}ms）`);
    if (okTown) { await p.click('#bShop'); ok(/まちの おみせ/.test(await p.textContent('#ov')), 'ボタンも うごく'); }
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('14b. まちの モブじゅうにん：しゅくだいの おてつだい');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, Math.min(t || 0, 30), ...a); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 100; S.settings.goalPts = 0; S.settings.goalAll = 0; save(); localStorage.setItem('piko-prog-v1', JSON.stringify({ best: { 0: 3, 1: 2 } })); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, started: true, learned: ['A', 'B', 'C', 'D'], words: {} })); });
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]');
    const T = f => p.evaluate(f);
    ok(await T(() => ['mob_pig', 'mob_tanuki', 'mob_chick', 'mob_frog'].every(id => __town.people.list.some(q => q.id === id && q.mob))), 'モブじゅうにん 4にんが まちに いる');
    const hw = await T(() => Object.fromEntries(['mob_pig', 'mob_tanuki', 'mob_chick', 'mob_frog'].map(id => [id, __town.hwState({ id, subj: { mob_pig: 'sansu', mob_tanuki: 'kokugo', mob_chick: 'eigo', mob_frog: 'prog' }[id] }).active])));
    ok(/^(add|sub|mul|mix|clock)/.test(hw.mob_pig.key) && /^(k|kotoba|yomi|kata|bun)/.test(hw.mob_tanuki.key) && /^ea/.test(hw.mob_chick.key) && +hw.mob_frog.key <= 2, 'しゅくだいは それぞれの きょうかの テスト・ステージ ' + JSON.stringify([hw.mob_pig.key, hw.mob_tanuki.key, hw.mob_chick.key, hw.mob_frog.key]));
    await T(() => __town.openHomework({ id: 'mob_pig', name: 'こぶたの ブブ', subj: 'sansu', sname: 'さんすう', page: '../sansu/index.html' }));
    await p.click('#ov a.big'); await p.waitForLoadState(); await p.waitForTimeout(500);
    ok(/sansu\/index.html#hw=mob_pig\|/.test(p.url()) && await T(() => !/\|p$/.test(document.querySelector('#ov [data-act=tstart]').dataset.arg || '')), 'てつだう → さんすうの 🏆テスト が ひらく（ひらいて いる レベル）');
    const d0 = await T(() => { S.settings.pracGoal = false; return dailyOf(S).sansu || 0; });
    await p.click('#ov [data-act=tstart]'); await p.waitForFunction(() => test && test.phase === 'run', null, { timeout: 8000 });
    await T(() => { test.t0 = performance.now() - test.limit; }); await p.waitForSelector('#ov .hwdone', { timeout: 8000 });
    ok(await T(() => S.hw.mob_pig > 0), 'れんしゅうが おわると しゅくだい できた');
    ok(await p.evaluate(d0 => (dailyOf(S).sansu || 0) === d0 + 1, d0), 'ともだちの しゅくだい（れんしゅう）も きょうの もくひょう に かぞえる（⚙️ の せってい が オフ でも）');
    await p.click('#ov .hwdone a'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(800);
    ok(/ありがとう/.test(await p.textContent('#ov')) && await T(() => __town.town.mobs.mob_pig.doneAt > 0), 'まちに もどると おれい');
    const pts = await T(() => S.points);
    await T(() => closePop()); await p.reload(); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(600);
    ok(await T(() => S.points) === pts && await T(() => !__town.hwState({ id: 'mob_pig', subj: 'sansu' }).active), 'おれいは 1かいだけ・すぐには でない');
    await T(() => { __town.town.mobs.mob_pig.doneAt -= 60 * 60 * 1000 + 1000; });
    ok(await T(() => !!__town.hwState({ id: 'mob_pig', subj: 'sansu' }).active), '1じかん たつと また しゅくだい');
    // プログラミング：ステージを クリア
    const st = await T(() => __town.town.mobs.mob_frog.key);
    await p.goto(B + 'program/index.html#hw=mob_frog|0'); await p.waitForTimeout(400);
    await T(() => { __town; }).catch(() => {});
    await p.evaluate(() => { prog = [{ t: 'R' }, { t: 'R' }, { t: 'R' }, { t: 'R' }]; render(); run(); }); await p.waitForSelector('#pop', { timeout: 10000 });
    ok(await T(() => !!document.querySelector('#pop a[href="../machi/index.html"]') && JSON.parse(localStorage.getItem('moko-math-v1')).hw.mob_frog > 0), 'プログラミング：その ステージを クリアで しゅくだい できた（stage ' + st + '）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('14k. モコの キズナ（ずかん・いっしょに・なかよし度・キズナトーク）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, Math.min(t || 0, 60), ...a); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); const T = (f, a) => p.evaluate(f, a);
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    ok(await T(() => S.owned.filter(i => ITEM[i].cat === 'char').length === 1 && kzMine().length === 5), 'モコだけの はじめての データ でも、まちの 4にんと あわせて 5にん');
    // データの かたち
    const bad = await T(() => {
      const out = [], chars = ITEMS.filter(i => i.cat === 'char').map(i => i.id); for (const c of [...chars, 'mob_pig', 'mob_tanuki', 'mob_chick', 'mob_frog']) if (!KZ_CH[c] || !CH[c]) out.push('ない ' + c);
      const kanji = /[\u4e00-\u9fff]/;
      for (const c of KZ_CHARS) { for (const k of ['n', 'chara', 'hi', 'like', 'good', 'weak', 'hw', 'news', 'meet', 'fr']) if (!c[k] || kanji.test(c[k])) out.push(c.id + '.' + k); if (!KZ_CH[c.key] || c.key === c.id) out.push(c.id + '.key'); for (const k of ['p1', 'p3']) if (c[k] && (c[k].x.length < 4 || kanji.test(c[k].t + c[k].x.join('')))) out.push(c.id + '.' + k); if (c.p3 && !KZ_TALKS.some(t => t.lv === 3 && t.pair.includes(c.id) && t.pair.includes(c.key))) out.push(c.id + ' ③の はなし'); }
      const ln = (t, l) => { if (!t.pair.includes(l[0]) || !'nho'.includes(l[1]) || !l[2] || l[2].length > 60 || kanji.test(l[2])) out.push(t.id + ' ' + l[2]); };
      for (const t of KZ_TALKS) { if (t.lines.filter(l => l.ask).length !== 1 || kzPairTalks(...t.pair).length !== 3) out.push(t.id); for (const l of t.lines) l.ask ? (l.ask.length === 2 && l.to.length === 2 ? l.to.flat().forEach(x => ln(t, x)) : out.push(t.id + ' ask')) : ln(t, l); }
      return out;
    });
    ok(bad.length === 0, '26にんの プロフィール・キズナトークの データ ' + bad.slice(0, 5).join(' / '));
    ok(await T(() => { S.owned = [...new Set([...S.owned, ...ITEMS.filter(i => i.cat === 'char').map(i => i.id)])]; let r = true; for (const c of KZ_CHARS) for (const [k] of KZ_CARDS) { if (kzOpened(c.id, k) || kzSoon(c.id, k)) continue; const q = kzCard(c.id, k); if (!q.text || !(q.need > 0) || !ACT[q.act] || !q.arg) r = false; } S.owned = S.owned.filter(i => ITEM[i].cat !== 'char' || i === 'c_moko'); return r; }), 'まだの カードには ぜんぶ「なにを・あと いくつ・いく」');
    // なかよし度・1日の じょうげん
    const pt = await T(() => { closePop(); const a = 'c_moko', b = 'mob_pig', o = []; for (const k of ['hw', 'talk', 'talk', 'news', 'hw', 'hw']) o.push(kizAdd(a, b, k).add); return { o, n: kzN(a, b), lv: kzLv(a, b), news: kizAdd('mob_chick', 'mob_frog', 'news').add }; });
    ok(JSON.stringify(pt.o) === '[6,1,0,2,3,0]' && pt.n === 12 && pt.lv === 1 && pt.news === 0, 'しゅくだい 2かい・ばったり 1かい・しんぶんは ぜんぶで 1くみ ' + JSON.stringify(pt));
    ok(await T(() => S.kizuna.open.c_moko.like === 1 && S.kizuna.open.c_moko.skill === 1 && S.kizuna.open.mob_pig.p1 === 1 && !S.kizuna.open.c_moko.p3), 'じょうけんを みたした カードだけ ひらく');
    ok(await T(() => { const r = S.kizuna.p[kzKey('c_moko', 'mob_pig')]; r.day = '2020-01-01'; return kizAdd('mob_pig', 'c_moko', 'hw').add === 6 && r.n === 18; }), 'つぎの ひには また できる（じゅんばんが ぎゃくでも おなじ ふたり）');
    await T(() => { const r = kzRec('c_moko', 'mob_frog'); for (let i = 0; i < 5; i++) kizAdd('c_moko', 'mob_frog', 'mob'); }); ok(await T(() => kzN('c_moko', 'mob_frog') === 12), '1くみ 1日 12まで');
    await p.reload(); await p.waitForTimeout(500); ok(await T(() => kzN('c_moko', 'mob_pig') === 18 && S.kizuna.open.mob_pig.p1 === 1), 'ひらきなおしても のこる');
    ok(await T(() => { const d = JSON.parse(JSON.stringify(S)); delete d.kizuna; const m = merge(d), n = merge({ ...d, kizuna: { p: { x: { n: 'だめ' } }, future: { a: 1 } } }); return JSON.stringify(m.kizuna) === JSON.stringify(defKizuna()) && !n.kizuna.p.x && n.kizuna.future.a === 1; }), 'ふるい データは しょきち・しらない こうもくは のこす');
    // ずかん
    ok(await T(() => { closePop(); go('home'); const b = document.querySelector('.minirow .kz-mini'); if (!b) return false; b.click(); const o = /なかま ずかん/.test(document.querySelector('#ov').textContent); closePop(); return o; }), 'おへや の ちいさな ボタン「なかま」から なかま ずかん');
    await T(() => { closePop(); go('dress'); }); await p.click('[data-act=kzBook]');
    ok(await p.locator('#ov .kz-c').count() === 26 && await p.locator('#ov .kz-c.no').count() === 21, 'ずかん：26にん（まだの 21にんは かげ）');
    await p.click('#ov .kz-c.no >> nth=0'); ok(/おみせで ⭐400/.test(await p.textContent('#ov')), 'まだの なかまは であいかた');
    await T(() => kzProf('mob_pig')); ok(await p.locator('#ov .kz-card').count() === 9 && await p.locator('#ov .kz-card.lock').count() === 5 && /ピヨと しんゆう/.test(await p.textContent('#ov')) && await p.locator('#ov .kz-card.lock .kz-go').count() === 5 && await p.locator('#ov .kz-card.next').count() === 1, 'プロフィール：9まいの カードと「つぎは これ」');
    await p.click('#ov [data-arg="mob_pig|p1"]'); ok(/いもやさん/.test(await p.textContent('#ov')), 'むかしの はなしが よめる');
    // しんぶんを いっしょに
    await T(() => { S.kizuna.news = ''; closePop(); shinbunOpen(); }); ok(await p.locator('#ov [data-act=kzNewsWith]').count() === 0, 'よむ まえは でない');
    await T(() => sbReady(sbCur)); await p.click('#ov [data-act=sbStamp]'); await p.click('#ov [data-act=kzNewsWith]'); await T(() => kzWith('mob_tanuki', 'mob_chick', true)); await p.click('#ov [data-act=kzNews]');
    ok(await T(() => kzN('mob_tanuki', 'mob_chick') === 2 && S.kizuna.last[0] === 'mob_tanuki') && /いっしょに よんだよ/.test(await p.textContent('#ov')), 'しんぶんを いっしょに よむ → ＋2・ふたりの かんそう');
    // まち：しゅくだいの おうふく
    await T(() => { closePop(); S.lastDay = today(); save(); }); await p.goto(B + 'machi/index.html#kz=mob_pig|mob_chick'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForSelector('#ov .kz-slot');
    ok((await p.locator('#ov .kz-slot b').allTextContents()).join() === 'ブブ,ピヨ', '#kz= で その ふたりの がめん');
    await T(() => { S.kizuna.tkt = { t: 0, day: '', n: 0 }; save(); });
    await p.click('#ov [data-act=kzHw]'); await p.click('#ov [data-act=kzHwGo][data-arg=sansu]'); await p.waitForFunction(() => /sansu/.test(location.pathname) && typeof test !== 'undefined'); await p.waitForSelector('#ov [data-act=tstart]');
    await p.click('#ov [data-act=tstart]'); await p.waitForFunction(() => test && test.phase === 'run', null, { timeout: 8000 }); await T(() => { test.t0 = performance.now() - test.limit; }); await p.waitForSelector('#ov .hwdone', { timeout: 8000 });
    await p.click('#ov .hwdone a'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForSelector('#ov .kz-gain');
    ok(await T(() => kzN('mob_pig', 'mob_chick') === 6 && S.kizuna.now === null && S.kizuna.tkt.t >= 1) && /いっしょに がんばった/.test(await p.textContent('#ov')) && /りょこうけん/.test(await p.textContent('#ov')), 'しゅくだいを おえて もどると ＋6（じかんぎれ でも）・りょこうけん 1まい');
    await p.reload(); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(300); ok(await T(() => kzN('mob_pig', 'mob_chick') === 6), '2かいは もらえない');
    // キズナトーク：うすい ハート → ひかる ハート
    const tapM = async id => { const q = await T(id => { closePop(); __town.setMode('view'); const m = __town.kzMarks().find(m => m.t.id === id); __town.cam.x = m.x; __town.cam.y = m.y; const [x, y] = __town.toScreen(m.x, m.y); return { x, y, open: m.open, n: __town.kzMarks().length }; }, id); await p.waitForTimeout(80); await p.mouse.click(q.x, q.y); return q; };
    let q = await tapM('pig_chick-1'); ok(!q.open && q.n === 2 && /ともだちに なると/.test(await p.textContent('#ov')) && /あと 4/.test(await p.textContent('#ov')), 'うすい ハート：だれと だれが・あと いくつ');
    await T(() => { const r = kzRec('mob_pig', 'mob_chick'); r.n = 12; kzScan(); save(); });
    q = await tapM('pig_chick-1'); ok(q.open && await p.isVisible('#ov .kz-scene') && /いもが 1つ/.test(await p.textContent('#ov .kz-say')), 'ひかる ハートを タップ → キズナトーク');
    for (let i = 0; i < 6; i++) await p.click('#ov .kz-say'); ok(await p.locator('#ov .kz-ask button').count() === 2, '2たく');
    await p.click('#ov .kz-ask button >> nth=1'); ok(/おいしいから/.test(await p.textContent('#ov .kz-say')), 'えらんだ ほうの ことば'); await p.click('#ov [data-act=kzPrev]'); ok(await p.locator('#ov .kz-ask button').count() === 2, 'もどって えらびなおせる'); await p.click('#ov .kz-ask button >> nth=0');
    for (let i = 0; i < 20 && await p.locator('#ov .kz-say').count(); i++) await p.click('#ov .kz-say');
    ok(await T(() => kzN('mob_pig', 'mob_chick') === 17 && S.kizuna.talks['pig_chick-1'].ch[0] === 0) && /キズナが ふかまった/.test(await p.textContent('#ov')), 'さいごまで みると ＋5・きろく');
    await T(() => { kzTalkOpen('pig_chick-1'); for (let i = 0; i < 40 && kzT; i++) { if (kzT.q[kzT.i].ask) kzAsk(1); else kzNext(); } }); ok(await T(() => kzN('mob_pig', 'mob_chick') === 17), 'もういちど みても ふえない');
    ok(await T(() => __town.kzMarks().some(m => m.t.id === 'pig_chick-2' && !m.open)), 'つぎの はなしの ハートに かわる');
    // ③ → むかしの はなし③
    ok(await T(() => { const r = kzRec('mob_pig', 'mob_chick'); r.n = 60; const locked = !kzTalkReady(KZ_TALK['pig_chick-3']); kzTalkDone('pig_chick-2', [0]); const d = kzTalkDone('pig_chick-3', [0]); return locked && d.cards.some(([c, k]) => c === 'mob_pig' && k === 'p3') && d.cards.some(([c, k]) => c === 'mob_chick' && k === 'p3'); }), 'じゅんばんに みて、③で ふたりの むかしの はなし③が ひらく');
    ok(await T(() => { const h = kzCard('c_moko', 'p3'); const r = kzRec('c_moko', 'mob_frog'); r.n = 100; const c = kzScan(); return /おみせで ⭐400/.test(h.text) && h.need === 100 && c.some(([a, k]) => a === 'c_moko' && k === 'p3'); }), 'カギの あいてが いなくても「こころの とも」で ひらく');
    // ばったり
    await T(() => { closePop(); const L = __town.people.list, a = L.find(x => x.id === 'mob_tanuki'), b = L.find(x => x.id === 'mob_frog'); for (const x of L) { x.state = 'home'; x.wait = 999; } for (const [x, dx] of [[a, 0], [b, 1]]) { x.state = 'idle'; x.wait = 999; x.path = null; x.say = null; x.x = 14 + dx; x.y = 20; } });
    const mt = await T(() => { const m = __town.kzMeets()[0]; __town.cam.x = m.x; __town.cam.y = m.y; const [x, y] = __town.toScreen(m.x, m.y); return { x, y }; }); await p.waitForTimeout(80); await p.mouse.click(mt.x, mt.y);
    ok(await T(() => kzN('mob_tanuki', 'mob_frog') === 1 && __town.kzMeets().length === 0 && !!__town.people.list.find(x => x.id === 'mob_frog').say), 'ばったり：ふきだしを タップ → おしゃべり ＋1（1日 1かい）');
    // なかまの タブ・管理者モード
    await p.click('#bFriends'); ok(await p.locator('#ov .kz-tabs button').count() === 3, 'なかま：まち・ずかん・いっしょに'); await p.click('#ov .kz-tabs [data-act=kzWith]'); await p.click('#ov .kz-pick [data-arg=mob_tanuki]'); ok((await p.locator('#ov .kz-slot b').allTextContents())[1] === 'ポン' || (await p.locator('#ov .kz-slot b').allTextContents())[0] === 'ポン', 'かおを タップで あいてを かえる');
    ok(await T(() => { closePop(); const n = JSON.stringify([S.kizuna.talks, S.kizuna.open]); adminSet(true); kzTalkOpen('cat_hamster-3'); const o = !!kzT; for (let i = 0; i < 40 && kzT; i++) { if (kzT.q[kzT.i].ask) kzAsk(0); else kzNext(); } const v = kzOpened('c_cat', 'p3'); adminSet(false); return o && v && n === JSON.stringify([S.kizuna.talks, S.kizuna.open]) && !kzOpened('c_cat', 'p3'); }), '管理者モード：ぜんぶ みられるが きろくは かえない');
    // プログラミングの しゅくだい（おうちの データを じぶんで かく へや）でも キズナの きろくが きえない
    const pg = await T(() => { closePop(); return { url: kzMakeHw('prog').url, k: JSON.stringify(S.kizuna) }; }); await p.goto(new URL(pg.url, B + 'machi/index.html').href); await p.waitForTimeout(500);
    ok(await T(k => { houseWrite(d => { d.hw = d.hw || {}; d.hw[HW.mob] = Date.now(); }); const d = JSON.parse(localStorage.getItem('moko-math-v1')); return HW.mob === 'kizuna' && d.hw.kizuna > 0 && JSON.stringify(d.kizuna) === k; }, pg.k), 'プログラミングの しゅくだい：キズナの きろくは そのまま');
    // 2人目（ねんちょう）：べつの キズナ・しゅくだいは はじめての おべんきょう
    await T(() => localStorage.setItem('moko-profiles-v1', JSON.stringify({ v: 1, t: 1, cur: 'p2', list: [{ id: 'p1', name: 'はな', grade: 'g1' }, { id: 'p2', name: 'さくら', grade: 'nencho' }] })));
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(300);
    ok(await T(() => LS === 'moko-math-v1@p2' && kzN('mob_pig', 'mob_chick') === 0 && /hajime/.test(kzMakeHw('sansu').url)), '2人目：なかよし度は べつ・ねんちょうの しゅくだい');
    const h2 = await T(() => { const h = kzMakeHw('sansu'); S.kizuna.now = { act: 'hw', a: 'mob_pig', b: 'mob_chick', key: h.key, at: Date.now() }; save(); return h.url; });
    await p.goto(new URL(h2, B + 'machi/index.html').href); await p.waitForSelector('body[data-ready="1"]'); ok(await T(() => HW.mob === 'kizuna' && hwDone() && S.hw.kizuna > 0), 'はじめての おべんきょうで しゅくだいが ひらく');
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForSelector('#ov .kz-gain'); ok(await T(() => kzN('mob_pig', 'mob_chick') === 6 && JSON.parse(localStorage.getItem('moko-math-v1')).kizuna.p['mob_chick|mob_pig'].n > 60), 'もどると 2人目だけ ＋6');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('14l. モコの キズナ 第2段階（りょこう・てがみ・おねがい・キズナず）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, Math.min(t || 0, 60), ...a); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); const T = (f, a) => p.evaluate(f, a);
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    const bad = await T(() => {
      const out = [], kanji = /[\u4e00-\u9fff]/, told = KZ_CHARS.filter(c => c.p1).map(c => c.id);
      for (const c of told) { const C = KZ_CH[c]; for (const k of KZ_STORY) if (!C[k] && !(c === 'c_moko' && (k === 'home' || k === 'dream'))) out.push(c + '.' + k); if (kanji.test(JSON.stringify(C).replace('せかい一', ''))) out.push(c + ' かんじ'); if (KZ_REQS.filter(r => r.who === c).length !== 2 || !KZ_REQS.some(r => r.who === c && (r.to === 'c_moko' || r.to.startsWith('mob_')))) out.push(c + ' おねがい'); }
      for (const r of KZ_REQS) if (!KZ_CH[r.to] || r.who === r.to || r.ok.length !== 2 || kanji.test(r.t + r.ok) || !(kzReqState(r).need > 0) || /undefined/.test(KZ_NEED(r))) out.push(r.id);
      for (const q of KZ_LETTER) if (q.x.length < 4 || q.x.some(x => kanji.test(x.t + (x.re || '')))) out.push(q.q);
      return out;
    });
    ok(bad.length === 0, 'ふるさと・たからもの・はなし②・ゆめ・おねがい・てがみの データ ' + bad.join(' / '));
    // てがみ
    await T(() => { closePop(); kzRec('c_moko', 'mob_pig').n = 30; kzScan(); save(); });
    ok(await T(() => { const q = kzCard('mob_pig', 'p2'); return /てがみを かこう/.test(q.text) && q.act === 'kzLetter'; }), 'なかよしに なると「てがみを かこう」');
    await T(() => kzWith('c_moko', 'mob_pig')); ok(await p.locator('#ov .kz-dos .kz-do').count() === 4, 'いっしょに：しゅくだい・しんぶん・りょこう・てがみ');
    await p.click('#ov [data-act=kzLetter]');
    for (let i = 0; i < 4; i++) { if (i === 2) { await p.click('#ov [data-act=kzLetBack]'); await p.click('#ov [data-act=kzLetPick] >> nth=0'); } await p.click('#ov [data-act=kzLetPick] >> nth=1'); }
    ok(/ブブへ/.test(await p.textContent('#ov .kz-paper')) && /モコより/.test(await p.textContent('#ov .kz-paper')) && !/しゅくだいを したね|りょこうに/.test(await p.textContent('#ov .kz-paper')), '4つの ことばで てがみ（して いない ことは でない）');
    await p.click('#ov [data-act=kzLetSend]');
    ok(await T(() => S.kizuna.letters.length === 1 && !kzCanWrite() && kzMails().length === 0 && kzReply(1) === null && kzSend('mob_pig', 'mob_frog', [0, 4, 0, 0]) === null), '1日 1つう・へんじは その日は まだ');
    ok(await T(() => /あした とどくよ/.test(kzCard('mob_pig', 'p2').text)), 'まっている あいだの ヒント');
    await T(() => { S.lastDay = today(); S.kizuna.letters[0].day = '2020-01-01'; save(); }); await p.reload(); await p.waitForTimeout(600);
    await T(() => { closePop(); kzMailCheck(); }); await p.waitForSelector('#ov .kz-env'); await p.click('#ov [data-act=kzMail]'); ok(/てがみ、ありがとう/.test(await p.textContent('#ov .kz-paper')), 'つぎの日：おうちに へんじの ふうとう');
    await p.click('#ov [data-act=kzMailOk]');
    ok(await T(() => kzN('c_moko', 'mob_pig') === 33 && S.kizuna.open.c_moko.p2 === 1 && S.kizuna.open.mob_pig.p2 === 1 && kzReply(1) === null), 'よむと ＋3・ふたりの むかしの はなし②（1かいだけ）');
    ok(await T(() => { const l = { id: 2, from: 'mob_chick', to: 'mob_frog', day: '2020-01-02', w: [0, 4, 0, 0], ans: '' }; S.kizuna.letters.push(l); kzReply(2); return !(S.kizuna.open.mob_frog || {}).p2; }), 'まだ しりあい なら はなし②は ひらかない');
    await T(() => kzProf('mob_pig')); await p.click('#ov [data-act=kzMailOld]'); ok(await p.locator('#ov .kz-paper').count() === 2, 'もらった てがみを よみかえせる');
    // キズナず
    await T(() => kzMap('mob_pig')); ok(await p.locator('#ov .kz-map line').count() === 2 && await p.isVisible('#ov .kz-map'), 'キズナず：なかよしの せん（モコ）と まだの あいて（ピヨ）');
    await p.locator('#ov .kz-map [data-act=kzPair][data-arg="mob_pig|mob_chick"]').click(); ok(/かんけい：？/.test(await p.textContent('#ov')) && /あと 10/.test(await p.textContent('#ov')), 'せんの しるし：かんけいは「？」と あと いくつ');
    await T(() => kzMap('mob_pig')); await p.locator('#ov .kz-map [data-act=kzMap][data-arg=c_moko]').click(); ok(/モコの キズナず/.test(await p.textContent('#ov')), 'かおを おすと まんなかが かわる');
    // おねがい（おうち）
    await T(() => kzReq('mob_tanuki')); ok(await p.locator('#ov .kz-req').count() === 5 && /ポン/.test(await p.textContent('#ov .kz-req >> nth=0')) && /まちで かぞえるよ/.test(await p.textContent('#ov')), 'おねがい：いる なかまに 1つずつ');
    ok(await T(() => { S.shinbun.read = { a: 1, b: 1, c: 1 }; const r = kzReqDone('c_moko-1'); return r && r.add === 5 && S.kizuna.reqs['c_moko-1'] > 0 && S.kizuna.open.c_moko.tre === 1 && kzReqDone('c_moko-1') === null && kzReqDone('c_moko-2') === null; }), 'かなえると ＋5・たからもの（1かいだけ・あいてが いないと まだ）');
    // まちの おねがい
    await T(() => { closePop(); save(); }); await p.goto(B + 'machi/index.html#kzreq'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForSelector('#ov .kz-reqs');
    ok(await T(() => kzTown('tree') === 3 && kzTown('flower') === 3 && kzTown('water') === 6 && kzTown('bench') === 0 && !kzReqState(KZ_REQ['mob_tanuki-1']).ok), 'まちの かずを かぞえる');
    await T(() => { for (let i = 0; i < 4; i++) __town.town.objects.push({ id: 'kt' + i, type: 'tree_basic', x: 5 + i, y: 5, r: 0 }); kzReq(); }); await p.click('#ov [data-act=kzReqOk][data-arg=mob_tanuki-1]');
    ok(await T(() => kzN('mob_tanuki', 'mob_frog') === 5 && S.kizuna.open.mob_tanuki.tre === 1) && /ぶたいだ/.test(await p.textContent('#ov')), 'きを うえる → かなう・ふたりの ことば');
    await T(() => { closePop(); }); await p.click('#bQuests').catch(() => T(() => ACT.tquests())); ok(await p.isVisible('#ov [data-act=kzReq]'), '「おねがい」から ふたりの おねがいへ');
    // りょこう
    await T(() => { S.kizuna.tkt = { t: 0, day: '', n: 0 }; closePop(); kzWith('mob_pig', 'mob_chick'); });
    ok(await T(() => !kzTripState().can && !kzTripUse() && S.kizuna.tkt.n === 0) && !(await p.locator('#ov [data-act=kzTrip]').count()) && /りょこうけん を もらおう/.test(await p.textContent('#ov')), 'なかまとの りょこうは きょう 1かいめ でも りょこうけん が いる');
    await T(() => { S.kizuna.tkt.t = 1; save(); kzWith('mob_pig', 'mob_chick'); }); await p.click('#ov [data-act=kzTrip]'); await p.waitForFunction(() => /chizu/.test(location.pathname) && window.__cz); await p.waitForSelector('[data-act=czKzGo]');
    ok(await p.locator('[data-act=czKzGo]').count() === 3 && /ヒント：さつまいも/.test(await p.textContent('#side')), 'ちずの へや：ふたりの ふるさと（ヒント）と どこか');
    ok(await T(() => KZ_CHARS.filter(c => c.home && c.home.at).every(c => { const b = __cz.newBoard('trip', c.home.at); return b.N >= 10 && __cz.destPool().includes(c.home.at); })), 'ふるさとは ぜんぶ すごろくで いける');
    const race = async win => { for (let k = 0; k < 90 && !(await p.isVisible('.pop')); k++) { if (await T(() => !!__cz.st.quiz)) { await T(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); continue; } await T(win => { const t = __cz.st.trip; if (!t || t.busy) return; if (win) { t.roboRest = 9; t.me = Math.max(t.me, t.N - 1); } else { t.meRest = 1; t.robo = t.N - 1; } const b = document.getElementById('rollBtn'); if (b && !b.disabled) __cz.roll(); }, win); await p.waitForTimeout(150); } };
    await p.click('[data-act=czKzGo][data-arg=JP-46]'); await p.click('[data-act=czBoard]'); await p.waitForTimeout(150);
    ok(await T(() => __cz.st.trip.with.join() === 'mob_pig,mob_chick' && JSON.parse(localStorage.getItem('moko-chizu-v1')).trip.with.length === 2) && /ブブと ピヨ/.test(await p.textContent('.race')), 'すごろくの コマに ふたり（とちゅうで やめても のこる）');
    await race(false); ok(await T(() => kzN('mob_pig', 'mob_chick') === 1 && !(S.kizuna.open.mob_pig || {}).home && S.kizuna.tkt.n === 1 && S.kizuna.tkt.t === 0) && /さきを こされた/.test(await p.textContent('.pop')), 'まけ：＋1・ふるさとは まだ（1かいめ から けん を 1まい つかう）');
    await T(() => { S.kizuna.tkt.t = 0; }); await p.click('.pop [data-act=czBoard]'); await p.waitForTimeout(150);
    ok(await T(() => !__cz.st.trip && S.kizuna.tkt.n === 1) && /りょこうけん が ないよ/.test(await p.textContent('#side')), '2かいめ は りょこうけん が ないと いけない（しゅくだい で もらえる）');
    await T(() => { S.kizuna.tkt.t = 1; ACT.czBoard('trip|JP-46'); }); await p.waitForTimeout(150); ok(await T(() => !!__cz.st.trip && S.kizuna.tkt.t === 0 && S.kizuna.tkt.n === 2), 'りょこうけん を 1まい つかって 2かいめ');
    await race(true);
    ok(await T(() => kzN('mob_pig', 'mob_chick') === 1 && S.kizuna.open.mob_pig.home === 1 && !(S.kizuna.open.mob_chick || {}).home) && /ブブの ふるさと/.test(await p.textContent('.pop')), 'もういちど → かち：ふるさとが ひらく（ポイントは 1日 1かい）');
    await p.click('.pop [data-act=czKzRes]'); ok(/りょこうしたよ/.test(await p.textContent('.pop')) && await T(() => !__cz.st.trip), 'けっか・おわった すごろくは のこらない');
    ok(await T(() => { const r = kzTripDone(['mob_tanuki', 'mob_chick'], true, 'JP-13', 'JP-36'); return r.add === 3 && r.at.join() === 'mob_tanuki'; }), 'すんでいる ところが ふるさと なら どこへ いっても ひらく');
    ok(await T(() => { S.kizuna.tkt.t = 3; const s = kzTripState(); return !s.can && s.why === 'day'; }), 'なかまとの りょこうは ぜんぶで 1日 2かい まで（けん が あっても）');
    await T(() => { closePop(); ACT.czTrip(); ACT.czBoard('trip|JP-13'); }); ok(await T(() => !__cz.st.trip.with), 'ひとりの りょこうは いままでどおり（かず に いれない）');
    // ゆめ：2〜8が ぜんぶ ひらいたら
    ok(await T(() => { const o = S.kizuna.open.mob_pig = { like: 1, skill: 1, home: 1, tre: 1, p1: 1, p2: 1 }; kzScan(); const n = kzCard('mob_pig', 'dream'), a = !o.dream && n.have === 6 && n.need === 7 && !!n.act; o.p3 = 1; kzScan(); return a && o.dream === 1 && kzCount('mob_pig') === 9; }), 'ゆめ：のこりの カードが ぜんぶ ひらくと');
    ok(await T(() => { const m = merge(JSON.parse(JSON.stringify(S))); return JSON.stringify(m.kizuna.letters) === JSON.stringify(S.kizuna.letters) && m.kizuna.reqs['c_moko-1'] > 0 && merge({ kizuna: { p: {}, letters: 'x', reqs: null } }).kizuna.letters.length === 0; }), 'てがみ・おねがいの ほぞん（第1段階の データも よめる）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('14m. モコの キズナ 第3段階（のこりの なかま）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); const T = (f, a) => p.evaluate(f, a);
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]');
    ok(await T(() => KZ_CHARS.every(c => c.p1 && c.p2 && c.p3) && KZ_TALKS.length === 45 && KZ_REQS.length === 52 && KZ_TALKS.every(t => KZ_REL[kzKey(...t.pair)]) && new Set(KZ_TALKS.map(t => t.id)).size === KZ_TALKS.length && new Set(KZ_REQS.map(r => r.id)).size === KZ_REQS.length), '26にん ぜんぶに お話・キズナトーク 45わ・おねがい 52');
    await T(() => { closePop(); S.settings.sound = false; S.owned = [...new Set([...S.owned, ...KZ_CHARS.map(c => c.id).filter(i => ITEM[i])])]; for (const t of KZ_TALKS) kzRec(...t.pair).n = 60; kzScan(); save(); });
    ok(await T(() => { const m = __town.kzMarks(); return m.length === KZ_TALKS.length / 3 && m.every((a, i) => a.open && Number.isFinite(a.x) && m.every((b, j) => i === j || Math.hypot(a.x - b.x, a.y - b.y) >= 1)); }), 'なかまが ふえても まちの ハートは かさならない');
    // ぜんぶの はなしを、2たくの どちらでも さいごまで（ふきだしが はみださない）
    const r = await T(() => {
      const bad = []; for (const t of [...KZ_TALKS].sort((a, b) => a.lv - b.lv)) for (const k of [0, 1]) {
        kzTalkOpen(t.id); let n = 0; for (; kzT && n < 40; n++) { const e = document.querySelector('#ov .pop'); if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) bad.push(t.id + ' はみだし'); if (kzT.q[kzT.i].ask) kzAsk(k); else kzNext(); }
        if (kzT || n < 9 || n > 18 || !kzSeen(t.id)) bad.push(t.id + ' ' + n);
      } return bad;
    });
    ok(r.length === 0, 'キズナトークを ぜんぶ さいごまで（2たくの どちらも） ' + r.slice(0, 4).join(' / '));
    ok(await T(() => KZ_CHARS.filter(c => c.p3).every(c => S.kizuna.open[c.id].p1 && S.kizuna.open[c.id].p3)), 'みおわると むかしの はなし③が ひらく');
    // ちずに ない ふるさと：へやの きろくで ひらく（くうそうの くにの 6にん）
    const hm = c => T(c => { kzScan(); const q = kzCard(c, 'home'); return { on: !!(S.kizuna.open[c] || {}).home, have: q.have, need: q.need, act: q.act, text: q.text }; }, c);
    await T(() => { S.kizuna.letters = []; S.shinbun.read = {}; S.book.rewarded = []; });
    for (const [c, need, act, set] of [
      ['c_unicorn', 1, 'kzGoTo', () => localStorage.setItem('moko-science-v1', JSON.stringify({ exps: { O04: { done: true } } }))],
      ['c_sheep', 1, 'kzBookGo', () => { S.book.rewarded = ['egg']; }],
      ['c_starfox', 5, 'kzNewsGo', () => { S.shinbun.read = { a: 1, b: 1, c: 1, d: 1, e: 1 }; }],
      ['c_angelbear', 3, 'kzLetter', () => { S.kizuna.letters = [1, 2, 3].map(id => ({ id, from: 'c_moko', to: 'mob_pig', day: '2020-01-0' + id, w: [0, 0, 0, 0], ans: 'x' })); }],
    ]) { const a = await hm(c); await T(set); const b = await hm(c); ok(!a.on && a.have === 0 && a.need === need && a.act === act && b.on, `ふるさと（ちずに ない）：${c}「${a.text}」`); }
    ok(await T(() => { S.kizuna.open.c_lulucana = {}; S.kizuna.open.c_lulucanadark = {}; const r = kzRec('c_lulucana', 'c_lulucanadark'), f = c => kzCard(c, 'home'), n = r.n; r.n = 4;
      const a = !f('c_lulucana').ok && !f('c_lulucanadark').ok && f('c_lulucana').have === 4; r.n = 10; const b = f('c_lulucana').ok && f('c_lulucanadark').ok; r.n = 0;
      localStorage.setItem('abc-adventure-v1', JSON.stringify({ combos: ['a+b'] })); const c = f('c_lulucana').ok; localStorage.removeItem('abc-adventure-v1'); (S.kizuna.cnt.c_lulucanadark = S.kizuna.cnt.c_lulucanadark || {}).trip = 3; const d = f('c_lulucanadark').ok;
      const own = S.owned; S.owned = own.filter(i => i !== 'c_lulucanadark'); const e = /ABCぼうけん/.test(f('c_lulucana').text) && f('c_lulucana').need === 1; S.owned = own; r.n = n; return a && b && c && d && e; }), 'ふたごの ふるさと：ともだち か まほう／りょこう 3かい（ふたごが いなくても ひらける）');
    ok(await T(() => { delete S.kizuna.open.c_sheep.home; for (const k in kzNew) delete kzNew[k]; kzBook(); const a = !!document.querySelector('#ov [data-arg=c_sheep] .new'); kzProf('c_sheep'); const b = [...document.querySelectorAll('#ov .kz-card.on b i')].some(e => e.textContent === 'NEW'); kzProf('c_sheep'); return a && b && !document.querySelector('#ov .kz-card.on b i'); }), 'ずかんを ひらくと NEW（1かい みるまで）');
    ok(await T(() => kzTripDone(['c_unicorn', 'c_sheep'], true, 'JP-13', undefined).at.length === 0), 'ちずに ない ふるさとは りょこうでは ひらかない');
    ok(await T(() => { S.kizuna.talks['myst-3'] = { at: 1 }; for (const c of KZ_CHARS.filter(c => c.dream)) { S.kizuna.cnt[c.id] = { any: 1, hw: 2, home: 1, let: 1 }; S.kizuna.reqs[c.id + '-1'] = 1; } kzScan(); return KZ_CHARS.filter(c => c.dream).every(c => { kzProf(c.id); return kzCount(c.id) === 9 && document.querySelectorAll('#ov .kz-card.on').length === 9; }); }), 'お話の ある なかまは 9まい ぜんぶ ひらける');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('14n. モコの キズナ 第4段階（ぎんいろの ふうとう）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); const T = (f, a) => p.evaluate(f, a);
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    const bad = await T(() => { const o = [], kanji = /[\u4e00-\u9fff]/, chk = (id, l) => { for (const t of l.slice(2)) if (kanji.test(t) || [...t].length > 60) o.push(id + ' ' + t); if (!['c_moko', 'c_owl', 'mob_robo'].includes(l[0]) || (l[0] === 'c_owl') !== (l.length === 4)) o.push(id + ' ポン'); };
      for (const m of KZ_MYST) for (const l of m.lines) l.ask ? l.to.flat().forEach(x => chk(m.id, x)) : chk(m.id, l); if (kanji.test(JSON.stringify([KZ_FIN, KZ_POST, KZ_ROBO]))) o.push('かんじ');
      for (const c of KZ_CHARS) if (!/ふうとう/.test(c.p2.x.join())) o.push(c.id + ' ふうとうが でない'); return o; });
    ok(bad.length === 0, 'なぞの はなしの データ・みんなの はなし②に ふうとうが でる ' + bad.slice(0, 3).join(' / '));
    ok(await T(() => KZ_CHARS.length === 26 && !kzHas('mob_robo') && !kzMine().includes('mob_robo') && kizAdd('c_moko', 'mob_robo', 'talk').add === 0 && !S.kizuna.p['c_moko|mob_robo']), 'ド・ロボーは ずかんや なかよし度に はいらない');
    // かけら：はじめは 0まい。なにを すれば いいかが でる
    await T(() => { closePop(); kzBook(); }); await p.click('#ov [data-act=kzMyst]');
    ok(/あと 1/.test(await p.textContent('#ov')) && /いちばん ちかいのは/.test(await p.textContent('#ov')) && await p.locator('#ov .kz-pieces svg').count() === 26 && await p.locator('#ov .kz-go').count() === 1, 'なぞとき ノート：あと いくつ・いく');
    ok(await T(() => { kzTalkOpen('myst-1'); return !kzT && kzMystDone('myst-1', [0], 'mob_tanuki') === null && !kzSeen('myst-1'); }), 'かけらが たりないと まだ みられない');
    await T(() => { window.__pc = n => { KZ_CHARS.forEach((c, i) => { const o = S.kizuna.open[c.id] = S.kizuna.open[c.id] || {}; if (c.id !== 'c_moko') { if (i <= n) o.dream = 1; else delete o.dream; } }); }; window.__run = k => { for (let n = 0; kzT && n < 40; n++) { const e = document.querySelector('#ov .pop'); if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) window.__over = kzT.t.id; if (kzT.q[kzT.i].ask) kzAsk(k); else kzNext(); } }; });
    const step = async (n, id, k) => T(([n, id, k]) => { __pc(n); const a = kzMystNext(); if (!a || !a.ready || a.m.id !== id) return 'まだ ' + id; kzMyst(); const b = !!document.querySelector(`#ov .kz-ready[data-arg="${id}"]`); kzTalkOpen(id); const who = kzT && kzT.t.pair[1], txt = JSON.stringify(kzT.t.lines); __run(k); return b && kzSeen(id) && (who === 'c_owl') === /c_owl/.test(txt) ? who : 'x'; }, [n, id, k]);
    ok(await step(1, 'myst-1', 0) === 'mob_tanuki' && await T(() => kzN('c_moko', 'mob_tanuki') === 5) && /わかった こと/.test(await p.textContent('#ov')), '1まい：ホーホが いなければ ポンと（＋5）');
    ok(await T(() => !kzMystNext().ready && kzMystDone('myst-2', [0], 'mob_tanuki') === null), 'つぎは 4まい から');
    await T(() => { S.owned.push('c_owl'); }); ok(await step(4, 'myst-2', 1) === 'c_owl', '4まい：ホーホが いれば ホーホと');
    // モコの ふるさと：なぞが すすむまで ひらかない
    ok(await T(() => { const q = kzCard('c_moko', 'home'), r = kzTripDone(['c_moko', 'mob_pig'], true, 'JP-31', 'JP-25'); return !q.ok && q.need === 9 && q.have === 4 && q.act === 'kzMyst' && r.at.length === 0 && !(S.kizuna.open.c_moko || {}).home; }), 'モコの ふるさとは 9まいまで なぞ（さきに いっても ひらかない）');
    ok(await step(9, 'myst-3', 0) === 'c_owl' && await T(() => { const q = kzCard('c_moko', 'home'); return q.act === 'kzTrip' && kzMystNext().trip; }) && await p.locator('#ov [data-act=kzTrip]').count() === 1, '9まい：モコと とっとりへ りょこう');
    ok(await T(() => { __pc(14); return !kzMystNext().ready; }) && await T(() => { const r = kzTripDone(['c_moko', 'mob_pig'], true, 'JP-31', 'JP-25'); return r.at.join() === 'c_moko' && S.kizuna.open.c_moko.home === 1 && kzMystNext().ready; }), 'とっとりに つくと ふるさとが ひらく → つづきへ');
    ok(await step(14, 'myst-4', 1) === 'mob_robo' && await step(17, 'myst-5', 0) === 'mob_robo', '14まい・17まい：ド・ロボーの はなし');
    ok(await T(() => !kzFin() && !S.owned.includes('a_postbag') && kzPosts() === 0), 'ごほうびは まだ');
    ok(await step(20, 'myst-6', 0) === 'mob_robo' && /モコへ/.test(await p.textContent('#ov .kz-paper')), '20まい：モコへの ふうとう');
    await p.click('#ov [data-act=kzFinGo]'); ok(/あいに いくわ/.test(await p.textContent('#ov')), 'そよからの あたらしい てがみ');
    await p.click('#ov [data-act=kzFinGo]'); ok(/なぞが とけた/.test(await p.textContent('#ov')) && await T(() => S.owned.includes('a_postbag') && S.owned.filter(i => i === 'a_postbag').length === 1), 'ごほうび：ゆうびんやさんの かばん');
    ok(await T(() => !window.__over), 'ふきだしが はみださない');
    ok(await T(() => { __pc(23); const a = kzPosts() === 3; kzMyst(); const n = document.querySelectorAll('#ov .kz-card b i').length; kzMyst(); return a && n === 3 && !document.querySelector('#ov .kz-card b i') && /あと 1/.test(document.querySelector('#ov').textContent) && S.kizuna.myst === 3; }), 'そよからの えはがき：1まい ごとに・NEW は 1かい');
    ok(await T(() => { __pc(26); S.kizuna.open.c_moko.dream = 1; const all = kzPieces() === 26 && kzPosts() === 6; kzMyst(); return all && /おかえり、おばあちゃん/.test(document.querySelector('#ov').textContent) && kzMystNext() === null; }), '26まい：そよが かえって くる');
    ok(await T(() => { const m = merge(JSON.parse(JSON.stringify(S))).kizuna; return m.myst === 6 && m.talks['myst-6'].at > 0 && merge({ kizuna: { p: {} } }).kizuna.myst === 0; }), 'ほぞん（まえの データも よめる）');
    // まち
    await T(() => { closePop(); save(); }); await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]');
    ok(await T(() => __town.people.list.filter(q => q.id === 'mob_robo').length === 1 && __town.town.unlockedParts.filter(i => i === 'post_silver').length === 1), 'まち：ド・ロボーが すむ・ぎんいろの ポスト');
    ok(await T(() => { const r = __town.people.list.find(q => q.id === 'mob_robo'); r.x = 21; r.y = 19; r.state = 'idle'; r.wait = 9; for (const q of __town.people.list) if (q !== r) { q.x = 2; q.y = 2; } __town.kzMarks().length = 0; __town.tapView(21.5, 19.4); return /ド・ロボー/.test(document.querySelector('#ov').textContent); }), 'ド・ロボーを タップで おはなし');
    // まちの ハート・管理者モード
    ok(await T(() => { closePop(); delete S.kizuna.talks['myst-6']; const a = __town.kzMarks().some(m => m.t.id === 'myst-6' && m.open), n = Object.keys(S.kizuna.talks).length; __town.kzMarks(); S.settings.admin = true; delete S.kizuna.talks['myst-5']; for (const c of KZ_CHARS) delete S.kizuna.open[c.id].dream; kzTalkOpen('myst-6'); const o = !!kzT; while (kzT) kzT.q[kzT.i].ask ? kzAsk(0) : kzNext(); S.settings.admin = false; return a && o && !kzSeen('myst-6'); }), 'なぞの つづきの ハート・管理者モードで みても きろくしない');
    await T(() => { S.kizuna.tkt = { t: 1, day: '', n: 0 }; save(); }); await p.waitForTimeout(300); await p.goto(B + 'chizu/index.html#kz=c_moko|mob_pig'); await p.waitForSelector('[data-act=czKzGo]'); ok(await p.locator('[data-act=czKzGo][data-arg=JP-31]').count() === 1, 'ちずの へや：モコの ふるさとへ');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('14o. モコの キズナ：ふたりの しゃしん・おそろいの かざり');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); const T = (f, a) => p.evaluate(f, a), txt = () => p.textContent('#ov');
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    ok(await T(() => { S.settings.sound = false; kzRec('c_moko', 'mob_pig').n = 60; kzPair('c_moko|mob_pig'); return /ふたりの しゃしんと おそろい.*あと 40/.test(document.querySelector('#ov').textContent) && !document.querySelector('#ov [data-act=kzStudio]'); }), 'まだ：こころの とも まで あと いくつ');
    ok(await T(() => { kzStudio('c_moko|mob_pig'); return !kzS && !document.querySelector('[data-act=kzShot]'); }), 'たりない うちは とれない');
    await T(() => kzPhotosPop(0)); ok(/あと 40/.test(await txt()) && await p.locator('#ov .kz-go[data-arg="c_moko|mob_pig"]').count() === 1, 'アルバム：いちばん ちかい くみ・いく');
    // 100に なった けっかから しゃしんやさんへ
    await T(() => { kzRec('c_moko', 'mob_pig').n = 97; kzResult(kizAdd('c_moko', 'mob_pig', 'hw')); }); ok(/こころの ともに なったよ/.test(await txt()), 'こころの ともに なった');
    await p.click('#ov [data-act=kzStudio]'); await p.click('#ov [data-arg="pin|rainbow"]'); await p.click('#ov [data-arg="bg|sea"]');
    ok(await T(() => kzS.pin === 'rainbow' && kzS.bg === 'sea' && Object.keys(S.kizuna.pics).length === 0 && document.querySelectorAll('#ov .kz-opt button.on').length === 2), 'かざりと ばしょを えらぶ（とるまで きろくしない）');
    await p.click('#ov [data-act=kzShot]');
    ok(await T(() => { const P = S.kizuna.pics['c_moko|mob_pig']; return P.pin === 'rainbow' && P.bg === 'sea' && P.eq.c_moko.outfit === S.equip.outfit && pinOf(S.equip) === 'rainbow' && pinOf(kzEq('mob_pig')) === 'rainbow' && charSVG(S.equip).includes(pinArt('rainbow')) && pinOf({ char: 'c_bear' }) === ''; }), 'パシャ：しゃしんが のこり、ふたりとも おそろいを つける');
    ok(await T(() => { const a = S.equip.acc; S.equip.acc = 'a_bag'; const s = charSVG(S.equip); S.equip.acc = a; return s.includes(ACC.a_bag) && s.includes(pinArt('rainbow')); }), 'きせかえの こものと いっしょに つけられる');
    await p.click('#ov [data-act=kzPhotos]'); await p.click('#ov .kz-shot'); await p.click('#ov [data-act=kzWear]');
    ok(await T(() => pinOf(S.equip) === '' && !kzWorn('c_moko|mob_pig') && !!S.kizuna.pics['c_moko|mob_pig']) && /つける/.test(await txt()), 'はずしても しゃしんは のこる'); await p.click('#ov [data-act=kzWear]');
    ok(await T(() => { S.owned.push('c_owl'); kzRec('c_moko', 'c_owl').n = 100; kzBook(); const b = !!document.querySelector('#ov [data-act=kzStudio][data-arg="c_moko|c_owl"]'); kzStudio('c_owl|c_moko'); kzSet('pin|moon'); kzSet('pin|xx'); kzShot(); return b && pinOf(kzEq('c_owl')) === 'moon' && pinOf(S.equip) === 'moon' && pinOf(kzEq('mob_pig')) === 'rainbow' && Object.keys(S.kizuna.pics).length === 2; }), 'ほかの ともだちとも とれる（まえから 100の くみも ずかんから）');
    ok(await T(() => { kzStudio('c_moko|c_owl'); const a = kzS.pin === 'moon'; kzSet('pin|heart'); kzShot(); return a && Object.keys(S.kizuna.pics).length === 2 && S.kizuna.pics['c_moko|c_owl'].pin === 'heart'; }), 'とりなおし：1くみ 1まい');
    // みた トークも しゃしんに
    ok(await T(() => { const n = kzPhotos().length, ts = KZ_TALKS.slice(0, 7); for (const t of ts) S.kizuna.talks[t.id] = { at: Date.now(), ch: [0] }; S.kizuna.talks['myst-1'] = { at: Date.now(), ch: [0] }; kzPhotosPop(0); const a = document.querySelectorAll('#ov .kz-shot').length; kzPhotosPop(1); return n === 2 && kzPhotos().length === 10 && kzPhotos()[0].best && a === 6 && document.querySelectorAll('#ov .kz-shot').length === 4; }), 'アルバム：トークの しゃしん・ページ');
    await T(() => kzPhotoPop(KZ_TALKS[0].id)); await p.click('#ov [data-act=kzTalk]'); ok(await T(() => !!kzT && kzT.t.id === KZ_TALKS[0].id), 'しゃしんから トークを もういちど');
    // かざりの え・もじ・はみだし
    ok(await T(() => { let r = true; for (const f of [() => kzStudio('c_moko|mob_pig'), () => kzPhotosPop(0), () => kzPhotoPop('c_moko|mob_pig'), () => kzPair('c_moko|mob_pig'), () => kzBook()]) { f(); const e = document.querySelector('#ov .pop'); if (e.scrollWidth > e.clientWidth + 1 || /[\u4e00-\u9fff]/.test(e.textContent) || /undefined|NaN/.test(e.innerHTML)) r = false; } return r && Object.keys(PINS).length === 8 && Object.keys(PINS).every(i => pinArt(i).length > 60); }), 'かざり 8しゅるい・よこに はみださない・かんじなし');
    ok(await T(() => { const m = merge(JSON.parse(JSON.stringify(S))).kizuna, o = merge({ kizuna: { p: { 'c_moko|mob_pig': { n: 100 } }, pics: { x: 1 }, wear: { c_moko: 3 } } }).kizuna; return m.pics['c_moko|mob_pig'].bg === 'sea' && m.wear.c_owl === 'c_moko|c_owl' && o.p['c_moko|mob_pig'].n === 100 && !Object.keys(o.pics).length && !Object.keys(o.wear).length; }), 'ほぞん（まえの データ・こわれた データも よめる）');
    ok(await T(() => { S.settings.admin = true; kzStudio('mob_pig|mob_frog'); const s = !!kzS; kzShot(); S.settings.admin = false; return s && !S.kizuna.pics['mob_frog|mob_pig'] && !S.kizuna.wear.mob_frog && /きろくは しません/.test(document.querySelector('#ov').textContent); }), '管理者モードの おためしは きろくしない');
    await T(() => { closePop(); save(); });
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(300); ok(await T(() => charSVG(S.equip).includes(pinArt('heart'))), 'ほかの へやでも つけて いる');
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]'); ok(await T(() => { kzPhotosPop(0); return document.querySelectorAll('#ov .kz-shot').length === 6; }), 'まちでも アルバム');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('14c. まちの ぼくじょう（ペットが くらす・なでる・おへやに つれていく・うし ひつじ にわとり・こうかん）');
  {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 500; S.pet.started = true; S.pet.stock = 3; S.pet.eggs = []; S.pet.pets = [{ id: 'pa', kind: 'cat', name: 'ミケ', food: 0, form: null, born: 1, bornDay: '' }, { id: 'pb', kind: 'bird', name: 'ピヨ', food: 12, form: null, born: 2, bornDay: '' }]; save(); });
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]');
    const T = f => p.evaluate(f);
    await T(() => { closePop(); __town.buy('ranch'); closePop(); });
    ok(await T(() => S.points === 200 && __town.town.unlockedParts.includes('ranch')), 'ぼくじょうを ⭐300で かう');
    const placed = await T(() => { const T = __town; T.setMode('build'); for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) { T.chooseTool({ kind: 'part', id: 'ranch', r: 0 }); T.tapBuild(x, y); if (T.ui.pending && T.ui.pending.ok) { T.placePending(); return T.town.objects.filter(o => o.type === 'ranch').length; } } return 0; });
    ok(placed === 1, 'ぼくじょうを おける');
    const two = await T(() => { const T = __town; for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) { T.chooseTool({ kind: 'part', id: 'ranch', r: 0 }); T.tapBuild(x, y); if (T.ui.pending && T.ui.pending.ok) { T.placePending(); T.ui.pending = null; return T.town.objects.filter(o => o.type === 'ranch').length; } } return -1; });
    ok(two === 1, 'ぼくじょうは 1つ だけ');
    await T(() => { const o = __town.town.objects.find(o => o.type === 'ranch'); __town.setMode('view'); __town.cam.x = o.x + 3; __town.cam.y = o.y + 2.5; });
    await p.waitForTimeout(1200);
    const pos = await T(() => { const o = __town.town.objects.find(o => o.type === 'ranch'); return { o, sp: __town.ranchPets() }; });
    ok(pos.sp.length === 2 && pos.sp.every(r => r.x > pos.o.x && r.x < pos.o.x + 6 && r.y > pos.o.y && r.y < pos.o.y + 5), 'ペットが さくの なかに いる');
    await T(() => __town.tapView(__town.town.objects.find(o => o.type === 'ranch').x + 1, __town.town.objects.find(o => o.type === 'ranch').y + .5));
    ok(/ミケ/.test(await p.textContent('#ov')) && /ピヨ/.test(await p.textContent('#ov')), 'こやを タップで ペットの いちらん');
    const a = pos.sp.find(r => r.id === 'pa'); await p.evaluate(a => __town.tapView(a.x, a.y - .4), a);
    ok(/ミケ/.test(await p.textContent('#ov')) && await p.isVisible('#ov [data-act=petPat]'), 'ペットを タップで カード');
    await p.click('#ov [data-act=petPat]'); await p.waitForTimeout(200);
    ok(await T(() => S.pet.love.pa.n === 1) && await p.isDisabled('#ov [data-act=petPat]'), 'なでると なかよし＋1（1日1かい）');
    await T(() => { S.pet.love.pa = { n: 4, d: '' }; petPat('pa'); });
    ok(await T(() => S.pet.love.pa.n === 5) && /リボン/.test(await p.textContent('#ov')), 'なかよし 5で リボン');
    await T(() => petOpen('pa')); await p.click('#ov [data-act=petFeed]'); await p.waitForTimeout(200);
    ok(await T(() => S.pet.stock === 2 && S.pet.pets[0].food === 1), 'まちでも ごはんを あげられる');
    await T(() => petOpen('pa')); await p.click('#ov [data-act=petHome]');
    ok(await T(() => S.pet.home === 'pa'), 'おへやに つれていく ペットを えらぶ');
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    ok(await T(() => [...document.querySelectorAll('.pet-in[data-act=petOpen]')].map(e => e.dataset.arg).join()) === 'pa', 'おへやには えらんだ ペットだけ');
    ok(await T(() => S.pet.ranchEgg && S.pet.eggs.some(e => ['cow', 'sheep', 'hen'].includes(e.kind))), 'ぼくじょうを おくと ぼくじょうの たまごが とどく');
    // 第2段階：うし・ひつじ・にわとり・とれた もの・こうかん
    await T(() => { closePop(); S.pet.pets.push({ id: 'pc', kind: 'cow', name: 'モー', food: 30, form: 'sansu', born: 3, bornDay: '' }, { id: 'ph', kind: 'hen', name: 'コケ', food: 5, form: null, born: 4, bornDay: '' }); S.pet.day = { d: todayStr(), earned: 1 }; save(); petOpen('pc'); });
    ok(/cow/.test(await p.textContent('#ov')) && await p.isVisible('#ov [data-act=petCollect]'), 'うしの カード（cow 🔊・ミルクを とる）');
    await p.click('#ov [data-act=petCollect]');
    ok(await T(() => S.pet.goods.milk === 1 && S.pet.got.pc === todayStr()) && /milk/.test(await p.textContent('#ov')), 'ミルク（milk）が とれる');
    await T(() => petOpen('pc')); ok(!(await p.isVisible('#ov [data-act=petCollect]')) && /あした/.test(await p.textContent('#ov')), 'とれるのは 1日 1かい');
    await T(() => petOpen('ph')); ok(!(await p.isVisible('#ov [data-act=petCollect]')) && /おとなに なると/.test(await p.textContent('#ov')), 'こどもの うちは とれない');
    await T(() => { S.pet.goods = { milk: 4, wool: 0, egg: 4 }; save(); });
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]');
    await T(() => { closePop(); const o = __town.town.objects.find(o => o.type === 'ranch'); __town.setMode('view'); __town.tapView(o.x + 1, o.y + .5); });
    await p.click('#ov [data-act=tranch][data-arg=trade]');
    ok(await p.isDisabled('#ov [data-act=rtrade][data-arg=u_sheepcush]') && !(await p.isDisabled('#ov [data-act=rtrade][data-arg=haystack]')), 'こうかん：たりない ものは えらべない');
    await p.click('#ov [data-act=rtrade][data-arg=haystack]');
    ok(await T(() => S.pet.goods.milk === 2 && __town.town.unlockedParts.includes('haystack')), 'ミルクで まちの かざり（わらの やま）');
    await p.click('#ov [data-act=tranch][data-arg=trade]'); await p.click('#ov [data-act=rtrade][data-arg=u_egglamp]');
    ok(await T(() => S.pet.goods.egg === 0 && S.owned.includes('u_egglamp') && S.furn.includes('u_egglamp')), 'たまごで おへやの かぐ（たまごの ランプ）');
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    ok(await T(() => document.querySelector('.room svg') ? /M76 30 C90 30/.test(document.querySelector('.room svg').innerHTML) : /M76 30 C90 30/.test(roomSVG(S))), 'おへやに たまごの ランプが でる');
    // そとに でるのは 5ひき まで（のこりは こや）
    await T(() => { closePop(); S.pet.pets = [...Array(9)].map((_, i) => ({ id: 'q' + i, kind: ['cat', 'cow', 'bird'][i % 3], name: 'ペ' + i, food: 30, form: null, born: i, bornDay: '' })); S.pet.out = null; S.pet.home = null; save(); });
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(300);
    const out = () => T(() => __town.ranchPets().map(r => r.id).sort().join());
    await T(() => { closePop(); ACT.tranch(); }); ok(await out() === 'q4,q5,q6,q7,q8' && /5\/5/.test(await p.textContent('#ov')) && /おやすみ 4ひき/.test(await p.textContent('#ov')), 'ぼくじょう：そとは 5ひき・のこりは こや ' + await out());
    await p.click('#ov [data-act=rout][data-arg=q0]'); ok(await T(() => S.pet.out === null) && /いっぱいだよ/.test(await p.textContent('#ov')), 'いっぱいの ときは おしえる');
    await p.click('#ov [data-act=rout][data-arg=q4]'); await p.click('#ov [data-act=rout][data-arg=q0]'); await p.waitForTimeout(300);
    ok(await out() === 'q0,q5,q6,q7,q8' && await T(() => S.pet.pets.length === 9), 'いれかえられる（ペットは へらない） ' + await out());
    await p.click('#ov [data-act=petOpen][data-arg=q4]'); ok(await p.isVisible('#ov [data-act=petPat]'), 'こやの ペットも なでられる');
    await p.reload(); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(300); ok(await out() === 'q0,q5,q6,q7,q8', 'えらんだ ペットを おぼえている');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('14d. おえかき（スタンプ・ペン・ぬる → おえかきの たまご → ペット）');
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => { closePop(); go('study'); return !!document.querySelector('a.study[href="oekaki/index.html"]'); }), 'おべんきょうに おえかきの カード');
    await p.evaluate(() => { S.pet.started = true; S.pet.eggs = []; S.pet.pets = []; save(); });
    await p.goto(B + 'oekaki/index.html'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(300);
    const box = await p.locator('#cv').boundingBox(), P = (x, y) => [box.x + x * box.width / 512, box.y + y * box.height / 512];
    await p.click('[data-tool=stamp]'); await p.click('[data-st=b_round]'); await p.mouse.click(...P(256, 290));
    await p.click('[data-sc=eye]'); await p.click('[data-st=e_round]'); await p.mouse.click(...P(256, 260));
    ok(await p.evaluate(() => __oe.st.ops.filter(o => o.t === 'stamp').length === 2), 'スタンプを かさねて おける');
    await p.click('[data-se=big]'); await p.click('[data-se=flip]');
    ok(await p.evaluate(() => { const o = __oe.st.ops[1]; return o.s > 150 && o.f; }), 'スタンプを おおきく・はんてん');
    ok(await p.isVisible('[data-se=apart]'), 'め は「はなす／よせる」が でる');
    await p.click('[data-se=apart]'); await p.click('[data-se=apart]'); await p.click('[data-se=near]');
    ok(await p.evaluate(() => __oe.st.ops[1].g === 4), 'め の あいだを はなす・よせる');
    await p.click('[data-se=ok]'); ok(await p.isHidden('#sedit'), 'きまり');
    await p.click('[data-tool=pen][data-w="14"]'); await p.mouse.move(...P(120, 460)); await p.mouse.down(); for (let i = 0; i < 10; i++) await p.mouse.move(...P(120 + i * 25, 460)); await p.mouse.up();
    await p.click('[data-tool=fill]'); await p.click('[data-c="#ffd34f"]'); await p.mouse.click(...P(256, 380));
    ok(await p.evaluate(() => __oe.st.ops.map(o => o.t).join()) === 'stamp,stamp,pen,fill', 'ペン・ぬる');
    await p.click('#undoBtn'); ok(await p.evaluate(() => __oe.st.ops.length) === 3, 'ひとつ もどす');
    await p.waitForTimeout(1600); await p.reload(); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => __oe.st.ops.length === 1 && __oe.st.ops[0].t === 'base'), 'とちゅうの えが のこる');
    await p.click('#doneBtn'); await p.fill('#oeName', 'まるこ'); await p.click('[data-act=oeSize][data-arg=s]'); await p.click('[data-act=oeMake]');
    await p.waitForFunction(() => S.pet.eggs.length === 1);
    const egg = await p.evaluate(() => S.pet.eggs[0]);
    ok(egg.kind === 'draw' && egg.size === 's' && egg.name === 'まるこ' && await p.evaluate(async id => !!(await petArtGet()).arts[id], egg.art), 'おえかきの たまご（え は IndexedDB）');
    await p.click('#ov [data-act=close]'); await p.click('#galBtn'); await p.waitForTimeout(300);
    ok(/たまご/.test(await p.textContent('#ov')) && await p.locator('#ov .ogal img').count() === 1, 'えの いちらん');
    await p.evaluate(() => { S.pet.eggs[0].warm = 3; save(); });
    await p.goto(B + 'index.html'); await p.waitForTimeout(600);
    await p.evaluate(() => { closePop(); petHatch(); }); await p.click('[data-act=petHatchGo]');
    ok(await p.inputValue('#petName') === 'まるこ', 'かえると つけた なまえ');
    await p.click('[data-act=petNameOk]');
    const pt = await p.evaluate(() => S.pet.pets[0]);
    ok(pt.kind === 'draw' && pt.size === 's' && pt.art === egg.art, 'おえかきの こ が うまれる');
    ok(await p.evaluate(() => /<image href="data:image\/png/.test(document.querySelector('#petBig').innerHTML)), 'カードに じぶんの え');
    await p.click('[data-act=petSize][data-arg$="|l"]'); ok(await p.evaluate(() => S.pet.pets[0].size) === 'l', 'おおきさを かえられる');
    await p.evaluate(() => { closePop(); render(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => /<image href="data:image\/png/.test(document.querySelector('.pet-in').innerHTML)), 'おへやに でる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('14e. ちずの へや（にほん・せかい の クイズ・⭐・学習きろく・おうちの カード）');
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => { closePop(); go('study'); return !!document.querySelector('a.study[href="chizu/index.html"]'); }), 'おべんきょうに ちずの へやの カード');
    const pts0 = await p.evaluate(() => S.points);
    await p.goto(B + 'chizu/index.html'); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.locator('#map path.land').count() === 47, 'にほんちず：47 の けん');
    ok(await p.evaluate(() => PREFS.length === 47 && JP_GOODS.every(g => PREF[g.at] && ART[g.art]) && COUNTRIES.every(c => FLAG[c.id] && ART[c.art])), 'データ：めいぶつの え');
    await p.click('[data-act=czStart][data-arg=g2]'); await p.waitForTimeout(200);
    const q = await p.evaluate(() => ({ id: __cz.st.q.id, w: __cz.st.q.choices.find(c => c !== __cz.st.q.id) }));
    await p.click(`.choices [data-arg="${q.w}"]`); ok(await p.isDisabled(`.choices [data-arg="${q.w}"]`), 'まちがえた こたえは おせなくなる');
    await p.click(`.choices [data-arg="${q.id}"]`); ok(await p.evaluate(() => __cz.st.q.done && !__cz.P.jp[__cz.st.q.id]), 'まちがえた あとの せいかいでは ぬらない');
    await p.click('[data-act=czNext]'); await p.waitForTimeout(200);
    const f = await p.evaluate(() => __cz.st.q);
    ok(f.t === 'find' && !(await p.isVisible('.choices')), '2もんめは ちずを タップ');
    await p.locator(`#map path[data-id="${f.id}"]`).dispatchEvent('click');
    ok(await p.evaluate(id => __cz.P.jp[id] === 1 && JSON.parse(localStorage.getItem('moko-chizu-v1')).jp[id] === 1, f.id), 'タップで せいかい → ぬって ほぞん');
    for (let i = 0; i < 10 && await p.evaluate(() => !!__cz.st.quiz); i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
    ok(await p.isVisible('.res'), 'けっか');
    ok(await p.evaluate(p0 => S.points === p0 + 6 && JSON.parse(localStorage.getItem('moko-math-v1')).points === p0 + 6, pts0), '⭐：いっかいで せいかいした 6もん ぶん（おうちの points）');
    ok(await p.evaluate(async () => { await LH.flushed(); const a = await LH.getAttempts({ subject: 'shakai' }); return a.length === 8 && a.every(x => x.topic === 'jp-pref') && a.filter(x => !x.isCorrect).length === 1; }), '学習きろく：subject shakai（まちがいも）');
    ok(await p.evaluate(() => new Promise(ok => { const q = indexedDB.open('moko-chizu', 1); q.onsuccess = () => { const r = q.result.transaction('kv').objectStore('kv').get('moko-chizu-v1'); r.onsuccess = () => ok(!!(r.result && r.result.plays === 1)); }; q.onerror = () => ok(false); })), 'IndexedDB にも ほぞん');
    await p.click('[data-act=czMenu]');
    for (const k of ['region', 'goods', 'all']) {
      await p.click(`[data-act=czStart][data-arg=${k}]`); await p.waitForTimeout(100);
      ok(await p.evaluate(() => !!__cz.st.q && document.querySelectorAll('.choices button').length === 3), `${k} が はじまる`);
      for (let i = 0; i < 12 && await p.evaluate(() => !!__cz.st.quiz); i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
      await p.click('[data-act=czMenu]');
    }
    ok(await p.evaluate(() => +document.querySelector('[data-arg=g2] small').textContent.split('/')[0].replace(/\D/g, '')) >= 6, 'メニューに ぬった かず');
    // にほんの けんを まなぶ（ステップ・きんきから）
    await p.click('[data-act=czLearn]'); await p.waitForTimeout(100);
    ok(await p.locator('.stp').count() === 10 && /きんき/.test(await p.textContent('.stp[data-arg="0"]')) && await p.isDisabled('.stp[data-arg="1"]'), 'けんの ステップ 10（きんき から）');
    ok(await p.evaluate(() => JSTEPS.flatMap(x => x.ids).length === 47 && new Set(JSTEPS.flatMap(x => x.ids)).size === 47 && JSTEPS[0].ids.includes('JP-25')), '47けん ぜんぶ・さいしょは しが');
    await p.click('.stp[data-arg="0"]'); await p.click('[data-act=czMeet]'); await p.waitForTimeout(100);
    ok(/しがけん/.test(await p.textContent('.info.meet')) && await p.locator('.info.meet .goods svg').count() >= 2, 'であう：けんの かたち・なまえ・めいぶつ');
    for (let k = 0; k < 4; k++) await p.click('.next');
    for (let k = 0; k < 8 && await p.evaluate(() => !!__cz.st.quiz); k++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
    await p.click('[data-act=czStep]'); await p.click('[data-act=czStart][data-arg="L:0"]'); await p.waitForTimeout(100);
    { const v0 = await p.evaluate(() => __cz.st.view[3]); await p.click('#zoomBtns [data-z=in]'); ok(await p.evaluate(() => __cz.st.view[3]) < v0, 'もんだいの とちゅうでも かくだい できる'); }
    ok(await p.evaluate(() => __cz.st.quiz.qs.every(q => q.choices.includes(q.id) && (!q.items || Object.keys(q.items).length === q.choices.length))), 'けんの れんしゅう：めいぶつを えらぶ もんだいも');
    await p.click('[data-act=czQuit]'); await p.click('[data-act=czStart][data-arg="T:0"]');
    for (let k = 0; k < 12 && await p.evaluate(() => !!__cz.st.quiz); k++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
    ok(await p.evaluate(() => __cz.P.steps.j1 && __cz.P.steps.j1.passed && __cz.P.stamps.includes('j1')), 'けんの テスト ごうかく → スタンプ');
    await p.click('.pop [data-act=czLearn]'); await p.click('[data-act=czMenu]');
    await p.click('[data-act=czLook][data-arg=all]'); await p.waitForTimeout(100);
    await p.waitForTimeout(600);   // ちずの うごきが とまって から
    const nJ = await p.evaluate(() => { const b = [...document.querySelectorAll('#labels text')].map(t => t.getBoundingClientRect()); return { n: b.length, hit: b.some((x, i) => b.some((y, j) => j > i && x.left + 3 < y.right && y.left + 3 < x.right && x.top + x.height * .3 < y.bottom && y.top + y.height * .3 < x.bottom)) }; });
    ok(nJ.n >= 15 && !nJ.hit, `ちずを みる：けんの なまえ（クイズ なしで・かさならない） ${nJ.n}`);
    { await p.waitForTimeout(600); const w0 = await p.evaluate(() => __cz.st.view[3]); await p.click('#zoomBtns [data-z=in]'); const w1 = await p.evaluate(() => __cz.st.view[3]);
      const bx = await p.locator('#map').boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.wheel(0, -200); await p.waitForTimeout(100);
      const w2 = await p.evaluate(() => __cz.st.view[3]);
      ok(w1 < w0 * .8 && w2 < w1 && await p.locator('#labels text').count() > nJ.n, 'ちずを みる：＋ボタン・ホイールで かくだい（なまえが ふえる）'); }
    { const miss = []; for (const g of ['g1', 'g2', 'g3', 'g5', 'g6', 'g4']) { await p.click(`[data-act=czLook][data-arg=${g}]`); miss.push(...await p.evaluate(g => { const l = new Set([...document.querySelectorAll('#labels text')].map(t => t.dataset.id)); return JP_GROUPS.find(x => x.id === g).prefs.filter(i => !l.has(i)); }, g)); }
      ok(!miss.length, 'ちほうで みると けんの なまえが ぜんぶ でる ' + miss); }
    ok(await p.evaluate(() => [...document.querySelectorAll('#labels text')].some(t => t.textContent === 'おおさかふ')), 'ちほうで おおきく みる');
    ok(await p.evaluate(() => PREFS.every(x => (PREF_INFO[x.id] || []).length && PREF_INFO[x.id].every(a => ART[a[0]]))), 'ぜんぶの けんに めいぶつ・ばしょの え');
    await p.locator('#map path[data-id="JP-34"]').dispatchEvent('click');
    ok(await p.evaluate(() => document.querySelectorAll('.info .goods svg').length >= 4 && /げんばく ドーム/.test(document.querySelector('.info').textContent) && /いつくしま/.test(document.querySelector('.info').textContent)), 'けんを タップ → めいぶつ・ゆうめいな ばしょ');
    ok(await p.evaluate(() => { const n = new Set([...Object.values(PREF_INFO).flat().map(a => a[1]), ...COUNTRIES.map(c => c.good), ...Object.values(WORLD_INFO).flat().map(a => a[1])]); return [...n].every(x => DESC[x]); }), 'ぜんぶの え に みじかい せつめい');
    await p.click('.info .itm >> nth=0'); ok(await p.isVisible('.idesc'), 'カードの え を タップ → せつめい');
    await p.click('[data-act=czInfo]'); ok(await p.isVisible('.info .itm'), 'もどる → けんの カード');
    await p.evaluate(() => closePop()); await p.click('[data-act=czQuit]');
    await p.click('[data-world=w]'); await p.waitForTimeout(200);
    ok(await p.locator('#map path.land').count() > 150, 'せかいちず');
    for (const k of ['cont', 'flag', 'wgoods', 'country']) {
      await p.click(`[data-act=czStart][data-arg=${k}]`); await p.waitForTimeout(100);
      for (let i = 0; i < 12 && await p.evaluate(() => !!__cz.st.quiz); i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
      await p.click('[data-act=czMenu]');
    }
    ok(await p.evaluate(() => Object.keys(__cz.P.w).length >= 10), 'せかい：こっき・めいぶつ・くにで ぬる');
    await p.locator('#map path[data-id="FRA"]').dispatchEvent('click'); ok(await p.isVisible('.info .flag'), 'くにを タップ → こっきと めいぶつ');
    await p.evaluate(() => closePop());
    await p.click('[data-act=czLook][data-arg=all]'); await p.waitForTimeout(600);
    const nFull = await p.locator('#labels text').count();
    await p.click('[data-act=czLook][data-arg=eu]'); await p.waitForTimeout(600);
    const nEu = await p.locator('#labels text').count(); await p.click('#zoomBtns [data-z=in]'); const nEu2 = await p.locator('#labels text').count();
    ok(nFull > 3 && nEu > nFull && nEu2 >= nEu && await p.evaluate(() => [...document.querySelectorAll('#labels text')].some(t => t.textContent === 'ドイツ')), `せかいの ちずを みる：かくだいすると くにの なまえが ふえる（${nFull}→${nEu}→${nEu2}）`);
    ok(await p.evaluate(() => Object.values(WORLD_INFO).flat().every(a => ART[a[0]]) && Object.keys(WORLD_INFO).length >= 50), 'ゆうめいな ものの え（50かこく いじょう）');
    { const few = await p.evaluate(() => { const C = new Set(COUNTRIES.map(c => c.id)); return [...MAP_WORLD.list, ...MAP_EXTRA].filter(o => WORLD_NAME[o.id] && new Set([...(WORLD_INFO[o.id] || []), ...(C.has(o.id) ? [COUNTRIES.find(c => c.id === o.id)].map(c => [c.art, c.good]) : [])].map(a => a[1])).size < 2).map(o => o.id); });
      ok(!few.length, 'なまえの でる くには ぜんぶ ゆうめいな もの 2つ いじょう' + few.join()); }
    ok(await p.evaluate(() => [...MAP_WORLD.list, ...MAP_EXTRA].every(o => !WORLD_CONT2[o.id] || WORLD_CONT2[o.id] === o.c)), 'たした くにの たいりくが ちずと おなじ');
    ok(await p.evaluate(() => { const it = id => [...COUNTRIES.filter(c => c.id === id).map(c => [c.art, c.good]), ...(WORLD_INFO[id] || [])]; for (let n = 0; n < 40; n++) for (const lv of [1, 2]) for (const q of __cz.makeCTW('wgoods', lv)) for (const k of q.choices) if (k !== q.id && it(k).some(a => it(q.id).some(b => a[1] === b[1] || a[0] === b[0]))) return false; return true; }), 'めいぶつテスト：おなじ ものが ある くにを いっしょに ださない');
    // かんたん（おもな 23かこく）／むずかしい（せかい ぜんぶ）
    await p.click('[data-act=czQuit]'); ok(await p.evaluate(() => { const C = new Set(COUNTRIES.map(c => c.id)); for (let n = 0; n < 20; n++) for (const k of ['country', 'wgoods', 'wall', 'flag']) if (!__cz.makeQuiz(k).qs.every(q => C.has(q.id) && q.choices.every(x => C.has(x)))) return false; return true; }), 'かんたん：おもな 23かこく だけ');
    await p.click('[data-act=czWlv][data-arg=hard]');
    { const r = await p.evaluate(() => { const C = new Set(COUNTRIES.map(c => c.id)), seen = new Set(), fl = new Set(); let bad = 0; for (let n = 0; n < 80; n++) for (const k of ['country', 'wgoods', 'wall', 'flag']) for (const q of __cz.makeQuiz(k).qs) { if (q.t === 'wgood') seen.add(q.id); if (new Set(q.choices).size !== 3 || !q.choices.includes(q.id) || q.choices.includes('ATA') || (q.t === 'flag' && (fl.add(q.id), !q.choices.every(x => FLAG[x]) || q.choices.some(x => x !== q.id && flagSim(x, q.id)))) || ((q.t === 'name' || q.t === 'find') && !__cz.feat.w[q.id]) || (q.t === 'wgood' && (!ART[q.good.art] || q.choices.some(x => x !== q.id && __cz.sameItem(x, q.id))))) bad++; } return { bad, n: seen.size, f: fl.size, no: Object.keys(WORLD_NAME).filter(i => WORLD_NAME[i] && i !== 'ATA' && !FLAG[i]).join(), all: __cz.hardIds().length }; });
      ok(!r.bad && r.all >= 200 && r.n > 150, `むずかしい：せかいの くに ぜんぶ から（${r.n} / ${r.all}）`);
      ok(!r.no && r.f > 150, `むずかしい：こっきも ぜんぶの くに から（${r.f}）${r.no}`); }
    for (const k of ['country', 'flag', 'wgoods', 'wall']) { await p.click(`[data-act=czStart][data-arg=${k}]`); for (let i = 0; i < 12 && await p.evaluate(() => !!__cz.st.quiz); i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); } await p.click('[data-act=czMenu]'); }
    ok(await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('moko-chizu-v1')); return v.wlv === 'hard' && Object.keys(v.w).some(id => !COUNTRIES.some(c => c.id === id)); }), 'むずかしい：さいごまで とける・えらんだ ことを おぼえて いる');
    await p.click('[data-act=czWlv][data-arg=easy]'); await p.click('[data-act=czLook][data-arg=all]'); await p.waitForTimeout(300);
    // ちきゅうぎ：きりかえ → まわす → くにを タップ → ひらいた ちず に もどる
    await p.click('[data-act=czGlobe]'); await p.waitForTimeout(800);
    { const g0 = await p.evaluate(() => ({ on: __cz.globe.on, vis: !document.getElementById('globe').hidden, lam: __cz.globe.state.lam }));
      const r = await p.evaluate(() => { const b = document.getElementById('globe').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(r.x - k * 12, r.y); await p.mouse.up(); await p.waitForTimeout(300);
      const lam1 = await p.evaluate(() => __cz.globe.state.lam);
      await p.evaluate(() => __cz.globe.focus(10, 51, 2)); await p.waitForTimeout(800); await p.mouse.click(r.x, r.y); await p.waitForTimeout(300);
      const nm = await p.evaluate(() => (document.querySelector('#ov:not(.hide) .nm') || {}).textContent || ''); await p.evaluate(() => closePop());
      ok(g0.on && g0.vis && lam1 !== g0.lam && nm === 'ドイツ', 'ちきゅうぎ：ゆびで まわる・くにを タップ で なまえ（ドイツ） ' + JSON.stringify({ g0, lam1, nm })); }
    { // つかんだ ばしょ が ゆび に ついて くる・はなすと その むき に すべる・とめて はなすと すべらない
      const res = []; const box = await p.evaluate(() => { const b = document.getElementById('globe').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: Math.min(b.width, b.height) * .44 }; });
      const cx = box.x + box.w / 2, cy = box.y + box.h / 2, st = () => p.evaluate(() => [__cz.globe.state.lam, __cz.globe.state.phi]);
      for (const [la, z, fx, fy, tx, ty] of [[0, 1, -.3, 0, .4, 0], [45, 1, .2, .3, -.4, .1], [-50, 1, .1, -.4, .5, -.1], [35, 3, -.2, -.2, .5, .4]]) {
        await p.evaluate(([la, z]) => __cz.globe.focus(100, la, z), [la, z]); await p.waitForTimeout(750);
        const x0 = cx + fx * box.r, y0 = cy + fy * box.r, x1 = cx + tx * box.r, y1 = cy + ty * box.r; await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move(x0 + 9, y0); await p.waitForTimeout(40);
        const q = await p.evaluate(([x, y]) => __cz.globe.unproj(x, y), [x0 + 9 - box.x, y0 - box.y]); await p.mouse.move(x1, y1, { steps: 12 }); await p.waitForTimeout(150);
        const e = await p.evaluate(([q]) => __cz.globe.proj(q[0] * 180 / Math.PI, q[1] * 180 / Math.PI), [q]); res.push(Math.round(Math.hypot(e[0] + box.x - x1, e[1] + box.y - y1) * 10) / 10);
        const a = await st(); await p.mouse.up(); await p.waitForTimeout(200); const b = await st(); if (a.join() !== b.join()) res.push('すべった');
      }
      ok(res.length === 4 && res.every(d => d < 2), 'ちきゅうぎ：つかんだ ばしょ が ゆび に ついて くる・とめて はなすと すべらない（ずれ px） ' + res);
      await p.evaluate(() => __cz.globe.focus(100, 0, 1)); await p.waitForTimeout(750); await p.mouse.move(cx - 60, cy - 40); await p.mouse.down(); await p.mouse.move(cx + 40, cy + 30, { steps: 8 }); await p.mouse.up();
      const s = [await st()]; for (let i = 0; i < 3; i++) { await p.waitForTimeout(i ? 900 : 200); s.push(await st()); }
      ok(s[1][0] < s[0][0] && s[1][1] > s[0][1] && s[2][0] <= s[1][0] && Math.abs(s[3][0] - s[2][0]) < .05, 'ちきゅうぎ：はなすと ななめ にも すべって とまる ' + s.map(x => x.map(v => v.toFixed(2))).join(' / ')); }
    { await p.evaluate(() => __cz.globe.focus(20, -75, 1)); await p.waitForTimeout(800); const ata = await p.evaluate(() => __cz.globe.state.paths.some(x => x[0].id === 'ATA'));
      await p.evaluate(() => __cz.globe.focus(103.82, 1.35, 9)); await p.waitForTimeout(800);
      const r = await p.evaluate(() => { const b = document.getElementById('globe').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await p.mouse.click(r.x, r.y); await p.waitForTimeout(300); const nm = await p.evaluate(() => (document.querySelector('#ov:not(.hide) .nm') || {}).textContent || ''); await p.evaluate(() => closePop());
      ok(ata && nm === 'シンガポール', 'ちきゅうぎ：なんきょく たいりく と ちいさな くに（シンガポール を タップ）' + JSON.stringify({ ata, nm })); }
    await p.click('[data-act=czGlobe]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !__cz.globe.on && document.getElementById('globe').hidden), 'ひらいた ちず に もどせる');
    await p.evaluate(() => { document.querySelector('#globeBtn').click(); document.querySelector('#side [data-act=czQuit]').click(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !__cz.globe.on && document.getElementById('globe').hidden), 'もどる で ちきゅうぎ も とじる');
    // クイズ も ちきゅうぎ で：「どこ？」は ちきゅうぎ を タップ して こたえる・こたえ の なまえ は ださない
    await p.evaluate(() => { document.querySelector('[data-act=czStart][data-arg=country]').click(); }); await p.waitForTimeout(300);
    { const shown = await p.evaluate(() => !document.getElementById('globeBtn').hidden); if (!(await p.evaluate(() => __cz.globe.on))) await p.click('#globeBtn'); await p.waitForTimeout(600);
      let q = null; for (let i = 0; i < 10; i++) { q = await p.evaluate(() => ({ t: __cz.st.q.t, id: __cz.st.q.id })); if (q.t === 'find') break; await p.evaluate(id => __cz.answer(id), q.id); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('[data-act=czNext]')?.click()); await p.waitForTimeout(300); }
      const r = await p.evaluate(() => { const b = document.getElementById('globe').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await p.evaluate(id => { const o = MAP_WORLD.list.find(x => x.id === id), KW = 2.9, my = l => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * l * Math.PI / 180)); let lon = o.lx / KW - 25; if (lon > 180) lon -= 360; __cz.globe.focus(lon, (Math.atan(Math.exp((my(82) - o.ly * Math.PI / 180 / KW) / 1.25)) - Math.PI / 4) / 0.4 * 180 / Math.PI, 3); }, q.id);
      await p.waitForTimeout(800); await p.mouse.click(r.x, r.y); await p.waitForTimeout(300);
      const res = await p.evaluate(() => ({ on: __cz.globe.on, done: __cz.st.q.done, ok: /せいかい/.test(document.getElementById('side').textContent) }));
      ok(shown && q.t === 'find' && res.on && res.done && res.ok, 'クイズ も ちきゅうぎ で：「どこ？」を ちきゅうぎ の タップ で こたえる ' + JSON.stringify({ shown, q, res })); }
    await p.evaluate(() => document.querySelector('#side [data-act=czQuit]').click()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !__cz.globe.on && !__cz.st.quiz), 'クイズ を やめると ちきゅうぎ も とじる');
    // にほん でも：メニュー の ちず の うえ の ボタン → ちきゅうぎ で けん を みる
    await p.evaluate(() => document.querySelector('#worldTabs [data-world=jp]').click()); await p.waitForTimeout(400);
    { const vis = await p.evaluate(() => !document.getElementById('globeBtn').hidden); await p.click('#globeBtn'); await p.waitForTimeout(700);
      const m = await p.evaluate(() => ({ on: __cz.globe.on, mode: __cz.globe.mode, look: __cz.st.look }));
      await p.evaluate(() => __cz.globe.focus(135.52, 34.62, 12)); await p.waitForTimeout(800);
      const r = await p.evaluate(() => { const b = document.getElementById('globe').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await p.mouse.click(r.x, r.y); await p.waitForTimeout(300); const nm = await p.evaluate(() => (document.querySelector('#ov:not(.hide) .nm') || {}).textContent || ''); await p.evaluate(() => closePop());
      ok(vis && m.on && m.mode === 'jp' && m.look === 'all' && nm === 'おおさかふ', 'にほん も：ちず の うえ の「ちきゅうぎ で みる」→ けん を タップ（おおさかふ） ' + JSON.stringify({ vis, m, nm })); }
    await p.evaluate(() => { document.querySelector('#globeBtn').click(); document.querySelector('#side [data-act=czQuit]').click(); document.querySelector('#worldTabs [data-world=w]').click(); }); await p.waitForTimeout(400);
    await p.evaluate(() => document.querySelector('[data-act=czLook][data-arg=all]').click()); await p.waitForTimeout(300);
    await p.locator('#map path[data-id="NOR"]').dispatchEvent('click');
    ok(await p.evaluate(() => /ノルウェー/.test(document.querySelector('.info').textContent) && /フィヨルド/.test(document.querySelector('.info').textContent) && document.querySelectorAll('.info .goods svg').length === 2), 'くにを タップ → なまえと ゆうめいな もの（クイズに ない くにも）');
    await p.evaluate(() => closePop()); await p.click('[data-act=czQuit]');
    // せかいの くにを まなぶ（ステップ）
    await p.click('[data-act=czLearn]'); await p.waitForTimeout(200);
    ok(await p.locator('.stp').count() === 7 && await p.isDisabled('.stp[data-arg="1"]'), 'ステップ 0〜6（0 だけ ひらいている）');
    await p.click('.stp[data-arg="0"]'); await p.click('[data-act=czMeet]'); await p.waitForTimeout(200);
    ok(/にほん/.test(await p.textContent('.info.meet')) && await p.evaluate(() => __cz.minLv('JPN') === 1), 'であう：こっき・なまえ・ゆうめいな もの（であった レベル）');
    await p.click('.next'); await p.waitForTimeout(100);
    for (let i = 0; i < 5 && await p.evaluate(() => !!__cz.st.quiz); i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
    ok(await p.evaluate(() => ['name', 'place', 'flag'].every(k => __cz.lvOf('JPN', k) === 2)), 'れんしゅう：なまえ・ばしょ・こっき が「できた」');
    await p.click('[data-act=czAgain][data-arg="T:0"]'); await p.waitForTimeout(100);
    for (let i = 0; i < 6 && await p.evaluate(() => !!__cz.st.quiz); i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
    ok(await p.isVisible('.stampin') && await p.evaluate(() => __cz.P.steps.s0.passed && __cz.P.stamps.includes('s0')), 'テスト ごうかく → スタンプ');
    await p.click('.pop [data-act=czStep][data-arg="1"]'); await p.click('[data-act=czStart][data-arg="L:1"]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => __cz.st.quiz.qs.length === 8 && __cz.st.quiz.qs.every(q => q.choices.includes(q.id))), 'ステップ1 の れんしゅう（8もん）');
    await p.click('[data-act=czQuit]'); await p.click('[data-act=czLearn]'); await p.click('[data-act=czMenu]'); await p.click('[data-act=czPass]'); await p.waitForTimeout(100);
    ok(await p.locator('.ccards.pp .cc').count() === 23 && await p.locator('.stamps span:not(.none)').count() === 1, 'パスポート：23かこく・スタンプ 1');
    await p.click('[data-act=czMenu]');
    // 🎲 りょこう すごろく（ひっこし → まちの けしき）
    await p.click('[data-act=czMenu]').catch(() => { }); await p.evaluate(() => __cz.home());
    await p.click('[data-act=czTrip]'); await p.waitForTimeout(100);
    ok(/しがけん/.test(await p.textContent('.homebox')), 'すんでいる ところ：はじめは しが');
    ok(await p.evaluate(() => __cz.destPool().length === 47 - 1 + 23 - 1 && !__cz.destPool().includes('JP-25') && __cz.destPool().includes('BRA')), 'もくてきちの こうほ：ぜんぶの けん・くに（すんでいる ところ・にほん いがい）');
    ok(await p.evaluate(() => { const o = __cz.feat.jp['JP-47'].o, k = __cz.feat.jp['JP-46'].o; return o.ly > k.ly && o.lx < k.lx; }), 'おきなわは かごしまの みなみにし（ほんとうの ばしょ）');
    await p.click('[data-act=czHome]'); await p.locator('#map path[data-id="JP-27"]').dispatchEvent('click');
    ok(await p.evaluate(() => __cz.P.home === 'JP-27') && /おおさかふ/.test(await p.textContent('.homebox')), 'すんでいる ところを えらべる');
    await p.click('[data-act=czHome]'); await p.click('[data-act=czHome][data-arg=w]'); await p.locator('#map path[data-id="ITA"]').dispatchEvent('click');
    ok(await p.evaluate(() => __cz.P.home === 'ITA'), 'くにも えらべる（イタリア）');
    await p.click('[data-act=czHome]'); await p.click('[data-act=czHome][data-arg=jp]'); await p.locator('#map path[data-id="JP-27"]').dispatchEvent('click');
    await p.evaluate(() => ACT.czBoard('move|JP-26')); await p.waitForTimeout(200);
    ok(await p.evaluate(() => __cz.st.trip && __cz.st.trip.N >= 10 && document.querySelectorAll('#board .sq').length === __cz.st.trip.sq.filter((k, i) => i === 0 || i === __cz.st.trip.N || k !== 'ride').length), 'すごろくの マス（10マス いじょう）');
    for (let k = 0; k < 60 && !(await p.isVisible('.pop')); k++) {
      if (await p.evaluate(() => !!__cz.st.quiz)) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); continue; }
      await p.evaluate(() => { const T = __cz.st.trip; if (T) T.roboRest = 9; const b = document.getElementById('rollBtn'); if (T && !T.busy && b && !b.disabled) __cz.roll(); });
      await p.waitForTimeout(400);
    }
    ok(await p.evaluate(() => __cz.P.home === 'JP-26' && __cz.P.souv.includes('JP-26') && __cz.P.trips.win === 1 && !__cz.P.trip) && /ひっこした/.test(await p.textContent('.pop')), 'ド・ロボーより さきに ついた → ひっこし・おみやげ');
    await p.evaluate(() => closePop());
    ok(await p.evaluate(() => { const t = k => (__cz.newBoard('trip', k).tr || {}).kind; return t('JP-47') === 'plane' && t('JP-13') === 'rail' && t('JP-27') === undefined && t('FRA') === 'plane'; }), 'のりもの：とおい → しんかんせん・おきなわ／がいこく → ひこうき・ちかい → なし');
    ok(await p.evaluate(() => { const T = __cz.newBoard('trip', 'JP-13'), T2 = __cz.newBoard('trip', 'JP-02'); return T.tr.ids[0] === 'kyoto' && T.tr.ids.at(-1) === 'tokyo' && T.tr.ids.includes('nagoya') && T.tr.name === 'とうかいどう しんかんせん' && T2.tr.ids.includes('tokyo') && T2.tr.ids.at(-1) === 'shinaomori' && T2.tr.names.includes('とうほく しんかんせん'); }), 'しんかんせんは ほんとうの せんろ（きょうと→なごや→とうきょう、とうきょうで とうほく しんかんせん）');
    ok(await p.evaluate(() => ['KOR', 'PHL', 'FRA'].every(k => { const T = __cz.newBoard('trip', k), A = T.pts[0], B = T.pts[T.N], d = Math.hypot(B[0] - A[0], B[1] - A[1]); return T.pts.every(q => Math.abs((B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0])) / d < Math.max(3, d * .11)); })), 'せかいの すごろく：まっすぐ とぶ（かんこく・フィリピンで ほかの くにを まわらない）');
    await p.evaluate(() => ACT.czBoard('trip|JP-13')); await p.waitForTimeout(200);
    ok(await p.evaluate(() => { const T = __cz.st.trip; return T.tr && T.sq[T.tr.s] === 'station' && T.sq[T.tr.e] === 'arrive' && document.querySelector('.legend').textContent.includes('しんかんせん') && /きょうとえき/.test(document.getElementById('board').textContent); }), 'えき → しんかんせん の みち（えきの なまえ）');
    for (let k = 0; k < 80 && !(await p.isVisible('.pop')); k++) {
      if (await p.evaluate(() => !!__cz.st.quiz)) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); continue; }
      await p.evaluate(() => { const T = __cz.st.trip; if (T) T.roboRest = 9; const b = document.getElementById('rollBtn'); if (T && !T.busy && b && !b.disabled) __cz.roll(); });
      await p.waitForTimeout(400);
    }
    ok(await p.evaluate(() => __cz.st.trip.rides >= 1 && __cz.P.home === 'JP-26' && __cz.P.trips.win === 2), 'しんかんせんに のって りょこう（すむ ところは そのまま）');
    await p.evaluate(() => closePop());
    await p.evaluate(() => ACT.czTrip()); await p.click('[data-act=czRobo][data-arg=easy]');
    ok(await p.evaluate(() => __cz.P.robo === 'easy') && await p.isVisible('.robosel button.on'), 'ド・ロボーの つよさ（やさしい＝1〜4）');
    await p.click('[data-act=czRobo][data-arg=normal]');
    await p.goto(B + 'machi/index.html'); await p.waitForTimeout(800);
    ok(await p.evaluate(() => { const s = __town.scenery(); return s.id === 'JP-26' && s.n >= 3 && s.name === 'きょうとふ'; }), 'まちの そとの けしきが きょうとに なる');
    { const [sx, sy] = await p.evaluate(() => __town.toScreen(20, -2.3)); await p.evaluate(() => __town.tapView(20, -2.3)); }
    ok(await p.isVisible('.hlist') && await p.locator('[data-act=thomeSet][data-arg="JP-01"]').count() === 1, 'まちの かんばん → すむ ところを えらぶ');
    await p.click('[data-act=thome][data-arg=w]'); await p.click('[data-act=thomeSet][data-arg=FRA]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => { const s = __town.scenery(); return s.id === 'FRA' && s.land === 'europe' && JSON.parse(localStorage.getItem('moko-chizu-v1')).home === 'FRA'; }), 'まちから フランスに ひっこし（いしだたみの まちなみ）');
    await p.evaluate(() => __town.tapView(3, -6)); ok(await p.isVisible('.scinfo') && /フランス/.test(await p.textContent('.scinfo')) && await p.isVisible('.scdesc'), 'まちの そとの え を タップ → せつめい（みじかい ぶん つき）');
    await p.evaluate(() => closePop());
    ok(await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('moko-chizu-v1')); const h = v.home; v.home = 'EGY'; localStorage.setItem('moko-chizu-v1', JSON.stringify(v)); const a = __town.scenery().land; v.home = 'JP-47'; localStorage.setItem('moko-chizu-v1', JSON.stringify(v)); const b = __town.scenery().land; v.home = h; localStorage.setItem('moko-chizu-v1', JSON.stringify(v)); return a === 'desert' && b === 'sea' && __town.scenery().land === 'europe'; }), 'まちの そとの とち：さばく・うみ・（もどすと フランスの まちなみ）');
    await p.goto(B + 'chizu/index.html'); await p.waitForSelector('body[data-ready="1"]');
    await p.reload(); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.evaluate(() => Object.keys(__cz.P.jp).length >= 6 && __cz.P.jp[Object.keys(__cz.P.jp)[0]] >= 1), 'ひらきなおしても のこる');
    await p.goto(B + 'parent/index.html'); await p.waitForTimeout(300);
    { await p.waitForFunction(() => /\d+ × \d+/.test((document.getElementById('gq') || {}).textContent || '')); const [x, y] = (await p.textContent('#gq')).match(/\d+/g).map(Number); await p.fill('#gin', String(x * y)); await p.click('#gok'); await p.waitForSelector('#report:not([hidden]) .kpis'); }
    { const t = await p.evaluate(() => [...document.querySelectorAll('.subj')].map(x => x.textContent.replace(/\s+/g, ' ')).join(' | ')); ok(/社会（ちず）/.test(t) && /都道府県の名前と場所/.test(t), '保護者レポートに 社会（ちず） ' + t.slice(0, 80)); }
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('14f. きょうの もくひょう：ちず を たした・ダンジョンと おえかきは ぜんぶ おわってから');
  {
    const ctx = await newCtxRaw({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.settings.admin = false; S.daily = newDaily(todayStr()); save(); });
    ok(await p.evaluate(() => goals().some(g => g.id === 'chizu' && g.href === 'chizu/index.html')), 'きょうの もくひょうに ちず');
    await p.evaluate(() => go('study')); await p.waitForTimeout(100);
    ok(await p.isVisible('a.study.locked[data-act=lockedRoom]') && await p.locator('a.study[href="dungeon/index.html"]').count() === 0 && await p.locator('a.study[href="oekaki/index.html"]').count() === 0, 'もくひょうが まだ：ダンジョン・おえかきの カードに かぎ');
    await p.waitForTimeout(600); await p.evaluate(() => { closePop(); document.querySelector('a.study.locked').click(); }); await p.waitForTimeout(150); ok(await p.isVisible('.pop') && /もくひょう/.test(await p.textContent('.pop')), 'かぎの カード → のこりの もくひょう');
    await p.goto(B + 'dungeon/index.html'); await p.waitForTimeout(1800);
    ok(await p.isVisible('#goalGate') && !(await p.evaluate(() => document.body.dataset.ready)), 'ちょくせつ ひらいても ダンジョンは かぎ');
    await p.goto(B + 'oekaki/index.html'); await p.waitForTimeout(400);
    ok(await p.isVisible('#goalGate'), 'おえかきも かぎ');
    await p.goto(B + 'chizu/index.html'); await p.waitForSelector('body[data-ready="1"]');
    await p.click('[data-act=czStart][data-arg=region]');
    for (let i = 0; i < 8; i++) { await p.evaluate(() => __cz.answer(__cz.st.q.id)); await p.click('[data-act=czNext]'); }
    ok(await p.evaluate(() => dailyOf(S).chizu === 1), 'ちずの もんだいを おわると もくひょうに かぞえる');
    await p.evaluate(() => { const d = dailyOf(S); for (const g of goals()) d[g.key] = Math.max(d[g.key] || 0, g.need); save(); });
    await p.goto(B + 'index.html'); await p.waitForTimeout(400); await p.evaluate(() => { closePop(); go('study'); }); await p.waitForTimeout(100);
    ok(await p.locator('a.study[href="dungeon/index.html"]').count() === 1 && await p.locator('a.study.locked').count() === 0, 'ぜんぶ おわると ひらく');
    await p.goto(B + 'dungeon/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
    ok(!(await p.isVisible('#goalGate')), 'ダンジョンに はいれる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('15. 学習レポート（学習履歴の記録・保護者画面）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
    await ctx.addInitScript(() => { const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, Math.min(t || 0, 40), ...a); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    const tap = async v => { for (const ch of String(v)) await p.click(`.pad [data-act=key][data-arg="${ch}"]`); await p.click('.pad [data-act=answer]'); };
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 0; S.settings.goalPts = 0; S.settings.goalAll = 0; save(); });
    const save0 = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); return JSON.stringify({ owned: d.owned, equip: d.equip, tests: d.tests }); });
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(300);
    await p.click('[data-act=start] >> nth=0');
    const a1 = await p.evaluate(() => quiz.cur.ans), k1 = await p.evaluate(() => quiz.cur.p.join(''));
    await tap(a1); await p.waitForTimeout(200);
    let n = await p.evaluate(async () => { await LH.flushed(); return (await LH.getAttempts()).length; });
    ok(n === 1, '1. 問題を解くと 履歴が 1件');
    const a2 = await p.evaluate(() => quiz.cur.ans); await tap((a2 + 1) % 10 || 1); await tap(a2); await p.waitForTimeout(200);
    const r = await p.evaluate(async () => { await LH.flushed(); const a = await LH.getAttempts(); return { n: a.length, s: LH.summarize(a), last: a.slice(-2).map(x => [x.attemptNumber, x.isCorrect, x.questionInstanceId]) }; });
    ok(r.n === 3 && r.last[0][2] === r.last[1][2] && r.last[0][0] === 1 && r.last[1][0] === 2, '2. 解き直すと 回答が 追加（同じ出題・2回目）');
    ok(r.s.questions === 2 && r.s.firstOk === 1 && r.s.retryOk === 1, '3. 解き直しても 初回正答率は 変わらない（1/2）・解き直し成功 1');
    ok(await p.evaluate(async () => (await LH.getAttempts()).every(a => a.activeMs >= 0 && a.activeMs <= 60000 && a.responseTimeMs >= 0)), '5. 学習時間（表示中のみ・上限つき）');
    // 4. べつの ひに おなじ もんだい → べつの しゅつだい
    const inst = await p.evaluate(async () => { const a = await LH.getAttempts(); return new Set(a.map(x => x.questionInstanceId)).size; });
    await p.click('[data-act=go][data-arg=select]').catch(() => { }); await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(300); await p.click('[data-act=start] >> nth=0');
    await tap(await p.evaluate(() => quiz.cur.ans)); await p.waitForTimeout(200);
    ok(await p.evaluate(async () => { await LH.flushed(); const a = await LH.getAttempts(); return new Set(a.map(x => x.questionInstanceId)).size; }) === inst + 1, '4. 新しく出題されると 新しい出題として記録（同じ問題でも 別の出題ID）');
    // こくご・テスト
    await p.goto(B + 'kokugo/index.html'); await p.waitForTimeout(300); await p.click('[data-act=start] >> nth=0');
    await p.click(`[data-act=pick][data-arg="${await p.evaluate(() => (quiz.cur.choices.indexOf(quiz.cur.ans) + 1) % quiz.cur.choices.length)}"]`);
    await p.waitForTimeout(100); await p.evaluate(async () => LH.flushed());
    // 17. ほぞんに しっぱいしても べんきょうは とまらない
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx2.addInitScript(() => { indexedDB.open = () => { throw new Error('blocked'); }; });
    const p2 = await ctx2.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
    await p2.goto(B + 'sansu/index.html'); await p2.waitForTimeout(300); await p2.click('[data-act=start] >> nth=0');
    const pa = await p2.evaluate(() => S.points); const ans2 = await p2.evaluate(() => quiz.cur.ans);
    for (const ch of String(ans2)) await p2.click(`.pad [data-act=key][data-arg="${ch}"]`); await p2.click('.pad [data-act=answer]');
    ok(await p2.evaluate(() => S.points) > pa && e2.length === 0, '17. 履歴の保存に失敗しても 問題・星は ふつうに うごく');
    await ctx2.close();
    // 保護者画面
    await p.goto(B + 'parent/index.html'); await p.waitForTimeout(400);
    ok(await p.isVisible('#gate') && !await p.isVisible('#report') && !/初回正答率/.test(await p.textContent('body')), '16. 直接URLで ひらいても 保護者確認なしでは 見られない');
    const gate = async () => { await p.waitForFunction(() => /\d+ × \d+/.test((document.getElementById('gq') || {}).textContent || '')); const [x, y] = (await p.textContent('#gq')).match(/\d+/g).map(Number); await p.fill('#gin', String(x * y)); await p.click('#gok'); await p.waitForSelector('#report:not([hidden]) .kpis'); };
    await p.fill('#gin', '1'); await p.click('#gok'); ok(/ちがいます/.test(await p.textContent('#gmsg')), 'まちがえると ひらかない');
    await gate();
    const kp = await p.textContent('.kpis');
    ok(/50%/.test(kp) && /4問/.test(kp) && /2 \/ 4問/.test(kp), '概要：問題数 4・初回正答率 50%（解き直しは 含めない） ' + kp.replace(/\s+/g, ' ').slice(0, 80));
    for (const k of ['today', '30', 'all', '7']) await p.click(`#ptabs [data-p="${k}"]`);
    ok(await p.isVisible('.kpis'), '6. 期間を 切り替えられる');
    const topic = await p.evaluate(() => [...document.querySelectorAll('.subj')].map(x => x.textContent.replace(/\s+/g, ' ')).join(' | '));
    ok(/算数/.test(topic) && /国語/.test(topic) && /0%（1問/.test(topic), '7. 教科別・単元別の 正答率 ' + topic.slice(0, 120));
    ok(await p.locator('#mist .item').count() === 2 && /正解：/.test(await p.textContent('#mist')), '8. まちがえた問題の 内容（問題・こたえ・正解）');
    // 11・12 バックアップ
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#exj')]);
    const file = path.join(require('os').tmpdir(), 'moko-lh-test.json'); await dl.saveAs(file);
    const js = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok(js.format === 'moko-learning-history' && js.attempts.length === 5, '11. JSON に 保存できる（' + js.attempts.length + '件）');
    await p.evaluate(async () => { await LH.clearAll(); });
    await p.setInputFiles('#imf', file); await p.click('.dlg [data-x="1"]'); await p.waitForTimeout(500);
    ok(await p.evaluate(async () => (await LH.getAttempts()).length) === 5, '12. バックアップから 復元できる');
    await p.setInputFiles('#imf', file); ok(/すでにある（同じID）5件/.test(await p.textContent('.dlg')), '同じIDは 重複して 入れない'); await p.click('.dlg [data-x="0"]');
    fs.writeFileSync(file, JSON.stringify({ hello: 1 })); await p.setInputFiles('#imf', file); await p.waitForTimeout(200);
    ok(/ではありません/.test(await p.textContent('#bkmsg')), '不正な ファイルは 拒否');
    // iPad で IndexedDB の つながりが きれても、へやを すぐ でても きろくが きえない（2026-11）
    {
      const pg = await ctx.newPage(); await pg.goto(B + 'sansu/index.html'); await pg.waitForTimeout(500);
      const n0 = await pg.evaluate(async () => (await LH.getAttempts()).length);
      await pg.evaluate(() => { IDBDatabase.prototype.transaction = function () { throw new DOMException('Connection to Indexed Database server lost', 'InvalidStateError'); }; for (let i = 0; i < 6; i++) LH.recordAttempt({ questionInstanceId: 'lost' + i, questionKey: 'sansu:add1:1+' + i, subject: 'sansu', topic: 'add1', isCorrect: true, attemptNumber: 1 }); });
      await pg.goto(B + 'kokugo/index.html'); await pg.waitForTimeout(800);
      ok(await pg.evaluate(async () => (await LH.getAttempts()).length) === n0 + 6 && await pg.evaluate(() => !localStorage.getItem('moko-learning-pending')), 'つながりが きれて すぐ へやを でても きろくが のこる');
      await pg.evaluate(() => { const t = Date.now(); localStorage.setItem('moko-learning-pending', JSON.stringify([1, 2].map(i => ({ store: 'attempts', tries: 4, rec: { id: 'lostold' + i, ts: t, day: LH.dayKey(t), questionInstanceId: 'lostold' + i, questionKey: 'kokugo:k1kaki:x' + i, subject: 'kokugo', topic: 'k1kaki', isCorrect: true, attemptNumber: 1, mode: 'testprac', activeMs: 3000 } })))); });
      await pg.reload(); await pg.waitForTimeout(800);
      ok(await pg.evaluate(async () => (await LH.getAttempts()).length) === n0 + 8 && await pg.evaluate(() => !localStorage.getItem('moko-learning-pending')), 'まえの はんの のこり（localStorage）も ひらいた ときに もどる');
      await pg.evaluate(() => new Promise(ok => { const q = indexedDB.open('moko-learning-history'); q.onsuccess = () => { const t = q.result.transaction('attempts', 'readwrite'), st = t.objectStore('attempts'); st.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (/^lost/.test(c.value.questionInstanceId)) c.delete(); c.continue(); }; t.oncomplete = () => { q.result.close(); ok(); }; }; }));
      await pg.close();
    }
    // 9. さいきどう・10. オフライン
    await p.reload(); await gate();
    ok(/4問/.test(await p.textContent('.kpis')), '9. 再読み込みしても 履歴が 残る');
    ok(await p.evaluate(() => sessionStorage.getItem('moko-parent-ok')) === null, '画面を 離れると 閲覧状態を 終える');
    await p.goto(B + 'index.html'); await p.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready); await p.waitForTimeout(2500);
    await ctx.setOffline(true); await p.goto(B + 'parent/index.html').catch(() => { }); await p.waitForTimeout(500);
    let offOk = false; try { await gate(); offOk = /4問/.test(await p.textContent('.kpis')); } catch (e) { }
    ok(offOk, '10. オフラインでも 履歴を 見られる'); await ctx.setOffline(false);
    // 13・15 きぞんの データ
    await p.goto(B + 'index.html'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); return JSON.stringify({ owned: d.owned, equip: d.equip, tests: d.tests }); }) === save0, '13・15. 星いがいの セーブデータ（持ち物・着せかえ・テスト）は そのまま');
    // 設定画面の 入口
    await p.evaluate(() => { closePop(); gate(); }); const [g1, g2] = (await p.textContent('#ov')).match(/(\d+) × (\d+)/).slice(1).map(Number);
    await p.fill('#gatein', String(g1 * g2)); await p.click('#ov [data-act=gateok]');
    await p.click('a[href="parent/index.html"]'); await p.waitForSelector('#report:not([hidden]) .kpis', { timeout: 5000 }).catch(() => { });
    ok(await p.isVisible('.kpis'), '⚙️設定の「📊 学習レポート」から ひらける（かけ算を 通ったあと）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('16. さんすう：くく・とけい');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(300);
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); delete d.settings.types.mul1; delete d.settings.types.clock1; d.t = Date.now() + 9e9; localStorage.setItem('moko-math-v1', JSON.stringify(d)); });
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => ['mul1', 'mul2', 'clock1', 'clock2'].every(id => S.settings.types[id] && S.settings.types[id].on) && ['mul1-3', 'mul2-3', 'clock1-3', 'clock2-3'].every(k => testItem(k))), 'ふるい データでも くく・とけいが オン、テストの ごほうびが ある');
    const tap = async v => { for (const ch of String(v)) await p.click(`.pad [data-act=key][data-arg="${ch}"]`); await p.click('.pad [data-act=answer]'); };
    for (const tid of ['mul2', 'clock1', 'clock2']) {
      await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(300); await p.click(`[data-act=start][data-arg=${tid}]`);
      const c = await p.evaluate(() => quiz.cur); await tap(c.ans); await p.waitForTimeout(100);
      const okc = await p.evaluate(() => quiz.ok === 1), want = c.p[1] === '×' ? c.p[0] * c.p[2] : c.p[3] === 'h' ? c.p[0] : c.p[2];
      ok(okc && c.ans === want && (c.p[1] !== '⏰' || await p.locator('.clockq svg').count() === 1), `${tid}：こたえ ${c.ans}（${c.p.join(' ')}）`);
    }
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('17. まるごと バックアップ（ファイル）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(async () => { closePop(); S.points = 777; S.owned.push('h_crown'); save();
      localStorage.setItem('piko-prog-v1', JSON.stringify({ best: { 0: 3, 1: 2 } }));
      localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 5, started: true, stars: 12, learned: ['A', 'B'] }));
      localStorage.setItem('moko-town-v1', JSON.stringify({ version: 1, t: 5, townName: 'テストの まち', objects: [], ground: { '10,10': 'road_dirt' } }));
      localStorage.setItem('robomoko-build-v1', JSON.stringify({ v: 1, t: 5, world: { size: [16, 12, 16], blocks: [[1, 1, 1, 'wood']] } }));
      localStorage.setItem('moko-dungeon-v1', JSON.stringify({ v: 1, t: 5, best: 7, dex: { slime: { seen: 1 } }, treasure: { cards: { A1: { n: 1 } } } }));
      await LH.importData({ format: 'moko-learning-history', version: 1, attempts: [{ id: 'x1', ts: Date.now(), questionInstanceId: 'q1', subject: 'sansu', topic: 'add1', isCorrect: true, attemptNumber: 1 }], sessions: [] }); });
    const gate = async () => { await p.evaluate(() => gate()); const [x, y] = (await p.textContent('#ov')).match(/(\d+) × (\d+)/).slice(1).map(Number); await p.fill('#gatein', String(x * y)); await p.click('#ov [data-act=gateok]'); };
    await gate();
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=fullsave]')]);
    const file = path.join(require('os').tmpdir(), 'moko-full-test.json'); await dl.saveAs(file);
    const js = JSON.parse(fs.readFileSync(file, 'utf8'));
    ok(js.format === 'moko-house-backup' && Object.keys(js.data).length === 6 && js.data['moko-dungeon-v1'].best === 7 && js.data['moko-math-v1'].points === 777 && js.history.attempts.length === 1, 'ぜんぶの へや＋学習記録を 1つの ファイルに 保存');
    // こわして から ふくげん
    await p.evaluate(async () => { S.points = 1; S.owned = S.owned.filter(i => i !== 'h_crown'); save(); ['piko-prog-v1', 'abc-adventure-v1', 'moko-town-v1', 'robomoko-build-v1', 'moko-dungeon-v1'].forEach(k => localStorage.removeItem(k)); await LH.clearAll(); });
    await p.setInputFiles('#fullin', file); await p.waitForSelector('#ov [data-act=fullyes]');
    ok(/⭐ 777/.test(await p.textContent('#ov')), '復元の まえに 中身を 確認');
    await p.click('#ov [data-act=fullyes]'); await p.waitForTimeout(600);
    const r = await p.evaluate(async () => ({ pts: S.points, crown: S.owned.includes('h_crown'), prog: JSON.parse(localStorage.getItem('piko-prog-v1')).best[1], abc: JSON.parse(localStorage.getItem('abc-adventure-v1')).stars, town: JSON.parse(localStorage.getItem('moko-town-v1')).townName, build: JSON.parse(localStorage.getItem('robomoko-build-v1')).world.blocks.length, dg: JSON.parse(localStorage.getItem('moko-dungeon-v1')).treasure.cards.A1.n, lh: (await LH.getAttempts()).length }));
    ok(r.pts === 777 && r.crown && r.prog === 2 && r.abc === 12 && r.town === 'テストの まち' && r.build === 1 && r.dg === 1 && r.lh === 1, 'ファイルから ぜんぶ 復元 ' + JSON.stringify(r));
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.evaluate(() => __town.town.townName === 'テストの まち' && S.points === 777), '復元した まち・⭐が つかわれる');
    await p.goto(B + 'index.html'); await p.waitForTimeout(300); await gate();
    fs.writeFileSync(file, JSON.stringify({ format: 'other' })); await p.setInputFiles('#fullin', file); await p.waitForTimeout(200);
    ok(/ありません/.test(await p.textContent('#fullmsg')) && await p.evaluate(() => S.points) === 777, 'ちがう ファイルは 読まない');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('18. ブロックタウン：おだい 5ステージ・プログラミングの へやから はいる');
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(300); await p.evaluate(() => { closePop(); S.points = 0; S.settings.goalPts = 0; S.settings.goalAll = 0; save(); });
    await p.goto(B + 'program/index.html'); await p.waitForTimeout(300);
    await p.click('a.buildcard'); await p.waitForSelector('body[data-ready="1"]'); await p.click('#helpOk');
    ok(p.url().endsWith('program/build/index.html') && /おだい1/.test(await p.textContent('#qbar')), 'プログラミングの へやから はいれる・おだい1 が でる');
    const done = () => p.evaluate(() => { __build.questNow(); return __build.ui.quest.done.join(); });
    const closeDlg = () => p.evaluate(() => { document.getElementById('questDlg').hidden = true; });
    await p.evaluate(() => { const w = __build.world; for (let x = 2; x < 6; x++) w.place(x, 1, 2, 'wood'); });
    ok(await done() === '1', 'おだい1：きを よこに 4こ'); await closeDlg();
    await p.evaluate(() => { const w = __build.world; for (let x = 2; x < 10; x++) w.place(x, 1, 4, 'stone'); });
    ok(await done() === '1', 'おだい2：くりかえしを つかわないと まだ');
    // ロボットで くりかえし
    await p.click('#tabRobot'); await p.evaluate(() => { __build.robot.moveTo(2, 7); __build.prog = [{ t: 'loop', n: 8, body: [{ t: 'put', b: 'brick' }, { t: 'R' }] }]; __build.runner.speed = 2; });
    await p.click('#rPlay'); await p.waitForFunction(() => __build.runner.state === 'idle', null, { timeout: 15000 }); await p.waitForTimeout(400);
    ok(await done() === '1,2', 'おだい2：ロボットの くりかえしで ながい かべ'); await closeDlg(); await p.click('#tabFree');
    // へや（4×4 の しかく）
    await p.evaluate(() => { const w = __build.world; for (let i = 0; i < 4; i++) { w.place(10 + i, 1, 10, 'wood'); w.place(10 + i, 1, 13, 'wood'); w.place(10, 1, 10 + i, 'wood'); w.place(13, 1, 10 + i, 'wood'); } });
    ok(await done() === '1,2,3', 'おだい3：かこんだ へや'); await closeDlg();
    // おうち（ドア・まど・やね）
    await p.evaluate(() => { const w = __build.world; w.remove(11, 1, 13); w.place(11, 1, 13, 'door'); w.remove(13, 1, 11); w.place(13, 1, 11, 'glass'); for (let x = 10; x < 14; x++) w.place(x, 2, 11, 'roof'); });
    ok(await done() === '1,2,3,4', 'おだい4：ドア・まど・やねで おうち'); await closeDlg();
    await p.evaluate(() => { const w = __build.world; for (const [ox, oz] of [[1, 10], [5, 12]]) { for (let i = 0; i < 3; i++) { w.place(ox + i, 1, oz, 'brick'); w.place(ox + i, 1, oz + 2, 'brick'); w.place(ox, 1, oz + i, 'brick'); w.place(ox + 2, 1, oz + i, 'brick'); } w.remove(ox + 1, 1, oz + 2); w.place(ox + 1, 1, oz + 2, 'door'); w.remove(ox, 1, oz + 1); w.place(ox, 1, oz + 1, 'glass'); for (let x = ox; x < ox + 3; x++) w.place(x, 2, oz + 1, 'roof'); } });
    ok(await done() === '1,2,3,4,5' && /むらびと/.test(await p.textContent('#questCard')), 'おだい5：おうち 3けんで むら');
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('moko-math-v1')).points) === 220, 'ごほうびの ⭐が おうちに とどく（20+30+40+50+80）');
    await p.reload(); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.evaluate(() => __build.ui.quest.done.length === 5) && /ぜんぶ クリア/.test(await p.textContent('#qbar')), 'クリアは のこる・たてものも のこる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('19. きょうの おすすめ・がんばり カレンダー');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(async () => { closePop(); const out = [], now = Date.now(); let k = 0;
      for (let d = 1; d < 8; d++) { const ts = now - d * 864e5; for (let i = 0; i < 3; i++) out.push({ id: 's' + (k++), ts, day: LH.dayKey(ts), questionInstanceId: 'q' + k, questionKey: 'sansu:sub21:' + i, subject: 'sansu', topic: 'sub21', isCorrect: i === 0, attemptNumber: 1, mode: 'practice', activeMs: 5000 }); }
      await LH.importData({ format: 'moko-learning-history', version: 1, attempts: out, sessions: [] }); S.settings.types.sub21.on = true; S.points = 0; S.settings.goalAll = 0; save(); });
    await p.reload(); await p.waitForTimeout(1200);
    const pops = []; for (let i = 0; i < 4 && await p.$('#ov:not(.hide) .pop'); i++) { pops.push((await p.textContent('#ov')).replace(/\s+/g, '')); await p.click('#ov [data-act=close] >> nth=0'); await p.waitForTimeout(400); }
    ok(pops.some(t => /3にちれんぞく/.test(t)) && pops.some(t => /7にちれんぞく/.test(t)) && await p.evaluate(() => S.owned.includes('h_gambaricrown') && S.points === 20), 'れんぞく 3にち・7にちの ごほうび（⭐20・はなかんむり）');
    ok(/れんぞく.*7.*にち/.test((await p.textContent('.streak')).replace(/\s+/g, '')), 'がんばり カレンダーに れんぞく にちすう');
    ok(await p.isVisible('a.goal.osu[href="sansu/index.html#start=sub21"]'), 'にがてな たんげんが「おすすめ」に でる（れんしゅうへの リンク）');
    // おすすめを 5もん
    await p.click('a.goal.osu'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => view === 'quiz' && quiz.sel === 'sub21'), 'おすすめから その れんしゅうが はじまる');
    for (let i = 0; i < 5; i++) { await p.waitForFunction(() => quiz && !quiz.lock && view === 'quiz'); const a = await p.evaluate(() => quiz.cur.ans); for (const ch of String(a)) await p.click(`.pad [data-act=key][data-arg="${ch}"]`); await p.click('.pad [data-act=answer]'); await p.waitForTimeout(1300); }
    await p.evaluate(() => LH.flushed()); await p.goto(B + 'index.html'); await p.waitForTimeout(1500);
    ok(/おすすめ/.test(await p.textContent('#ov').catch(() => '')) && await p.evaluate(() => S.daily.got.rec === true), 'おすすめを 5もん で ごほうび');
    // こじかの ノエル：べんきょう した ひ が あわせて 60にち（れんぞく で なくて いい）
    ok(await p.evaluate(() => !S.owned.includes('c_fawn') && /あわせて/.test(document.querySelector('.streak').textContent) && lockHint(ITEM.c_fawn).includes('あわせて 60にち')), 'がんばり カレンダーに「あわせて ○にち」・ノエル は あわせて 60にち');
    await p.evaluate(async () => { closePop(); const out = [], now = Date.now(); for (let d = 0; d < 60; d++) { const ts = now - (40 + d * 2) * 864e5; out.push({ id: 'f' + d, ts, day: LH.dayKey(ts), questionInstanceId: 'fq' + d, questionKey: 'kokugo:yomi:' + d, subject: 'kokugo', topic: 'yomi', isCorrect: true, attemptNumber: 1, mode: 'practice', activeMs: 3000 }); } await LH.importData({ format: 'moko-learning-history', version: 1, attempts: out, sessions: [] }); });
    await p.reload(); await p.waitForTimeout(1200);
    { let t = ''; for (let k = 0; k < 4 && await p.$('#ov:not(.hide) .pop'); k++) { t += (await p.textContent('#ov')).replace(/\s+/g, ''); await p.click('#ov [data-act=close] >> nth=0'); await p.waitForTimeout(400); }
      ok(/あわせて60にち/.test(t) && await p.evaluate(() => S.owned.includes('c_fawn') && STREAK.total >= 60 && STREAK.n < 60), 'とびとび でも あわせて 60にち で こじかの ノエル'); }
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20. ABCぼうけん ワールド2「こもじの もり」');
  {
    const p = await page({ width: 844, height: 390 });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(300);
    const save = clear => ({ v: 1, t: 1, started: true, stars: 30, starsSent: 30, learned: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), lower: clear ? 'abcdefghijklmnopqrstuvwxy'.split('') : [], flags: { intro: true, alphabetClear: clear, bossCleared: true, bridgeOpen: true }, quests: Object.fromEntries(['apple', 'flowers', 'bee', 'sun', 'dog', 'pie', 'cat', 'fish', 'bird', 'colors'].map(q => [q, 'done'])), world: { gate: 'open', gate_forest: 'open', gate_village: 'open', gate_lake: 'open', gate_garden: clear ? 'open' : '' }, areas: ['island', 'forest', 'village', 'lake', 'garden'], hero: { x: 41.5, y: 12.8, dir: 'right', area: 'garden' } });
    // クリア まえは とおれない
    await p.evaluate(s => localStorage.setItem('abc-adventure-v1', JSON.stringify(s)), save(false)); await p.reload(); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(900); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => __abc.area()) === 'garden', 'アルファベットを クリアする まえは こもじの もりに いけない');
    await p.goto(B + 'index.html'); await p.evaluate(s => localStorage.setItem('abc-adventure-v1', JSON.stringify(s)), save(true)); await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    ok(/こもじ/.test(await p.evaluate(() => __abc.objective().text)), 'クリアすると「つぎは」が こもじの もりへ');
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(900); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(900);
    ok(await p.evaluate(() => __abc.area()) === 'lower', 'おしろの したの みちから こもじの もりへ');
    const talkTo = async id => { await p.evaluate(id => __abc.approach(id), id); await p.keyboard.press('Enter'); await p.waitForTimeout(300); for (let k = 0; k < 12 && await p.$('.dlg'); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(80); } };
    const answerAll = async n => { for (let i = 0; i < n; i++) { await p.waitForSelector('.quiz .ch', { timeout: 5000 }); await p.click(`.ch[data-v="${await p.evaluate(() => __abcQ.answer)}"]`); await p.waitForTimeout(1500); } };
    await talkTo('lowTurtle'); await p.waitForSelector('.teach .pairs'); ok(/Zz/.test((await p.textContent('.teach .pairs')).replace(/\s/g, '')), 'せんせいが おおもじ と こもじの ペアを おしえる'); await p.click('.teach .go');
    await answerAll(6); for (let k = 0; k < 20 && await p.$('.dlg, .notice, .flystar'); k++) { if (await p.$('.dlg')) await p.keyboard.press('Enter'); else if (await p.$('.notice button')) await p.click('.notice button'); await p.waitForTimeout(150); }
    ok(await p.evaluate(() => __abc.S.lower.length === 26 && __abc.S.records['l:Z'] && __abc.S.records['l:Z'].asked >= 1), 'こもじを おぼえて きろく（l:Z）');
    const settle = async () => { for (let k = 0; k < 60; k++) { if (await p.$('.dlg')) await p.keyboard.press('Enter'); else if (await p.$('.notice .go')) await p.click('.notice .go'); else if (await p.evaluate(() => __abc.mode === 'play')) return; await p.waitForTimeout(150); } };
    await settle();
    await talkTo('lowerGate'); await answerAll(6); await p.waitForTimeout(800);
    await settle();
    ok(await p.evaluate(() => __abc.S.flags.lowerClear === true && __abc.S.world.gate_lower === 'open' && __abc.S.stars >= 30 + 2 + 5), 'こもじの もんで さいごの おさらい → クリア（★）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('21. 管理者モード（ぜんぶ アンロック → もとに もどる）');
  {
    const p = await page();
    await p.goto(B + 'program/index.html'); // おうちの ページで かくと とじる ときに うわがき される
    await p.evaluate(() => { localStorage.setItem('moko-math-v1', JSON.stringify({ v: 1, t: Date.now() + 9e9, points: 50, lastDay: new Date().toDateString(), owned: ['c_moko', 'o_none', 'h_none', 'a_none', 'w_cream', 'f_wood', 'h_hachimaki'] })); });
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); go('settings'); });
    await p.click('[data-act=admintg]'); await p.click('[data-act=adminyes]');
    ok(await p.evaluate(() => ADMIN() && ITEMS.every(i => S.owned.includes(i.id)) && S.adminBackup.length === 7 && testUnlocked('add1-3') && S.points >= 50), 'オンで ぜんぶの アイテム・テストが つかえる（⭐は そのまま）');
    const ch = await p.evaluate(() => { const c = ITEMS.find(i => i.cat === 'char' && i.id !== 'c_moko').id; S.equip.char = c; grantItem('a_watch'); save(); return c; });
    await p.reload(); await p.waitForTimeout(400);
    ok(await p.evaluate(() => ADMIN() && ITEMS.every(i => S.owned.includes(i.id)) && S.adminBackup.includes('a_watch')), 'ひらきなおしても オンの まま・もらった ごほうびは のこす ばしょに');
    await p.goto(B + 'program/index.html'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => unlocked(20)), 'プログラミングの ステージが ぜんぶ ひらく');
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
    ok(await p.evaluate(() => { closePop(); __town.setMode('build'); __town.chooseTool({ kind: 'part', id: 'fountain', r: 0 }); __town.tapBuild(15.5, 3.5); return __town.ui.pending && __town.ui.pending.ok && !__town.town.unlockedAreas.includes('forest') && !__town.town.unlockedParts.includes('fountain'); }), 'まち：ぜんぶの パーツ・とちが つかえる（まちの データは かえない）');
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); go('settings'); });
    await p.click('[data-act=admintg]'); await p.click('[data-act=adminyes]');
    ok(await p.evaluate(c => !ADMIN() && S.adminBackup === null && S.owned.length === 8 && S.owned.includes('h_hachimaki') && S.owned.includes('a_watch') && S.equip.char === 'c_moko' && !testUnlocked('add1-3') && JSON.parse(localStorage.getItem('moko-math-v1')).owned.length === 8, ch), 'オフで もとの もちもの＋もらった ごほうびに もどる（もっていない きせかえは はずす）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20c. ABCぼうけん：クリアしたら ワールド1・2 を タイトルで えらべる');
  {
    const p = await page({ width: 844, height: 390 });
    await p.goto(B + 'index.html');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, stars: 3, starsSent: 3, learned: ['A'], flags: { intro: true }, quests: {}, world: {}, areas: ['island'], hero: { x: 6.5, y: 12.8, dir: 'down', area: 'island' } })));
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400);
    ok(!(await p.isVisible('#start2')), 'クリア まえは ワールド2 を えらべない');
    await p.goto(B + 'index.html');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, stars: 40, starsSent: 40, learned: ['A', 'B'], records: { A: { asked: 3, ok: 3 } }, flags: { intro: true, bossCleared: true }, quests: {}, world: {}, areas: ['island'], hero: { x: 6.5, y: 12.8, dir: 'down', area: 'island' } })));
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400);
    ok(await p.isVisible('#start2') && await p.isVisible('#start1') && await p.isVisible('#cont1') && await p.isDisabled('#cont2'), 'クリア したら ワールド1・ワールド2 の ボタン（ワールドごとに つづき・はじめから）');
    await p.click('#start2'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __abc.area() === 'lower' && __abc.mode === 'play' && /こもじ/.test(__abc.objective().text) && __abc.S.learned.length === 26 && __abc.S.flags.alphabetClear && __abc.S.records.A && __abc.S.stars === 40 && __abc.S.clears === 1), 'ワールド2 から はじめる（きろく・ほし は のこる）');
    await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(1200); await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __abc.area()) === 'garden', 'ワールド1 の にわへも もどれる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20d. ABCぼうけん ワールド3「ことばの まち」（あいさつの ひろば・かずの いちば）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'index.html');
    await p.evaluate(() => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, stars: 50, starsSent: 50, learned: L, lower: L.map(x => x.toLowerCase()),
      flags: { intro: true, bossCleared: true, bridgeOpen: true, alphabetClear: true }, quests: Object.fromEntries(['apple', 'flowers', 'bee', 'honey', 'sun', 'dog', 'pie', 'cat', 'fish', 'bird', 'colors'].map(q => [q, 'done'])),
      world: { gate: 'open', gate_forest: 'open', gate_village: 'open', gate_lake: 'open', gate_garden: 'open' }, areas: ['meadow', 'hill', 'island', 'forest', 'village', 'lake', 'garden', 'lower'], hero: { x: 38.5, y: 10.8, dir: 'right', area: 'lower' } })); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    const go = async ms => { await p.keyboard.down('ArrowRight'); await p.waitForTimeout(ms); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(1000); };
    await go(1200);
    ok(await p.evaluate(() => __abc.area()) === 'lower', 'こもじの もんを ひらく まえは ことばの まちに いけない');
    await p.evaluate(() => { __abc.S.flags.lowerClear = true; __abc.S.world.gate_lower = 'open'; __abc.hero.x = 41.5 * 32; });
    await go(900);
    ok(await p.evaluate(() => __abc.area() === 'w3plaza' && /せんせい/.test(__abc.objective().text)), 'こもじの もりの ひがしから「あいさつの ひろば」へ');
    const kinds = await p.evaluate(async () => { const { WORDS } = await import('./js/data/words.js'); return Object.fromEntries(WORDS.map(w => [w.id, w.kind])); });
    let sentShot = null;
    const drive = async (opt = {}) => {
      for (let k = 0; k < 200; k++) {
        if (await p.$('.dlg')) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); continue; }
        if (await p.$('.quiz .ch')) { const a = await p.evaluate(() => window.__abcQ.answer); const bt = await p.$(`.quiz .ch[data-v="${a}"]:not(.ok)`); if (bt) await bt.click(); await p.waitForTimeout(1450); continue; }
        if (await p.$('.w3sent')) {
          if (opt.wrong) { // まちがえた ぶんは とおらない
            const ids = opt.wrong; opt.wrong = null;
            for (const id of ids) await p.click(`.w3sent .w3c[data-id="${id}"]`);
            await p.click('.w3sent [data-a=say]'); await p.waitForTimeout(300);
            sentShot = { msg: await p.textContent('.w3sent .mmsg'), open: !!(await p.$('.w3sent')) };
            for (const id of ids) await p.click(`.w3sent .w3c[data-id="${id}"]`); // はずす
          }
          const h = await p.$('.w3sent [data-a=hint]');
          if (h) { await h.click(); for (const c of await p.$$('.w3sent .w3c.glow')) await c.click(); }
          else { const seen = new Set(); for (const c of await p.$$('.w3sent .w3c')) { const kd = kinds[await c.getAttribute('data-id')]; if (!seen.has(kd)) { seen.add(kd); await c.click(); } } }
          await p.click('.w3sent [data-a=say]'); await p.waitForTimeout(1800); continue;
        }
        if (await p.$('.w3teach .go')) { await p.click('.w3teach .go'); continue; }
        if (await p.$('.notice .go')) { await p.click('.notice .go'); continue; }
        if (await p.$('.modal [data-a=no]')) { await p.click('.modal [data-a=no]'); continue; }
        if (await p.evaluate(() => __abc.mode === 'play')) return;
        await p.waitForTimeout(120);
      }
    };
    const talk = async (id, opt) => { await p.evaluate(i => __abc.approach(i), id); await p.keyboard.press('Enter'); await p.waitForTimeout(250); await drive(opt); };
    await talk('w3Parrot');
    ok(await p.evaluate(() => ['hello', 'goodbye', 'thankyou', 'sorry'].every(id => __abc.S.words[id]) && __abc.S.records['w:hello'] && __abc.S.stars >= 52), 'せんせいに ことばを ならう（よむ・きく クイズ → ことばに とうろく）');
    await talk('w3Sheep'); await talk('w3Pig');
    ok(await p.evaluate(() => __abc.S.sentences.im && __abc.S.sentences.im.made.length === 1 && /アヒル/.test(__abc.objective().text)), 'ぶんカード「I\'m ＿.」を ならって ぶんを つくる → クエストへ');
    for (const id of ['w3Duck', 'w3Cow', 'w3Penguin']) await talk(id);
    ok(await p.evaluate(() => __abc.S.quests.w3hello === 'done'), 'かいわ：あいさつを えらんで みんなの こえが もどる');
    await talk('w3Koala'); await talk('w3Monkey'); await talk('w3Lion', { wrong: ['sleepy'] });
    ok(sentShot && sentShot.open && /うれしい/.test(sentShot.msg), 'ちがう ぶんは とおらない（ヒントが でる） ' + JSON.stringify(sentShot));
    ok(await p.evaluate(() => __abc.S.quests.w3feel === 'done' && __abc.S.records['w:sleepy'] && /あいさつの もん/.test(__abc.objective().text)), 'How are you? → へんじを よんで あう ものを わたす・ぶんカードで こたえる');
    await talk('w3gate1');
    ok(await p.evaluate(() => __abc.S.world.gate_w3plaza === 'open'), 'あいさつの もんで おさらい → ひらく');
    await p.evaluate(() => { __abc.hero.x = 36.5 * 32; __abc.hero.y = 11 * 32 - 4; }); await go(1500);
    ok(await p.evaluate(() => __abc.area()) === 'w3market', 'かずの いちばへ');
    // いちばは ことばを ならった ことに して クエストから
    await p.evaluate(() => { for (const id of ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'apples', 'bananas', 'eggs']) __abc.S.words[id] = { at: 1 }; __abc.S.sentences.please = { at: 1, made: [] }; });
    await talk('w3Baker'); await talk('w3FruitKeeper', { wrong: ['two', 'apples'] });
    ok(sentShot && /3こ/.test(sentShot.msg) && await p.evaluate(() => __abc.S.inv.apples3 === 1 && __abc.S.sentences.please.made.includes('please:three+apples')), 'おみせで「Three apples, please.」（かずが ちがうと もらえない）');
    await talk('w3EggKeeper'); await talk('w3Baker');
    ok(await p.evaluate(() => __abc.S.quests.w3pie === 'done' && !__abc.S.inv.apples3 && !__abc.S.inv.eggs2), 'りんご 3こ と たまご 2こを とどけて アップルパイ');
    await talk('w3Clown');
    ok(await p.evaluate(() => __abc.S.quests.w3balloon === 'done' && __abc.S.records['w:ten']), 'ふうせんを かぞえて えいごで こたえる');
    await talk('w3gate2');
    ok(await p.evaluate(() => __abc.S.world.gate_w3market === 'open' && /いろと かたちの こうぼう/.test(__abc.objective().text)), 'かずの もん → つぎは いろと かたちの こうぼう');
    await p.goto(B + 'index.html'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('abc-adventure-v1')); return d.sentences.im && d.sentences.please && d.words.happy && d.quests.w3pie === 'done'; }), 'ほぞん：おぼえた ことば・ぶん・クエスト');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20e. ABCぼうけん：管理者モードなら さいしょから ワールド2・3 を えらべる');
  {
    const p = await page({ width: 844, height: 390 });
    await p.goto(B + 'program/index.html'); // おうちの ページで かくと とじる ときに うわがき される
    await p.evaluate(() => { localStorage.setItem('moko-math-v1', JSON.stringify({ v: 1, t: Date.now() + 9e9, points: 10, settings: { admin: true } })); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, stars: 2, starsSent: 2, learned: ['A'], records: { A: { asked: 2, correct: 2 } }, flags: { intro: true }, quests: {}, world: {}, areas: ['island'], hero: { x: 6.5, y: 12.8, dir: 'down', area: 'island' } })); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(500);
    ok(await p.isVisible('#start2') && await p.isVisible('#start3'), '管理者モード：まだ クリアしていなくても ワールド2・3 の ボタン');
    await p.click('#start3'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __abc.area() === 'w3plaza' && __abc.mode === 'play' && /せんせい/.test(__abc.objective().text) && __abc.S.flags.lowerClear && __abc.S.lower.length === 26 && __abc.S.records.A && !Object.keys(__abc.S.quests).some(q => q.startsWith('w3'))), 'ワールド3 から はじめる（あいさつの ひろば・きろくは のこる）');
    await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(800); await p.keyboard.up('ArrowLeft'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __abc.area()) === 'lower', 'ひだりへ いくと こもじの もり');
    // ワールドごとの つづき：ワールド3で すすめて → ワールド1の つづき → ワールド3の つづき
    await p.evaluate(() => { __abc.S.words.hello = { at: 1 }; __abc.S.quests.w3hello = 'cow'; });
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(700); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(1200);
    const w3pos = await p.evaluate(() => [__abc.area(), Math.round(__abc.hero.x / 32)]);
    await p.goto(B + 'eigo/index.html'); await p.goto(B + 'abc/index.html'); await p.waitForTimeout(500);
    ok(/ワールド3/.test(await p.textContent('#cont')) && !(await p.isDisabled('#cont1')) && !(await p.isDisabled('#cont3')), 'タイトル：さいごに あそんだ ワールド・ワールドごとの つづき');
    await p.click('#cont1'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __abc.area() === 'island' && __abc.S.learned.length === 1 && !__abc.S.words.hello && __abc.S.records.A && __abc.S.slots[3]), 'ワールド1の つづき（ワールド3の すすみは しまって おく）');
    await p.goto(B + 'eigo/index.html'); await p.goto(B + 'abc/index.html'); await p.waitForTimeout(500);
    await p.click('#cont3'); await p.waitForTimeout(1200);
    ok(await p.evaluate(p0 => __abc.area() === p0[0] && Math.round(__abc.hero.x / 32) === p0[1] && __abc.S.words.hello && __abc.S.quests.w3hello === 'cow' && __abc.S.slots[1] && !__abc.S.slots[3], w3pos), 'ワールド3の つづき（ばしょ・ことば・クエストが もどる） ' + JSON.stringify(w3pos));
    await p.goto(B + 'eigo/index.html'); await p.goto(B + 'abc/index.html'); await p.waitForTimeout(500);
    await p.click('#start3'); await p.waitForTimeout(300);
    ok(await p.isVisible('.modal [data-a=yes]'), 'つづきが ある ワールドを はじめから：かくにん が でる');
    await p.click('.modal [data-a=yes]'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => __abc.area() === 'w3plaza' && !__abc.S.words.hello && !__abc.S.quests.w3hello && __abc.S.slots[1] && __abc.S.records.A), 'ワールド3 を はじめから（ワールド1の つづき・きろくは のこる）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
    const q = await page({ width: 844, height: 390 });
    await q.goto(B + 'program/index.html');
    await q.evaluate(() => { localStorage.setItem('moko-math-v1', JSON.stringify({ v: 1, t: Date.now() + 9e9, points: 10, settings: { admin: false } })); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, stars: 2, learned: ['A'], flags: { intro: true }, quests: {}, world: {}, areas: ['island'], hero: { x: 6.5, y: 12.8, dir: 'down', area: 'island' } })); });
    await q.goto(B + 'abc/index.html'); await q.waitForTimeout(500);
    ok(!(await q.isVisible('#start2')) && !(await q.isVisible('#start3')), 'ふだんは クリア まえに ワールド2・3 は えらべない');
    await q.context().close();
  }

  console.log('20f. ABCぼうけん ワールド3（いろと かたち・がっこう・ことばの とう → クリア）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'index.html');
    await p.evaluate(() => {
      const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), words = {};
      for (const id of ['hello', 'goodbye', 'thankyou', 'sorry', 'goodmorning', 'goodnight', 'howareyou', 'happy', 'sleepy', 'hungry', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'apples', 'bananas', 'eggs']) words[id] = { at: 1 };
      const q = Object.fromEntries(['apple', 'flowers', 'bee', 'honey', 'sun', 'dog', 'pie', 'cat', 'fish', 'bird', 'colors', 'w3hello', 'w3feel', 'w3pie', 'w3balloon'].map(x => [x, 'done']));
      localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, w2clears: 1, stars: 80, starsSent: 80, learned: L, lower: L.map(x => x.toLowerCase()), words, sentences: { im: { at: 1, made: [] }, please: { at: 1, made: [] } },
        flags: { intro: true, bossCleared: true, bridgeOpen: true, alphabetClear: true, lowerClear: true }, quests: q,
        world: { gate: 'open', gate_forest: 'open', gate_village: 'open', gate_lake: 'open', gate_garden: 'open', gate_lower: 'open', gate_w3plaza: 'open', gate_w3market: 'open' },
        areas: ['meadow', 'hill', 'island', 'forest', 'village', 'lake', 'garden', 'lower', 'w3plaza', 'w3market'], hero: { x: 37.5, y: 10.8, dir: 'right', area: 'w3market' } }));
    });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    const kinds = await p.evaluate(async () => { const { WORDS } = await import('./js/data/words.js'); return Object.fromEntries(WORDS.map(w => [w.id, w.kind])); });
    let wrongMsg = null;
    const drive = async (opt = {}) => {
      for (let k = 0; k < 250; k++) {
        if (await p.$('.dlg')) { await p.keyboard.press('Enter'); await p.waitForTimeout(50); continue; }
        if (await p.$('.quiz .ch')) { const a = await p.evaluate(() => window.__abcQ.answer); const bt = await p.$(`.quiz .ch[data-v="${a}"]:not(.ok)`); if (bt) await bt.click(); await p.waitForTimeout(1450); continue; }
        if (await p.$('.w3sent')) {
          if (opt.wrong) { const ids = opt.wrong; opt.wrong = null; for (const id of ids) await p.click(`.w3sent .w3c[data-id="${id}"]`); await p.click('.w3sent [data-a=say]'); await p.waitForTimeout(300); wrongMsg = await p.textContent('.w3sent .mmsg'); for (const id of ids) await p.click(`.w3sent .w3c[data-id="${id}"]`); }
          const h = await p.$('.w3sent [data-a=hint]');
          if (h) { await h.click(); for (const c of await p.$$('.w3sent .w3c.glow')) await c.click(); }
          else { const seen = new Set(); for (const c of await p.$$('.w3sent .w3c')) { const kd = kinds[await c.getAttribute('data-id')]; if (!seen.has(kd)) { seen.add(kd); await c.click(); } } }
          await p.click('.w3sent [data-a=say]'); await p.waitForTimeout(1750); continue;
        }
        if (await p.$('.w3teach .go')) { await p.click('.w3teach .go'); continue; }
        if (await p.$('.notice .go')) { await p.click('.notice .go'); continue; }
        if (await p.$('.modal [data-a=no]')) { await p.click('.modal [data-a=no]'); continue; }
        if (await p.evaluate(() => __abc.mode === 'play')) return;
        await p.waitForTimeout(120);
      }
    };
    const talk = async (id, opt) => { await p.evaluate(i => __abc.approach(i), id); await p.keyboard.press('Enter'); await p.waitForTimeout(250); await drive(opt); };
    const east = async () => { await p.evaluate(() => { __abc.hero.x = 36.5 * 32; __abc.hero.y = 11 * 32 - 4; }); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(1300); await p.keyboard.up('ArrowRight'); await p.waitForTimeout(1100); };
    await east();
    ok(await p.evaluate(() => __abc.area()) === 'w3studio', 'かずの いちばの ひがしから「いろと かたちの こうぼう」へ');
    await talk('w3Painter'); await talk('w3Shaper');
    ok(await p.evaluate(() => __abc.S.words.cred && __abc.S.words.heart && __abc.S.sentences.a), 'いろ・かたちの ことばと ぶんカード「a ＿ ＿」');
    await talk('w3SignMaker'); await talk('w3Board', { wrong: ['cblue', 'star'] }); await talk('w3Board'); await talk('w3Board'); await talk('w3SignMaker');
    ok(/あかい ほし/.test(wrongMsg || '') && await p.evaluate(() => __abc.S.quests.w3sign === 'done' && __abc.S.world.sign3 === 'cyellow:circle'), 'かんばんの ちゅうもん：いろと かたちで ぶん（ちがうと ヒント） ' + wrongMsg);
    await talk('w3ColorKid'); await talk('w3gate3');
    ok(await p.evaluate(() => __abc.S.quests.w3color === 'done' && __abc.S.world.gate_w3studio === 'open'), 'いろクイズ → いろの もん');
    await east();
    ok(await p.evaluate(() => __abc.area()) === 'w3school', 'すきなものの がっこうへ');
    await talk('w3Frog'); await talk('w3Elephant');
    await talk('w3NewKid'); await talk('w3NewKid'); await talk('w3NewKid'); await talk('w3Coach'); await talk('w3gate4');
    ok(await p.evaluate(() => __abc.S.quests.w3friend === 'done' && __abc.S.quests.w3pe === 'done' && __abc.S.sentences.like.made.length >= 1 && __abc.S.sentences.can.made.length >= 1 && __abc.S.world.gate_w3school === 'open'), 'I like 〜. / I can 〜. で ともだちに・たいいくクイズ → がっこうの もん');
    await east();
    ok(await p.evaluate(() => __abc.area()) === 'w3tower', 'ことばの とうへ');
    await talk('w3Owl3'); await talk('w3Guard1'); await talk('w3Guard2', { wrong: ['dogs'] }); await talk('w3Guard3');
    ok(await p.evaluate(() => __abc.S.quests.w3tower === 'done' && __abc.S.world.bell === 3 && __abc.S.sentences.this.made.includes('this:apples')), 'This is a dog. / an apple.：3つの かね');
    await talk('w3gate5');
    ok(await p.evaluate(() => __abc.S.flags.w3Clear && __abc.S.w3clears === 1 && __abc.S.items.includes('cape') && __abc.S.wear.cape && /クリア/.test(__abc.objective().text)), 'ことばの とうの もん → ワールド3 クリア・ことばの マント');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20h. ABCぼうけん ワールド4「おとの しま」（はまべ・ほらあな）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'index.html');
    await p.evaluate(() => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, w2clears: 1, stars: 50, starsSent: 50, learned: L, lower: L.map(x => x.toLowerCase()),
      flags: { intro: true, bossCleared: true, bridgeOpen: true, alphabetClear: true, lowerClear: true }, quests: {}, world: { gate: 'open', gate_lower: 'open' }, areas: ['island', 'lower'], hero: { x: 20.5, y: 15.8, dir: 'down', area: 'lower' } })); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(600);
    ok(/おとの しま/.test(await p.textContent('#worlds')) && await p.isVisible('#start4'), 'こもじの もんを ひらくと タイトルに ワールド4「おとの しま」');
    // こもじの もりの みなみの ふなつきばから いける
    await p.click('#cont2'); await p.waitForTimeout(1200);
    await p.keyboard.down('ArrowDown'); await p.waitForTimeout(1500); await p.keyboard.up('ArrowDown'); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => __abc.area()) === 'w4beach', 'こもじの もりの みなみ（ふなつきば）から おとの はまべへ');
    const drive = async () => { for (let k = 0; k < 300; k++) {
      if (await p.$('.dlg')) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); continue; }
      if (await p.$('.quiz .ch')) { const a = await p.evaluate(() => window.__abcQ.answer); const bt = await p.$(`.quiz .ch[data-v="${a}"]:not(.ok)`); if (bt) await bt.click(); await p.waitForTimeout(1450); continue; }
      if (await p.$('.w4teach .go')) { await p.click('.w4teach .go'); continue; }
      if (await p.$('.notice .go')) { await p.click('.notice .go'); continue; }
      if (await p.evaluate(() => __abc.mode === 'play')) return; await p.waitForTimeout(120); } };
    await drive();
    ok(await p.evaluate(() => __abc.S.flags.w4intro && /もじの おと/.test(__abc.objective().text)), 'はじめての おはなし → 「せんせいに もじの おとを ならおう」');
    const talk = async id => { await p.evaluate(i => __abc.approach(i), id); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await drive(); };
    await p.evaluate(() => __abc.approach('w4Turtle')); await p.keyboard.press('Enter');
    for (let k = 0; k < 20 && !(await p.$('.w4teach')); k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(100); }
    ok(await p.evaluate(() => document.querySelectorAll('.w4teach .w4s').length === 2 && /なまえ「エス」/.test(document.querySelector('.w4teach').textContent) && /おと「ス」/.test(document.querySelector('.w4teach').textContent)), 'おとカード：もじ・なまえ・おと・その おとで はじまる ことば');
    await drive();
    for (const id of ['w4Penguin', 'w4Duck']) await talk(id);
    ok(await p.evaluate(() => __abc.S.sounds.join('') === 'satpin' && __abc.S.records['snd:s'] && /カバオ/.test(__abc.objective().text)), 'はまべの おと 6つ（s a t p i n）→ クエストへ');
    await talk('w4Hippo'); await talk('w4Hippo');
    ok(await p.evaluate(() => __abc.S.quests.w4hippo === 'done'), 'かばさんの おとしもの（その おとで はじまる ものを えらぶ）');
    await talk('w4gate1');
    ok(await p.evaluate(() => __abc.S.world.gate_w4beach === 'open' && /ひびきの ほらあな/.test(__abc.objective().text)), 'はまべの もん（おとの おさらい）→ ほらあなへ');
    await p.evaluate(() => __abc.goArea('w4cave', 'west')); await p.waitForTimeout(1500); await drive();
    for (const id of ['w4Owl', 'w4Wolf', 'w4Hedgehog', 'w4Echo', 'w4Echo', 'w4Echo', 'w4gate2']) await talk(id);
    const r = await p.evaluate(() => ({ s: __abc.S.sounds.join(''), q: __abc.S.quests.w4echo, g: __abc.S.world.gate_w4cave, rec: Object.keys(__abc.S.records).filter(k => k.startsWith('snd:')).length, ev: JSON.parse(localStorage.getItem('abc-adventure-v1')).ever.sounds.length }));
    ok(r.s === 'satpincehrmd' && r.q === 'done' && r.g === 'open' && r.rec >= 8 && r.ev === 12, 'ほらあな：おわり・まんなかの おと → もん（おと 12こ・きろく snd:・これまでに おぼえた おと） ' + JSON.stringify(r));
    // ワールド4 を はじめから：ワールド1・2は おわった じょうたいで はまべから。ワールド3の クエストは のこさない
    await p.evaluate(() => __abc.goArea('w4beach', 'north')); await p.waitForTimeout(800);
    ok(await p.evaluate(async () => { const m = await import('./js/game/state.js'); const s = m.world4State(__abc.S, { letters: [], words: [], spells: [], quests: [], areas: [] }); return s.flags.lowerClear && s.areas.includes('w4beach') && m.worldOf('w4cave') === 4 && m.KEEP_ON_REPLAY.includes('w4clears'); }), 'world4State・worldOf（ワールド4）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20i. ABCぼうけん ワールド4 第2回（つなげの たにま・なかまの むら）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'index.html');
    await p.evaluate(() => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, w2clears: 1, stars: 50, starsSent: 50, learned: L, lower: L.map(x => x.toLowerCase()),
      sounds: 'satpincehrmd'.split(''), flags: { intro: true, bossCleared: true, bridgeOpen: true, alphabetClear: true, lowerClear: true, w4intro: true }, quests: { w4hippo: 'done', w4echo: 'done' },
      world: { gate: 'open', gate_lower: 'open', gate_w4beach: 'open', gate_w4cave: 'open' }, areas: ['island', 'lower', 'w4beach', 'w4cave'], hero: { x: 30.5, y: 10.8, dir: 'right', area: 'w4cave' } })); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(600); await p.click('#cont'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => /つなげの たにま/.test(__abc.objective().text)), 'ほらあなの もんの つぎは「つなげの たにま」');
    const seen = {};
    const drive = async () => { for (let k = 0; k < 400; k++) {
      if (await p.$('.dlg')) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); continue; }
      if (await p.$('.w4spell .stile:not([disabled])') && !(await p.$('.w4spell .sslots.merge'))) {
        seen.spell = true; const s = await p.evaluate(() => window.__abcSpell), filled = await p.$$eval('.w4spell .sslots i.on', x => x.length);
        const idx = await p.evaluate(ch => [...document.querySelectorAll('.w4spell .stile')].findIndex(b => !b.disabled && b.textContent === ch), s.word[filled]);
        if (idx >= 0) await p.click(`.w4spell .stile[data-i="${idx}"]`); await p.waitForTimeout(150); continue; }
      if (await p.$('.quiz .ch')) { const q = await p.evaluate(() => window.__abcQ); seen[q.kind] = true; if (q.kind === 'snd-blend') seen.tiles = await p.$$eval('.quiz .blend i', x => x.length);
        const bt = await p.$(`.quiz .ch[data-v="${q.answer}"]:not(.ok)`); if (bt) await bt.click(); await p.waitForTimeout(1450); continue; }
      if (await p.$('.w4teach .go')) { await p.click('.w4teach .go'); continue; }
      if (await p.$('.notice .go')) { await p.click('.notice .go'); continue; }
      if (await p.evaluate(() => __abc.mode === 'play')) return; await p.waitForTimeout(120); } };
    const talk = async id => { await p.evaluate(i => __abc.approach(i), id); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await drive(); };
    await p.evaluate(() => __abc.goArea('w4valley', 'west')); await p.waitForTimeout(1500); await drive();
    for (const id of ['w4Frog', 'w4Squirrel', 'w4Bear']) await talk(id);
    ok(await p.evaluate(() => __abc.S.sounds.join('').endsWith('goulfb') && /モーモ/.test(__abc.objective().text)), 'たにま：g o u l f b の おと → クエストへ');
    await talk('w4Cow'); await talk('w4Cow');
    ok(await p.evaluate(() => __abc.S.quests.w4bridge === 'done' && __abc.S.records['rd:log']) && seen['snd-blend'] && seen.tiles === 3, 'つなげて よむ（もじタイルが じゅんに ひかる → えを えらぶ・きろく rd:）');
    await talk('w4gate3');
    ok(await p.evaluate(() => __abc.S.world.gate_w4valley === 'open' && /なかまの むら/.test(__abc.objective().text)), 'たにまの もん → なかまの むらへ');
    await p.evaluate(() => __abc.goArea('w4village', 'west')); await p.waitForTimeout(1500); await drive();
    for (const id of ['w4Elephant', 'w4Monkey', 'w4Koala']) await talk(id);
    ok(await p.evaluate(() => ['j', 'z', 'w', 'v', 'y', 'x', 'q', 'k'].every(x => __abc.S.sounds.includes(x)) && __abc.S.records['snd:x']), 'むら：j z w v y x qu k の おと（x は おわりの おと）');
    for (const id of ['w4Tiger', 'w4Tiger', 'w4Lion', 'w4Lion']) await talk(id);
    ok(await p.evaluate(() => __abc.S.quests.w4shop === 'done' && __abc.S.quests.w4post === 'done' && __abc.S.records['fam:at'] && __abc.S.records['sp:jet']) && seen['snd-odd'] && seen.spell, 'なかまさがし（fam:）・おとで つくる（もじタイルを ならべる・sp:）');
    await talk('w4gate4');
    ok(await p.evaluate(() => __abc.S.world.gate_w4village === 'open' && /おとの とう/.test(__abc.objective().text) && __abc.S.sounds.length === 26), 'むらの もん（よむ・なかま・つくる）→ つぎは おとの とう（おと 26こ）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20j. ABCぼうけん ワールド4 第3回（おとの とう・クリア・えいごの へや）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'index.html');
    await p.evaluate(() => { const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, w2clears: 1, stars: 50, starsSent: 50, learned: L, lower: L.map(x => x.toLowerCase()),
      sounds: 'satpincehrmdgoulfbjzwvyxqk'.split(''), flags: { intro: true, bossCleared: true, bridgeOpen: true, alphabetClear: true, lowerClear: true, w4intro: true }, quests: { w4hippo: 'done', w4echo: 'done', w4bridge: 'done', w4shop: 'done', w4post: 'done' },
      world: { gate: 'open', gate_lower: 'open', gate_w4beach: 'open', gate_w4cave: 'open', gate_w4valley: 'open', gate_w4village: 'open', bell: 2 }, areas: ['island', 'lower', 'w4beach', 'w4cave', 'w4valley', 'w4village'], hero: { x: 36.5, y: 10.8, dir: 'right', area: 'w4village' } })); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(600); await p.click('#cont'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => /おとの とう/.test(__abc.objective().text)), 'むらの もんの つぎは「おとの とう」');
    const seen = {};
    const drive = async () => { for (let k = 0; k < 400; k++) {
      if (await p.$('.dlg')) { await p.keyboard.press('Enter'); await p.waitForTimeout(60); continue; }
      if (await p.$('.w4spell .stile:not([disabled])') && !(await p.$('.w4spell .sslots.merge'))) { const s = await p.evaluate(() => window.__abcSpell), f = await p.$$eval('.w4spell .sslots i.on', x => x.length);
        const idx = await p.evaluate(ch => [...document.querySelectorAll('.w4spell .stile')].findIndex(b => !b.disabled && b.textContent === ch), s.word[f]); if (idx >= 0) await p.click(`.w4spell .stile[data-i="${idx}"]`); await p.waitForTimeout(150); continue; }
      if (await p.$('.quiz .ch')) { const q = await p.evaluate(() => window.__abcQ); seen[q.kind] = true; const bt = await p.$(`.quiz .ch[data-v="${q.answer}"]:not(.ok)`); if (bt) await bt.click(); await p.waitForTimeout(1450); continue; }
      if (await p.$('.w4teach .go')) { if (!seen.card) seen.card = await p.evaluate(() => document.querySelector('.w4teach').textContent); await p.click('.w4teach .go'); continue; }
      if (await p.$('.notice .go')) { await p.click('.notice .go'); continue; }
      if (await p.evaluate(() => __abc.mode === 'play')) return; await p.waitForTimeout(120); } };
    const talk = async id => { await p.evaluate(i => __abc.approach(i), id); await p.keyboard.press('Enter'); await p.waitForTimeout(300); await drive(); };
    await p.evaluate(() => __abc.goArea('w4tower', 'west')); await p.waitForTimeout(1500); await drive();
    await talk('w4Owl5');
    ok(await p.evaluate(() => ['sh', 'ch', 'th'].every(x => __abc.S.sounds.includes(x))) && /s と h で ひとつ/.test(seen.card || '') && seen['snd-dig'], 'とうの みみずく：sh・ch・th（2もじで ひとつの おと）');
    for (const id of ['w4Guard1', 'w4Guard2', 'w4Guard3']) await talk(id);
    ok(await p.evaluate(() => __abc.S.quests.w4bells === 'done' && __abc.S.world.bell4 === 3 && __abc.S.world.bell === 2), 'おとの とうの かね 3つ（ワールド3の とうの かねとは べつ）');
    await talk('w4gate5');
    const r = await p.evaluate(() => ({ clear: __abc.S.flags.w4Clear, n: __abc.S.w4clears, item: __abc.S.items.includes('phones'), wear: __abc.S.wear.phones, obj: __abc.objective().text, sounds: __abc.S.sounds.length }));
    ok(r.clear && r.n === 1 && r.item && r.wear && /クリア/.test(r.obj) && r.sounds === 29, 'おとの とうの もん → ワールド4 クリア・おとの ヘッドホン（おと 29）' + JSON.stringify(r));
    // えいごの へや：つなげて よむ／おわりの おと
    await p.goto(B + 'eigo/index.html#tests'); await p.waitForTimeout(700);
    ok(await p.isVisible('[data-act=tready][data-arg="e4read-1"]') && await p.isVisible('[data-act=tready][data-arg="e4end-1"]'), 'えいごの へやに「つなげて よむ」「おわりの おと」の テスト');
    await p.click('[data-act=tready][data-arg="e4read-1|p"]'); await p.click('#ov [data-act=tstart]');
    await p.waitForFunction(() => __eigo.test && __eigo.test.phase === 'run', null, { timeout: 8000 });
    const q = await p.evaluate(() => ({ main: __eigo.test.cur.main, ans: __eigo.test.cur.ans, n: __eigo.test.cur.choicesId.length, lim: __eigo.test.limit }));
    ok(q.main === q.ans && q.n === 3 && q.lim > 0, 'つなげて よむ：ことばを よんで えを えらぶ（じかん あり）' + JSON.stringify(q));
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => ['e4read', 'e4end'].every(t => [1, 2, 3].every(l => ITEMS.some(i => i.test === `${t}-${l}` && thumb(i).includes('<svg'))))), 'えいごの テストの ごほうび（6こ）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20g. えいごの へや：ワールド3・はじめの おと の れんしゅう／きょうの ふくしゅう／保護者レポートの 英語');
  {
    const p = await page({ width: 820, height: 1180 });
    await p.goto(B + 'program/index.html'); // おうちの ページで かくと とじる ときに うわがき される
    await p.evaluate(() => {
      const words = {}; for (const id of ['apple', 'water', 'flower', 'hello', 'goodbye', 'thankyou', 'sorry', 'goodmorning', 'happy', 'sleepy', 'one', 'two', 'three', 'four', 'cred', 'cblue', 'cyellow', 'circle', 'star', 'apples', 'bananas', 'eggs', 'dogs', 'cats']) words[id] = { at: 1 };
      localStorage.setItem('moko-math-v1', JSON.stringify({ v: 1, t: Date.now() + 9e9, points: 0, lastDay: new Date().toDateString() }));
      localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, w2clears: 1, learned: ['A', 'B', 'C', 'D'], lower: ['a'], words, sentences: { im: { at: 1 }, please: { at: 1 }, like: { at: 1 } }, flags: {}, hero: { area: 'w3plaza' },
        records: { A: { asked: 4, correct: 2, streak: 0, due: 1 }, 'w:sorry': { asked: 3, correct: 1, streak: 0, due: 1 }, 'w:two': { asked: 2, correct: 1, streak: 0, due: 1 }, 'w:apple': { asked: 2, correct: 2, streak: 2, due: 1 } } }));
    });
    await p.goto(B + 'eigo/index.html#study'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => ['e3talk', 'e3count', 'e3sent', 'ephon'].every(t => document.querySelector(`[data-act=start][data-arg=${t}]`))), 'あたらしい もんだい：あいさつ・きもち／かず・いろ・かたち／えいごの ぶん／はじめの おと');
    const play = async (sel, n) => { await p.evaluate(s => ACT.start(s), sel); await p.waitForTimeout(400);
      for (let i = 0; i < n + 1; i++) { const a = await p.evaluate(() => { const c = __eigo.quiz && __eigo.view === 'quiz' && __eigo.quiz.cur; return c ? c.choicesId.indexOf(c.ans) : -1; }); if (a < 0) break; await p.evaluate(a => ACT.pick(a), a); await p.waitForTimeout(1300); } };
    for (const t of ['e3talk', 'e3count', 'e3sent', 'ephon']) await play(t, 5);
    const rk = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('abc-adventure-v1')).records));
    ok(rk.some(k => /^w:(hello|goodbye|thankyou|sorry|goodmorning|happy|sleepy)$/.test(k)) && rk.some(k => /^w:(one|two|three|four|cred|cblue|cyellow|circle|star)$/.test(k)) && rk.some(k => /^s:/.test(k)) && rk.some(k => /^ph:/.test(k)), 'こたえると ABCぼうけんの きろくにも のこる ' + rk.join(' '));
    ok(await p.evaluate(() => { const q = __eigo.makeQ('e3sent'); return q.choicesId.length === 3 && q.choicesId.includes(q.ans) && /えいごで どれ/.test(q.label); }), 'ぶんの もんだい：にほんごの ぶん → えいごの ぶん（3たく）');
    ok(await p.evaluate(() => { const q = __eigo.makeQ('ephon', 'apple'); return q.ans === 'a' && q.choicesId.includes('a') && q.choicesId.length === 3; }), 'はじめの おと：apple → a');
    await p.evaluate(() => __eigo.go('home')); await p.waitForTimeout(300);
    ok(await p.isVisible('[data-act=start][data-arg=review]'), 'きょうの ふくしゅう が でる（わすれかけた もの が ある とき）');
    const pts0 = await p.evaluate(() => S.points);
    await play('review', 3);
    ok(await p.evaluate(p0 => __eigo.view === 'result' && __eigo.quiz.n === 3 && __eigo.quiz.bonus >= 5 && S.daily.eigoRev === true && S.points > p0, pts0), 'ふくしゅう 3もん → 1日1かい ボーナス ⭐');
    await play('review', 3);
    ok(await p.evaluate(() => __eigo.quiz.bonus < 5), 'ふくしゅうの ボーナスは 1日 1かい だけ');
    ok(await p.evaluate(() => ['a_hellobubble', 'h_smilepin', 'o_hellotee', 'a_paintbrush', 'h_shapeband', 'f_shapesrug', 'a_wordcards', 'o_abcdress', 'w_wordsky', 'a_handbell', 'h_headphones', 'w_soundwave'].every(id => ITEM[id] && thumb(ITEM[id]).length > 50) && ['e3talk', 'e3count', 'e3sent', 'ephon'].every(t => [1, 2, 3].every(l => testItem(t + '-' + l)))), 'テストの ごほうび 12こ（え つき）');
    await p.evaluate(() => sessionStorage.setItem('moko-parent-ok', Date.now()));
    await p.goto(B + 'parent/index.html'); await p.waitForTimeout(1500);
    const en = await p.textContent('#encard').catch(() => '');
    ok(/大文字/.test(en) && /4 \/ 26/.test(en) && /ことば（ワールド3）/.test(en) && /Sorry/.test(en), '保護者レポートに 英語の 習得状況（文字・単語・文・苦手）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('22. モコの イングリッシュダンジョン（dungeon/）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(300);
    await p.evaluate(() => { closePop(); go('study'); });
    ok(await p.isVisible('a.study[href="dungeon/index.html"]'), 'おべんきょうの へやに ダンジョンの いりぐち');
    await p.goto(B + 'dungeon/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
    ok(await p.isVisible('#title') && /まだ/.test(await p.textContent('#tbest')), 'タイトル（さいこう とうたつ）');
    await p.click('#tGo'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => __dg.mode === 'play' && __dg.run.tut && !document.getElementById('guide').hidden && document.getElementById('guide').textContent.length < 40), 'はじめては チュートリアル（せつめいは 1ぎょう）');
    await p.evaluate(() => { __dg.fast = true; }); // テストでは せんとうの ひょうじを またない（ゆっくりは あとで たしかめる）
    ok(await p.evaluate(() => { const i = __dg.tutInfo(); return i.id === 'move' && i.dirs.join() === 'right' && document.querySelector('#pad [data-dir=right]').classList.contains('hint') && document.querySelector('#pad [data-dir=up]').classList.contains('off') && document.getElementById('bItems').classList.contains('off'); }), 'つぎに おす ボタンが ひかる（ほかは うすく）');
    ok(await p.evaluate(() => { const x0 = __dg.run.hero.x; const r1 = __dg.act({ t: 'move', dir: 'up' }), r2 = __dg.act({ t: 'wait' }); document.getElementById('bItems').click(); return r1 === null && r2 === null && __dg.run.hero.x === x0 && document.getElementById('ov').classList.contains('hide'); }), 'やること いがいは できない（ちがう やじるし・まつ・もちもの）');
    // ひかっている ところを たどって さいごまで
    const seen = new Set(), tutKinds = {}; let lookCard = false, calcLog = '';
    for (let k = 0; k < 200; k++) {
      const i = await p.evaluate(() => __dg.tutInfo()); if (!i) break; seen.add(i.id);
      if (!(await p.evaluate(() => document.getElementById('ov').classList.contains('hide')))) {
        await p.evaluate(() => { const b = document.querySelector('#ov .hint') || document.querySelector('#ov [data-act=close]'); if (b) b.click(); }); await p.waitForTimeout(80); continue;
      }
      if (i.id === 'look') { await p.evaluate(g => { const c = __dg.cam(); __dg.tapMap(c.ox + (g.x + 0.5) * c.t, c.oy + (g.y + 0.5) * c.t); }, i.goal); lookCard = await p.evaluate(() => /apple/.test(document.getElementById('ov').textContent) && /りんご/.test(document.getElementById('ov').textContent)); await p.click('#ov [data-act=close]'); continue; }
      if (i.btn) { if (i.id === 'attack' || i.id === 'bump') tutKinds[i.id] = 'btn'; await p.evaluate(id => document.getElementById(id).click(), i.btn); await p.waitForTimeout(80); if (i.btn === 'bAttack') calcLog = await p.textContent('#log'); continue; }
      if (i.dirs.length) { if ((i.id === 'attack' || i.id === 'bump') && i.adj) tutKinds[i.id] = 'dir'; await p.evaluate(d => __dg.act({ t: 'move', dir: d }), i.dirs[0]); if (i.id === 'attack' && !calcLog) calcLog = await p.textContent('#log'); continue; }
      break;
    }
    ok(lookCard, 'しるしの apple を タップで しょうさい カード（えいご・いみ）');
    ok(tutKinds.attack === 'btn' && tutKinds.bump === 'dir', 'こうげきは ボタン → つぎは やじるしで ぶつかって こうげき ' + JSON.stringify(tutKinds));
    ok(/slimeの HP\s+3 − \d ＝ \d/.test(calcLog), 'ダメージの けいさんしき（HP 3 − 3 ＝ 0 など） ' + calcLog);
    ok(['move', 'look', 'pickup', 'eat', 'attack', 'bump', 'key', 'box', 'bookpick', 'book', 'fire', 'swordpick', 'sword', 'stairs'].every(x => seen.has(x)), 'チュートリアル：ひかりを たどって ぜんぶの だんかい ' + [...seen].join(','));
    await p.click('#ov [data-act=dgStartReal]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => __dg.D.tutorialDone && __dg.run.floor === 1 && !__dg.run.tut && __dg.D.best === 1 && __dg.D.dex.apple && __dg.D.dex.fire), 'チュートリアル おわり → 1かい（ずかんに とうろく）');
    ok(await p.evaluate(() => !document.querySelector('#pad .off') && !document.querySelector('.acts .off') && __dg.act({ t: 'wait' }) !== null), 'ほんばんは じゆうに うごける');
    // カード・カメラ
    await p.evaluate(() => { const r = __dg.run; r.items.push({ uid: 9000, id: 'bread', x: r.hero.x, y: r.hero.y - 99 }); __dg.showCard('bread', {}); });
    await p.click('#ov [data-act=close]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.getElementById('ov').classList.contains('hide')), 'カードの「とじる」で とじる');
    const cam0 = await p.evaluate(() => { __dg.run.mons = []; const c = __dg.cam(); return [Math.round(c.ox), Math.round(c.oy)]; });
    const mv = async (dir, n = 1) => { for (let i = 0; i < n; i++) await p.evaluate(d => __dg.act({ t: 'move', dir: d }), dir); };
    await p.evaluate(() => { const r = __dg.run, R = r.map.rooms[0]; r.hero.x = R.x + (R.w >> 1); r.hero.y = R.y + (R.h >> 1); });
    const camA = await p.evaluate(() => { __dg.act({ t: 'wait' }); const c = __dg.cam(); return [Math.round(c.ox), Math.round(c.oy)]; });
    await p.waitForTimeout(500);
    const camB = await p.evaluate(() => { const c = __dg.cam(); return [Math.round(c.ox), Math.round(c.oy)]; });
    await p.evaluate(() => { const r = __dg.run, h = r.hero; for (const d of ['left', 'right']) { const dx = d === 'left' ? -1 : 1; if (r.map.tiles[h.y][h.x + dx] !== '#') { __dg.act({ t: 'move', dir: d }); __dg.act({ t: 'move', dir: d === 'left' ? 'right' : 'left' }); break; } } });
    await p.waitForTimeout(500);
    ok(await p.evaluate(c0 => { const c = __dg.cam(); return Math.round(c.ox) === c0[0] && Math.round(c.oy) === c0[1]; }, camB), 'あるいても マップは うごかない（はしに ちかい ときだけ ずれる）');
    // たからばこの なかみは いちど ゆかに でてくる（なにが でたか みえる。ふんで ひろう）
    ok(await p.evaluate(() => { const r = __dg.run, h = r.hero; r.mons = [];
      const d = Object.entries({ right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] }).find(([, [dx, dy]]) => r.map.tiles[h.y + dy][h.x + dx] !== '#' && !r.boxes.some(b => b.x === h.x + dx && b.y === h.y + dy));
      const [dir, [dx, dy]] = d; r.boxes.push({ x: h.x + dx, y: h.y + dy, open: false });
      r.inv = [{ uid: 9100, id: 'key', peek: false }]; let u = 9101; const fill = (id, n) => { for (let i = 0; i < n; i++) r.inv.push({ uid: u++, id, peek: false }); };
      const inv0 = r.inv.length, n0 = r.items.length; __dg.act({ t: 'move', dir });
      const dropped = r.items.slice(n0), bx = r.boxes[r.boxes.length - 1];
      return dropped.length >= 1 && dropped.every(i => !(i.x === h.x && i.y === h.y) && !(i.x === bx.x && i.y === bx.y)) && r.inv.length === inv0 - 1 /* かぎだけ へる */ && /ゆかに でてきた/.test(document.getElementById('log').textContent); }), 'たからばこの なかみは ゆかに でてくる（もちものには はいらない・モコや はこの うえには でない）');
    // てきを たおすと ⭐5（よばれた てき・ボスは なし）
    const kill = await p.evaluate(async () => { const r = __dg.run, h = r.hero, p0 = S.points, d = [[1, 0, 'right'], [-1, 0, 'left'], [0, 1, 'down'], [0, -1, 'up']].find(([dx, dy]) => r.map.tiles[h.y + dy][h.x + dx] !== '#' && !r.boxes.some(b => b.x === h.x + dx && b.y === h.y + dy));
      r.items = r.items.filter(i => !(i.x === h.x + d[0] && i.y === h.y + d[1]));
      r.mons = [{ uid: 9301, id: 'rat', x: h.x + d[0], y: h.y + d[1], hp: 1, maxhp: 1, atk: 0, exp: 1, tick: 0 }]; h.dir = d[2]; __dg.act({ t: 'attack' });
      await new Promise(res => setTimeout(res, 1200)); const p1 = S.points;
      r.mons = [{ uid: 9302, id: 'bee', x: h.x + d[0], y: h.y + d[1], hp: 1, maxhp: 1, atk: 0, exp: 1, tick: 0, summoned: true }]; __dg.act({ t: 'attack' });
      await new Promise(res => setTimeout(res, 1200)); return { one: p1 - p0, sum: S.points - p1 }; });
    ok(kill.one === 5 && kill.sum === 0, 'てきを たおすと ⭐5（よばれた てきは なし） ' + JSON.stringify(kill));
    // せんとうは ゆっくり：メッセージと けいさんしきを 1ぎょうずつ、その あいだは うごけない
    await p.evaluate(() => { __dg.fast = false; const r = __dg.run, h = r.hero; r.mons = [{ uid: 901, id: 'rat', x: h.x + 1, y: h.y, hp: 30, maxhp: 30, atk: 1, exp: 1, tick: 0 }]; h.dir = 'right'; window.__x = { hp: h.hp }; __dg.act({ t: 'attack' }); });
    const slow1 = await p.evaluate(() => ({ busy: __dg.busy, again: __dg.act({ t: 'attack' }), lines: document.querySelectorAll('#log div').length, hpShown: document.getElementById('hp').textContent }));
    await p.waitForTimeout(5400);
    const slow2 = await p.evaluate(() => ({ busy: __dg.busy, log: document.getElementById('log').textContent, hp: __dg.run.hero.hp, hpShown: document.getElementById('hp').textContent }));
    ok(slow1.busy && slow1.again === null && slow1.lines <= 2 && !slow2.busy && /モコの こうげき/.test(slow2.log) && /ratの HP/.test(slow2.log) && /モコの HP/.test(slow2.log) && slow2.hpShown.startsWith(slow2.hp + '/'), 'せんとうは 1ぎょうずつ ゆっくり（その あいだは そうさ できない） ' + JSON.stringify([slow1, slow2.busy, slow2.hpShown]));
    await p.evaluate(() => { const r = __dg.run, h = r.hero; r.mons = [{ uid: 902, id: 'bat', x: h.x + 1, y: h.y, hp: 1, maxhp: 5, atk: 1, exp: 1, tick: 0 }]; h.dir = 'right'; __dg.act({ t: 'attack' }); });
    const g1 = await p.evaluate(() => ({ ghosts: __dg.ghosts.length, alive: __dg.run.mons.length }));
    await p.waitForTimeout(3600);
    const g2 = await p.evaluate(() => ({ ghosts: __dg.ghosts.length, log: document.getElementById('log').textContent }));
    ok(g1.ghosts === 1 && g1.alive === 0 && g2.ghosts === 0 && /たおした/.test(g2.log), 'たおした てきは「たおした！」の ときに きえる（それまでは のこる）');
    await p.evaluate(() => { __dg.fast = true; __dg.run.mons = []; });
    // つかった・よめた
    await p.evaluate(() => { const r = __dg.run; r.inv.push({ uid: 999, id: 'apple', peek: false }); __dg.act({ t: 'use', uid: 999 }); });
    ok(await p.evaluate(() => __dg.D.dex.apple.used >= 2 && __dg.D.dex.apple.read >= 2), 'いみを みずに つかうと「よめた」');
    // ちゅうだん → つづきから
    const pos = await p.evaluate(() => [__dg.run.hero.x, __dg.run.hero.y, __dg.run.floor]);
    await p.goto(B + 'index.html'); await p.goto(B + 'dungeon/index.html'); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.isVisible('#tCont'), 'ちゅうだん → タイトルに「つづきから」');
    await p.click('#tCont'); await p.waitForTimeout(200); await p.evaluate(() => { __dg.fast = true; });
    ok(await p.evaluate(p0 => __dg.run.hero.x === p0[0] && __dg.run.hero.y === p0[1] && __dg.run.floor === p0[2], pos), 'つづきから（おなじ ばしょ）');
    // ボスの かい・⭐
    const pts0 = await p.evaluate(() => S.points);
    await p.evaluate(() => { for (let f = 1; f < 5; f++) { const r = __dg.run; r.stairs = { x: r.hero.x, y: r.hero.y }; __dg.goDown(); } closePop(); });
    ok(await p.evaluate(p0 => __dg.run.floor === 5 && __dg.run.mons.some(m => m.boss) && !__dg.run.stairs && __dg.D.best === 5 && S.points >= p0 + 4, pts0), 'かいだんで 5かい（ボス）へ・はじめて ついた かいで ⭐');
    await p.evaluate(() => { const r = __dg.run, b = r.mons.find(m => m.boss); b.hp = 1; r.mons = r.mons.filter(m => m === b); r.hero.x = b.x - 1; r.hero.y = b.y; r.hero.dir = 'right'; __dg.act({ t: 'attack' }); });
    await p.waitForTimeout(800);
    ok(await p.evaluate(p0 => __dg.run.bossDead && __dg.run.stairs && __dg.D.rewarded.boss.includes(5) && S.points >= p0 + 14, pts0), 'king slime を たおすと かいだん・⭐10');
    // ボスの あとは ふくしゅう テスト（5もん）→ ⭐・ことばの ちから → 6かい
    const pts5 = await p.evaluate(() => S.points);
    await p.evaluate(() => { const r = __dg.run; r.hero.x = r.stairs.x; r.hero.y = r.stairs.y; __dg.goDown(); });
    ok(await p.evaluate(() => __dg.run.floor === 5 && __dg.test && __dg.test.qs.length === 5 && /ふくしゅう テスト/.test(document.getElementById('ov').textContent)), '5かいの ボスの あと：ふくしゅう テスト（5もん）');
    await p.click('#ov [data-act=dgTestQ]');
    let sayOk = true;
    for (let i = 0; i < 5; i++) {
      // えいごを えらぶ もんだい（ja2en・pic2en）は せんたくしごとに 🔊
      sayOk = sayOk && await p.evaluate(() => { const q = __dg.test.qs[__dg.test.i], n = document.querySelectorAll('#ov .tq-say').length; return (q.type === 'ja2en' || q.type === 'pic2en') ? n === q.ch.length : n === 0; });
      const k = await p.evaluate(i => { const q = __dg.test.qs[__dg.test.i]; return i < 3 ? q.ch.indexOf(q.id) : q.ch.findIndex(x => x !== q.id); }, i);
      await p.click(`#ov [data-act=dgAns][data-arg="${k}"]`); await p.click('#ov [data-act=dgTestNext]'); await p.waitForTimeout(50);
    }
    ok(await p.evaluate(() => /3 \/ 5/.test(document.getElementById('ov').textContent) && __dg.run.power === 2 && __dg.run.tested === 5), 'テストの けっか 3/5 → ことばの ちから ＋2');
    ok(sayOk, 'えいごを えらぶ もんだいは せんたくしごとに 🔊（よみが きける）');
    await p.waitForTimeout(700);
    ok(await p.evaluate(p0 => S.points >= p0 + 3, pts5), 'せいかいの かずだけ ⭐');
    const lhN = await p.evaluate(async () => { await LH.flushed(); return (await LH.getAttempts({ subject: 'eigo', topic: 'dungeon' })).length; });
    ok(lhN >= 5, 'テストの こたえは 学習履歴（eigo / dungeon）へ ' + lhN);
    ok(await p.evaluate(() => Object.values(__dg.D.dex).some(d => d.tq > 0)), 'ずかんに テストの きろく');
    await p.click('#ov [data-act=dgTestDone]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => __dg.run.floor === 6 && __dg.run.power === 2 && /はなの どうくつ/.test(document.getElementById('log').textContent)), '6かいへ（はなの どうくつ・ことばの ちからは つづく）');
    // あたらしい まほう・アイテム・てき
    const mech = await p.evaluate(() => {
      const r = __dg.run, h = r.hero, R = r.map.rooms[0], o = {}; closePop();
      const reset = () => { r.mons = []; h.x = R.x + 1; h.y = R.y + 1; h.mp = 50; h.hp = h.maxhp; r.stuck = 0; };
      reset(); r.spells = ['ice', 'thunder', 'wind', 'light'];
      r.mons = [{ uid: 801, id: 'rat', x: h.x + 1, y: h.y, hp: 99, maxhp: 99, atk: 1, def: 0, exp: 1, tick: 0 }];
      __dg.act({ t: 'cast', id: 'ice' }); o.ice = r.mons[0].frozen === 2 && r.mons[0].hp < 99; // こおる（この ターンで 1 へる）
      reset(); r.mons = [{ uid: 802, id: 'rat', x: h.x + 1, y: h.y, hp: 99, maxhp: 99, atk: 1, def: 0, exp: 1, tick: 0 }, { uid: 803, id: 'bat', x: h.x, y: h.y + 1, hp: 99, maxhp: 99, atk: 1, def: 0, exp: 1, tick: 0 }];
      __dg.act({ t: 'cast', id: 'thunder' }); o.thunder = r.mons.every(m => m.hp < 99);
      reset(); r.mons = [{ uid: 804, id: 'rat', x: h.x + 1, y: h.y, hp: 9, maxhp: 9, atk: 1, def: 0, exp: 1, tick: 0 }];
      __dg.act({ t: 'cast', id: 'wind' }); o.wind = Math.abs(r.mons[0].x - h.x) > 1;
      reset(); r.seen = '0'.repeat(r.seen.length); __dg.act({ t: 'cast', id: 'light' }); o.light = !r.seen.includes('0');
      reset(); r.inv = [{ uid: 811, id: 'armor', peek: false }]; const d0 = r.hero.def; __dg.act({ t: 'equip', uid: 811 }); o.armor = r.equip.armor === 811;
      reset(); r.mons = [{ uid: 805, id: 'crab', x: h.x + 1, y: h.y, hp: 99, maxhp: 99, atk: 1, def: 3, exp: 1, tick: 0 }]; h.dir = 'right'; __dg.act({ t: 'attack' }); o.crab = /かたい/.test(document.getElementById('log').textContent);
      // ghost は かべを とおる
      reset(); let wx = -1, wy = -1; for (let y = 1; y < r.map.h - 1 && wx < 0; y++) for (let x = 1; x < r.map.w - 1; x++) if (r.map.tiles[y][x] === '#' && Math.abs(x - h.x) + Math.abs(y - h.y) > 2 && Math.abs(x - h.x) + Math.abs(y - h.y) <= 5) { wx = x; wy = y; break; }
      r.mons = [{ uid: 806, id: 'ghost', x: wx, y: wy, hp: 99, maxhp: 99, atk: 1, def: 0, exp: 1, tick: 0 }]; const g0 = Math.abs(wx - h.x) + Math.abs(wy - h.y);
      __dg.act({ t: 'wait' }); const gm = r.mons[0]; o.ghost = Math.abs(gm.x - h.x) + Math.abs(gm.y - h.y) < g0;
      // spider の いと
      reset(); r.stuck = 1; const x0 = h.x; __dg.act({ t: 'move', dir: 'down' }); o.web = h.x === x0 && h.y === R.y + 1 && r.stuck === 0;
      return o;
    });
    ok(Object.values(mech).every(Boolean), 'ice・thunder・wind・light・armor・crab・ghost・spider ' + JSON.stringify(mech));
    await p.evaluate(() => { const r = __dg.run; __dg.showCard('crab', { mon: { hp: 9, maxhp: 12, atk: 4 } }); });
    ok(await p.evaluate(() => /weak: thunder/.test(document.getElementById('ov').textContent)), 'てきの カードに えいごだけの「weak: thunder」');
    await p.evaluate(() => closePop());
    // rope で つぎの かいへ（ボスの かいでは つかえない）
    ok(await p.evaluate(async () => { const r = __dg.run; r.mons = []; r.inv = [{ uid: 821, id: 'rope', peek: false }]; __dg.act({ t: 'use', uid: 821 }); await new Promise(ok => setTimeout(ok, 700)); return r.floor === 7; }), 'rope で つぎの かいへ');
    // あるいても HPは もどらない・ふくろは べつべつ・つよい まほう・そうびの みため
    const v3 = await p.evaluate(() => {
      const r = __dg.run, h = r.hero, o = {}; closePop(); r.mons = [];
      h.hp = 5; for (let i = 0; i < 12; i++) __dg.act({ t: 'wait' }); o.noRegen = h.hp === 5;
      r.inv = []; for (let i = 0; i < 10; i++) r.inv.push({ uid: 7000 + i, id: 'apple', peek: false });
      const x = h.x, y = h.y; r.items = r.items.filter(i => !(i.x === x + 1 && i.y === y)); r.boxes = r.boxes.filter(b => !(b.x === x + 1 && b.y === y)); r.stairs = null;
      r.items.push({ uid: 7100, id: 'sword', x: x + 1, y });
      r.map.tiles[y] = r.map.tiles[y].slice(0, x + 1) + '.' + r.map.tiles[y].slice(x + 2);
      __dg.act({ t: 'move', dir: 'right' }); o.bags = r.inv.some(i => i.id === 'sword') && r.inv.filter(i => i.id === 'apple').length === 10;
      h.x = x; h.y = y; r.items.push({ uid: 7102, id: 'bread', x: x + 1, y }); __dg.act({ t: 'move', dir: 'right' }); o.foodFull = !r.inv.some(i => i.id === 'bread') && /たべもの」が いっぱい/.test(document.getElementById('log').textContent);
      r.inv.push({ uid: 7200, id: 'goldsword', peek: false }, { uid: 7201, id: 'silverarmor', peek: false }); const a0 = __dg.run.hero.atk;
      __dg.act({ t: 'equip', uid: 7200 }); __dg.act({ t: 'equip', uid: 7201 });
      o.equip = r.equip.weapon === 7200 && r.equip.armor === 7201 && document.getElementById('gear').querySelectorAll('canvas').length === 2;
      h.mp = 50; r.spells = ['fire', 'bigfire', 'widefire']; r.mons = [{ uid: 7301, id: 'rat', x: h.x + 1, y: h.y, hp: 99, maxhp: 99, atk: 1, def: 0, exp: 1, tick: 0 }, { uid: 7302, id: 'bat', x: h.x, y: h.y + 1, hp: 99, maxhp: 99, atk: 1, def: 0, exp: 1, tick: 0 }];
      const res = __dg.act({ t: 'cast', id: 'widefire' }); o.wide = r.mons.every(m => m.hp < 99) && res.ev.some(e => e.t === 'fx' && e.kind === 'aura' && e.tier === 3);
      r.mons = [];
      return o;
    });
    ok(Object.values(v3).every(Boolean), 'HPは あるいても もどらない・ふくろ べつべつ・gold sword/silver armor・wide fire ' + JSON.stringify(v3));
    await p.click('#bItems'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => !!document.querySelector('#ov .gearpanel canvas') && document.querySelectorAll('#ov .bagtabs:not(.sub) button').length === 3 && document.querySelectorAll('#ov .bagtabs.sub button').length === 3 && /gold sword/.test(document.querySelector('#ov .gslots').textContent)), 'もちもの：そうび（ぶき・たて・よろい）・たべもの・ほん/どうぐ、そうびがめんに モコの みため');
    await p.evaluate(() => { const r = __dg.run; r.inv.push({ uid: 7210, id: 'bigsword', peek: false }); });
    await p.click('#ov [data-act=dgBag][data-arg=weapon]'); await p.click('#ov [data-act=dgEquip][data-arg="7210"]'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => !document.getElementById('ov').classList.contains('hide') && __dg.run.equip.weapon === 7210 && /そうびちゅう/.test(document.getElementById('ov').textContent)), 'そうびしても もちものは とじない');
    await p.click('#ov [data-act=close]');
    // とおくの てきに まほう：えんしゅつと ダメージの あいだは てきを うごく まえの ばしょに かく
    const farR = await p.evaluate(async () => {
      while (__dg.busy) await new Promise(ok => setTimeout(ok, 100));
      const r = __dg.run, h = r.hero; __dg.fast = false; h.mp = 50; r.spells = ['fire']; closePop();
      const R = r.map.rooms.find(R => R.w >= 5) || r.map.rooms[0]; h.x = R.x; h.y = R.y + (R.h >> 1);
      r.map.tiles = r.map.tiles.map((row, y) => y === h.y ? row.split('').map((c, x) => Math.abs(x - h.x) <= 4 ? '.' : c).join('') : row);
      r.mons = [{ uid: 7601, id: 'rat', x: h.x + 3, y: h.y, hp: 99, maxhp: 99, atk: 1, def: 0, exp: 1, tick: 0 }];
      const res = __dg.act({ t: 'cast', id: 'fire' });
      const o = { cast: !!res, moved: r.mons[0].x !== h.x + 3, shown: (__dg.shownPos(7601) || {}).x === h.x + 3 };
      await new Promise(ok => setTimeout(ok, 1200)); o.during = (__dg.shownPos(7601) || {}).x === h.x + 3;
      while (__dg.busy) await new Promise(ok => setTimeout(ok, 100));
      o.after = !__dg.shownPos(7601); r.mons = []; __dg.fast = true; return o;
    });
    ok(Object.values(farR).every(Boolean), 'とおくの てきに まほう：えんしゅつ・ダメージの あいだは てきが うごかない ' + JSON.stringify(farR));
    // MPを かいふく する たべもの
    ok(await p.evaluate(() => { const r = __dg.run; r.inv.push({ uid: 7230, id: 'candy', peek: false }, { uid: 7231, id: 'bluepotion', peek: false }, { uid: 7232, id: 'potion', peek: false }); ACT.dgBag('food'); const t = document.getElementById('ov').textContent; r.inv = r.inv.filter(i => ![7230, 7231, 7232].includes(i.uid)); closePop(); return /MP ＋5/.test(t) && /MP ぜんぶ かいふく/.test(t) && /HP・MP ぜんぶ かいふく/.test(t); }), 'たべもの：MP かいふく・くすり にも こうかを ひょうじ');
    ok(await p.evaluate(() => { const r = __dg.run, h = r.hero; h.mp = 1; r.inv.push({ uid: 7220, id: 'juice', peek: false }); __dg.act({ t: 'use', uid: 7220 }); return h.mp === Math.min(h.maxmp, 13) && /MPが/.test(document.getElementById('log').textContent); }), 'juice で MPが かいふく');
    // まほうは まず あたる ところを みせる →「つかう」で つかう。えんしゅつ（spell）が ダメージより さき
    const aimR = await p.evaluate(async () => {
      const r = __dg.run, h = r.hero; h.mp = 50; r.spells = ['fire']; r.mons = [{ uid: 7401, id: 'rat', x: h.x + 1, y: h.y, hp: 99, maxhp: 99, atk: 0, def: 0, exp: 1, tick: 0 }];
      ACT.dgCast('fire'); const o = { aim: !!__dg.aim && !document.getElementById('aim').hidden && r.mons[0].hp === 99 && /ちかい てき/.test(document.getElementById('aim').textContent) };
      const res = __dg.act({ t: 'cast', id: 'fire' }); ACT.dgAimNo();
      const si = res.ev.findIndex(e => e.t === 'spell'), hi = res.ev.findIndex(e => e.t === 'fx' && e.kind === 'fire'); o.order = si >= 0 && hi > si;
      r.mons = []; r.spells = ['fire', 'bigfire', 'widefire']; return o;
    });
    ok(aimR.aim && aimR.order, 'まほう：さきに あたる ところ →「つかう」、えんしゅつ → ダメージ の じゅん ' + JSON.stringify(aimR));
    await p.waitForTimeout(3500); await p.click('#bMagic'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => { const row = document.querySelector('#ov .mrow'); return row && /fire/.test(row.textContent) && /big fire/.test(row.textContent) && /wide fire/.test(row.textContent); }), 'まほう：おなじ なかまを ならべて ひょうじ');
    await p.click('#ov [data-act=close]');
    // かたい てき・たからばこの ばしょ・おなじ そうび・Open, treasure box!
    const v4 = await p.evaluate(async () => {
      const G = await import('./js/game.js'), o = {};
      const r = __dg.run, h = r.hero; r.mons = [{ uid: 7501, id: 'turtle', x: h.x + 1, y: h.y, hp: 10, maxhp: 10, atk: 0, def: 0, exp: 1, tick: 0 }]; h.dir = 'right';
      const res = __dg.act({ t: 'attack' }); o.hard = r.mons[0] && r.mons[0].hp === 9 && /まほうで たおそう/.test(document.getElementById('log').textContent); r.mons = [];
      const hardIds = ['turtle', 'crab', 'snowman']; let noMagic = 0, withMagic = 0, boxBad = 0, boxes = 0;
      for (let i = 0; i < 60; i++) {
        const t = G.newRun(false); t.spells = []; G.enterFloor(t, 12); noMagic += t.mons.filter(m => hardIds.includes(m.id)).length;
        t.spells = ['fire']; G.enterFloor(t, 12); withMagic += t.mons.filter(m => hardIds.includes(m.id)).length;
        for (const b of t.boxes) { boxes++; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => G.tileAt(t, b.x + dx, b.y + dy) === ',')) boxBad++; }
      }
      o.hardAfterMagic = noMagic === 0 && withMagic > 0; o.box = boxes > 5 && boxBad === 0;
      r.inv = [{ uid: 7510, id: 'sword', peek: false }]; const x = h.x, y = h.y;
      r.items = r.items.filter(i => !(i.x === x + 1 && i.y === y)); r.boxes = r.boxes.filter(b => !(b.x === x + 1 && b.y === y)); r.stairs = null; r.mons = [];
      r.map.tiles[y] = r.map.tiles[y].slice(0, x + 1) + '.' + r.map.tiles[y].slice(x + 2);
      r.items.push({ uid: 7511, id: 'sword', x: x + 1, y }); __dg.act({ t: 'move', dir: 'right' });
      o.dup = r.inv.filter(i => i.id === 'sword').length === 1 && /もう もっている/.test(document.getElementById('log').textContent);
      h.x = x; h.y = y; r.boxes.push({ x: x + 1, y, open: false }); r.items = r.items.filter(i => i.uid !== 7511); r.inv.push({ uid: 7512, id: 'key', peek: false });
      const ob = __dg.act({ t: 'move', dir: 'right' }); o.open = ob.ev.some(e => e.t === 'bubble' && e.text === 'Open, treasure box!');
      return o;
    });
    ok(Object.values(v4).every(Boolean), 'かたい てきは 1だけ（まほうを おぼえてから でる）・たからばこは みちを ふさがない・おなじ そうびは ふえない・Open, treasure box! ' + JSON.stringify(v4));
    // 20かいの ボス → テスト → クリア ⭐30
    const pts20 = await p.evaluate(() => S.points);
    await p.evaluate(() => { for (let k = 0; k < 20 && __dg.run.floor < 20; k++) { const r = __dg.run; r.tested = r.floor; r.stairs = { x: r.hero.x, y: r.hero.y }; __dg.goDown(); } closePop(); });
    ok(await p.evaluate(() => __dg.run.floor === 20 && __dg.run.mons.some(m => m.id === 'bigdragon') && __dg.D.best === 20), '20かい：さいごの ボス big dragon');
    await p.evaluate(() => { const r = __dg.run, b = r.mons.find(m => m.boss); b.hp = 1; r.mons = [b]; r.hero.x = b.x - 1; r.hero.y = b.y; r.hero.dir = 'right'; __dg.act({ t: 'attack' }); });
    await p.waitForTimeout(300);
    // かいだんを とおくから タップ → あるいて いって「すすむ？」
    await p.evaluate(() => { closePop(); const r = __dg.run; r.hero.x = r.stairs.x - 3; r.hero.y = r.stairs.y; r.mons = []; const c = __dg.cam(); __dg.tapMap(c.ox + (r.stairs.x + 0.5) * c.t, c.oy + (r.stairs.y + 0.5) * c.t); });
    await p.waitForTimeout(1300);
    ok(await p.evaluate(() => { const r = __dg.run; return r.hero.x === r.stairs.x && r.hero.y === r.stairs.y && /すすむ/.test(document.getElementById('ov').textContent); }), 'ボスの あと：かいだんを タップすると あるいて いって「すすむ？」');
    await p.evaluate(async () => { const { WORDS } = await import('./js/data.js'); closePop(); const r = __dg.run; r.met = WORDS.map(w => w.id); r.hero.x = r.stairs.x; r.hero.y = r.stairs.y; __dg.goDown(); }); // ことばを ぜんぶ であった ことに（クリアがめんが ながく なる）
    ok(await p.evaluate(() => !!__dg.test), '20かいの あとも テスト');
    await p.click('#ov [data-act=dgTestQ]');
    for (let i = 0; i < 5; i++) { await p.click('#ov [data-act=dgAns][data-arg="0"]'); await p.click('#ov [data-act=dgTestNext]'); await p.waitForTimeout(50); }
    await p.click('#ov [data-act=dgTestDone]'); await p.waitForTimeout(800);
    ok(await p.evaluate(p0 => __dg.D.clears === 1 && __dg.run === null && __dg.D.rewarded.clear && /ダンジョン クリア/.test(document.getElementById('ov').textContent) && S.points >= p0 + 10 + 30, pts20), '20かい クリア（はじめては ⭐30）');
    ok(await p.evaluate(() => { const b = document.querySelector('#ov [data-act=dgTitle]').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }), 'ことばが たくさんでも「タイトルへ」が がめんの なかに ある');
    ok(await p.evaluate(() => S.owned.includes('a_dcape') && /ダンジョンの マント/.test(document.getElementById('ov').textContent)), '20かい クリアの きねん「ダンジョンの マント」（おうちの きせかえ）');
    // だい3かい：2ごの なまえの てき・えいごだけの ヒント（じゅうたん と かんばん）・weak
    const v3e = await p.evaluate(async () => {
      const G = await import('./js/game.js'), { WORD } = await import('./js/data.js'), o = {}; let two = 0, signs = 0, okSign = 0;
      const twoIds = ['bigslime', 'bluesnake', 'littlebat', 'angrywolf', 'reddragon'];
      for (let g = 0; g < 40; g++) { const t = G.newRun(false); t.spells = ['fire'];
        for (const f of [8, 12, 17]) { G.enterFloor(t, f); two += t.mons.filter(m => twoIds.includes(m.id)).length;
          const sg = t.items.find(i => i.id === 'sign'); if (!sg) continue; signs++;
          const m = sg.text.match(/^The (stairs are|key is) in the (RED|BLUE|YELLOW|GREEN|PINK|PURPLE) room\.$/); if (!m) continue;
          const col = m[2].toLowerCase(), ri = t.rugs.indexOf(col), R = t.map.rooms[ri], tgt = m[1] === 'key is' ? t.items.find(i => i.id === 'key') : t.stairs;
          if (R && tgt && tgt.x >= R.x && tgt.x < R.x + R.w && tgt.y >= R.y && tgt.y < R.y + R.h) okSign++; } }
      o.two = two > 0; o.sign = signs > 20 && okSign === signs;
      const t = G.newRun(false); G.enterFloor(t, 3); o.noSignEarly = !t.items.some(i => i.id === 'sign') && !t.rugs;
      // little bat は 2ほ
      const r = __dg.run; o.fast = !!WORD.littlebat.fast;
      return o;
    });
    ok(Object.values(v3e).every(Boolean), '2ごの なまえの てき（11かいから）・かんばん「The stairs are in the GREEN room.」と じゅうたんの いろが あう（6かいから） ' + JSON.stringify(v3e));
    // にかいめは せつめいを えらべる・たおれた とき
    await p.evaluate(() => __dg.toTitle()); await p.click('#tGo'); await p.waitForTimeout(200);
    ok(await p.isVisible('#ov [data-act=dgSkipTut]') && await p.isVisible('#ov [data-act=dgTut]'), '2かいめからは せつめいを「みる／とばす」');
    await p.click('#ov [data-act=dgSkipTut]'); await p.waitForTimeout(200);
    await p.evaluate(() => { const r = __dg.run, h = r.hero; h.hp = 1; r.mons = [{ uid: 777, id: 'rat', x: h.x + 1, y: h.y, hp: 6, maxhp: 6, atk: 9, exp: 1, tick: 0 }]; r.inv = []; __dg.act({ t: 'wait' }); });
    await p.waitForTimeout(800);
    ok(await p.evaluate(() => __dg.mode === 'over' && /たおれて/.test(document.getElementById('ov').textContent) && !__dg.D.run && __dg.D.best === 20 && Object.keys(__dg.D.dex).length > 3), 'たおれたら おしまい（ずかん・さいこう とうたつは のこる）');
    await p.evaluate(() => { __dg.toTitle(); });
    ok(/20かい/.test(await p.textContent('#tbest')), 'タイトルに さいこう とうたつ 20かい');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('23. はなまるスタンプ（パパ・ママから）');
  {
    const p = await page({ width: 820, height: 1180 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(600); await p.evaluate(() => closePop());
    ok(await p.evaluate(() => S.notes && S.notes.senders.length === 2 && S.notes.senders[0].name === 'パパ' && S.notes.senders[1].name === 'ママ' && Array.isArray(S.notes.list)), 'はじめは パパ・ママ（ふるい データにも つく）');
    await p.evaluate(() => go('settings')); await p.waitForTimeout(200);
    ok(await p.isVisible('[data-act=hmSend]'), 'せってい（おうちのひと よう）に「はなまるを おくる」');
    await p.click('[data-act=hmSend]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelectorAll('#ov [data-act=hmStamp]').length === 16), 'スタンプは 16しゅるい');
    ok(await p.evaluate(() => { const b = [...document.querySelectorAll('#ov .hm-days [data-act=hmDay]')]; return b.length === 7 && b[6].dataset.arg === hmToday() && b[0].dataset.arg === hmDayOff(-6) && /きのう/.test(b[5].textContent) && b[6].classList.contains('on'); }), 'どの日：1しゅうかん（6日まえ〜きょう）から えらべる');
    await p.click('#ov [data-act=hmStamp][data-arg=kin]'); await p.click('#ov [data-act=hmPre] >> nth=0'); await p.click('#ov [data-act=hmGo]'); await p.waitForTimeout(150);
    await p.click('#ov [data-act=hmSend]'); await p.click('#ov [data-act=hmFrom][data-arg=mama]'); await p.click('#ov [data-act=hmStamp][data-arg=heart]'); await p.fill('#hmText', '7のだん すごい！'); await p.click('#ov [data-act=hmGo]'); await p.click('#ov [data-act=hmClose]');
    ok(await p.evaluate(() => { const L = S.notes.list; return L.length === 2 && L[0].from === 'papa' && L[0].stamp === 'kin' && L[1].from === 'mama' && L[1].text === '7のだん すごい！' && L.every(n => !n.seen); }), 'パパと ママから おくれる（ひとことつき）');
    const pts = await p.evaluate(() => S.points);
    // おばあちゃんを ふやす・なまえを かえる
    await p.click('[data-act=hmAddSender]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => S.notes.senders.length === 3 && S.notes.senders[2].name === 'おばあちゃん'), 'おくる ひとを ふやせる（さいだい 4にん）');
    // こどもが ひらく
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    for (let k = 0; k < 12; k++) { await p.waitForTimeout(600); const t = await p.evaluate(() => document.getElementById('ov').textContent); if (/おてがみが とどいてるよ/.test(t)) break; await p.evaluate(() => { const b = document.querySelector('#ov .btns button'); if (b) b.click(); else closePop(); }); }
    ok(await p.evaluate(() => /おてがみが とどいてるよ/.test(document.getElementById('ov').textContent) && /2まい/.test(document.getElementById('ov').textContent)), 'おうちを ひらくと「おてがみが とどいてるよ！」');
    await p.click('#ov .btns [data-act=hmOpen]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!document.querySelector('#ov .hm-press svg') && /パパ より/.test(document.getElementById('ov').textContent) && S.notes.list[0].seen), 'スタンプが おされて「パパ より」');
    await p.click('#ov [data-act=hmNext]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => /7のだん すごい！/.test(document.getElementById('ov').textContent) && /ママ より/.test(document.getElementById('ov').textContent)), 'つぎの おてがみ（ママ・ひとこと）');
    await p.click('#ov [data-act=hmThanks]'); await p.waitForTimeout(200);
    ok(await p.evaluate(p0 => S.notes.list.every(n => n.seen) && S.points === p0, pts), 'ぜんぶ みた・⭐は ふえない');
    await p.click('[data-act=hmNote]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelectorAll('#ov .hm-c.has').length === 1 && /パパ 1こ/.test(document.getElementById('ov').textContent) && /ママ 1こ/.test(document.getElementById('ov').textContent)), 'はなまるノート（カレンダー・パパ ママの かず）');
    await p.click('#ov .hm-c.has'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.querySelectorAll('#ov .hm-dn').length === 2), 'その日の はなまるを おおきく みる');
    ok(await p.evaluate(() => { const d = new Date(), ym = d.getFullYear() + '-' + (d.getMonth() + 1); S.notes.list.push({ id: 'old1', from: 'papa', stamp: 'kin', text: '', day: ym + '-3', at: 1, seen: true }); hmDayView(hmDayOff(0).slice(0, 8) + '03'); return document.querySelectorAll('#ov .hm-dn').length === 1; }), 'まえの かたちの ひづけ（2026-12-3）も はなまるノートに でる');
    await p.evaluate(() => { closePop(); go('settings'); }); await p.click('[data-act=hmSend]'); await p.click('#ov .hm-days [data-act=hmDay] >> nth=1'); await p.click('#ov [data-act=hmGo]');
    ok(await p.evaluate(() => S.notes.list.at(-1).day === hmDayOff(-5)) && /がつ/.test(await p.textContent('#ov')), '5日まえの がんばりにも おくれる');
    await p.evaluate(() => closePop());
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('24. モコの ペット');
  {
    const p = await page({ width: 820, height: 1180 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    for (let k = 0; k < 12; k++) { await p.waitForTimeout(600); const t = await p.evaluate(() => document.getElementById('ov').textContent); if (/なにか とどいたよ/.test(t)) break; await p.evaluate(() => { const b = document.querySelector('#ov .btns button'); if (b) b.click(); else closePop(); }); }
    ok(await p.evaluate(() => /なにか とどいたよ/.test(document.getElementById('ov').textContent) && S.pet.eggs.length === 1 && S.pet.started), 'はじめは なぞの たまごが とどく');
    await p.evaluate(() => ACT.petClose()); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !!document.querySelector('.room .pet-in.egg') && /たまご 0\/3/.test(document.querySelector('.pet-mini').textContent)), 'おへやに たまご・アイコンに「たまご 0/3」');
    // もんだいを とくと ごはん と たまごが あたたまる（1もんで 1こ、5もんごとに +1、1日 3こまで）
    const fed = await p.evaluate(async () => {
      const rec = i => LH.recordAttempt({ questionInstanceId: 'pt' + i, questionKey: 'sansu:add:1+' + i, subject: 'sansu', topic: 'add1', isCorrect: true, attemptNumber: 1 });
      rec(0); await LH.flushed(); await petUpdate(); const o = { a: S.pet.stock, warm: S.pet.eggs[0].warm };
      for (let i = 1; i < 12; i++) rec(i); await LH.flushed(); await petUpdate(); o.b = S.pet.stock; o.warm2 = S.pet.eggs[0].warm; return o;
    });
    ok(fed.a === 1 && fed.warm === 1 && fed.b === 3 && fed.warm2 === 1, '1もんで ごはん 1こ・12もんで 3こ（1日 3こ まで）・たまごは 1日 1かい あたたまる ' + JSON.stringify(fed));
    // 3日めで かえる → なまえ
    await p.evaluate(() => { S.pet.eggs[0].warm = 3; save(); render(); document.querySelector('[data-act=petEgg]').click(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => /うごいてる/.test(document.getElementById('ov').textContent)), 'べんきょうした 日が 3日で たまごが うごく');
    await p.click('#ov [data-act=petHatchGo]'); await p.waitForTimeout(300); await p.fill('#petName', 'ぽち'); await p.click('#ov [data-act=petNameOk]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => S.pet.pets.length === 1 && S.pet.pets[0].name === 'ぽち' && !S.pet.eggs.length && /あかちゃん/.test(document.getElementById('ov').textContent)), 'かえって なまえを つける（あかちゃん）');
    // ごはんで そだつ：10で こども、30で おとな（きょうかで すがた）＋ つぎの たまご
    const grow = await p.evaluate(async () => {
      const pt = S.pet.pets[0], o = {}; S.pet.stock = 40;
      for (let i = 0; i < 10; i++) await ACT.petFeed(pt.id);
      o.child = pt.food === 10 && /こども/.test(document.getElementById('ov').textContent);
      for (let i = 0; i < 20; i++) await ACT.petFeed(pt.id);
      o.adult = pt.food === 30 && pt.form === 'sansu' && /おとな/.test(document.getElementById('ov').textContent) && S.pet.eggs.length === 1 && S.pet.stock === 10;
      return o;
    });
    ok(grow.child && grow.adult, 'ごはん 10で こども・30で おとな（さんすうの すがた）・つぎの たまご ' + JSON.stringify(grow));
    // あえない 日が つづくと さびしがる（よわらない）
    await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 3); S.pet.lastSeen = d.toISOString().slice(0, 10); save(); });
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    let lonely = false; for (let k = 0; k < 12 && !lonely; k++) { await p.waitForTimeout(600); const t = await p.evaluate(() => document.getElementById('ov').textContent); if (/さびしかったよ/.test(t)) lonely = true; else await p.evaluate(() => { const b = document.querySelector('#ov .btns button'); if (b) b.click(); else closePop(); }); }
    ok(lonely && await p.evaluate(() => S.pet.pets[0].food === 30), '3日 あえないと「さびしかったよ〜」（よわらない）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('25. まいにちの えほん');
  {
    const p = await page({ width: 820, height: 1180 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.pet.started = true; save(); render(); });
    ok(await p.evaluate(() => S.book.open === 0 && /えほん 0\//.test(document.querySelector('.bk-mini').textContent) && !document.querySelector('.bk-mini').classList.contains('on')), 'はじめは「えほん 0/7」');
    await p.evaluate(() => { dailyOf(S).sansu = 2; save(); render(); });
    ok(await p.evaluate(() => S.book.open === 1 && document.querySelector('.bk-mini').classList.contains('on')), 'もくひょうを 1つ たっせい → 1ページめが ひらく（NEW）');
    await p.evaluate(() => { closePop(); document.querySelector('[data-act=bkOpen]').click(); }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => /モコと なぞの たまご/.test(document.getElementById('ov').textContent) && /1 \/ 7/.test(document.getElementById('ov').textContent) && !!document.querySelector('#ov .bk-scene') && document.querySelector('#ov [data-act=bkPage][data-arg="1"]').disabled && /つづきは あした/.test(document.getElementById('ov').textContent)), 'よむ（え・ぶん・つづきは あした）');
    ok(await p.evaluate(() => { render(); return S.book.open === 1; }), 'おなじ日は もう ひらかない（1日 1ページ）');
    // 7日 たつと おしまい → ⭐5 → つぎの おはなしへ
    const fin = await p.evaluate(async () => {
      const pts = S.points; for (let i = 0; i < 6; i++) { S.book.last = '2000-01-0' + (i + 1); bookUpdate(); }
      const o = { open: S.book.open }; ACT.bkPage(6); await new Promise(r => setTimeout(r, 1100));
      o.fin = /おしまい/.test(document.getElementById('ov').textContent) && /まちへ おつかい/.test(document.getElementById('ov').textContent); o.star = S.points === pts + 5;
      S.book.last = '2000-02-01'; bookUpdate(); o.next = S.book.story === 1 && S.book.open === 1;
      return o;
    });
    ok(fin.open === 7 && fin.fin && fin.star && fin.next, '7ページ → おしまい（⭐5・つぎの おはなしの ちらみ）→ つぎの 日は つぎの おはなし ' + JSON.stringify(fin));
    await p.evaluate(() => ACT.bkShelf()); await p.waitForTimeout(150);
    ok(await p.evaluate(() => document.querySelectorAll('#ov .bk-b.done').length === 1 && document.querySelectorAll('#ov .bk-b.now').length === 1 && document.querySelectorAll('#ov .bk-b.lock').length === 1), 'ほんだな（よみおわった・よんでいる・まだ）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('25b. まいにち しんぶん（docs/shinbun-spec.md）');
  {
    const p = await page({ width: 390, height: 844 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.pet.started = true; save(); render(); });
    await p.evaluate(() => { window.__news = SB_NEWS.splice(0); render(); });   // ほんものの ニュースが のる 日 でも おなじ けっかに（ニュースの かくにんの あとで もどす）
    ok(await p.evaluate(() => !!document.querySelector('.minirow .sb-mini.on') && /NEW/.test(document.querySelector('.sb-mini').textContent)), 'おうちに しんぶんの アイコン（きょうの 分が まだ → NEW）');
    // データ：12がつ は まいにち きじ・ぜんぶの え の ぶひん が ある・ひらがな（かんじ なし）
    const data = await p.evaluate(() => {
      const r = {}, all = [...Object.values(SB_DAYS).flat(), ...Object.values(SB_SEKKI_ITEM), ...Object.values(SB_MONTH), ...SB_MONDAY.map(h => h.item), ...SB_NEWS];
      r.dec = ['01', '12'].every(m => [...Array(31)].every((_, i) => (SB_DAYS[m + '-' + String(i + 1).padStart(2, '0')] || []).length > 0));
      r.months = [...Array(12)].every((_, i) => !!SB_MONTH[i + 1]);
      r.parts = all.every(a => SB_BG[a.art.bg] && a.art.parts.every(q => SB_PART[q[0]]));
      r.kanji = all.filter(a => /[\u4e00-\u9fff]/.test(a.title + a.t.join('') + (a.s || []).join('') + (a.q ? a.q.q + a.q.c.join('') : ''))).map(a => a.id);
      r.quiz = all.every(a => !a.q || (a.q.c.length === 3 && a.q.a >= 0 && a.q.a < 3));
      r.ids = new Set(all.map(a => a.id)).size === all.length;
      r.toji = [2024, 2025, 2026, 2027].map(y => sbSekkiDay(y, 23)).join();
      r.shunbun = [2026, 2027].map(y => sbSekkiDay(y, 5)).join() + '/' + [2026, 2027].map(y => sbSekkiDay(y, 17)).join();
      r.d1222 = sbItems('2026-12-22').map(a => a.id).join(); r.d1221 = sbItems('2026-12-21').map(a => a.id).join(); r.jan = sbItems('2027-01-11').map(a => a.id).join() + '/' + sbItems('2027-01-05').map(a => a.id).join() + '/' + sbItems('2027-01-20').map(a => a.id).join() + '/' + sbItems('2027-02-15').map(a => a.id).join();
      return r;
    });
    ok(data.dec && data.months && data.parts && !data.kanji.length && data.quiz && data.ids, 'しんぶん の データ：1がつ・12がつ は まいにち・つきの たより 12・え の ぶひん・かんじ なし・クイズ ' + JSON.stringify(data));
    ok(data.toji === '21,21,22,22' && data.shunbun === '20,21/23,23' && data.d1222 === 'sk_toji,d1222' && data.d1221 === 'd1221' && data.jan === 'h_seijin,d0111/sk_shokan,d0105/sk_daikan,d0120/m02', 'こよみ の けいさん（とうじ・しゅんぶん・しゅうぶん）・せいじんの ひ（2ばんめの げつようび）・しょうかん／だいかん・その日 の きじ・きじ の ない 日は つきの たより ' + JSON.stringify(data));
    // ひらく → よむ → はんこ（⭐1）→ もう いちど は ふえない
    await p.evaluate(() => { closePop(); document.querySelector('.sb-mini').click(); }); await p.waitForTimeout(300);
    const t0 = await p.evaluate(() => ({ pts: S.points, mast: /モコ しんぶん/.test(document.getElementById('ov').textContent), arts: document.querySelectorAll('#ov .sb-art .sb-scene').length, next: document.querySelector('#ov [data-act=sbGo][data-arg="1"]').disabled, start: S.shinbun.start }));
    ok(t0.mast && t0.arts >= 1 && t0.next && /-01$/.test(t0.start), 'きょうの しんぶん（え・みだし。あしたは まだ よめない。たなは その月の 1日から）' + JSON.stringify(t0));
    { const r0 = await p.evaluate(() => { const b = document.querySelector('#ov [data-act=sbStamp]'); const dis = b.disabled; ACT.sbStamp(); return { dis, read: !!S.shinbun.read[sbToday()] }; });   // よむ まえ は おせない（◀ で つぎつぎ おして ぜんぶ よんだ に ならない）
      ok(r0.dis && !r0.read, 'しんぶん：ひらいて すぐ は「よんだ！」が おせない（さいごまで よんでから）' + JSON.stringify(r0)); }
    await p.evaluate(() => { shinbunOpen(); sbReady(sbCur); document.querySelector('#ov [data-act=sbStamp]').click(); }); await p.waitForTimeout(200);
    const t1 = await p.evaluate(() => ({ pts: S.points, read: !!S.shinbun.read[sbToday()], stamp: !!document.querySelector('#ov .sb-stamp'), mini: document.querySelector('.sb-mini') }));
    ok(t1.pts === t0.pts + 1 && t1.read && t1.stamp, 'よんだ！ → はんこ ＋ ⭐1');
    await p.evaluate(() => { ACT.sbClose(); }); await p.waitForTimeout(100);
    ok(await p.evaluate(() => !document.querySelector('.sb-mini').classList.contains('on')), 'よんだら アイコンは ひからない');
    // クイズ（12/21：まちがい → もういちど → せいかい。きょう で ない 日 は ⭐ なし）・まえの 日 を よむ
    const q = await p.evaluate(() => { const pts = S.points; S.shinbun.start = '2026-12-01'; shinbunOpen('2026-12-21'); const ttl = document.querySelector('#ov .sb-ttl').textContent; shinbunAns(1); const miss = /もういちど/.test(document.querySelector('#ov .sb-qr').textContent); shinbunAns(0); const ok2 = /せいかい/.test(document.querySelector('#ov .sb-qr').textContent); sbReady(sbCur); ACT.sbStamp(); return { ttl, miss, ok2, pts: S.points - pts, read: !!S.shinbun.read['2026-12-21'] }; });
    ok(q.ttl === 'かいぶんの ひ' && q.miss && q.ok2 && q.pts === 0 && q.read, 'まえの 日 も よめる・クイズ（まちがえても もういちど）・まえの 日 は はんこ だけ ' + JSON.stringify(q));
    // ニュース：でた日 から 3日 のる・たなの ニュース いちらん
    const nw = await p.evaluate(() => { const t = sbToday(), real = [...(window.__news || []), ...SB_NEWS.splice(0)]; /* ほんものの ニュースの 日づけに さゆう されない ように、テスト用 だけで 3日を たしかめて から もどす */ SB_NEWS.push({ id: 'ntest', date: sbAdd(t, -2), title: 'テスト ニュース', t: ['テストの ニュース だよ。'], art: { bg: 'sky', parts: [['star', 160, 80, 1]] } }); const o = { today: sbArticles(t)[0].kind === 'news', gone: !sbArticles(sbAdd(t, 1)).some(a => a.kind === 'news') }; render(); o.badge = /!/.test(document.querySelector('.sb-mini').textContent); SB_NEWS.unshift(...real); render(); shinbunShelf(); o.list = /テスト ニュース/.test(document.getElementById('ov').textContent); /* たなに でる 月（きょうの 月）の はんこの かず */ const rd = Object.keys(S.shinbun.read).filter(k => k.slice(0, 7) === t.slice(0, 7)).length; o.cal = rd >= 1 && document.querySelectorAll('#ov .sb-c.read').length >= rd; return o; });
    ok(Object.values(nw).every(Boolean), 'モコ ニュース：でた日 から 3日・アイコンに「!」・たなの いちらん・カレンダー に はんこ ' + JSON.stringify(nw));
    // はんこ 10こ で きしゃの ぼうし
    const rw = await p.evaluate(() => { const B = S.shinbun; for (let i = 1; i <= 9; i++) B.read['2026-11-0' + i] = 1; delete B.read['2026-12-20']; shinbunOpen('2026-12-20'); sbReady(sbCur); ACT.sbStamp(); return { n: Object.keys(B.read).length, got: B.got.slice(), own: S.owned.includes('h_press'), msg: /きしゃの ぼうし/.test(document.getElementById('ov').textContent) }; });
    ok(rw.got.includes(10) && rw.own && rw.msg, 'はんこ 10こ で「きしゃの ぼうし」 ' + JSON.stringify(rw));
    // ほぞん（よみこみなおしても のこる）
    await p.reload(); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !!S.shinbun.read['2026-12-21'] && S.shinbun.got.includes(10) && S.shinbun.quiz['2026-12-21'] === 1), 'よみこみなおしても はんこ が のこる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('22b. たからさがしダンジョン（dungeon/ の たからさがし）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'dungeon/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 });
    ok(await p.evaluate(() => /20かいを クリア/.test(document.getElementById('tTreasure').textContent)), 'たからさがしは 20かい クリアまで かぎ');
    await p.click('#tTreasure'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => /20かいまで クリア/.test(document.getElementById('ov').textContent) && !document.querySelector('#ov [data-act=dgTGo]')), 'まだ はいれない（せつめいだけ）');
    // えいごの ダンジョンを とちゅうに して おく（たからさがしと べつに のこる）
    await p.evaluate(() => { closePop(); __dg.D.tutorialDone = true; __dg.D.rewarded.clear = true; __dg.start(false); __dg.fast = true; __dg.toTitle(); });
    const enRun = await p.evaluate(() => !!__dg.D.run && __dg.D.run.mode !== 'treasure');
    await p.click('#tTreasure'); await p.waitForTimeout(150); await p.click('#ov [data-act=dgTGo]'); await p.waitForTimeout(300);
    ok(enRun && await p.evaluate(() => { const r = __dg.run, eq = r.inv.find(i => i.uid === r.equip.weapon); return r.mode === 'treasure' && eq && eq.id === 'sword' && r.inv.filter(i => i.id === 'apple').length === 2 && r.inv.some(i => i.id === 'magicbook') && __dg.D.run && __dg.D.run.mode !== 'treasure' && __dg.D.treasure.run === __dg.run; }), 'たからさがし スタート（sword・apple 2こ・magic book）、えいごの ちゅうだんは のこる');
    await p.evaluate(() => { __dg.fast = true; });
    // たからばこから カード → めくる → NEW!
    const box = await p.evaluate(async () => {
      const r = __dg.run, h = r.hero; r.mons = [];
      r.map.tiles[h.y] = r.map.tiles[h.y].slice(0, h.x + 1) + '.' + r.map.tiles[h.y].slice(h.x + 2);
      for (let k = 0; k < 30; k++) { r.items = r.items.filter(i => !(i.x === h.x + 1 && i.y === h.y)); r.boxes = [{ x: h.x + 1, y: h.y, open: false }]; r.inv.push({ uid: 8000 + k, id: 'key', peek: false }); const res = __dg.act({ t: 'move', dir: 'right' }); if (res.ev.some(e => e.t === 'treasure')) return true; }
      return false;
    });
    await p.waitForTimeout(700);
    ok(box && await p.evaluate(() => !!document.querySelector('#ov .flip') && Object.keys(__dg.D.treasure.cards).length >= 1), 'たからばこから カード（うらむきで でる）');
    await p.click('#ov .flip'); await p.waitForTimeout(800);
    ok(await p.evaluate(() => /NEW!/.test(document.getElementById('ov').textContent) && document.querySelector('#ov .flip.open .tcard')), 'タップで めくる → NEW!');
    ok(await p.evaluate(() => { const b = document.querySelector('#ov [data-act=dgRevealSay]'); if (!b) return false; b.click(); b.click(); return !!document.querySelector('#ov [data-act=dgRevealSay]'); }), 'カードの「🔊 きく」で なんかいでも きける');
    ok(await p.evaluate(async () => { const G = await import('./js/game.js'); let bad = 0;
      for (let g = 0; g < 80; g++) { const t = G.newRun(false, g % 2 ? 'treasure' : 'english'); for (const f of [1, 3, 6, 8, 12, 17]) { G.enterFloor(t, f); bad += t.items.filter(i => t.boxes.some(b => b.x === i.x && b.y === i.y)).length; } }
      const t = G.newRun(false, 'treasure'); t.boxes = [{ x: t.hero.x + 1, y: t.hero.y, open: false }]; t.items.push({ uid: 7800, id: 'key', x: t.hero.x + 1, y: t.hero.y }); G.unstackBoxes(t);
      const k = t.items.find(i => i.uid === 7800); return bad === 0 && !(k.x === t.hero.x + 1 && k.y === t.hero.y); }), 'かぎ・アイテムは たからばこと おなじ マスに ならない（まえの ほぞんも なおす）');
    ok(await p.evaluate(async () => { const G = await import('./js/game.js'), r = __dg.run, inv0 = r.inv; r.inv = Array.from({ length: 8 }, (_, i) => ({ uid: 7700 + i, id: 'rope', peek: false })); const ok = G.bagRoom(r, 'key') && !G.bagRoom(r, 'torch'); r.inv = inv0; return ok; }), 'かぎは ふくろが いっぱいでも ひろえる');
    for (let k = 0; k < 4 && await p.$('#ov [data-act=dgRevealNext]'); k++) { await p.click('#ov [data-act=dgRevealNext]'); await p.waitForTimeout(500); if (await p.$('#ov .flip:not(.open)')) { await p.click('#ov .flip'); await p.waitForTimeout(700); } }
    // ダブり → かけら、3まい そろうと もじバッジ
    const v = await p.evaluate(async () => {
      const T = await import('./js/treasure.js'), { CARDS } = await import('./js/cards.js'), TD = __dg.D.treasure, o = {};
      CARDS.filter(c => c.rare === 1).forEach(c => { TD.cards[c.id] = TD.cards[c.id] || { n: 1, first: 1 }; }); // ★ を ぜんぶ もっている → つぎの ★ は かならず ダブり
      const sh0 = TD.shards, res = T.giveCard(1, __dg.run);
      o.shards = !res.isNew && TD.shards === sh0 + 1 && TD.cards[res.card.id].n >= 2;
      TD.cards.Z1 = { n: 1, first: 1 }; TD.cards.Z2 = { n: 1, first: 1 };
      CARDS.filter(c => c.rare === 3 && c.id !== 'Z3').forEach(c => { TD.cards[c.id] = TD.cards[c.id] || { n: 1, first: 1 }; });
      for (let k = 0; k < 40 && !TD.cards.Z3; k++) T.giveCard(3, __dg.run); o.badge = !!TD.cards.Z3 && TD.badges.includes('Z');
      closePop(); return o;
    });
    ok(v.shards && v.badge, 'ダブりは きらきらの かけら・3まい そろうと もじバッジ ' + JSON.stringify(v));
    await p.waitForTimeout(400); await p.evaluate(() => closePop());
    // ボスは ★★いじょう、テストは ない
    const boss = await p.evaluate(() => {
      const T = __dg.run; for (let f = 1; f < 5; f++) { T.stairs = { x: T.hero.x, y: T.hero.y }; __dg.goDown(); } closePop();
      const r = __dg.run, b = r.mons.find(m => m.boss); b.hp = 1; r.mons = [b]; r.hero.x = b.x - 1; r.hero.y = b.y; r.hero.dir = 'right';
      const res = __dg.act({ t: 'attack' }), tr = res.ev.find(e => e.t === 'treasure');
      return { floor: r.floor, rare: tr && tr.rare, hp: b.maxhp };
    });
    ok(boss.floor === 5 && boss.rare >= 2, 'たからさがしの ボスは ★★いじょうの カード ' + JSON.stringify(boss));
    for (let k = 0; k < 6; k++) { await p.waitForTimeout(450); if (await p.$('#ov .flip:not(.open)')) { await p.click('#ov .flip'); await p.waitForTimeout(700); } if (await p.$('#ov [data-act=dgRevealNext]')) await p.click('#ov [data-act=dgRevealNext]'); }
    await p.evaluate(() => { closePop(); const r = __dg.run; r.hero.x = r.stairs.x; r.hero.y = r.stairs.y; __dg.goDown(); });
    ok(await p.evaluate(() => __dg.run.floor === 6 && !__dg.test), 'たからさがしは ふくしゅう テストなしで 6かいへ');
    // かくし部屋：あやしい かべを「しらべる」→ とびらの クイズ → せいかいで ひらく／まちがいは 5ターン しまる
    const prep = await p.evaluate(() => {
      let r = __dg.run; for (let k = 0; k < 40 && r.secrets.length < 1; k++) { r.stairs = { x: r.hero.x, y: r.hero.y }; r.tested = r.floor; __dg.goDown(); r = __dg.run; } closePop();
      const s = r.secrets[0], d = s.door, o = [[0, -1, 'down'], [0, 1, 'up'], [-1, 0, 'right'], [1, 0, 'left']].map(([dx, dy, dir]) => [d.x + dx, d.y + dy, dir]).find(([x, y]) => r.map.tiles[y][x] !== '#');
      r.mons = []; r.hero.x = o[0]; r.hero.y = o[1]; r.hero.dir = o[2]; s.kind = 'word'; return { n: r.secrets.length, wall: r.map.tiles[s.y][s.x] === '#' };
    });
    ok(prep.n >= 1 && prep.wall, 'たからさがしの かいに かくし部屋（まだ かべ）');
    ok(await p.evaluate(() => document.getElementById('bWait').textContent === 'しらべる'), 'たからさがしでは「まつ」が「しらべる」');
    await p.waitForTimeout(500); await p.evaluate(() => closePop()); // かいを うつった ときの ボスの おしらせ など
    await p.click('#bWait'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => /ことばの とびら/.test(document.getElementById('ov').textContent) && document.querySelectorAll('#ov [data-act=dgQzAns]').length === 3), '「しらべる」→ とびらの クイズ');
    // まちがえる → 5ターン しまる
    const wrong = await p.evaluate(async () => { const T = await import('./js/treasure.js'), q = T.quizState(); return (q.answer + 1) % 3; });
    await p.click(`#ov [data-act=dgQzAns][data-arg="${wrong}"]`); await p.waitForTimeout(100); await p.click('#ov [data-act=dgQzDone]'); await p.waitForTimeout(150);
    const lk = await p.evaluate(() => { const r = __dg.run, s = r.secrets[0], o = { locked: s.lock === r.turn + 5 && !s.open }; const res = __dg.act({ t: 'search' }); o.msg = /しまっている/.test(document.getElementById('log').textContent) && !res.ev.some(e => e.t === 'quiz'); s.lock = 0; return o; });
    ok(lk.locked && lk.msg, 'まちがいは とびらが 5ターン しまる ' + JSON.stringify(lk));
    // せいかい → かくし部屋が ひらいて カード
    const pts0 = await p.evaluate(() => S.points);
    await p.click('#bWait'); await p.waitForTimeout(500);
    const right = await p.evaluate(async () => { const T = await import('./js/treasure.js'); return T.quizState().answer; });
    await p.click(`#ov [data-act=dgQzAns][data-arg="${right}"]`); await p.waitForTimeout(100); await p.click('#ov [data-act=dgQzDone]'); await p.waitForTimeout(200);
    ok(await p.evaluate(p0 => { const r = __dg.run, s = r.secrets[0]; return s.open && r.map.tiles[s.y][s.x] !== '#' && r.map.tiles[s.door.y][s.door.x] !== '#' && r.items.some(it => it.id === 'tcard' && it.x >= s.x && it.x < s.x + s.w && it.y >= s.y && it.y < s.y + s.h) && S.points >= p0 + 1; }, pts0), 'せいかいで かくし部屋が ひらく（なかに カード・⭐）');
    // とびらの クイズの こたえは 学習履歴へ（eigo / treasure）
    await p.evaluate(async () => { const r = __dg.run; r.secrets.push({ x: 1, y: 1, w: 3, h: 3, door: { x: 0, y: 0 }, open: true, lock: 0, kind: 'letter' }); r.secrets[r.secrets.length - 1].open = false; __dg.startQuiz(r.secrets.length - 1); });
    await p.waitForTimeout(150); await p.click('#ov [data-act=dgQzAns] >> nth=0'); await p.waitForTimeout(100); await p.click('#ov [data-act=dgQzDone]');
    const lhT = await p.evaluate(async () => { await LH.flushed(); return (await LH.getAttempts({ subject: 'eigo', topic: 'treasure' })).length; });
    ok(lhT >= 1, 'とびらの クイズは 学習履歴（eigo / treasure）へ ' + lhT);
    await p.evaluate(() => { const r = __dg.run; r.secrets.pop(); r.mons = []; closePop(); });
    // 第3段階：えいごだけの ヒント・きんの とびらと かくしボス・もじあつめ・わな・weak
    const p3 = await p.evaluate(async () => {
      const G = await import('./js/game.js'), o = {}; closePop();
      const r = __dg.run, h = r.hero, keep = { floor: r.floor };
      const beside = d => [[0, -1, 'down'], [0, 1, 'up'], [-1, 0, 'right'], [1, 0, 'left']].map(([dx, dy, dir]) => [d.x + dx, d.y + dy, dir]).find(([x, y]) => r.map.tiles[y][x] !== '#');
      const go = d => { const b = beside(d); h.x = b[0]; h.y = b[1]; h.dir = b[2]; };
      // 12かいを つくりなおして ためす
      let tries = 0; do { G.enterFloor(r, 12); tries++; } while (tries < 80 && !(r.secrets.some(s => s.kind === 'hint') && r.secrets.length >= 2));
      r.mons = []; G.updateSeen(r);
      const hs = r.secrets.find(s => s.kind === 'hint');
      o.sign = r.items.some(i => i.id === 'sign' && /Look at the (RED|BLUE|YELLOW) torch\./.test(i.text)) && hs.torches.length === 3;
      const dec = hs.torches.find(t => !(t.x === hs.door.x && t.y === hs.door.y)); go(dec); __dg.act({ t: 'search' });
      o.wrong = hs.lock > r.turn && !hs.open; hs.lock = 0;
      go(hs.door); __dg.act({ t: 'search' }); o.right = hs.open;
      // きんの とびら → かくしボス → ★★★
      const gs = { x: 2, y: 2, w: 3, h: 3, door: { x: 0, y: 0 }, open: false, lock: 0, kind: 'gold' }; const any = r.secrets.find(s => !s.open && s !== hs) || hs; Object.assign(gs, { x: any.x, y: any.y, w: any.w, h: any.h, door: any.door }); any.open = true; any.kind = 'x'; r.secrets.push(gs);
      if (gs.open === false) { const rows = r.map.tiles.map(t => t.split('')); for (let y = gs.y; y < gs.y + gs.h; y++) for (let x = gs.x; x < gs.x + gs.w; x++) rows[y][x] = '#'; rows[gs.door.y][gs.door.x] = '#'; r.map.tiles = rows.map(t => t.join('')); }
      go(gs.door); r.inv = r.inv.filter(i => i.id !== 'goldkey'); __dg.act({ t: 'search' }); o.needKey = !gs.open;
      r.inv.push({ uid: 7900, id: 'goldkey', peek: false }); __dg.act({ t: 'search' });
      const hb = r.mons.find(m => ['treasuredragon', 'crystalgolem', 'shadowking'].includes(m.id)); o.hboss = gs.open && !!hb && !r.inv.some(i => i.id === 'goldkey');
      const weak = G.WORDS ? null : null; const hp0 = hb.hp; r.spells = ['fire', 'ice', 'thunder']; h.mp = 99;
      hb.x = h.x; hb.y = h.y; const tx = h.x + 1; h.x = h.x - 1 >= 0 ? h.x : h.x; // そのまま
      o.hbossId = hb.id;
      hb.hp = 1; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [hb.x + dx, hb.y + dy]).find(([x, y]) => r.map.tiles[y][x] !== '#');
      r.mons = [hb]; h.x = nb[0]; h.y = nb[1]; const res = __dg.act({ t: 'attack' });
      o.hbossCard = res.ev.some(e => e.t === 'treasure' && e.rare === 3) && r.hbossDone;
      // もじあつめ
      const cs = { x: any.x, y: any.y, w: any.w, h: any.h, door: any.door, open: false, lock: 0, kind: 'collect', card: 'C1', word: 'cup' }; r.secrets.push(cs); const ci = r.secrets.length - 1;
      r.letters = [{ sid: ci, letter: 'c' }, { sid: ci, letter: 'u' }]; r.mons = []; go(cs.door); let e1 = __dg.act({ t: 'search' }); o.collectWait = !e1.ev.some(e => e.t === 'quiz');
      r.letters.push({ sid: ci, letter: 'p' }); e1 = __dg.act({ t: 'search' }); o.collectQuiz = e1.ev.some(e => e.t === 'quiz' && e.kind === 'collect');
      await new Promise(res => setTimeout(res, 400)); closePop(); __dg.startQuiz(ci); o.collectUI = /もじあつめの とびら/.test(document.getElementById('ov').textContent) && document.querySelectorAll('#ov [data-act=dgQzTile]').length === 3; closePop();
      // わな：しらべる で みつける・ねむり（おとしあなは なし。まえの ほぞんの おとしあなも ねむりに なる）
      r.traps = [{ x: h.x + 1, y: h.y, kind: 'sleep', found: false }]; r.map.tiles[h.y] = r.map.tiles[h.y].slice(0, h.x + 1) + '.' + r.map.tiles[h.y].slice(h.x + 2); r.items = r.items.filter(i => !(i.x === h.x + 1 && i.y === h.y)); r.boxes = r.boxes.filter(b => !(b.x === h.x + 1 && b.y === h.y)); r.secrets = []; r.stairs = null;
      __dg.act({ t: 'search' }); o.trapFound = r.traps[0].found;
      r.traps[0].found = false; const x0 = h.x; __dg.act({ t: 'move', dir: 'right' }); const x1 = h.x; __dg.act({ t: 'move', dir: 'right' }); o.sleep = x1 === x0 + 1 && h.x === x1 && r.stuck === 1;
      r.stuck = 0; r.traps = [{ x: h.x - 1, y: h.y, kind: 'pit', found: false }]; const f0 = r.floor; __dg.act({ t: 'move', dir: 'left' });
      await new Promise(res => setTimeout(res, 800)); o.oldPitSleeps = __dg.run.floor === f0 && r.stuck === 2 && r.traps[0].kind === 'sleep'; r.stuck = 0;
      const src = await (await fetch('js/game.js')).text(); o.noPitSrc = /function placeTraps/.test(src) && !/'pit'/.test(src.match(/function placeTraps[\s\S]*?\n}/)[0]);
      return o;
    });
    ok(Object.values(p3).every(v => v !== false), 'えいごだけの ヒント（かんばん・いろの たいまつ）・きんの とびら → かくしボス → ★★★・もじあつめ・わな ' + JSON.stringify(p3));
    for (let k = 0; k < 6; k++) { await p.waitForTimeout(450); if (await p.$('#ov .flip:not(.open)')) { await p.click('#ov .flip'); await p.waitForTimeout(700); } if (await p.$('#ov [data-act=dgRevealNext]')) await p.click('#ov [data-act=dgRevealNext]'); }
    await p.evaluate(() => closePop());
    // weak は 2ばい
    ok(await p.evaluate(() => { const r = __dg.run, h = r.hero; r.mons = [{ uid: 7950, id: 'treasuredragon', x: h.x + 1, y: h.y, hp: 500, maxhp: 500, atk: 0, exp: 1, tick: 0, hboss: true, frozen: 9 }]; r.spells = ['fire', 'ice']; h.mp = 99; h.dir = 'right';
      __dg.act({ t: 'cast', id: 'fire' }); const d1 = 500 - r.mons[0].hp; const hp1 = r.mons[0].hp; __dg.act({ t: 'cast', id: 'ice' }); const d2 = hp1 - r.mons[0].hp; r.mons = []; return d2 >= 2 * 6 && /weak/.test(document.getElementById('log').textContent); }), 'かくしボスは weak の まほうが 2ばい');
    // カードガチャ：かけら 10こで 1かい、10かいめは ★★いじょう
    await p.evaluate(() => closePop());
    const gres = await p.evaluate(async () => {
      const T = await import('./js/treasure.js'), TD = __dg.D.treasure, o = {}; TD.shards = 100; TD.gacha = { pulls: 0, pity: 0 };
      const r0 = Math.random; let rares = [];
      Math.random = () => 0.99; // ★ ばかり でる ように
      for (let i = 0; i < 10; i++) { T.gachaPop(); T.gachaGo(); rares.push(T.gachaLast()); await new Promise(res => setTimeout(res, 950)); closePop(); }
      Math.random = r0; T.gachaBack(); closePop();
      o.cost = TD.gacha.pulls === 10 && TD.shards < 100; /* ダブりで かけらが すこし もどる */ o.pity = rares.slice(0, 9).every(x => x === 1) && rares[9] >= 2; o.rares = rares.join('');
      return o;
    });
    ok(gres.cost && gres.pity, 'カードガチャ（かけら 10こで 1かい・10かいめは ★★いじょう かくてい） ' + JSON.stringify(gres));
    // コンプリートで きねんの かんむり
    ok(await p.evaluate(async () => { const T = await import('./js/treasure.js'), { CARDS } = await import('./js/cards.js'), TD = __dg.D.treasure; CARDS.forEach(c => { if (c.id !== 'Z3') TD.cards[c.id] = TD.cards[c.id] || { n: 1, first: 1 }; }); delete TD.cards.Z3; TD.rewarded.complete = false;
      for (let k = 0; k < 40 && !TD.cards.Z3; k++) T.giveCard(3, null); closePop(); return TD.rewarded.complete && S.owned.includes('h_treasure'); }), '78まい コンプリートで きねんの「たからさがしの かんむり」');
    await p.waitForTimeout(300); await p.evaluate(() => closePop());
    // ちゅうだん → つづきから（たからさがしと えいごは べつべつ）
    const n0 = await p.evaluate(() => Object.keys(__dg.D.treasure.cards).length), fl0 = await p.evaluate(() => __dg.run.floor);
    await p.goto(B + 'index.html'); await p.goto(B + 'dungeon/index.html'); await p.waitForSelector('body[data-ready="1"]');
    await p.click('#tTreasure'); await p.waitForTimeout(150);
    ok(await p.evaluate(() => !!document.querySelector('#ov [data-act=dgTCont]') && !document.getElementById('tCont').hidden), 'たからさがしの つづきから と えいごの つづきから が べつべつ');
    await p.click('#ov [data-act=dgTCont]'); await p.waitForTimeout(200); await p.evaluate(() => { __dg.fast = true; });
    ok(await p.evaluate(([n, f]) => __dg.run.mode === 'treasure' && __dg.run.floor === f && Object.keys(__dg.D.treasure.cards).length === n, [n0, fl0]), 'たからさがしを つづきから（おなじ かい・カードも のこる）');
    // たおれても カードは のこる
    await p.evaluate(() => { const r = __dg.run, h = r.hero; h.hp = 1; r.inv = []; r.mons = [{ uid: 9901, id: 'rat', x: h.x + 1, y: h.y, hp: 6, maxhp: 6, atk: 99, exp: 1, tick: 0 }]; __dg.act({ t: 'wait' }); });
    await p.waitForTimeout(900);
    ok(await p.evaluate(n => __dg.mode === 'over' && /みつけた カードは なくならない/.test(document.getElementById('ov').textContent) && !__dg.D.treasure.run && Object.keys(__dg.D.treasure.cards).length === n && !!__dg.D.run, n0), 'たおれても カードは のこる（えいごの ちゅうだんも そのまま）');
    // アルバム
    await p.click('#ov [data-act=dgAlbumT]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelectorAll('#ov .al-l').length === 26 && document.querySelectorAll('#ov .al-slot').length === 3), 'カードずかん（A〜Z・1ページ 3まい）');
    await p.click('#ov [data-act=dgAlbum][data-arg=Z]'); await p.waitForTimeout(150); await p.click('#ov [data-act=dgCardBig][data-arg=Z3]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => /zebra/.test(document.getElementById('ov').textContent) && /This is a zebra\./.test(document.getElementById('ov').textContent) && !!document.querySelector('#ov .tcard.r3 .holo')), 'カードを おおきく（れいぶん・キラ）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('20b. ABCぼうけん：ドラコが うごいた ところに いても うごける');
  {
    const p = await page({ width: 844, height: 390 });
    await p.goto(B + 'index.html');
    await p.evaluate(() => localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, stars: 5, starsSent: 5, learned: ['A', 'B', 'C', 'D', 'E'], flags: { intro: true, bossCleared: true, bridgeOpen: true }, quests: {}, world: {}, areas: ['island'], hero: { x: 25.5, y: 10.8, dir: 'down', area: 'island' } })));
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(400); await p.click('#cont'); await p.waitForTimeout(800);
    const at = () => p.evaluate(() => { const h = __abc.hero; return [h.x, h.y]; });
    const a0 = await at(); await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(500); await p.keyboard.up('ArrowLeft'); const a1 = await at();
    ok(a1[0] < a0[0] && await p.evaluate(() => __abc.area()) === 'island', 'かさなっても とじこめられない（ずれて うごける） ' + JSON.stringify([a0, a1]));
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('12c. スマホ：ダンジョンから もどっても したの タブが かくれない（がめんの はしまで えがく ばあいも）');
  {
    const pages = ['index.html', 'sansu/index.html', 'kokugo/index.html', 'eigo/index.html', 'program/index.html', 'dungeon/index.html', 'abc/index.html', 'machi/index.html', 'program/build/index.html', 'parent/index.html'];
    const noCover = pages.filter(u => !/viewport-fit=cover/.test(fs.readFileSync(path.join(__dirname, '..', u), 'utf8').match(/name="viewport"[^>]*/)[0]));
    ok(noCover.length === 0, 'どの ページも viewport-fit=cover（ページを うつっても はしの すきまが そろう） ' + noCover.join(','));
    const ctx = await browser.newContext({ viewport: { width: 412, height: 839 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    let emu = true; try { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 24, bottom: 48 } }); } catch (e) { emu = false; }
    if (emu) {
      await p.goto(B + 'dungeon/index.html'); await p.waitForTimeout(400); await p.goto(B + 'index.html'); await p.waitForTimeout(800);
      const r = await p.evaluate(() => { const n = document.querySelector('nav'), b = n.querySelector('button').getBoundingClientRect(); return { pad: parseFloat(getComputedStyle(n).paddingBottom), btnBottom: Math.round(b.bottom), ih: innerHeight }; });
      ok(r.pad === 48 && r.btnBottom <= r.ih - 48, 'したの タブの ボタンは ジェスチャーバーの うえに でる ' + JSON.stringify(r));
    } else ok(true, '（この Chromium は safe-area の エミュレーションが ない ので スキップ）');
    await ctx.close();
  }

  console.log('14x. まち：おうちに なまえふだ／おへや ＝ えらんだ キャラの まちの いえの なか');
  {
    const p = await page({ width: 820, height: 1180 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(1200);
    await p.evaluate(() => { closePop(); S.owned.push('c_hamster', 'w_dots', 'u_bed'); S.equip.char = 'c_moko'; S.equip.wall = 'w_cream'; S.furn = []; S.roomOwner = null; S.baseRoom = null; save();
      localStorage.setItem('moko-town-v1', JSON.stringify({ version: 1, t: 5, townName: 't', objects: [{ id: 'm1', type: 'moko_house', x: 18, y: 18 }, { id: 'o5', type: 'house_basic', x: 12, y: 12, residents: ['c_hamster'], room: { wall: 'w_dots', floor: 'f_wood', furn: ['u_bed'] } }], ground: {} })); });
    await p.reload(); await p.waitForTimeout(1200);
    await p.evaluate(() => { closePop(); S.equip.char = 'c_hamster'; save(); render(); });
    const a = await p.evaluate(() => ({ wall: S.equip.wall, furn: S.furn.join(), owner: S.roomOwner }));
    ok(a.wall === 'w_dots' && a.furn === 'u_bed' && a.owner === 'o5', 'まちで いえに すむ キャラを えらぶと おへやが その いえの なかに ' + JSON.stringify(a));
    await p.evaluate(() => { S.equip.floor = 'f_wood'; S.equip.wall = 'w_cream'; save(); render(); });
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('moko-town-v1')).objects[1].room.wall) === 'w_cream', 'おへやで かえると まちの いえの なかも かわる');
    await p.evaluate(() => { const t = JSON.parse(localStorage.getItem('moko-town-v1')); t.objects[1].room.wall = 'w_dots'; t.t = Date.now(); localStorage.setItem('moko-town-v1', JSON.stringify(t)); });
    await p.reload(); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => S.equip.wall) === 'w_dots', 'まちで かえた いえの なかは おうちを ひらくと おへやに なる');
    await p.evaluate(() => { closePop(); S.equip.char = 'c_moko'; save(); render(); });
    ok(await p.evaluate(() => S.equip.wall === 'w_cream' && S.furn.length === 0 && S.roomOwner === null), 'いえの ない キャラに もどすと もとの おへや');
    await p.evaluate(() => { S.equip.char = 'c_hamster'; save(); });
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 }); await p.waitForTimeout(400);
    const names = await p.evaluate(() => Object.fromEntries(__town.town.objects.map(o => [o.type, __town.residentNames(o).join('・')])));
    ok(names.house_basic === 'ポテ' && names.moko_house === '', 'まちの おうちに すんでいる キャラの なまえ（じぶんの いえが ある キャラは そちらだけ） ' + JSON.stringify(names));
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('14y. おうちの へやを ふやす（docs/house-rooms-spec.md 第1段階）');
  {
    const p = await page({ width: 820, height: 1180 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(1200);
    await p.evaluate(() => { closePop(); S.owned.push('c_hamster', 'w_night', 'f_mint', 'u_bed', 'u_lamp', 'w_castle'); S.equip.char = 'c_moko'; S.equip.wall = 'w_cream'; S.equip.floor = 'f_wood'; S.furn = ['u_plant']; S.roomOwner = null; S.baseRoom = null; S.baseRooms = []; S.baseRoomMax = 2; S.roomAt = 0; S.points = 5000; save();
      localStorage.setItem('moko-town-v1', JSON.stringify({ version: 1, t: 5, townName: 't', objects: [{ id: 'm1', type: 'moko_house', x: 18, y: 18 }, { id: 'c1', type: 'house_castle', x: 12, y: 12, residents: ['c_hamster'], room: { wall: 'w_dots', floor: 'f_wood', furn: [] } }], ground: {} })); });
    await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => closePop());
    ok(await p.locator('.rtabs button').count() === 2 && await p.locator('.room .rdoor').count() === 2, 'モコの おうち は 2へや（ボタン と ドア）');
    await p.click('.rtabs button >> nth=1'); ok(await p.isVisible('.kindpick') && await p.locator('.kindpick button').count() === 4, 'あたらしい へや → しゅるいを えらぶ（おしろ いがい は 4しゅるい）');
    await p.click('[data-act=roomkind][data-arg="1|bed"]');
    ok(await p.evaluate(() => S.roomAt === 1 && S.baseRooms[0].kind === 'bed' && S.baseRooms[0].wall === 'w_night'), 'しんしつ が できる（はじめの かべ・ゆか）');
    await p.evaluate(() => { ACT.go('dress'); dressTab = 'room'; render(); }); await p.click('[data-act=wear][data-arg=u_bed]'); await p.click('[data-act=dresscat][data-arg=wall]'); await p.click('[data-act=wear][data-arg=w_castle]');
    ok(await p.evaluate(() => S.baseRooms[0].furn.join() === 'u_bed' && S.baseRooms[0].wall === 'w_castle' && S.furn.join() === 'u_plant' && S.equip.wall === 'w_cream'), 'もようがえ は いま みている へや だけ（1ばんめ は そのまま）');
    // 第2段階：なかま・しゅるいの かぐ
    await p.evaluate(() => { S.owned.push('c_cat', 'c_panda', 'u_fridge'); save(); render(); }); await p.click('[data-act=dresscat][data-arg=guest]');
    await p.click('[data-act=guest][data-arg=c_cat]'); await p.click('[data-act=guest][data-arg=c_panda]');
    ok(await p.evaluate(() => S.baseRooms[0].guests.join() === 'c_cat,c_panda' && roomChars().length === 3), 'へやに あそびに きている なかま（2にん）');
    await p.evaluate(() => { ACT.roomkind('1|kitchen'); ACT.go('dress'); dressTab = 'room'; dressCat.room = 'furn'; render(); });
    ok(await p.evaluate(() => S.owned.includes('w_tile') && S.baseRooms[0].kind === 'kitchen' && S.baseRooms[0].furn.join() === 'u_bed'), 'しゅるいを キッチンに → タイルの かべを もらう（かぐ は そのまま）');
    ok(await p.evaluate(() => { const b = [...document.querySelectorAll('.dlist [data-act=wear]')].map(x => x.dataset.arg).filter(id => ITEM[id].cat === 'furn'); return b[0] === 'u_fridge'; }), 'キッチンの おすすめ（れいぞうこ）が さきに でる');
    const town0 = await p.evaluate(() => localStorage.getItem('moko-town-v1'));
    await p.evaluate(() => { const t = JSON.parse(localStorage.getItem('moko-town-v1')); t.objects[1].residents = []; localStorage.setItem('moko-town-v1', JSON.stringify(t)); shopCat = 'furn'; ACT.go('shop'); });
    ok(await p.locator('[data-act=buy][data-arg=u_throne]').count() === 0 && await p.locator('[data-act=buy][data-arg=u_bathtub]').count() === 1, 'おしろの かぐ は おしろに だれかが すむまで おみせに でない');
    await p.evaluate(t => localStorage.setItem('moko-town-v1', t), town0);
    await p.evaluate(() => { S.roomAt = 1; save(); ACT.go('home'); }); await p.click('.rtabs .redit');
    ok(await p.isVisible('[data-act=roomremake]'), 'おへやの「✏️ かえる」→ しゅるいを かえる・つくりなおす');
    const keep = await p.evaluate(() => JSON.stringify(S.baseRooms[0]));
    await p.click('[data-act=roomremake]'); await p.click('[data-act=doremake]');
    ok(await p.evaluate(() => S.baseRooms[0] === null && S.roomAt === 0 && S.owned.includes('u_bed')) && await p.isVisible('.kindpick'), 'つくりなおす：へやが からっぽ に もどる（もちもの は そのまま）→ しゅるいを えらぶ');
    await p.click('[data-act=roomkind][data-arg="1|bed"]');
    ok(await p.evaluate(() => S.baseRooms[0].kind === 'bed' && S.baseRooms[0].furn.length === 0 && S.roomAt === 1), 'あたらしく しんしつ を つくれる');
    await p.evaluate(k => { S.baseRooms[0] = JSON.parse(k); save(); }, keep);
    await p.evaluate(() => ACT.go('home')); await p.click('.room .rdoor.r');
    ok(await p.evaluate(() => S.roomAt === 0) && /いま/.test(await p.textContent('.rtabs button.on')), 'ドアで となりの へやへ（まわって もどる）');
    await p.evaluate(() => { shopCat = 'special'; ACT.go('shop'); }); await p.click('[data-act=expand]'); await p.click('[data-act=doexpand]');
    ok(await p.evaluate(() => S.baseRoomMax === 3 && S.points === 3500 && roomCount() === 3), 'おうちを ひろげる（⭐1500 で 3へや）');
    await p.reload(); await p.waitForTimeout(1200); await p.evaluate(() => { closePop(); ACT.go('home'); });
    ok(await p.evaluate(() => S.baseRooms[0].furn.join() === 'u_bed' && S.baseRooms[0].guests.join() === 'c_cat,c_panda' && S.baseRoomMax === 3) && await p.locator('.rtabs button').count() === 3, 'ひらきなおしても へやが のこる');
    await p.evaluate(() => { S.equip.char = 'c_hamster'; save(); render(); });
    ok(await p.evaluate(() => roomCount() === 4 && S.roomAt === 0 && roomKinds().includes('hall')) && await p.locator('.rtabs button').count() === 4, 'おしろに すむ キャラ は 4へや（ひろま も えらべる）');
    await p.evaluate(() => { shopCat = 'furn'; ACT.go('shop'); }); ok(await p.locator('[data-act=buy][data-arg=u_throne]').count() === 1, 'おしろに すむと おうざが おみせに でる'); await p.evaluate(() => ACT.go('home'));
    await p.evaluate(() => { ACT.roomkind('2|hall'); ACT.wear('u_lamp'); });
    ok(await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('moko-town-v1')).objects[1]; return o.rooms[1].kind === 'hall' && o.rooms[1].furn.join() === 'u_lamp' && o.rooms[0] === null && o.room.wall === 'w_dots'; }), 'まちの いえの 3ばんめ の へや に はいる（1ばんめ は そのまま）');
    await p.evaluate(() => { S.equip.char = 'c_moko'; save(); render(); });
    ok(await p.evaluate(() => roomCount() === 3 && S.roomAt === 0 && S.baseRooms[0].furn.join() === 'u_bed'), 'モコに もどすと モコの おうちの へや');
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 }); await p.waitForTimeout(400);
    await p.evaluate(() => ACT.tinside('c1'));
    ok(await p.locator('.pop .rtabs button').count() === 4 && /ひろま/.test(await p.textContent('.pop .rtabs')), 'まちの「なかを みる」も 4へや');
    await p.click('.pop .rtabs button >> nth=2'); await p.evaluate(() => ACT.tinset('c1|u_bed'));
    ok(await p.evaluate(() => __town.town.objects.find(o => o.id === 'c1').rooms[1].furn.join() === 'u_lamp,u_bed'), 'まちで その へやを かざれる');
    await p.click('.pop .rtabs button >> nth=1'); ok(await p.isVisible('.pop .kindpick'), 'まちでも あたらしい へやの しゅるいを えらぶ');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('14z. あたらしい なかま 10にん（docs/house-rooms-spec.md 第3段階）');
  {
    const p = await page({ width: 820, height: 1180 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(1200);
    const NEW = ['c_squirrel', 'c_mermaid', 'c_polar', 'c_koala', 'c_lion', 'c_fawn', 'c_owl', 'c_dragon', 'c_lulucana', 'c_lulucanadark'];
    ok(await p.evaluate(N => N.every(c => ITEM[c] && CH[c] && charSVG({ ...S.equip, char: c }).length > 1500), NEW), 'え が ある（10にん）');
    await p.evaluate(() => { closePop(); S.owned = S.owned.filter(i => !ITEMS.some(x => x.id === i && x.cat === 'char' && i !== 'c_moko')); S.tests = {}; for (let k = 0; k < 65; k++) S.tests['t' + k] = { pass: true, best: 5 }; save(); localStorage.removeItem('moko-chizu-v1'); localStorage.removeItem('moko-dungeon-v1'); });
    ok(await p.evaluate(() => { const n = newSecrets().map(i => i.id); return n.includes('c_koala') && n.includes('c_lulucana') && !n.includes('c_lulucanadark') && !n.includes('c_lion') && !n.includes('c_owl'); }), 'ごうかく 65：コアラ・ルルカナ（ダークは ルルカナの あと・レオは 80）');
    await p.evaluate(() => { S.owned.push('c_lulucana'); for (let k = 65; k < 72; k++) S.tests['t' + k] = { pass: true, best: 5 }; save(); });
    ok(await p.evaluate(() => newSecrets().some(i => i.id === 'c_lulucanadark')), 'ルルカナが いて ごうかく 72 → ルルカナダーク');
    await p.evaluate(() => { localStorage.setItem('moko-chizu-v1', JSON.stringify({ v: 1, t: 1, stamps: ['s0', 's1', 's2', 's3', 's4', 's5', 's6'] })); const cards = {}; for (let k = 0; k < 50; k++) cards['C' + k] = { n: 1 }; localStorage.setItem('moko-dungeon-v1', JSON.stringify({ treasure: { cards } })); });
    ok(await p.evaluate(() => { const n = newSecrets().map(i => i.id); return n.includes('c_owl') && n.includes('c_dragon'); }), 'ちずの パスポート → ホーホ・たからさがし 50まい → ドララ');
    await p.evaluate(() => { S.settings.sound = false; closePop(); ACT.go('home'); secretCheck(); }); await p.waitForTimeout(200);
    ok(await p.isVisible('.pop') && /ひみつの (なかま|アイテム)/.test(await p.textContent('.pop')), 'おうちに もどると ひみつの なかま・アイテムが くる');
    await p.evaluate(() => { closePop(); shopCat = 'char'; ACT.go('shop'); });
    ok(/りすの クルミ/.test(await p.textContent('#view')) && /あわせて 60にち/.test(await p.textContent('#view')) && await p.evaluate(() => ITEM.c_polar.gacha === 'sr'), 'おみせ：クルミ（⭐）・ノエル（あわせて 60にち）・ユキは ガチャ');
    await p.evaluate(() => { S.owned.push('c_lulucanadark'); S.equip.char = 'c_lulucana'; S.baseRooms = [{ kind: 'play', wall: 'w_cream', floor: 'f_wood', furn: [], guests: ['c_lulucanadark'] }]; S.roomAt = 1; save(); ACT.go('home'); ACT.pet(); });
    ok(/ふたりで ひとつ/.test(await p.textContent('.room')), 'ルルカナ と ルルカナダーク が おなじ へや → とくべつな セリフ');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('15e. さんすう：くくの だんを じぶんで えらぶ（じゅんばん・バラバラ・ぜんぶの だん）');
  {
    const p = await page();
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { S.settings.types.mul1.on = true; S.settings.types.mul2.on = true; save(); catSet('sansu', 'mul'); go('select'); });
    await p.click('[data-act=go][data-arg=kuku]');
    ok((await p.$$('.kdan')).length === 9 && await p.isVisible('.kall'), 'だんが 9つ と ぜんぶの だん バラバラ');
    const run = async () => { const out = []; for (let i = 0; i < 30 && await p.evaluate(() => view === 'quiz'); i++) { const q = await p.evaluate(() => ({ p: quiz.cur.p.join(''), a: quiz.cur.ans, tid: quiz.cur.tid })); out.push(q); await p.evaluate(a => { quiz.input = String(a); answer(); quiz.lock = false; advance(); }, q.a); } return out; };
    await p.click('.kdan >> text=3'); let qs = await run();
    ok(qs.map(q => q.p).join(',') === [1,2,3,4,5,6,7,8,9].map(m => '3×' + m).join(',') && qs.every(q => q.tid === 'mul1'), '3の だん じゅんばん：3×1 → 3×9 ' + qs.map(q => q.p).join(','));
    await p.evaluate(() => go('kuku')); await p.click('[data-act=kord][data-arg=r]'); await p.click('.kdan >> text=7'); qs = await run();
    const ms = qs.map(q => q.p);
    ok(qs.length === 9 && new Set(ms).size === 9 && ms.every(x => x.startsWith('7×')) && qs.every(q => q.tid === 'mul2'), '7の だん バラバラ：×1〜×9 が 1かいずつ ' + ms.join(','));
    await p.evaluate(() => go('kuku')); await p.click('.kall'); qs = await run();
    ok(qs.length === await p.evaluate(() => S.settings.perRound) && await p.evaluate(() => view === 'result'), 'ぜんぶの だん バラバラ → けっか');
    await p.evaluate(() => { S.settings.types.mul2.on = false; save(); go('kuku'); });
    ok((await p.$$('.kdan')).length === 4, 'せっていで オフの だんは でない');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('15f. もんだい・テストの タブ（なかまごとに わけて ながい スクロールを へらす）');
  {
    const p = await page({ width: 390, height: 844 });
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__allTabs = false; for (const t of TYPES) S.settings.types[t.id].on = true; save(); go('select'); });
    ok((await p.$$('.ctabs button')).length === 4 && await p.locator('.tbtn[data-arg=add1]').count() === 1 && await p.locator('.tbtn[data-arg=mul1]').count() === 0, 'さんすう：4つの タブ・はじめは たしざん だけ');
    await p.click('.ctabs [data-arg=mul]');
    ok(await p.locator('.tbtn[data-arg=mul1]').count() === 1 && await p.locator('.tbtn.kuku').count() === 1 && await p.locator('.tbtn[data-arg=add1]').count() === 0, 'くくの タブ：くく と だんを えらぶ');
    await p.evaluate(() => go('tests'));
    ok(await p.locator('[data-arg="mul1-1"]').count() > 0 && await p.locator('[data-arg="add1-1"]').count() === 0, 'テストも おなじ タブ（えらんだ タブを おぼえる）');
    const w = await p.evaluate(() => [document.querySelector('.ctabs').scrollWidth, document.querySelector('.ctabs').clientWidth]);
    ok(w[0] <= w[1] + 1, 'スマホの はばでも タブが はみださない ' + w);
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => { window.__allTabs = false; go('select'); });
    ok(await p.locator('.tbtn[data-arg=mul1]').count() === 1, 'ひらきなおしても タブを おぼえている');
    await p.evaluate(() => { for (const t of TYPES) S.settings.types[t.id].on = ['add1', 'add21'].includes(t.id); save(); go('select'); });
    ok(await p.locator('.ctabs').count() === 0 && await p.locator('.tbtn[data-arg=add1]').count() === 1, 'なかまが 1つ だけなら タブは ださない');
    await p.goto(B + 'kokugo/index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { window.__allTabs = false; for (const t of KTYPES) S.settings.ktypes[t.id].on = true; save(); go('select'); });
    await p.click('.ctabs [data-arg=yomi]');
    ok(await p.locator('.tbtn[data-arg=yomi]').count() === 1 && await p.locator('.tbtn[data-arg=k1yomi]').count() === 0, 'こくご：よみとりの タブ');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('15g. タブを えらんでも よこの スクロールが ひだりはしに もどらない（まちの おみせ）');
  {
    const p = await page({ width: 390, height: 844 });
    await p.goto(B + 'machi/index.html'); await p.waitForTimeout(1200);
    await p.evaluate(() => { try { closePop(); } catch (e) { } });
    await p.click('#bShop'); await p.waitForTimeout(200);
    const sw = await p.evaluate(() => { const t = document.querySelector('#ov .tabs'); return [t.scrollWidth, t.clientWidth]; });
    ok(sw[0] > sw[1], 'おみせの タブは スマホでは よこに スクロール ' + sw);
    await p.evaluate(() => { const t = document.querySelector('#ov .tabs'); t.scrollLeft = t.scrollWidth; t.dispatchEvent(new Event('scroll')); });
    await p.waitForTimeout(100);
    const before = await p.evaluate(() => document.querySelector('#ov .tabs').scrollLeft);
    const last = await p.evaluate(() => { const bs = [...document.querySelectorAll('#ov .tabs button')]; return bs[bs.length - 2].dataset.arg; });
    await p.click(`#ov .tabs [data-arg="${last}"]`); await p.waitForTimeout(150);
    const r = await p.evaluate(a => { const t = document.querySelector('#ov .tabs'), b = t.querySelector('button.on'), tr = t.getBoundingClientRect(), br = b.getBoundingClientRect(); return { x: t.scrollLeft, on: b.dataset.arg === a, vis: br.left >= tr.left - 1 && br.right <= tr.right + 1 }; }, last);
    ok(r.on && r.x > 0 && Math.abs(r.x - before) < 40 && r.vis, `えらんだ タブが みえた まま（scrollLeft ${before} → ${r.x}）`);
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('9b. こくごの かん字：1年生 80字・2年生 160字を ぜんぶ・まだ でて いない ことばから');
  {
    const p = await page({ width: 1180, height: 820 }); await p.goto(B + 'kokugo/index.html'); await p.waitForTimeout(400);
    const KS = fs.readFileSync(path.join(ROOT, 'common/kanji.js'), 'utf8'), [G1, G2] = ['G1', 'G2'].map(n => KS.match(new RegExp('const ' + n + " = '([^']+)'"))[1]);
    const a = await p.evaluate(([G1, G2]) => {
      const has = l => new Set(l.map(w => w[0]).join('')), h1 = has(K1), h2 = has(K2), han = s => [...s].filter(c => /\p{Script=Han}/u.test(c)), dup = (l, i) => l.map(w => w[i]).filter((x, n, t) => t.indexOf(x) !== n);
      return { n: [new Set(G1).size, new Set(G2).size], miss: [...G1].filter(c => !h1.has(c)).join('') + [...G2].filter(c => !h2.has(c)).join(''), over: han([...h1].join('')).filter(c => !G1.includes(c)).join('') + han([...h2].join('')).filter(c => !(G1 + G2).includes(c)).join(''), dup: [K1, K2].flatMap(l => [...dup(l, 0), ...dup(l, 1)]), yomi: [...K1, ...K2].filter(w => !/^[ぁ-んー]+$/.test(w[1])).map(w => w[0]) };
    }, [G1, G2]);
    ok(a.n[0] === 80 && a.n[1] === 160 && !a.miss && !a.over, '80字＋160字 ぜんぶ・ならって いない 字は なし ' + JSON.stringify(a));
    ok(!a.dup.length && !a.yomi.length, 'おなじ ことば・おなじ よみが ない');
    const b = await p.evaluate(() => Object.keys(KLIST).map(tid => { // ひとまわりで ぜんぶ 1かいずつ
      const out = [], L = KLIST[tid]; S.kseen[tid] = []; let used = new Set(), bad = 0;
      for (let i = 0; i < L.length; i++) { if (i % 10 === 0) used = new Set(); const q = makeQ(tid, used); used.add(q.key); out.push(q.key); if (new Set(q.choices).size !== 4 || !q.choices.includes(q.ans)) bad++; kMark(q); }
      return [tid, new Set(out).size === L.length, bad, S.kseen[tid].length];
    }));
    ok(b.every(x => x[1] && !x[2] && !x[3]), 'ひとまわりで ぜんぶの ことばが 1かいずつ → また はじめから ' + JSON.stringify(b));
    await p.evaluate(() => { S.kseen = {}; startTest('k2kaki-1'); }); await p.waitForFunction(() => test && test.phase === 'run', null, { timeout: 8000 });
    const k = await p.evaluate(() => test.cur.key); await p.click('[data-act=tpick] >> nth=0'); await p.waitForTimeout(200); await p.reload(); await p.waitForTimeout(400);
    ok(await p.evaluate(k => JSON.stringify(S.kseen.k2kaki) === JSON.stringify([k]) && !Array.from({ length: 300 }, () => makeQ('k2kaki').key).includes(k), k), 'テストで でた ことばを おぼえて いて、つぎは ほかの ことば');
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); delete d.kseen; localStorage.setItem('moko-math-v1', JSON.stringify(d)); }); await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('moko-math-v1')); window.__m = merge(s); });
    ok(await p.evaluate(() => JSON.stringify(__m.kseen) === '{}'), 'まえの データ（kseen なし）も よめる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('15h. おなじ テストを みじかい じかんに なんども → ⭐が へる・ほかの テストを すすめる');
  {
    const p = await page({ width: 390, height: 844 });
    await p.goto(B + 'kokugo/index.html'); await p.waitForTimeout(400);
    const play = async (prac, ok) => {
      await p.evaluate(() => go('tests')); await p.waitForTimeout(100);
      await p.click(`[data-act=tready][data-arg="k1yomi-1${prac ? '|p' : ''}"]`); await p.waitForTimeout(80);
      const warn = await p.evaluate(() => !!document.querySelector('#ov .repnote'));
      await p.click('#ov [data-act=tstart]');
      await p.waitForFunction(() => test && test.phase === 'run', null, { timeout: 8000 });
      const before = await p.evaluate(() => S.points);
      await p.evaluate(ok => { test.ok = ok; test.i = test.n; test.t0 = performance.now() - test.limit; }, ok);
      await p.waitForSelector('#ov .pop'); await p.waitForTimeout(80);
      const r = await p.evaluate(() => ({ pts: S.points, note: !!document.querySelector('#ov .repnote'), btns: document.querySelectorAll('#ov [data-act=tsug]').length, rep: S.trep.k1yomi.length }));
      return { ...r, gain: r.pts - before, warn };
    };
    // れんしゅうの ごうかくライン ボーナス（⭐5）で くらべる
    const r1 = await play(true, 9); await p.click('#ov [data-act=close] >> nth=0');
    const r2 = await play(true, 9); await p.click('#ov [data-act=close] >> nth=0');
    const r3 = await play(true, 9);
    ok(r1.gain === 5 && r2.gain === 5 && r3.gain === 5 && !r1.note && !r2.note && r3.note && r3.btns === 2, `3かいめ までは ⭐ そのまま、3かいめで おしらせ（${r1.gain},${r2.gain},${r3.gain}）`);
    await p.click('#ov [data-act=close] >> nth=0');
    const r4 = await play(true, 9);
    ok(r4.warn && r4.gain === 3 && r4.note, `4かいめは まえに しらせて ⭐ はんぶん（${r4.gain}）`);
    await p.click('#ov [data-act=close] >> nth=0');
    await play(true, 9); await p.click('#ov [data-act=close] >> nth=0');
    const r6 = await play(true, 9);
    ok(r6.gain === 1 && r6.rep === 6, `6かいめ からは ⭐ 1/4（${r6.gain}）`);
    const sug = await p.evaluate(() => document.querySelector('#ov [data-act=tsug]').dataset.arg);
    await p.click('#ov [data-act=tsug] >> nth=0'); await p.waitForTimeout(150);
    ok(await p.evaluate(s => view === 'tests' && document.getElementById('ov').classList.contains('hide') && !!document.querySelector(`[data-arg="${s}-1"]`) && s !== 'k1yomi', sug), 'すすめた テストの ボタンで その テストの いちらんへ ' + sug);
    await p.reload(); await p.waitForTimeout(400);
    ok(await p.evaluate(() => S.trep.k1yomi.length === 6), 'ひらきなおしても かいすうを おぼえている');
    await p.evaluate(() => { S.trep.k1yomi = S.trep.k1yomi.map(x => x - 2 * 3600e3); save(); });
    const r7 = await play(true, 9);
    ok(r7.gain === 5 && !r7.note, '1じかん たてば もとどおり');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('15i. ちずの 🏆テスト（にほんの ばしょ・めいぶつ。れんしゅう・ごうかくで アイテム・はやく おわる・学習きろく）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'chizu/index.html'); await p.waitForSelector('body[data-ready="1"]');
    await p.evaluate(() => { window.__rec = []; const f = LH.recordAttempt; LH.recordAttempt = a => { __rec.push(a); return f.call(LH, a); }; });
    ok(await p.evaluate(() => !/🏆/.test([...document.querySelectorAll('[data-act=czStart]')].map(b => b.textContent).join(''))), 'まえの クイズには 🏆 を つけない');
    await p.click('#cnav [data-arg=tests]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.querySelector('#cnav [data-arg=tests]').classList.contains('on') && !!document.querySelector('#cnav a[href="../index.html"]')), 'したの タブ（べんきょう・テスト・おうち）で テストへ');
    await p.evaluate(() => document.querySelector('#worldTabs [data-world=jp]').click()); await p.click('#cnav [data-arg=study]'); await p.waitForTimeout(100);
    { const n = () => p.evaluate(() => ({ n: document.querySelectorAll('#labels text').length, look: __cz.st.look, w: __cz.st.world, g: !!(__cz.globe && __cz.globe.on), tab: document.querySelector('#cnav .on').dataset.arg }));
      const a = await n(); await p.click('#zoomBtns [data-z=in]'); await p.waitForTimeout(150); const a2 = await n();
      await p.click('#cnav [data-arg=look]'); await p.waitForTimeout(200); const b = await n(); await p.click('#worldTabs [data-world=w]'); await p.waitForTimeout(300); const c = await n();
      await p.click('#cnav [data-arg=study]'); await p.waitForTimeout(200); const d = await n(); await p.click('[data-act=czStart][data-arg=country]'); await p.waitForTimeout(400); const e = await n();
      await p.click('[data-act=czQuit]'); await p.click('[data-act=czLearn]'); await p.waitForTimeout(400); const f = await n(); await p.click('#cnav [data-arg=study]');
      ok(a.n >= 15 && a2.n > a.n && d.n > 3 && !e.n && !f.n, 'メニューの ちず にも なまえ（クイズ・おぼえよう では きえる） ' + [a.n, a2.n, d.n, e.n, f.n]);
      ok(b.look === 'all' && b.n === a.n && !b.g && b.tab === 'look' && c.look === 'all' && c.w === 'w' && c.g && !d.g && !e.g && d.tab === 'study', 'したの タブ「ちずを みる」：にほん → せかいは ちきゅうぎ・クイズは ひらいた ちず の まま ' + JSON.stringify([b, c, d, e])); }
    await p.click('#cnav [data-arg=study]'); await p.click('#worldTabs [data-world=jp]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => !!document.querySelector('[data-act=czTests]') && document.querySelector('#cnav [data-arg=study]').classList.contains('on')), 'べんきょう タブで メニューに もどる');
    await p.click('[data-act=czTests]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.querySelectorAll('[data-act=ctready]').length === 8 && !!document.querySelector('[data-act=tlock][data-arg="jplace-2"]')), 'テストの いちらん（ばしょ・めいぶつ × 3。2からは 🔒）');
    const run = async (key, prac, right) => {
      await p.click(`[data-act=ctready][data-arg="${key}${prac ? '|p' : ''}"]`); await p.waitForTimeout(60);
      await p.click('#ov [data-act=ctstart]'); await p.waitForTimeout(100);
      for (let i = 0; i < 40; i++) {
        const st = await p.evaluate(() => __cz.st.quiz && __cz.st.quiz.ct ? { n: __cz.st.quiz.ct.i, done: __cz.st.q.done } : null);
        if (!st) break;
        if (!st.done) await p.evaluate(r => { const q = __cz.st.q; const k = r ? q.id : (q.choices || []).find(x => x !== q.id) || 'JP-01'; const b = document.querySelector(`.choices [data-arg="${k}"]`); b ? b.click() : __cz.answer(k); }, right);
        await p.waitForTimeout(950 + (await p.evaluate(() => __cz.st.q && __cz.st.q.done && !document.querySelector('#fb.ok') ? 800 : 0)));
      }
      await p.waitForSelector('#ov .pop'); await p.waitForTimeout(60);
      return p.evaluate(() => ({ pts: S.points, intest: document.body.classList.contains('intest'), txt: document.getElementById('ov').textContent }));
    };
    const ok1 = true, bad = false;
    let before = await p.evaluate(() => S.points);
    const r0 = await run('jgoods-1', true, ok1);
    ok(r0.pts - before === 10 * 4 + 5 && /れんしゅう おわり/.test(r0.txt) && !r0.intest, `れんしゅう：せいかいごとに ⭐ ＋ ボーナス（${r0.pts - before}）`);
    await p.evaluate(() => closePop());
    before = await p.evaluate(() => S.points);
    const r1 = await p.evaluate(() => { const n = __rec.length; return n; });
    const rf = await run('jplace-1', false, bad);
    ok(/ざんねん/.test(rf.txt) && await p.evaluate(() => __cz.P.plays >= 2 && S.tests['jplace-1'] && !S.tests['jplace-1'].pass), 'テスト：2もん まちがえたら そこで おわり');
    await p.evaluate(() => closePop());
    const rp = await run('jplace-1', false, ok1);
    ok(/ごうかく/.test(rp.txt) && await p.evaluate(() => S.tests['jplace-1'].pass && S.owned.includes('a_compass')), 'ごうかく → たんけんの コンパス');
    ok(await p.evaluate(() => !!document.querySelector('[data-act=ctready][data-arg="jplace-2"]') && dailyOf(S).chizu >= 1), 'つぎの テストが ひらく・きょうの もくひょう');
    ok(await p.evaluate(n => { const a = __rec.slice(n); return a.length >= 10 && a.every(x => x.topic === 'jplace' && x.mode === 'test' && x.subject === 'shakai'); }, r1), '学習きろく（topic jplace・mode test）');
    ok(await p.evaluate(() => __rec.some(x => x.topic === 'jgoods' && x.mode === 'testprac')), 'れんしゅうは testprac');
    await p.evaluate(() => closePop());
    // じかん ぎれ
    await p.click('[data-act=ctready][data-arg="jplace-2"]'); await p.click('#ov [data-act=ctstart]'); await p.waitForTimeout(100);
    await p.evaluate(() => { __cz.st.quiz.ct.t0 = performance.now() - 1e6; });
    await p.waitForSelector('#ov .pop'); await p.waitForTimeout(60);
    ok(await p.evaluate(() => /じかん ぎれ/.test(document.getElementById('ov').textContent) && !__cz.st.quiz), 'じかん ぎれで おわる');
    await p.evaluate(() => closePop());
    // やめる
    await p.click('[data-act=ctready][data-arg="jgoods-1"]'); await p.click('#ov [data-act=ctstart]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => document.body.classList.contains('intest') && document.getElementById('worldTabs').classList.contains('lock')), 'テスト ちゅうは おうち・せかいに いけない');
    await p.click('[data-act=czQuit]'); await p.click('#ov [data-act=czCtQuit]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => !__cz.st.quiz && !document.body.classList.contains('intest') && !!document.querySelector('[data-act=ctready]')), 'やめる → テストの いちらん');
    // もんだいの つくりかた
    ok(await p.evaluate(() => { const a = __cz.makeCT('jgoods', 2), b = __cz.makeCT('jplace', 2); return a.length === 20 && new Set(a.map(q => q.id)).size === 20 && a.every(q => q.t === 'goodfind' ? !!q.good : q.t === 'goodpick' && q.choices.length === 4 && q.choices.every(k => q.items[k])) && b.every(q => q.t === 'find'); }), 'テスト3：おなじ けんを ださない・めいぶつの え つき');
    ok(await p.evaluate(() => ['a_compass', 'h_mappin', 'u_jpmap', 'a_ekiben', 'o_happi', 'w_meibutsu', 'a_passport', 'h_pilot', 'w_worldmap', 'a_handflag', 'u_flagline', 'o_flagcape', 'a_suitcase', 'o_travel', 'f_worldtile'].every(id => ITEM[id] && ITEM[id].test && testItem(ITEM[id].test) === ITEM[id] && thumb(ITEM[id]).includes('<svg'))), 'ごほうび アイテム 15こ（にほん 6・せかい 9）');
    // せかい
    await p.evaluate(() => closePop()); await p.click('[data-act=czMenu]'); await p.click('#worldTabs [data-world=w]'); await p.click('[data-act=czTests]'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => ['wplace', 'wflag', 'wgoods'].every(t => !!document.querySelector(`[data-act=ctready][data-arg="${t}-1"]`)) && !document.querySelector('[data-arg="jplace-1"]')), 'せかいの テスト（ばしょ・こっき・めいぶつ）');
    ok(await p.evaluate(() => { const a = __cz.makeCTW('wflag', 2), b = __cz.makeCTW('wgoods', 2), c = __cz.makeCTW('wplace', 1);
      return a.length === 20 && new Set(a.map(q => q.id)).size === 20 && a.every(q => q.t === 'flagfind' || (q.t === 'flagpick' && q.choices.length === 4))
        && b.every(q => q.t === 'goodfind' ? q.full && q.good.art : q.choices.every(k => q.items[k] && q.items[k][0])) && c.length === 15 && c.some(q => q.t === 'find') && c.some(q => q.t === 'name'); }), 'せかいの もんだい（20もん・こっき 4たく・めいぶつの え・ちずは ぜんたい）');
    before = await p.evaluate(() => S.points);
    const rw = await run('wflag-1', false, ok1);
    ok(/ごうかく/.test(rw.txt) && await p.evaluate(() => S.owned.includes('a_handflag') && __rec.some(x => x.topic === 'wflag' && x.mode === 'test')), 'こっき テスト1 ごうかく → はたふり');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('15j. プログラミングの 🏆テスト（3もんの パズル・じかん なし・▶ 2かい・ごうかくで アイテム）');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'program/index.html#tests'); await p.waitForTimeout(300);
    await p.evaluate(() => { window.__rec = []; const f = LH.recordAttempt; LH.recordAttempt = a => { __rec.push(a); return f.call(LH, a); }; });
    ok(await p.evaluate(() => document.querySelectorAll('.tcard .trow').length === 3 && document.querySelectorAll('.tcard .tbtns button.off').length === 2), 'テストの カード（テスト1〜3。2・3は 🔒）');
    ok(await p.evaluate(() => { const n = document.querySelectorAll('.pnav button, .pnav a'); if (n.length !== 3 || !n[1].classList.contains('on')) return false; n[0].click(); const a = !document.querySelector('.tcard') && !!document.querySelector('.sbtn'); document.querySelectorAll('.pnav button')[1].click(); return a && !!document.querySelector('.tcard'); }), 'したの タブ（べんきょう・テスト・おうち）');
    ok(await p.evaluate(() => { for (let r = 0; r < 40; r++) for (const k of [0, 1, 2]) for (const q of __pt.genTest(k)) {
        if (!q) return false;
        if (q.kind === 'bug') { if (__pt.simulate(q, q.bug).win || !__pt.simulate(q, q.fix).win) return false; continue; }
        const n = q.sol.includes('(') ? 1 + q.sol.replace(/[\d()]/g, '').length : q.sol.length;
        if (!__pt.simulate(q, q.sol).win || n > q.max) return false; }
      const a = __pt.genTest(1), b = __pt.genTest(2); return !a[0].loop && a[1].loop && a[2].kind === 'bug' && b[0].loop && b[1].kind === 'paint' && b[2].kind === 'key'; }), 'もんだいは まいかい つくって、とけるか たしかめる（ブロックの かずも）');
    const solveNow = async () => { await p.evaluate(() => { const q = __pt.T.q; prog = parseProg(q.kind === 'bug' ? q.fix : q.sol); run(); }); await p.waitForSelector('#pop'); await p.waitForTimeout(80); };
    const h0 = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moko-math-v1') || '{}'); return { pts: d.points || 0, prog: (d.daily || {}).prog || 0 }; });
    await p.evaluate(() => tStart(0, 0)); await p.waitForTimeout(100);
    ok(await p.evaluate(() => !document.querySelector('.pnav')), 'テスト ちゅうは したの タブを かくす');
    ok(await p.evaluate(() => /テスト1 1 \/ 3/.test(document.querySelector('.ttl').textContent) && /あと 2かい/.test(document.querySelector('.ttry').textContent) && /まで/.test(document.querySelector('.counter').textContent) && !/⭐3/.test(document.querySelector('.counter').textContent)), 'テストの がめん（もんだい 1/3・▶ のこり・ブロックの かず。⭐3 は ださない）');
    // 1もんめ：まちがえて 2かい → つぎへ
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { prog = [{ t: 'L' }, { t: 'L' }, { t: 'L' }, { t: 'L' }, { t: 'L' }]; run(); }); await p.waitForSelector('#pop'); await p.waitForTimeout(60);
      if (i === 0) { ok(await p.evaluate(() => /あと 1かい/.test(document.getElementById('pop').textContent)), '1かい めの しっぱいは もういちど'); await p.evaluate(() => { closePop(); stop(); }); } }
    ok(await p.evaluate(() => /ざんねん/.test(document.getElementById('pop').textContent) && /こたえの れい/.test(document.getElementById('pop').textContent)), '2かい しっぱい → こたえの れい を みせて つぎへ');
    await p.evaluate(() => { closePop(); tNext(); }); await p.waitForTimeout(100);
    for (let i = 0; i < 2; i++) { await solveNow(); await p.evaluate(() => { closePop(); tNext(); }); await p.waitForTimeout(100); }
    const r1 = await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); return { pop: document.getElementById('pop').textContent, t: d.tests['prog-1'], own: d.owned.includes('a_wrench'), prog: d.daily.prog, pts: d.points, T: __pt.T }; });
    ok(/ごうかく/.test(r1.pop) && /ロボの スパナ/.test(r1.pop) && r1.t.pass && r1.t.best === 2 && r1.own && r1.T === null, 'テスト1：2もん できて ごうかく → ロボの スパナ');
    ok(r1.prog === h0.prog + 1, 'きょうの もくひょう（プログラミング）にも かぞえる');
    ok(await p.evaluate(() => __rec.length === 4 && __rec.every(x => x.subject === 'prog' && x.topic === 'ptest' && x.mode === 'test') && __rec.filter(x => x.isCorrect).length === 2), '学習きろく（topic ptest・mode test）');
    await p.evaluate(() => closePop());
    ok(await p.evaluate(() => document.querySelectorAll('.tcard .tbtns button.off').length === 1), 'テスト2が ひらく');
    // テスト2：1もん まちがえたら そこで おわり（ぜんもん ごうかく）・できた ぶんの ⭐
    await p.evaluate(() => tStart(1, 0)); await p.waitForTimeout(100);
    await solveNow(); await p.evaluate(() => { closePop(); tNext(); }); await p.waitForTimeout(100);
    const b2 = await p.evaluate(() => JSON.parse(localStorage.getItem('moko-math-v1')).points);
    for (let i = 0; i < 2; i++) { await p.evaluate(() => { const q = __pt.T.q; prog = q.kind === 'bug' ? parseProg(q.bug) : [{ t: 'L' }]; run(); }); await p.waitForSelector('#pop'); await p.waitForTimeout(60); if (!i) await p.evaluate(() => { closePop(); stop(); }); }
    await p.evaluate(() => { closePop(); tNext(); }); await p.waitForTimeout(100);
    ok(await p.evaluate(b => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); return /ざんねん！/.test(document.getElementById('pop').textContent) && !d.tests['prog-2'].pass && d.points === b + 4 && __pt.T === null; }, b2), 'テスト2：まちがえたら おわり・できた 1もんぶんの ⭐4');
    await p.evaluate(() => closePop());
    // れんしゅう
    const b3 = await p.evaluate(() => JSON.parse(localStorage.getItem('moko-math-v1')).points);
    await p.evaluate(() => tStart(2, 1)); await p.waitForTimeout(100);
    for (let i = 0; i < 3; i++) { await solveNow(); await p.evaluate(() => { closePop(); tNext(); }); await p.waitForTimeout(100); }
    ok(await p.evaluate(b => { const d = JSON.parse(localStorage.getItem('moko-math-v1')); return /れんしゅう おわり/.test(document.getElementById('pop').textContent) && d.points - b === 3 * 8 + 5 && !(d.tests['prog-3'] || {}).pass && d.trep.prog.length === 3; }, b3), 'れんしゅう：1もん ⭐8・ボーナス・れんぞくの かず');
    await p.evaluate(() => closePop());
    // やめる
    await p.evaluate(() => tStart(0, 1)); await p.waitForTimeout(100); await p.click('header .hbtn'); await p.waitForTimeout(60);
    await p.evaluate(() => { [...document.querySelectorAll('#pop button')].find(b => /やめる/.test(b.textContent)).click(); }); await p.waitForTimeout(100);
    ok(await p.evaluate(() => __pt.T === null && !!document.querySelector('.tcard')), '◀ → きいてから やめる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    // おうち：ごほうびの せつめい
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => { try { closePop(); } catch (e) { } const r = []; for (const k of ['prog-1', 'jplace-2', 'wflag-3']) { testInfo(k); const a = document.querySelector('#ov a.big'); r.push(a && a.getAttribute('href')); closePop(); } return r.join(',') === 'program/index.html#tests,chizu/index.html#tests,chizu/index.html?w=w#tests' && ['a_wrench', 'h_antenna', 'o_robosuit'].every(id => thumb(ITEM[id]).includes('<svg')); }), 'おみせの ごほうびの せつめい（ちず・プログラミング → テストへ）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('15b. 学習レポート：iPad で IndexedDB の へんじが こない ときも とまらない');
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    await ctx.addInitScript(() => { sessionStorage.setItem('moko-parent-ok', Date.now()); const o = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (...a) { const t = o.apply(this, a); return a[1] === 'readwrite' ? t : { objectStore: () => ({ index: () => ({ getAll: () => ({}) }), getAll: () => ({}) }) }; }; });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'parent/index.html');
    const okMsg = await p.waitForFunction(() => /記録を読み取れませんでした/.test((document.getElementById('report') || {}).textContent || ''), null, { timeout: 60000 }).then(() => true).catch(() => false);
    ok(okMsg && await p.isVisible('#rretry'), '「読み込んでいます…」の まま に ならず、あんない と もう一度読み込む');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('15c. 学習レポート：IndexedDB が つかえなくても 保存待ちの 記録は 表示・はじめは 最近31日分');
  {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    await ctx.addInitScript(() => {
      sessionStorage.setItem('moko-parent-ok', Date.now());
      if (!sessionStorage.getItem('brk')) return;
      IDBDatabase.prototype.transaction = function () { throw new Error('broken idb'); };
      const now = Date.now(), d = t => { const x = new Date(t); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
      const rec = (i, t) => ({ store: 'attempts', w: 'w' + i, rec: { id: 'pend' + i, ts: t, day: d(t), subject: 'math', topic: 'add', questionKey: 'q' + i, questionInstanceId: 'qi' + i, isCorrect: true, activeMs: 60000, attempt: 1 } });
      localStorage.setItem('moko-learning-pending', JSON.stringify([rec(1, now - 60000), rec(2, now - 120000)]));
    });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'parent/index.html'); await p.waitForTimeout(800);
    // ふつう：古い 記録は 「全期間」を えらぶまで 読まない
    await p.evaluate(async () => { await LH.getAttempts(); const old = Date.now() - 60 * 86400000; await new Promise(ok => { const q = indexedDB.open('moko-learning-history'); q.onsuccess = () => { const t = q.result.transaction('attempts', 'readwrite'); t.objectStore('attempts').put({ id: 'old1', ts: old, day: LH.dayKey(old), subject: 'math', topic: 'add', questionKey: 'old1', questionInstanceId: 'oi1', attemptNumber: 1, isCorrect: true, activeMs: 1000 }); t.oncomplete = () => { q.result.close(); ok(); }; }; }); });
    await p.evaluate(() => __report.open()); await p.waitForTimeout(800);
    const n31 = await p.evaluate(() => __report.all.filter(a => a.questionKey === 'old1').length);
    await p.evaluate(() => __report.setPeriod('all')); await p.waitForTimeout(1500);
    const nAll = await p.evaluate(() => __report.all.filter(a => a.questionKey === 'old1').length);
    ok(n31 === 0 && nAll === 1, 'はじめは 最近31日分・全期間で 古い記録も ' + n31 + '/' + nAll);
    await p.evaluate(() => sessionStorage.setItem('brk', '1')); await p.reload();
    const shown = await p.waitForSelector('#rpartial', { timeout: 30000 }).then(() => true).catch(() => false);
    ok(shown && await p.evaluate(() => __report.all.length === 2 && /broken idb/.test(document.getElementById('rpartial').textContent)), 'IndexedDB が だめでも 保存待ちの 記録（2件）と エラーの 内容を 表示');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('15d. テスト：えいごで おなじ もんだいを くりかえさない・ふごうかくでも せいかいぶんの ⭐');
  {
    const p = await page();
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, learned: ['A', 'B', 'C', 'D', 'E'], words: {}, stars: 0, starsSent: 0, records: { 'L:A': { asked: 9, correct: 1, due: 0 } } })); });
    await p.goto(B + 'eigo/index.html#tests'); await p.waitForTimeout(500);
    await p.click('[data-act=tready][data-arg="eaname-1|p"]'); await p.click('#ov [data-act=tstart]');
    await p.waitForFunction(() => __eigo.test && __eigo.test.phase === 'run', null, { timeout: 8000 });
    const keys = [];
    for (let i = 0; i < 5; i++) { keys.push(await p.evaluate(() => __eigo.test.cur.key)); await p.evaluate(() => { const t = __eigo.test; t.lock = false; t.i = 0; document.querySelector('[data-act=tpick]').click(); }); await p.waitForFunction(k => __eigo.test && __eigo.test.cur.key !== k && !__eigo.test.lock, keys[i], { timeout: 4000 }).catch(() => {}); }
    ok(new Set(keys).size === 5, 'もじ 5つ → 5もんは ぜんぶ ちがう もんだい ' + keys.join(','));
    await p.evaluate(() => { __eigo.test.t0 = performance.now() - __eigo.test.limit; }); await p.waitForSelector('#ov .pop'); await p.click('#ov [data-act=close] >> nth=0');
    for (const [room, key, g] of [['sansu', 'add1-1', 0], ['eigo', 'eaname-1', 1]]) {
      await p.goto(B + room + '/index.html#tests'); await p.waitForTimeout(400);
      const before = await p.evaluate(() => S.points);
      await p.click(`[data-act=tready][data-arg="${key}"]`); await p.click('#ov [data-act=tstart]');
      await p.waitForFunction(g => { const t = g ? __eigo.test : test; return t && t.phase === 'run'; }, g, { timeout: 8000 });
      const base = await p.evaluate(g => { const t = g ? __eigo.test : test; t.ok = 2; t.i = 3; t.t0 = performance.now() - t.limit; return S.settings[{ sansu: 'types', eigo: 'etypes' }[location.pathname.split('/').slice(-2)[0]]][t.tid].pts; }, g);
      await p.waitForSelector('#ov .pop');
      const after = await p.evaluate(() => S.points), txt = await p.textContent('#ov .pop');
      ok(after - before === 2 * base && txt.includes('⭐＋' + 2 * base), room + '：ふごうかくでも せいかい 2もんぶん ⭐＋' + (after - before));
      await p.click('#ov [data-act=close] >> nth=0');
    }
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('26. こどもごとに あそぶ（docs/kids-profiles-spec.md 第1段階）');
  {
    const p = await page({ width: 820, height: 1100 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => PCUR === 'p1' && LS === 'moko-math-v1' && !localStorage.getItem('moko-profiles-v1') && /おべんきょうハウス/.test(document.querySelector('.ttl').textContent)), '1人の ときは いままでと おなじ（キー moko-math-v1・なまえ ボタン なし）');
    await p.evaluate(() => { closePop(); S.points = 123; save(); localStorage.setItem('moko-town-v1', JSON.stringify({ version: 1, t: 5, townName: 'ねえね', objects: [], ground: {} })); go('settings'); });
    await p.fill('#kn1', 'はな'); await p.fill('#kn2', 'さくら'); await p.click('[data-act=kidmake]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => { const P = JSON.parse(localStorage.getItem('moko-profiles-v1')); return P.cur === 'p1' && P.list.length === 2 && P.list[1].name === 'さくら' && P.list[1].grade === 'nencho'; }) && /はな/.test(await p.textContent('.ttl')), '⚙️で 2人目を つくる（1人目は いまの きろく）');
    await p.evaluate(() => { closePop(); go('home'); }); await p.click('.kidchip'); await p.click('[data-act=kidgo][data-arg=p2]'); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => PCUR === 'p2' && LS === 'moko-math-v1@p2' && S.points < 50 && JSON.parse(localStorage.getItem('moko-math-v1')).points === 123), '2人目に きりかえ：⭐ は べつ（1人目の きろくは そのまま）');
    ok(await p.evaluate(() => goals().some(g => /hajime/.test(g.href)) && JSON.parse(localStorage.getItem('moko-profiles-v1')).list[0].grade === 'g1'), '2人目（ねんちょう）の もくひょう は はじめての おべんきょう');
    await p.evaluate(() => { closePop(); go('study'); });
    ok(await p.evaluate(() => !document.querySelector('.study[data-act=p2room]') && P2_LOCK.length === 0), '🔒 の へや は ない（第3段階）');
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]', { timeout: 10000 }); await p.waitForTimeout(500);
    ok(/machi/.test(p.url()) && await p.evaluate(() => __town.town.townName !== 'ねえね' && JSON.parse(localStorage.getItem('moko-town-v1')).townName === 'ねえね'), '2人目の まち は べつ（1人目の まちは かわらない）');
    await p.evaluate(() => __town.saveNow && __town.saveNow()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!localStorage.getItem('moko-town-v1@p2')), '2人目の まち は moko-town-v1@p2 に ほぞん');
    await p.goto(B + 'chizu/index.html'); await p.waitForSelector('body[data-ready="1"]'); await p.evaluate(() => { __cz.P.home = 'JP-13'; ACT.czTrip(); });
    await p.goto(B + 'program/index.html'); await p.waitForTimeout(1200);
    ok(/program/.test(p.url()) && await p.evaluate(() => LS === 'piko-prog-v1@p2'), '2人目の プログラミング は piko-prog-v1@p2');
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(1500);
    ok(/abc/.test(p.url()) && await p.evaluate(async () => (await import('./js/game/state.js')).SAVE_KEY === 'abc-adventure-v1@p2'), '2人目の ABCぼうけん は abc-adventure-v1@p2');
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(800);
    await p.evaluate(async () => { LH.recordAttempt({ questionInstanceId: 'kq1', questionKey: 'sansu:add1:1+1', subject: 'sansu', topic: 'add1', isCorrect: true, attemptNumber: 1 }); await LH.flushed(); });
    await p.goto(B + 'index.html'); await p.waitForTimeout(1000);
    await p.evaluate(() => { closePop(); go('settings'); hmSendPop(); }); await p.click('#ov [data-act=hmTo][data-arg=p1]'); await p.click('#ov [data-act=hmGo]');
    ok(await p.evaluate(() => S.notes.list.length === 0 && JSON.parse(localStorage.getItem('moko-math-v1')).notes.list.length === 1), 'はなまる：「だれに」で 1人目に おくれる');
    await p.evaluate(() => { closePop(); sessionStorage.setItem('moko-parent-ok', Date.now()); });
    await p.goto(B + 'parent/index.html'); await p.waitForSelector('#report .kpis', { timeout: 8000 }).catch(() => { });
    ok(await p.evaluate(() => /さくら/.test(document.querySelector('#ktabs button.on').textContent) && /1問/.test(document.querySelector('.kpis').textContent)), '学習レポート：2人目の きろく（1もん）');
    await p.click('#ktabs [data-k=p1]'); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => /はな/.test(document.querySelector('#ktabs button.on').textContent) && /0問/.test(document.querySelector('.kpis').textContent)), '学習レポート：1人目に きりかえ（きろくが まざらない）');
    await p.goto(B + 'index.html'); await p.waitForTimeout(1000); await p.evaluate(() => { closePop(); kidsPop(); }); await p.click('[data-act=kidgo][data-arg=p1]'); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => PCUR === 'p1' && S.points >= 123 && S.notes.list.length === 1), '1人目に もどる（⭐・はなまる）');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('26b. 30ぷん いじょう あいたら「だれが あそぶ？」（docs/kids-profiles-spec.md §15）');
  {
    const roots = require('child_process').execSync('git ls-files "*index.html"', { cwd: ROOT }).toString().trim().split('\n');
    ok(roots.length > 10 && roots.every(f => /common\/kiduse\.js/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))), 'ぜんぶの へやで つかった じかんを のこす');
    const p = await page({ width: 1180, height: 820 }), ago = m => p.evaluate(m => localStorage.setItem('moko-kid-use', JSON.stringify({ t: Date.now() - m * 60000 })), m), has = () => p.locator('#kidask').count();
    const wake = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))), flag = () => p.evaluate(() => KIDUSE.ask);
    await p.goto(B + 'index.html'); await p.waitForTimeout(500); await ago(60); await p.reload(); await p.waitForTimeout(300);
    ok(!(await has()) && !(await flag()), '1人の ときは きかない');
    await p.evaluate(() => { localStorage.setItem('moko-profiles-v1', JSON.stringify({ v: 1, t: 1, cur: 'p2', list: [{ id: 'p1', name: 'はな', grade: 'g1', color: '#ff8fb1' }, { id: 'p2', name: 'さくら', grade: 'nencho', color: '#8fc8ff' }] })); });
    await ago(10); await p.reload(); await p.waitForTimeout(300); const short = await has();
    await ago(31); await p.reload(); await p.waitForSelector('#kidask'); await p.waitForTimeout(4500);
    const a = await p.evaluate(() => ({ n: document.querySelectorAll('#kidask [data-act=kidpicked]').length, first: document.querySelector('#kidask button').dataset.arg, tag: document.querySelector('#kidask button i').textContent, quiet: document.querySelector('#ov').classList.contains('hide') }));
    ok(!short && a.n === 2 && a.first === 'p2' && /つづき/.test(a.tag) && a.quiet, '10ぷん では でない・31ぷん で でる（まえの こ が さき・ほかの おしらせは まだ） ' + JSON.stringify([short, a]));
    await p.click('#kidask [data-arg=p2]'); await p.waitForTimeout(2000);
    ok(!(await has()) && !(await flag()) && await p.evaluate(() => PCUR === 'p2' && !document.querySelector('#ov').classList.contains('hide')), 'まえの こ → そのまま つづく・おしらせ が でる');
    // うらに まわって もどった とき・ちがう こ を えらぶ
    await ago(5); await wake(); const w5 = await has(); await ago(45); await wake(); await p.waitForTimeout(600); const w45 = await has();
    await p.click('#kidask [data-arg=p1]'); await p.waitForTimeout(1200);
    ok(!w5 && w45 === 1 && !(await has()) && await p.evaluate(() => PCUR === 'p1'), 'ひらいた まま もどった とき も 30ぷん で・ちがう こ に きりかえ（もう きかない）');
    // へやの とちゅうでは きかない → おうちに もどったら きく
    for (const u of ['sansu/index.html', 'abc/index.html']) {
      await p.goto(B + u); await p.waitForTimeout(700); await ago(40); await wake(); const inRoom = await has(), f = await flag();
      await p.goto(B + 'index.html'); await p.waitForSelector('#kidask', { timeout: 3000 }).catch(() => { }); const back = await has(); await p.waitForTimeout(500); if (back) await p.click('#kidask [data-arg=p1]');
      await p.goto(B + u); await p.waitForTimeout(300); await p.goto(B + 'index.html'); await p.waitForTimeout(400);
      ok(!inRoom && f && back === 1 && !(await has()), `${u}：とちゅうでは きかない → おうちで きく・すぐ もどった だけ では きかない`);
    }
    // あそんで いる あいだ（さわって いる）は のびる
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(500); await ago(29); await p.evaluate(() => KIDUSE.touch(true)); await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    ok(!(await has()), 'ながく あそんで もどって も きかない');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('27. はじめての おべんきょう（ねんちょう・★1〜★3・めいろ ゆびで たどる。docs/kids-profiles-spec.md §7・§9）');
  {
    const ctx = await browser.newContext({ viewport: { width: 820, height: 1100 } });
    await ctx.addInitScript(() => { window.__noGate = 1; if (!localStorage.getItem('moko-profiles-v1')) localStorage.setItem('moko-profiles-v1', JSON.stringify({ v: 1, t: 1, cur: 'p2', list: [{ id: 'p1', name: 'はな', grade: 'g1', color: '#ff8fb1' }, { id: 'p2', name: 'さくら', grade: 'nencho', color: '#8fc8ff' }] })); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => { closePop(); const g = goals(); return GRADE() === 'nencho' && g.length === 3 && g[0].href === 'hajime/index.html#kazu' && g[2].key === 'abc' && g[2].need === 1 && /ABCぼうけん/.test(g[2].text); }), 'ねんちょう の もくひょう：かず・ひらがな の もんだい・ABCぼうけん ★1こ（クリア まえ）');
    ok(await p.evaluate(() => { const k = PKEY('abc-adventure-v1'), old = localStorage.getItem(k); localStorage.setItem(k, JSON.stringify({ clears: 1 })); const g = goals()[2]; old === null ? localStorage.removeItem(k) : localStorage.setItem(k, old); return g.key === 'eigo' && /テスト/.test(g.text); }), 'ABCぼうけん を クリア したら えいご の 🏆テスト 1かい');
    await p.evaluate(() => go('study'));
    ok(await p.evaluate(() => { const k = [...document.querySelectorAll('.kcards .kcard')]; return k.length === 4 && k[0].getAttribute('href') === 'hajime/index.html' && k[1].getAttribute('href') === 'abc/index.html' && k.every(x => x.querySelector('svg') && x.querySelector('b').textContent.length <= 8); }), 'ねんちょう：おおきな えの カード 4まい（おべんきょう・ABC ぼうけん・おえかき・まち）');
    ok(await p.evaluate(() => { const d = document.querySelector('details.kmore'); return d && !d.open && !!d.querySelector('a.study[href="sansu/index.html"]') && !!d.querySelector('a.study[href="chizu/index.html"]'); }), 'ほかの へやは したに たたんで ある');
    ok(await p.evaluate(() => { window.__noGate = 0; go('study'); const o = document.querySelector('.kcard[data-act=lockedRoom]'); window.__noGate = 1; go('study'); return !!o && /おえかき/.test(o.textContent); }), 'おえかきは もくひょうが できるまで 🔒');
    ok(await p.evaluate(() => { const m = PME(), g = m.grade; m.grade = 'g1'; go('study'); const r = !document.querySelector('.kcards') && !!document.querySelector('a.study[href="sansu/index.html"]'); m.grade = g; go('study'); return r; }), '1ねんせい は いままでの いちらん');
    ok(await p.evaluate(() => !p2Locked('dungeon') && !p2Locked('oekaki') && !p2Locked('machi')), '2人目も ダンジョン・おえかき・まち が ひらく');
    await p.goto(B + 'hajime/index.html'); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.evaluate(() => Object.keys(__hajime.KT).length === 16 && Object.keys(__hajime.KT).every(t => [1, 2, 3].every(lv => { for (let i = 0; i < 40; i++) { const q = __hajime.makeQ(t, lv); if (!q) return false; const ks = q.ch.map(c => String(c.k)); if (new Set(ks).size !== ks.length) return false; if (q.multi ? !q.multi.every(m => ks.includes(m)) : q.build ? !q.build.every(c => q.ch.some(x => x.c === c)) : !ks.includes(String(q.ans))) return false; } return true; })) && __hajime.WORDS.length >= 80), 'もんだい 16しゅるい × ★1〜★3（こたえが せんたくしに ある・おなじ せんたくし なし）');
    ok(await p.evaluate(() => { closePop(); let n = 0, one = true, noTest = true; for (const g of ['kazu', 'hira', 'kan']) { ACT.ktab(g); const c = [...document.querySelectorAll('.kcard')].filter(x => x.querySelector('[data-act=kstart]')); n += c.length; one = one && c.every(x => x.querySelectorAll('[data-act=kstart]').length === 1); noTest = noTest && !/テスト/.test(document.getElementById('view').textContent); } const lastOn = document.querySelector('[data-act=ktab].on').dataset.arg === 'kan' && !!document.querySelector('[data-act=kmaze]'); ACT.ktab('kazu'); return n === 16 && one && noTest && lastOn && document.querySelectorAll('.kcard').length === 8; }), 'かず・ひらがな・ちえ の タブ・れんしゅう と テスト を わけない（ボタン 1つ）');
    await p.evaluate(() => { __hajime.start('kcount', 'p'); });
    for (let k = 0; k < 5; k++) { await p.evaluate(() => __hajime.pickA(__hajime.Q.cur.ans)); await p.waitForTimeout(1400); }
    ok(await p.evaluate(() => S.kids.stk.kcount > 0 && dailyOf(S).sansu === 1 && /よく できました/.test(document.getElementById('ov').textContent)), 'もんだい 5もん → 🏅シール・もくひょう（かず）');
    await p.click('#ov [data-act=close]'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById('ov').classList.contains('hide')), 'けっかの OK で とじる');
    ok(await p.evaluate(() => __hajime.lvOpen('kcount', 2) && !__hajime.lvOpen('kcount', 3) && !__hajime.lvOpen('kmore', 2) && !!document.querySelector('[data-act=klv][data-arg="kcount|2"].on')), '★1 に ごうかく → ★2 が ひらく（ほかの もんだいは まだ）');
    await p.evaluate(() => { closePop(); __hajime.start('kmore', 'p'); });
    for (let k = 0; k < 5; k++) { await p.evaluate(() => { const q = __hajime.Q.cur; __hajime.pickA(q.ch.find(c => String(c.k) !== String(q.ans)).k); __hajime.pickA(q.ans); }); await p.waitForTimeout(1400); }
    ok(await p.evaluate(() => !S.kids.stk.kmore && dailyOf(S).sansu === 2 && /がんばったね/.test(document.getElementById('ov').textContent)), 'まちがえが おおくても とけば もくひょう に かぞえる（シール は 4もん せいかい から）');
    await p.evaluate(() => { closePop(); __hajime.start('kcollect', 'p', 1); }); await p.evaluate(() => { const q = __hajime.Q.cur; __hajime.pickA(q.multi[0]); });
    ok(await p.evaluate(() => /あと 1こ/.test(document.querySelector('.kmsg').textContent)), 'ことば あつめ：1つ みつけると「あと 1こ」');
    await p.evaluate(() => { const q = __hajime.Q.cur; __hajime.pickA(q.multi[1]); }); ok(await p.evaluate(() => /せいかい/.test(document.querySelector('.kmsg').textContent)), 'ことば あつめ：ぜんぶ みつけて せいかい');
    await p.evaluate(() => { closePop(); S.kids.stk['kcollect'] = 1; S.kids.stk['kcollect@2'] = 1; __hajime.start('kcollect', 'p', 3); const q = __hajime.Q.cur, used = []; q.build.forEach(c => { const t = q.ch.find(x => x.c === c && !used.includes(x.k)); used.push(t.k); __hajime.pickA(t.k); }); });
    ok(await p.evaluate(() => /せいかい/.test(document.querySelector('.kmsg').textContent) && /[^＿]/.test(document.getElementById('slots').textContent)), 'ことば あつめ ★3：もじを ならべて ことばを つくる');
    ok(await p.evaluate(() => { const H = __hajime, st = new Set(H.WORDS.map(w => w[1][0])), seen = new Set(); for (let i = 0; i < 120; i++) seen.add(H.makeQ('kword', 1).ans[0]); return [...'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわ'].every(c => st.has(c)) && seen.size >= 40; }), 'えと ことば：50おん（を・ん いがい）の どの もじ からも ことばが ある・ばらばらに でる');
    await p.evaluate(() => { closePop(); S.kids.stk['ktwo'] = 1; __hajime.start('ktwo', 'p', 2); });
    ok(await p.evaluate(() => { const q = __hajime.Q.cur; return q.build.length === 2 && /が$/.test(q.build[0]) && __hajime.VERB.includes(q.build[1]) && !!document.querySelector('.kq svg.act'); }), 'ふたつの ことば ★2：え（うごく）と「〇〇が」「＿＿」の カード');
    await p.evaluate(() => { const q = __hajime.Q.cur; __hajime.pickA(q.ch.find(x => x.c === q.build[1]).k); });
    ok(await p.evaluate(() => __hajime.Q.cur.got.length === 0 && /もういちど/.test(document.querySelector('.kmsg').textContent)), 'ふたつの ことば：じゅんばん が ちがうと もういちど');
    await p.evaluate(() => { const q = __hajime.Q.cur; q.build.forEach(c => __hajime.pickA(q.ch.find(x => x.c === c).k)); });
    ok(await p.evaluate(() => /せいかい/.test(document.querySelector('.kmsg').textContent) && [...document.querySelectorAll('#slots span')].map(e => e.textContent).join(' ') === __hajime.Q.cur.ans), 'ふたつの ことば：「〇〇が」→「＿＿」で せいかい');
    await p.evaluate(() => { closePop(); __hajime.start('kmem', 'p', 1); });
    ok(await p.evaluate(() => __hajime.Q.lock && /おぼえてね/.test(document.querySelector('.kq').textContent)), 'きおく：さいしょに え を みせる');
    await p.waitForTimeout(4400); ok(await p.evaluate(() => !__hajime.Q.lock && /あった ものは/.test(document.querySelector('.kq').textContent)), 'きおく：かくして「あった ものは どれ？」');
    ok(await p.evaluate(async () => { const a = (await LH.getAttempts()).filter(x => x.topic === 'kcount'); return a.length === 5 && a.every(x => x.subject === 'sansu' && x.mode === 'practice' && x.difficulty === 1); }), '学習履歴（さんすう・kcount・★1）');
    await p.evaluate(() => { closePop(); __hajime.start('khira', 'p'); }); const a0 = await p.evaluate(() => __hajime.Q.cur.ans);
    await p.evaluate(() => { const q = __hajime.Q.cur; __hajime.pickA(q.ch.find(c => c.k !== q.ans).k); });
    ok(await p.evaluate(a => __hajime.Q.i === 0 && __hajime.Q.cur.ans === a && /もういちど/.test(document.querySelector('.kmsg').textContent), a0), 'れんしゅう：まちがえても もういちど');
    await p.evaluate(() => { __hajime.mazeNew(); const M = __hajime.M, prev = {}, q = [[0, 0]], seen = new Set(['0,0']); while (q.length) { const [x, y] = q.shift(); const c = M.cells[y * M.w + x]; for (const [d, dx, dy] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) { const k = (x + dx) + ',' + (y + dy); if (c[d] && !seen.has(k)) { seen.add(k); prev[k] = [x + ',' + y, d]; q.push([x + dx, y + dy]); } } } let k = (M.w - 1) + ',' + (M.h - 1), path = []; while (k !== '0,0') { path.unshift(prev[k][1]); k = prev[k][0]; } path.forEach(d => __hajime.mazeMove(d)); });
    await p.waitForTimeout(800);
    ok(await p.evaluate(() => S.kids.maze === 1 && /ゴール/.test(document.getElementById('ov').textContent)), 'めいろ：ゴール で ⭐');
    ok(await p.evaluate(() => { closePop(); const mz = S.kids.mz = S.kids.mz || {}, o1 = mz[1], o2 = mz[2]; mz[1] = 3; mz[2] = 3; let ok = true;
      for (let t = 0; t < 60 && ok; t++) { __hajime.mazeNew(3); const M = __hajime.M, G = M.w * M.h - 1, seen = new Set([0]), q = [0];
        while (q.length) { const i = q.shift(); if (i === G) continue; const c = M.cells[i]; for (const [k, j] of [['n', i - M.w], ['e', i + 1], ['s', i + M.w], ['w', i - 1]]) if (c[k] && !seen.has(j)) { seen.add(j); q.push(j); } }
        ok = M.lv === 3 && M.items.length === 3 && M.items.every(i => i !== G && seen.has(i)); }
      mz[1] = o1; mz[2] = o2; return ok; }), 'めいろ ★3：ほし は ゴール を とおらずに ひろえる ところ だけ');
    await p.evaluate(() => { closePop(); __hajime.mazeNew(1); });
    { const path = await p.evaluate(() => { const M = __hajime.M, prev = {}, q = [[0, 0]], seen = new Set(['0,0']); while (q.length) { const [x, y] = q.shift(); const c = M.cells[y * M.w + x]; for (const [d, dx, dy] of [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]) { const k = (x + dx) + ',' + (y + dy); if (c[d] && !seen.has(k)) { seen.add(k); prev[k] = x + ',' + y; q.push([x + dx, y + dy]); } } } const out = []; let k = (M.w - 1) + ',' + (M.h - 1); while (k !== '0,0') { out.unshift(k.split(',').map(Number)); k = prev[k]; } return out; });
      const box = await p.locator('#mz').boundingBox(), w = await p.evaluate(() => __hajime.M.w), cell = (x, y) => [box.x + (6 + x * 60 + 30) / (w * 60 + 12) * box.width, box.y + (6 + y * 60 + 30) / (w * 60 + 12) * box.height];
      const [sx, sy] = cell(0, 0); await p.mouse.move(sx, sy); await p.mouse.down(); for (const [x, y] of path) { const [px, py] = cell(x, y); await p.mouse.move(px, py, { steps: 3 }); } await p.mouse.up(); await p.waitForTimeout(800); }
    ok(await p.evaluate(() => __hajime.M.done && S.kids.mz[1] === 2 && /ゴール/.test(document.getElementById('ov').textContent)), 'めいろ：ゆびで たどって ゴール');
    await p.evaluate(() => { closePop(); for (const t of Object.keys(__hajime.KT)) S.kids.stk[t] = 1; delete S.kids.stk.kfirst; save(); __hajime.start('kfirst', 'p'); });
    for (let k = 0; k < 5; k++) { await p.evaluate(() => __hajime.pickA(__hajime.Q.cur.ans)); await p.waitForTimeout(1400); }
    ok(await p.evaluate(() => S.owned.includes('h_kidhat') && dailyOf(S).kokugo === 1), 'シール ぜんぶ → ねんちょうさんの きいろい ぼうし・もくひょう（ひらがな）');
    // まちの しゅくだい：ねんちょう は はじめての おべんきょう（さんすう・こくご）・えいご は テスト1・プログラミング は ステージ 1〜3
    await p.evaluate(() => { closePop(); localStorage.setItem(PKEY('piko-prog-v1'), JSON.stringify({ best: { 0: 3, 1: 2, 2: 2, 3: 1, 4: 1 } })); });
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]');
    { const hw = await p.evaluate(() => Object.fromEntries([['mob_pig', 'sansu'], ['mob_tanuki', 'kokugo'], ['mob_frog', 'prog']].map(([id, subj]) => { const a = __town.hwState({ id, subj }).active; return [id, a && a.key]; })));
      ok(/^k[a-z]+-[123]$/.test(hw.mob_pig) && /^k[a-z]+-[123]$/.test(hw.mob_tanuki) && +hw.mob_frog < 3, 'ねんちょう の まちの しゅくだい は やさしい（はじめての おべんきょう・ステージ 1〜3）' + JSON.stringify(hw)); }
    await p.evaluate(() => { closePop(); __town.openHomework({ id: 'mob_tanuki', name: 'たぬきの ポン', subj: 'kokugo', sname: 'こくご', page: '../kokugo/index.html' }); });
    await p.click('#ov a.big'); await p.waitForSelector('body[data-ready="1"]'); await p.waitForTimeout(600);
    ok(/hajime\/index.html#hw=mob_tanuki\|k/.test(p.url()) && await p.evaluate(() => !!__hajime.Q && __hajime.KT[__hajime.Q.t].g === 'hira'), 'てつだう → はじめての おべんきょう の もんだい が すぐ はじまる');
    for (let k = 0; k < 5; k++) { await p.evaluate(() => { const q = __hajime.Q.cur; if (q.multi) q.multi.forEach(m => __hajime.pickA(m)); else if (q.build) { const used = []; q.build.forEach(c => { const t = q.ch.find(x => x.c === c && !used.includes(x.k)); used.push(t.k); __hajime.pickA(t.k); }); } else __hajime.pickA(q.ans); }); await p.waitForTimeout(1500); }
    ok(await p.evaluate(() => S.hw.mob_tanuki > 0 && !!document.querySelector('#ov .hwdone a[href="../machi/index.html"]')), '5もん とくと しゅくだい できた・まちに もどる ボタン');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('28. けいたい：したの タブが がめんの なかに ある（Safari の ツールバーで たかさが かわっても）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { window.__noGate = 1; });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(1200); await p.evaluate(() => closePop());
    const navIn = () => p.evaluate(() => Math.round(document.querySelector('nav').getBoundingClientRect().bottom) <= innerHeight);
    ok(await navIn(), 'はじめ：タブが みえる');
    await p.setViewportSize({ width: 390, height: 580 }); await p.waitForTimeout(300);
    ok(await navIn() && await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--app-h') === innerHeight + 'px'), 'たかさが ちいさく なっても タブが みえる（--app-h）');
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(600); await p.goBack(); await p.waitForTimeout(800);
    ok(await navIn(), 'ほかの へやから もどっても タブが みえる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await ctx.close();
  }

  console.log('29. さんすう：3つの かず（たしざん・ひきざん まぜ）');
  {
    const p = await page({ width: 820, height: 1100 });
    await p.goto(B + 'sansu/index.html'); await p.waitForTimeout(1200); await p.evaluate(() => closePop());
    ok(await p.evaluate(() => { for (let i = 0; i < 2000; i++) for (const id of ['add3', 'mix3']) { const q = TYPE[id].gen(), a = ansOf(q), m = q[1] === '+' ? q[0] + q[2] : q[0] - q[2]; if (q.length !== 5 || a < 0 || a > 20 || m < 0 || [q[0], q[2], q[4]].some(v => v < 1 || v > 9) || (id === 'mix3' && !q.includes('-'))) return false; } return ansOf([7, '-', 2, '+', 4]) === 9 && ansOf([9, '-', 3, '-', 2]) === 4 && S.settings.types.add3.on && S.settings.types.mix3.on; }), '3つの 1けたの かず：こたえ 0〜20・とちゅうも マイナスに ならない・はじめから オン');
    ok(await p.evaluate(() => [0, 1, 2].every(lv => testLimit('add3', lv) > 0 && testLimit('mix3', lv) > 0 && testItem('add3-' + (lv + 1)) && testItem('mix3-' + (lv + 1)))), 'テストの じかん と ごほうび（3だんかい）');
    await p.evaluate(() => startQuiz('mix3')); ok(/[＋−] \d [＋−] \d =/.test(await p.textContent('#view')), 'もんだいの ひょうじ（3つの かず）');
    await p.evaluate(() => startTest('add3-1'));
    for (let k = 0; k < 400; k++) { const st = await p.evaluate(() => test && test.phase); if (!st || st === 'done') break; if (st === 'run' && !(await p.evaluate(() => !test || test.lock))) { const a = await p.evaluate(() => String(ansOf(test.cur.p))); for (const d of a) await p.click(`[data-act=key][data-arg="${d}"]`); await p.click('[data-act=answer]'); } await p.waitForTimeout(120); }
    await p.waitForTimeout(600);
    ok(await p.evaluate(() => S.tests['add3-1'] && S.tests['add3-1'].pass && S.owned.includes('a_dango')), 'テスト1 ごうかく → さんしょく だんご');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('30. テスト ちゅうは したの タブ・🏠 を かくす（さわって おうちに もどらない）');
  for (const [room, key] of [['sansu', 'add1-1'], ['kokugo', 'k1yomi-1']]) {
    const p = await page({ width: 820, height: 1100 });
    await p.goto(B + room + '/index.html'); await p.waitForTimeout(1200); await p.evaluate(() => closePop());
    ok(await p.isVisible('nav') && await p.isVisible('#tohub'), room + '：ふだんは タブ と 🏠 が みえる');
    await p.evaluate(k => startTest(k), key); await p.waitForTimeout(300);
    ok(!(await p.isVisible('nav')) && !(await p.isVisible('#tohub')), room + '：テスト ちゅうは かくれる');
    await p.waitForFunction(() => test && test.phase === 'run', null, { timeout: 8000 });
    await p.click('.tinfo .tquit'); ok(await p.isVisible('#ov [data-act=tquitok]'), room + '：「やめる」→ かくにん');
    await p.click('#ov [data-act=close]'); ok(await p.evaluate(() => !!test && view === 'test'), room + '：「つづける」で テストに もどる');
    await p.click('.tinfo .tquit'); await p.click('#ov [data-act=tquitok]'); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !test && view === 'tests') && await p.isVisible('nav'), room + '：やめると テストの いちらん・タブが もどる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('12b. ABCぼうけん：「はじめから」でも これまでに おぼえた もじは へらない');
  {
    const p = await page({ width: 1024, height: 768 });
    await p.goto(B + 'index.html'); await p.waitForTimeout(300);
    // 1かい クリアした あとに「はじめから」に した データ（learned は 1こ だけ。records には 26もじ）
    await p.evaluate(() => { const recs = {}; 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(L => recs[L] = { asked: 3, correct: 3, streak: 3, box: 2, last: Date.now() }); recs['w:apple'] = { asked: 2, correct: 2, streak: 2, box: 2, last: Date.now() };
      localStorage.setItem('abc-adventure-v1', JSON.stringify({ v: 1, t: 1, started: true, clears: 1, learned: ['A'], words: {}, records: recs, stars: 30, starsSent: 30, flags: { intro: true } })); });
    await p.goto(B + 'abc/index.html'); await p.waitForTimeout(800);
    ok(/これまでに おぼえた もじ 26\/26/.test(await p.textContent('#clears')), 'タイトルに「これまでに おぼえた もじ 26/26」');
    const r = await p.evaluate(async () => { const m = await import('./js/game/state.js'); const S = m.load(); const R = m.replayState(S); m.save(R); const d = JSON.parse(localStorage.getItem('abc-adventure-v1'));
      return { ever: S.ever.learned.length, word: S.ever.words.includes('apple'), keep: d.ever.learned.length, learnedReset: d.learned.length === 0 }; });
    ok(r.ever === 26 && r.word && r.keep === 26 && r.learnedReset, '「はじめから」で ぼうけんは もどるが、おぼえた もじ（ever）は のこる ' + JSON.stringify(r));
    await p.goto(B + 'eigo/index.html#tests'); await p.waitForTimeout(600);
    ok(!!await p.$('[data-act=tready][data-arg="ealisten-1"]'), 'えいごの へやの テストも これまでに おぼえた もじで できる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  console.log('12a. えいごの こえ（iPad で「Capital A」と よまれない）');
  {
    const p = await page(); await p.goto(B + 'abc/index.html'); await p.waitForTimeout(300);
    const r = await p.evaluate(async () => {
      const { LETTERS } = await import('./js/data/letters.js'), { speakable } = await import('./js/engine/audio.js');
      return { bad: LETTERS.filter(L => /^[A-Z]$/.test(L.speak)).map(L => L.id), A: speakable('A'), e: speakable('e'), word: speakable('apple') };
    });
    ok(r.bad.length === 0 && r.A === 'eigh' && r.e === 'ee' && r.word === 'apple', 'もじの よみは おおもじ 1つに しない ' + JSON.stringify(r));
    await p.context().close();
  }

  console.log('12. ブロックタウン（program/build/）');
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'program/build/index.html');
    await p.waitForSelector('body[data-ready="1"]', { timeout: 15000 });
    ok(await p.evaluate(() => __build.world.count()) === 256 && await p.isVisible('#help'), 'ひらく（くさの じめん 16×16・あそびかた）');
    await p.click('#helpOk'); await p.evaluate(() => { __build.ui.quest.done = [1, 2, 3, 4, 5]; }); // おだいの クリア画面が でない ように
    const W = () => p.evaluate(() => __build.world.toJSON().blocks.filter(b => b[1] > 0).map(b => b.join(':')).sort().join(' '));
    // タッチ：1かいめ プレビュー → 2かいめ おく
    const tapTop = async (x, y, z) => { const s = await p.evaluate(a => __build.toScreen(...a), [x + .5, y + 1, z + .5]); await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(60); };
    await p.click('.blk[data-id=stone]');
    await tapTop(8, 0, 8);
    ok(await p.evaluate(() => { const t = __build.ui.pending; return t && t.ok && t.x === 8 && t.y === 1 && t.z === 8 && __build.world.count() === 256; }) && await p.isVisible('#ok'), 'タップで プレビュー（まだ おかない）');
    await tapTop(8, 0, 8);
    ok(await W() === '8:1:8:stone', 'もういちど タップで おく');
    await p.click('.blk[data-id=wood]'); await tapTop(8, 1, 8); await p.click('#ok');
    await tapTop(8, 2, 8); await tapTop(8, 2, 8);
    ok(await W() === '8:1:8:stone 8:2:8:wood 8:3:8:wood', 'つみあげる（「ここに おく」ボタンも）');
    // おけない ところ：はなの うえ
    await p.evaluate(() => __build.world.place(3, 1, 3, 'flower'));
    const fl = await p.evaluate(() => __build.toScreen(3.5, 1.72, 3.5));
    await p.touchscreen.tap(fl.x, fl.y);
    ok(await p.evaluate(() => __build.ui.pending && !__build.ui.pending.ok && __build.ui.pending.reason === 'top') && !await p.isVisible('#ok'), 'おけない ところは あかい プレビュー ' + await p.evaluate(() => JSON.stringify(__build.ui.pending)));
    await p.touchscreen.tap(fl.x, fl.y);
    ok(!/3:2:3/.test(await W()), 'おけない ところには おかない');
    // けす
    await p.click('#mErase'); await tapTop(8, 2, 8); await tapTop(8, 2, 8);
    ok(await W() === '3:1:3:flower 8:1:8:stone 8:2:8:wood', 'けす ' + await W());
    await p.click('#undo');
    ok(/8:3:8:wood/.test(await W()), 'もどす');
    await p.click('#redo');
    ok(!/8:3:8:wood/.test(await W()), 'やりなおす');
    // やね（まわす）
    await p.click('.blk[data-id=roof]'); ok(await p.isVisible('#rot'), 'やねは まわせる');
    await p.click('#rot'); await tapTop(10, 0, 10); await tapTop(10, 0, 10);
    ok(/10:1:10:roof:1/.test(await W()), 'むきも ほぞん');
    // カメラ
    const c0 = await p.evaluate(() => __build.scene.camState());
    await p.click('#turnR'); await p.waitForTimeout(500);
    const c1 = await p.evaluate(() => __build.scene.camState());
    await p.click('#zIn');
    const c2 = await p.evaluate(() => __build.scene.camState());
    ok(Math.abs(c1.az - c0.az - Math.PI / 2) < .01 && c2.zoom > c1.zoom, 'カメラ：90ど かいてん・ズーム');
    // まわしたあとも タップの ばしょが あう
    await p.click('.blk[data-id=brick]'); await tapTop(2, 0, 12); await tapTop(2, 0, 12);
    ok(/2:1:12:brick/.test(await W()), 'まわしたあとも おける');
    await p.click('#camReset'); await p.waitForTimeout(600);
    const c3 = await p.evaluate(() => __build.scene.camState());
    ok(Math.abs(c3.az - Math.PI / 4) < .01 && c3.zoom === 1, 'カメラを もとに もどす');
    // ドラッグで まわす（ブロックは おかない）
    const before = await W();
    await p.mouse.move(400, 200); await p.mouse.down(); await p.mouse.move(480, 200, { steps: 5 }); await p.mouse.up();
    ok(await W() === before && Math.abs((await p.evaluate(() => __build.scene.camState())).az - c3.az) > .1, 'ドラッグは かいてんだけ');
    // とじて また ひらいても のこる
    const saved = await W();
    await p.waitForTimeout(500); await p.reload(); await p.waitForSelector('body[data-ready="1"]');
    ok(await W() === saved && !await p.isVisible('#help'), 'とじても のこる（' + saved.split(' ').length + 'こ）');
    // IndexedDB だけ のこっていても よめる
    await p.evaluate(() => localStorage.removeItem('robomoko-build-v1')); await p.reload(); await p.waitForSelector('body[data-ready="1"]');
    ok(await W() === saved, 'IndexedDB からも よめる');
    // はじめから（かくにん つき）
    await p.click('#menu'); await p.click('#askNew'); await p.click('#newNo');
    ok(await W() === saved, '「やめる」なら そのまま');
    await p.click('#menu'); await p.click('#askNew'); await p.click('#newYes');
    ok(await W() === '' && await p.evaluate(() => __build.world.count()) === 256, 'はじめから');
    await p.click('#undo'); ok(await W() === saved, 'はじめからも もどせる');
    // ロボット用：batch は 1かいの もどすで まとめて もどる
    await p.evaluate(() => __build.world.batch(w => { for (let i = 0; i < 3; i++) w.place(0, 1 + i, 0, 'stone'); }));
    await p.click('#undo'); ok(!/0:1:0/.test(await W()), 'batch は まとめて もどる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    // ほかの セーブには さわらない
    ok(await p.evaluate(() => !localStorage.getItem('moko-math-v1') && !localStorage.getItem('piko-prog-v1')), 'ほかの ゲームの データに さわらない');
    await ctx.close();
  }

  console.log('13. ブロックタウン：ロボットに おねがい');
  {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'program/build/index.html');
    await p.waitForSelector('body[data-ready="1"]', { timeout: 15000 }); await p.click('#helpOk'); await p.evaluate(() => { __build.ui.quest.done = [1, 2, 3, 4, 5]; }); // おだいの クリア画面が でない ように
    const W = () => p.evaluate(() => __build.world.toJSON().blocks.filter(b => b[1] > 0).map(b => b.join(':')).sort().join(' '));
    const add = c => p.evaluate(c => document.querySelector(`#rpal [data-cmd='${JSON.stringify(c)}']`).click(), c);
    const idle = () => p.waitForFunction(() => __build.runner.state === 'idle', null, { timeout: 15000 });
    await p.click('#tabRobot'); await p.waitForFunction(() => Math.abs(Math.sin(__build.scene.az * 2)) < .01, null, { timeout: 5000 }).catch(() => {});
    ok(await p.isVisible('#rpanel') && !await p.isVisible('#palette') && await p.evaluate(() => Math.abs(Math.sin(__build.scene.az * 2)) < .01), 'ロボットモード（やじるしが まっすぐに なる むき）');
    await p.evaluate(() => __build.robot.moveTo(2, 10));
    // 4かい くりかえす：きを おく → みぎに すすむ
    await add({ t: 'loop' }); await p.click('#prog .lno'); await p.click('#prog .lno');
    await add({ t: 'put', b: 'wood' }); await add({ t: 'R' });
    ok(await p.evaluate(() => JSON.stringify(__build.prog)) === '[{"t":"loop","n":4,"body":[{"t":"put","b":"wood"},{"t":"R"}]}]', 'めいれいを ならべる（プログラミングと おなじ かたち）');
    await p.click('#rSpeed'); await p.click('#rPlay'); await idle();
    ok(await W() === '2:1:10:wood 3:1:10:wood 4:1:10:wood 5:1:10:wood' && await p.evaluate(() => __build.robot.x === 6), 'じっこうで きの かべが できる');
    await p.click('#undo'); ok(await W() === '', 'じっこう 1かい分を まとめて もどせる');
    await p.click('#redo');
    // うえに つむ（おく を つづけると たかく なる）・こわす
    await p.evaluate(() => { __build.robot.moveTo(8, 4); __build.prog = [{ t: 'put', b: 'stone' }, { t: 'put', b: 'stone' }, { t: 'put', b: 'brick' }, { t: 'break' }, { t: 'wait' }]; });
    await p.click('#rPlay'); await idle();
    ok(/8:1:4:stone 8:2:4:stone/.test(await W()) && !/8:3:4/.test(await W()) && await p.evaluate(() => __build.robot.y === 3), 'つみあげる・こわす・まつ');
    // 1ステップ・いちじていし・ていし
    await p.evaluate(() => { __build.robot.moveTo(12, 12); __build.prog = [{ t: 'put', b: 'brick' }, { t: 'U' }, { t: 'put', b: 'brick' }, { t: 'U' }]; });
    await p.click('#rStep');
    ok(await p.evaluate(() => __build.runner.state === 'pause') && /12:1:12:brick/.test(await W()) && !/12:1:11/.test(await W()) && await p.isVisible('#c0.run'), '1ステップ じっこう（いまの めいれいが ひかる）');
    await p.click('#rStep'); await p.click('#rStep');
    ok(/12:1:11:brick/.test(await W()), 'もう1ステップ');
    await p.click('#rStop'); await idle();
    ok(await p.evaluate(() => __build.runner.state === 'idle' && __build.robot.z === 11), 'ていし（つくった ものは のこる）');
    await p.evaluate(() => { __build.runner.speed = 0; }); await p.click('#rPlay'); await p.waitForTimeout(100); await p.click('#rPlay');
    ok(await p.evaluate(() => __build.runner.state === 'pause'), 'いちじていし');
    await p.click('#rStop'); await idle();
    // まちがい：そとに でる
    await p.evaluate(() => { __build.runner.speed = 2; __build.robot.moveTo(15, 0); __build.prog = [{ t: 'R' }]; });
    await p.click('#rPlay'); await idle();
    ok(await p.isVisible('#c0.err') && /そと/.test(await p.textContent('#toast')), 'そとに でようと すると とまって おしえる');
    // ながすぎる プログラムは いれられない
    await p.evaluate(() => { __build.prog = []; }); for (let i = 0; i < 41; i++) await add({ t: 'wait' });
    ok(await p.evaluate(() => __build.prog.length) === 40, 'めいれいは 40こ まで');
    await p.evaluate(() => { __build.prog = Array.from({ length: 5 }, () => ({ t: 'loop', n: 9, body: Array(7).fill({ t: 'wait' }) })); });
    ok(await p.evaluate(async () => (await import('./js/robot/program.js')).steps(__build.prog).length) <= 600, 'じっこうの かずにも じょうげん');
    // めいれいを タップで けす
    await p.evaluate(() => { __build.prog = [{ t: 'R' }, { t: 'U' }]; });
    await p.click('#c0'); ok(await p.evaluate(() => JSON.stringify(__build.prog)) === '[{"t":"U"}]', 'めいれいを タップで けす');
    // せかいを タップで ロボを うごかす
    const s = await p.evaluate(() => __build.toScreen(7.5, 1, 13.5)); await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(500);
    ok(await p.evaluate(() => __build.robot.x === 7 && __build.robot.z === 13), 'タップした ところへ ロボが いく');
    // とじても のこる
    await p.waitForTimeout(500); const w0 = await W(); await p.reload(); await p.waitForSelector('body[data-ready="1"]');
    ok(await W() === w0 && await p.evaluate(() => __build.ui.app === 'robot' && __build.robot.x === 7 && JSON.stringify(__build.prog) === '[{"t":"U"}]'), 'プログラム・ロボの ばしょも のこる');
    // つくる モードに もどって てで なおせる
    await p.click('#tabFree'); await p.click('#mErase');
    const t = await p.evaluate(() => __build.toScreen(2.5, 2, 10.5)); await p.touchscreen.tap(t.x, t.y); await p.touchscreen.tap(t.x, t.y);
    ok(!/2:1:10:wood/.test(await W()) && await p.isVisible('#palette'), 'ロボの たてものを てで なおせる');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('50. ふしぎな じっけんしつ（science/）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    await p.evaluate(() => { closePop(); S.points = 100; save(); go('study'); });
    ok(await p.locator('a.study[href="science/index.html"]').count() === 1, 'おべんきょう に「ふしぎな じっけんしつ」の カード');
    const math0 = await p.evaluate(() => localStorage.getItem('moko-math-v1'));
    // こわれた データ が あっても ほかの へや の データ は そのまま
    await p.evaluate(() => localStorage.setItem('moko-science-v1', '{こわれた'));
    await p.goto(B + 'science/index.html'); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.locator('.room').count() === 7 && await p.locator('.room.soon').count() === 0, 'けんきゅうじょ：けんきゅうしつ 7つ（うちゅう まで ぜんぶ あそべる）');
    ok(JSON.parse(await p.evaluate(() => localStorage.getItem('moko-math-v1'))).points === JSON.parse(math0).points, 'こわれた じっけんしつ の データ で おうち の データ は かわらない');
    // ぶつり：じしゃく
    const mag = await p.evaluate(async () => {
      const lab = (await import('./js/labs/magnet/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); } }; sess.ws = { instances: def.setup() }; sess.origin = Object.fromEntries(sess.ws.instances.map(i => [i.instanceId, { ...i.position }])); sess.sim = lab.createSim(sess); return sess; };
      const run = (s, sec, f) => { for (let t = 0; t < sec; t += 1 / 480) { f && f(t); s.sim.step(1 / 480); } };
      const L = (a, b, t) => a + (b - a) * Math.min(1, t), r = {};
      for (const id of ['s1', 's3', 's4', 's5']) {
        const s = mk(lab.experiments[0]); s.ws.instances = s.ws.instances.filter(i => i.instanceId === 'mag' || i.instanceId === id); s.sim.reset();
        const e = s.sim.entry(id), tx = e.body.x - e.def.shape.w / 2000 - 0.041, ty = e.body.y, m = s.sim.entry('mag'), x0 = m.body.x, y0 = m.body.y;
        run(s, 0.5, t => s.sim.setDrag('mag', L(x0, tx - 0.03, t * 2), L(y0, ty, t * 2))); run(s, 1.5, t => s.sim.setDrag('mag', L(tx - 0.03, tx, t), ty));
        r[e.def.id] = s.obs.some(o => o.t === 'sample' && o.pulled);
      }
      // N-S は ひきあう・S-S は しりぞけあう
      let s = mk(lab.experiments[1]); run(s, 2, t => s.sim.setDrag('m1', 0.09 + Math.min(t, 1.5) * 0.06, 0.15)); r.attract = s.obs.some(o => o.key === 'pair:attract:N-S');
      s = mk(lab.experiments[1]); s.ws.instances[0].rotation = Math.PI; s.sim.reset(); run(s, 2, t => s.sim.setDrag('m1', 0.09 + Math.min(t, 1.5) * 0.06, 0.15)); r.repel = s.obs.some(o => o.key === 'pair:repel:S-S') && s.sim.entry('m2').body.x > 0.26;
      // とおい と ちから が よわい（2cm と 6cm）
      s = mk(lab.experiments[0]); const P = (await import('./js/labs/magnet/physics.js'));
      const poles = P.polesOf(s.sim.entry('mag')); const B = d => Math.hypot(...Object.values(P.fieldAt(0.17 + 0.033 + d, 0.235, poles, false)));
      r.dist = B(0.02) > B(0.06) * 5;
      // かさねても はっさん しない
      s = mk(lab.experiments[1]); s.ws.instances[1].position = { x: 0.09, y: 0.15 }; s.sim.reset(); run(s, 1); r.finite = s.sim.entries.every(e => Number.isFinite(e.body.x) && Number.isFinite(e.body.y));
      // ほういじしん は じしゃく の ほう を むく
      s = mk(lab.experiments[1]); s.ws.instances.push({ instanceId: 'cp', instrumentId: 'compass', position: { x: 0.17, y: 0.15 }, rotation: 0, parameters: {}, state: {} }); s.sim.reset(); run(s, 2);
      const nd = s.ws.instances.find(i => i.instanceId === 'cp').state.needle; r.compass = Math.abs(Math.cos(nd)) > 0.8;
      return r;
    });
    ok(mag.nail && !mag.copper_plate && !mag.aluminum_plate && !mag.wood_block, 'じしゃく：てつ は ひきよせられ、どう・アルミ・き は うごかない ' + JSON.stringify(mag));
    ok(mag.attract && mag.repel, 'じしゃく：N と S は ひきあい、S と S は しりぞけあう');
    ok(mag.dist && mag.finite && mag.compass, 'じしゃく：はなれる と よわい・かさねても はっさん しない・ほういじしん が じば を さす');
    // ぶつり：でんき
    const el = await p.evaluate(async () => {
      const { solveCircuit } = await import('./js/labs/electricity/circuit.js');
      const bat = (id, V = 1.5) => ({ id, kind: 'bat', pos: id + ':p', neg: id + ':n', V, r: 0.3 }), R = (id, a, b, r) => ({ id, kind: 'R', a, b, R: r });
      const I1 = solveCircuit([bat('b'), R('L', 'L:a', 'L:b', 5), R('w1', 'b:p', 'L:a', .02), R('w2', 'L:b', 'b:n', .02)]).cur.get('L');
      const I0 = solveCircuit([bat('b'), R('L', 'L:a', 'L:b', 5), R('w1', 'b:p', 'L:a', .02)]).cur.get('L');
      const ser = solveCircuit([bat('b'), R('L', 'L:a', 'L:b', 5), R('M', 'M:a', 'M:b', 5), R('w1', 'b:p', 'L:a', .02), R('w2', 'L:b', 'M:a', .02), R('w3', 'M:b', 'b:n', .02)]);
      const par = solveCircuit([bat('b'), R('L', 'L:a', 'L:b', 5), R('M', 'M:a', 'M:b', 5), R('w1', 'b:p', 'L:a', .02), R('w2', 'L:b', 'b:n', .02), R('w3', 'b:p', 'M:a', .02), R('w4', 'M:b', 'b:n', .02)]);
      const two = solveCircuit([bat('b'), bat('c'), R('L', 'L:a', 'L:b', 5), R('w1', 'c:p', 'L:a', .02), R('w2', 'b:p', 'c:n', .02), R('w3', 'L:b', 'b:n', .02)]).cur.get('L');
      const near = (a, b) => Math.abs(a - b) < 1e-3;
      return { closed: near(I1, 1.5 / 5.34), open: Math.abs(I0) < 1e-6, series: near(ser.cur.get('L'), 1.5 / 10.36) && near(ser.cur.get('M'), ser.cur.get('L')), parallel: near(par.cur.get('L'), par.cur.get('M')) && near(par.cur.get('b'), par.cur.get('L') * 2), two: near(two, 3 / 5.66) };
    });
    ok(el.closed && el.open, 'でんき：とじた かいろ で でんりゅう（オームの ほうそく）・ひらいた かいろ は 0 ' + JSON.stringify(el));
    ok(el.series && el.parallel && el.two, 'でんき：ちょくれつ・へいれつ・でんち 2こ の でんりゅう が ただしい');
    // でんじしゃく：かいろ の でんりゅう → じきょく → クリップ が うごく（でんき と じしゃく の けいさん が つながる）
    const em = await p.evaluate(async () => {
      const lab = (await import('./js/labs/electricity/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), origin: {}, emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); }, toast() { } }; sess.ws = { instances: def.setup(), connections: def.connections ? def.connections() : [] }; for (const i of sess.ws.instances) sess.origin[i.instanceId] = { ...i.position }; sess.wsObj = { setState(id, k, v) { sess.ws.instances.find(i => i.instanceId === id).state[k] = v; } }; sess.sim = lab.createSim(sess); return sess; };
      const run = (s, sec) => { for (let t = 0; t < sec; t += 1 / 480) s.sim.step(1 / 480); };
      const goal = (s) => lab.conditions[s.def.goal](s).done, has = (s, t) => s.obs.some(o => o.t === t), find = (s, id) => s.ws.instances.find(i => i.instanceId === id);
      const r = {};
      let s = mk(lab.experiments.find(e => e.id === 'E04')); run(s, 1); r.offStill = !has(s, 'em_pull') && Math.abs(s.sim.res('coil').q || 0) < 0.01;
      s.sim.onTap(find(s, 'sw')); run(s, 1.5); r.onPull = has(s, 'em_pull') && Math.abs(s.sim.res('coil').q) > 20;
      s.sim.onTap(find(s, 'sw')); run(s, 0.3); r.e04 = has(s, 'em_off') && goal(s);
      s = mk(lab.missions.find(m => m.id === 'EM06')); run(s, 2); r.far100 = !goal(s);
      find(s, 'coil').parameters.turns = 200; s.sim.update('param'); run(s, 2); r.far200 = goal(s) && has(s, 'em_strong');
      s = mk(lab.missions.find(m => m.id === 'EM06')); s.ws.instances.push({ instanceId: 'b2', instrumentId: 'battery', position: { x: 0.15, y: 0.21 }, rotation: 0, parameters: {}, state: {} });
      s.ws.connections = [{ id: 'x1', from: { instanceId: 'bat', portId: 'pos' }, to: { instanceId: 'b2', portId: 'neg' } }, { id: 'x2', from: { instanceId: 'b2', portId: 'pos' }, to: { instanceId: 'coil', portId: 'a' } }, { id: 'x3', from: { instanceId: 'coil', portId: 'b' }, to: { instanceId: 'bat', portId: 'neg' } }];
      s.sim.reset(); run(s, 2); r.far2bat = goal(s);
      s = mk(lab.missions.find(m => m.id === 'EM05')); run(s, 2); const n1 = find(s, 'cmp').state.needle;
      s.ws.connections = [{ id: 'y1', from: { instanceId: 'bat', portId: 'pos' }, to: { instanceId: 'coil', portId: 'b' } }, { id: 'y2', from: { instanceId: 'coil', portId: 'a' }, to: { instanceId: 'bat', portId: 'neg' } }];
      s.sim.update('connect'); run(s, 2); const n2 = find(s, 'cmp').state.needle; r.reverse = goal(s) && Math.abs(Math.cos(n1 - n2) + 1) < 0.2;
      // でんき だけ の とき は いままで どおり（まいフレーム うごかない）
      s = mk(lab.experiments.find(e => e.id === 'E01')); r.plainNotRT = !s.sim.realtime;
      return r;
    });
    // LED・けんりゅうけい・でんあつけい：ダイオード の むき・でんあつ が たりない・でんりゅう を くらべる・でんあつ の たしざん
    const led = await p.evaluate(async () => {
      const lab = (await import('./js/labs/electricity/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), origin: {}, emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); }, toast() { } }; sess.ws = { instances: def.setup(), connections: def.connections ? def.connections() : [] }; sess.wsObj = { setState(id, k, v) { sess.ws.instances.find(i => i.instanceId === id).state[k] = v; } }; sess.sim = lab.createSim(sess); return sess; };
      const goal = s => lab.conditions[s.def.goal](s).done, C = (id, a, pa, b, pb) => ({ id, from: { instanceId: a, portId: pa }, to: { instanceId: b, portId: pb } });
      const flip = (s, id, [p, q]) => { for (const c of s.ws.connections) for (const e of [c.from, c.to]) if (e.instanceId === id) e.portId = e.portId === p ? q : e.portId === q ? p : e.portId; s.sim.update('flip'); };
      const add = (s, id, k) => s.ws.instances.push({ instanceId: id, instrumentId: k, position: { x: 0.1, y: 0.1 }, rotation: 0, parameters: {}, state: {} });
      const r = {};
      let s = mk(lab.experiments.find(e => e.id === 'E05')); r.revDark = Math.abs(s.sim.res('L').I) < 1e-6 && !goal(s);
      flip(s, 'L', ['a', 'k']); r.fwdLit = s.sim.res('L').I > 0.015 && s.sim.res('L').I < 0.03 && goal(s);
      s = mk(lab.experiments.find(e => e.id === 'E06')); const g1 = s.sim.res('G').I; flip(s, 'bat', ['pos', 'neg']); r.galv = g1 > 0.2 && s.sim.res('G').I < -0.2 && goal(s);
      s = mk(lab.missions.find(m => m.id === 'EM08')); r.oneBat = s.sim.res('L').I < 1e-6 && s.obs.some(o => o.t === 'led_low');
      add(s, 'b2', 'battery'); s.ws.connections = [C('x', 'bat', 'pos', 'b2', 'neg'), C('y', 'b2', 'pos', 'L', 'a'), C('z', 'L', 'k', 'bat', 'neg')]; s.sim.update('connect'); r.twoBat = goal(s);
      s = mk(lab.missions.find(m => m.id === 'EM07')); s.ws.connections.push(C('a', 'b2', 'pos', 'G', 'a'), C('b', 'G', 'b', 'L', 'a'), C('c', 'L', 'k', 'b1', 'neg')); s.sim.update('connect');
      s.ws.connections = [s.ws.connections[0], C('a', 'b2', 'pos', 'G', 'a'), C('b', 'G', 'b', 'B', 'a'), C('c', 'B', 'b', 'b1', 'neg')]; s.sim.update('connect'); r.compare = goal(s) && s.sim.res('G').I > 10 * s.obs.find(o => o.t === 'meter_led').I;
      s = mk(lab.missions.find(m => m.id === 'EM09')); s.ws.connections = [C('a', 'b1', 'pos', 'V', 'a'), C('b', 'V', 'b', 'b1', 'neg')]; s.sim.update('connect'); const v1 = s.sim.res('V').V;
      s.ws.connections = [C('s', 'b1', 'pos', 'b2', 'neg'), C('a', 'b2', 'pos', 'V', 'a'), C('b', 'V', 'b', 'b1', 'neg')]; s.sim.update('connect'); r.volt = Math.abs(v1 - 1.5) < 0.05 && Math.abs(s.sim.res('V').V - 3) < 0.05 && goal(s);
      s = mk(lab.missions.find(m => m.id === 'EM08')); for (const k of ['b2', 'b3', 'b4']) add(s, k, 'battery');
      s.ws.connections = [C('1', 'bat', 'pos', 'b2', 'neg'), C('2', 'b2', 'pos', 'b3', 'neg'), C('3', 'b3', 'pos', 'b4', 'neg'), C('4', 'b4', 'pos', 'L', 'a'), C('5', 'L', 'k', 'bat', 'neg')]; s.sim.update('connect'); r.burn = s.ws.instances.find(i => i.instanceId === 'L').state.broken === true;
      return r;
    });
    // モーター：まわる・むき・はやい（でんち ちょくれつ）・ゆっくり（でんきゅう を ちょくれつ）
    const mot = await p.evaluate(async () => {
      const lab = (await import('./js/labs/electricity/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), origin: {}, emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); }, toast() { } }; sess.ws = { instances: def.setup(), connections: def.connections ? def.connections() : [] }; sess.wsObj = { setState(id, k, v) { sess.ws.instances.find(i => i.instanceId === id).state[k] = v; } }; sess.sim = lab.createSim(sess); return sess; };
      const goal = s => lab.conditions[s.def.goal](s).done, C = (id, a, pa, b, pb) => ({ id, from: { instanceId: a, portId: pa }, to: { instanceId: b, portId: pb } });
      const add = (s, id, k) => s.ws.instances.push({ instanceId: id, instrumentId: k, position: { x: 0.1, y: 0.1 }, rotation: 0, parameters: {}, state: {} });
      const r = {};
      let s = mk(lab.experiments.find(e => e.id === 'E07')); r.off = Math.abs(s.sim.res('M').I) < 1e-6;
      s.sim.onTap(s.ws.instances.find(i => i.instanceId === 'sw')); const i1 = s.sim.res('M').I; r.spin = Math.abs(i1) > 0.3 && !goal(s);
      for (const c of s.ws.connections) for (const e of [c.from, c.to]) if (e.instanceId === 'bat') e.portId = e.portId === 'pos' ? 'neg' : 'pos'; s.sim.update('flip'); r.rev = s.sim.res('M').I * i1 < 0 && goal(s);
      s = mk(lab.missions.find(m => m.id === 'EM10')); r.notFast = !goal(s); add(s, 'b2', 'battery'); s.ws.connections = [C('1', 'bat', 'pos', 'b2', 'neg'), C('2', 'b2', 'pos', 'M', 'b'), C('3', 'M', 'a', 'bat', 'neg')]; s.sim.update('connect'); r.fast = goal(s);
      s = mk(lab.missions.find(m => m.id === 'EM11')); r.notSlow = !goal(s); add(s, 'L', 'bulb'); s.ws.connections = [C('1', 'b1', 'pos', 'b2', 'neg'), C('2', 'b2', 'pos', 'L', 'a'), C('4', 'L', 'b', 'M', 'b'), C('3', 'M', 'a', 'b1', 'neg')]; s.sim.update('connect'); r.slow = goal(s);
      return r;
    });
    ok(Object.values(mot).every(Boolean), 'モーター：スイッチ で まわる・でんち の むき で ぎゃく・ちょくれつ で はやく・でんきゅう で ゆっくり ' + JSON.stringify(mot));
    // ひかり：こうせん ついせき（かげ・はんしゃ・しょうてん・にじ・いろ を まぜる・くっせつ）と ミッション
    const opt = await p.evaluate(async () => {
      const lab = (await import('./js/labs/optics/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); } }; sess.ws = { instances: def.setup(), connections: [] }; sess.sim = lab.createSim(sess); return sess; };
      const E = id => lab.experiments.find(e => e.id === id) || lab.missions.find(e => e.id === id), goal = s => lab.conditions[s.def.goal](s).done, f = (s, id) => s.ws.instances.find(i => i.instanceId === id), D = Math.PI / 180;
      const add = (s, id, k, x, y, r = 0) => { s.ws.instances.push({ instanceId: id, instrumentId: k, position: { x, y }, rotation: r, parameters: {}, state: {} }); s.sim.update(); };
      const r = {};
      let s = mk(E('O01')); r.shadow0 = !goal(s); f(s, 'b').position.y = 0.135; s.sim.update(); r.shadow = goal(s) && s.sim.res('sc').n > 0 && s.sim.res('b').n > 0;
      s = mk(E('O02')); r.mirror0 = !goal(s); f(s, 'm').rotation = -45 * D; s.sim.update(); r.mirror = goal(s) && Math.abs(s.obs.find(o => o.t === 'reflect').inc - 45 * D) < 1e-6;
      s = mk(E('O03')); r.blur = !goal(s); f(s, 'sc').position.x = 0.175; s.sim.update(); r.focus = goal(s);
      s = mk(E('O04')); r.rain0 = !goal(s); f(s, 'p').position.y = 0.085; s.sim.update(); const hs = s.sim.hitsOn('sc'); r.rainbow = goal(s) && new Set(hs.map(h => h.band)).size === 6 && hs.find(h => h.band === 'v').s > hs.find(h => h.band === 'r').s;
      s = mk(E('O05')); f(s, 'r').rotation = 15 * D; f(s, 'bl').rotation = -15 * D; s.sim.update(); r.mix = goal(s) && s.obs.some(o => o.key === 'mix_y');
      s = mk(E('OM01')); r.wall = !goal(s); add(s, 'm1', 'mirror', 0.12, 0.22, -45 * D); add(s, 'm2', 'mirror', 0.12, 0.06, -45 * D); add(s, 'm3', 'mirror', 0.28, 0.06, 45 * D); r.om01 = goal(s);
      s = mk(E('OM02')); r.red = !goal(s) && s.sim.res('t').name === 'あか'; add(s, 'm', 'mirror', 0.28, 0.20, -45 * D); r.yellow = goal(s) && s.sim.res('t').name === 'きいろ';
      s = mk(E('OM03')); r.dim = !goal(s); add(s, 'ln', 'lens', 0.23, 0.13); r.bright = goal(s);
      s = mk(E('OM04')); r.miss = !goal(s); add(s, 'g', 'glass', 0.17, 0.12, 30 * D); r.glass = goal(s) && s.obs.some(o => o.t === 'refract');
      return r;
    });
    // からくり：てこ・はぐるま・かっしゃ・さか（まさつ）・ふりこ と ミッション
    const mech = await p.evaluate(async () => {
      const lab = (await import('./js/labs/mechanics/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); } }; sess.ws = { instances: def.setup(), connections: [] }; sess.sim = lab.createSim(sess); return sess; };
      const E = id => lab.experiments.find(e => e.id === id) || lab.missions.find(e => e.id === id), goal = s => lab.conditions[s.def.goal](s).done, f = (s, id) => s.ws.instances.find(i => i.instanceId === id);
      const add = (s, id, k, x, y, prm = {}) => { const i = { instanceId: id, instrumentId: k, position: { x, y }, rotation: 0, parameters: prm, state: {} }; s.ws.instances.push(i); s.sim.drop(i); return i; };
      const move = (s, id, x, y) => { const i = f(s, id); s.sim.dragTo(i, x, y); s.sim.drop(i); };
      const r = {};
      let s = mk(E('K01')); s.sim.tick(2); r.tilt = !goal(s) && s.sim.lever('L').tilt < 0; move(s, 'b', 0.47, 0.3); s.sim.tick(2); r.bal = goal(s) && f(s, 'b').state.on.k === 4 && s.sim.lever('L').tilt === 0 && s.obs.some(o => o.t === 'lever_bal2');
      s = mk(E('KM01')); add(s, 'w', 'w1', 0.43, 0.3); s.sim.tick(2); r.rock3 = !goal(s); move(s, 'w', 0.47, 0.3); s.sim.tick(2); r.rock = goal(s) && s.sim.lever('L').tilt > 0;
      add(s, 'w2', 'w1', 0.35, 0.3); s.sim.tick(2); r.onlyOne = !goal(s);
      s = mk(E('K02')); r.g0 = !goal(s); move(s, 'g', 0.285, 0.23); const gw = s.sim.res('g').w; r.gear = goal(s) && gw < 0 && Math.abs(gw) > Math.abs(s.sim.res('H').w) && Math.abs(Math.hypot(f(s, 'g').position.x - 0.2, f(s, 'g').position.y - 0.22) - 0.075) < 1e-9;
      s.sim.onTap(f(s, 'H')); r.stop = !s.sim.res('g').w;
      s = mk(E('KM02')); add(s, 'A', 'gear_l', 0.235, 0.24); add(s, 'C', 'gear_m', 0.425, 0.24); r.two = !goal(s);
      { const x = (0.19 * 0.19 + 0.105 * 0.105 - 0.09 * 0.09) / 0.38, y = Math.sqrt(0.105 * 0.105 - x * x); add(s, 'B', 'gear_m', 0.235 + x + 0.004, 0.24 - y + 0.006); } r.flag = goal(s) && s.sim.res('F').w > 0;
      s = mk(E('K03')); s.sim.onTap(f(s, 'P1')); s.sim.tick(2); r.fixed = !goal(s) && s.sim.res('P1').F === 2 && s.sim.pose(f(s, 'a')).y < f(s, 'a').position.y - 0.05; s.sim.onTap(f(s, 'P2')); s.sim.tick(2); r.moving = goal(s) && s.sim.res('P2').F === 1;
      s = mk(E('K04')); s.sim.onTap(f(s, 'b')); s.sim.tick(5); const d1 = s.sim.lastRoll.d; f(s, 'R').parameters.h = 140; s.sim.update(); s.sim.onTap(f(s, 'b')); s.sim.onTap(f(s, 'b')); s.sim.tick(5); r.slope = goal(s) && s.sim.lastRoll.d > d1 * 1.8;
      s = mk(E('KM03')); s.sim.onTap(f(s, 'b')); s.sim.tick(5); r.over = !goal(s); add(s, 'm', 'mat', 0.33, 0.4); s.sim.onTap(f(s, 'b')); s.sim.onTap(f(s, 'b')); s.sim.tick(5); r.goal = goal(s) && s.obs.some(o => o.surf === 'carpet');
      r.friction = lab.discoveries.find(d => d.id === 'k_friction').cond(s);
      s = mk(E('K05')); s.sim.onTap(f(s, 'a')); s.sim.tick(1.5); r.one = !goal(s); s.sim.onTap(f(s, 'b')); s.sim.tick(2.6); r.pend = goal(s) && s.obs.find(o => o.L === 100).T < s.obs.find(o => o.L === 360).T;
      f(s, 'a').parameters.n = 2; s.sim.update(); s.sim.tick(1.5); r.mass = lab.discoveries.find(d => d.id === 'k_pend_mass').cond(s);
      s = mk(E('KM04')); s.sim.onTap(f(s, 'P')); s.sim.tick(1.5); r.short = !goal(s); f(s, 'P').parameters.len = 250; s.sim.update(); s.sim.tick(2.2); r.sec = goal(s);
      return r;
    });
    // みず と おんど：うく・しずむ・ねんど の ふね・とける（おもさ・とけのこり）・こおる・わく・たまご・みょうばん・ビーだま
    const wat = await p.evaluate(async () => {
      const lab = (await import('./js/labs/water/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); } }; sess.ws = { instances: def.setup(), connections: [] }; sess.sim = lab.createSim(sess); return sess; };
      const E = id => lab.experiments.find(e => e.id === id) || lab.missions.find(e => e.id === id), goal = s => lab.conditions[s.def.goal](s).done, f = (s, id) => s.ws.instances.find(i => i.instanceId === id);
      const move = (s, id, x, y) => { const i = f(s, id); s.sim.dragTo(i, x, y); s.sim.drop(i); };
      const dsc = s => lab.discoveries.filter(d => d.cond(s)).map(d => d.id);
      const r = {};
      let s = mk(E('W01')); move(s, 'a', 0.33, 0.2); move(s, 'b', 0.38, 0.2); s.sim.tick(3); r.two = !goal(s) && s.sim.res('a').float && !s.sim.res('b').float && s.sim.pose(f(s, 'a')).y < f(s, 'b').position.y;
      move(s, 'e', 0.38, 0.012); s.sim.tick(3); r.high = f(s, 'e').state.in === 'T' && s.sim.res('e').float;   // すいそう の ずっと うえ で はなしても はいって うく
      r.w01 = goal(s) && dsc(s).includes('w_float') && dsc(s).includes('w_ice');
      s = mk(E('W02')); move(s, 'c', 0.38, 0.2); s.sim.tick(3); r.ball = !goal(s); s.sim.onTap(f(s, 'c')); s.sim.update(); s.sim.tick(3); r.boat = goal(s);
      s = mk(E('W03')); r.g150 = s.sim.res('S').g === 150; move(s, 'sp', 0.17, 0.2); r.back = f(s, 'sp').position.x === 0.35; s.sim.tick(6); r.w03 = goal(s) && s.sim.res('S').g === 156 && s.sim.res('b').saltSolid < 1e-3;
      for (let k = 0; k < 4; k++) { move(s, 'sp', 0.17, 0.2); s.sim.tick(6); } r.sat = dsc(s).includes('w_saturate') && dsc(s).includes('w_mass') && s.sim.res('b').saltSolid > 5;
      s = mk(E('W04')); move(s, 'b', 0.31, 0.2); s.sim.tick(5); r.zero = !goal(s) && Math.round(s.sim.res('t').T) === 0; s.sim.tick(15); r.w04 = goal(s) && s.sim.res('t').T < 0 && dsc(s).includes('w_freeze0') && dsc(s).includes('w_expand');
      s = mk(E('W05')); s.sim.tick(5); r.off = !goal(s); s.sim.onTap(f(s, 'H')); s.sim.tick(18); r.w05 = goal(s) && s.sim.res('t').T === 100;
      s = mk(E('WM01')); s.sim.tick(3); r.egg0 = !goal(s); move(s, 'bag', 0.38, 0.2); move(s, 'bag', 0.38, 0.2); s.sim.tick(3); r.egg2 = !goal(s); move(s, 'bag', 0.38, 0.2); s.sim.tick(3); r.egg = goal(s);
      s = mk(E('WM02')); for (let k = 0; k < 5; k++) { move(s, 'sp', 0.12, 0.2); s.sim.tick(3); } r.hot = !goal(s) && dsc(s).includes('w_hot'); move(s, 'b', 0.36, 0.2); s.sim.tick(15); r.crystal = goal(s) && s.sim.res('b').alumSolid > 2;
      s = mk(E('WM03')); s.sim.onTap(f(s, 'c')); move(s, 'c', 0.38, 0.2); s.sim.tick(3);
      const put = m => { move(s, m, 0.38, s.sim.pose(f(s, 'c')).y - 0.01); s.sim.tick(2); };
      put('m1'); put('m2'); r.two2 = !goal(s); put('m3'); r.wm03 = goal(s);
      const ad = id => { const i = { instanceId: id, instrumentId: 'o_marble', position: { x: 0.1, y: 0.2 }, rotation: 0, parameters: {}, state: {} }; s.ws.instances.push(i); s.sim.drop(i); };
      ad('m5'); ad('m6'); r.floor = !f(s, 'm5').state.in && !f(s, 'm5').state.on; put('m4'); put('m5'); r.five = goal(s); put('m6'); r.sinks = !goal(s) && !s.sim.res('c').float;
      return r;
    });
    // しょくぶつ：はつが の じょうけん（みず・あたたかさ・くうき。ひかり は いらない）・ひかり と みどり・まがる・はな と たね・しおれる・ひりょう
    const bio = await p.evaluate(async () => {
      const lab = (await import('./js/labs/biology/index.js')).default;
      const mk = def => { const sess = { def, obs: [], keys: new Set(), emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); }, toast() {} }; sess.ws = { instances: def.setup(), connections: [] }; sess.sim = lab.createSim(sess); sess.sim.fast = true; return sess; };
      const E = id => lab.experiments.find(e => e.id === id) || lab.missions.find(e => e.id === id), goal = s => lab.conditions[s.def.goal](s).done, f = (s, id) => s.ws.instances.find(i => i.instanceId === id);
      const move = (s, id, x, y) => { const i = f(s, id); s.sim.dragTo(i, x, y); s.sim.drop(i); };
      const days = (s, n) => { for (let k = 0; k < n * 20; k++) s.sim.tick(0.03); };
      const dsc = s => lab.discoveries.filter(d => d.cond(s)).map(d => d.id);
      const r = {};
      let s = mk(E('P01')); days(s, 2); r.dry = !goal(s) && !s.sim.res('a').germ;
      move(s, 'w', 0.13, 0.17); r.back = f(s, 'w').position.x === 0.4 && f(s, 'a').state.w === 1; days(s, 4); r.p01 = goal(s) && s.sim.res('a').germ && !s.sim.res('b').germ && dsc(s).includes('p_water');
      s = mk(E('P02')); days(s, 5); r.p02 = goal(s) && !s.sim.res('b').germ && !s.sim.res('c').germ && s.sim.res('d').germ && ['p_temp', 'p_air', 'p_nolight'].every(d => dsc(s).includes(d));
      s = mk(E('P03')); days(s, 4); r.p03 = goal(s) && s.sim.res('a').green > 0.8 && s.sim.res('b').green < 0.3 && dsc(s).includes('p_light');
      s = mk(E('P04')); days(s, 2); r.straight = !goal(s); s.sim.onTap(f(s, 'L')); days(s, 2); r.bend = goal(s) && s.sim.res('a').bend > 15;
      s = mk(E('P05')); days(s, 6); r.wilt = s.sim.res('a').wilt && !goal(s);
      s = mk(E('P05')); for (let d = 0; d < 16; d++) { if (d % 3 === 0) move(s, 'w', 0.2, 0.17); days(s, 1); } r.seed = goal(s) && s.sim.res('a').seeds && dsc(s).includes('p_flower');
      s = mk(E('PM01')); r.wilted = s.sim.res('a').wilt; move(s, 'w', 0.2, 0.15); days(s, 0.2); r.pm01 = goal(s) && !s.sim.res('a').wilt;
      s = mk(E('PM02')); days(s, 4); r.stop = !goal(s) && s.sim.res('a').h <= 40; move(s, 'f', 0.2, 0.17); move(s, 'w', 0.2, 0.17); days(s, 3); r.pm02 = goal(s) && dsc(s).includes('p_fert');
      s = mk(E('PM03')); days(s, 1); r.stillY = !goal(s); move(s, 'x', 0.36, 0.2); r.off = !f(s, 'x').state.on; days(s, 2); r.pm03 = goal(s);
      return r;
    });
    ok(Object.values(bio).every(Boolean), 'しょくぶつ：みず で め が でる・つめたい／みず の なか では でない・くらくても でる・ひかり で みどり・ランプ へ まがる・はな → たね・しおれる → もどる・ひりょう ' + JSON.stringify(bio));
    ok(Object.values(wat).every(Boolean), 'みず：うく・しずむ・ねんど の ふね・しお が とける（おもさ そのまま・とけのこり）・0℃ で こおる・100℃ で わく・たまご・みょうばん・ビーだま 5こ まで ' + JSON.stringify(wat));
    ok(Object.values(mech).every(Boolean), 'からくり：てこ の つりあい・いわ・はぐるま（はんたい・はやい・はた）・かっしゃ（はんぶん）・さか・まさつ・ふりこ ' + JSON.stringify(mech));
    ok(Object.values(opt).every(Boolean), 'ひかり：かげ・かがみ（はいる かくど＝でる かくど）・しょうてん・にじ・きいろ・ミッション4つ ' + JSON.stringify(opt));
    ok(Object.values(led).every(Boolean), 'LED：むき・でんち 1こ では ひからない・けんりゅうけい の むき・でんりゅう くらべ・でんあつ の たしざん・きれる ' + JSON.stringify(led));
    ok(Object.values(em).every(Boolean), 'でんじしゃく：オン で クリップ が つく・オフ で はなれる・まきかず／でんち で つよく・むき で N と S が いれかわる ' + JSON.stringify(em));
    // うちゅう：じてん・つき の みちかけ・きせつ（たいよう の たかさ・ひる の ながさ）
    const spc = await p.evaluate(async () => {
      const lab = (await import('./js/labs/space/index.js')).default, G = await import('./js/labs/space/globe.js');
      const mk = def => { const sess = { def, obs: [], keys: new Set(), emit(o) { if (this.keys.has(o.key)) return; this.keys.add(o.key); this.obs.push(o); }, toast() {} }; sess.ws = { instances: def.setup(), connections: [] }; sess.sim = lab.createSim(sess); return sess; };
      const E = id => lab.experiments.find(e => e.id === id) || lab.missions.find(e => e.id === id), goal = s => lab.conditions[s.def.goal](s).done, m = s => s.ws.instances[0], dsc = s => lab.discoveries.filter(d => d.cond(s)).map(d => d.id);
      const wait = (s, t) => { for (let k = 0; k < t * 20; k++) s.sim.tick(0.05); }, set = (s, k, v) => { m(s).state[k] = v; s.sim.still = 0; wait(s, 1); }, near = (a, b, e) => Math.abs(a - b) < e, r = {};
      r.alt = near(G.noonAlt(G.declination(90)), 77.4, .2) && near(G.noonAlt(G.declination(270)), 30.6, .2) && near(G.noonAlt(0), 54, .01);
      r.day = near(G.dayHours(G.declination(90)), 14.4, .2) && near(G.dayHours(G.declination(270)), 9.6, .2) && near(G.dayHours(0), 12, .01);
      r.sun = near(G.sunAt(6, 0).az, 90, .1) && near(G.sunAt(12, 0).az, 180, .1) && near(G.sunAt(18, 0).az, 270, .1) && G.sunAt(0, 0).alt < -50;
      r.lit = near(G.moonLit(0), 0, .001) && near(G.moonLit(90), .5, .001) && near(G.moonLit(180), 1, .001);
      let s = mk(E('S01')); wait(s, 1); r.s01a = !goal(s); set(s, 'h', 12); r.s01b = !goal(s); set(s, 'h', 23); r.s01 = goal(s) && dsc(s).includes('s_day');
      s = mk(E('S01')); s.sim.go = true; wait(s, 13); r.spin = ['s_day', 's_sunmove', 's_spin'].every(d => dsc(s).includes(d));
      s = mk(E('S01')); for (let k = 0; k < 40; k++) { s.sim.dragTo(m(s), 0, 0, { x: 0.172 + .06 * Math.cos(k % 2 ? .6 : 0), y: 0.15 + .06 * Math.sin(k % 2 ? .6 : 0) }); wait(s, .05); } r.shake = !dsc(s).includes('s_spin');
      s = mk(E('S02')); for (const v of [0, 90, 180]) set(s, 'th', v); r.s02 = goal(s) && dsc(s).includes('s_phase') && !dsc(s).includes('s_month'); s.sim.go = true; wait(s, 16); r.month = dsc(s).includes('s_month');
      s = mk(E('S03')); m(s).parameters.tilt = 0; set(s, 'l', 90); set(s, 'l', 270); r.notilt = !goal(s); m(s).parameters.tilt = 1; set(s, 'l', 90); set(s, 'l', 270); r.s03 = goal(s) && E('S03').predict.result(s) === 0; s.sim.go = true; wait(s, 18); r.year = dsc(s).includes('s_year');
      for (const [id, k, v] of [['SM01', 'h', 12], ['SM02', 'h', 0], ['SM03', 'th', 180], ['SM04', 'th', 45], ['SM05', 'l', 90]]) { s = mk(E(id)); wait(s, 1); r[id + '0'] = !goal(s); set(s, k, v); r[id] = goal(s); }
      // たいようけい・ジャンプ・えいせい（どの こまかさ の フレーム でも おなじ けっか）
      const tap = (s, x, y) => s.sim.onTap(m(s), { x, y }), M = await import('./js/labs/space/more.js');
      s = mk(E('S04')); r.p0 = !goal(s); for (let k = 0; k < 8; k++) { const q = M.planetAt(k, 0); tap(s, q.x / 1000, q.y / 1000); r['pl' + k] = s.sim.res().sel === M.PLANETS[k].id; } r.s04 = goal(s) && dsc(s).includes('s_planets') && dsc(s).includes('s_big') && !dsc(s).includes('s_fast'); tap(s, .36, .1); r.next = s.sim.res().sel === 'mercury'; s.sim.go = true; wait(s, 5); r.fast = dsc(s).includes('s_fast');
      s = mk(E('S05')); wait(s, 1); r.j0 = !goal(s); tap(s, .2, .1); wait(s, 1); r.j1 = !goal(s); wait(s, 4.5); r.s05 = goal(s) && E('S05').predict.result(s) === 0 && dsc(s).includes('s_jump'); r.jr = near(M.jumpH(1.62) / M.jumpH(9.8), 6.05, .02);
      for (const dt of [.008, .016, .05]) { r['sat' + dt] = [1, 2, 3, 4, 5, 6].map(v => { const s = mk(E('S06')); m(s).state.p = v; tap(s, .36, .22); for (let t = 0; t < 14; t += dt) s.sim.tick(dt); return s.sim.res().last; }).join() === 'fall,fall,fall,orbit,orbit,away'; }
      s = mk(E('SM06')); wait(s, 1); r.b0 = !goal(s); m(s).state.sel = 4; wait(s, 1); r.sm06 = goal(s); s = mk(E('SM07')); wait(s, 1); r.g0 = !goal(s); m(s).state.sel = 5; wait(s, 1); r.sm07 = goal(s);
      s = mk(E('SM08')); tap(s, .36, .22); wait(s, 8); r.a0 = !goal(s); tap(s, .36, .06); r.p6 = m(s).state.p === 6; tap(s, .36, .22); wait(s, 8); r.sm08 = goal(s);
      return r;
    });
    ok(Object.values(spc).every(Boolean), 'うちゅう：たいよう の たかさ・ひる の ながさ・つき の ひかる わりあい・1にち／1かげつ／1ねん・かたむき なし は きせつ なし・8つ の わくせい・ジャンプ の たかさ・えいせい（おちる／まわる／とおく へ）・ミッション8つ ' + JSON.stringify(spc));
    // E01：たんし を タップ して つなぐ → ひかる → ⭐ と はっけん
    // え で わかる：へや は え の カード、よそう は え の ボタン、ミッション は え と やること
    await p.goto(B + 'science/index.html#lab=magnet'); await p.waitForSelector('.pcard');
    ok(await p.evaluate(() => document.querySelectorAll('.pcard .pimg svg').length === 6 && !document.querySelector('.lcard small')), 'じしゃく の へや：じっけん・ミッション・じゆう けんきゅう が え の カード');
    await p.goto(B + 'science/index.html#mis=MM01'); await p.waitForSelector('#ov .pscene svg');
    ok(await p.locator('#ov .paim span').count() === 2, 'ミッション の はじまり：え ＋ やること ＋ さわれない もの');
    await p.click('#ov [data-x=go]'); ok(await p.locator('#xside.how svg').count() === 1, 'じっけん ちゅう は やりかた の え（うごく）');
    await p.goto(B + 'science/index.html#exp=E01'); await p.waitForSelector('#ov [data-x=play]'); ok(await p.locator('#ov .pscene.how svg').count() === 1 && /まずは あそんで みよう/.test(await p.textContent('#ov')), 'じっけん は「まずは あそんで みよう」（よそう なし・やりかた の え）'); await p.click('#ov [data-x=play]');
    // できても じどう で ポップアップ は でない：せつめい ボタン が ひかる → おして「わかった こと」
    const expl = async (t = 5000) => { await p.waitForSelector('[data-x=explain].ready', { timeout: t }); await p.waitForTimeout(500); if (await p.evaluate(() => __sci.X.popOpen)) throw new Error('じどう で ポップアップ が でた'); await p.click('[data-x=explain]'); await p.waitForSelector('#ov [data-x=tocheck]', { timeout: 3000 }); };
    const port = (id, pt) => p.evaluate(([id, pt]) => { const X = __sci.X, i = X.sess.wsObj.inst(id), d = X.lab.instruments[i.instrumentId], w = X.lab.portWorld(i, d.ports.find(q => q.id === pt)), q = X.V.toPx(w.x, w.y), r = X.cv.getBoundingClientRect(); return { x: q.x + r.left, y: q.y + r.top }; }, [id, pt]);
    const tapP = async (a, b) => { const A = await port(...a), C = await port(...b); await p.mouse.click(A.x, A.y); await p.mouse.click(C.x, C.y); };
    await tapP(['bat', 'pos'], ['bulb', 'a']);
    ok(await p.evaluate(() => __sci.X.sim.lit().length === 0 && __sci.X.sess.ws.connections.length === 1), '1ぽん では ひからない');
    await tapP(['bulb', 'b'], ['bat', 'neg']);
    await expl(5000);
    ok(/わかった こと/.test(await p.textContent('#ov')) && await p.locator('#ov .pone svg').count() === 1, 'できたら「わかった こと」（けっか の え）→ たしかめ');
    await p.click('#ov [data-x=tocheck]'); await p.click('#ov [data-x=ans][data-a="0"]'); await p.click('#ov [data-x=todone]');
    const st1 = await p.evaluate(() => ({ pts: S.points, e: __sci.SCI.exps.E01, d: Object.keys(__sci.SCI.disc) }));
    ok(st1.pts === 104 && st1.e.done && st1.e.predictOk === null && st1.e.checkOk === false && st1.d.includes('el_closed'), 'クリアで ⭐（じっけん 2・はっけん 2）・りかい（はじめ の こたえ）を きろく ' + JSON.stringify(st1));
    await p.click('#ov [data-x=golab]'); await p.waitForTimeout(200);
    // もういちど やっても ⭐ は ふえない
    await p.goto(B + 'science/index.html#exp=E01'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]');
    await tapP(['bat', 'pos'], ['bulb', 'a']); await tapP(['bulb', 'b'], ['bat', 'neg']); await expl(5000); await p.click('#ov [data-x=tocheck]'); await p.click('#ov [data-x=ans][data-a="1"]'); await p.click('#ov [data-x=todone]');
    ok(await p.evaluate(() => S.points) === 104 && Object.keys(await p.evaluate(() => __sci.SCI.disc)).length === 1, 'おなじ じっけん・はっけん で ⭐ は ふえない');
    // もどす・すすむ
    await p.click('#ov [data-x=stay]');
    await p.click('[data-x=undo]'); ok(await p.evaluate(() => __sci.X.sess.ws.connections.length === 1), 'もどす（Undo）');
    await p.click('[data-x=redo]'); ok(await p.evaluate(() => __sci.X.sess.ws.connections.length === 2), 'すすむ（Redo）');
    // ミッション EM03：へいれつ は クリア、ちょくれつ は クリア しない（こたえ は ひとつ じゃ ない）
    await p.goto(B + 'science/index.html#mis=EM03'); await p.waitForSelector('#ov [data-x=go]'); await p.click('#ov [data-x=go]');
    await tapP(['bat', 'pos'], ['L1', 'a']); await tapP(['L1', 'b'], ['L2', 'a']); await tapP(['L2', 'b'], ['bat', 'neg']); await p.waitForTimeout(700);
    ok(await p.evaluate(() => !__sci.SCI.missions.EM03 && __sci.X.sess.obs.some(o => o.t === 'series')), 'ちょくれつ では ミッション に ならない（シミュレーション で はんてい）');
    await p.evaluate(() => { const W = __sci.X.sess.wsObj; for (const c of W.ws.connections.slice()) W.disconnect(c.id); });
    await tapP(['bat', 'pos'], ['L1', 'a']); await tapP(['L1', 'b'], ['bat', 'neg']); await tapP(['L2', 'a'], ['L1', 'a']); await tapP(['L2', 'b'], ['L1', 'b']);
    await p.waitForSelector('[data-x=explain].ready', { timeout: 5000 }); ok(await p.evaluate(() => !__sci.X.popOpen), 'ミッション クリア でも じどう で ポップアップ は でない（せつめい ボタン が ひかる）'); await p.click('[data-x=explain]'); await p.waitForSelector('#ov [data-x=golab]', { timeout: 5000 });
    { const r = await p.evaluate(() => ({ done: !!(__sci.SCI.missions.EM03 && __sci.SCI.missions.EM03.done), pts: S.points, rw: Object.keys(__sci.SCI.rewards) })); ok(r.done && r.pts === 104 + 2 + 3 + 2 && r.rw.includes('disc:el_series_bulb') && r.rw.includes('disc:el_parallel_bulb'), 'へいれつ で ミッション クリア（⭐3）＋ はっけん（ちょくれつ・へいれつ ⭐2ずつ） ' + JSON.stringify(r)); }
    await p.click('#ov [data-x=golab]');
    // じゆう けんきゅう：おいて・ほぞん → ひらきなおす
    await p.click('[data-h=free][data-a=electricity]'); await p.waitForTimeout(300);
    await p.click('[data-x=add][data-a=battery]'); await p.click('[data-x=add][data-a=bulb]'); await p.click('[data-x=add][data-a=switch]');
    ok(await p.evaluate(() => __sci.X.sess.ws.instances.length === 3), 'どうぐ を おける');
    await p.click('[data-x=save]'); await p.fill('#fname', 'テスト かいろ'); await p.click('#ov [data-x=sv]');
    await p.click('[data-x=back]'); await p.waitForTimeout(200);
    ok(await p.locator('.srow').count() === 1 && /テスト かいろ/.test(await p.textContent('.slist')), 'ほぞん した じっけん が でる');
    await p.click('.sopen'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => __sci.X.sess.ws.instances.length === 3 && __sci.X.kind === 'free'), 'ほぞん した じっけん を ひらける');
    // ほぞん：localStorage と IndexedDB
    await p.waitForTimeout(300);
    const saved = await p.evaluate(() => new Promise(ok => { const q = indexedDB.open('moko-science', 1); q.onsuccess = () => { const r = q.result.transaction('kv').objectStore('kv').get('moko-science-v1'); r.onsuccess = () => ok({ idb: r.result && r.result.free.length, ls: JSON.parse(localStorage.getItem('moko-science-v1')).exps.E01.done }); }; }));
    ok(saved.idb === 1 && saved.ls === true, 'localStorage と IndexedDB の りょうほう に ほぞん');
    await p.reload(); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.evaluate(() => __sci.SCI.exps.E01.done && __sci.SCI.missions.EM03.done), 'よみこみなおしても のこる');
    // 学習きろく：じっけん（かつどう）と たしかめ（もんだい）を わける
    await p.goto(B + 'science/index.html'); await p.waitForSelector('body[data-ready="1"]');
    const lh = await p.evaluate(async () => { await LH.flushed(); const a = await LH.getAttempts({ subject: 'rika' }); return { exp: a.filter(x => x.mode === 'experiment' && x.isCorrect).length, chk: a.filter(x => x.mode === 'check').length, mis: a.filter(x => x.mode === 'mission' && x.isCorrect).length, pr: a.find(x => x.mode === 'experiment') && a.find(x => x.mode === 'experiment').params.predict }; });
    ok(lh.exp >= 2 && lh.chk >= 2 && lh.mis >= 1 && lh.pr === null, '学習きろく：subject rika（じっけん・ミッション・たしかめ）' + JSON.stringify(lh));
    // ノート・ずかん
    await p.click('[data-h=notebook]'); ok(await p.locator('.dcard:not(.sil)').count() >= 2 && await p.locator('.dcard.sil').count() > 5, 'けんきゅう ノート：みつけた もの と ？？？');
    await p.click('.dcard:not(.sil) >> nth=0'); ok(/けっか/.test(await p.textContent('.dpage')) && await p.isVisible('[data-h=replay]'), 'はっけん の ページ（けっか・もういちど ためす）');
    await p.click('[data-h=replay]'); await p.waitForTimeout(300); ok(await p.evaluate(() => __sci.X && __sci.X.kind === 'free' && __sci.X.sess.ws.instances.length >= 2), 'はっけん した じっけん を さいげん');
    await p.click('[data-x=back]'); await p.waitForTimeout(200); await p.click('[data-h=home]'); await p.click('[data-h=zukan]');
    ok(await p.locator('.zcard').count() >= 20, 'どうぐ ずかん');
    // ほごしゃ レポート
    await p.goto(B + 'index.html'); await p.waitForTimeout(400); await p.evaluate(() => { closePop(); sessionStorage.setItem('moko-parent-ok', Date.now()); });
    await p.goto(B + 'parent/index.html'); await p.waitForSelector('#report:not([hidden]) .kpis');
    ok(/理科（実験室）/.test(await p.textContent('#report')) && /完了した実験/.test(await p.textContent('#report')), '保護者レポート に 理科（実験・確認問題 を わける）');
    await p.goto(B + 'science/index.html#exp=E04'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    { const sw = await p.evaluate(() => { const X = __sci.X, i = X.sess.ws.instances.find(i => i.instanceId === 'sw'), q = X.V.toPx(i.position.x, i.position.y), c = X.cv.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; }); await p.mouse.click(sw.x, sw.y); }
    await p.waitForTimeout(1500);
    ok(await p.evaluate(() => __sci.X.sess.obs.some(o => o.t === 'em_pull') && !!__sci.SCI.disc.em_make && document.querySelector('[data-x=run]') !== null), 'でんじしゃく の じっけん：スイッチ を タップ → クリップ が ついて はっけん');
    await p.goto(B + 'science/index.html#exp=E05'); await p.waitForSelector('#ov [data-x=play]'); ok(await p.locator('#ov .pscene.how svg').count() === 1, 'LED も やりかた の え から'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    { const L = await p.evaluate(() => { const X = __sci.X, i = X.sess.ws.instances.find(i => i.instanceId === 'L'), q = X.V.toPx(i.position.x, i.position.y - 0.004), c = X.cv.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; }); await p.mouse.click(L.x, L.y); }
    await p.evaluate(() => { if (document.querySelector('#xinsp [data-x=inspmore]')) document.querySelector('#xinsp [data-x=inspmore]').click(); }); await p.click('#xinsp [data-x=flip]'); await expl(5000);
    ok(await p.evaluate(() => (__sci.X.sim.res('L').I || 0) > 0.01 && !!__sci.SCI.disc.led_dir), 'LED の じっけん：「むき を ぎゃく に する」で ひかって はっけん');
    await p.goto(B + 'science/index.html#lab=optics'); await p.waitForSelector('.pcard'); ok(await p.locator('.pcard .pimg svg').count() === 10, 'ひかり の へや：じっけん 5・ミッション 4・じゆう けんきゅう が え の カード');
    await p.goto(B + 'science/index.html#exp=O02'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    { const m = await p.evaluate(() => { const X = __sci.X, i = X.sess.ws.instances.find(i => i.instanceId === 'm'), q = X.V.toPx(i.position.x, i.position.y), c = X.cv.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; }); await p.mouse.click(m.x, m.y); }
    await p.evaluate(() => { if (document.querySelector('#xinsp [data-x=inspmore]')) document.querySelector('#xinsp [data-x=inspmore]').click(); }); await p.click('#xinsp [data-x=rot][data-a="-1"]'); ok(await p.evaluate(() => __sci.X.sim.hitsOn('t').length === 0), 'かがみ が ひかり と へいこう だと はねかえらない'); await p.evaluate(() => { if (document.querySelector('#xinsp [data-x=inspmore]')) document.querySelector('#xinsp [data-x=inspmore]').click(); }); await p.click('#xinsp [data-x=rot][data-a="-1"]'); await expl(5000);
    ok(await p.evaluate(() => !!__sci.SCI.disc.opt_reflect && __sci.X.sim.hitsOn('t').length > 0), 'かがみ の じっけん：かがみ を まわして まと に あたって はっけん');
    // からくり の へや：え の カード・てこ を ドラッグ して つりあう・ボール を タップ で ころがす
    await p.goto(B + 'science/index.html#lab=mechanics'); await p.waitForSelector('.pcard'); ok(await p.locator('.pcard .pimg svg').count() === 10, 'からくり の へや：じっけん 5・ミッション 4・じゆう けんきゅう が え の カード');
    const mpx = (x, y) => p.evaluate(([x, y]) => { const X = __sci.X, q = X.V.toPx(x, y), c = X.cv.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; }, [x, y]);
    const mat = id => p.evaluate(id => { const X = __sci.X, i = X.sess.wsObj.inst(id), q0 = X.sim.pose(i) || i.position, q = X.V.toPx(q0.x, q0.y), c = X.cv.getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; }, id);
    const mdrag = async (a, b2) => { await p.mouse.move(a.x, a.y); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(a.x + (b2.x - a.x) * k / 8, a.y + (b2.y - a.y) * k / 8); await p.mouse.up(); };
    await p.goto(B + 'science/index.html#exp=K01'); await p.waitForSelector('#ov [data-x=play]'); ok(await p.locator('#ov .pscene.how svg').count() === 1, 'からくり も「まずは あそんで みよう」（やりかた の え）'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    await mdrag(await mat('b'), await mpx(0.47, 0.30)); await expl(5000);
    ok(await p.evaluate(() => __sci.X.sess.wsObj.inst('b').state.on.k === 4 && !!__sci.SCI.disc.k_lever_bal), 'てこ：おもり を ドラッグ して あな に のせる → つりあって はっけん');
    await p.goto(B + 'science/index.html#exp=K04'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    { const a = await mat('b'); await p.mouse.click(a.x, a.y); } await p.waitForTimeout(300); ok(await p.evaluate(() => __sci.X.sim.rolling()), 'さか：ボール を タップ すると ころがる');
    await p.waitForTimeout(1500); ok(await p.evaluate(() => !__sci.X.sim.rolling() && __sci.X.sim.lastRoll.d > 0.1 && __sci.X.sess.wsObj.undoS.length > 0), 'ころがって とまる（もどす で もどせる）');
    // みず の へや：え の カード・もの を すいそう に いれる・コンロ を タップ で わく
    await p.goto(B + 'science/index.html#lab=water'); await p.waitForSelector('.pcard'); ok(await p.locator('.pcard .pimg svg').count() === 9, 'みず の へや：じっけん 5・ミッション 3・じゆう けんきゅう が え の カード');
    await p.goto(B + 'science/index.html#exp=W01'); await p.waitForSelector('#ov [data-x=play]'); ok(await p.locator('#ov .pscene.how svg').count() === 1, 'みず も「まずは あそんで みよう」（やりかた の え）'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    for (const [id, x] of [['a', 0.24], ['b', 0.31], ['e', 0.38]]) { await mdrag(await mat(id), await mpx(x, 0.12)); await p.waitForTimeout(400); }
    await expl(8000);
    ok(await p.evaluate(() => __sci.X.sess.wsObj.inst('a').state.in === 'T' && !!__sci.SCI.disc.w_float && !!__sci.SCI.disc.w_ice), 'うく・しずむ：ドラッグ で すいそう に いれる → き と こおり は うき、てつ は しずんで はっけん');
    await p.goto(B + 'science/index.html#exp=W05'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    { const a = await mpx(0.272, 0.271); await p.mouse.click(a.x, a.y); } await p.waitForTimeout(300); ok(await p.evaluate(() => __sci.X.sess.wsObj.inst('H').state.heat === true && __sci.X.sess.wsObj.undoS.length > 0), 'コンロ を タップ で つける（もどす で もどせる）');
    await expl(20000); ok(await p.evaluate(() => Math.round(__sci.X.sim.res('t').T) === 100 && !!__sci.SCI.disc.w_boil), 'みず が 100℃ で わいて はっけん');
    // しょくぶつ の へや：え の カード・じょうろ を ドラッグ・⏩ はやおくり で め が でる
    await p.goto(B + 'science/index.html#lab=biology'); await p.waitForSelector('.pcard'); ok(await p.locator('.pcard .pimg svg').count() === 9, 'しょくぶつ の へや：じっけん 5・ミッション 3・じゆう けんきゅう が え の カード');
    { const r = await p.evaluate(() => ({ cards: document.querySelectorAll('.dgrid .dcard').length, got: [...document.querySelectorAll('.dgrid .dcard[data-h=disc]')].map(e => e.dataset.a) }));
      ok(r.cards === 9, 'けんきゅうしつ の ページ にも「この へや の ノート」（はっけん 9）' + JSON.stringify(r));
      if (r.got.length) { await p.click(`.dcard[data-a="${r.got[0]}"]`); await p.waitForSelector('.dpage'); await p.click('.htop .xb'); await p.waitForSelector('.pcard'); ok(await p.evaluate(() => location.hash === '#lab=biology'), 'へや の ノート → はっけん → もどる で へや に もどる'); } }
    await p.goto(B + 'science/index.html#exp=P01'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    { const w = await p.evaluate(() => __sci.X.sess.wsObj.inst('w').position); await mdrag(await mpx(w.x, w.y), await mpx(0.13, 0.16)); } await p.waitForTimeout(300);
    ok(await p.evaluate(() => __sci.X.sess.wsObj.inst('a').state.w === 1 && Math.abs(__sci.X.sess.wsObj.inst('w').position.x - 0.4) < 1e-6 && !!__sci.X.sim.pour), 'じょうろ を うえきばち の うえ で はなす → みず が でて（かたむける え）はいって もどる');
    { const a = await mpx(0.13, 0.25); await p.mouse.click(a.x, a.y); await p.waitForTimeout(200);
      const r = await p.evaluate(() => { const el = document.querySelector('#xinsp'), m = el.classList.contains('mini') && !el.hidden && !el.querySelector('[data-x=param]'); el.querySelector('[data-x=inspmore]').click(); const o = !!document.querySelector('#xinsp [data-x=param]'); document.querySelector('#xinsp [data-x=inspless]').click(); return m && o && document.querySelector('#xinsp').classList.contains('mini'); });
      ok(r, 'えらんだ もの は ちいさな 1ぎょう（🔧 で ボタン の まど を ひらく・✕ で とじる）'); }
    { const r = await p.evaluate(() => { const nb = !document.querySelector('#xnoteb').hidden; document.querySelector('[data-x=note]').click(); const items = [...document.querySelectorAll('#ov .nitem')].map(e => e.classList.contains('sil') ? '?' : e.querySelector('b').textContent); document.querySelector('#ov [data-x=pclose]').click(); return { nb, items }; });
      ok(r.items.length === 1 && r.items[0] === '?' && !r.nb, 'じっけん の がめん の 📓：この じっけん の はっけん（まだ は ？？？）' + JSON.stringify(r)); }
    { const ev = (type, q) => p.evaluate(([type, q]) => __sci.X.cv.dispatchEvent(new PointerEvent(type, { clientX: q.x, clientY: q.y, pointerType: 'touch', pointerId: 7, bubbles: true, isPrimary: true })), [type, q]);
      const w = await p.evaluate(() => __sci.X.sess.wsObj.inst('w').position), a = await mpx(w.x, w.y), t = await mpx(0.29, 0.17);
      await ev('pointerdown', a); for (let k = 1; k <= 8; k++) { await ev('pointermove', { x: a.x + (t.x - a.x) * k / 8, y: a.y + (t.y - a.y) * k / 8 }); await p.waitForTimeout(30); } await p.waitForTimeout(150); await ev('pointermove', t);
      const lift = await p.evaluate(ty => { const X = __sci.X, i = X.sess.wsObj.inst('w'), q = X.V.toPx(i.position.x, i.position.y), c = X.cv.getBoundingClientRect(); return ty - (c.top + q.y); }, t.y);
      ok(lift > 50, 'タッチ で うごかす と ゆび の うえ に もちあがる（ゆび で かくれない） ' + Math.round(lift)); await p.evaluate(() => __sci.X.sess.wsObj.undo()); await p.evaluate(() => { __sci.X.drag = null; }); }
    await p.click('[data-x=opt][data-a=fast]'); await expl(12000); await p.waitForFunction(() => !!__sci.SCI.disc.p_water, null, { timeout: 8000 }).catch(() => {});
    { const r = await p.evaluate(() => { document.querySelector('#ov [data-x=pclose]')?.click(); const nb = !document.querySelector('#xnoteb').hidden; return { nb }; });
      ok(r.nb, 'はっけん したら 📓 に しるし'); }
    ok(await p.evaluate(() => __sci.X.sim.res('a').germ && !__sci.X.sim.res('b').germ && !!__sci.SCI.disc.p_water), '⏩ はやおくり → みず の たね だけ め が でて はっけん');
    // うちゅう の へや：え の カード・ちきゅう を ゆび で まわす・つき を うごかす・じゆう けんきゅう は もけい 1つ
    await p.goto(B + 'science/index.html#lab=space'); await p.waitForSelector('.pcard'); ok(await p.locator('.pcard .pimg svg').count() === 15, 'うちゅう の へや：じっけん 6・ミッション 8・じゆう けんきゅう が え の カード');
    const arc = async (cx, cy, rad, a0, a1, up = true) => { const P = a => mpx(cx + rad * Math.cos(a), cy - rad * Math.sin(a)); let q = await P(a0); await p.mouse.move(q.x, q.y); await p.mouse.down(); for (let k = 1; k <= 24; k++) { q = await P(a0 + (a1 - a0) * k / 24); await p.mouse.move(q.x, q.y); await p.waitForTimeout(50); } if (up) await p.mouse.up(); };
    await p.goto(B + 'science/index.html#exp=S01'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    await arc(0.172, 0.15, 0.05, 1, 1 + Math.PI * 1.5); await expl(5000);
    ok(await p.evaluate(() => (h => h > 21 || h < 3)(__sci.X.sess.ws.instances[0].state.h) && !!__sci.SCI.disc.s_day && __sci.X.sess.wsObj.undoS.length === 1 && document.querySelector('#xinsp').hidden), 'ちきゅう を ゆび で まわす → ひる と よる の はっけん（まど は かくれない・もどす で もどせる）');
    await p.goto(B + 'science/index.html#mis=SM03'); await p.waitForSelector('#ov [data-x=go]'); await p.click('#ov [data-x=go]'); await p.waitForTimeout(300);
    await arc(0.158, 0.15, 0.102, Math.PI * 7 / 6, Math.PI * 2, false); await p.waitForTimeout(900); const before = await p.evaluate(() => __sci.X.finished); await p.mouse.up(); await p.waitForFunction(() => __sci.X.finished && !!__sci.SCI.missions.SM03, null, { timeout: 5000 }).catch(() => {});
    ok(!before && await p.evaluate(() => !!(__sci.SCI.missions.SM03 && __sci.SCI.missions.SM03.done)), 'つき を うごかして ゆび を はなす と「まんげつ」の ミッション クリア');
    await p.goto(B + 'science/index.html#exp=S04'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    for (let k = 0; k < 8; k++) { const q = await mpx(0.36, 0.1); await p.mouse.click(q.x, q.y); await p.waitForTimeout(60); }
    await expl(5000); ok(await p.evaluate(() => !!__sci.SCI.disc.s_planets), 'たいようけい：まど を タップ → つぎ の わくせい → 8つ みつけて はっけん');
    await p.goto(B + 'science/index.html#exp=S05'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300); { const q = await mpx(0.2, 0.1); await p.mouse.click(q.x, q.y); }
    await expl(15000); ok(await p.evaluate(() => !!__sci.SCI.disc.s_jump), 'ジャンプ：タップ → 3つ の ほし で とんで はっけん');
    await p.goto(B + 'science/index.html#exp=S06'); await p.waitForSelector('#ov [data-x=play]'); await p.click('#ov [data-x=play]'); await p.waitForTimeout(300);
    { const g = await mpx(0.36, 0.111), q = await mpx(0.36, 0.22); await p.mouse.click(g.x, g.y); await p.mouse.click(q.x, q.y); }
    ok(await p.evaluate(() => __sci.X.sess.ws.instances[0].state.p === 4 && __sci.X.sess.wsObj.undoS.length === 1), 'えいせい：はやさ を タップ で えらぶ（もどす で もどせる）'); await expl(20000); ok(await p.evaluate(() => !!__sci.SCI.disc.s_orbit), 'えいせい が 1しゅう して はっけん');
    await p.goto(B + 'science/index.html#free=space'); await p.waitForSelector('[data-x=add]'); for (const id of ['earth', 'season']) await p.click(`[data-x=add][data-a=${id}]`);
    ok(await p.evaluate(() => { const w = __sci.X.sess.ws.instances; return w.length === 1 && w[0].instrumentId === 'season'; }), 'じゆう けんきゅう：もけい は いちど に 1つ（とりかえる）'); await p.click('[data-x=undo]'); ok(await p.evaluate(() => __sci.X.sess.ws.instances[0].instrumentId === 'earth'), 'もどす で まえ の もけい に もどる');
    await p.goto(B + 'science/index.html#zukan'); await p.waitForSelector('.zcard'); ok(await p.evaluate(() => [...document.querySelectorAll('.hmain h2 svg')].length === 7 && [...document.querySelectorAll('.hmain h2 svg')].every(e => e.getBoundingClientRect().width < 60)), 'どうぐ ずかん：へや の しるし が おおきく なりすぎない');
    await p.evaluate(() => { __sci.SCI.settings.level = 'adv'; __sci.saveSci(); }); await p.goto(B + 'science/index.html#exp=O01'); await p.waitForSelector('#ov [data-x=pred]');
    ok(await p.locator('#ov .picb svg').count() === 3, '「くわしく」モード では いままで どおり よそう から'); await p.evaluate(() => { __sci.SCI.settings.level = 'easy'; __sci.saveSci(); });
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('51. モコの きおく ゲーム（kioku/）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message)); await p.addInitScript(() => { window.__kiokuFast = true; });
    await p.goto(B + 'index.html'); await p.waitForTimeout(400);
    // まえの データ（kioku が ない）→ 初期値で 補う・ほかは そのまま
    ok(await p.evaluate(() => { const m = merge({ points: 77, owned: ['c_moko', 'h_tiara'] }), k = merge({ kioku: { fruit: { lv: 99, best: 2 }, grid: 'x', pair: { lv: 3 }, sonota: 5 } }).kioku; return m.points === 77 && m.owned.includes('h_tiara') && m.kioku.fruit.lv === 1 && m.settings.kiokuDaily === 30 && m.settings.kiokuSpeed === 1 && k.fruit.lv === 10 && k.fruit.best === 10 && k.grid.lv === 1 && k.pair.best === 3 && k.pair.kinds[0] === 'same' && k.sonota === 5; }), 'まえの セーブは 初期値で 補う・おかしな かず は なおす');
    await p.evaluate(() => { closePop(); S.points = 100; save(); go('study'); });
    ok(await p.locator('a.study[href="kioku/index.html"] svg').count() === 1, 'おべんきょう に「きおく ゲーム」の カード');
    await p.click('a.study[href="kioku/index.html"]'); await p.waitForSelector('body[data-ready="1"]');
    ok(await p.locator('.kgame').count() === 3 && await p.locator('a[href="../index.html"]').count() === 2, 'タイトル：3つの ゲーム・おうちへ');
    // もんだいづくり：ぜんレベルで こたえが 1つに きまる
    const bad = await p.evaluate(async () => { const { makeFruit: F, makeGrid: G, makePair: P } = await import(new URL('js/make.js', location.href)), { FRUIT_KINDS: K, FRUIT_LV: L } = await import(new URL('js/data.js', location.href)), b = [];
      for (const f of (await import(new URL('js/data.js', location.href))).FRUITS) if (!ART[f.id]) b.push('え なし ' + f.id);
      const uq = a => new Set(a).size === a.length;
      for (let lv = 1; lv <= 10; lv++) for (let t = 0; t < 60; t++) {
        for (const [k, from] of K) { if (from > lv) continue; const q = F(lv, '', k), sc = q.scene.filter(Boolean), e = m => b.push(`${k} Lv${lv} ${m}`);
          if (k !== 'order' && sc.length !== L[lv].n) e('かず'); if (q.choices && !uq(q.choices)) e('おなじ せんたくし');
          if (k === 'was' && (q.ans === 'yes') !== sc.includes(q.target)) e('こたえ'); if (k === 'which' && q.choices.filter(x => sc.includes(x)).length !== 1) e('せいかいが 1つ でない');
          if (k === 'gone' && (q.after.includes(q.target) || q.choices.some(x => x !== q.target && sc.includes(x)) || !uq(sc))) e('なくなった'); if (k === 'count' && (sc.filter(x => x === q.target).length !== q.ans || q.ans < 1 || q.ans > 5)) e('いくつ');
          if (k === 'nth' && (q.scene[q.at] !== q.ans || !q.choices.includes(q.ans) || !uq(sc))) e('ばんめ'); if (k === 'order' && (!uq(sc) || q.ans.join() !== sc.join())) e('じゅんばん');
          if (k === 'added' && (q.after.filter(Boolean).length !== sc.length + 1 || sc.includes(q.target) || q.after[q.ans[0]] !== q.target)) e('ふえた'); if (k === 'swap' && q.scene.map((x, i) => x !== q.after[i] ? i : -1).filter(i => i >= 0).join() !== q.ans.join()) e('いれかわった'); }
        if (F(lv, 'which').kind === 'which') b.push('おなじ しゅるい が つづく');
        const g = G(lv); if (!uq(g.marks.map(m => m.at)) || g.marks.some(m => m.at >= g.g * g.g) || g.ans.join() !== g.marks.filter(m => m.m === g.target).map(m => m.at).join()) b.push('マス Lv' + lv);
        for (const k of ['same', 'num', 'kana', 'add']) { const q = P(lv, k), fr = {}; q.cards.forEach(c => (fr[c.p] = fr[c.p] || []).push(c)); const all = Object.values(fr); if (all.some(x => x.length !== 2) || !uq(all.map(x => x[0].t + x[0].v)) || k === 'add' && all.some(x => { const e = x.find(c => c.t === 'txt').v.split('＋'), s = x.find(c => c.t === 'sum').v; return +e[0] + +e[1] !== +s; })) b.push(`ペア ${k} Lv${lv}`); }
      } return [...new Set(b)]; });
    ok(bad.length === 0, 'もんだいづくり：ぜんレベル・ぜんしゅるい ' + bad.slice(0, 5).join('／'));
    // ① くだもの：ボタンを タップして 5もん（1回め の こたえで きまる）
    const fruitAns = async good => { await p.waitForFunction(() => { const q = __kioku.G.fruit.q(); return q && q.open; });
      const l = await p.evaluate(good => { const q = __kioku.G.fruit.q(); if (q.tap) { const a = q.ans; return good ? a.map(i => '@' + i) : q.after.map((x, i) => x ? i : -1).filter(i => i >= 0 && !a.includes(i)).slice(0, q.tap).map(i => '@' + i); } if (q.kind === 'order') return good ? q.ans : [...q.ans].reverse(); return [String(good ? q.ans : q.choices.find(x => x !== q.ans))]; }, good);
      for (const a of l) await p.locator(`[data-act=kans][data-arg="${a}"]`).click({ force: a[0] === '@' }); await p.waitForSelector('[data-act=knext]'); };
    await p.click('.kgame.fruit'); ok(await p.locator('#stage .fb svg').count() === 3, 'くだものの おさら Lv1：くだもの 3つ');
    for (let i = 0; i < 5; i++) { await fruitAns(true); if (i === 0) { const n = await p.evaluate(() => { const a = S.points; __kioku.G.fruit.answer({}, 'yes'); return [a, S.points]; }); ok(n[0] === 101 && n[1] === 101, 'せいかい ⭐1・2ど おしても 1かい だけ'); } await p.click('[data-act=knext]'); }
    await p.waitForSelector('.kres'); const r1 = await p.evaluate(() => ({ pt: S.points, k: S.kioku.fruit, d: S.kioku.day.pts, t: document.querySelector('.kres').textContent }));
    ok(r1.pt === 110 && r1.d === 10 && r1.k.lv === 2 && r1.k.best === 2 && r1.k.plays === 1 && /ぜんぶ せいかい/.test(r1.t) && /＋10/.test(r1.t), 'ぜんぶ せいかい：⭐5＋3・レベル アップ＋2 ' + JSON.stringify(r1.k));
    await p.click('[data-act=kplay]'); await p.evaluate(() => { S.kioku.fruit.run = 0; }); await fruitAns(false); await p.click('[data-act=knext]'); await fruitAns(false);
    ok(await p.evaluate(() => S.kioku.fruit.lv === 1 && S.kioku.fruit.best === 2 && S.points === 110), 'つづけて 2もん まちがい → レベル−1（さいこう レベルは のこる・⭐は へらない）');
    await p.click('[data-act=kstop]'); await p.click('[data-act=kquit]'); ok(await p.isVisible('.kgames'), 'とちゅうで やめて タイトルへ');
    // レベル10 の しゅるい（ふえた・いれかわった・じゅんばん）も さいごまで こたえられる
    await p.evaluate(() => { S.kioku.fruit.lv = 10; S.kioku.fruit.best = 10; S.kioku.fruit.run = 0; save(); __kioku.start('fruit'); }); const kinds = new Set();
    for (let k = 0; k < 14 && !['added', 'swap', 'order'].every(x => kinds.has(x)); k++) { if (!await p.evaluate(() => !!__kioku.R)) break; await fruitAns(true); const kd = await p.evaluate(() => __kioku.G.fruit.q().kind); kinds.add(kd); ok(await p.isVisible('.say.good'), 'Lv10 せいかい：' + kd); if (await p.evaluate(() => __kioku.R.i === 4)) await p.evaluate(() => __kioku.start('fruit')); else await p.click('[data-act=knext]'); }
    // ② マス
    const gridAns = async wrong => { await p.waitForFunction(() => { const q = __kioku.G.grid.q(); return q && q.open; }); const l = await p.evaluate(w => { const q = __kioku.G.grid.q(), o = [...Array(q.g * q.g).keys()].filter(i => !q.ans.includes(i)); return q.ans.map((a, i) => i < w ? o[i] : a); }, wrong); for (const i of l) await p.click(`.cell[data-i="${i}"]`); await p.waitForSelector('[data-act=knext]'); };
    await p.evaluate(() => { S.kioku.day.pts = 0; S.points = 100; S.kioku.grid.lv = 5; S.kioku.grid.best = 5; save(); __kioku.start('grid'); });
    await gridAns(1); ok(await p.locator('.cell .xx').count() === 1 && await p.locator('.cell.hit').count() === 3 && await p.locator('.cell.was').count() === 1 && /おしい/.test(await p.textContent('#panel')) && await p.evaluate(() => S.points === 100 && S.kioku.grid.run === 0), 'マス：はずれ×・せいかいの マスも みせる・はんぶん いじょうは「おしい」');
    await p.click('[data-act=knext]'); await p.waitForFunction(() => __kioku.G.grid.q().open); { const i = await p.evaluate(() => __kioku.G.grid.q().ans[0]); await p.click(`.cell[data-i="${i}"]`); await p.click(`.cell[data-i="${i}"]`); ok(await p.locator('.cell.sel').count() === 0, 'もういちど タップで もどせる'); }
    for (let i = 0; i < 3; i++) { await gridAns(0); await p.click('[data-act=knext]'); } ok(await p.evaluate(() => S.points === 103 && S.kioku.grid.lv === 6), 'ぜんぶ あたり 3かい → レベル6');
    await p.evaluate(() => { S.kioku.grid.lv = 9; __kioku.start('grid'); }); await gridAns(0); ok(await p.locator('.cell.hit em').count() === 5, 'Lv9：ひかった じゅんばん');
    // ③ ペア
    await p.evaluate(() => { ACT.kplay('pair'); }); await p.waitForFunction(() => /ABCぼうけんで/.test((document.querySelector('[data-arg=en]') || {}).textContent || '')); ok(await p.isDisabled('[data-arg=en]') && await p.isDisabled('[data-arg=add]') && await p.isEnabled('[data-arg=num]'), 'ペアの しゅるい：えいご（ABCぼうけんで おぼえてから）・たしざん（Lv6から）は まだ');
    await p.click('[data-arg=num]'); await p.click('[data-act=kpgo]'); ok(await p.locator('.pc').count() === 6 && await p.evaluate(() => S.kioku.pair.kinds[0] === 'num'), 'かずの ペア 6まい');
    const pairGo = async miss => { await p.waitForFunction(() => { const q = __kioku.G.pair.q(); return q && q.open; }); if (miss) { const l = await p.evaluate(() => { const c = __kioku.G.pair.q().cards; return [0, c.findIndex(x => x.p !== c[0].p)]; }); for (const i of l) await p.click(`.pc[data-i="${i}"]`); await p.waitForFunction(() => __kioku.G.pair.q().open && !document.querySelector('.pc.up')); }
      for (const [a, b] of await p.evaluate(() => { const m = {}; __kioku.G.pair.q().cards.forEach((x, i) => (m[x.p] = m[x.p] || []).push(i)); return Object.values(m); })) { await p.click(`.pc[data-i="${a}"]`); await p.click(`.pc[data-i="${b}"]`); } await p.waitForSelector('.kres'); };
    await p.evaluate(() => { S.points = 100; S.kioku.day.pts = 0; }); await pairGo(true); ok(await p.evaluate(() => __kioku.G.pair.q().turns === 4 && S.points === 106 && S.kioku.pair.plays === 1), 'ちがう 2まいは もどる・4かいで クリア → ⭐3×2');
    await p.evaluate(() => { S.kioku.pair.lv = S.kioku.pair.best = 6; S.settings.kiokuDaily = 10; save(); localStorage.setItem('abc-adventure-v1', JSON.stringify({ words: Object.fromEntries('apple water flower bee honey sun cat dog fish key star tree'.split(' ').map(x => [x, { at: 1 }])) })); });
    await p.reload(); await p.waitForSelector('body[data-ready="1"]'); await p.click('.kgame.pair'); await p.waitForSelector('[data-arg=en]:not([disabled])'); ok(await p.isEnabled('[data-arg=add]'), 'レベル6：たしざんも えらべる'); await p.click('[data-arg=en]'); await p.click('[data-act=kpgo]'); await p.waitForSelector('.pc');
    ok(await p.locator('.pc').count() === 16 && await p.locator('.pc canvas').count() === 8, 'えいご：えと ことばの 16まい'); await pairGo(false);
    ok(await p.evaluate(() => S.points === 110 && S.kioku.day.pts === 10) && /もう いっぱい/.test(await p.textContent('.kres')), '1日の ⭐の じょうげん（のこり だけ もらえる・あそべる）');
    ok(await p.evaluate(() => { S.settings.kiokuDaily = 0; const g = __kioku.addStars(50); S.settings.kiokuDaily = 30; S.kioku.day.d = '2020-1-1'; S.kioku.day.pts = 30; return g === 50 && __kioku.addStars(1) === 1 && S.kioku.day.pts === 1; }), 'じょうげん 0 は せいげん なし・つぎの日は はじめから');
    // ごほうび
    ok(await p.evaluate(() => { S.kioku.fruit.best = S.kioku.grid.best = 10; S.kioku.pair.best = 9; const a = __kioku.prize(); S.kioku.pair.best = 10; const b = __kioku.prize(), c = __kioku.prize(); return !a && b && !c && S.owned.includes('a_kioku') && charSVG({ ...S.equip, acc: 'a_kioku' }).includes('#f2b51d'); }), '3つとも レベル10 → ものしり メガネ（1かい だけ）');
    // きろく（保護者の レポート）・きおくの まちがいは 教科の 正答率に いれない
    const lh = await p.evaluate(async () => { await LH.flushed(); const a = await LH.getAttempts({ subject: 'kioku' }); return ['fruit', 'grid', 'pair'].map(t => a.filter(x => x.topic === t && x.difficulty >= 1).length); });
    ok(lh[0] >= 7 && lh[1] >= 4 && lh[2] === 2, '学習きろく：subject kioku ' + lh);
    await p.goto(B + 'parent/index.html'); await p.waitForTimeout(500);
    { const t = await p.evaluate(() => (document.body.innerText.match(/(\d+)\s*[×✕]\s*(\d+)/) || []).slice(1)); if (t.length === 2) { await p.fill('input', String(t[0] * t[1])); await p.keyboard.press('Enter'); await p.waitForTimeout(900); } const x = await p.evaluate(() => document.body.innerText); ok(/きおく（ゲーム）/.test(x) && /くだものの おさら/.test(x) && /最高レベル/.test(x), '学習レポートに きおく'); }
    // 設定
    await p.goto(B + 'index.html'); await p.waitForTimeout(400); await p.evaluate(() => { closePop(); go('settings'); }); await p.click('[data-act=kspeed][data-arg="1.5"]'); await p.click('[data-act=st][data-arg="kiokuDaily|-5"]');
    ok(await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('moko-math-v1')).settings; return s.kiokuSpeed === 1.5 && s.kiokuDaily === 25; }), '⚙️：みる じかん・⭐の じょうげん');
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('52. よみものの かんじ（common/kanji.js）');
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.addInitScript(() => { window.__kana = false; }); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    // じしょ：1・2年の かんじ だけ・よみに もどすと もとの ぶんと おなじ（しんぶん・キズナ・えほん ぜんぶ）
    const r = await p.evaluate(() => {
      const T = [], walk = o => { if (typeof o === 'string') T.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
      [SB_DAYS, SB_SEKKI_ITEM, SB_MONDAY, SB_MONTH, SB_NEWS, KZ_CH, KZ_TALKS, KZ_LETTER, BOOKS].forEach(walk); const all = KJ.G1 + KJ.G2; let n = 0; const bad = [];
      for (const x of T) { if (/[<]/.test(x)) continue; const q = KJ.parts(x); if (!q) continue; n++; if (q.map(y => typeof y === 'string' ? y : y[1]).join('') !== x || q.some(y => typeof y !== 'string' && [...y[0]].some(c => /[一-龠]/.test(c) && !all.includes(c)))) bad.push(x); }
      return { n, bad: bad.slice(0, 3) };
    });
    ok(r.n > 500 && !r.bad.length, `かんじに かわる ぶん ${r.n}・1〜2年の かんじ だけ・よみは もとの まま ` + r.bad.join('／'));
    const cv = await p.evaluate(() => ['その ひから', 'ひを ともす', 'きに なる', 'きに のぼる', 'かぜを ひく', 'かぜが ふく', 'うちゅうへ いった', 'なんて いった', 'めが でて', 'なかなか', 'めがね', 'やって みて', 'ほんとに', '1がつ 3にち', 'えを かく', 'おなかが すいた', 'うみの なかで', 'あう ひと、みんな'].map(x => { const q = KJ.parts(x); return q ? q.map(y => typeof y === 'string' ? y : y[0]).join('') : x; }).join('|'));
    ok(cv === 'その 日から|火を ともす|気に なる|木に のぼる|かぜを ひく|風が ふく|うちゅうへ 行った|なんて 言った|めが 出て|なかなか|めがね|やって みて|ほんとに|1月 3日|絵を かく|おなかが すいた|海の 中で|会う 人、みんな', 'おなじ よみの ことばを わける（おなか は お中・ひと は 日と に しない）' + cv);
    // 1ねんせい＝2年の かんじ だけ ふりがな
    const open = () => p.evaluate(async () => { closePop(); S.shinbun.start = '2026-12-01'; shinbunOpen('2026-12-24'); await new Promise(r => setTimeout(r, 60)); const b = document.querySelector('.sb-paper'); return { t: b.textContent, rt: b.querySelectorAll('rt').length, r: [...b.querySelectorAll('ruby')].map(x => x.textContent).join(',') }; });
    let a = await open(); ok(/新しんぶん聞|新聞しんぶん/.test(a.t) && a.r.includes('光ひか') && a.r.includes('今日きょう') && !a.r.includes('気'), '1ねんせい：かんじ＋2年の かんじに ふりがな');
    await p.evaluate(() => { S.settings.kanji = 'plain'; }); a = await open(); ok(a.t.includes('新聞') && !a.rt, 'かんじ だけ：ふりがな なし');
    await p.evaluate(() => { S.settings.kanji = 'kana'; }); a = await open(); ok(a.t.includes('しんぶん') && !/新聞/.test(a.t), 'ひらがな：もとの まま');
    // おうちの ひとが かいた ことば・なまえ は かえない
    ok(await p.evaluate(async () => { S.settings.kanji = 'ruby'; S.notes.list.push({ id: 'q', from: S.notes.senders[0].id, stamp: 'hanamaru', text: 'はなの えが', day: hmToday(), at: 1, seen: false }); hmOpen(); await new Promise(r => setTimeout(r, 60)); return document.querySelector('.hm-msg').textContent === 'はなの えが'; }), 'おうちの ひとの ことばは そのまま');
    ok(await p.evaluate(() => { const o = PROF; PROF = { cur: 'p1', list: [{ id: 'p1', name: 'はな', grade: 'g1' }, { id: 'p2', name: 'さくら', grade: 'nencho' }] }; S.settings.kanji = 'auto'; const x = KJ.parts('はなへ') === null, m1 = KJ.mode(); PROF.list[0].grade = 'g2'; const m2 = KJ.mode(); PROF.list[0].grade = 'nencho'; const m3 = KJ.mode(); PROF = o; return x && m1 === 'ruby' && m2 === 'plain' && m3 === 'kana'; }), 'こどもの なまえは そのまま・がくねんで きりかわる');
    await p.evaluate(() => { closePop(); go('settings'); }); await p.click('[data-act=kanji][data-arg=plain]'); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('moko-math-v1')).settings.kanji === 'plain'), '⚙️ の せっていが のこる');
    for (const f of ['machi', 'chizu']) { await p.goto(B + f + '/index.html'); await p.waitForTimeout(500); ok(await p.evaluate(() => KJ.mode() === 'plain'), f + ' でも つかえる'); }
    ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / '));
    await ctx.close();
  }

  console.log('53. しょうでんりょく（common/power.js）');
  {
    const p = await page(); await p.addInitScript(() => { const c = CanvasRenderingContext2D.prototype, f = c.setTransform; window.__f = 0; c.setTransform = function (...a) { if (this.canvas.id === 'cv') window.__f++; return f.apply(this, a); }; });
    const fps = async () => { await p.waitForTimeout(250); const a = await p.evaluate(() => [__f, performance.now()]); await p.waitForTimeout(1500); const b = await p.evaluate(() => [__f, performance.now()]); return (b[0] - a[0]) / (b[1] - a[1]) * 1000; };
    await p.goto(B + 'machi/index.html'); await p.waitForSelector('body[data-ready="1"]'); await p.evaluate(() => closePop());
    const a = await fps(); await p.evaluate(() => showPop('a')); const b = await fps(); await p.evaluate(() => { closePop(); PW.test(30001); }); const c = await fps(); await p.mouse.click(5, 300); await p.evaluate(() => closePop()); const d = await fps();
    ok(a > 14 && a < 36, 'まち：ふだんは 1びょうに 30かい まで ' + a.toFixed(1)); ok(b > 1 && b < 6, 'まどの うしろは 4かい くらい ' + b.toFixed(1)); ok(c > 4 && c < 12, 'さわらないと 10かい くらい ' + c.toFixed(1)); ok(d > c && d < 36, 'さわると もどる ' + d.toFixed(1));
    await p.goto(B + 'index.html'); await p.waitForTimeout(500);
    const run = () => p.evaluate(() => getComputedStyle(document.querySelector('.room .sway')).animationPlayState);
    await p.evaluate(() => { petShown = true; closePop(); go('home'); }); const s = [await run()]; await p.evaluate(() => showPop('a')); s.push(await run()); await p.evaluate(() => { closePop(); PW.test(30001); }); s.push(await run()); await p.mouse.move(9, 9); s.push(await run()); const pop = await p.isVisible('#ov .pop');
    ok(!pop && s.join() === 'running,paused,paused,running', 'おへや：まどの うしろ・さわらない とき は ゆらゆらを やすむ ' + s.join()); ok(p.errs.length === 0, 'エラーなし ' + p.errs.join(' / ')); await p.context().close();
  }

  await browser.close(); server.close();
  console.log(failed ? `\n${failed}こ しっぱい` : '\nぜんぶ OK');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(1); });
