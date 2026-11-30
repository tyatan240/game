/* ちずの へや：JRの せんろ（すごろくの しんかんせん用。2026-11）
   えき：[ひらがなの なまえ, いど, けいど]。ちずの ざひょう は make-maps.py と おなじ けいさん（railXY）。
   せん：[しゅるい, なまえ, えき…]。S＝しんかんせん（ミニしんかんせん も）、L＝JRの ざいらいせん（とっきゅう など）。
   ほんとうの せんろの じゅんばんに えきを ならべている（えきの あいだは まっすぐ）。 */
const RAIL_ST = {
  tokyo: ['とうきょう', 35.681, 139.767], omiya: ['おおみや', 35.906, 139.624], shinyoko: ['しんよこはま', 35.507, 139.617],
  odawara: ['おだわら', 35.256, 139.155], atami: ['あたみ', 35.104, 139.078], mishima: ['みしま', 35.126, 138.911],
  shizuoka: ['しずおか', 34.972, 138.389], hamamatsu: ['はままつ', 34.704, 137.735], toyohashi: ['とよはし', 34.763, 137.382],
  nagoya: ['なごや', 35.171, 136.882], gifuhashima: ['ぎふはしま', 35.316, 136.686], maibara: ['まいばら', 35.314, 136.290],
  kyoto: ['きょうと', 34.986, 135.759], shinosaka: ['しんおおさか', 34.733, 135.500], shinkobe: ['しんこうべ', 34.707, 135.196],
  himeji: ['ひめじ', 34.827, 134.691], okayama: ['おかやま', 34.666, 133.918], fukuyama: ['ふくやま', 34.489, 133.362],
  hiroshima: ['ひろしま', 34.398, 132.475], shinyamaguchi: ['しんやまぐち', 34.093, 131.396], kokura: ['こくら', 33.887, 130.882],
  hakata: ['はかた', 33.590, 130.421], shintosu: ['しんとす', 33.392, 130.519], kurume: ['くるめ', 33.320, 130.505],
  kumamoto: ['くまもと', 32.790, 130.689], kagoshima: ['かごしまちゅうおう', 31.584, 130.541],
  takeo: ['たけおおんせん', 33.195, 130.020], nagasaki: ['ながさき', 32.752, 129.870],
  utsunomiya: ['うつのみや', 36.559, 139.898], koriyama: ['こおりやま', 37.398, 140.388], fukushima: ['ふくしま', 37.754, 140.459],
  sendai: ['せんだい', 38.260, 140.882], ichinoseki: ['いちのせき', 38.926, 141.126], morioka: ['もりおか', 39.701, 141.136],
  hachinohe: ['はちのへ', 40.509, 141.431], shinaomori: ['しんあおもり', 40.827, 140.694],
  shinhakodate: ['しんはこだてほくと', 41.905, 140.649], oshamambe: ['おしゃまんべ', 42.515, 140.378],
  higashimuroran: ['ひがしむろらん', 42.347, 140.975], tomakomai: ['とまこまい', 42.643, 141.605], sapporo: ['さっぽろ', 43.069, 141.351],
  yonezawa: ['よねざわ', 37.910, 140.127], yamagata: ['やまがた', 38.249, 140.328],
  omagari: ['おおまがり', 39.455, 140.476], akita: ['あきた', 39.717, 140.129], tazawako: ['たざわこ', 39.700, 140.720],
  takasaki: ['たかさき', 36.322, 139.012], echigoyuzawa: ['えちごゆざわ', 36.935, 138.810], nagaoka: ['ながおか', 37.448, 138.857], niigata: ['にいがた', 37.912, 139.061],
  karuizawa: ['かるいざわ', 36.343, 138.635], nagano: ['ながの', 36.643, 138.189], joetsumyoko: ['じょうえつみょうこう', 37.077, 138.248],
  toyama: ['とやま', 36.701, 137.213], kanazawa: ['かなざわ', 36.578, 136.648], komatsu: ['こまつ', 36.402, 136.445],
  fukui: ['ふくい', 36.062, 136.223], tsuruga: ['つるが', 35.645, 136.074],
  // ざいらいせん の えき
  otsu: ['おおつ', 35.003, 135.865], omiimazu: ['おうみいまづ', 35.413, 136.031], nagahama: ['ながはま', 35.378, 136.264],
  nara: ['なら', 34.681, 135.820], tennoji: ['てんのうじ', 34.646, 135.514], wakayama: ['わかやま', 34.232, 135.191],
  yokkaichi: ['よっかいち', 34.965, 136.618], tsu: ['つ', 34.734, 136.511], gifu: ['ぎふ', 35.410, 136.757],
  chiba: ['ちば', 35.613, 140.113], tsuchiura: ['つちうら', 36.078, 140.206], mito: ['みと', 36.371, 140.476],
  maebashi: ['まえばし', 36.383, 139.073], hachioji: ['はちおうじ', 35.656, 139.339], otsuki: ['おおつき', 35.610, 138.940],
  kofu: ['こうふ', 35.667, 138.569], kamisuwa: ['かみすわ', 36.044, 138.112], matsumoto: ['まつもと', 36.231, 137.964],
  nakatsugawa: ['なかつがわ', 35.497, 137.501], kisofukushima: ['きそふくしま', 35.842, 137.693],
  niimi: ['にいみ', 34.977, 133.470], yonago: ['よなご', 35.424, 133.338], matsue: ['まつえ', 35.464, 133.063],
  kurayoshi: ['くらよし', 35.464, 133.849], tottori: ['とっとり', 35.494, 134.226], chizu: ['ちづ', 35.264, 134.226],
  kojima: ['こじま', 34.471, 133.808], utazu: ['うたづ', 34.307, 133.825], takamatsu: ['たかまつ', 34.351, 134.047],
  tadotsu: ['たどつ', 34.272, 133.750], awaikeda: ['あわいけだ', 34.030, 133.810], kochi: ['こうち', 33.567, 133.544],
  imabari: ['いまばり', 34.067, 132.998], matsuyama: ['まつやま', 33.837, 132.751], tokushima: ['とくしま', 34.074, 134.551],
  saga: ['さが', 33.264, 130.297], nakatsu: ['なかつ', 33.598, 131.188], oita: ['おおいた', 33.233, 131.606],
  nobeoka: ['のべおか', 32.586, 131.664], miyazaki: ['みやざき', 31.915, 131.432], miyakonojo: ['みやこのじょう', 31.730, 131.060],
};
const RAIL_LINES = [
  ['S', 'とうかいどう しんかんせん', 'tokyo', 'shinyoko', 'odawara', 'atami', 'mishima', 'shizuoka', 'hamamatsu', 'toyohashi', 'nagoya', 'gifuhashima', 'maibara', 'kyoto', 'shinosaka'],
  ['S', 'さんよう しんかんせん', 'shinosaka', 'shinkobe', 'himeji', 'okayama', 'fukuyama', 'hiroshima', 'shinyamaguchi', 'kokura', 'hakata'],
  ['S', 'きゅうしゅう しんかんせん', 'hakata', 'shintosu', 'kurume', 'kumamoto', 'kagoshima'],
  ['S', 'にしきゅうしゅう しんかんせん', 'takeo', 'nagasaki'],
  ['S', 'とうほく しんかんせん', 'tokyo', 'omiya', 'utsunomiya', 'koriyama', 'fukushima', 'sendai', 'ichinoseki', 'morioka', 'hachinohe', 'shinaomori'],
  ['S', 'ほっかいどう しんかんせん', 'shinaomori', 'shinhakodate'],
  ['S', 'やまがた しんかんせん', 'fukushima', 'yonezawa', 'yamagata'],
  ['S', 'あきた しんかんせん', 'morioka', 'tazawako', 'omagari', 'akita'],
  ['S', 'じょうえつ しんかんせん', 'omiya', 'takasaki', 'echigoyuzawa', 'nagaoka', 'niigata'],
  ['S', 'ほくりく しんかんせん', 'takasaki', 'karuizawa', 'nagano', 'joetsumyoko', 'toyama', 'kanazawa', 'komatsu', 'fukui', 'tsuruga'],
  ['L', 'とうかいどうせん', 'maibara', 'otsu', 'kyoto'],
  ['L', 'こせいせん', 'tsuruga', 'omiimazu', 'kyoto'],
  ['L', 'ほくりくせん', 'tsuruga', 'nagahama', 'maibara'],
  ['L', 'ならせん', 'kyoto', 'nara'],
  ['L', 'やまとじせん', 'nara', 'tennoji'],
  ['L', 'おおさかかんじょうせん', 'shinosaka', 'tennoji'],
  ['L', 'はんわせん', 'tennoji', 'wakayama'],
  ['L', 'かんさいせん', 'nagoya', 'yokkaichi', 'tsu'],
  ['L', 'とうかいどうせん', 'nagoya', 'gifu'],
  ['L', 'そうぶせん', 'tokyo', 'chiba'],
  ['L', 'じょうばんせん', 'tokyo', 'tsuchiura', 'mito'],
  ['L', 'りょうもうせん', 'takasaki', 'maebashi'],
  ['L', 'ちゅうおうせん', 'tokyo', 'hachioji', 'otsuki', 'kofu', 'kamisuwa', 'matsumoto'],
  ['L', 'ちゅうおうせん', 'nagoya', 'nakatsugawa', 'kisofukushima', 'matsumoto'],
  ['L', 'しののいせん', 'matsumoto', 'nagano'],
  ['L', 'はくびせん', 'okayama', 'niimi', 'yonago', 'matsue'],
  ['L', 'さんいんせん', 'yonago', 'kurayoshi', 'tottori'],
  ['L', 'ちづきゅうこう・いんびせん', 'himeji', 'chizu', 'tottori'],
  ['L', 'せとおおはしせん', 'okayama', 'kojima', 'utazu', 'takamatsu'],
  ['L', 'どさんせん', 'utazu', 'tadotsu', 'awaikeda', 'kochi'],
  ['L', 'よさんせん', 'tadotsu', 'imabari', 'matsuyama'],
  ['L', 'こうとくせん', 'takamatsu', 'tokushima'],
  ['L', 'ながさきほんせん', 'shintosu', 'saga', 'takeo'],
  ['L', 'にっぽうほんせん', 'kokura', 'nakatsu', 'oita', 'nobeoka', 'miyazaki'],
  ['L', 'にっぽうほんせん', 'kagoshima', 'miyakonojo', 'miyazaki'],
  ['L', 'はこだてほんせん・むろらんほんせん', 'shinhakodate', 'oshamambe', 'higashimuroran', 'tomakomai', 'sapporo'],
];
// けん → その けんの おもな えき（おきなわ は てつどう なし）
const RAIL_PREF = {
  'JP-01': 'sapporo', 'JP-02': 'shinaomori', 'JP-03': 'morioka', 'JP-04': 'sendai', 'JP-05': 'akita', 'JP-06': 'yamagata', 'JP-07': 'fukushima',
  'JP-08': 'mito', 'JP-09': 'utsunomiya', 'JP-10': 'maebashi', 'JP-11': 'omiya', 'JP-12': 'chiba', 'JP-13': 'tokyo', 'JP-14': 'shinyoko',
  'JP-15': 'niigata', 'JP-16': 'toyama', 'JP-17': 'kanazawa', 'JP-18': 'fukui', 'JP-19': 'kofu', 'JP-20': 'nagano', 'JP-21': 'gifu',
  'JP-22': 'shizuoka', 'JP-23': 'nagoya', 'JP-24': 'tsu', 'JP-25': 'otsu', 'JP-26': 'kyoto', 'JP-27': 'shinosaka', 'JP-28': 'shinkobe',
  'JP-29': 'nara', 'JP-30': 'wakayama', 'JP-31': 'tottori', 'JP-32': 'matsue', 'JP-33': 'okayama', 'JP-34': 'hiroshima', 'JP-35': 'shinyamaguchi',
  'JP-36': 'tokushima', 'JP-37': 'takamatsu', 'JP-38': 'matsuyama', 'JP-39': 'kochi', 'JP-40': 'hakata', 'JP-41': 'saga', 'JP-42': 'nagasaki',
  'JP-43': 'kumamoto', 'JP-44': 'oita', 'JP-45': 'miyazaki', 'JP-46': 'kagoshima',
};
// いど・けいど → にほんの ちずの ざひょう（chizu/tools/make-maps.py の pj と おなじ）
const railXY = (lat, lon) => [(lon - 128.6) * Math.cos(36.5 * Math.PI / 180) * 62, (45.8 - lat) * 62];
// えき a → b の いちばん ちかい みち（ざいらいせん は 1.5ばい とおい と かんがえる → しんかんせんを つかう）
// かえす もの：[{ id, line: 'S'|'L', name }...]（さいしょの えき の line は null）。みつからない とき null
function railRoute(a, b) {
  if (!RAIL_ST[a] || !RAIL_ST[b]) return null;
  if (!railRoute.g) {
    const g = {};
    for (const [k, name, ...ss] of RAIL_LINES) for (let i = 1; i < ss.length; i++) {
      const p = railXY(RAIL_ST[ss[i - 1]][1], RAIL_ST[ss[i - 1]][2]), q = railXY(RAIL_ST[ss[i]][1], RAIL_ST[ss[i]][2]);
      const w = Math.hypot(q[0] - p[0], q[1] - p[1]) * (k === 'L' ? 1.5 : 1);
      (g[ss[i - 1]] = g[ss[i - 1]] || []).push([ss[i], w, k, name]); (g[ss[i]] = g[ss[i]] || []).push([ss[i - 1], w, k, name]);
    }
    railRoute.g = g;
  }
  const g = railRoute.g, dist = { [a]: 0 }, prev = {}, done = new Set();
  for (;;) {
    let u = null; for (const k in dist) if (!done.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null) return null; if (u === b) break; done.add(u);
    for (const [v, w, k, name] of g[u] || []) if (!(v in dist) || dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = [u, k, name]; }
  }
  const out = []; let c = b;
  while (c !== a) { out.unshift({ id: c, line: prev[c][1], name: prev[c][2] }); c = prev[c][0]; }
  out.unshift({ id: a, line: null, name: null });
  return out;
}
