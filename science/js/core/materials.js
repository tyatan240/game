/* ざいりょう（ぶっしつ）の せいしつ。じしゃく・でんき の どちらの けんきゅうしつ でも つかう。
   ぶつりの あたいは SI たんい（だいたいの あたい。きょういく ようの きんじ）。
   chi      ：じかりつ（たいせき じかりつ。てつ は かたちに よる「みかけの じかりつ」で、ほうわ（ms）も ある）
   rho      ：みつど kg/m³
   res      ：でんき ていこうりつ Ω·m（かわいた じょうたい）
   metal    ：きんぞく か どうか（せつめい よう。けいさん には つかわない） */
export const MATERIALS = {
  iron:     { name: 'てつ',       kanji: '鉄',         chi: 80,      ms: 1.6e6, rho: 7870, res: 1.0e-7,  metal: true,  color: '#8d96a3', edge: '#5d6673' },
  copper:   { name: 'どう',       kanji: '銅',         chi: -9.6e-6, ms: 0,     rho: 8960, res: 1.7e-8,  metal: true,  color: '#d98a4e', edge: '#a65c28' },
  aluminum: { name: 'アルミニウム', kanji: 'アルミニウム', chi: 2.2e-5,  ms: 0,     rho: 2700, res: 2.8e-8,  metal: true,  color: '#cfd6de', edge: '#97a1ad' },
  wood:     { name: 'き',         kanji: '木',         chi: -8e-6,   ms: 0,     rho: 600,  res: 1e14,    metal: false, color: '#d9a866', edge: '#a87636' },
  paper:    { name: 'かみ',       kanji: '紙',         chi: -8e-6,   ms: 0,     rho: 800,  res: 1e10,    metal: false, color: '#fbfaf2', edge: '#c9c3a8' },
  plastic:  { name: 'プラスチック', kanji: 'プラスチック', chi: -9e-6,   ms: 0,     rho: 1050, res: 1e14,    metal: false, color: '#7cc6f0', edge: '#3f8fc0' },
  rubber:   { name: 'ゴム',       kanji: 'ゴム',       chi: -1e-5,   ms: 0,     rho: 1100, res: 1e13,    metal: false, color: '#f07c8c', edge: '#c04a5c' },
  graphite: { name: 'えんぴつの しん', kanji: '黒鉛',    chi: -1.6e-5, ms: 0,     rho: 2100, res: 2e-4,    metal: false, color: '#4a4a52', edge: '#26262c' },
};
export const MU0 = 4e-7 * Math.PI;
export const G = 9.8;
