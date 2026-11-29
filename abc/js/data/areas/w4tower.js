// ワールド4「おとの しま」⑤ おとの とう（sh・ch・th と さいごの おさらい）
// ちず：.くさ ,おはな :みち Tき bくさむら
export const MAP = [
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'T..............................TTTTTTTTT',
  'T.b.........................b..TTTTTTTTT',
  'T..............................TTTTTTTTT',
  'T..............................TTTTTTTTT',
  'T....,....:::::::::::::::::....TTTTTTTTT',
  'T.........:.......:.......:....TTTTTTTTT',
  'T.........:...,...:...,...:..........TTT',
  'T.........:.......:.......:..........TTT',
  ':::::::::::::::::::::::::::::::::::::TTT',
  'T.........:.......:.......:..........TTT',
  'T.........:...,...:...,...:..........TTT',
  'T.........:.......:.......:....TTTTTTTTT',
  'T....,....:.......:.......:....TTTTTTTTT',
  'T.........:::::::::::::::::....TTTTTTTTT',
  'T.b............................TTTTTTTTT',
  'T..............................TTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
  'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
];

export const entries = { west: { x: 1, y: 10, dir: 'right' } };
export const exits = [{ x: 0, y: 10, to: 'w4village', entry: 'east' }];

export const NPCS = [
  { id: 'w4Owl5', kind: 'owl', x: 18, y: 4, name: 'とうの みみずく', sounds: ['sh', 'ch', 'th'] },
  { id: 'w4Guard1', kind: 'penguin', x: 14, y: 7, name: 'ペンギンの もんばん' },
  { id: 'w4Guard2', kind: 'turtle', x: 22, y: 13, name: 'かめの もんばん' },
  { id: 'w4Guard3', kind: 'duck', x: 5, y: 12, name: 'アヒルの もんばん' },
];
export const OBJECTS = [
  // かね・もんの ひらきは ワールド3の とうと べつに おぼえる（bellKey・openKey）
  { id: 'w4TowerBody', kind: 'tower', x: 33, y: 7, w: 3, h: 5, name: 'おとの とう', bellKey: 'bell4', openKey: 'gate_w4tower', desc: [['', 'たかい とうだ。3つの かねが ついている。']] },
  { id: 'w4gate5', kind: 'lettergate', x: 31, y: 9, h: 3, name: 'おとの とうの もん', area: 'w4tower' },
];
export const SIGNS = [
  { id: 'w4TowerSign', x: 2, y: 9, label: 'sh', text: ['ここは「おとの とう」。', '2つの もじで ひとつの おとに なる なかまが いるよ（sh・ch・th）。', '3にんの もんばんに こたえて かねを ならし、さいごの おさらいを しよう！'] },
];
export const CHESTS = [];
