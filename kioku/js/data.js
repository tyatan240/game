// きおく ゲームの データ（くだもの・レベルの ひょう・ペアの しゅるい）。え は ART（chizu/js/art.js・art-pref.js、hajime/art-kids.js。ART の kiwi は とりの キウイ なので、くだものは pics.js の kiwifruit）
// くだものを 足すとき：ここに 1ぎょう（id は ART の なまえ。like＝にた いろ・にた かたち。まちがいの せんたくしに さきに つかう）
export const FRUITS = [
  { id: 'apple', ja: 'りんご', en: 'apple', like: ['cherry', 'peach', 'strawberry'] },
  { id: 'banana', ja: 'バナナ', en: 'banana', like: ['remon', 'pineapple'] },
  { id: 'grape', ja: 'ぶどう', en: 'grapes', like: ['cherry', 'strawberry'] },
  { id: 'strawberry', ja: 'いちご', en: 'strawberry', like: ['apple', 'cherry', 'peach'] },
  { id: 'mikan', ja: 'みかん', en: 'orange', like: ['remon', 'peach', 'apple'] },
  { id: 'melon', ja: 'メロン', en: 'melon', like: ['watermelon', 'kiwifruit'] },
  { id: 'peach', ja: 'もも', en: 'peach', like: ['apple', 'mikan', 'strawberry'] },
  { id: 'cherry', ja: 'さくらんぼ', en: 'cherry', like: ['apple', 'strawberry', 'grape'] },
  { id: 'pineapple', ja: 'パイナップル', en: 'pineapple', like: ['banana', 'remon'] },
  { id: 'kiwifruit', ja: 'キウイ', en: 'kiwifruit', like: ['melon', 'watermelon'] },
  { id: 'watermelon', ja: 'すいか', en: 'watermelon', like: ['melon', 'kiwifruit'] },
  { id: 'remon', ja: 'レモン', en: 'lemon', like: ['mikan', 'banana'] },
];
export const FR = Object.fromEntries(FRUITS.map(f => [f.id, f]));

// ① くだものの おさら：n＝くだものの かず、sec＝みる じかん
export const FRUIT_LV = [null, [3, 5], [4, 5], [4, 5], [5, 6], [5, 6], [6, 6], [6, 6], [7, 7], [7, 7], [8, 7]].map(x => x && { n: x[0], sec: x[1] });
export const FRUIT_KINDS = [['was', 1], ['which', 1], ['gone', 2], ['count', 3], ['nth', 4], ['order', 6], ['added', 8], ['swap', 8]];
// ② マスの きおく：g＝マス（g×g）、n＝マークの かず、two＝2しゅるい、seq＝じゅんばん
export const GRID_LV = [null, { g: 2, n: 1, sec: 3 }, { g: 3, n: 2, sec: 3 }, { g: 3, n: 3, sec: 4 }, { g: 4, n: 3, sec: 4 }, { g: 4, n: 4, sec: 5 }, { g: 4, n: 4, sec: 5, two: 1 },
  { g: 5, n: 5, sec: 5 }, { g: 5, n: 5, sec: 5, two: 1 }, { g: 5, n: 5, sec: 5, seq: 1 }, { g: 6, n: 6, sec: 6, two: 1 }];
// ③ ペアさがし：ペアの かず（ちらっと みせ は Lv3 まで）
export const PAIR_LV = [0, 3, 4, 4, 6, 6, 8, 8, 8, 10, 10];
export const PEEK_LV = 3;
export const PAIR_KINDS = [
  { id: 'same', n: 'おなじ え', ex: 'おなじ くだものを さがそう' },
  { id: 'num', n: 'かず', ex: '「5」と ●が 5こ' },
  { id: 'kana', n: 'ひらがなと カタカナ', ex: '「り」と「リ」' },
  { id: 'en', n: 'えいご', ex: 'えと えいごの ことば' },
  { id: 'add', n: 'たしざん', ex: '「2＋3」と「5」', lv: 6 },
];
const HI = 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふほまみむめもやゆよらりるれろわをん', KA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフホマミムメモヤユヨラリルレロワヲン';
export const KANA = [...HI].map((h, i) => [h, KA[i]]);
