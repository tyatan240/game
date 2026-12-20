// オフラインで あそべるように ファイルを キャッシュする（ぜんぶの へや きょうつう）
const CACHE='moko-house-v161';
const ASSETS=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png',
  './common/core.js','./common/hanamaru.js','./common/pet.js','./common/book.js','./common/roomlink.js','./common/learning-history.js','./parent/','./parent/index.html','./parent/report.js','./parent/report.css','./common/style.css','./common/piko-192.png',
  './sansu/','./sansu/index.html','./kokugo/','./kokugo/index.html','./program/','./program/index.html','./eigo/','./eigo/index.html',
  './abc/','./abc/index.html','./abc/js/data/areas.js','./abc/js/data/areas/forest.js','./abc/js/data/areas/garden.js','./abc/js/data/areas/lower.js','./dungeon/','./dungeon/index.html','./dungeon/style.css','./dungeon/js/main.js','./dungeon/js/data.js','./dungeon/js/gen.js','./dungeon/js/game.js','./dungeon/js/art.js','./dungeon/js/save.js','./dungeon/js/cards.js','./dungeon/js/cardart.js','./dungeon/js/treasure.js','./dungeon/js/quiz.js','./abc/js/data/areas/w3plaza.js','./abc/js/data/areas/w3market.js','./abc/js/data/areas/w3studio.js','./abc/js/data/areas/w3school.js','./abc/js/data/areas/w3tower.js','./abc/js/data/areas/w4beach.js','./abc/js/data/areas/w4cave.js','./abc/js/data/areas/w4valley.js','./abc/js/data/areas/w4village.js','./abc/js/data/areas/w4tower.js','./abc/js/data/phonics.js','./abc/js/data/sentences.js','./abc/js/engine/art3.js','./abc/js/engine/art4.js','./abc/js/data/areas/lake.js','./abc/js/data/areas/village.js','./abc/js/data/combos.js','./abc/js/data/letters.js','./abc/js/data/quests.js','./abc/js/data/words.js','./abc/js/data/world1.js','./abc/js/engine/art.js','./abc/js/engine/art2.js','./abc/js/engine/audio.js','./abc/js/engine/input.js','./abc/js/game/house.js','./abc/js/game/learning.js','./abc/js/game/magic.js','./abc/js/game/quests.js','./abc/js/game/quiz.js','./abc/js/game/state.js','./abc/js/game/world.js','./abc/js/main.js','./abc/js/ui/ui.js','./abc/style.css',
  './hajime/','./hajime/index.html','./hajime/style.css','./hajime/hajime.js','./hajime/art-kids.js','./chizu/','./chizu/index.html','./chizu/style.css','./chizu/js/map-jp.js','./chizu/js/map-world.js','./chizu/js/data.js','./chizu/js/art.js','./chizu/js/art-pref.js','./chizu/js/art-pref2.js','./chizu/js/world-info.js','./chizu/js/desc.js','./chizu/js/rail.js','./chizu/js/chizu.js',
  './science/','./science/index.html','./science/style.css','./science/js/main.js','./science/js/core/state.js','./science/js/core/session.js','./science/js/core/workspace.js','./science/js/core/rigid.js','./science/js/core/materials.js','./science/js/core/draw.js','./science/js/labs/registry.js','./science/js/labs/magnet/index.js','./science/js/labs/magnet/instruments.js','./science/js/labs/magnet/physics.js','./science/js/labs/electricity/index.js','./science/js/labs/electricity/instruments.js','./science/js/labs/electricity/circuit.js','./science/js/labs/optics/index.js','./science/js/labs/optics/instruments.js','./science/js/labs/optics/trace.js','./science/js/ui/screen.js','./science/js/ui/home.js','./science/js/ui/notebook.js','./science/js/ui/pics.js',
  './oekaki/','./oekaki/index.html','./oekaki/style.css','./oekaki/stamps.js','./oekaki/oekaki.js',
  './machi/','./machi/index.html','./machi/style.css','./machi/js/main.js','./machi/js/data/parts.js','./machi/js/data/areas.js','./machi/js/data/quests.js','./machi/js/data/mobs.js','./machi/js/town/town.js','./machi/js/town/people.js','./machi/js/render/art.js',
  './program/build/','./program/build/index.html','./program/build/style.css','./program/build/js/main.js','./program/build/js/data/blocks.js','./program/build/js/world/world.js','./program/build/js/world/storage.js','./program/build/js/render/scene.js','./program/build/js/render/textures.js','./program/build/js/render/icons.js','./program/build/js/render/robotModel.js','./program/build/js/robot/program.js','./program/build/js/robot/robot.js','./program/build/js/ui/robotPanel.js','./program/build/js/quest/quests.js','./program/build/js/quest/house.js','./program/build/js/vendor/three.module.min.js'];
// ブラウザの キャッシュを つかわず、かならず サーバーに たしかめて とってくる
const net=req=>fetch(typeof req==='string'||req.mode==='navigate'?(req.url||req):req,{cache:'no-cache'});
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(ASSETS.map(u=>net(u).then(res=>{if(!res.ok)throw new Error(u);return c.put(u,res)})))));self.skipWaiting()});
// ふるい キャッシュ（まえの ばんや、へやごとに あった キャッシュ）を けす
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
// じぶんの キャッシュだけを みる（ふるい キャッシュの ページを ださない）
const mine=req=>caches.open(CACHE).then(c=>c.match(req,{ignoreSearch:true}));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const put=res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}return res};
  const url=new URL(e.request.url);
  // ページと きょうつうファイル：ネット優先（更新を すぐ はんえい）→ だめなら キャッシュ
  if(e.request.mode==='navigate'||(url.origin===location.origin&&/\.(html|js|css|json)$/.test(url.pathname))){
    e.respondWith(net(e.request).then(put).catch(()=>mine(e.request).then(r=>r||mine('./index.html'))));return}
  e.respondWith(mine(e.request).then(r=>r||fetch(e.request).then(put))); // その他：キャッシュ優先（フォント・がぞう）
});
