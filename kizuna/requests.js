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
];
const KZ_REQ = Object.fromEntries(KZ_REQS.map(r => [r.id, r]));
// ほんぺんの ふたりの かんけい（キズナず。キズナトーク①を みるまで「？」）
const KZ_REL = { 'c_hamster|c_moko': 'さいしょの ともだち', 'mob_chick|mob_pig': 'べんきょう なかま', 'mob_frog|mob_tanuki': 'でこぼこ コンビ', 'c_penguin|mob_chick': 'とべない とり どうし', 'c_cat|c_hamster': 'ねこと ハムスター' };
