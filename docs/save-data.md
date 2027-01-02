# セーブデータ

すべて端末内（ブラウザ）に保存。サーバーはない。データは「サイトのURL（オリジン）ごと」「iPad ではホーム画面アプリと Safari タブで別」。

## 保存場所
| キー | 場所 | 中身 | 書く場所 |
|---|---|---|---|
| `moko-math-v1` | localStorage ＋ IndexedDB（DB `moko-house`、ストア `kv`、キー `moko-math-v1`） | おうち共通の状態（下記） | `common/core.js` の `save()`、`program/` の `houseAdd()` |
| `piko-prog-v1` | localStorage | プログラミングの進み具合 `{best:{ステージ番号:★数}}` | `program/` |
| `robomoko-build-v1` | localStorage ＋ IndexedDB（DB `robomoko-build`、ストア `kv`） | ブロックタウンの世界・カメラ・選んだブロック・ロボットとプログラム（`program/build/README.md`） | `program/build/` |
| `moko-town-v1` | localStorage ＋ IndexedDB（DB `moko-town`、ストア `kv`） | モコの まち：たてもの・じめん・買ったパーツ・すむひと・カメラ（`machi/README.md`） | `machi/` |
| `moko-learning-history` | IndexedDB（ストア `attempts`・`sessions`・`metadata`） | 保護者向け学習レポートの回答履歴（`docs/learning-report.md`）。ゲームのデータとは別。「データの ひきつぎ」コードには含まれない | `common/learning-history.js` |
| `abc-adventure-v1` | localStorage | ABCぼうけんの進行・学習記録（`abc/js/game/state.js`）。`stars`＝ABCで集めた★の合計、`starsSent`＝おうちに届け終わった★ | `abc/` |

## `moko-math-v1` の形
```js
{
  v:1, t:最終保存時刻(ms),
  points: 星（共通ポイント）,
  owned: [持っているアイテムid…], equip:{char,outfit,hat,acc,wall,floor}, furn:[置いている家具id…],
  settings:{
    types:{add1:{on,pts},…}, ktypes:{k1yomi:{on,pts},…}, etypes:{ealisten:{on,pts},…},
    perRound, perfect, daily, sound, testScale, practiceMul, practiceBonus, retestPts, pracGoal,
    progPts, gachaOn, gachaCost, gachaDaily, abcPts, goalPts, goalAll
  },
  lastDay:'YYYY-M-D'（ログインボーナス）,
  stats:{q,ok}（さんすう）, kstats:{q,ok}（こくご）, estats:{q,ok}（えいご）,
  kseen:{k1yomi:['山',…], k1kaki, k2yomi, k2kaki}（2027-01 ついか。こくごの かん字で もう でた ことば。ひととおり でたら 空に もどる。ない日は 空）,
  tests:{'add1-1':{pass,best}, 'k1yomi-2':{…}, …},
  trep:{k1yomi:[はじめた時刻…], …},   // 同じ種類のテストを1時間に何回やったか（⭐を減らす・ほかのテストをすすめる。1時間より前は消す）
  gacha:{day,count,pulls},
  daily:{day,sansu,kokugo,eigo,abc,prog,chizu（2026-11 ついか。ない日は 0 と みなす）,got:{sansu,kokugo,eigo,prog,chizu},all}（きょうの もくひょう。day が変わるとリセット）,
  streakGot:[3,7,…]（がんばり カレンダーで もらった れんぞく日数）,
  settings.admin:true/false（管理者モード）；`abc-adventure-v1` に slots:{1|2|3: ぼうけんの すすみ}・w2clears（ワールドごとの つづき）・sentences（ワールド3の ぶん）を追加, adminBackup:[id…]|null（管理者モードを オンに した ときの もちもの。オフで owned に もどす）, daily.rec:{s:教科,t:単元}（きょうの おすすめ）,
  hw:{mob_pig:じこく,…}（まちの モブじゅうにんの しゅくだいを おえた じこく。core.js の hwDone()、program/ の houseWrite）,
  looks:{キャラid:{outfit,hat,acc}}（キャラごとに おぼえている きせかえ。core.js の equipItem() で更新。キャラを変えると前のキャラの服を保存し、次のキャラの服に着がえる）
}
```

## 読み込みと保存のしくみ
- 読込：`merge(defState(), 保存データ)`。足りない項目は初期値で補い、知らないアイテム id は捨てる。
- IndexedDB との二重化：起動時に両方を見て `t` が新しいほうを採用（localStorage が空なら IndexedDB を採用）。`pagehide`・`visibilitychange` でも保存。iOS Safari で localStorage の書き込みが遅れて消える対策。
- 他の部屋で増えたポイントは、ページ読込時と `pageshow`（戻る）・`storage` イベントで取り込む（`resync()`、`t` が新しい場合のみ）。
- `baseRoom`（`{wall,floor,furn}`）・`roomOwner`（まちの家の id か null）：おへやと まちの家の なかを つなぐ（`common/roomlink.js`。家の ない キャラの おへやを `baseRoom` に とっておく）。2026-11 追加。
- `baseRooms`（`[{kind,wall,floor,furn,guests}|null]`、モコの おうちの 2ばんめ いこうの へや）・`baseRoomMax`（2〜4。おみせで ひろげる）・`roomAt`（いま みている へや）：へやを ふやす（docs/house-rooms-spec.md）。1ばんめ の へや は いままでどおり `equip.wall`・`equip.floor`・`furn`。2026-11 追加。まちの いえ は `moko-town-v1` の `objects[].rooms`（おなじ かたち）。
- バックアップ：⚙️設定 →「データの ひきつぎ」。`S` を JSON → Base64 にしたコード。読込は `merge()` を通す。
- まるごと バックアップ：⚙️設定 →「まるごと バックアップ（ファイル）」。`{format:'moko-house-backup', version:1, savedAt, data:{moko-math-v1, piko-prog-v1, abc-adventure-v1, robomoko-build-v1, moko-town-v1, moko-dungeon-v1（2026-11 に追加。前のファイルには ない）, moko-oekaki-v1, moko-chizu-v1（2026-11 に追加）, moko-science-v1（2026-12 に追加）}, history:学習記録}` の JSON ファイル。
  復元は 中身を確認してから、ファイルにある部屋のデータを それぞれの保存キーに書き戻す（おうちは `merge()`＋`save()`、ほかは `t` を今にして localStorage と IndexedDB へ）。学習記録は今の記録に足す（同じIDは足さない）。

## 互換ルール（変更時に必ず守る）
1. キー名・DB名を変えない。
2. 項目は追加のみ。新項目は `defState()` に初期値を入れ、`merge()` で古いデータにも補う。名前変更・削除・意味の変更はしない。
3. `ITEMS` の id を変えない・消さない。
4. 変更後は旧形式データで確認する（`node tests/smoke.js` の「ふるい セーブデータ」テスト）。

## 他のゲームから星を足す方法
core.js を読める部屋は `S.points += n; save();`。
読めない部屋（program・abc）は、localStorage と IndexedDB のうち `t` が新しいほうを読み、`points` を足して `t=Date.now()` にし、両方に書く（見本：`program/index.html` の `houseWrite()`、`abc/js/game/house.js` の `sendStars()`）。データの他の項目には触れない。
- **IndexedDB の返事を待ってから書かない**（iPad のホーム画面アプリでは返事が来ないことがあり、★が届かないまま「おうちへ」でページが変わる。過去に発生）。IndexedDB はページを開いたときに先に読んでおき、加算は localStorage に**すぐ**書き、IndexedDB へはあとから書く（待つ時間に上限）。おうちは `t` が新しいほうを使うので、localStorage だけ書けていれば反映される。
- 同じデータを書く処理を同時に2つ走らせない（片方の加算が消える）。

## ABCぼうけんの ★ → おうちの ⭐
- ABC の `stars` − `starsSent` の差（まだ届けていない★）× おうちの `settings.abcPts`（既定10）を `points` に加算し、`starsSent` を進める。ABC の保存のたびに実行。
- 旧版の ABC データ（`starsSent` なし）は、新版を最初に開いたときに それまでの★がまとめて届く（1回だけ）。

- `moko-math-v1` の `daily.eigoRev`（えいごの へやの「きょうの ふくしゅう」を その日 やったか。ボーナスは 1日1かい）。`abc-adventure-v1` の `w3clears`（ワールド3 クリア回数）・`items` に `cape`（ことばの マント）。

## ちずの へや（`moko-chizu-v1`）
localStorage と IndexedDB（`moko-chizu`/`kv`）。`{ v:1, t, jp:{けんid:かず}, w:{くにid:かず}, plays, learn:{くにid・けんid:{name|place|flag|good:{lv,ok,day}}}, steps:{s0・j1:{passed,best,at}}, stamps:[ステップid], home:'JP-25'（すんでいる ところ。けん か くに）, trip:とちゅうの すごろく|null, trips:{n,win,lose}, souv:[おみやげの id], robo:'easy'|'normal'|'hard' }`（jp・w は いっかいで せいかいした かず。learn 以下は 2026-11 ついか：せかいの くにを まなぶ）。形は `docs/chizu-spec.md`。⭐ は `moko-math-v1` の `points` に足すだけ。

## イングリッシュダンジョン（`moko-dungeon-v1`）
localStorage と IndexedDB（`moko-dungeon`/`kv`）。形は `dungeon/README.md`。 たからさがしの カード・かけら・中断は 同じキーの `treasure` に入れる（追加のみ。`save.js` の `defTreasure`/`merge`）。⭐ は `moko-math-v1` の `points` に足すだけ。

## はなまるスタンプ（`moko-math-v1` の `notes`）
`{ senders:[{id,name,color}], list:[{id,from,stamp,text,day,at,seen,seenAt}] }`。はじめは パパ・ママ。`merge()` で 足りないときは 初期値。スタンプの id（`common/hanamaru.js` の HM_STAMPS）は 変えない。

## モコの ペット（`moko-math-v1` の `pet`）
`{ eggs:[{kind,warm,last,at,first,greeted}], pets:[{id,kind,name,food,form,born,bornDay,lastFed}], stock, day:{d,earned}, lastSeen, started, home, love:{ペットid:{n,d}}, out }`。`out`＝ぼくじょうの そとに いる ペットid（5ひき まで。null＝あたらしい じゅん）。`home`＝おへやに いる ペットの id（null＝いちばん あたらしい ペット）、`love`＝なかよし ハート（1日1かい なでて＋1。へらない）。`goods:{milk,wool,egg}`＝ぼくじょうで とれた もの（こうかんで へる）、`got:{ペットid:日}`＝さいごに とった 日、`ranchEgg`＝ぼくじょうの たまごを もらった（1かいだけ）。kind に cow・sheep・hen を ついか。kind `draw`（おえかきの こ）：たまご・ペットに `art`（えの id）・`size`（s/m/l）、たまごに `name`。え は IndexedDB `moko-oekaki`／`kv`／`moko-oekaki-v1` ＝ `{ arts:{id:{png,at}}, draft:{png}|null }`（localStorage には いれない。まるごと バックアップに はいる。ふくげんは たす だけ）。`merge()` で 足りないときは 初期値。kind（cat・bird・dragon）・form（sansu・kokugo・eigo・prog）の id は 変えない。

## まいにちの えほん（`moko-math-v1` の `book`）
`{ story, open, last, seen:{"話id-ページ":1}, rewarded:[話id] }`。`merge()` で 足りないときは 初期値。話の id（`common/book.js` の BOOKS：egg・otsukai・abc）と 順番は 変えない（新しい話は うしろに 足す）。

## モコの キズナ（`moko-math-v1` の `kizuna`）
`{ p:{'idA|idB':{n,day,got,c:{hw,mob,news,talk}}}, open:{キャラid:{like,skill,p1,p3,…:1}}, cnt:{キャラid:{any,hw,news,talk,trip,letter,home,let}}, talks:{トークid:{at,ch}}, last:[a,b]|null, now:null|{act:'hw',a,b,key,at}, news:'YYYY-MM-DD', init:bool, letters:[{id,from,to,day,w:[ことばの 番号×4],ans:'返事を 読んだ 日'|''}], reqs:{おねがいid:時刻}, myst:よんだ そよの えはがきの 数, pics:{'idA|idB':{at,bg,pin,eq:{id:{outfit,hat,acc}}}}（ふたりの 写真・おそろい。1組 1枚）, wear:{キャラid:'idA|idB'}（つけて いる おそろい） }`。なぞの 話は `talks['myst-1'〜'myst-6']`。`defKizuna()`／`merge()` で 補う（知らない 項目は 残す）。`p` の キーは id を ならべかえて `|` で つなぐ。`n` は へらさない・`open` は 閉じない。キャラ・トーク・おねがいの id と、手紙の ことばの 並び順は 変えない。`moko-chizu-v1` の `trip.with:[a,b]` は ふたり旅の とき だけ。しゅくだいの 完了は `hw.kizuna`（時刻）。
- `tkt:{t,day,n}`（2026-12 追加）：🎫 りょこうけん の まい数・その日（day）に なかまと りょこう した 回数 n。しらない データ は `{t:0,day:'',n:0}`。

## まいにち しんぶん（`moko-math-v1` の `shinbun`）
`{ start:'YYYY-MM-DD', read:{日:1}, news:{ニュースid:1}, quiz:{日:1}, star:{日:1}, qstar:{日:1}, got:[10,30,100] }`。`defShinbun()`／`merge()` で 補う。`start` は はじめて ひらいた 月の 1日（たなの カレンダーは ここから）。きじの 中身は 保存しない（`shinbun/*.js`）。ニュースの id（`n2026-12-27` など）は 変えない。ごほうび：`h_press`（10）・`a_paper`（30）・`u_newsrack`（100）。docs/shinbun-spec.md

## きおく ゲーム（`moko-math-v1` の `kioku`）
`{ fruit:{lv,best,plays,run}, grid:{…}, pair:{lv,best,plays,run,kinds:['same'|'num'|'kana'|'en'|'add']}, day:{d,pts} }`。`defKioku()`／`merge()` で 補う（しらない こうもくは のこす）。`lv`＝いま・`best`＝さいこう（1〜10）、`run`＝つづいた せいかい（＋）・まちがい（−）、`day`＝その日に もらった ⭐。設定は `settings.kiokuSpeed`（1.5／1／0.8）・`settings.kanji`（よみものの かんじ：auto／kana／ruby／plain）・`kiokuDaily`（1日の ⭐の じょうげん。30、0 は なし）

## こどもごとに あそぶ（2026-12。docs/kids-profiles-spec.md）
- `moko-kid-use`（localStorage だけ）：`{t: さいごに さわった じかん(ms), ask?: 1}`。30ぷん いじょう あいたら おうちで「だれが あそぶ？」を きく しるし。きえても こまらない（docs/kids-profiles-spec.md §15）。2026-12 追加。
- `moko-profiles-v1`（localStorage ＋ IndexedDB `moko-house`/`kv`）：`{v, t, cur, list:[{id:'p1'|'p2', name, grade:'nencho'|'g1'|'g2', color, at}]}`。ない ＝ 1人（いままでと おなじ）。
- 1人目（p1）は いままでの キー の まま。2人目（p2）は ぜんぶの キー の うしろ に `@p2`（`moko-math-v1@p2`、IndexedDB `moko-house`/`kv` の `moko-math-v1@p2`、学習履歴 の データベース `moko-learning-history@p2` など）。キー は core.js の `PKEY()` で つくる。

## ふしぎな じっけんしつ（`moko-science-v1`）
localStorage と IndexedDB（`moko-science`/`kv`）。2人目は `@p2`。`{ v:1, schema:1, t, settings:{level:'easy'|'adv', voice, sfx, flow, field, speed}, exps:{M01:{done,at,last,predict,predictOk,checkOk,tries}}, missions:{MM01:{done,at,last,tries}}, disc:{はっけんid:{at,lab,ws,result,mode,from}}, used:{どうぐid:かず}, free:[{id,name,lab,at,ws}]（60まで）, rewards:{ごほうびの キー:じこく}, stats:{changes,runs,hints} }`。ws は `science/README.md` の形（器具の配置・接続）。読み込みは `normSci()`（足りない項目は初期値。壊れていたら初期値で始め、ほかの へやの データには さわらない）。⭐ は `moko-math-v1` の `points` に足すだけ。2026-12 追加。

