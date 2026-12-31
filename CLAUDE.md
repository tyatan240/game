# CLAUDE.md

小学1〜2年生向け学習アプリ「モコの おべんきょうハウス」。ビルドなしの静的サイト（HTML/CSS/JS のみ、外部ライブラリなし。例外：`program/build/` だけ Three.js を同梱）。
公開URL：`https://tyatan240.github.io/game/`（iPad の Safari で「ホーム画面に追加」して使われている）。

**まずこのファイルと `docs/` を読む。必要がなければリポジトリ全体を再調査しない。**

## ディレクトリ
```
index.html      おうち（トップ）：おへや（🎯きょうの もくひょう（ちず も）。ぜんぶ たっせいで イングリッシュダンジョン・おえかき が ひらく、ドア→まち）・おべんきょう入口・ガチャ・おみせ・きせかえ・⚙️設定
sansu/          さんすう：たし算・ひき算（3つの かず も）・九九・時計の問題＋🏆テスト
kokugo/         こくご：漢字よみかき・ことば・よみとり・かたかな・ぶんの しくみ＋🏆テスト
program/        プログラミング：ブロックでロボットを動かすパズル（ならべる・くりかえし・むしとり・いろぬり・かぎと とびら。独自コード）＋🏆テスト（3もんの ランダム パズル・じかん なし。docs/architecture.md）
program/build/  ロボモコの ブロックタウン：3Dでブロックを置く町づくり（ES Modules＋Three.js。プログラミングの部屋から入る。program/build/README.md）
machi/          モコの まち：2Dの まちづくり（ES Modules＋core.js。まちの そとに すんでいる ところ（ちずの へや）の けしき。まちの おみせ は おへやの おみせと別。machi/README.md）
eigo/           えいご：「ぼうけん（abc/）」か「べんきょう（練習＋🏆テスト・きょうの ふくしゅう）」を選ぶ部屋。ワールド3・はじめの おと の問題も。core.js ＋ abc のデータ・絵・音声を module で使う
hajime/         はじめての おべんきょう：ねんちょう むけ（かず・ひらがな・かんがえる 16しゅるい（50おん ぜんぶの ことば・ふたつの ことば「ぞうが あるく」） × ★1〜★3・テスト なしで とけば もくひょう・ゆびで たどる めいろ。よみあげ つき。2人目が ねんちょう の とき おべんきょう に でる。docs/kids-profiles-spec.md §7・§9・§11・§12）
chizu/          ちずの へや：にほん（47都道府県・めいぶつ）と せかい（くに・こっき。🌍 ちきゅうぎ で みる も）の ちずクイズ＋🏆テスト（にほん：ばしょ・めいぶつ、せかい：ばしょ・こっき・めいぶつ）（地図は Natural Earth から chizu/tools/make-maps.py で生成。おべんきょうの カードから入る。⭐・学習レポート「社会」。docs/chizu-spec.md）
science/        モコの ふしぎな じっけんしつ：じしゃく・でんき・ひかり・からくり・みず・しょくぶつ・うちゅう の 科学サンドボックス（器具を置いて動かす。磁極モデル・回路の節点解析・光線追跡・てこ/歯車/滑車/坂/振り子・浮力/溶解/状態変化・はつが/せいちょう。はじめての実験・研究ミッション・自由研究・研究ノート・器具図鑑。ES Modules＋core.js。おべんきょうの カードから入る。science/README.md・docs/science-spec.md）
kioku/          モコの きおく ゲーム：くだものの おさら・マスの きおく・ペアさがし（じどうで かわる レベル 1〜10。ES Modules＋core.js。保存は `moko-math-v1` の `kioku`。おべんきょうの カードから入る。docs/memory-game-spec.md §8）
oekaki/         モコの おえかき：かいた キャラが「おえかきの たまご」→ ペット（core.js＋pet.js。スタンプ stamps.js。docs/oekaki-spec.md）
dungeon/        モコの イングリッシュダンジョン：英語の名前の ターン制ダンジョン（ES Modules＋core.js。おべんきょうの カードから入る。dungeon/README.md）
abc/            ABCぼうけん：英語の2Dアドベンチャー（独立モジュール、ES Modules。eigo/ の「ぼうけん」から入る）
parent/         保護者向け 学習レポート（かけ算の確認 → ダッシュボード。docs/learning-report.md）
common/learning-history.js 学習履歴の記録API（IndexedDB moko-learning-history）
common/core.js  共通：保存・ポイント・アイテム定義・キャラ/部屋のSVG・音・ポップアップ
common/hanamaru.js はなまるスタンプ（パパ・ママから おてがみ・はなまるノート。index.html で使う。docs/daily-fun-spec.md）
common/pet.js   モコの ペット（たまご → そだてる。index.html で使う。docs/daily-fun-spec.md）
common/book.js  まいにち 1ページの えほん（もくひょう 1つで 1ページ・ほんだな・よみあげ。index.html で使う）
common/kizuna.js モコの キズナの しくみ（ふたりの なかよし度・プロフィールの カード・キズナトーク。データと がめんは kizuna/（chars.js・talks.js・letters.js・requests.js・myst.js・view.js・photo.js・style.css）。index.html と machi/・chizu/ で使う。docs/kizuna-spec.md）
common/shinbun.js まいにち しんぶん（きょうは なんの日＋モコ ニュース・はんこ・しんぶんの たな。きじと え は shinbun/（days.js・news.js・art.js）。docs/shinbun-spec.md）
common/power.js しょうでんりょく（うごく がめんの えがきなおしを へらす PW.loop・さわらないと おやすみ。docs/architecture.md）
common/kiduse.js さいごに つかった じかん（30ぷん いじょう あいたら おうちで「だれが あそぶ？」。ぜんぶの へやの index.html で よみこむ。docs/kids-profiles-spec.md §15）
common/kanji.js よみもの（しんぶん・てがみ・キズナ・えほん・はなまる）を 1・2年の漢字で見せる（データは ひらがなの まま。index.html と machi/・chizu/ で使う。docs/kanji-spec.md）
common/style.css 共通の見た目
sw.js           Service Worker（全部屋のオフライン用）。sansu/sw.js・program/sw.js は旧版の片付け専用
manifest.json   ホーム画面アプリ設定（1つだけ）
tests/smoke.js  自動の動作確認
docs/           詳細仕様（下記）
```

## 詳細ドキュメント
- `docs/architecture.md` … 各ゲームの構成、core.js の主な関数、星・ガチャ・きせかえの仕組み
- `docs/save-data.md` … セーブデータの形式と互換ルール
- `docs/dev-guide.md` … 実行・テスト・公開・新しいゲームの追加手順
- `abc/README.md` … ABCぼうけんの構成・学習記録・データの足し方
- `machi/README.md` … モコの まち：構成・保存・まちの おみせ・じゅうにん
- `program/build/README.md` … ブロックタウンの構成・データ・保存・フェーズ2（ロボット）への準備
- `docs/learning-report.md` … 保護者向け学習レポート：学習履歴の形式・指標の計算・保護者確認・バックアップ
- `docs/abc-world3-spec.md` … ABCぼうけん ワールド3「ことばの まち」の仕様・決定事項（実装済み）
- `docs/dungeon-spec.md` … モコのイングリッシュダンジョン（英語ローグライク）の仕様 v0.8（第1〜3回 実装済み）
- `docs/treasure-dungeon-spec.md` … モコの たからさがしダンジョン（英語ダンジョン20階クリア後のカード集め）の仕様 v0.5（第1〜3段階 実装済み）
- `docs/daily-fun-spec.md` … まいにち あそびたくなる しくみ（ペット・パパママの はなまるスタンプ・まいにち えほん）の仕様 v0.5（①ペット・②はなまるスタンプ・③えほん 実装済み）
- `docs/abc-world4-spec.md` … ABCぼうけん ワールド4「おとの しま」（フォニックス：もじの おと・つなげて よむ・なかま）の仕様 v0.2（実装済み：5エリア・クリア・えいごの へや）
- `docs/ranch-spec.md` … モコの ぼくじょう（まちで そだてた ペットが くらす・ぼくじょうの どうぶつ）の仕様 v0.2（第1〜3段階 実装済み：ぼくじょう・ペットが くらす・なかよし ハート・おへやの ペットを えらぶ・うし／ひつじ／にわとり・とれた もの（milk・wool・egg）・こうかん）
- `docs/oekaki-spec.md` … モコの おえかき（かいた えが ペットに なる・スタンプ・おおきさ）の仕様 v0.2（実装済み）
- `docs/chizu-spec.md` … ちずの へや（にほん・せかいの ちずクイズ）の仕様 v0.4（実装済み・おうち接続済み。にほん・せかいの「ちずを みる」・せかいは ちきゅうぎ でも（chizu/js/globe.js）。保存 `moko-chizu-v1`）
- `docs/chizu-learn-spec.md` … ちずの へや：せかいの くにを まなぶ（ステップ・れんしゅう・🏆テスト・ぼうけん「りょこう すごろく」（すんでいる ところ から サイコロ・ライバル ド・ロボー）・パスポート）の仕様 v0.5（実装済み：せかい ステップ0〜6・にほん ステップ1〜10（きんきから）・であう・れんしゅう・🏆テスト・パスポート・🎲 りょこう すごろく（すんでいる ところ・りょこう／ひっこし・ド・ロボー・おみやげ だな。ひっこし先の めいぶつが まちの そとの けしきに））
- `docs/house-rooms-spec.md` … おうちの へやを ふやす（いえごとの へやの かず・へやの しゅるい・きりかえ）・あたらしい なかま 10にん（ルルカナ・ルルカナダーク を ふくむ）の仕様 v0.2（第1〜3段階 実装済み：いえごとの へやの かず・きりかえ・モコの おうちを ひろげる・キッチン／おふろ／おしろ／とう の かぐ・あそびに くる なかま・あたらしい なかま 10にん）
- `docs/kids-profiles-spec.md` … こどもごとに あそぶ（プレイヤー きりかえ・`moko-profiles-v1`・2人目いこうは キーに `@id`）・がくねん（ねんちゅう〜2ねん）・ようちえん レベルの もんだい の仕様 v0.3（第1〜3段階 実装済み：2人まで・きりかえ・⚙️の こども・はなまるの だれに・学習レポートの こども タブ・はじめての おべんきょう（hajime/）・ねんちょう の もくひょう・ぜんぶの へやが こどもごと）
- `docs/science-spec.md` … モコの ふしぎな じっけんしつ（理科の科学サンドボックス）の仕様 v1.0 要約・決定事項（Phase 1A・1B・2・3・4・5 実装済み：じしゃく・でんき・ひかり・からくり・みず・しょくぶつ・うちゅう。構成・物理モデル・データの形は `science/README.md`）
- `docs/shinbun-spec.md` … モコの まいにち しんぶん（きょうは なんの日・週2回の モコ ニュース（Claude が PR → 保護者が マージ）・本棚に たまる）の仕様 v0.2（第1段階 実装済み：しくみ・12がつ・1がつの きじ・つきの たより・ニュースの ひょうじ）
- `docs/kizuna-spec.md` … モコの キズナ（キャラの プロフィール・ふたりの なかよし度・キズナトーク・むかしの はなし・大きな なぞ）の仕様 v0.7（第1〜4段階 実装済み：しくみ・ずかん・いっしょに（しゅくだい・しんぶん・ばったり・りょこう・てがみ）・ふたりの おねがい・キズナず・キズナトーク 45わ・26にんの カード・大きな なぞ「ぎんいろの ふうとう」（なぞとき ノート・ド・ロボー・そよの えはがき・ごほうび）・ふたりの しゃしん／おそろいの かざり／おもいで アルバム（こころの とも）。お話は ネタバレなので §8・§9 に）
- `docs/kanji-spec.md` … よみものの かんじ（1ねんせい＝漢字＋ふりがな・ねんちょう＝ひらがな・⚙️で切りかえ）の仕様 v1.0（実装済み）
- `docs/memory-game-spec.md` … モコの きおく ゲーム（くだものの おさら・マスの きおく・ペアさがし）の仕様 v1.0（実装済み。実装メモは §8）
- `docs/abc-kotoba-mahou-spec.md` … ABCぼうけん「ことばの まほう」＋「くみあわせ」の仕様・決定事項・実装メモ（実装済み）

## 実行・テスト
- ローカル実行：`python3 -m http.server 8000` → `http://localhost:8000/`（`file://` では部屋間のリンクが動かない）
- 自動テスト：`node tests/smoke.js`（Playwright/Chromium。全ページ表示・ポイント共通化・ガチャ・旧データ読込・ABC）。**変更したら必ず実行**
- 実機確認（マージ前）：`https://raw.githack.com/tyatan240/game/<コミットSHA>/index.html`

## 公開
`main` にマージすると GitHub Pages（main / root）が数分で反映。作業はブランチ → PR → ユーザーがマージ。

## ⚠️ 守ること（子どものデータを壊さない）
1. 保存キーを変えない：`moko-math-v1`（localStorage と IndexedDB `moko-house`/`kv` の両方）、`piko-prog-v1`、`abc-adventure-v1`、`robomoko-build-v1`（localStorage と IndexedDB `robomoko-build`/`kv`）、`moko-town-v1`（localStorage と IndexedDB `moko-town`/`kv`）、`moko-dungeon-v1`（localStorage と IndexedDB `moko-dungeon`/`kv`）、IndexedDB `moko-learning-history`（学習履歴）、IndexedDB `moko-oekaki`/`kv`/`moko-oekaki-v1`（おえかきの え。大きいので localStorage には入れない）、`moko-chizu-v1`（localStorage と IndexedDB `moko-chizu`/`kv`）、`moko-science-v1`（localStorage と IndexedDB `moko-science`/`kv`）
   - こどもごと（docs/kids-profiles-spec.md）：1人目は 上の キー の まま、2人目は キーの うしろに `@p2`。あたらしく キーを よむ・かく ときは core.js の `PKEY()` を とおす
2. データの形は追加のみ。新項目は `defState()` に初期値＋`merge()` で補う。項目名の変更・削除をしない
3. `ITEMS` の `id` を変えない・消さない（未知の id は持ち物から外れる）
4. 公開URL・リポジトリ名・Pages 設定を変えない。データを消す処理を足さない（リセットは ⚙️設定のみ）
5. 保存は必ず `save()` 経由（localStorage と IndexedDB に二重保存）
6. ページ/JS/CSS を変えたら `sw.js` の `CACHE` の数字を上げる
7. 部屋間リンクは `xxx/index.html` まで書く。どの部屋も `../index.html` でおうちに戻れるようにする
8. 画面の文字はひらがな中心（子ども向け）。漢字は保護者向けの部分だけ（よみものは ひらがなで書けば common/kanji.js が学年に合わせて漢字にする）
9. 絵は SVG/Canvas でコードに描く（絵文字や外部素材を素材にしない）

## 新しいゲームを足すとき（概要）
新フォルダに独立して作り、既存ファイルの変更は「入口リンク」「sw.js の ASSETS と CACHE」だけにする。
星を共通化する場合は `moko-math-v1` の `points` に加算するだけ（形は変えない）。詳細は `docs/dev-guide.md`。

## 未対応・メモ
- ABCぼうけん：ねんちょうは にほんごの よみあげ（かいわ・クイズ・つぎは。設定 `jaVoice`。abc/README.md）
- ABCぼうけん：おうちと接続済み（入口・「おうちへ」・★→おうちの ⭐。`abc/js/game/house.js`、⚙️設定の `abcPts`）。manifest の向きは `any`。ABC のファイルを増やしたら `sw.js` の ASSETS にも足す
- ABCぼうけん：ワールド1 は A〜Z（5エリア・クエスト11・組み合わせ11）、ワールド2「こもじの もり」は a〜z（せんせい5にん・こもじの もん）まで実装済み。ワールド3「ことばの まち」は5エリア（あいさつ・かず・いろと かたち・すきなもの・ことばの とう）まで実装済み（docs/abc-world3-spec.md）。単語・組み合わせ・クエスト・エリアはデータ追加で増やせる（`abc/README.md`）
- ABCぼうけん ワールド4「おとの しま」（フォニックス）：第3回まで 実装済み（ふなつきば・タイトルの ワールド4・おとカード・はまべ（s a t p i n）・ほらあな（c e h r m d）・たにま（g o u l f b：つなげて よむ）・むら（j z w v y x qu k：なかまさがし・おとで つくる）・とう（sh ch th）・もん・クリアで おとの ヘッドホン・えいごの へや e4read/e4end）。docs/abc-world4-spec.md・abc/README.md
- ブロックタウン（`program/build/`）：フェーズ1〜3（手で作る・ロボットに おねがい・おだい5ステージ）。プログラミングの部屋のカードから入る。おだいの ⭐ は `moko-math-v1` の points に足す
- モコの まち（`machi/`）：設計書のフェーズ1〜5（まちづくり・まちの おみせ・じゅうにん・まちレベル・とち（⭐で かう）・おねがい・家の みため／じぶんで つくる おうち／おきにいり）と おうちの なか（おへやの かぐ）、1マスずつ つくる（かべ・ゆか・ベッド）まで
- まちの パーツは `machi/js/data/parts.js`（おへやの `ITEMS` に入れない）
- 学習レポート：問題を足したら、正誤が決まったところで `LH.recordAttempt()`（各ページの `lhRec`）を呼ぶ。記録の失敗で勉強を止めない
- イングリッシュダンジョン（`dungeon/`）：第2回まで（チュートリアル・1〜20階・ボス4体・敵14（かたい敵は魔法で）・魔法15（なかま×★）・装備12・持ち物の ふくろ（ぶき・たて・よろい・たべもの・ほん/どうぐ）・魔法は ねらいを見せてから使う・5階ごとの復習テスト→学習履歴 eigo/dungeon・2語の名前の敵・英語だけのヒント（じゅうたんの色と かんばん・weak:）・20階クリアで きせかえ `a_dcape`）。dungeon/README.md
- たからさがしダンジョン（`dungeon/` の たからさがしモード）：第3段階まで（カード78まい・宝箱/床/ボス/かくし部屋/かくしボスから カード・めくる演出・アルバム・もじバッジ・かけらの カードガチャ・「しらべる」→ とびらのクイズ／えいごだけのヒント／もじあつめ→学習履歴 eigo/treasure・わな・コンプリートで きせかえ `h_treasure`）。保存は `moko-dungeon-v1` の `treasure`（docs/treasure-dungeon-spec.md）
- 管理者モード（⚙️設定）：オンで ぜんぶ アンロック（`ADMIN()`、元の持ち物は `adminBackup`）。ごほうびを渡すときは `grantItem(id)` を使う（docs/architecture.md）
- ふしぎな じっけんしつ（`science/`）：Phase 1A・1B・2・3・4（じしゃく M01・M02・ミッション3／でんき E01・E03・E04 でんじしゃく・E05 LED・E06 けんりゅうけい・E07 モーター・ミッション11／ひかり O01〜O05・ミッション4／からくり K01〜K05（てこ・はぐるま・かっしゃ・さか・ふりこ）・ミッション4／みず W01〜W05（うく・ねんどの ふね・とける・こおる・わく）・ミッション3／しょくぶつ P01〜P05（はつが・ひかり・まがる・はなと たね。⏩ はやおくり）・ミッション3／うちゅう S01〜S06（ひると よる・つきの かたち・なつと ふゆ・わくせい・つきで ジャンプ・えいせい）・ミッション8／自由研究・研究ノート・図鑑・ランク）。研究室は `science/js/labs/registry.js` に足す。学習記録は subject `rika`（実験の活動は正答率に入れない・確認問題は mode `check`）
- まいにち しんぶん：きじを 足すときは `shinbun/days.js`（'MM-DD'）。ニュースは `shinbun/news.js` に うしろに 足す（date から 3日 のる・こども むけの えらぶ きまり は docs/shinbun-spec.md §3-2）。え の ぶひん は `shinbun/art.js`。足したら sw.js の CACHE を あげる
- iPad でホーム画面アプリが別スコープになる問題があったため、アイコンは必ずトップ（`/game/`）から追加してもらう
