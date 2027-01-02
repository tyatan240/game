# 構成と仕組み

## きせかえの がめん（index.html `dress()`）
- うえに `キャラ・ふく｜おへや`、その したに ちいさい え（タップで おおきく＝`dressBig`）と なかまわけの ボタン（`dressCat`：キャラ・ふく・ぼうし・こもの／かぐ・かべ・ゆか・なかま（2ばんめ いこうの へや））。したの `.dlist` だけ スクロール（おみせも おなじ：`.shtop` が こてい）。えの おおきさ は `--ph`（たかさ）から よこはばを きめる（Safari は width:auto の svg が 0 に なる）
- iPad（700px いじょう）は よこはばを ひろげ、よこむきは ひだりに え・みぎに アイテム

## 全体
- 1つのホーム画面アプリ（`manifest.json` の scope は `/game/`）。トップ＝おうち、各部屋はフォルダ。
- `index.html`・`sansu/`・`kokugo/` は `common/core.js`（classic script、グローバル定義）と `common/style.css` を読み込む。
- `program/` は core.js を読まない独自コード（グローバル名 `S`・`$`・`save` などが core.js と衝突するため）。共通ポイントだけ `moko-math-v1` を直接読み書きする。
- `abc/` は ES Modules の独立モジュール。core.js は使わず、★だけ `abc/js/game/house.js` が `moko-math-v1` の `points` に届ける（詳細は `abc/README.md`）。入口は おうちの「おべんきょう」、出口は ABC のタイトルとメニューの「おうちへ」。

## common/core.js の主な定義
| 種類 | 名前 |
|---|---|
| 問題の種類 | `TYPES`/`TYPE`（さんすう：add1, add21, add22, sub1, sub21, sub22, mul1, mul2（九九）, clock1, clock2（時計）。`gen()` で出題、答えは `ansOf(p)`、表示は `probHTML(p,入力)`。時計は `[時,'⏰',分,'h'|'m']`、`def:true` は最初からオン）、`KTYPES`/`KTYPE`（こくご：k1yomi, k1kaki, k2yomi, k2kaki, kotoba, yomi, kata（かたかな）, bun（ぶんの しくみ）） |
| アイテム | `ITEMS`/`ITEM`、`CATS`（おみせのタブ）、`GACHA_SR`/`GACHA_N` |
| 保存 | `defState()`、`merge(d)`、`S`（現在の状態）、`save()`、`ready`（IndexedDB 読込完了の Promise）、`resync()` |
| 絵 | `charSVG(equip,mood,cls)`、`roomSVG(state)`、`thumb(item)`。パーツ：`CH`（キャラ）`OUTFIT` `HAT` `ACC` `ACC_BACK` `WALLX`/`wallSVG` `FLOORX`/`floorSVG` `FURN` |
| テスト | `TLV`（テスト1〜3：10/15/20問、合格 9/14/20問）、`TBASE`（種類ごとの1問あたり秒数）、`testLimit` `testItem` `parseKey` `testUnlocked` `passRule` |
| UI | `$`、`showPop(html)`、`closePop()`、`ACT`（`data-act` のクリック処理表。各ページで `Object.assign(ACT,{...})`）、`tabs()` |
| 音 | `beep` `sTap` `sOk` `sNg` `sBuy`（WebAudio） |

ボタンは `<button data-act="名前" data-arg="引数">` で書き、`ACT[名前](引数)` が呼ばれる。

## 各ゲーム
### おうち（`index.html`）
- 画面：`home`（部屋）/`study`（各部屋への入口）/`gacha`/`shop`/`dress`/`settings`。`go(view)` で切替、`#shop` などのハッシュで直接開ける（`#dress-room` も可）。
- ログインボーナス（`dailyCheck`、`ready` の後に実行）、⚙️設定（かけ算に答えると開く）、データ引き継ぎ（Base64 の JSON コード）。

### さんすう（`sansu/`）・こくご（`kokugo/`）
- おなじ テストばかり（core.js の `repMark`・`repPts`・`S.trep`）：同じ種類のテスト（練習も）を1時間に4・5回目は ⭐半分、6回目からは1/4（はじめての合格のアイテムはそのまま）。3回目からは結果に「ほかの テストにも ちょうせん しよう」と、まだあまりやっていない種類のボタン2つ。4回目からはテストの前にも知らせる。
- もんだい・🏆テストの一覧は なかまごとの タブ（core.js の `QCATS`・`catPick()`。さんすう：たしざん／ひきざん／くく／とけい、こくご：かんじ／ことば／よみとり、えいご：もじ／ことば／あいさつ・ぶん／おと）。選んだタブは `moko-cattab-へや`（localStorage、見た目の便利だけ）。なかまが1つだけならタブは出さない。
- さんすうの「🔢 くくの だんを えらぶ」（`kuku` 画面）：子どもが だん（1〜9）と「じゅんばん（×1→×9）」「バラバラ（×1〜×9を1回ずつ）」を選ぶ。または「ぜんぶの だん バラバラ」（`perRound` 問）。⭐・学習履歴は 2〜5のだん＝`mul1`、1・6〜9のだん＝`mul2`。⚙️で切った種類の だんは出さない。選んだ順番は保存しない（画面を開いたときは じゅんばん）。
- 練習：`perRound` 問。1回目正解で満点、2回目は半分。全問正解ボーナス `perfect`。
- 🏆テスト：種類×3段階。制限時間＝問題数×`TBASE[種類]`×段階倍率×`testScale`。間違えるとやり直しなし。合格で限定アイテム（`ITEMS` の `test:'種類-段階'`）。前の段階に合格すると次が開く。練習モードはポイント×`practiceMul`、合格ライン到達で `practiceBonus`。2回目からの合格は「同じ正解数の練習でもらえる ⭐（正解数×練習ポイント＋`practiceBonus`）」＋ テストボーナス ⭐`retestPts`（既定10）。全問正解なら さらに＋`perfect`。練習より必ず `retestPts` 以上多い。 不合格（途中で終わり・時間切れ）でも、それまでの正解数×ふだんの1問ぶんの⭐を渡す。えいごのテストは1回のテストの中で同じ問題を出さない（全部出たら最初から）。
- こくごの問題データは `kokugo/index.html` 内の `K1`・`K2`（漢字語 [漢字,よみ]。1年生80字・2年生160字を すべて使う＝smoke 9b で確認。同じ読みの語は入れない。まだ出ていない語から出す：`kWord`・`kMark`・`S.kseen`）、`KOTOBA`（[問題,正解,誤答…]）、`STORIES`（よみとり）、`KATA_W`（[ひらがな,カタカナ]。誤答は `KATA_MIX` のまぎらわしい字で作る）、`BUN`（いつ・だれが・どこで・どうする の部品）。`makeQ(種類)` が4択を作る。

### ちず・プログラミングの 🏆テスト（core.js の 共通部分）
- `CZTYPES`（しゅるい・れんしゅうの ⭐）・`ctReadyPop(key,prac,o)`（はじめる まえ。`o.limit:null` で じかん なし）・`ctListCard(t,o)`（いちらんの カード）・`ctFinish(t,o)`（⭐・はじめての ごうかくで アイテム・もくひょう・けっか）。くわしくは docs/chizu-spec.md §5b。
- プログラミング（`program/index.html`）は core.js を よまない へや なので、おなじ ルールを ページの なかに もつ（`testCard`・`tReady`・`tStart`・`tEnd`・`tFinish`。おうちの データ `moko-math-v1` の `tests['prog-1〜3']`・`trep.prog`・`points`・`owned`・`daily.prog` を `houseWrite` で かく）。
  - テスト1〜3（3もんの パズル。ごうかく 2・3・3もん）。もんだいは まいかい つくる（`genSeq`・`genLoop`・`genBug`・`genPaint`・`genKey`）。`solve()`（さいたんの うごき）と `simulate()` で とけるか・ブロックの かず（`max`）で できるかを たしかめる。
  - じかん せいげん なし。▶ じっこうは 1もん 2かい まで（2かい しっぱいで こたえの れいを みせて つぎへ）。テスト ちゅうは `T`、ばめんは `LV()`（ふだんは `LEVELS[cur]`）。
  - ごほうび：ロボの スパナ（`a_wrench`）・ピコの アンテナ（`h_antenna`）・ロボット スーツ（`o_robosuit`）。学習きろく topic `ptest`。`#tests` で テストの がめんへ。したの タブ（✏️ べんきょう＝ステージ・🏆 テスト・🏠 おうち。`navHTML`・`goTab`。view `title`／`tests`）。テスト ちゅうは タブを かくす。
- おうちの おみせの「🏆 テストで ゲット」（`testInfo()`）：ちず・プログラミングの ごほうびは その へやの テストへ（`chizu/index.html#tests`・`?w=w#tests`・`program/index.html#tests`）。

### えいご（`eigo/`）
- 最初の画面で「ぼうけんに いく」（`abc/`）か「べんきょう する」を選ぶ。べんきょうは さんすう・こくごと同じ（練習＋🏆テスト、限定アイテム）。
- 問題の種類は core.js の `ETYPES`（もじを きいて えらぶ／もじの よみかた／ことばを きいて えらぶ／えを みて えいご）。問題は ABCぼうけんで覚えた文字・単語（`abc-adventure-v1` の `learned`・`words`）から、苦手優先で出す。3つ以上覚えた種類だけ遊べる。
- ページの処理は `<script type="module">`（abc の `letters.js`・`words.js`・`art.js`・`audio.js`・`learning.js` を import）。core.js のグローバル（`S`・`ACT` など）もそのまま使う。
- 結果は ABCぼうけんの学習記録（`records`）にも書く（records 以外は触らない）。テスト用の入口は `window.__eigo`。

### プログラミング（`program/`）
- 51ステージ（`LEVELS`：`#`壁 `S`スタート `G`ゴール `*`星。`loop:true` で「くりかえし」ブロック解禁）。13〜30 は `set:2`（「もっと ならべて」「もっと くりかえし」）。
- ステージは**うしろに足すだけ**（`piko-prog-v1` の `best` はステージ番号で記録しているので、途中に入れたり並べ替えたりしない）。前のステージをクリアすると次が開く。
- ⭐3 の基準 `par`：loop なしは自動計算。loop ありは手で書く（最小ブロック数。`tests/program-solutions.json` に解き方があり、スモークテストで全ステージ⭐3 クリアを確認）。
- 31〜51 は `set:3` の あたらしい しゅるい（`kind`）。`need:5` の ステージは ➡️ ステージ6 クリアで開く（`unlocked()` は `need` が あれば そこを見る）。
  - `kind:'bug'` むしとり：`bug`（`'RR3(RD)'` 形式。`parseProg()`）の まちがいを1つ なおす。ブロックを タップ → やじるしで おきかえ、🔁 の かずも かえられる。⭐3＝1かい、2かい＝⭐2（`changes()`）。
  - `kind:'paint'` いろぬり：`p`（`P` は スタート兼）を 🖌 ぬる（ブロック `{t:'P'}`）で ぬる。おてほんと ぴったり同じで クリア（よけいに ぬると しっぱい）。`color`・`name`。
  - `kind:'key'` かぎと とびら：`k` かぎ・`D` とびら（かぎ1つで1つ あく）・`o` スイッチ・`=` はし（スイッチで かかる）・`~` みず。
  - うごきは `simulate()`（`move1()`）で 先に ぜんぶ けいさんし、`run()` が じゅんに みせる。`shortest()` は これらも ふくめて loop なしの par を 自動計算。
- iPad 横向き（横長で幅700px以上）は 2列：左に ばめん、右に プログラム・やじるし・じっこう。
- クリアの★（1〜3）は `piko-prog-v1` の `best`。初めて取った★1つにつき `settings.progPts`（既定3）の共通ポイント。

### ロボモコの ブロックタウン（`program/build/`）
- 3D のブロック置き（Three.js r160.1 を `js/vendor/` に同梱、ES Modules）。core.js は使わない。まだどこからもリンクしていない。
- 世界のデータ（`js/world/world.js`）と描画（`js/render/`）を分けている。将来のロボット命令は `World` の `place`/`remove`/`batch` を使う。
- 「つくる」（手で置く）と「ロボット」（命令を並べてロボモコが建てる）の2モードで同じ世界を使う。ロボットの命令は `program/` と同じ形（`{t:'R'}`、`{t:'loop',n,body}`）＋ `put`/`break`/`wait`。
- 保存は `robomoko-build-v1`。共通ポイントはまだ出さない。詳細は `program/build/README.md`。テスト用の入口は `window.__build`。

### モコの まち（`machi/`）
- 2Dの見下ろしの まちづくり（Canvas 2D、ES Modules）。core.js を読み、⭐（`S.points`）・キャラ（`S.owned`）・着せかえ（`S.equip`・`S.looks`）を共通で使う。
- 入口は おへやの ドア（`index.html` の `.todoor`）、出口は まちの モコの おうち／「おへや」ボタン。
- まちの おみせ は まち専用のカタログ（`machi/js/data/parts.js`）。おへやの `ITEMS` には入れない。買うと `moko-town-v1` の `unlockedParts` に入り、⭐ は `S.points` から引く。
- 家にキャラを住ませると まちを歩く。詳細は `machi/README.md`。テスト用の入口は `window.__town`。

## 星（共通ポイント）
- `S.points`。さんすう・こくごの正解、ボーナス、テスト練習、プログラミングの★、ABCぼうけんの★（×`abcPts`）、ログインボーナスで増える。
- 使い道：おみせ（`price`）、ガチャ、まちの おみせ（`machi/`）。⚙️設定で各ポイント量を調整可能。

## おみせ・きせかえ
- `ITEMS` の `cat`：`char` `outfit` `hat` `acc` `wall` `floor` `furn`。
  - `price>0`：おみせで買える（`special:true` は高額のスペシャル）
  - `test:'…'`：テスト合格でもらえる（買えない）
  - `gacha:'sr'|'n'`：ガチャ限定（買えない）
  - `dream:true`：🌈 ゆめの ごほうび（⭐1000以上の高額品。おみせの ✨スペシャルの いちばん上に価格順）
  - `secret:N`：🔒 ひみつの なかま（買えない）。🏆テストの合格数（`passCount()`＝`S.tests` の `pass` の数。練習は含まない）が N 以上になると、おうちに戻ったとき `secretCheck()` が持ち物に入れて紹介する（1つずつ、きょうの もくひょう より先）。おみせでは まだのものをシルエットで表示
    - おみせ では まだの ひみつは シルエット。つぎに あえる 1つ（`nextSecret(cat)`。キャラの たな では つぎの キャラ）だけ うすく ぼかして みせ、「つぎ！」と「あと Nかい」を だす（なまえ は ？？？ の まま）（`secretCard()`・`.sil.peek`）。
- キャラ・服などの絵はオリジナル（既存の作品のキャラクターをまねしない）
- 持ち物は `S.owned`、装備は `S.equip[cat]`、部屋に置いた家具は `S.furn`。家具の位置は種類ごとに固定（`roomSVG` の描画順で重なりを決める。家具を足したら `roomSVG` にも追加）。
- キャラは体の形が共通なので、どのキャラにも服・帽子・小物が付く。
- へやを ふやす（docs/house-rooms-spec.md）：モコの おうち は 2へや（おみせ の スペシャル「おうちを ひろげる」で 3・4）、まちの いえ は しゅるいで 2〜4（core.js の `roomsOfHouse`）。おへやの うえの ボタン と かべの ドア で きりかえ。2ばんめ いこう は しゅるい（`ROOM_KINDS`）を えらんで つくる。きせかえ・おみせ・ガチャ で かべ・ゆか・かぐ を つけると **いま みている へや** に はいる（roomlink.js の `roomSetItem`）。え は `roomSVG(roomView())`。

## きょうの もくひょう
- おうちの「おへや」に表示（`goalsCard()`）。目標は core.js の `goals()`：さんすう🏆テスト2回・こくご🏆テスト2回・えいご（ABCぼうけん未クリアなら ぼうけんで★2こ、クリア後は えいご🏆テスト2回）・プログラミング1ステージクリア・ちずの へやで もんだい（ステップの れんしゅう／テスト・チャレンジ クイズ）か すごろくを1回（2026-11 ついか。`chizu.js` の `goalDone()` → `dailyAdd('chizu')`）。
- 数え方：各部屋の `finishTest`（テスト形式の練習は ⚙️設定の `pracGoal` がオンのときだけ数える。既定オフ）で `dailyOf(S).sansu++` など。プログラミングは `houseDaily()`、ABC は `house.js` の `sendStars()` が おうちのデータの `daily` を直接増やす。
- **かぎ**：イングリッシュダンジョン・おえかきは 目標を ぜんぶ達成するまで あそべない（core.js の `goalsLeft()`・`roomLocked()`・`goalGate(名前)`。おべんきょうの カードは 🔒 になり、タップで のこりの目標。へやを ちょくせつ ひらいても `goalGate` が おしらせを出して はじめない）。管理者モードは いつでも あそべる。テストでは `window.__noGate` で かぎを とばす（かぎ自体は tests 14f）。
- ごほうび：おうちに戻ったとき `goalsCheck()` が達成済み・未受け取りの目標に ⭐`goalPts`（既定10）、全部達成で さらに ⭐`goalAll`（既定50）。`daily.got`・`daily.all` で1回だけ。

## きょうの おすすめ・がんばり カレンダー（`index.html`）
- `learnLoad()`：学習記録（`LH`）を読み、この30日で10問以上・初回正答率70%未満の単元から1つを「🌟 おすすめ」に（`S.daily.rec`。決まったらその日は同じ）。今日その単元で解いた問題数（出題数）が5で ⭐`goalPts`（`daily.got.rec`）。リンクは `#start=種類` で練習が始まる。
- 連続日数は学習記録の日付から数える。3日 ⭐20／7日「がんばりの はなかんむり」／14日 ⭐50／30日「がんばりの おおきな トロフィー」（`S.streakGot` に もらった日数。1回だけ）。
- こじかの ノエル（`c_fawn`・`days:60`）は れんぞく ではなく、べんきょう した日の あわせた数（`STREAK.total`＝学習記録の 日付の かず。やすんでも へらない）が 60日で もらえる（2026-12。もと は 60日 れんぞく）。がんばり カレンダーに「あわせて ○にち」と あと なんにちか を だす。

## ガチャ
- `S.settings.gachaCost`（既定100）で1回。10% で ちょうレア（`GACHA_SR` 12種）、それ以外は ふつう（`GACHA_N` 20種）から等確率。
- 持っているものが出たら ⭐10 返却。`gachaDaily`（0＝無制限）で1日の回数制限、`gachaOn` でオン/オフ。回数は `S.gacha`（`day`,`count`,`pulls`）。

## Service Worker（`sw.js`）
- HTML/JS/CSS/JSON はネット優先（オンラインなら常に最新）→ 失敗時は自分のキャッシュ。画像・フォントはキャッシュ優先。
- 取得は `cache:'no-cache'` でブラウザの一時保存を使わない。`activate` で自分以外のキャッシュを削除。

## 管理者モード（⚙️設定）
- オンで ぜんぶ アンロック：`S.owned` を ITEMS 全部にし、元の持ち物を `S.adminBackup` に保存。`testUnlocked` は全レベル true。
- プログラミング：`program/index.html` の `unlocked()` が `moko-math-v1` の `settings.admin` を見る。まち：`town.js` の `usable`・`hasPart` が `ADMIN()` を見る（まちの保存データは変えない）。
- オンの間に もらう ごほうびは `grantItem(id)` で渡す（`adminBackup` にも入るので、オフにしても残る）。新しく ごほうびを渡すコードを書くときも `grantItem` を使う。
- オフ：`owned` を `adminBackup`＋初期の持ち物に戻し、持っていない きせかえ・かぐ・looks を外す。⭐ は変えない。

## がめんの たかさ（2026-12）
- `#app` の たかさ は `var(--app-h, 100dvh)`。core.js が みえて いる たかさ（`innerHeight`）を はかって `--app-h` に いれる（ひらいた とき・resize・pageshow・アプリに もどった とき）。けいたいの Safari で ほかの へやから もどると、`100dvh` が ふるい たかさ の まま で したの タブが ツールバーの したに かくれた ため。

## しょうでんりょく（`common/power.js`、2026-12）
- うごく がめん（まち・ABC・ダンジョン・じっけんしつ・ちきゅうぎ）は `requestAnimationFrame` を ちょくせつ くりかえさず `PW.loop(fn, opt)` を つかう。あたらしい ゲームも おなじに する。
- ふつう 1びょうに 30かい（`touch: 60`＝ゆびで さわって いる あいだ、まち・じっけんしつ）。30びょう さわらないと 6〜10かい。まちは まどが ひらいて いる とき 4かい。ちきゅうぎの ひかる くには 5かい。じっけんが うごいて いる ときは おやすみで へらさない（じかんが おそく なるため）。
- 30びょう さわらないと `<html>` に `pw-rest` が つき、おへやの ゆらゆら などが とまる（`common/style.css`。とめる ものは 名前で えらぶ。`*` に しない：とちゅうの ひょうじが とまるため）。

## さんすう：3つの かず（2026-12）
- `TYPES` に `add3`（3つの かずの たしざん）・`mix3`（たしざん・ひきざん まぜ）。もんだい は `[a,'+',b,'-',c]` の 5こ で、`ansOf`・`probHTML`・`probText` が ひだり から じゅんに けいさん。1けた の かず・こたえ は 0〜20・とちゅう も マイナス に ならない。はじめから オン（`def:true`）。テスト の じかん は `TBASE`、ごほうび は `a_dango`・`h_threestar`・`u_blocks3`／`a_pmflag`・`h_pmpin`・`f_numtile`。

## テスト ちゅう の がめん（2026-12）
- さんすう・こくご・えいご の 🏆テスト（テストれんしゅう も）を して いる あいだ は、`body.intest` で したの タブ と 🏠（`#tohub`）を かくす（さわって おうちに もどって しまう ため）。やめる ときは テスト の うえ の「やめる」→ かくにん → テスト の いちらん（`tquit`・`tquitok`）。

## ふしぎな じっけんしつ（`science/`、2026-12）
- core.js（⭐・きせかえ・音）＋ ES Modules。物理（`js/core/rigid.js`・`js/labs/magnet/physics.js`・`js/labs/electricity/circuit.js`）・器具データ・実験定義・判定（`conditions`・`discoveries`）・描画と入力（`js/ui/screen.js`）・保存（`js/core/state.js`）を分けている。研究室は `js/labs/registry.js` に足す。詳細は `science/README.md`・`docs/science-spec.md`。
- おべんきょうの カード（`index.html` の `study()`・ねんちょうは「ほかの へや」）から入る。保存 `moko-science-v1`。テスト用の入口は `window.__sci`。

## モコの きおく ゲーム（`kioku/`、2026-12）
- core.js（⭐・きせかえ・音）＋ ES Modules。もんだいづくり（`js/make.js`）・がめん（`fruit.js`・`grid.js`・`pair.js`）・保存と ⭐（`js/state.js`）を 分けている。え は `chizu/js/art.js`・`hajime/art-kids.js` の `ART`、えいごの カードは `abc/js/` の ことばと えを `import()`。詳細は `docs/memory-game-spec.md` §8。
