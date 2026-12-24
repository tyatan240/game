/* モコの キズナ：ふたりの おねがい「○○に よろこんで ほしい」（docs/kizuna-spec.md §4.2）
   who＝たのむ 子、to＝よろこばせたい あいて、t＝おねがい、ok＝かなった ときの ことば（who・to）
   need：town＝まちに ある かず（tree・flower・bench・water）、news＝よんだ しんぶん、cnt＝who が した かず（hw・trip）
   id は ほぞんに のこるので かえない・けさない。1人に 1つは さいしょから いる あいて（モコ・まちの 4にん）に する */
'use strict';
const KZ_REQS = [
  { id: 'c_moko-1', who: 'c_moko', to: 'mob_pig', t: 'ブブと しんぶんの じを かぞえて みたいな！', need: { news: 3 }, ok: ['ぜんぶ かぞえるの、たいへん だったね！', '1000こ こえたブー！ さいこうだブー！'] },
  { id: 'c_moko-2', who: 'c_moko', to: 'c_hamster', t: 'ポテに おはなばたけを みせて あげたいな', need: { town: 'flower', n: 6 }, ok: ['ポテ、めを あけて いいよ！', 'わあ……！ まいあさ おみずを あげに くるね！'] },
  { id: 'c_hamster-1', who: 'c_hamster', to: 'c_moko', t: 'きの したで、モコと おにぎりを たべたいな', need: { town: 'tree', n: 5 }, ok: ['ここなら すずしいよ。はい、はんぶん！', 'こもれびの なかで たべると、もっと おいしいね'] },
  { id: 'c_hamster-2', who: 'c_hamster', to: 'c_cat', t: 'ミルクに ひなたぼっこの ばしょを つくりたい！', need: { town: 'bench', n: 1 }, ok: ['ミルク、ここ あったかいよ！', '……さいこう。もう うごけない'] },
  { id: 'c_penguin-1', who: 'c_penguin', to: 'mob_chick', t: 'ピヨに およぐ ところを みせたいな。みずべを ひろげて！', need: { town: 'water', n: 9 }, ok: ['みてて、びゅーん！', 'すごーい！ みずの なかを とんでる！'] },
  { id: 'c_penguin-2', who: 'c_penguin', to: 'c_moko', t: 'モコに りょこうの おみやげばなしを したいな', need: { cnt: 'trip', n: 1 }, ok: ['それでね、ド・ロボーがね！', 'うんうん、それで それで？'] },
  { id: 'c_cat-1', who: 'c_cat', to: 'c_moko', t: 'モコが ひとやすみ できる ベンチが ほしいな', need: { town: 'bench', n: 1 }, ok: ['モコも、たまには すわって', '……えへへ。ありがとう、ミルク'] },
  { id: 'c_cat-2', who: 'c_cat', to: 'c_hamster', t: 'ポテと すずむ、こかげが ほしいな', need: { town: 'tree', n: 6 }, ok: ['はっぱの おと、きこえる？', 'ほんとだ！ さわさわ いってる'] },
  { id: 'mob_pig-1', who: 'mob_pig', to: 'mob_chick', t: 'ピヨと おはなを かぞえたいブー！', need: { town: 'flower', n: 8 }, ok: ['1、2、3……いっぱいだブー！', 'ワン、ツー、スリー！ えいごでも かぞえよ！'] },
  { id: 'mob_pig-2', who: 'mob_pig', to: 'c_moko', t: 'モコに けいさんの とくいな ところを みせたいブー', need: { cnt: 'hw', n: 3 }, ok: ['ぜんぶ できたブー！', 'ブブ、すごい！ こんど おしえてね'] },
  { id: 'mob_tanuki-1', who: 'mob_tanuki', to: 'mob_frog', t: 'ケロに「おはなしの もり」を つくって やりたいんだポン', need: { town: 'tree', n: 7 }, ok: ['ここが ぶたいだ！ むかーし むかし……', 'きが 7ほん。ものがたりに ぴったりケロ'] },
  { id: 'mob_tanuki-2', who: 'mob_tanuki', to: 'mob_pig', t: 'ブブに しんぶんの おもしろい はなしを して やりたいポン', need: { news: 4 }, ok: ['きょうの ニュースは……ジャジャーン！', 'もう 1かい！ もう 1かい ききたいブー！'] },
  { id: 'mob_chick-1', who: 'mob_chick', to: 'mob_pig', t: 'ブブくんに とおい ところの うたを おしえて あげたいな', need: { cnt: 'trip', n: 1 }, ok: ['りょこうで きいた うた、うたうね！', 'いい うただブー！ なんばんまで あるんだブー？'] },
  { id: 'mob_chick-2', who: 'mob_chick', to: 'c_moko', t: 'モコさんと おはなの なかで うたいたいな', need: { town: 'flower', n: 5 }, ok: ['ラララ〜！ おはなも ゆれてるね', 'すてきな コンサートだね！'] },
  { id: 'mob_frog-1', who: 'mob_frog', to: 'mob_tanuki', t: 'ポンに あめの わっかが みえる おおきな いけを みせたいケロ', need: { town: 'water', n: 10 }, ok: ['ほら、わっかが ひろがる しくみケロ', 'こりゃ いい！ ものがたりが うかんで きたポン'] },
  { id: 'mob_frog-2', who: 'mob_frog', to: 'mob_chick', t: 'ピヨに じゅんばんに とく コツを おしえたいケロ', need: { cnt: 'hw', n: 3 }, ok: ['1つずつ やれば だいじょうぶケロ', 'できた！ ケロくん、せんせい みたい！'] },
  { id: 'c_princess-1', who: 'c_princess', to: 'c_moko', t: 'モコと どろんこあそびが できる みずべが ほしいの！', need: { town: 'water', n: 8 }, ok: ['せーの、ばしゃーん！ ああ、すっきり！', 'わあ！ ロゼ、おひめさまなのに どろだらけ！'] },
  { id: 'c_princess-2', who: 'c_princess', to: 'c_lily', t: 'リリィに しんぶんの すてきな きじを おくりたいの', need: { news: 5 }, ok: ['この きじ、あなたが すきだと おもって', '……！ きりぬいて、たからものに します'] },
  { id: 'c_lily-1', who: 'c_lily', to: 'mob_chick', t: 'ピヨさんに、おはなの なまえを おしえて あげたいです', need: { town: 'flower', n: 7 }, ok: ['これは……えっと、チューリップ、です', 'チューリップ！ えいごでも おなじ なまえだよ！'] },
  { id: 'c_lily-2', who: 'c_lily', to: 'c_princess', t: 'ロゼと すわって おはなし できる ベンチが ほしいです', need: { town: 'bench', n: 2 }, ok: ['となりなら、ちいさな こえでも とどきます', 'ええ、ぜんぶ きこえるわ'] },
  { id: 'c_panda-1', who: 'c_panda', to: 'mob_pig', t: 'ブブに、きの たくさん ある ばしょで たいこを きかせたい！', need: { town: 'tree', n: 6 }, ok: ['そーっと、とん、とん、とん！', 'いい おと！ ぜんぶで 3かいだブー！'] },
  { id: 'c_panda-2', who: 'c_panda', to: 'c_koala', t: 'ユーカと おもいでの たびに でたいなあ', need: { cnt: 'trip', n: 2 }, ok: ['うう、いい たびだったねえ……', 'なくの はやいよお、パンナ'] },
  { id: 'c_koala-1', who: 'c_koala', to: 'mob_frog', t: 'ケロに、きの うえから あめぐもを みせたいなあ', need: { town: 'tree', n: 8 }, ok: ['あの くも、ゆっくり こっちに くるよお', 'あめぐもケロ！ あと 1じかんで ふるケロ！'] },
  { id: 'c_koala-2', who: 'c_koala', to: 'c_panda', t: 'パンナと ゆっくり べんきょう したいなあ', need: { cnt: 'hw', n: 3 }, ok: ['ゆっくりでも、3つ おわったねえ', 'できたね！ うれしくて なみだが……'] },
  { id: 'c_poodle-1', who: 'c_poodle', to: 'c_moko', t: 'モコに、おかしを たべる ベンチを よういしたいの', need: { town: 'bench', n: 2 }, ok: ['にんじんケーキ、めしあがれ', 'わあ、だいすきな あじ！ ありがとう！'] },
  { id: 'c_poodle-2', who: 'c_poodle', to: 'c_squirrel', t: 'クルミの すきな きを うえたいの', need: { town: 'tree', n: 6 }, ok: ['ぴったり まっすぐ うえたわよ', 'やったー！ こんどは わすれない！ ……たぶん'] },
  { id: 'c_squirrel-1', who: 'c_squirrel', to: 'mob_pig', t: 'ブブと うめた きのみを かぞえるんだ！ きを ふやして！', need: { town: 'tree', n: 5 }, ok: ['ここに 3つ、あっちに 5つ……', 'ぜんぶで 8つ！ かいて おくブー！'] },
  { id: 'c_squirrel-2', who: 'c_squirrel', to: 'c_poodle', t: 'ショコラに りょこうの おみやげばなしを したいな', need: { cnt: 'trip', n: 1 }, ok: ['それでね、えーと……なんだっけ？', 'ふふ。おもいだすまで、おちゃに しましょう'] },
  { id: 'c_mermaid-1', who: 'c_mermaid', to: 'mob_chick', t: 'ピヨと うたう うみみたいな ばしょが ほしい！ ひろーいの！', need: { town: 'water', n: 12 }, ok: ['ラララ〜！ ねえ、もう 1きょく！ もう 1きょく！', 'うん！ つぎは えいごの うた！'] },
  { id: 'c_mermaid-2', who: 'c_mermaid', to: 'c_polar', t: 'ユキに りくの ニュースを いっぱい はなしたい！', need: { news: 5 }, ok: ['それでね、それでね、すごいの！', '……うん。もっと ききたい'] },
  { id: 'c_polar-1', who: 'c_polar', to: 'mob_tanuki', t: '……ポンの はなしを、みずべで ききたい', need: { town: 'water', n: 9 }, ok: ['……（しずかに うなずいて いる）', 'むかーし むかし、こおりの くにに……だポン！'] },
  { id: 'c_polar-2', who: 'c_polar', to: 'c_mermaid', t: '……マリンと、ならんで すわりたい', need: { town: 'bench', n: 1 }, ok: ['……ここ、マリンの せき', 'えっ、いいの！？ うれしい！ ありがとう！'] },
  { id: 'c_lion-1', who: 'c_lion', to: 'mob_chick', t: 'ピヨに おれの つよい ところを みせて やる！ べんきょうだ！', need: { cnt: 'hw', n: 3 }, ok: ['ど、どうだ！ さいごまで やったぞ！', 'レオさん、かっこいい！ なかなかったね！'] },
  { id: 'c_lion-2', who: 'c_lion', to: 'c_cat', t: 'ミルクに ひるねの とくとうせきを つくって やる', need: { town: 'bench', n: 2 }, ok: ['おうさまの せきだぞ。……いっしょに ねるか？', '……もう ねてる。すー'] },
];
const KZ_REQ = Object.fromEntries(KZ_REQS.map(r => [r.id, r]));
// ほんぺんの ふたりの かんけい（キズナず。キズナトーク①を みるまで「？」）
const KZ_REL = { 'c_hamster|c_moko': 'さいしょの ともだち', 'mob_chick|mob_pig': 'べんきょう なかま', 'mob_frog|mob_tanuki': 'でこぼこ コンビ', 'c_penguin|mob_chick': 'とべない とり どうし', 'c_cat|c_hamster': 'ねこと ハムスター',
  'c_lily|c_princess': 'てがみの ともだち', 'c_koala|c_panda': 'はっぱずき どうし', 'c_poodle|c_squirrel': 'おかしやさんと ざいりょうがかり', 'c_mermaid|c_polar': 'おしゃべりと だんまり', 'c_cat|c_lion': 'つよがりと みぬく こ' };
