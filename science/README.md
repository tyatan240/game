# モコ の ふしぎな じっけんしつ（`science/`）

理科の **科学サンドボックス**。クイズではなく、器具を置いて・つないで・動かして、物理シミュレーションの結果から現象を観察する。
仕様：`docs/science-spec.md`（ユーザー提供の実装仕様書 v1.0 の要約と、実装時の決定事項）。

## 実装状況（Phase 1A・1B・2：じしゃく・でんき・ひかり）
| 研究室 | はじめての実験 | 研究ミッション | 自由研究 | 発見 |
|---|---|---|---|---|
| じしゃく（magnet） | M01 じしゃくに つくもの・M02 N と S | MM01 板の向こうのクリップ・MM02 さわらずに動かす・MM03 すなばから鉄だけ | ○（さてつ表示・方位磁針つき） | 6 |
| でんき（electricity） | E01 豆電球を光らせよう・E03 電気を通すもの・E04 電磁石をつくろう・E05 LEDを光らせよう・E06 検流計で調べよう・E07 モーターをまわそう | EM01 暗い部屋に明かり・EM02 スイッチで消す・EM03 片方を外しても消えない・EM04 電磁石でクリップを運ぶ・EM05 方位磁針の針を逆に・EM06 遠くのクリップを引き寄せる・EM07 LEDと豆電球の電流くらべ・EM08 光らないLEDを光らせる・EM09 電圧計で電池をはかる・EM10 扇風機を速く・EM11 モーターをゆっくり | ○（電気の流れ・さてつ表示つき。電磁石・クリップ・くぎ・方位磁針・棒磁石・LED・検流計・電圧計・モーターも置ける） | 22 |
| ひかり（optics） | O01 光と影・O02 鏡ではね返そう・O03 虫めがねで集めよう・O04 プリズムで虹・O05 光の三原色 | OM01 壁の向こうの的・OM02 的を黄色に・OM03 小さな的を明るく・OM04 ガラスで光をずらす | ○（暗い机・角度表示つき。懐中電灯・光のペン・鏡・凸レンズ・プリズム・ガラス・板・スクリーン・的） | 7 |
| からくり・みず・しょくぶつ・うちゅう | じゅんびちゅう（`labs/registry.js` の `ready:false`） | | | |

## 構成
```
science/
  index.html          core.js・learning-history.js（classic）＋ js/main.js（module）
  style.css
  js/main.js          画面の切り替え（#lab=magnet・#exp=M01・#mis=MM01・#free=magnet・#note・#zukan・#saved）・⚙️設定
  js/core/
    state.js          保存（moko-science-v1）・⭐（giveStars：キーで1回だけ）・研究者ランク・学習記録（Learn）・読み上げ・効果音
    session.js        1回の実験：観察（emit）を集め、発見をシミュレーション結果で判定して研究ノートに登録
    workspace.js      器具の配置データ（定義と配置を分離）・接続・Undo/Redo
    rigid.js          2D剛体（机の上をすべる物体）：静止/動摩擦・衝突（SAT）・ドラッグ中は kinematic・NaN 復帰
    materials.js      物質の性質（磁化率・密度・抵抗率）。研究室をまたいで共通
    draw.js           Canvas の描画ヘルパ（mm 単位で描く）・器具のサムネイル
  js/labs/
    registry.js       研究室の一覧（追加はここに1行）
    magnet/           instruments.js（器具と絵）・physics.js（磁極モデル）・index.js（シミュレーション・実験・ミッション・発見）
    electricity/      instruments.js・circuit.js（節点解析）・index.js
    optics/           instruments.js・trace.js（2D の光線追跡）・index.js
  js/ui/
    screen.js         共通の実験画面（Canvas・パレット・インスペクタ・操作・実験の流れ）
    home.js           研究所ホーム・研究室の部屋・保存した実験
    notebook.js       研究ノート・器具図鑑
    pics.js           え（SVG）：カード と はじまり の え SCENE[id]、よそう の え／わかった こと の けっか の え CHOICE[id]、あそびかた の うごく え HOW[id]、たしかめ の え CHECK[id]。え が ない id は もじ だけ で でる（新しい じっけん を 足したら ここ に え も 足す）
```
物理計算（`physics.js`・`circuit.js`・`rigid.js`）は DOM を使わない純粋なモジュールで、Node からも読み込める。描画・入力（`screen.js`）にはミッション判定や物理法則を書かない。

## 研究室モジュールの形（`labs/○○/index.js` の default export）
```js
{ id, name, short, color, bg, desk:{w,h}(m), deskStyle,
  instruments:{id:def}, palette:[id], experiments:[], missions:[], discoveries:[], conditions:{id:(sess)=>({done,text,fail})},
  createSim(sess) → { realtime, reset(), step?(dt), update?(why), setDrag?, endDrag?, onTap?, info(inst,adv), drawUnder?, drawField?, drawWires?, drawOver?, res?(id) },
  observeHTML(sess), freeTools:[{id,label}], electrical?, portWorld? }
```
- 器具定義：`{ id, labId, category, name, shape:{type:'box',w,h}|{type:'circle',r}(mm), mass(kg), mat, poles, ports:[{id,x,y}](mm), draw(ctx,inst,look), desc, principle, adv }`
- 配置：`{ instanceId, instrumentId, position:{x,y}(m), rotation(rad), parameters, state }`、接続：`{ id, type:'electrical', from:{instanceId,portId}, to }`（将来 mechanical・rotation・rope・thermal を追加できる）
- 実験：`{ id, title, question, predict:{q,c,result(sess)→選択肢の番号|null}, setup(), connections?(), locked?, palette, goal(条件id), guide, hints, explain:{kid,adv}, check:{q,c,a}, discoveryIds, rewardStars, next }`
- ミッション：`{ id, title, description, aim?, rule?, setup(), zones?, locked, palette, goal, hints, explain, rewardStars }`（`aim`・`rule` は はじまり の みじかい ことば。`goal` は クリア条件の id なので混ぜない）（クリア判定は配置ではなくシミュレーション結果）
- 発見：`{ id, title, cond(sess), result(sess)→[文], kid, adv, instruments, missions }`。`sess.obs`（シミュレーションが出した観察）だけで判定する

## 物理モデル（近似）
- **磁石**：磁極モデル（両端に ±q[A·m]、μ0/4π·q·r/(r²+ε²)^{3/2}、ε=4mm で発散防止）＋地磁気 0.03mT。磁石どうしは極ごとのクーロン型の力とトルク。鉄は誘導磁化 m=χV|B|/μ0（飽和 Ms·V）で F=m∇|B|、反作用を磁石へ返す。銅・アルミ・木などは本物の小さな磁化率で計算するので、力が摩擦に勝てず動かない（条件分岐ではない）。方位磁針はトルク m×B と減衰。砂鉄は磁場の向きを線で描く定性的な可視化。近距離では精度が落ちる（厳密な磁場解析ではない）。
- **回路**：端子ごとの節点解析（電池はノートン等価：1.5V・内部抵抗0.3Ω、導線 0.02Ω、スイッチ オン 0.01Ω、豆電球 5Ω・定格0.75W・2.5倍で切れる）。未接続の節点は gmin で 0V に固定するので開回路・独立回路・逆接続でも解ける。解けないときは「計算できない回路」と表示して止めない。短絡（電池電流 > 2.5A）は安全な演出で説明。直列・並列はつながり（導線・スイッチでまとめた節点）から判定。「もし外したら」「もし導線だったら」をもう一度解いて、ミッション・絶縁体の判定に使う。
- **電磁石（でんじしゃく）**：回路を解いて得たコイルの電流 I から、両端（鉄心の端 ±33mm）に磁極 ±q、q＝K×巻数×I（K＝0.26 A·m/(回·A)）を置き、磁石の研究室と同じ `applyMagneticForces` で鉄に力を加える。電流が a→b のとき右端が N（向きが逆なら N・S が入れかわる）。導線の長さは同じなので巻数（100／200回、器具の `params` → インスペクタで切りかえ）を変えても抵抗は 1.0 Ω。1こ・100回で約1.8cm、200回で約2.7cm、電池2こ直列で約2.4cm 先のクリップまで引き寄せる。コイル本体は指で動かすときだけ動く（重くて導線つき。軽い剛体にすると吸い付いたクリップと一緒に机を滑っていくため）。
- **LED**：回路の素子 kind `'D'`（`circuit.js`）。消えている＝1 GΩ、ついている＝逆向きの電池 Vf（1.8 V）＋内部抵抗 50 Ω として解き、「ついているのに電流が逆」「消えているのに Va−Vk＞Vf」がなくなるまで くりかえす。電池1こ（1.5 V）では光らず、2こ直列で約24 mA。60 mA をこえると切れる（`state.broken`、豆電球と同じ「あたらしく する」）。
- **モーター**：回転中の逆起電力をふくめた等価抵抗 3 Ω の素子。回転の速さは電流に比例（向きも電流の向き）、とまる（50 mA 未満）・ゆっくり（〜0.4 A）・ふつう・はやい（0.7 A 以上）の4段階。電池1こ 約0.45 A（ふつう）、2こ直列 約0.82 A（はやい）、豆電球を直列にすると ゆっくり。はねの回転は描画だけ（`motorDraw` が時間で角度を積む。保存しない）。
- **検流計・電圧計**：検流計は 0.05 Ω の直列素子、針は対数目盛（5 mA で少し・1 A でいっぱい。LED と豆電球の両方が見える）。電圧計は 10 MΩ、−5〜＋5 V の直線目盛。上級は mA・V の数字も出る。
- **むき を ぎゃく に する**：器具の定義に `flip: ['pos','neg']`（電池）・`['a','k']`（LED）があると、インスペクタに「⇄ むき を ぎゃく に する」が出る。`Workspace.flip()` がその器具につながる でんせん の端子を入れかえる（元に戻す 対応）。
- **でんき の けんきゅうしつ の うごき**：机に電磁石・クリップ・くぎ・方位磁針・棒磁石があるときだけ `sim.realtime` が true になり、毎フレーム剛体を動かす（それ以外の器具は動かない剛体として当たり判定だけ）。回路はこれまでどおり変更のときだけ解き直す（`sim.hybrid`：画面は realtime でも `update()` を呼ぶ）。電気だけの実験はこれまでと同じ（毎フレーム動かない）。
- 内部は SI 単位。器具の形は mm で書き、画面座標（px）とは分ける。動く物理は 1/480 秒の固定刻み（描画と分離）、回路は変更時だけ再計算。

## 保存（`moko-science-v1`）
localStorage と IndexedDB（DB `moko-science`、ストア `kv`）。2人目は `@p2`（core.js の `PKEY`）。形は `docs/save-data.md`。
`schema` を持つ。読み込みは `normSci()`（足りない項目は初期値）。壊れていても他の部屋のデータには触らない。

## ⭐・学習記録
- ⭐（`moko-math-v1` の `points` に足すだけ）：はじめての実験 2・新しい発見 2・ミッション初回 3・研究室の実験ぜんぶ 10・ミッションぜんぶ 10。`SCI.rewards` のキーで1回だけ。予想が外れても減らさない。
- 学習記録（`LH`、subject `rika`、topic＝研究室id）：実験・ミッション・自由研究は mode `experiment`/`mission`/`free` の「活動」1件（`isCorrect`＝最後までできたか、`params` に予想・一致（ふつうは 予想なし＝null。予想は ⚙️「くわしく」のみ）・条件変更回数・ヒント・器具・発見・開始/終了）。操作していた時間だけを `measuredMs` で渡す（30秒操作がなければ数えない）。確認問題は mode `check`（ふつうの問題として初回正答率に入る）。レポートは活動を正答率に入れない（`parent/report.js` の `isQ`・`rikaHTML`）。

## テスト
`node tests/smoke.js` の「50. ふしぎな じっけんしつ」：磁石（鉄だけ引き寄せ・N-S 引力・S-S 斥力・距離・発散しない・方位磁針）、回路（オームの法則・開回路・直列・並列・電池2個）、E01 を端子タップで完了、⭐とノートが重複しない、Undo/Redo、EM03（直列ではクリアしない・並列でクリア）、自由研究の保存と再開、localStorage/IndexedDB、学習記録、ノート・図鑑・再現、保護者レポート。テスト用の入口：`window.__sci`（`SCI`・`X`＝いまの実験画面）。

## 研究室を足すとき
1. `js/labs/○○/` に instruments・物理・index を作る（上の形）。2. `registry.js` の該当行を `ready:true, mod` にする。3. `sw.js` の ASSETS と CACHE。4. レポートの `RIKA_LAB` に名前。共通システム（screen・session・state）は原則変更しない。

## ひかり の けんきゅうしつ（optics）
- **光線追跡**（`labs/optics/trace.js`、DOM なし）：机の上の2Dで、光源から光線を出し、いちばん近い面との交点を順に求める（最大40回）。
  - 鏡：反射の法則（法線に対して入射角＝反射角、反射率 95%）。
  - 凸レンズ：薄いレンズ。中心からの高さ h を通る光は、進む向きで見た傾きが h/f だけ変わる（焦点距離 5／10 cm、インスペクタで切りかえ）。
  - ガラス・プリズム：境目でスネルの法則（全反射つき）。ガラスのブロックは n=1.5。プリズムは色で屈折率が違い（赤 1.50〜紫 1.57、見やすく強調）、白い光は入るときに6色（`BANDS`、rgb を足すと白）に分かれる。
  - 板・壁・スクリーン・的・光源の本体は光を止める（当たった位置・色・明るさを記録）。
- **光源**：懐中電灯（幅 24 mm・光線7本）と光のペン（1本）。色は しろ・あか・みどり・あお（パラメータ `color` 0〜3）。
- **観察**：かげ（同じ懐中電灯の光が板とスクリーンの両方に当たる）・はんしゃ・しょうてん（レンズを通った同じ光源の5本以上が 3 mm 以内）・にじ（分かれた色が4種類以上ずれて当たる）・くっせつ（ガラスのブロックで 3° 以上曲がる）・いろを まぜる（スクリーンは 2 mm ごと、的はまるごとで、赤・緑・青の光源の組み合わせ）。
- 計算は器具を動かしたときだけ（`realtime:false`）。机は暗い色（`deskStyle:'dark'`）、光は加算合成で描く。自由研究の「かくど」で鏡の法線と角度を表示。
