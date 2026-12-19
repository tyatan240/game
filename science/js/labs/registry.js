/* けんきゅうしつ の いちらん。あたらしい けんきゅうしつ は labs/○○/index.js を つくって ここ に たす だけ（きょうつう の しくみ は かえない）。 */
import magnet from './magnet/index.js';
import electricity from './electricity/index.js';

export const LABS = [
  { id: 'magnet', ready: true, mod: magnet },
  { id: 'electricity', ready: true, mod: electricity },
  { id: 'optics', ready: false, name: 'ひかり の けんきゅうしつ', short: 'ひかり', color: '#f0c020', bg: '#fff8d8', topic: 'はんしゃ・くっせつ・レンズ・いろ' },
  { id: 'mechanics', ready: false, name: 'からくり の けんきゅうしつ', short: 'からくり', color: '#8a6a4a', bg: '#f3e9de', topic: 'てこ・はぐるま・かっしゃ・まさつ' },
  { id: 'water', ready: false, name: 'みず と おんど の けんきゅうしつ', short: 'みず', color: '#3a9ad8', bg: '#e0f2ff', topic: 'うく・しずむ・とける・こおる' },
  { id: 'biology', ready: false, name: 'しょくぶつ の けんきゅうしつ', short: 'しょくぶつ', color: '#4aa860', bg: '#e6f6e6', topic: 'はつが・せいちょう・ひかり・みず' },
  { id: 'space', ready: false, name: 'うちゅう の けんきゅうしつ', short: 'うちゅう', color: '#5a5ac8', bg: '#e6e6fa', topic: 'ひる と よる・つき・きせつ' },
];
export const LAB = Object.fromEntries(LABS.filter(l => l.ready).map(l => [l.id, l.mod]));
export const labInfo = id => { const l = LABS.find(x => x.id === id); return l ? (l.ready ? l.mod : l) : null; };
export const allDiscoveries = () => LABS.filter(l => l.ready).flatMap(l => l.mod.discoveries);
export const findExp = id => { for (const l of LABS) if (l.ready) { const e = l.mod.experiments.find(x => x.id === id); if (e) return e; } return null; };
export const findMission = id => { for (const l of LABS) if (l.ready) { const e = l.mod.missions.find(x => x.id === id); if (e) return e; } return null; };
export const instrumentDef = (lab, id) => LAB[lab] && LAB[lab].instruments[id];
