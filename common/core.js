/* モコの おべんきょうハウス ― きょうつう（ほぞん・アイテム・キャラ・おと・ポップアップ）
   ポイントや もちものは ぜんぶの へやで きょうつう。localStorage の 'moko-math-v1' に ほぞんします。 */
const r=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const $=s=>document.querySelector(s);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=r(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- もんだいの しゅるい（せっていで つかう） ---------- */
const TYPES=[
 {id:'add1', name:'1けた ＋ 1けた', ex:'3 ＋ 5', pts:1, gen:()=>[r(1,9),'+',r(1,9)]},
 {id:'add21',name:'2けた ＋ 1けた', ex:'23 ＋ 6', pts:2, gen:()=>{const a=r(10,99),b=r(1,9);return Math.random()<.5?[a,'+',b]:[b,'+',a]}},
 {id:'add22',name:'2けた ＋ 2けた', ex:'34 ＋ 28',pts:3, gen:()=>[r(10,99),'+',r(10,99)]},
 {id:'sub1', name:'1けた − 1けた', ex:'8 − 3',  pts:1, gen:()=>{const a=r(2,9);return [a,'-',r(1,a)]}},
 /* 3つの かず（2026-12）：[a,'+',b,'+',c] の 5こ。ひだり から じゅんに けいさん。こたえ は 20 まで */
 {id:'add3', name:'3つの かずの たしざん',ex:'2 ＋ 3 ＋ 4',pts:2,def:true, gen:()=>{let a,b,c;do{a=r(1,9);b=r(1,9);c=r(1,9)}while(a+b+c>20);return [a,'+',b,'+',c]}},
 {id:'mix3', name:'たしざん・ひきざん まぜ（3つ）',ex:'7 − 2 ＋ 4',pts:2,def:true, gen:()=>{for(;;){const a=r(1,9),b=r(1,9),c=r(1,9),o1=Math.random()<.5?'+':'-',o2=o1==='-'&&Math.random()<.6?'+':Math.random()<.5?'-':'+',m=o1==='+'?a+b:a-b,n=o2==='+'?m+c:m-c;if(m>=0&&n>=0&&n<=20&&(o1==='-'||o2==='-'))return [a,o1,b,o2,c]}}},
 {id:'sub21',name:'2けた − 1けた', ex:'25 − 7', pts:2, gen:()=>[r(10,99),'-',r(1,9)]},
 {id:'sub22',name:'2けた − 2けた', ex:'52 − 18',pts:3, gen:()=>{const a=r(11,99);return [a,'-',r(10,a)]}},
 /* ふえた もんだい（2026-11）。def＝さいしょから オン。とけいは [じ,'⏰',ふん,'h'(じを こたえる)|'m'(ふんを こたえる)] */
 {id:'mul1', name:'くく（2・3・4・5のだん）',ex:'3 × 4',pts:2,def:true, gen:()=>[r(2,5),'×',r(1,9)]},
 {id:'mul2', name:'くく（6・7・8・9・1のだん）',ex:'7 × 8',pts:3,def:true, gen:()=>[[1,6,7,8,9][r(0,4)],'×',r(1,9)]},
 {id:'clock1',name:'とけい（なんじ・なんじはん）',ex:'3じはん',pts:1,def:true, gen:()=>{const h=r(1,12),half=Math.random()<.5;return [h,'⏰',half?30:0,half?'m':'h']}},
 {id:'clock2',name:'とけい（なんじ なんぷん）',ex:'4じ25ふん',pts:2,def:true, gen:()=>[r(1,12),'⏰',Math.random()<.7?r(0,11)*5:r(0,59),'m']},
];
// こたえ（たしざん・ひきざん・かけざん・とけい）
const ansOf=p=>p.length===5?(o=>o(o(p[0],p[1],p[2]),p[3],p[4]))((x,op,y)=>op==='+'?x+y:x-y):p[1]==='+'?p[0]+p[2]:p[1]==='-'?p[0]-p[2]:p[1]==='×'?p[0]*p[2]:p[3]==='h'?p[0]:p[2];
// とけいの え（なんじ なんぷん）
function clockSVG(h,m,size=150){
 const a=d=>(d-90)*Math.PI/180,hd=((h%12)+m/60)*30,md=m*6,hx=50+Math.cos(a(hd))*24,hy=50+Math.sin(a(hd))*24,mx=50+Math.cos(a(md))*36,my=50+Math.sin(a(md))*36;
 let s=`<svg viewBox="0 0 100 100" width="${size}" height="${size}" class="clock"><circle cx="50" cy="50" r="47" fill="#fff" stroke="#ff8fb1" stroke-width="4"/>`;
 for(let i=0;i<60;i++){const r1=i%5?42:39,x1=50+Math.cos(a(i*6))*r1,y1=50+Math.sin(a(i*6))*r1,x2=50+Math.cos(a(i*6))*44,y2=50+Math.sin(a(i*6))*44;s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#c9b4b4" stroke-width="${i%5?.8:1.8}"/>`}
 for(let n=1;n<=12;n++)s+=`<text x="${(50+Math.cos(a(n*30))*32).toFixed(1)}" y="${(50+Math.sin(a(n*30))*32+3.6).toFixed(1)}" font-size="10" font-weight="800" text-anchor="middle" fill="#5a4646">${n}</text>`;
 return s+`<line x1="50" y1="50" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#5a4646" stroke-width="4.5" stroke-linecap="round"/><line x1="50" y1="50" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#4a8fe0" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="3.5" fill="#ff8fb1"/></svg>`}
// もんだいの ひょうじ（にゅうりょく ちゅうの こたえ つき）
function probHTML(p,input){
 const box=`<span class="ans">${input||'&nbsp;'}</span>`;
 if(p[1]==='⏰')return `<div class="clockq">${clockSVG(p[0],p[2])}<div>${p[3]==='h'?`${box} じ`:`${p[0]} じ ${box} ふん`}</div></div>`;
 const OP={'+':'＋','-':'−','×':'×'};
 if(p.length===5)return `${p[0]} ${OP[p[1]]} ${p[2]} ${OP[p[3]]} ${p[4]} = ${box}`; // 3つの かず
 return `${p[0]} ${OP[p[1]]} ${p[2]} = ${box}`}
const probText=p=>p.length===5?`${p[0]} ${{'+':'＋','-':'−'}[p[1]]} ${p[2]} ${{'+':'＋','-':'−'}[p[3]]} ${p[4]} = ?`:p[1]==='⏰'?`とけい ${p[0]}じ${p[2]}ふん（${p[3]==='h'?'なんじ':'なんぷん'}）`:`${p[0]} ${{'+':'＋','-':'−','×':'×'}[p[1]]} ${p[2]} = ?`;
const TYPE=Object.fromEntries(TYPES.map(t=>[t.id,t]));
const KTYPES=[
 {id:'k1yomi',name:'かん字よみ 1ねん',ex:'山 → やま',pts:1},
 {id:'k1kaki',name:'かん字かき 1ねん',ex:'やま → 山',pts:2},
 {id:'k2yomi',name:'かん字よみ 2ねん',ex:'会う → あう',pts:2},
 {id:'k2kaki',name:'かん字かき 2ねん',ex:'あう → 会う',pts:3},
 {id:'kotoba',name:'ことば・ぶん',ex:'はんたいことば・は を へ',pts:2},
 {id:'yomi',name:'よみとり',ex:'おはなしを よんで こたえる',pts:3},
 {id:'kata',name:'かたかな',ex:'ばなな → バナナ',pts:1},
 {id:'bun',name:'ぶんの しくみ',ex:'だれが？ どうする？',pts:2},
];
const KTYPE=Object.fromEntries(KTYPES.map(t=>[t.id,t]));
// えいご（ABCぼうけんで おぼえた もじ・ことばを つかう）
const ETYPES=[
 {id:'ealisten',name:'もじを きいて えらぶ',ex:'「ビー」→ B',pts:1,need:'letters'},
 {id:'eaname',name:'もじの よみかた',ex:'H → エイチ',pts:1,need:'letters'},
 {id:'ewlisten',name:'ことばを きいて えらぶ',ex:'「apple」→ りんごの え',pts:2,need:'words'},
 {id:'ewpic',name:'えを みて えいご',ex:'りんごの え → APPLE',pts:2,need:'words'},
 // ワールド3「ことばの まち」・はじめの おと（ABCぼうけんで おぼえた ものから でる）
 {id:'e3talk',name:'あいさつ・きもち',ex:'「おはよう」→ Good morning',pts:2,need:'w3talk'},
 {id:'e3count',name:'かず・いろ・かたち',ex:'ふうせん 3こ → three',pts:2,need:'w3count'},
 {id:'e3sent',name:'えいごの ぶん',ex:'「わたしは ねむい」→ I\'m sleepy.',pts:3,need:'w3sent'},
 {id:'ephon',name:'はじめの おと',ex:'apple の はじめの おと → a',pts:2,need:'phon'},
 // ワールド4「おとの しま」（ABCぼうけんで おぼえた もじの おとから でる）
 {id:'e4read',name:'つなげて よむ',ex:'c・a・t → ねこの え',pts:3,need:'w4read'},
 {id:'e4end',name:'おわりの おと',ex:'dog の おわりの おと → g',pts:2,need:'w4read'},
];
const ETYPE=Object.fromEntries(ETYPES.map(t=>[t.id,t]));

/* ---------- アイテム ---------- */
const ITEMS=[
 {id:'o_none',cat:'outfit',name:'なし',price:0},
 {id:'o_pink',cat:'outfit',name:'ピンクのワンピース',price:20},
 {id:'o_over',cat:'outfit',name:'あおいオーバーオール',price:25},
 {id:'o_rain',cat:'outfit',name:'きいろのレインコート',price:30},
 {id:'o_princess',cat:'outfit',name:'おひめさまドレス',price:80},
 {id:'h_none',cat:'hat',name:'なし',price:0},
 {id:'h_ribbon',cat:'hat',name:'リボン',price:10},
 {id:'h_beret',cat:'hat',name:'ベレーぼう',price:20},
 {id:'h_flower',cat:'hat',name:'はなかんむり',price:25},
 {id:'h_crown',cat:'hat',name:'おうかん',price:60},
 {id:'a_none',cat:'acc',name:'なし',price:0},
 {id:'a_balloon',cat:'acc',name:'ふうせん',price:15},
 {id:'a_bag',cat:'acc',name:'ポシェット',price:20},
 {id:'a_wand',cat:'acc',name:'ほしのステッキ',price:40},
 {id:'w_cream',cat:'wall',name:'クリームのかべ',price:0},
 {id:'w_dots',cat:'wall',name:'みずたまのかべ',price:30},
 {id:'w_stripe',cat:'wall',name:'そらいろストライプ',price:30},
 {id:'w_night',cat:'wall',name:'ほしぞらのかべ',price:50},
 {id:'f_wood',cat:'floor',name:'きのゆか',price:0},
 {id:'f_mint',cat:'floor',name:'ミントのじゅうたん',price:25},
 {id:'f_tile',cat:'floor',name:'ピンクのタイル',price:25},
 {id:'u_rug',cat:'furn',name:'ふわふわラグ',price:20,box:'80 222 205 58'},
 {id:'u_plant',cat:'furn',name:'うえきばち',price:15,box:'300 172 62 104'},
 {id:'u_poster',cat:'furn',name:'ほしのポスター',price:15,box:'140 20 78 88'},
 {id:'u_lamp',cat:'furn',name:'ランプ',price:20,box:'250 128 84 142'},
 {id:'u_bear',cat:'furn',name:'くまのぬいぐるみ',price:30,box:'34 234 52 64'},
 {id:'u_shelf',cat:'furn',name:'ほんだな',price:35,box:'228 2 112 108'},
 {id:'u_bed',cat:'furn',name:'ベッド',price:40,box:'0 164 130 100'},
 /* ✨ スペシャル（こうがく） */
 {id:'c_moko',cat:'char',name:'うさぎの モコ',price:0},
 {id:'c_hamster',cat:'char',name:'ハムスターの ポテ',price:400,special:true},
 {id:'c_penguin',cat:'char',name:'ペンギンの ペペ',price:500,special:true},
 {id:'c_cat',cat:'char',name:'スコティッシュフォールドの ミルク',price:800,special:true},
 {id:'o_kimono',cat:'outfit',name:'ふりそで',price:180,special:true},
 {id:'o_magical',cat:'outfit',name:'まほうしょうじょの ドレス',price:250,special:true},
 {id:'h_bigbow',cat:'hat',name:'おおきな リボン',price:120,special:true},
 {id:'h_unicorn',cat:'hat',name:'ユニコーンの つの',price:200,special:true},
 {id:'a_wings',cat:'acc',name:'てんしの はね',price:220,special:true},
 {id:'a_fairy',cat:'acc',name:'ようせいの はね',price:280,special:true},
 {id:'w_candy',cat:'wall',name:'おかしの かべ',price:150,special:true},
 {id:'w_space',cat:'wall',name:'うちゅうの かべ',price:200,special:true},
 {id:'f_flower',cat:'floor',name:'おはなばたけの ゆか',price:160,special:true},
 {id:'u_chandelier',cat:'furn',name:'シャンデリア',price:250,special:true,box:'138 0 84 78'},
 {id:'u_canopy',cat:'furn',name:'てんがいつき ベッド',price:350,special:true,box:'0 108 134 156'},
 /* テスト ごうかくで もらえる アイテム */
 {id:'a_icecream',cat:'acc',name:'アイスクリーム',test:'add1-1'},
 {id:'h_tiara',cat:'hat',name:'ティアラ',test:'add1-2'},
 {id:'h_treasure',cat:'hat',name:'たからさがしの かんむり',reward:'treasure'},
 {id:'a_dcape',cat:'acc',name:'ダンジョンの マント',reward:'dungeon'},
 {id:'a_postbag',cat:'acc',name:'ゆうびんやさんの かばん',reward:'kizuna'}, // モコの キズナ「ぎんいろの ふうとう」を といた きねん
 {id:'a_kioku',cat:'acc',name:'ものしり メガネ',reward:'kioku'}, // きおく ゲーム（kioku/）の 3つ ぜんぶ レベル10
 {id:'h_press',cat:'hat',name:'きしゃの ぼうし',reward:'shinbun'},{id:'a_paper',cat:'acc',name:'モコ しんぶん',reward:'shinbun'},{id:'u_newsrack',cat:'furn',name:'しんぶんの ラック',reward:'shinbun',box:'62 196 64 86'}, // まいにち しんぶん の はんこ 10・30・100こ の きねん（おみせには ならばない。docs/shinbun-spec.md） // イングリッシュダンジョン 20かい クリアの きねん（おみせには ならばない） // たからさがしの カード 78まい コンプリートの きねん（おみせには ならばない）
 {id:'u_trophy',cat:'furn',name:'きんのトロフィー',test:'add1-3',box:'230 252 50 50'},
 {id:'a_bouquet',cat:'acc',name:'はなたば',test:'add21-1'},
 {id:'o_sailor',cat:'outfit',name:'セーラーふく',test:'add21-2'},
 {id:'w_rainbow',cat:'wall',name:'にじのかべ',test:'add21-3'},
 {id:'u_fish',cat:'furn',name:'きんぎょばち',test:'add22-1',box:'278 256 46 46'},
 {id:'h_witch',cat:'hat',name:'まじょのぼうし',test:'add22-2'},
 {id:'o_stardress',cat:'outfit',name:'ほしぞらドレス',test:'add22-3'},
 {id:'a_umbrella',cat:'acc',name:'かさ',test:'sub1-1'},
 {id:'h_chef',cat:'hat',name:'コックぼうし',test:'sub1-2'},
 {id:'f_cloud',cat:'floor',name:'くものゆか',test:'sub1-3'},
 {id:'u_piano',cat:'furn',name:'おもちゃのピアノ',test:'sub21-1',box:'82 262 64 40'},
 {id:'o_apron',cat:'outfit',name:'エプロン',test:'sub21-2'},
 {id:'u_garland',cat:'furn',name:'ガーランド',test:'sub21-3',box:'122 0 116 40'},
 {id:'a_heart',cat:'acc',name:'ハートのステッキ',test:'sub22-1'},
 {id:'h_halo',cat:'hat',name:'てんしのわっか',test:'sub22-2'},
 {id:'o_rainbow',cat:'outfit',name:'にじいろドレス',test:'sub22-3'},
 /* くく・とけい の テスト */
 {id:'a_abacus',cat:'acc',name:'そろばん',test:'mul1-1'},
 // 3つの かず の テスト の ごほうび（2026-12）
 {id:'a_dango',cat:'acc',name:'さんしょく だんご',test:'add3-1'},
 {id:'h_threestar',cat:'hat',name:'みつぼしの かみかざり',test:'add3-2'},
 {id:'u_blocks3',cat:'furn',name:'すうじの つみき',test:'add3-3',box:'282 170 78 104'},
 {id:'a_pmflag',cat:'acc',name:'たす ひく の はた',test:'mix3-1'},
 {id:'h_pmpin',cat:'hat',name:'たす ひく の ヘアピン',test:'mix3-2'},
 {id:'f_numtile',cat:'floor',name:'すうじ タイルの ゆか',test:'mix3-3'},
 {id:'h_hachimaki',cat:'hat',name:'がんばる はちまき',test:'mul1-2'},
 {id:'u_kukuchart',cat:'furn',name:'くくの ひょう',test:'mul1-3',box:'222 112 70 58'},
 {id:'a_medal',cat:'acc',name:'きんの メダル',test:'mul2-1'},
 {id:'o_kukushirt',cat:'outfit',name:'くくの Tシャツ',test:'mul2-2'},
 {id:'w_numbers',cat:'wall',name:'すうじの かべ',test:'mul2-3'},
 {id:'a_compass',cat:'acc',name:'たんけんの コンパス',test:'jplace-1'},
 {id:'h_mappin',cat:'hat',name:'ちずピンの かみかざり',test:'jplace-2'},
 {id:'u_jpmap',cat:'furn',name:'にほんちずの ポスター',test:'jplace-3',box:'242 20 82 70'},
 {id:'a_ekiben',cat:'acc',name:'えきべん',test:'jgoods-1'},
 {id:'o_happi',cat:'outfit',name:'おまつりの はっぴ',test:'jgoods-2'},
 {id:'w_meibutsu',cat:'wall',name:'めいぶつの かべ',test:'jgoods-3'},
 {id:'a_passport',cat:'acc',name:'パスポート',test:'wplace-1'},
 {id:'h_pilot',cat:'hat',name:'パイロットの ぼうし',test:'wplace-2'},
 {id:'w_worldmap',cat:'wall',name:'せかいちずの かべ',test:'wplace-3'},
 {id:'a_handflag',cat:'acc',name:'はたふり',test:'wflag-1'},
 {id:'u_flagline',cat:'furn',name:'はたの ガーランド',test:'wflag-2',box:'0 0 360 44'},
 {id:'o_flagcape',cat:'outfit',name:'はたの マント',test:'wflag-3'},
 {id:'a_suitcase',cat:'acc',name:'りょこうかばん',test:'wgoods-1'},
 {id:'o_travel',cat:'outfit',name:'りょこうの シャツ',test:'wgoods-2'},
 {id:'f_worldtile',cat:'floor',name:'せかいの タイル',test:'wgoods-3'},
 {id:'a_wrench',cat:'acc',name:'ロボの スパナ',test:'prog-1'},
 {id:'h_antenna',cat:'hat',name:'ピコの アンテナ',test:'prog-2'},
 {id:'o_robosuit',cat:'outfit',name:'ロボット スーツ',test:'prog-3'},
 {id:'a_watch',cat:'acc',name:'うでどけい',test:'clock1-1'},
 {id:'h_sunclip',cat:'hat',name:'おひさまの かみかざり',test:'clock1-2'},
 {id:'u_alarm',cat:'furn',name:'めざましどけい',test:'clock1-3',box:'296 228 58 70'},
 {id:'a_hourglass',cat:'acc',name:'すなどけい',test:'clock2-1'},
 {id:'o_vest',cat:'outfit',name:'ちょうネクタイの ベスト',test:'clock2-2'},
 {id:'f_clockrug',cat:'floor',name:'とけいの じゅうたん',test:'clock2-3'},

 /* 🎰 ガチャ げんてい（sr＝ちょうレア／n＝ふつう）。おみせでは かえない */
 {id:'c_princess',cat:'char',name:'おひめさまの ロゼ',gacha:'sr'},
 {id:'c_unicorn',cat:'char',name:'ユニコーンの ゆめ',gacha:'sr'},
 {id:'c_panda',cat:'char',name:'パンダの パンナ',gacha:'sr'},
 {id:'o_royal',cat:'outfit',name:'ローズの プリンセスドレス',gacha:'sr'},
 {id:'h_jewel',cat:'hat',name:'ほうせきの ティアラ',gacha:'sr'},
 {id:'a_kitten',cat:'acc',name:'こねこを だっこ',gacha:'sr'},
 {id:'w_castle',cat:'wall',name:'おしろの かべ',gacha:'sr'},
 {id:'f_royal',cat:'floor',name:'おしろの ゆか',gacha:'sr'},
 {id:'u_castle',cat:'furn',name:'おしろ',gacha:'sr',box:'230 84 132 134'},
 {id:'u_carriage',cat:'furn',name:'かぼちゃの ばしゃ',gacha:'sr',box:'0 192 106 104'},
 {id:'u_musicbox',cat:'furn',name:'メリーゴーランドの オルゴール',gacha:'sr',box:'142 226 58 76'},
 {id:'u_unipl',cat:'furn',name:'ユニコーンの ぬいぐるみ',gacha:'sr',box:'192 234 50 68'},
 {id:'o_tshirt',cat:'outfit',name:'しましまの Tシャツ',gacha:'n'},
 {id:'o_pajama',cat:'outfit',name:'ほしの パジャマ',gacha:'n'},
 {id:'o_cardigan',cat:'outfit',name:'きいろの カーディガン',gacha:'n'},
 {id:'h_cap',cat:'hat',name:'あかい キャップ',gacha:'n'},
 {id:'h_straw',cat:'hat',name:'むぎわらぼうし',gacha:'n'},
 {id:'h_knit',cat:'hat',name:'ニットぼう',gacha:'n'},
 {id:'h_catear',cat:'hat',name:'ねこみみ カチューシャ',gacha:'n'},
 {id:'a_lollipop',cat:'acc',name:'ぐるぐる キャンディ',gacha:'n'},
 {id:'a_book',cat:'acc',name:'えほん',gacha:'n'},
 {id:'a_letter',cat:'acc',name:'おてがみ',gacha:'n'},
 {id:'w_heart',cat:'wall',name:'ハートの かべ',gacha:'n'},
 {id:'w_check',cat:'wall',name:'チェックの かべ',gacha:'n'},
 {id:'w_leaf',cat:'wall',name:'はっぱの かべ',gacha:'n'},
 {id:'f_blue',cat:'floor',name:'あおい じゅうたん',gacha:'n'},
 {id:'f_stripe',cat:'floor',name:'しましまの ゆか',gacha:'n'},
 {id:'u_cushion',cat:'furn',name:'ハートの クッション',gacha:'n',box:'0 260 46 42'},
 {id:'u_clock',cat:'furn',name:'かべどけい',gacha:'n',box:'118 44 36 36'},
 {id:'u_cactus',cat:'furn',name:'サボテン',gacha:'n',box:'120 160 36 58'},
 {id:'u_cake',cat:'furn',name:'いちごの ケーキ',gacha:'n',box:'318 254 44 48'},
 {id:'u_flowerbox',cat:'furn',name:'まどべの おはな',gacha:'n',box:'22 96 102 40'},

 /* 📖 こくご テスト ごうかくで もらえる アイテム */
 {id:'a_pencil',cat:'acc',name:'おおきな えんぴつ',test:'k1yomi-1'},
 {id:'h_sakura',cat:'hat',name:'さくらの かみかざり',test:'k1yomi-2'},
 {id:'u_globe',cat:'furn',name:'ちきゅうぎ',test:'k1yomi-3',box:'216 156 44 62'},
 {id:'a_brush',cat:'acc',name:'ふで',test:'k1kaki-1'},
 {id:'o_hakama',cat:'outfit',name:'はかま',test:'k1kaki-2'},
 {id:'w_washi',cat:'wall',name:'わしの かべ',test:'k1kaki-3'},
 {id:'a_fan',cat:'acc',name:'さくらの せんす',test:'k2yomi-1'},
 {id:'h_grad',cat:'hat',name:'はかせぼう',test:'k2yomi-2'},
 {id:'u_lantern',cat:'furn',name:'ちょうちん',test:'k2yomi-3',box:'326 0 34 72'},
 {id:'a_scroll',cat:'acc',name:'まきもの',test:'k2kaki-1'},
 {id:'o_yukata',cat:'outfit',name:'ゆかた',test:'k2kaki-2'},
 {id:'f_tatami',cat:'floor',name:'たたみ',test:'k2kaki-3'},
 {id:'a_mic',cat:'acc',name:'マイク',test:'kotoba-1'},
 {id:'h_headphone',cat:'hat',name:'ヘッドホン',test:'kotoba-2'},
 {id:'w_board',cat:'wall',name:'こくばんの かべ',test:'kotoba-3'},
 {id:'a_glasses',cat:'acc',name:'まるめがね',test:'yomi-1'},
 {id:'o_sweater',cat:'outfit',name:'ほんの セーター',test:'yomi-2'},
 {id:'u_books',cat:'furn',name:'ほんの やま',test:'yomi-3',box:'148 248 48 54'},
 /* 📅 れんぞくで もらえる（streak＝れんぞく にちすう。かえない）*/
 {id:'h_gambaricrown',cat:'hat',name:'がんばりの はなかんむり',streak:7},
 {id:'h_kidhat',cat:'hat',name:'ねんちょうさんの きいろい ぼうし',kids:true}, // はじめての おべんきょう の シール ぜんぶ（hajime/）
 {id:'u_bigtrophy',cat:'furn',name:'がんばりの おおきな トロフィー',streak:30,box:'240 168 64 112'},
 {id:'a_crayon',cat:'acc',name:'クレヨン',test:'kata-1'},
 {id:'o_parka',cat:'outfit',name:'きいろの パーカー',test:'kata-2'},
 {id:'u_easel',cat:'furn',name:'えを かく イーゼル',test:'kata-3',box:'14 160 70 104'},
 {id:'a_notebook',cat:'acc',name:'ノート',test:'bun-1'},
 {id:'h_pencilclip',cat:'hat',name:'えんぴつの かみかざり',test:'bun-2'},
 {id:'w_letters',cat:'wall',name:'ひらがなの かべ',test:'bun-3'},
 /* 🔤 えいご テスト ごうかくで もらえる アイテム */
 {id:'a_abcballoon',cat:'acc',name:'ABCの ふうせん',test:'ealisten-1'},
 {id:'h_abccap',cat:'hat',name:'ABCの キャップ',test:'ealisten-2'},
 {id:'u_abcblocks',cat:'furn',name:'ABCの つみき',test:'ealisten-3',box:'226 196 56 60'},
 {id:'a_dict',cat:'acc',name:'えいごの じしょ',test:'eaname-1'},
 {id:'o_abcshirt',cat:'outfit',name:'ABCの Tシャツ',test:'eaname-2'},
 {id:'w_abc',cat:'wall',name:'アルファベットの かべ',test:'eaname-3'},
 {id:'a_teacup',cat:'acc',name:'ティーカップ',test:'ewlisten-1'},
 {id:'h_tophat',cat:'hat',name:'シルクハット',test:'ewlisten-2'},
 {id:'u_tower',cat:'furn',name:'とけいとうの もけい',test:'ewlisten-3',box:'122 136 40 84'},
 {id:'a_cookie',cat:'acc',name:'クッキー',test:'ewpic-1'},
 {id:'o_tartan',cat:'outfit',name:'チェックの ワンピース',test:'ewpic-2'},
 {id:'f_abcrug',cat:'floor',name:'ABCの じゅうたん',test:'ewpic-3'},
 // ワールド3・はじめの おと の テストの ごほうび
 {id:'a_hellobubble',cat:'acc',name:'Hi!の ふきだし',test:'e3talk-1'},
 {id:'h_smilepin',cat:'hat',name:'にこにこ ピン',test:'e3talk-2'},
 {id:'o_hellotee',cat:'outfit',name:'Hello の Tシャツ',test:'e3talk-3'},
 {id:'a_paintbrush',cat:'acc',name:'にじいろの ふで',test:'e3count-1'},
 {id:'h_shapeband',cat:'hat',name:'かたちの カチューシャ',test:'e3count-2'},
 {id:'f_shapesrug',cat:'floor',name:'かたちの じゅうたん',test:'e3count-3'},
 {id:'a_wordcards',cat:'acc',name:'ことばカード',test:'e3sent-1'},
 {id:'o_abcdress',cat:'outfit',name:'ABCの ドレス',test:'e3sent-2'},
 {id:'w_wordsky',cat:'wall',name:'えいごの そらの かべ',test:'e3sent-3'},
 {id:'a_handbell',cat:'acc',name:'ハンドベル',test:'ephon-1'},
 {id:'h_headphones',cat:'hat',name:'ヘッドホン',test:'ephon-2'},
 {id:'w_soundwave',cat:'wall',name:'おとの かべ',test:'ephon-3'},
 {id:'a_cvcbook',cat:'acc',name:'よめる えほん',test:'e4read-1'},
 {id:'h_letterband',cat:'hat',name:'cat の カチューシャ',test:'e4read-2'},
 {id:'u_wordtiles',cat:'furn',name:'ことばの タイル',test:'e4read-3',box:'214 196 84 60'},
 /* まちの ぼくじょうで とれた もの（milk・wool・egg）と こうかん（reward:'ranch'。おみせには ならばない。docs/ranch-spec.md） */
 {id:'u_milk',cat:'furn',name:'ミルクの びん',reward:'ranch',box:'186 226 40 70'},
 {id:'u_sheepcush',cat:'furn',name:'ひつじの クッション',reward:'ranch',box:'252 250 76 52'},
 {id:'u_egglamp',cat:'furn',name:'たまごの ランプ',reward:'ranch',box:'52 0 48 82'},
 {id:'a_echoshell',cat:'acc',name:'こだまの かいがら',test:'e4end-1'},
 {id:'h_soundbow',cat:'hat',name:'おとの リボン',test:'e4end-2'},
 {id:'w_phonicswall',cat:'wall',name:'よめる ことばの かべ',test:'e4end-3'},

 /* 🌈 ゆめの ごほうび（⭐1000 いじょう。dream:true。おみせの ✨スペシャルの いちばん うえ） */
 {id:'o_heartdress',cat:'outfit',name:'きらきら ハートの へんしんドレス',price:1000,dream:true},
 {id:'h_heartbow',cat:'hat',name:'へんしん ハートの リボン',price:1000,dream:true},
 {id:'w_dream',cat:'wall',name:'ゆめかわ くもの かべ',price:1000,dream:true},
 {id:'f_dream',cat:'floor',name:'ゆめかわ ハートの ゆか',price:1000,dream:true},
 {id:'a_compact',cat:'acc',name:'へんしん コンパクト',price:1100,dream:true},
 {id:'c_sheep',cat:'char',name:'ゆめひつじの ふわり',price:1200,dream:true},
 {id:'o_moondress',cat:'outfit',name:'おつきさまの へんしんドレス',price:1300,dream:true},
 {id:'a_dreamrod',cat:'acc',name:'ゆめの まほうの ロッド',price:1500,dream:true},
 {id:'c_poodle',cat:'char',name:'トイプードルの ショコラ',price:1500,dream:true},
 {id:'u_sweets',cat:'furn',name:'おかしの おうち',price:2000,dream:true,box:'244 150 116 116'},
 // へやを ふやす（docs/house-rooms-spec.md §3）：キッチン・おふろ・おしろ・とう の かぐ。castle:true は おしろに だれかが すむと おみせに でる。kindGift:true は その しゅるいの へやを つくると もらえる
 {id:'u_fridge',cat:'furn',name:'れいぞうこ',price:80,box:'290 106 70 166'},
 {id:'u_kitchen',cat:'furn',name:'キッチン',price:120,box:'0 136 140 132'},
 {id:'u_table',cat:'furn',name:'テーブルと いす',price:60,box:'228 222 110 78'},
 {id:'u_bathtub',cat:'furn',name:'バスタブ',price:120,box:'0 180 148 118'},
 {id:'u_sink',cat:'furn',name:'せんめんだい',price:70,box:'264 54 88 212'},
 {id:'u_duck',cat:'furn',name:'あひるさん',price:30,box:'146 262 52 38'},
 {id:'u_telescope',cat:'furn',name:'ぼうえんきょう',price:150,box:'244 130 116 144'},
 {id:'u_starwin',cat:'furn',name:'ほしの まど',price:100,box:'250 16 92 92'},
 {id:'u_throne',cat:'furn',name:'おうざ',price:300,castle:true,box:'120 34 120 236'},
 {id:'u_pillar',cat:'furn',name:'おしろの はしら',price:200,castle:true,box:'0 0 360 266'},
 {id:'w_tile',cat:'wall',name:'タイルの かべ',price:40,kindGift:true},
 {id:'w_milky',cat:'wall',name:'あまのがわの かべ',price:80,kindGift:true},
 {id:'w_stone',cat:'wall',name:'いしの かべ',price:150,castle:true,kindGift:true},
 {id:'f_bathtile',cat:'floor',name:'みずいろ タイルの ゆか',price:40,kindGift:true},
 {id:'f_redcarpet',cat:'floor',name:'あかい じゅうたんの ゆか',price:150,castle:true,kindGift:true},
 {id:'c_lily',cat:'char',name:'ゆめの おひめさま リリィ',price:3000,dream:true},

 /* 🔒 ひみつの なかま（テストの ごうかく かいすう secret かいで あえる。かえない） */
 {id:'o_idol',cat:'outfit',name:'アイドルの ステージドレス',secret:5},
 {id:'c_starfox',cat:'char',name:'ほしぎつねの ルル',secret:10},
 {id:'h_startiara',cat:'hat',name:'ひみつの ほしの ティアラ',secret:20},
 {id:'c_angelbear',cat:'char',name:'てんしの こぐま ハニー',secret:30},
 // あたらしい なかま 10にん（docs/house-rooms-spec.md §2）。after＝その キャラを もっていると、unlock＝ほかの へやの がんばり（UNLOCKS）、streak＝がんばり カレンダー
 {id:'c_squirrel',cat:'char',name:'りすの クルミ',price:1800,dream:true},
 {id:'c_mermaid',cat:'char',name:'にんぎょの マリン',price:4000,dream:true},
 {id:'c_polar',cat:'char',name:'しろくまの ユキ',gacha:'sr'},
 {id:'c_koala',cat:'char',name:'コアラの ユーカ',secret:50},
 {id:'c_lulucana',cat:'char',name:'ひかりの まほうつかい ルルカナ',secret:60},
 {id:'c_lulucanadark',cat:'char',name:'かげの まほうつかい ルルカナダーク',secret:70,after:'c_lulucana'},
 {id:'c_lion',cat:'char',name:'らいおんの おうじ レオ',secret:80},
 {id:'c_fawn',cat:'char',name:'こじかの ノエル',days:60}, // days＝べんきょう した ひ の あわせた かず（れんぞく で なくて いい。2026-12）
 {id:'c_owl',cat:'char',name:'ふくろうの はかせ ホーホ',unlock:'chizuPass'},
 {id:'c_dragon',cat:'char',name:'ドラゴンの こども ドララ',unlock:'treasure50'},
 {id:'o_queen',cat:'outfit',name:'ゆめの じょおうさまドレス',secret:40},
];
const ITEM=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const GACHA_SR=ITEMS.filter(i=>i.gacha==='sr'),GACHA_N=ITEMS.filter(i=>i.gacha==='n');
const CATS=[['special','✨スペシャル'],['char','🐾キャラ'],['outfit','ふく'],['hat','ぼうし'],['acc','こもの'],['wall','かべ'],['floor','ゆか'],['furn','かぐ']];

/* ---------- じょうたいと ほぞん ---------- */
/* ---------- きょうの もくひょう ---------- */
// まいにち リセット。テスト（🏆。⚙️で オンなら テスト形式の れんしゅうも）を おわると かぞえる
function newDaily(day){return{day,sansu:0,kokugo:0,eigo:0,abc:0,prog:0,chizu:0,got:{},all:false}}
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
function dailyOf(st){if(!st.daily||st.daily.day!==todayStr())st.daily=newDaily(todayStr());return st.daily}
function dailyAdd(k,n=1){const d=dailyOf(S);d[k]=(d[k]||0)+n;save()}
// ABCぼうけんを クリアしたか（してなければ えいごの もくひょうは「ぼうけんを すすめる」）
function abcCleared(){try{const a=JSON.parse(localStorage.getItem(PKEY('abc-adventure-v1'))||'null')||{};return (a.clears||0)>0||!!(a.flags&&a.flags.alphabetClear)}catch(e){return false}}
// がくねん（こどもごと。docs/kids-profiles-spec.md）：ねんちょう は「はじめての おべんきょう」（hajime/）
const GRADE=()=>{const m=PME();return m&&PGRADE[m.grade]?m.grade:'g1'};
const KIDS_TOPIC={kcount:'かずを かぞえる',kmore:'どっちが おおい',kadd:'あわせて いくつ・のこりは いくつ',kshape:'かたち',kclock:'なんじ',kseq:'かずの じゅんばん',kten:'10の まとまり',ksize:'おおきさ くらべ',khira:'ひらがな 1もじ',kword:'えと ことば',kfirst:'はじめの おと・おわりの おと',kcollect:'ことば あつめ',kshiri:'しりとり',ktwo:'ふたつの ことば（〇〇が ＿＿）',kmem:'きおく',kpat:'パターン'};
function goals(){
 if(GRADE()==='nencho')return [
  {id:'kazu',key:'sansu',need:1,text:'かず（ちえ も OK）の もんだいを 1かい',href:'hajime/index.html#kazu',icon:'🔢'},
  {id:'hira',key:'kokugo',need:1,text:'ひらがなの もんだいを 1かい',href:'hajime/index.html#hira',icon:'あ'},
  // えいご：ABCぼうけん を クリア する までは ぼうけん の ★1こ（2026-12：テストは ぼうけん で おぼえた もじ が ないと できない）
  abcCleared()?{id:'eigo',key:'eigo',need:1,text:'えいごの 🏆テストを 1かい',href:'eigo/index.html#tests',icon:'🔤'}
   :{id:'eigo',key:'abc',need:1,text:'ABCぼうけんを すすめる（★を 1こ）',href:'abc/index.html',icon:'🗺️'}];
 return [
  {id:'sansu',key:'sansu',need:2,text:`さんすうの 🏆テスト${S.settings.pracGoal?'（れんしゅうも OK）':''}を 2かい`,href:'sansu/index.html#tests',icon:'✏️'},
  {id:'kokugo',key:'kokugo',need:2,text:`こくごの 🏆テスト${S.settings.pracGoal?'（れんしゅうも OK）':''}を 2かい`,href:'kokugo/index.html#tests',icon:'📖'},
  abcCleared()?{id:'eigo',key:'eigo',need:2,text:`えいごの 🏆テスト${S.settings.pracGoal?'（れんしゅうも OK）':''}を 2かい`,href:'eigo/index.html#tests',icon:'🔤'}
   :{id:'eigo',key:'abc',need:2,text:'ABCぼうけんを すすめる（★を 2こ）',href:'abc/index.html',icon:'🗺️'},
  {id:'prog',key:'prog',need:1,text:'プログラミングの ステージを 1かい クリア',href:'program/index.html',icon:'🤖'},
  {id:'chizu',key:'chizu',need:1,text:'ちずの へやで もんだい（ステップ・クイズ）か すごろくを 1かい',href:'chizu/index.html',icon:'🗾'},
 ]} // 2人目：まだ ひらけない へや の もくひょう は ださない
// のこりの もくひょう。イングリッシュダンジョン・おえかきは ぜんぶ おわったら あそべる（管理者モードは いつでも）
const goalsLeft=()=>{const d=dailyOf(S);return goals().filter(g=>(d[g.key]||0)<g.need)};
const roomLocked=()=>!window.__noGate&&!ADMIN()&&goalsLeft().length>0;
// へやの いりぐち（ちょくせつ ひらいた とき）：まだなら おしらせを だして true（へやの なかから よぶ。../ で おうちへ）
function goalGate(name){
 if(!roomLocked())return false;
 const el=document.createElement('div');el.id='goalGate';
 el.style.cssText='position:fixed;inset:0;z-index:9999;background:#fff4f8;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;font-family:"M PLUS Rounded 1c",system-ui,sans-serif;color:#5a4646';
 el.innerHTML=`<div style="background:#fff;border-radius:24px;padding:20px;max-width:380px;width:100%;text-align:center;box-shadow:0 4px 0 #f0c8d6">
  <div style="font-size:40px">🔒</div><h3 style="margin:6px 0;color:#d0628e">${name}は<br>きょうの もくひょうを ぜんぶ できたら あそべるよ</h3>
  <div style="text-align:left;margin:10px 0;line-height:2">${goalsLeft().map(g=>`<a href="../${g.href}" style="display:block;text-decoration:none;color:#3a5a7a;font-weight:800;background:#f2f8ff;border-radius:12px;padding:4px 10px;margin:4px 0">${g.icon} ${g.text}</a>`).join('')}</div>
  <a href="../index.html" style="display:block;text-decoration:none;background:#ff8fb1;color:#fff;font-weight:800;border-radius:18px;padding:12px;box-shadow:0 4px 0 #e0688f">← おうちへ</a></div>`;
 document.body.appendChild(el);return true}

 // キャラごとに おぼえる きせかえ（S.looks[キャラid]={outfit,hat,acc}）
const LOOK=['outfit','hat','acc'];
const lookOf=eq=>Object.fromEntries(LOOK.map(k=>[k,eq[k]]));
// アイテムを みに つける（キャラを かえると、まえの キャラの ふくを おぼえて、あたらしい キャラの ふくに きがえる）
function equipItem(id){
 const it=ITEM[id];if(!it||it.cat==='furn')return;
 if(it.cat==='char'){
  S.looks[S.equip.char]=lookOf(S.equip);
  const l=S.looks[id];S.equip.char=id;
  if(l) for(const k of LOOK) if(l[k]&&S.owned.includes(l[k])) S.equip[k]=l[k];
  S.looks[id]=lookOf(S.equip);
 }else{S.equip[it.cat]=id;if(LOOK.includes(it.cat))S.looks[S.equip.char]=lookOf(S.equip)}}
function defState(){return{v:1,t:0,points:0,
 owned:['c_moko','o_none','h_none','a_none','w_cream','f_wood'],
 equip:{char:'c_moko',outfit:'o_none',hat:'h_none',acc:'a_none',wall:'w_cream',floor:'f_wood'},
 furn:[],
 settings:{types:Object.fromEntries(TYPES.map(t=>[t.id,{on:t.def||t.id.startsWith('add'),pts:t.pts}])),
  ktypes:Object.fromEntries(KTYPES.map(t=>[t.id,{on:true,pts:t.pts}])),
  etypes:Object.fromEntries(ETYPES.map(t=>[t.id,{on:true,pts:t.pts}])),
  perRound:5,perfect:3,daily:5,sound:true,testScale:1,practiceMul:2,practiceBonus:5,retestPts:10,progPts:3,gachaOn:true,pracGoal:false,gachaCost:100,gachaDaily:0,abcPts:10,goalPts:10,goalAll:50,admin:false,kidsVoice:true,kiokuSpeed:1,kiokuDaily:30,kanji:'auto'},
 lastDay:'',stats:{q:0,ok:0},kstats:{q:0,ok:0},estats:{q:0,ok:0},tests:{},trep:{},daily:newDaily(''),gacha:{day:'',count:0,pulls:0},looks:{},hw:{},streakGot:[],adminBackup:null,notes:defNotes(),pet:defPet(),book:defBook(),shinbun:defShinbun(),baseRoom:null,roomOwner:null,baseRooms:[],baseRoomMax:2,roomAt:0,kids:{stk:{},maze:0,mz:{}},kizuna:defKizuna(),kioku:defKioku(),kseen:{}}}
// きおく ゲーム（docs/memory-game-spec.md）：lv＝いまの レベル、best＝いちばん たかい レベル、plays＝あそんだ かいすう、run＝つづいた せいかい（＋）・まちがい（−）、kinds＝ペアの しゅるい、day＝その日に もらった ⭐
function defKioku(){return{fruit:{lv:1,best:1,plays:0,run:0},grid:{lv:1,best:1,plays:0,run:0},pair:{lv:1,best:1,plays:0,run:0,kinds:['same']},day:{d:'',pts:0}}}
// まいにちの えほん：story＝いま よんでいる はなしの ばんごう、open＝ひらいた ページの かず、last＝さいごに ページが ひらいた日、seen＝よんだ ページ、rewarded＝⭐を もらった はなし
// ---------- へやを ふやす（docs/house-rooms-spec.md）----------
// へやの しゅるい（2ばんめ から えらぶ）。wall・floor は はじめの かべ・ゆか（もっていなければ クリーム・きの ゆか）
// rec＝もようがえ で さきに でる かぐ
const ROOM_KINDS={main:{n:'いま',i:'🛋️',rec:[]},bed:{n:'しんしつ',i:'🛏️',wall:'w_night',floor:'f_mint',rec:['u_bed','u_canopy','u_lamp','u_bear','u_starwin']},play:{n:'あそびべや',i:'🧸',wall:'w_dots',floor:'f_stripe',rec:['u_piano','u_abcblocks','u_musicbox','u_garland','u_unipl']},
 kitchen:{n:'キッチン',i:'🍳',wall:'w_tile',floor:'f_tile',rec:['u_fridge','u_kitchen','u_table','u_cake']},bath:{n:'おふろ',i:'🛁',wall:'w_tile',floor:'f_bathtile',rec:['u_bathtub','u_sink','u_duck','u_plant']},
 hall:{n:'ひろま',i:'👑',wall:'w_stone',floor:'f_redcarpet',castle:1,rec:['u_throne','u_pillar','u_chandelier','u_castle']},tower:{n:'とうの へや',i:'🔭',wall:'w_milky',floor:'f_cloud',castle:1,rec:['u_telescope','u_starwin','u_globe','u_lantern']}};
// まちの いえの へやの かず（おしろ 4・レンガ／2かいだて 3・ほか 2。じぶんで つくる おうち は おおきさ。1マスずつ つくる いえ は 1）
const HOUSE_ROOMS={house_basic:2,house_wood:2,house_mushroom:2,house_cake:2,house_brick:3,house_tall:3,house_castle:4};
function roomsOfHouse(o){if(!o)return 1;if(o.type==='house_custom'){const z=Array.isArray(o.size)?o.size:[2,2];return z[0]>=4?4:z[0]*z[1]>=6?3:2}return HOUSE_ROOMS[o.type]||1}
// へやの データ（2ばんめ いこう）を ととのえる：{kind, wall, floor, furn, guests}（しらない id は はずす）。null は まだ つくっていない へや
function roomClean(r){if(!r||typeof r!=='object')return null;const id=x=>typeof x==='string'&&ITEM[x];
 return{kind:ROOM_KINDS[r.kind]?r.kind:'bed',wall:id(r.wall)?r.wall:'w_cream',floor:id(r.floor)?r.floor:'f_wood',furn:Array.isArray(r.furn)?r.furn.filter(id):[],guests:Array.isArray(r.guests)?r.guests.filter(id).slice(0,2):[]}}
// その しゅるいの はじめの かべ・ゆか（kindGift の もの）は もっていなくても もらえる
function roomGifts(kind){const k=ROOM_KINDS[kind]||{};return [k.wall,k.floor].filter(id=>id&&ITEM[id]&&ITEM[id].kindGift)}
function roomNew(kind,own){const k=ROOM_KINDS[kind]||ROOM_KINDS.bed,o=x=>x&&own(x);return{kind:ROOM_KINDS[kind]?kind:'bed',wall:o(k.wall)?k.wall:'w_cream',floor:o(k.floor)?k.floor:'f_wood',furn:[],guests:[]}}
function defBook(){return{story:0,open:0,last:'',seen:{},rewarded:[]}}
// モコの キズナ（docs/kizuna-spec.md §11）：p＝ふたりの なかよし度（id を ならべて '|'）、open＝ひらいた プロフィールの カード、cnt＝なにを なんかい したか、
// talks＝みた キズナトーク、letters＝てがみ [{id,from,to,day,w:[ことばの ばんごう],ans:'へんじを よんだ 日'}]、reqs＝かなえた おねがい {id:時刻}、last＝さいごに えらんだ ふたり、now＝いっしょに しゅくだい中、news＝しんぶんを いっしょに よんだ 日、init＝おなじ いえの ふたりを ともだちから はじめた
function defKizuna(){return{p:{},open:{},cnt:{},talks:{},last:null,now:null,news:'',init:false,letters:[],reqs:{},myst:0,pics:{},wear:{},tkt:{t:0,day:'',n:0}}}
function defShinbun(){return{start:'',read:{},news:{},quiz:{},star:{},qstar:{},got:[]}}
// モコの ペット：eggs＝あたためちゅうの たまご、pets＝そだてた ペット、stock＝まだ あげていない ごはん、day＝その日に もらった ごはんの かず
// home＝おへやに いる ペット（null＝いちばん あたらしい ペット）、love＝なかよし ハート { ペットid:{n,d} }（ぼくじょう。docs/ranch-spec.md）
function defPet(){return{eggs:[],pets:[],stock:0,day:{d:'',earned:0},lastSeen:'',started:false,home:null,love:{},goods:{milk:0,wool:0,egg:0},got:{},ranchEgg:false,out:null}}
// はなまるスタンプ（パパ・ママから）：senders＝おくる ひと（さいだい4にん）、list＝おくった スタンプ
function defNotes(){return{senders:[{id:'papa',name:'パパ',color:'#4a8fe0'},{id:'mama',name:'ママ',color:'#ff6b9a'}],list:[]}}
function merge(d){
 const s=defState(); if(!d||typeof d!=='object') return s;
 if(typeof d.points==='number') s.points=d.points;
 s.t=d.t||0; s.lastDay=d.lastDay||'';
 if(Array.isArray(d.owned)) s.owned=[...new Set([...s.owned,...d.owned.filter(i=>ITEM[i])])];
 if(d.equip) for(const k in s.equip) if(d.equip[k]&&ITEM[d.equip[k]]) s.equip[k]=d.equip[k];
 if(Array.isArray(d.furn)) s.furn=d.furn.filter(i=>ITEM[i]);
 const ds=d.settings||{};
 for(const k of ['perRound','perfect','daily','practiceMul','practiceBonus','retestPts','testScale','progPts','gachaCost','gachaDaily','abcPts','goalPts','goalAll','kiokuSpeed','kiokuDaily']) if(typeof ds[k]==='number') s.settings[k]=ds[k];
 if(['auto','kana','ruby','plain'].includes(ds.kanji)) s.settings.kanji=ds.kanji; // よみものの かんじ（docs/kanji-spec.md）
 if(typeof ds.sound==='boolean') s.settings.sound=ds.sound;
 if(typeof ds.gachaOn==='boolean') s.settings.gachaOn=ds.gachaOn;
 if(typeof ds.pracGoal==='boolean') s.settings.pracGoal=ds.pracGoal;
 if(typeof ds.admin==='boolean') s.settings.admin=ds.admin;
 if(Array.isArray(d.adminBackup)) s.adminBackup=d.adminBackup.filter(i=>ITEM[i]);
 if(s.settings.admin){if(!s.adminBackup)s.adminBackup=[...s.owned];s.owned=[...new Set([...s.owned,...ITEMS.map(i=>i.id)])]} // かんりしゃモード：ぜんぶ もっている（もとの もちものは adminBackup）
 if(d.gacha&&typeof d.gacha==='object') Object.assign(s.gacha,d.gacha);
 for(const g of ['types','ktypes','etypes']) if(ds[g]) for(const id in s.settings[g]) if(ds[g][id]) Object.assign(s.settings[g][id],ds[g][id]);
 if(d.stats) Object.assign(s.stats,d.stats);
 if(d.kstats) Object.assign(s.kstats,d.kstats);
 if(d.kseen&&typeof d.kseen==='object') for(const k in d.kseen) if(Array.isArray(d.kseen[k])) s.kseen[k]=d.kseen[k].filter(x=>typeof x==='string');
 if(d.estats) Object.assign(s.estats,d.estats);
 if(d.daily&&typeof d.daily==='object') s.daily={...s.daily,...d.daily,got:{...(d.daily.got||{})}};
 if(d.tests&&typeof d.tests==='object') s.tests=d.tests;
 if(d.trep&&typeof d.trep==='object') for(const k in d.trep) if(Array.isArray(d.trep[k])) s.trep[k]=d.trep[k].filter(x=>typeof x==='number');
 if(d.baseRoom&&typeof d.baseRoom==='object'&&typeof d.baseRoom.wall==='string')s.baseRoom={wall:ITEM[d.baseRoom.wall]?d.baseRoom.wall:'w_cream',floor:ITEM[d.baseRoom.floor]?d.baseRoom.floor:'f_wood',furn:Array.isArray(d.baseRoom.furn)?d.baseRoom.furn.filter(i=>ITEM[i]):[]}; // いえの ない キャラの おへや（roomlink.js）
 if(typeof d.roomOwner==='string')s.roomOwner=d.roomOwner;
 if(Array.isArray(d.baseRooms))s.baseRooms=d.baseRooms.map(roomClean); // モコの おうちの 2ばんめ いこうの へや（docs/house-rooms-spec.md）
 if(typeof d.baseRoomMax==='number')s.baseRoomMax=Math.max(2,Math.min(4,d.baseRoomMax|0));
 if(d.kids&&typeof d.kids==='object'){if(d.kids.stk&&typeof d.kids.stk==='object')s.kids.stk={...d.kids.stk};if(typeof d.kids.maze==='number')s.kids.maze=d.kids.maze;if(d.kids.mz&&typeof d.kids.mz==='object')s.kids.mz={...d.kids.mz}} // はじめての おべんきょう（hajime/）の シール・めいろ
 if(d.kioku&&typeof d.kioku==='object'){const K=d.kioku,Q=s.kioku;for(const k in K)if(!(k in Q))Q[k]=K[k];for(const g of ['fruit','grid','pair']){const o=K[g];if(!o||typeof o!=='object')continue;Object.assign(Q[g],o);const n=(v,a,b,z)=>typeof v==='number'&&v>=a?Math.min(b,Math.floor(v)):z;Q[g].lv=n(o.lv,1,10,1);Q[g].best=Math.max(Q[g].lv,n(o.best,1,10,1));Q[g].plays=n(o.plays,0,1e9,0);Q[g].run=typeof o.run==='number'?o.run:0}if(!Array.isArray(Q.pair.kinds))Q.pair.kinds=['same'];if(K.day&&typeof K.day==='object')Q.day={d:String(K.day.d||''),pts:+K.day.pts||0}} // きおく ゲーム
 if(typeof d.roomAt==='number')s.roomAt=Math.max(0,Math.min(3,d.roomAt|0));
 if(Array.isArray(d.streakGot)) s.streakGot=d.streakGot.filter(n=>typeof n==='number');
 if(d.shinbun&&typeof d.shinbun==='object'){const B=d.shinbun,Q=s.shinbun;if(typeof B.start==='string')Q.start=B.start;for(const k of ['read','news','quiz','star','qstar'])if(B[k]&&typeof B[k]==='object'&&!Array.isArray(B[k]))Q[k]=B[k];if(Array.isArray(B.got))Q.got=B.got}
 if(d.kizuna&&typeof d.kizuna==='object'){const K=d.kizuna,Q=s.kizuna,ob=x=>x&&typeof x==='object'&&!Array.isArray(x);for(const k in K)if(!(k in Q))Q[k]=K[k]; // しらない こうもく（あたらしい ばん）も のこす
  if(ob(K.p))for(const k in K.p)if(ob(K.p[k])&&typeof K.p[k].n==='number')Q.p[k]={...K.p[k],c:{...(K.p[k].c||{})}};
  for(const k of ['open','cnt','talks'])if(ob(K[k]))for(const i in K[k])if(ob(K[k][i]))Q[k][i]=K[k][i];
  if(Array.isArray(K.last)&&K.last.length===2)Q.last=K.last;if(ob(K.now))Q.now=K.now;if(typeof K.news==='string')Q.news=K.news;Q.init=!!K.init;Q.myst=typeof K.myst==='number'?K.myst:0;Q.letters=Array.isArray(K.letters)?K.letters.filter(x=>ob(x)&&Array.isArray(x.w)):[];Q.reqs=ob(K.reqs)?{...K.reqs}:{};
  Q.pics={};if(ob(K.pics))for(const k in K.pics)if(ob(K.pics[k])&&typeof K.pics[k].pin==='string'&&ob(K.pics[k].eq))Q.pics[k]=K.pics[k];Q.wear={};if(ob(K.wear))for(const c in K.wear)if(typeof K.wear[c]==='string')Q.wear[c]=K.wear[c];
  Q.tkt={t:0,day:'',n:0};if(ob(K.tkt)){if(typeof K.tkt.t==='number')Q.tkt.t=K.tkt.t;if(typeof K.tkt.day==='string')Q.tkt.day=K.tkt.day;if(typeof K.tkt.n==='number')Q.tkt.n=K.tkt.n}}
 if(d.book&&typeof d.book==='object'){const B=d.book,Q=s.book;for(const k of ['story','open'])if(typeof B[k]==='number')Q[k]=B[k];if(typeof B.last==='string')Q.last=B.last;if(B.seen&&typeof B.seen==='object')Q.seen=B.seen;if(Array.isArray(B.rewarded))Q.rewarded=B.rewarded}
 if(d.pet&&typeof d.pet==='object'){const P=d.pet,Q=s.pet;
  if(Array.isArray(P.eggs))Q.eggs=P.eggs.filter(e=>e&&typeof e.kind==='string');
  if(Array.isArray(P.pets))Q.pets=P.pets.filter(x=>x&&typeof x.kind==='string');
  if(typeof P.stock==='number')Q.stock=P.stock;if(P.day&&typeof P.day==='object')Q.day={d:String(P.day.d||''),earned:+P.day.earned||0};
  if(typeof P.lastSeen==='string')Q.lastSeen=P.lastSeen;Q.started=!!P.started;
  if(typeof P.home==='string')Q.home=P.home;if(Array.isArray(P.out))Q.out=P.out.filter(x=>typeof x==='string');if(P.goods&&typeof P.goods==='object')for(const k of ['milk','wool','egg'])if(typeof P.goods[k]==='number')Q.goods[k]=P.goods[k];if(P.got&&typeof P.got==='object')for(const k in P.got)Q.got[k]=String(P.got[k]);if(P.ranchEgg)Q.ranchEgg=true;if(P.love&&typeof P.love==='object')for(const k in P.love){const v=P.love[k];if(v&&typeof v.n==='number')Q.love[k]={n:v.n,d:String(v.d||'')}}}
 if(d.notes&&typeof d.notes==='object'){
  if(Array.isArray(d.notes.senders)&&d.notes.senders.length) s.notes.senders=d.notes.senders.filter(x=>x&&typeof x.id==='string').slice(0,4).map(x=>({id:x.id,name:String(x.name||'').slice(0,8)||'おうちのひと',color:typeof x.color==='string'?x.color:'#4a8fe0'}));
  if(Array.isArray(d.notes.list)) s.notes.list=d.notes.list.filter(n=>n&&typeof n.stamp==='string'&&typeof n.day==='string')}
 if(d.hw&&typeof d.hw==='object') for(const k in d.hw) if(typeof d.hw[k]==='number') s.hw[k]=d.hw[k];
 if(d.looks&&typeof d.looks==='object') for(const c in d.looks){const l=d.looks[c];if(!ITEM[c]||!l||typeof l!=='object')continue;
  s.looks[c]={};for(const k of LOOK) if(l[k]&&ITEM[l[k]]) s.looks[c][k]=l[k]}
 return s}
/* かんりしゃモード（おうちのひと よう）：オンの あいだ ぜんぶ アンロック。
   オンに した ときの もちものを adminBackup に のこし、オフで もどす（オンの あいだに もらった ごほうびは grantItem で adminBackup にも いれる） */
const ADMIN=()=>!!(S&&S.settings&&S.settings.admin);
function grantItem(id){const it=ITEM[id];if(!it)return;
 if(!S.owned.includes(id))S.owned.push(id);if(it.cat==='furn'&&!S.furn.includes(id))S.furn.push(id);
 if(S.settings.admin&&S.adminBackup&&!S.adminBackup.includes(id))S.adminBackup.push(id)}
function adminSet(on){
 if(on===ADMIN())return;
 if(on){S.adminBackup=[...S.owned];S.owned=[...new Set([...S.owned,...ITEMS.map(i=>i.id)])];S.settings.admin=true}
 else{const own=new Set([...defState().owned,...(S.adminBackup||S.owned)].filter(i=>ITEM[i]));S.owned=[...own];S.adminBackup=null;S.settings.admin=false;
  const d=defState().equip;for(const k in S.equip)if(!own.has(S.equip[k]))S.equip[k]=d[k];
  S.furn=S.furn.filter(i=>own.has(i));
  for(const c in S.looks){if(!own.has(c)){delete S.looks[c];continue}for(const k in S.looks[c])if(!own.has(S.looks[c][k]))delete S.looks[c][k]}}
 save()}
/* がめんの たかさ（2026-12：けいたいの Safari で、ほかの へやから もどると したの タブが ツールバーの したに かくれた。
   100dvh が ふるい たかさの まま に なる ことが ある ので、みえて いる たかさ（innerHeight）を はかって --app-h に いれる） */
(()=>{const set=()=>{try{document.documentElement.style.setProperty('--app-h',window.innerHeight+'px')}catch(e){}};
 set();addEventListener('resize',set);addEventListener('orientationchange',()=>setTimeout(set,350));
 addEventListener('pageshow',()=>{set();setTimeout(set,150);setTimeout(set,600);try{if(scrollY)scrollTo(0,0)}catch(e){}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(set,150)})})();
/* ---------- こどもごとに あそぶ（docs/kids-profiles-spec.md）----------
   moko-profiles-v1 が ない ＝ 1人（p1）＝ いままでと おなじ。p1 は いまの キー の まま、2人目（p2）は キーに '@p2' を つける */
const PROF_KEY='moko-profiles-v1';
function profRead(){try{const p=JSON.parse(localStorage.getItem(PROF_KEY)||'null');return p&&Array.isArray(p.list)&&p.list.length?p:null}catch(e){return null}}
let PROF=profRead();
const PCUR=PROF&&PROF.list.some(x=>x.id===PROF.cur)?PROF.cur:'p1';
const PKEYOF=(k,id)=>!id||id==='p1'?k:k+'@'+id;
const PKEY=k=>PKEYOF(k,PCUR);
const PME=()=>PROF?PROF.list.find(x=>x.id===PCUR)||null:null;
const PGRADE={nencho:'ねんちょう',g1:'1ねんせい',g2:'2ねんせい'};
// 2人目で まだ ひらけない へや（その へやの きろくを こどもごとに する まで。1人目の きろくを かきかえない ため）
const P2_LOCK=[]; // 第3段階で ぜんぶの へやを こどもごとに した（あたらしい へやが まだ の ときは ここに いれる）
const p2Locked=room=>PCUR!=='p1'&&P2_LOCK.includes(room);
(()=>{if(PCUR==='p1')return;const seg=location.pathname.split('/').filter(Boolean),room=seg[seg.length-2];if(!P2_LOCK.includes(room))return;
 // かぎの へや：1人目の きろくに かかない ように して おうちへ もどす
 const base=['moko-math-v1','piko-prog-v1','abc-adventure-v1','robomoko-build-v1','moko-town-v1','moko-dungeon-v1','moko-chizu-v1'],set=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){if(base.includes(k))return;return set.call(this,k,v)};
 try{indexedDB.open=()=>({})}catch(e){}
 location.replace('../index.html#p2lock')})();
const LS=PKEY('moko-math-v1');
const loadState=()=>merge((()=>{try{return JSON.parse(localStorage.getItem(LS)||'null')}catch(e){return null}})());
let S=loadState();
/* IndexedDB にも ほぞん（iPhone・iPad の Safari は localStorage の かきこみが おくれて、
   アプリを すぐ とじると きえる ことが あるため。2かしょに ほぞんして あたらしい ほうを つかう） */
const IDB=(()=>{let dbp=null;const open=()=>dbp||(dbp=new Promise((ok,ng)=>{try{const q=indexedDB.open('moko-house',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>ok(q.result);q.onerror=()=>ng(q.error)}catch(e){ng(e)}}));
 const tx=(mode,fn)=>open().then(db=>new Promise((ok,ng)=>{const t=db.transaction('kv',mode),st=t.objectStore('kv'),r=fn(st);t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>ng(t.error)}));
 return{get:(k=LS)=>tx('readonly',st=>st.get(k)).catch(()=>null),put:(v,k=LS)=>tx('readwrite',st=>st.put(JSON.parse(JSON.stringify(v)),k)).catch(()=>{})}})();
// こどもの いちらんを ほぞん（localStorage と IndexedDB）・きりかえ（ページを よみなおす）
function profSave(p){p.t=Date.now();PROF=p;try{localStorage.setItem(PROF_KEY,JSON.stringify(p))}catch(e){}IDB.put(p,PROF_KEY)}
function profSwitch(id){if(!PROF||!PROF.list.some(x=>x.id===id))return;save();PROF.cur=id;profSave(PROF);setTimeout(()=>location.reload(),150)}
// ほかの こ の おうちの きろく（はなまるを おくる・えらぶ がめん）
function otherState(id){try{return merge(JSON.parse(localStorage.getItem(PKEYOF('moko-math-v1',id))||'null'))}catch(e){return merge(null)}}
function otherSave(id,st){if(id===PCUR){S=st;return save()}st.t=Date.now();const k=PKEYOF('moko-math-v1',id);try{localStorage.setItem(k,JSON.stringify(st))}catch(e){}IDB.put(st,k)}
// localStorage から いちらんが きえて IndexedDB に ある とき（iPad）は もどして よみなおす
IDB.get(PROF_KEY).then(p=>{if(p&&Array.isArray(p.list)&&!PROF){try{localStorage.setItem(PROF_KEY,JSON.stringify(p));if(!sessionStorage.getItem('moko-prof-back')){sessionStorage.setItem('moko-prof-back','1');location.reload()}}catch(e){}}}).catch(()=>{});
const lsHad=(()=>{try{return !!localStorage.getItem(LS)}catch(e){return false}})();
let idbT=null;
function save(){S.t=Date.now();try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}IDB.put(S).then(()=>{idbT=S.t});updPts()}
// ページを ひらいたら IndexedDB の ほうが あたらしければ そちらを つかう
// iPad の ホームがめんアプリでは IndexedDB が へんじしない ことが ある → ready は 1.5びょうで さきへ すすむ
// （おそく へんじが きたら そのとき とりこんで render() する）
const idbLoad=IDB.get().then(d=>{
 if(d&&typeof d.points==='number'&&(!lsHad||(d.t||0)>(S.t||0))){S=merge(d);try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}idbT=S.t;if(typeof render==='function')render();else updPts()}
 else{idbT=d?d.t:null;if(lsHad)IDB.put(S).then(()=>{idbT=S.t})}
}).catch(()=>{});
const ready=Promise.race([idbLoad,new Promise(ok=>setTimeout(ok,1500))]);
// アプリを とじる・うらに まわる ときにも ほぞん
const flush=()=>{try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}IDB.put(S)};
window.addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});
// ほぞんの じょうたい（せっていで みる よう）
async function storageInfo(){
 const st=window.matchMedia&&matchMedia('(display-mode: standalone)').matches||navigator.standalone?'ホームがめん アプリ':'ブラウザの タブ';
 let per='ふめい';try{if(navigator.storage&&navigator.storage.persisted)per=(await navigator.storage.persisted())?'はい':'いいえ'}catch(e){}
 const d=await IDB.get(),fmt=t=>t?new Date(t).toLocaleString('ja-JP'):'なし';
 let ls=null;try{ls=JSON.parse(localStorage.getItem(LS)||'null')}catch(e){}
 return `ひらきかた：${st}<br>けされにくい ほぞん：${per}<br>ほぞん①（localStorage）：⭐${ls?ls.points:'-'}／${fmt(ls&&ls.t)}<br>ほぞん②（IndexedDB）：⭐${d?d.points:'-'}／${fmt(d&&d.t)}<br>サイト：${location.host}`}
function updPts(){const p=$('#pts');if(p)p.textContent=S.points}
// ほかの へやで ふえた ポイントを とりこむ（もどるボタン・べつタブ）
function resync(){const n=loadState();if((n.t||0)>=(S.t||0))S=n;if(typeof render==='function')render();else updPts()}
window.addEventListener('pageshow',e=>{if(e.persisted)resync()});
window.addEventListener('storage',e=>{if(e.key===LS)resync()});
// ブラウザに「この データは けさないで」と おねがいする（ホーム画面に ついかすると みとめられやすい）
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};

/* ---------- おと ---------- */
let AC;
function beep(f,d=.12,v=.12){if(!S.settings.sound)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
const sTap=()=>beep(520,.06,.06);
const sOk=()=>{beep(660);setTimeout(()=>beep(880),110);setTimeout(()=>beep(1320,.25),220)};
const sNg=()=>{beep(330,.15);setTimeout(()=>beep(260,.2),150)};
const sBuy=()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.15),i*90));

/* ---------- キャラクター（モコ） ---------- */
const star=(cx,cy,R,rr)=>{let p=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?rr:R;p.push((cx+q*Math.cos(a)).toFixed(1)+','+(cy+q*Math.sin(a)).toFixed(1))}return p.join(' ')};
const BODY='#fff6ef',LINE='#e7b5a3',INK='#4b3a3a';
const OUTFIT={
 o_none:'',
 o_pink:`<path d="M72 160 Q100 152 128 160 L148 214 Q100 228 52 214 Z" fill="#ffb7cb" stroke="#f08aa8" stroke-width="3"/>
  <g fill="#fff">${[[80,190],[100,200],[120,190],[90,212],[112,212],[70,208],[130,208]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5"/>`).join('')}</g>
  <path d="M84 160 Q92 172 100 162 Q108 172 116 160" fill="#fff" stroke="#f08aa8" stroke-width="2"/>`,
 o_over:`<path d="M60 190 Q100 200 140 190 L138 218 L106 218 L100 206 L94 218 L62 218 Z" fill="#86bdf2" stroke="#5a96d8" stroke-width="3"/>
  <rect x="80" y="160" width="40" height="36" rx="7" fill="#86bdf2" stroke="#5a96d8" stroke-width="3"/>
  <rect x="91" y="172" width="18" height="12" rx="3" fill="#a9d2fb" stroke="#5a96d8" stroke-width="2"/>
  <circle cx="86" cy="167" r="3.5" fill="#ffd34f"/><circle cx="114" cy="167" r="3.5" fill="#ffd34f"/>`,
 o_rain:`<path d="M68 160 Q100 150 132 160 L144 216 Q100 226 56 216 Z" fill="#ffe066" stroke="#e6b800" stroke-width="3"/>
  <line x1="100" y1="160" x2="100" y2="220" stroke="#e6b800" stroke-width="2"/>
  <g fill="#fff" stroke="#e6b800" stroke-width="1.5"><circle cx="106" cy="178" r="3.5"/><circle cx="106" cy="196" r="3.5"/></g>
  <path d="M72 196 h14 v10 h-14z" fill="#ffd23a" stroke="#e6b800" stroke-width="2"/>`,
 o_princess:`<path d="M80 158 Q100 150 120 158 L117 192 L83 192 Z" fill="#d6bdff" stroke="#ad8ef0" stroke-width="3"/>
  <path d="M83 188 Q100 196 117 188 L158 222 Q100 238 42 222 Z" fill="#e6d6ff" stroke="#ad8ef0" stroke-width="3"/>
  <path d="M46 220 q9 8 18 0 q9 8 18 0 q9 8 18 0 q9 8 18 0 q9 8 18 0 q9 8 18 0" fill="none" stroke="#fff" stroke-width="3"/>
  <circle cx="100" cy="168" r="5" fill="#ff9ec0"/>
  <g fill="#fff6a8"><polygon points="${star(70,208,6,2.5)}"/><polygon points="${star(128,204,6,2.5)}"/><polygon points="${star(100,214,5,2)}"/></g>`
};
function flowerCrown(){let s='';const cols=['#ff8fb1','#ffd34f','#9ad6ff','#ffb1e6','#b6ec9c'];
 for(let i=0;i<9;i++){const a=(-152+i*15.5)*Math.PI/180,x=100+60*Math.cos(a),y=108+60*Math.sin(a);
  s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="${cols[i%5]}" stroke="#fff" stroke-width="2"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#fff"/>`}
 return s}
const HAT={
 h_none:'',
 h_kidhat:`<path d="M40 86 Q100 66 160 86 Q164 96 150 98 Q100 86 50 98 Q36 96 40 86 Z" fill="#ffd34f" stroke="#e5a91c" stroke-width="3" stroke-linejoin="round"/><path d="M52 88 Q54 40 100 38 Q146 40 148 88 Q100 76 52 88 Z" fill="#ffe27a" stroke="#e5a91c" stroke-width="3" stroke-linejoin="round"/><path d="M54 80 Q100 68 146 80" fill="none" stroke="#ff8fb1" stroke-width="6"/><circle cx="100" cy="38" r="5" fill="#ff8fb1"/>`,
 h_ribbon:`<g transform="translate(128 60) rotate(15)"><path d="M0 0 L-20 -12 L-20 12 Z M0 0 L20 -12 L20 12 Z" fill="#ff7ea6" stroke="#e05a86" stroke-width="2.5" stroke-linejoin="round"/><circle r="6" fill="#ff9ec0" stroke="#e05a86" stroke-width="2.5"/></g>`,
 h_beret:`<path d="M54 70 Q58 38 100 36 Q146 38 148 64 Q120 74 54 70 Z" fill="#ff6f6f" stroke="#d94c4c" stroke-width="3"/><circle cx="104" cy="34" r="5" fill="#d94c4c"/>`,
 h_flower:flowerCrown(),
 h_crown:`<polygon points="76,60 76,32 88,46 100,24 112,46 124,32 124,60" fill="#ffd34f" stroke="#e5a91c" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="50" r="5" fill="#ff7ea6"/><circle cx="85" cy="53" r="3.5" fill="#8fc8ff"/><circle cx="115" cy="53" r="3.5" fill="#8fc8ff"/>`
};
const ACC={
 a_none:'',
 a_balloon:`<path d="M146 184 Q160 140 166 86" stroke="#b9a5a5" stroke-width="2" fill="none"/><ellipse cx="168" cy="62" rx="20" ry="24" fill="#ff9ab4" stroke="#f0668b" stroke-width="3"/><path d="M163 86 l5 6 l5 -6z" fill="#f0668b"/><ellipse cx="160" cy="52" rx="5" ry="8" fill="#fff" opacity=".7"/>`,
 a_bag:`<path d="M84 166 Q112 178 130 198" stroke="#c97b5a" stroke-width="3" fill="none"/><rect x="118" y="194" width="28" height="22" rx="7" fill="#ff9e7a" stroke="#d9704c" stroke-width="3"/><circle cx="132" cy="204" r="3" fill="#fff"/>`,
 a_wand:`<line x1="56" y1="186" x2="30" y2="142" stroke="#c9a0ff" stroke-width="5" stroke-linecap="round"/><polygon points="${star(28,134,17,7.5)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/>`
};
/* テスト ごほうび アイテムの え */
function rainbowDress(){const c=['#ff9a9a','#ffc27a','#ffe27a','#a8e39a','#8fc8ff','#c3a8ff'];let s='';const y0=160,y1=218,h=(y1-y0)/6,xa=y=>72-20*(y-y0)/(y1-y0);
 for(let i=0;i<6;i++){const ya=y0+i*h,yb=ya+h;s+=`<polygon points="${xa(ya).toFixed(1)},${ya.toFixed(1)} ${(200-xa(ya)).toFixed(1)},${ya.toFixed(1)} ${(200-xa(yb)).toFixed(1)},${yb.toFixed(1)} ${xa(yb).toFixed(1)},${yb.toFixed(1)}" fill="${c[i]}"/>`}
 return s+`<path d="M72 160 L128 160 L148 218 L52 218 Z" fill="none" stroke="#e59ab0" stroke-width="3" stroke-linejoin="round"/><g fill="#fff">${[[80,176],[118,186],[96,206],[132,210]].map(([x,y])=>`<polygon points="${star(x,y,4.5,2)}"/>`).join('')}</g>`}
Object.assign(OUTFIT,{
 o_sailor:`<path d="M66 196 Q100 204 134 196 L146 218 Q100 228 54 218 Z" fill="#4a6fb5" stroke="#365a9c" stroke-width="3"/>
  <path d="M72 160 Q100 152 128 160 L134 198 Q100 206 66 198 Z" fill="#fff" stroke="#c9d6ea" stroke-width="3"/>
  <path d="M80 158 L100 184 L120 158 L124 170 L100 192 L76 170 Z" fill="#4a6fb5"/>
  <path d="M100 186 L88 178 L88 194 Z M100 186 L112 178 L112 194 Z" fill="#ff6f6f"/><circle cx="100" cy="186" r="3.5" fill="#ff6f6f"/>`,
 o_stardress:`<path d="M72 160 Q100 152 128 160 L150 216 Q100 230 50 216 Z" fill="#3e4c94" stroke="#2c376e" stroke-width="3"/>
  <path d="M86 159 Q100 170 114 159" fill="#fff" stroke="#2c376e" stroke-width="2"/>
  <g fill="#ffe27a">${[[78,188],[104,196],[124,184],[70,210],[96,216],[124,212],[112,174]].map(([x,y],i)=>`<polygon points="${star(x,y,i%2?4:5.5,i%2?1.8:2.4)}"/>`).join('')}</g>`,
 o_apron:`<path d="M86 164 L114 164 L116 190 L84 190 Z" fill="#fff" stroke="#ff9fb8" stroke-width="2.5"/>
  <path d="M68 188 L132 188 L140 214 Q100 224 60 214 Z" fill="#fff" stroke="#ff9fb8" stroke-width="2.5"/>
  <path d="M62 214 q6 7 13 1 q6 7 13 1 q6 7 13 1 q6 7 13 1 q6 7 13 1 q6 7 13 0" fill="none" stroke="#ff9fb8" stroke-width="2.5"/>
  <path d="M100 208 C90 200 92 192 100 197 C108 192 110 200 100 208 Z" fill="#ff8fb1"/>`,
 o_rainbow:rainbowDress()
});
Object.assign(HAT,{
 h_treasure:`<polygon points="74,66 70,40 84,52 92,34 100,46 108,34 116,52 130,40 126,66" fill="#ffd34f" stroke="#c8901a" stroke-width="3" stroke-linejoin="round"/><rect x="73" y="60" width="54" height="9" rx="3" fill="#ffb020" stroke="#c8901a" stroke-width="2.5"/><circle cx="100" cy="52" r="5" fill="#ff5a8a"/><circle cx="86" cy="58" r="3" fill="#5ab0ff"/><circle cx="114" cy="58" r="3" fill="#5ac87a"/><circle cx="70" cy="40" r="3" fill="#fff3a8"/><circle cx="130" cy="40" r="3" fill="#fff3a8"/><circle cx="92" cy="34" r="2.6" fill="#fff3a8"/><circle cx="108" cy="34" r="2.6" fill="#fff3a8"/>`,
 h_tiara:`<polygon points="80,62 84,48 92,55 100,38 108,55 116,48 120,62" fill="#eef2f8" stroke="#a9b7cc" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="52" r="5" fill="#ff8fb1"/><circle cx="86" cy="57" r="2.5" fill="#9ad6ff"/><circle cx="114" cy="57" r="2.5" fill="#9ad6ff"/>`,
 h_witch:`<path d="M72 58 L94 10 Q102 2 118 12 L128 58 Z" fill="#8e6be0" stroke="#6a48bd" stroke-width="3" stroke-linejoin="round"/><rect x="74" y="44" width="52" height="9" fill="#ffd34f"/><ellipse cx="100" cy="60" rx="54" ry="10" fill="#8e6be0" stroke="#6a48bd" stroke-width="3"/><polygon points="${star(112,30,7,3)}" fill="#ffd34f"/>`,
 h_chef:`<g fill="#fff" stroke="#d9d0d0" stroke-width="2.5"><circle cx="82" cy="38" r="16"/><circle cx="118" cy="38" r="16"/><circle cx="100" cy="28" r="18"/><rect x="78" y="40" width="44" height="20" rx="4"/></g><line x1="80" y1="48" x2="120" y2="48" stroke="#f0e6e6" stroke-width="2"/>`,
 h_halo:`<ellipse cx="100" cy="28" rx="32" ry="8" fill="none" stroke="#fff1a8" stroke-width="11"/><ellipse cx="100" cy="28" rx="32" ry="8" fill="none" stroke="#ffd34f" stroke-width="5"/>`
});
Object.assign(ACC,{
 a_icecream:`<polygon points="47,176 69,176 58,206" fill="#f2c27b" stroke="#d69c4a" stroke-width="2.5" stroke-linejoin="round"/><path d="M52 184 L62 192 M58 178 L66 186 M50 180 L56 198" stroke="#d69c4a" stroke-width="1.5"/><circle cx="52" cy="168" r="10" fill="#ffb7cb" stroke="#f08aa8" stroke-width="2"/><circle cx="65" cy="167" r="10" fill="#fff2c2" stroke="#e9cf7a" stroke-width="2"/><circle cx="58" cy="155" r="5" fill="#ff5a6e"/>`,
 a_bouquet:`<g stroke="#5fae5b" stroke-width="3"><line x1="142" y1="192" x2="148" y2="156"/><line x1="142" y1="192" x2="160" y2="150"/><line x1="142" y1="192" x2="164" y2="164"/></g><circle cx="148" cy="152" r="8" fill="#ff8fb1" stroke="#fff" stroke-width="2"/><circle cx="162" cy="146" r="8" fill="#ffd34f" stroke="#fff" stroke-width="2"/><circle cx="166" cy="162" r="7" fill="#9ad6ff" stroke="#fff" stroke-width="2"/><path d="M132 198 L150 166 L164 176 Z" fill="#ffd0dc" stroke="#f08aa8" stroke-width="2" stroke-linejoin="round"/>`,
 a_umbrella:`<path d="M148 186 q0 10 -8 10" stroke="#5a96d8" stroke-width="4" fill="none" stroke-linecap="round"/>`,
 a_heart:`<line x1="56" y1="186" x2="30" y2="144" stroke="#ffb1d0" stroke-width="5" stroke-linecap="round"/><path d="M28 148 C8 132 14 114 28 124 C42 114 48 132 28 148 Z" fill="#ff7ea6" stroke="#e05a86" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="21" cy="128" rx="3" ry="4" fill="#fff" opacity=".7"/>`
});
const ACC_BACK={
 a_umbrella:`<line x1="150" y1="40" x2="148" y2="188" stroke="#5a96d8" stroke-width="4"/><path d="M104 66 Q150 -6 196 66 q-11.5 -9 -23 0 q-11.5 -9 -23 0 q-11.5 -9 -23 0 q-11.5 -9 -23 0 Z" fill="#8fc8ff" stroke="#5a96d8" stroke-width="3" stroke-linejoin="round"/><path d="M150 32 L150 66" stroke="#5a96d8" stroke-width="2"/><circle cx="150" cy="28" r="4" fill="#5a96d8"/>`
};
/* ✨ スペシャル アイテム */
const wingPath=(dir,c1,c2,op)=>{const m=dir<0?'':'transform="translate(200 0) scale(-1 1)"';
 return `<g ${m} opacity="${op}"><path d="M70 176 C30 120 4 130 10 156 C-2 168 10 188 30 186 C20 204 44 214 70 196 Z" fill="${c1}" stroke="${c2}" stroke-width="3" stroke-linejoin="round"/><path d="M66 180 C40 160 26 158 20 162 M66 186 C44 182 34 186 30 190" stroke="${c2}" stroke-width="2" fill="none"/></g>`};
Object.assign(ACC_BACK,{
 a_dcape:`<path d="M66 140 Q100 132 134 140 L178 232 Q100 250 22 232 Z" fill="#5a3aa8" stroke="#3a2078" stroke-width="3" stroke-linejoin="round"/><path d="M28 224 Q100 242 172 224" stroke="#ffd34f" stroke-width="5" fill="none"/><path d="M62 142 L50 124 L80 138 M138 142 L150 124 L120 138" fill="#7a5ac8" stroke="#3a2078" stroke-width="3" stroke-linejoin="round"/><path d="M80 150 L50 226 M120 150 L150 226" stroke="#7a5ac8" stroke-width="2.5"/>`,
 a_wings:wingPath(-1,'#fff','#b9d8f5',1)+wingPath(1,'#fff','#b9d8f5',1),
 a_fairy:`<g>${wingPath(-1,'#d9c4ff','#b394f0',.85)}${wingPath(1,'#ffc4e1','#f08aa8',.85)}</g>`
});
Object.assign(HAT,{h_press:`<path d="M48 80 Q50 44 100 42 Q150 44 152 80 Q100 70 48 80 Z" fill="#8a9aa8" stroke="#5a6a78" stroke-width="3" stroke-linejoin="round"/><path d="M48 80 Q100 70 152 80 Q170 86 168 94 Q120 82 60 90 Q44 90 48 80 Z" fill="#6a7a88" stroke="#4a5a68" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="44" r="5" fill="#5a6a78"/><rect x="112" y="52" width="24" height="16" rx="2" fill="#fffaf0" stroke="#8a7a6a" stroke-width="2" transform="rotate(8 124 60)"/><path d="M116 58 H132 M116 63 H128" stroke="#e8504a" stroke-width="2" transform="rotate(8 124 60)"/>`});
Object.assign(ACC,{a_paper:`<g transform="translate(150 190) rotate(-12)"><rect x="-22" y="-26" width="44" height="40" rx="2" fill="#fffaf0" stroke="#8a7a6a" stroke-width="2.5"/><rect x="-17" y="-21" width="34" height="8" rx="1.5" fill="#e8504a"/><path d="M-17 -6 H0 M-17 0 H0 M-17 6 H0" stroke="#a89a8a" stroke-width="2"/><rect x="4" y="-8" width="13" height="16" rx="1.5" fill="#8fc8ff"/></g>`});
Object.assign(ACC,{a_postbag:`<path d="M72 160 Q104 176 134 196" stroke="#6a7a9a" stroke-width="5" fill="none"/><rect x="112" y="188" width="42" height="32" rx="6" fill="#8fa4c8" stroke="#5a6a8a" stroke-width="3"/><path d="M112 194 L133 208 L154 194" fill="#b8c8e4" stroke="#5a6a8a" stroke-width="3" stroke-linejoin="round"/><path d="M129 216 q-5 -7 0 -9 q-3 -8 1 -8 q3 1 3 7 q1 -6 4 -6 q3 1 -1 8 q4 3 0 8z" fill="#fff"/>`});
Object.assign(ACC,{a_dcape:`<circle cx="100" cy="152" r="6" fill="#ffd34f" stroke="#c8901a" stroke-width="2"/><circle cx="100" cy="152" r="2.4" fill="#ff5a8a"/>`,a_wings:'',a_fairy:`<g fill="#fff6a8">${[[30,140],[172,136],[22,190],[180,196]].map(([x,y])=>`<polygon points="${star(x,y,5,2)}"/>`).join('')}</g>`});
Object.assign(OUTFIT,{
 o_kimono:`<path d="M70 160 Q100 152 130 160 L140 220 Q100 228 60 220 Z" fill="#ff8fa3" stroke="#e0607a" stroke-width="3"/>
  <path d="M86 158 L100 182 L114 158" fill="none" stroke="#fff" stroke-width="4"/><path d="M90 158 L100 176 L110 158" fill="none" stroke="#ffd34f" stroke-width="2"/>
  <rect x="66" y="184" width="68" height="14" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><path d="M100 191 l-9 -6 v12z M100 191 l9 -6 v12z" fill="#ff6f8a"/>
  ${[[76,208],[120,212],[96,214],[124,172],[74,170]].map(([x,y])=>`<g fill="#fff">${[0,72,144,216,288].map(a=>`<circle cx="${(x+4*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(y+4*Math.sin(a*Math.PI/180)).toFixed(1)}" r="2.8"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="1.8" fill="#ffd34f"/>`).join('')}`,
 o_magical:`<path d="M80 158 Q100 150 120 158 L118 190 L82 190 Z" fill="#fff" stroke="#f08aa8" stroke-width="3"/>
  <path d="M82 186 Q100 194 118 186 L154 214 Q100 232 46 214 Z" fill="#ff9ec0" stroke="#e0688f" stroke-width="3"/>
  <path d="M86 192 Q100 198 114 192 L136 214 Q100 226 64 214 Z" fill="#fff" opacity=".6"/>
  <path d="M48 212 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0" fill="none" stroke="#fff" stroke-width="3"/>
  <path d="M100 168 L80 156 L80 180 Z M100 168 L120 156 L120 180 Z" fill="#ff6f9a" stroke="#e05a86" stroke-width="2" stroke-linejoin="round"/><polygon points="${star(100,168,8,3.5)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="1.5"/>`
});
Object.assign(HAT,{
 h_unicorn:`<polygon points="91,60 100,12 109,60" fill="#ffe27a" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/><g stroke="#e5a91c" stroke-width="2"><line x1="93" y1="50" x2="107" y2="44"/><line x1="95" y1="38" x2="105" y2="33"/><line x1="97" y1="26" x2="103" y2="23"/></g>
  ${[[76,60,'#ff9ec0'],[86,54,'#c3a8ff'],[114,54,'#9ad6ff'],[124,60,'#ff9ec0']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="7" fill="${c}" stroke="#fff" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2.2" fill="#fff"/>`).join('')}`,
 h_bigbow:`<g transform="translate(100 46)"><path d="M0 0 C-14 -26 -50 -22 -44 4 C-40 20 -14 14 0 0 Z M0 0 C14 -26 50 -22 44 4 C40 20 14 14 0 0 Z" fill="#ff7ea6" stroke="#e05a86" stroke-width="3" stroke-linejoin="round"/><path d="M-6 4 L-18 30 L-6 26 Z M6 4 L18 30 L6 26 Z" fill="#ff7ea6" stroke="#e05a86" stroke-width="2.5" stroke-linejoin="round"/><ellipse rx="9" ry="10" fill="#ff9ec0" stroke="#e05a86" stroke-width="3"/>${[[-30,-6],[-22,4],[30,-6],[22,4]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6" fill="#fff"/>`).join('')}</g>`
});
function face(m,C={}){
 const big=C.bigEyes,ex=big?78:80,ex2=big?122:120;
 const ring=x=>C.eyeRing?`<circle cx="${x}" cy="110" r="11" fill="#fff"/>`:'';
 const eye=x=>ring(x)+`<ellipse cx="${x}" cy="110" rx="${big?8.5:6.5}" ry="${big?10:8.5}" fill="${INK}"/><circle cx="${x+2.5}" cy="106" r="${big?3.4:2.6}" fill="#fff"/>${big?`<circle cx="${x-2.5}" cy="114" r="1.6" fill="#fff"/>`:''}`;
 const happyEye=x=>ring(x)+`<path d="M${x-7} 113 Q${x} 102 ${x+7} 113" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
 const cw=C.cheek||10;
 let s=`<ellipse cx="66" cy="127" rx="${cw}" ry="${cw*.6}" fill="${C.blush||'#ffb3c4'}" opacity=".85"/><ellipse cx="134" cy="127" rx="${cw}" ry="${cw*.6}" fill="${C.blush||'#ffb3c4'}" opacity=".85"/>`;
 s+=m==='happy'?happyEye(ex)+happyEye(ex2):eye(ex)+eye(ex2);
 if(C.beak){s+=`<path d="M89 121 Q100 114 111 121 Q100 ${m==='happy'?136:131} 89 121Z" fill="#ffb347" stroke="#e08f1f" stroke-width="2" stroke-linejoin="round"/>`}
 else{
  if(C.nose) s+=`<path d="M96 117 h8 l-4 4.5z" fill="${C.nose}" stroke="${C.nose}" stroke-width="1.5" stroke-linejoin="round"/>`;
  const my=C.nose?3:0;
  if(m==='happy') s+=`<path d="M91 ${122+my} Q100 ${137+my} 109 ${122+my} Z" fill="#ff7d96" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  else if(m==='oops') s+=`<path d="M94 ${130+my} Q100 ${125+my} 106 ${130+my}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  else if(C.mouthW) s+=`<path d="M92 124 Q96 129 100 124 Q104 129 108 124" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  else s+=`<path d="M93 ${123+my} Q100 ${131+my} 107 ${123+my}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
 }
 if(m==='oops') s+=`<path d="M150 90 q5 8 0 12 q-5 -4 0 -12z" fill="#9ad6ff"/>`;
 return s}
/* キャラクター：からだの かたちは きょうつう（ふくが そのまま きられる）で、いろ・みみ・かおを かえる */
const CH={
 c_moko:{body:BODY,line:LINE,
  back:`<g stroke="${LINE}" stroke-width="3" fill="${BODY}"><ellipse cx="74" cy="52" rx="15" ry="38" transform="rotate(-14 74 52)"/><ellipse cx="126" cy="52" rx="15" ry="38" transform="rotate(14 126 52)"/></g>
  <ellipse cx="74" cy="56" rx="7" ry="25" fill="#ffc9d6" transform="rotate(-14 74 56)"/><ellipse cx="126" cy="56" rx="7" ry="25" fill="#ffc9d6" transform="rotate(14 126 56)"/>`},
 c_hamster:{body:'#f6c793',line:'#d79a5c',
  back:`<g stroke="#d79a5c" stroke-width="3" fill="#f6c793"><circle cx="64" cy="64" r="16"/><circle cx="136" cy="64" r="16"/></g><circle cx="64" cy="64" r="8" fill="#ffc2c8"/><circle cx="136" cy="64" r="8" fill="#ffc2c8"/>`,
  belly:`<ellipse cx="100" cy="196" rx="27" ry="24" fill="#fffaf2"/>`,
  front:`<ellipse cx="100" cy="132" rx="45" ry="30" fill="#fffaf2"/><path d="M100 54 q-4 10 0 18 q4 -8 0 -18" fill="#e9b27a"/>`,
  blush:'#ff9fb0',cheek:14,nose:'#ff8fa0'},
 c_penguin:{body:'#4d5d8c',line:'#33406b',feet:'#ffb347',footLine:'#e08f1f',
  back:`<path d="M96 52 q-2 -16 12 -18 q-10 6 -4 18z" fill="#4d5d8c" stroke="#33406b" stroke-width="2.5"/>`,
  belly:`<ellipse cx="100" cy="194" rx="30" ry="29" fill="#fff"/>`,
  front:`<g fill="#fff"><circle cx="80" cy="116" r="25"/><circle cx="120" cy="116" r="25"/><ellipse cx="100" cy="136" rx="36" ry="24"/></g>`,
  beak:true,blush:'#ffb3c4'},
 c_cat:{body:'#c9d0db',line:'#97a1b3',
  back:`<path d="M134 214 Q182 214 176 168 Q172 150 160 156" fill="none" stroke="#97a1b3" stroke-width="20" stroke-linecap="round"/><path d="M134 214 Q182 214 176 168 Q172 150 160 156" fill="none" stroke="#c9d0db" stroke-width="14" stroke-linecap="round"/><g stroke="#a3acbd" stroke-width="3"><line x1="170" y1="190" x2="181" y2="186"/><line x1="166" y1="204" x2="176" y2="208"/></g>`,
  belly:`<ellipse cx="100" cy="196" rx="24" ry="22" fill="#f4f6fa"/>`,
  front:`<g stroke="#97a1b3" stroke-width="3" fill="#c9d0db" stroke-linejoin="round"><path d="M58 76 Q60 50 86 56 Q80 70 58 76 Z"/><path d="M142 76 Q140 50 114 56 Q120 70 142 76 Z"/></g>
   <path d="M66 70 Q70 60 80 60" stroke="#ffc2cf" stroke-width="3" fill="none"/><path d="M134 70 Q130 60 120 60" stroke="#ffc2cf" stroke-width="3" fill="none"/>
   <g stroke="#a3acbd" stroke-width="3.5" stroke-linecap="round" fill="none"><path d="M100 56 v13"/><path d="M90 58 q-2 6 0 10"/><path d="M110 58 q2 6 0 10"/></g>
   <ellipse cx="100" cy="128" rx="24" ry="15" fill="#f4f6fa"/>
   <g stroke="#97a1b3" stroke-width="2" stroke-linecap="round"><line x1="58" y1="120" x2="40" y2="116"/><line x1="58" y1="127" x2="40" y2="129"/><line x1="142" y1="120" x2="160" y2="116"/><line x1="142" y1="127" x2="160" y2="129"/></g>`,
  nose:'#ff9fb3',mouthW:true,blush:'#ffb3c4',bigEyes:true}
};
// まちの モブじゅうにん 4にん（machi/js/data/mobs.js）の え。おへやの ITEMS には いれない＝かえない（キズナの ずかんで おうちでも つかうので 2026-12 に ここへ）
Object.assign(CH, {
  mob_pig: {
    body: '#ffc9d6', line: '#e895ab',
    back: `<g fill="#ffc9d6" stroke="#e895ab" stroke-width="3" stroke-linejoin="round"><path d="M56 72 L52 40 L82 56 Z"/><path d="M144 72 L148 40 L118 56 Z"/></g><path d="M150 206 q14 -4 10 -14 q-6 -6 -10 2" fill="none" stroke="#e895ab" stroke-width="3" stroke-linecap="round"/>`,
    belly: `<ellipse cx="100" cy="196" rx="24" ry="22" fill="#ffe0e8"/>`,
    front: `<ellipse cx="100" cy="128" rx="17" ry="12" fill="#ffadc2" stroke="#e895ab" stroke-width="2.5"/><ellipse cx="94" cy="128" rx="3" ry="4" fill="#d9708c"/><ellipse cx="106" cy="128" rx="3" ry="4" fill="#d9708c"/>`,
    blush: '#ff9fb8', cheek: 9, mouthW: true,
  },
  mob_tanuki: {
    body: '#b9906a', line: '#80603f',
    back: `<g fill="#b9906a" stroke="#80603f" stroke-width="3"><circle cx="62" cy="62" r="15"/><circle cx="138" cy="62" r="15"/></g><g fill="#5f4630"><circle cx="62" cy="62" r="7"/><circle cx="138" cy="62" r="7"/></g>
      <path d="M134 210 Q180 214 170 176" fill="none" stroke="#80603f" stroke-width="20" stroke-linecap="round"/><path d="M134 210 Q180 214 170 176" fill="none" stroke="#b9906a" stroke-width="14" stroke-linecap="round"/><path d="M168 190 l8 -4 M164 200 l9 -1" stroke="#5f4630" stroke-width="5" stroke-linecap="round"/>`,
    belly: `<ellipse cx="100" cy="196" rx="25" ry="23" fill="#f3e2c8"/>`,
    front: `<g fill="#5f4630"><ellipse cx="78" cy="112" rx="17" ry="13" transform="rotate(-12 78 112)"/><ellipse cx="122" cy="112" rx="17" ry="13" transform="rotate(12 122 112)"/></g><ellipse cx="100" cy="132" rx="20" ry="13" fill="#f3e2c8"/>
      <path d="M86 70 l28 0" stroke="#4fae4a" stroke-width="6" stroke-linecap="round"/><path d="M100 70 q-6 -12 0 -18 q6 6 0 18" fill="#5fbf55"/>`,
    eyeRing: true, nose: '#4a3626', blush: '#ffb3a8',
  },
  mob_chick: {
    body: '#ffe27a', line: '#e5b83a', feet: '#ffa94d', footLine: '#e08a2c',
    back: `<g fill="#ffe27a" stroke="#e5b83a" stroke-width="3"><path d="M96 52 q-4 -16 6 -20 q-2 10 4 18 z"/><path d="M104 52 q6 -14 16 -12 q-8 6 -10 14 z"/></g>`,
    belly: `<ellipse cx="100" cy="196" rx="26" ry="24" fill="#fff4c2"/>`,
    front: `<g fill="#ffe27a" stroke="#e5b83a" stroke-width="3"><ellipse cx="54" cy="176" rx="10" ry="20" transform="rotate(30 54 176)"/></g>`,
    beak: true, blush: '#ffb36b', bigEyes: true,
  },
  // ド・ロボー（すごろくの ライバル。なぞが とけると まちに すむ。え は ちずの へやと おなじ かたち）
  mob_robo: {
    raw: m => `<g transform="translate(8 46) scale(1.84)"><path d="M50 14 q-6 -10 2 -12 q8 2 2 8" stroke="#6a7a8a" stroke-width="3" fill="none"/><circle cx="52" cy="4" r="4" fill="#ff5a6a"/><rect x="18" y="16" width="64" height="50" rx="20" fill="#a8b4c4" stroke="#5a6a7a" stroke-width="4"/><rect x="18" y="30" width="64" height="16" fill="#2a2a3a"/>${m === 'happy' ? '<path d="M32 40 q6 -8 12 0 M56 40 q6 -8 12 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>' : '<circle cx="38" cy="38" r="6" fill="#fff"/><circle cx="62" cy="38" r="6" fill="#fff"/><circle cx="39" cy="39" r="3" fill="#2a2a3a"/><circle cx="63" cy="39" r="3" fill="#2a2a3a"/>'}<path d="${m === 'oops' ? 'M40 58 q10 -8 20 0' : 'M38 54 q12 8 24 0'}" stroke="#2a2a3a" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="28" y="66" width="44" height="26" rx="10" fill="#8a96a8" stroke="#5a6a7a" stroke-width="4"/><rect x="40" y="72" width="20" height="10" rx="3" fill="#ffd34f"/><path d="M28 74 l-12 8 M72 74 l12 8" stroke="#5a6a7a" stroke-width="5" stroke-linecap="round"/></g>`,
  },
  mob_frog: {
    body: '#8fd46d', line: '#5aa04a',
    back: `<g fill="#8fd46d" stroke="#5aa04a" stroke-width="3"><circle cx="72" cy="62" r="20"/><circle cx="128" cy="62" r="20"/></g><g fill="#fff"><circle cx="72" cy="60" r="12"/><circle cx="128" cy="60" r="12"/></g><g fill="#3a4a2e"><circle cx="74" cy="60" r="6"/><circle cx="126" cy="60" r="6"/></g>`,
    belly: `<ellipse cx="100" cy="196" rx="26" ry="23" fill="#d8f3c4"/>`,
    front: `<path d="M74 126 Q100 142 126 126" fill="none" stroke="#3a4a2e" stroke-width="3.5" stroke-linecap="round"/>`,
    blush: '#ff9fb0', cheek: 11, mouthW: true,
  },
});
// おそろいの かざり（モコの キズナ：こころの とも の ふたりが つける まるい バッジ。きせかえとは べつ。kizuna/photo.js）。まんなかが 0,0・はんけい 15
const PINS={
 star:{name:'ほし',c:'#5a7ad8',d:()=>`<polygon points="${star(0,0,10,4.6)}" fill="#ffe066"/>`},
 heart:{name:'ハート',c:'#fff',d:()=>`<path d="M0 9 C-14 -1 -8 -10 0 -4 C8 -10 14 -1 0 9Z" fill="#ff5a8a"/>`},
 clover:{name:'クローバー',c:'#fff6c8',d:()=>`<path d="M0 0 Q1 7 5 10" stroke="#3a9a4a" stroke-width="2.4" fill="none"/><g fill="#4ab85a"><circle cx="-4" cy="-4" r="4.6"/><circle cx="4" cy="-4" r="4.6"/><circle cx="-4" cy="3" r="4.6"/><circle cx="4" cy="3" r="4.6"/></g>`},
 rainbow:{name:'にじ',c:'#bfe6ff',d:()=>`<g fill="none" stroke-width="2.6"><path d="M-9 5 A9 9 0 0 1 9 5" stroke="#ff6a7a"/><path d="M-6.4 5 A6.4 6.4 0 0 1 6.4 5" stroke="#ffc83a"/><path d="M-3.8 5 A3.8 3.8 0 0 1 3.8 5" stroke="#4ab870"/></g><g fill="#fff"><circle cx="-7.5" cy="6" r="3.4"/><circle cx="7.5" cy="6" r="3.4"/></g>`},
 moon:{name:'つき',c:'#4a4a8a',d:()=>`<path d="M3 -9 A9 9 0 1 0 8 5 A7.5 7.5 0 0 1 3 -9Z" fill="#ffe680"/>`},
 flower:{name:'おはな',c:'#d8f3c4',d:()=>`<g fill="#ff8fc0">${[0,1,2,3,4].map(i=>`<circle cx="${(6*Math.sin(i*1.2566)).toFixed(1)}" cy="${(-6*Math.cos(i*1.2566)).toFixed(1)}" r="4.4"/>`).join('')}</g><circle r="3.8" fill="#ffe066"/>`},
 cherry:{name:'さくらんぼ',c:'#fff0e0',d:()=>`<path d="M-4 4 Q-2 -6 4 -9 Q5 -2 5 4" stroke="#4a9a4a" stroke-width="2" fill="none"/><circle cx="-4.5" cy="5" r="4.6" fill="#f0405a"/><circle cx="5" cy="5" r="4.6" fill="#f0405a"/>`},
 note:{name:'おんぷ',c:'#ffd6ee',d:()=>`<path d="M-4 6 V-7 L7 -9 V4" stroke="#8a4cc0" stroke-width="2.6" fill="none"/><ellipse cx="-6.4" cy="6" rx="3.6" ry="2.8" fill="#8a4cc0"/><ellipse cx="4.6" cy="4" rx="3.6" ry="2.8" fill="#8a4cc0"/>`},
};
const pinArt=id=>PINS[id]?`<circle r="15" fill="${PINS[id].c}" stroke="#d8a020" stroke-width="3"/>${PINS[id].d()}`:'';
// その キャラが いま つけて いる かざり（eq.pin が あれば それ。st＝だれの セーブか）
function pinOf(eq,st=S){if(eq.pin!==undefined)return eq.pin;const K=st&&st.kizuna,p=K&&K.wear&&(K.pics||{})[K.wear[eq.char]];return p&&PINS[p.pin]?p.pin:''}
function charInner(eq,mood){
 const C=CH[eq.char]||CH.c_moko;if(C.raw)return C.raw(mood);const pin=pinOf(eq),st=`stroke="${C.line}" stroke-width="3"`;
 return `${ACC_BACK[eq.acc]||''}${C.back||''}
 <g stroke="${C.footLine||C.line}" stroke-width="3" fill="${C.feet||C.body}"><ellipse cx="82" cy="222" rx="16" ry="10"/><ellipse cx="118" cy="222" rx="16" ry="10"/></g>
 <g ${st} fill="${C.body}"><ellipse cx="100" cy="188" rx="42" ry="36"/></g>${C.belly||''}
 ${OUTFIT[eq.outfit]||''}
 <g ${st} fill="${C.body}"><ellipse cx="58" cy="184" rx="12" ry="16" transform="rotate(25 58 184)"/><ellipse cx="142" cy="184" rx="12" ry="16" transform="rotate(-25 142 184)"/><circle cx="100" cy="108" r="58"/></g>
 ${C.front||''}${face(mood,C)}${HAT[eq.hat]||''}${ACC[eq.acc]||''}${pin?`<g transform="translate(72 182)">${pinArt(pin)}</g>`:''}`}
const charSVG=(eq,mood='normal',cls='')=>`<svg viewBox="0 0 200 240"><g class="${cls}">${charInner(eq,mood)}</g></svg>`;

/* ---------- おへや ---------- */
const NIGHT_STARS=[[30,20],[150,30],[210,15],[330,40],[260,120],[180,150],[340,160],[20,150],[130,130],[300,90]];
function wallSVG(id){
 let s='';
 if(WALLX[id])s+=WALLX[id]();
 else if(id==='w_dots'){s+=`<rect width="360" height="200" fill="#ffe4ec"/>`;for(let y=15;y<200;y+=30)for(let x=(y/30|0)%2?30:15;x<360;x+=30)s+=`<circle cx="${x}" cy="${y}" r="5" fill="#ffc4d6"/>`}
 else if(id==='w_stripe'){s+=`<rect width="360" height="200" fill="#e6f4ff"/>`;for(let x=8;x<360;x+=32)s+=`<rect x="${x}" width="14" height="200" fill="#cde8ff"/>`}
 else if(id==='w_rainbow'){s+=`<rect width="360" height="200" fill="#fffaf0"/>`;['#ffadad','#ffd29a','#fff0a0','#bfeab0','#addcff','#d4c2ff'].forEach((c,i)=>{const R=150-i*12;s+=`<path d="M${250-R} 200 A${R} ${R} 0 0 1 ${250+R} 200" fill="none" stroke="${c}" stroke-width="12"/>`});
  s+=`<g fill="#fff"><circle cx="100" cy="190" r="14"/><circle cx="118" cy="182" r="16"/><circle cx="136" cy="192" r="12"/><circle cx="380" cy="190" r="14"/><circle cx="362" cy="184" r="15"/></g>`}
 else if(id==='w_candy'){s+=`<rect width="360" height="200" fill="#e4faf1"/>`;for(let x=10;x<360;x+=36)s+=`<rect x="${x}" width="16" height="200" fill="#d0f3e4"/>`;
  [[150,40],[210,120],[320,60],[260,30],[170,150],[330,150]].forEach(([x,y],i)=>{s+=i%2?`<circle cx="${x}" cy="${y}" r="12" fill="#ffb1c8" stroke="#f08aa8" stroke-width="2"/><circle cx="${x}" cy="${y}" r="4.5" fill="#e4faf1"/>${[0,1,2,3].map(k=>`<rect x="${x-6+k*4}" y="${y-9+(k%2)*3}" width="2.5" height="1.5" fill="${['#fff','#ffd34f','#8fc8ff','#fff'][k]}"/>`).join('')}`
   :`<path d="M${x-18} ${y} l6 -5 v10z M${x+18} ${y} l-6 -5 v10z" fill="#ffd34f"/><circle cx="${x}" cy="${y}" r="10" fill="#c3a8ff"/><path d="M${x-6} ${y} a6 6 0 0 1 12 0 a3 3 0 0 1 -6 0" fill="none" stroke="#fff" stroke-width="2.5"/>`})}
 else if(id==='w_space'){s+=`<rect width="360" height="200" fill="#2a1f55"/>`+NIGHT_STARS.map(([x,y],i)=>`<polygon points="${star(x,y,i%3?3:5,i%3?1.4:2.2)}" fill="#fff6a8"/>`).join('')+
  `<circle cx="300" cy="66" r="22" fill="#ffb38a"/><ellipse cx="300" cy="66" rx="36" ry="8" fill="none" stroke="#ffe0b8" stroke-width="4" transform="rotate(-18 300 66)"/><circle cx="214" cy="150" r="10" fill="#8fc8ff"/><circle cx="160" cy="60" r="6" fill="#c3a8ff"/><path d="M220 30 l40 16" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`}
 else if(id==='w_night'){s+=`<rect width="360" height="200" fill="#34407a"/>`+NIGHT_STARS.map(([x,y])=>`<polygon points="${star(x,y,5,2.2)}" fill="#fff6a8"/>`).join('')+`<circle cx="300" cy="40" r="0"/>`}
 else s+=`<rect width="360" height="200" fill="#fff1dc"/><rect y="150" width="360" height="50" fill="#ffe6c4"/><line x1="0" y1="150" x2="360" y2="150" stroke="#f3cf9f" stroke-width="3"/>`;
 const night=id==='w_night'||id==='w_space';
 s+=`<rect x="28" y="32" width="90" height="86" rx="8" fill="${night?'#1d2550':'#bfe6ff'}" stroke="#fff" stroke-width="6"/>
  ${night?`<circle cx="92" cy="58" r="12" fill="#fff3b0"/><circle cx="98" cy="54" r="11" fill="#1d2550"/><polygon points="${star(50,90,5,2)}" fill="#fff6a8"/>`:`<ellipse cx="58" cy="92" rx="18" ry="8" fill="#fff"/><ellipse cx="70" cy="88" rx="12" ry="8" fill="#fff"/><circle cx="96" cy="54" r="10" fill="#ffe27a"/>`}
  <line x1="73" y1="32" x2="73" y2="118" stroke="#fff" stroke-width="5"/>
  <path d="M22 26 Q30 80 20 124 L40 124 Q34 80 44 26Z" fill="#ffa9c2"/><path d="M124 26 Q116 80 126 124 L106 124 Q112 80 102 26Z" fill="#ffa9c2"/>
  <rect x="16" y="22" width="114" height="7" rx="3" fill="#e9a07f"/>`;
 return s}
function floorSVG(id){
 let s='';
 if(FLOORX[id])s+=FLOORX[id]();
 else if(id==='f_mint'){s+=`<rect y="200" width="360" height="100" fill="#c4ecdc"/>`;for(let y=214;y<300;y+=22)for(let x=(y%44?12:24);x<360;x+=24)s+=`<circle cx="${x}" cy="${y}" r="2.5" fill="#a5dcc6"/>`}
 else if(id==='f_flower'){s+=`<rect y="200" width="360" height="100" fill="#c2eaa8"/>`;const c=['#ff9ec0','#ffd34f','#ffffff','#c3a8ff','#8fc8ff'];let k=0;for(let y=212;y<300;y+=22)for(let x=(y%44?14:30);x<360;x+=34){const cc=c[k++%5];s+=`<g fill="${cc}">${[0,72,144,216,288].map(a=>`<circle cx="${(x+4.5*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(y+3.2*Math.sin(a*Math.PI/180)).toFixed(1)}" r="3"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="2" fill="#ff9e3d"/>`}}
 else if(id==='f_cloud'){s+=`<rect y="200" width="360" height="100" fill="#d6eeff"/>`;[[40,230],[150,270],[270,226],[330,280],[90,290],[220,292]].forEach(([x,y])=>{s+=`<g fill="#fff" opacity=".95"><ellipse cx="${x}" cy="${y}" rx="22" ry="8"/><circle cx="${x-8}" cy="${y-5}" r="8"/><circle cx="${x+6}" cy="${y-7}" r="10"/></g>`})}
 else if(id==='f_tile'){for(let y=200,j=0;y<300;y+=25,j++)for(let x=0,i=0;x<360;x+=30,i++)s+=`<rect x="${x}" y="${y}" width="30" height="25" fill="${(i+j)%2?'#ffd6e2':'#fff0f4'}"/>`}
 else{s+=`<rect y="200" width="360" height="100" fill="#e9c89d"/>`;for(let y=220;y<300;y+=20)s+=`<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#d6ae7f" stroke-width="2"/>`;for(let y=200,k=0;y<300;y+=20,k++)for(let x=(k%2?40:90);x<360;x+=110)s+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+20}" stroke="#d6ae7f" stroke-width="2"/>`}
 return s+`<rect y="196" width="360" height="7" fill="#fff"/>`}
const FURN={
 u_poster:()=>`<rect x="150" y="28" width="58" height="72" rx="5" fill="#fffbe8" stroke="#f3c34f" stroke-width="3"/><polygon points="${star(179,62,20,9)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2" stroke-linejoin="round"/><circle cx="179" cy="31" r="3" fill="#ff8fb1"/>`,
 u_shelf:()=>{let s='';const c=['#ff9ab4','#8fc8ff','#ffd34f','#b6ec9c','#d6bdff','#ffb38a'];
  [[40,0],[98,1]].forEach(([y,k])=>{let x=242;for(let i=0;i<6;i++){const h=20+((i*7+k*3)%10),w=9+((i+k)%3)*2;s+=`<rect x="${x}" y="${y-h}" width="${w}" height="${h}" rx="2" fill="${c[(i+k*2)%6]}"/>`;x+=w+2}
   s+=`<circle cx="${k?318:322}" cy="${y-8}" r="8" fill="${k?'#ffb1e6':'#9ad6ff'}"/>`});
  return s+`<rect x="236" y="40" width="98" height="8" rx="3" fill="#c99a6c"/><rect x="236" y="98" width="98" height="8" rx="3" fill="#c99a6c"/>`},
 u_lamp:()=>`<circle cx="292" cy="168" r="40" fill="#fff3b0" opacity=".45"/><ellipse cx="292" cy="262" rx="18" ry="6" fill="#b9886b"/><rect x="289" y="168" width="6" height="94" fill="#b9886b"/><path d="M268 174 L316 174 L304 140 L280 140 Z" fill="#ffe28a" stroke="#f0bf3c" stroke-width="3" stroke-linejoin="round"/>`,
 u_plant:()=>`<g fill="#8ed08a" stroke="#5fae5b" stroke-width="2.5"><ellipse cx="335" cy="205" rx="9" ry="26"/><ellipse cx="335" cy="214" rx="8" ry="22" transform="rotate(-38 335 236)"/><ellipse cx="335" cy="214" rx="8" ry="22" transform="rotate(38 335 236)"/></g><path d="M317 234 L353 234 L347 270 L323 270 Z" fill="#ee966f" stroke="#cf6f4b" stroke-width="3" stroke-linejoin="round"/>`,
 u_bed:()=>`<rect x="8" y="170" width="18" height="88" rx="7" fill="#f3a9bd"/><rect x="12" y="246" width="8" height="14" fill="#e48aa3"/><rect x="108" y="246" width="8" height="14" fill="#e48aa3"/><rect x="8" y="206" width="114" height="44" rx="11" fill="#ffd3de" stroke="#f3a9bd" stroke-width="3"/><ellipse cx="44" cy="206" rx="18" ry="10" fill="#fff" stroke="#f3c6d2" stroke-width="2"/><rect x="58" y="198" width="64" height="38" rx="11" fill="#ff9fb8"/>${[[72,210],[92,222],[110,208],[80,228],[104,228]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}`,
 u_bear:()=>`<g fill="#c8925f" stroke="#a5703f" stroke-width="2.5"><circle cx="48" cy="248" r="6.5"/><circle cx="72" cy="248" r="6.5"/><ellipse cx="60" cy="280" rx="17" ry="15"/><circle cx="60" cy="260" r="15"/></g><ellipse cx="60" cy="265" rx="6.5" ry="4.5" fill="#f5dcc0"/><circle cx="54" cy="257" r="2" fill="${INK}"/><circle cx="66" cy="257" r="2" fill="${INK}"/><circle cx="60" cy="263" r="1.8" fill="${INK}"/><path d="M52 273 l8 4 l8 -4 l-2 7 l-6 -3 l-6 3 z" fill="#ff8fb1"/>`,
 u_trophy:()=>`<path d="M243 262 q-11 0 -9 9 q2 7 10 5 M267 262 q11 0 9 9 q-2 7 -10 5" fill="none" stroke="#e5a91c" stroke-width="3"/><path d="M242 258 h26 v8 q0 16 -13 18 q-13 -2 -13 -18z" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/><rect x="252" y="284" width="6" height="7" fill="#e5a91c"/><rect x="243" y="290" width="24" height="8" rx="2" fill="#c98f2a"/><polygon points="${star(255,269,6,2.6)}" fill="#fff6c4"/>`,
 u_fish:()=>`<ellipse cx="300" cy="297" rx="15" ry="3" fill="#000" opacity=".08"/><circle cx="300" cy="280" r="17" fill="#d6f1ff" stroke="#8fc8ff" stroke-width="2.5"/><ellipse cx="300" cy="266" rx="11" ry="3" fill="#fff" stroke="#8fc8ff" stroke-width="2"/><path d="M292 296 q-3 -8 1 -14 M296 296 q3 -6 -1 -10" stroke="#6fc27a" stroke-width="2.5" fill="none"/><ellipse cx="302" cy="281" rx="7" ry="4.5" fill="#ff8a5c"/><path d="M308 281 l7 -5 v10z" fill="#ff8a5c"/><circle cx="298" cy="280" r="1.3" fill="#333"/><circle cx="296" cy="272" r="1.8" fill="#fff"/><circle cx="293" cy="276" r="1.2" fill="#fff"/>`,
 u_piano:()=>{let k='';for(let i=0;i<7;i++)k+=`<rect x="${92+i*6.3}" y="276" width="6.3" height="13" fill="#fff" stroke="#e8cfd6" stroke-width="1"/>`;for(const i of [1,2,4,5,6])k+=`<rect x="${92+i*6.3-1.8}" y="276" width="3.6" height="7.5" fill="#5a4646"/>`;
  return `<rect x="92" y="292" width="4" height="8" fill="#e57c9b"/><rect x="132" y="292" width="4" height="8" fill="#e57c9b"/><rect x="88" y="268" width="52" height="26" rx="6" fill="#ff9fb8" stroke="#e57c9b" stroke-width="2.5"/>${k}`},
 u_garland:()=>{const P=(t)=>[(1-t)**2*128+2*(1-t)*t*180+t*t*232,(1-t)**2*6+2*(1-t)*t*32+t*t*6],c=['#ff8fb1','#ffd34f','#8fc8ff','#a8e39a','#c3a8ff','#ffb38a','#ff8fb1'];let s=`<path d="M128 6 Q180 32 232 6" fill="none" stroke="#c99a6c" stroke-width="2"/>`;
  for(let i=0;i<7;i++){const t=.08+i*.14,[x,y]=P(t);s+=`<polygon points="${(x-7).toFixed(1)},${y.toFixed(1)} ${(x+7).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y+15).toFixed(1)}" fill="${c[i]}"/>`}return s},
 u_canopy:()=>`<rect x="6" y="132" width="6" height="128" rx="2" fill="#e5b95a"/><rect x="118" y="132" width="6" height="128" rx="2" fill="#e5b95a"/>${FURN.u_bed()}
  <path d="M8 142 Q20 190 12 238 L24 238 Q30 190 20 142Z M122 142 Q110 190 118 238 L106 238 Q100 190 110 142Z" fill="#ffd6e6" opacity=".85"/>
  <path d="M0 134 Q65 114 130 134 L130 146 Q65 126 0 146 Z" fill="#ffb6d0" stroke="#f08aa8" stroke-width="2"/><path d="M4 144 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0 q8 8 16 0" fill="none" stroke="#fff" stroke-width="2.5"/>
  <polygon points="${star(65,116,9,4)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="1.5"/>`,
 u_chandelier:()=>`<circle cx="180" cy="40" r="34" fill="#fff6c4" opacity=".5"/><line x1="180" y1="0" x2="180" y2="18" stroke="#e5a91c" stroke-width="3"/>
  <path d="M146 30 Q180 52 214 30" fill="none" stroke="#e5a91c" stroke-width="4"/><ellipse cx="180" cy="22" rx="10" ry="6" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/>
  ${[150,165,180,195,210].map((x,i)=>{const y=[30,38,41,38,30][i];return `<rect x="${x-2.5}" y="${y-14}" width="5" height="12" fill="#fff" stroke="#e8d9c0" stroke-width="1"/><path d="M${x} ${y-21} q3 4 0 6 q-3 -2 0 -6" fill="#ffb347"/><path d="M${x} ${y+2} l4 6 l-4 6 l-4 -6z" fill="#cde8ff" stroke="#8fc8ff" stroke-width="1"/>`}).join('')}`,
 u_rug:()=>`<ellipse cx="182" cy="252" rx="94" ry="20" fill="#ffd9a8" stroke="#ffbf75" stroke-width="3" stroke-dasharray="7 5"/><ellipse cx="182" cy="252" rx="70" ry="13" fill="none" stroke="#fff" stroke-width="2"/>`
};
FURN.u_newsrack=()=>`<g transform="translate(52 0)"><path d="M18 280 L24 206 M66 280 L60 206" stroke="#a8703a" stroke-width="5" stroke-linecap="round"/><rect x="16" y="226" width="52" height="6" rx="2" fill="#c8985a"/><rect x="16" y="254" width="52" height="6" rx="2" fill="#c8985a"/>${[[24,'#e8504a'],[38,'#4ab0ff'],[52,'#5ac87a']].map(([x,c],i)=>`<g transform="rotate(${-6+i*5} ${x+6} 226)"><rect x="${x}" y="200" width="14" height="26" rx="1.5" fill="#fffaf0" stroke="#8a7a6a" stroke-width="1.5"/><rect x="${x+2}" y="203" width="10" height="4" fill="${c}"/></g>`).join('')}${[22,36,50].map(x=>`<rect x="${x}" y="236" width="12" height="18" rx="1.5" fill="#fffaf0" stroke="#8a7a6a" stroke-width="1.5"/>`).join('')}</g>`;
// chars を わたすと その キャラたち（[equip…]、0〜2にん）を かく（まちの おうちの なか よう）。わたさなければ いままで どおり
function roomSVG(st,mood='normal',cls='sway',chars){
 const used=new Set(),has=id=>st.furn.includes(id),f=id=>(used.add(id),has(id)&&!(id==='u_bed'&&has('u_canopy'))?FURN[id]():''),rest=()=>st.furn.filter(id=>!used.has(id)&&FURN[id]).map(id=>FURN[id]()).join(''); // rest：ならびに ない かぐ（あとから たした もの）は まえに
 return `<svg viewBox="0 0 360 300">${wallSVG(st.equip.wall)}${f('u_starwin')}${f('u_poster')}${f('u_jpmap')}${f('u_shelf')}${f('u_kukuchart')}${f('u_garland')}${f('u_flagline')}${f('u_chandelier')}${f('u_lantern')}${f('u_clock')}${f('u_flowerbox')}${floorSVG(st.equip.floor)}${f('u_pillar')}${f('u_throne')}${f('u_kitchen')}${f('u_fridge')}${f('u_sink')}${f('u_bathtub')}${f('u_telescope')}${f('u_table')}${f('u_castle')}${f('u_sweets')}${f('u_rug')}${f('u_bed')}${f('u_canopy')}${f('u_carriage')}${f('u_cactus')}${f('u_bigtrophy')}${f('u_easel')}${f('u_globe')}${f('u_tower')}${f('u_abcblocks')}${f('u_lamp')}${f('u_plant')}
 ${chars?chars.map((eq,i,a)=>`<g transform="${a.length>2?`translate(${[122,8,236][i]} 106) scale(.58)`:`translate(${a.length>1?[66,172][i]:118} 100) scale(.62)`}"${i?'':' data-act="pet"'}><g class="${cls}">${charInner(eq,mood)}</g></g>`).join(''):`<g transform="translate(118 100) scale(.62)" data-act="pet"><g class="${cls}">${charInner(st.equip,mood)}</g></g>`}${f('u_duck')}${f('u_cushion')}${f('u_bear')}${f('u_piano')}${f('u_musicbox')}${f('u_books')}${f('u_unipl')}${f('u_trophy')}${f('u_fish')}${f('u_cake')}${f('u_alarm')}${rest()}</svg>`}

/* ---------- 🎰 ガチャ げんてい アイテムの え ---------- */
const RB=['#ffb3cf','#ffd59a','#fff09a','#bdf0c0','#b3dcff','#d6c2ff'];
Object.assign(CH,{
 c_princess:{body:'#ffe6d8',line:'#e8b49e',
  back:`<path d="M40 112 C36 52 66 36 100 36 C134 36 164 52 160 112 C164 150 172 182 160 208 C150 216 136 212 130 202 L70 202 C64 212 50 216 40 208 C28 182 36 150 40 112 Z" fill="#ffd66e" stroke="#e8b33a" stroke-width="3" stroke-linejoin="round"/>
   <path d="M44 196 q-6 10 4 14 M156 196 q6 10 -4 14" stroke="#e8b33a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  belly:`<path d="M64 168 Q100 150 136 168 L146 220 Q100 232 54 220 Z" fill="#ffc2d6" stroke="#f08aa8" stroke-width="3"/><path d="M84 160 Q100 170 116 160" fill="#fff" stroke="#f08aa8" stroke-width="2"/><g fill="#fff">${[[76,204],[100,212],[124,204]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g>`,
  front:`<path d="M44 102 C44 62 70 46 100 46 C130 46 156 62 156 102 C146 88 136 80 126 76 C120 88 110 92 100 80 C90 92 80 88 74 76 C64 80 54 88 44 102 Z" fill="#ffd66e" stroke="#e8b33a" stroke-width="3" stroke-linejoin="round"/>
   <polygon points="86,50 86,34 93,42 100,28 107,42 114,34 114,50" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="44" r="3.5" fill="#ff7ea6"/>
   <g transform="translate(150 86) rotate(20)"><path d="M0 0 L-10 -7 L-10 7 Z M0 0 L10 -7 L10 7 Z" fill="#ff7ea6" stroke="#e05a86" stroke-width="2" stroke-linejoin="round"/><circle r="3.5" fill="#ff9ec0"/></g>`,
  blush:'#ffb3c4',bigEyes:true},
 c_unicorn:{body:'#fffafd',line:'#d9c3e6',
  back:`${RB.map((c,i)=>`<circle cx="${48+i*1.5}" cy="${72+i*17}" r="15" fill="${c}"/><circle cx="${152-i*1.5}" cy="${72+i*17}" r="15" fill="${c}"/>`).join('')}
   <g stroke="#d9c3e6" stroke-width="3" fill="#fffafd" stroke-linejoin="round"><path d="M62 70 L56 34 L86 56 Z"/><path d="M138 70 L144 34 L114 56 Z"/></g><path d="M64 62 L60 44 L78 56Z M136 62 L140 44 L122 56Z" fill="#ffd0e0"/>
   ${RB.map((c,i)=>`<path d="M136 ${208-i*3} Q${176+i*2} ${206-i*4} ${170+i*2} ${160+i*5}" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`).join('')}`,
  front:`${['#ffb3cf','#d6c2ff','#b3dcff'].map((c,i)=>`<circle cx="${86+i*14}" cy="${54+(i%2)*4}" r="10" fill="${c}"/>`).join('')}
   <polygon points="92,52 100,10 108,52" fill="#ffe27a" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/><g stroke="#e5a91c" stroke-width="2"><line x1="94" y1="42" x2="106" y2="37"/><line x1="96" y1="30" x2="104" y2="26"/></g>`,
  blush:'#ffc2da',bigEyes:true},
 c_panda:{body:'#ffffff',line:'#a8a4a8',feet:'#4a4549',footLine:'#2f2b2e',
  back:`<g fill="#4a4549"><circle cx="62" cy="62" r="17"/><circle cx="138" cy="62" r="17"/></g>`,
  front:`<g fill="#4a4549"><ellipse cx="78" cy="112" rx="16" ry="19" transform="rotate(25 78 112)"/><ellipse cx="122" cy="112" rx="16" ry="19" transform="rotate(-25 122 112)"/></g>`,
  nose:'#4a4549',eyeRing:true,blush:'#ffc2cf'},
});
Object.assign(OUTFIT,{
 o_royal:`<path d="M82 186 Q100 194 118 186 Q150 200 166 228 Q100 246 34 228 Q50 200 82 186 Z" fill="#ffc6dc" stroke="#e0608f" stroke-width="3" stroke-linejoin="round"/>
  <path d="M44 214 Q60 230 76 212 Q92 232 108 212 Q124 232 140 212 Q152 226 158 220" fill="none" stroke="#ff8fb8" stroke-width="6" stroke-linecap="round"/>
  <path d="M38 228 Q100 246 162 228" fill="none" stroke="#ffd34f" stroke-width="4"/>
  <path d="M78 158 Q100 148 122 158 L118 192 L82 192 Z" fill="#ff8fb8" stroke="#e0608f" stroke-width="3" stroke-linejoin="round"/>
  <g fill="#fff">${[84,92,100,108,116].map(x=>`<circle cx="${x}" cy="190" r="3"/>`).join('')}</g>
  ${[[56,218],[144,218],[100,226]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6" fill="#ff6f9a" stroke="#fff" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2" fill="#fff"/>`).join('')}
  <path d="M100 178 C88 168 92 160 100 166 C108 160 112 168 100 178 Z" fill="#ffd34f" stroke="#e5a91c" stroke-width="1.5"/>`,
 o_tshirt:`<path d="M70 160 Q100 152 130 160 L136 206 Q100 214 64 206 Z" fill="#fff" stroke="#e7a0a0" stroke-width="3" stroke-linejoin="round"/>
  ${[172,186,200].map(y=>`<path d="M${68+(y-160)*.1} ${y} Q100 ${y+4} ${132-(y-160)*.1} ${y}" stroke="#ff7a7a" stroke-width="6" fill="none"/>`).join('')}
  <path d="M88 158 Q100 166 112 158" fill="none" stroke="#e7a0a0" stroke-width="3"/>`,
 o_pajama:`<path d="M68 160 Q100 152 132 160 L142 218 Q100 228 58 218 Z" fill="#bfe3ff" stroke="#7fb8e6" stroke-width="3" stroke-linejoin="round"/>
  <path d="M84 158 L100 174 L116 158" fill="#fff" stroke="#7fb8e6" stroke-width="2.5" stroke-linejoin="round"/>
  <g fill="#fff">${[184,198,212].map(y=>`<circle cx="100" cy="${y}" r="2.6"/>`).join('')}</g>
  <g fill="#ffe27a">${[[78,186],[122,194],[84,210],[118,214]].map(([x,y])=>`<polygon points="${star(x,y,5,2.2)}"/>`).join('')}</g>
  <path d="M122 174 a7 7 0 1 0 6 10 a6 6 0 1 1 -6 -10z" fill="#ffe27a"/>`,
 o_cardigan:`<path d="M68 160 Q100 152 132 160 L138 212 Q100 220 62 212 Z" fill="#ffe07a" stroke="#e5b82c" stroke-width="3" stroke-linejoin="round"/>
  <path d="M90 158 L100 196 L110 158 Z" fill="#fff" stroke="#e5b82c" stroke-width="2"/>
  <g fill="#ff9ec0" stroke="#e0688f" stroke-width="1.5">${[188,200].map(y=>`<circle cx="100" cy="${y+4}" r="3.2"/>`).join('')}</g>
  <rect x="72" y="194" width="16" height="12" rx="3" fill="#ffd34f" stroke="#e5b82c" stroke-width="2"/><rect x="112" y="194" width="16" height="12" rx="3" fill="#ffd34f" stroke="#e5b82c" stroke-width="2"/>`,
});
Object.assign(HAT,{
 h_jewel:`<path d="M66 64 Q100 50 134 64 L128 52 L118 42 L110 48 L100 22 L90 48 L82 42 L72 52 Z" fill="#fff3b0" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M100 52 C90 44 92 36 100 41 C108 36 110 44 100 52 Z" fill="#ff5f95" stroke="#d93f75" stroke-width="1.5"/>
  <circle cx="80" cy="54" r="3.5" fill="#9ad6ff"/><circle cx="120" cy="54" r="3.5" fill="#9ad6ff"/><circle cx="100" cy="26" r="3" fill="#c3a8ff"/>
  <g fill="#fff">${[[70,40],[132,38],[100,12]].map(([x,y])=>`<polygon points="${star(x,y,5,1.6)}"/>`).join('')}</g>`,
 h_cap:`<path d="M58 72 Q58 32 100 32 Q142 32 142 72 Z" fill="#ff6b6b" stroke="#d94c4c" stroke-width="3" stroke-linejoin="round"/><path d="M120 68 Q152 62 172 72 Q152 80 120 74 Z" fill="#ff6b6b" stroke="#d94c4c" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="32" r="4.5" fill="#d94c4c"/><path d="M100 36 V70" stroke="#d94c4c" stroke-width="2"/>`,
 h_straw:`<path d="M68 62 Q68 26 100 26 Q132 26 132 62Z" fill="#f5d98c" stroke="#d9b45a" stroke-width="3"/><ellipse cx="100" cy="62" rx="64" ry="13" fill="#f5d98c" stroke="#d9b45a" stroke-width="3"/><path d="M70 50 Q100 56 130 50 L131 59 Q100 65 69 59 Z" fill="#ff8fb1"/><circle cx="128" cy="55" r="6" fill="#fff" stroke="#ff8fb1" stroke-width="2"/>`,
 h_knit:`<path d="M56 72 Q56 30 100 30 Q144 30 144 72 Z" fill="#9fe0c8" stroke="#62b89a" stroke-width="3"/><g stroke="#62b89a" stroke-width="2">${[76,88,100,112,124].map(x=>`<line x1="${x}" y1="${44+Math.abs(x-100)*.2}" x2="${x}" y2="62"/>`).join('')}</g><rect x="54" y="60" width="92" height="15" rx="7" fill="#7fd0b4" stroke="#62b89a" stroke-width="3"/><circle cx="100" cy="26" r="11" fill="#fff" stroke="#d9e8e2" stroke-width="2"/>`,
 h_catear:`<path d="M50 86 Q52 44 100 42 Q148 44 150 86" fill="none" stroke="#ff8fb1" stroke-width="7" stroke-linecap="round"/><path d="M64 60 L60 28 L86 48 Z M136 60 L140 28 L114 48 Z" fill="#ff8fb1" stroke="#e05a86" stroke-width="2.5" stroke-linejoin="round"/><path d="M67 53 L65 38 L78 48 Z M133 53 L135 38 L122 48 Z" fill="#ffd0e0"/>`,
});
Object.assign(ACC,{
 a_kitten:`<g transform="translate(150 178)"><ellipse cx="4" cy="18" rx="15" ry="12" fill="#ffd9a0" stroke="#e0a85a" stroke-width="2.5"/><path d="M-12 -8 L-13 -24 L-3 -15 Z M12 -8 L13 -24 L3 -15 Z" fill="#ffd9a0" stroke="#e0a85a" stroke-width="2.5" stroke-linejoin="round"/><circle cx="0" cy="-2" r="14" fill="#ffd9a0" stroke="#e0a85a" stroke-width="2.5"/><path d="M-6 -14 q6 4 12 0" stroke="#f0b76c" stroke-width="2.5" fill="none"/><circle cx="-5" cy="-2" r="2.2" fill="${INK}"/><circle cx="5" cy="-2" r="2.2" fill="${INK}"/><path d="M-2 3 Q0 5.5 2 3" stroke="${INK}" stroke-width="1.5" fill="none"/><circle cx="-9" cy="3" r="2.5" fill="#ffb3c4"/><circle cx="9" cy="3" r="2.5" fill="#ffb3c4"/><path d="M-5 10 l5 3 l5 -3 l-1 6 l-4 -2 l-4 2z" fill="#ff7ea6"/></g>`,
 a_lollipop:`<line x1="56" y1="186" x2="32" y2="146" stroke="#fff" stroke-width="5" stroke-linecap="round"/><line x1="56" y1="186" x2="32" y2="146" stroke="#e9dede" stroke-width="1.5"/><circle cx="28" cy="134" r="17" fill="#ff9ec0" stroke="#e0688f" stroke-width="2.5"/><path d="M28 134 m0 -3 a3 3 0 1 1 -3 3 a6 6 0 1 1 6 6 a9 9 0 1 1 -9 -9 a12 12 0 0 1 12 12" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
 a_book:`<g transform="translate(150 196) rotate(-10)"><rect x="-17" y="-15" width="34" height="28" rx="3" fill="#8fc8ff" stroke="#5a96d8" stroke-width="2.5"/><line x1="0" y1="-15" x2="0" y2="13" stroke="#5a96d8" stroke-width="2"/><polygon points="${star(-8,-1,6,2.5)}" fill="#ffd34f"/><path d="M8 4 C3 0 4 -4 8 -1 C12 -4 13 0 8 4Z" fill="#ff8fb1"/></g>`,
 a_letter:`<g transform="translate(150 196) rotate(8)"><rect x="-17" y="-12" width="34" height="24" rx="3" fill="#fff" stroke="#f08aa8" stroke-width="2.5"/><path d="M-17 -12 L0 2 L17 -12" fill="none" stroke="#f08aa8" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 9 C-7 3 -5 -1 0 3 C5 -1 7 3 0 9Z" fill="#ff7ea6"/></g>`,
});
Object.assign(FURN,{
 u_blocks3:()=>[['#ff8fb1',296,232,3],['#ffd34f',300,200,2],['#8fc8ff',304,168,1]].map(([c,x,y,n])=>`<rect x="${x}" y="${y}" width="46" height="32" rx="4" fill="${c}" stroke="#5a4646" stroke-width="2.5"/><text x="${x+23}" y="${y+24}" font-size="22" font-weight="800" text-anchor="middle" fill="#fff" stroke="#5a4646" stroke-width="1">${n}</text>`).join(''),
 u_fridge:()=>`<rect x="296" y="112" width="56" height="152" rx="10" fill="#f4fbff" stroke="#9cc4dc" stroke-width="3"/><line x1="296" y1="168" x2="352" y2="168" stroke="#9cc4dc" stroke-width="3"/><rect x="340" y="128" width="5" height="26" rx="2" fill="#9cc4dc"/><rect x="340" y="180" width="5" height="40" rx="2" fill="#9cc4dc"/><circle cx="312" cy="140" r="5" fill="#ff8fb1"/><polygon points="${star(322,190,7,3)}" fill="#ffd34f"/><rect x="306" y="200" width="20" height="14" rx="2" fill="#fff" stroke="#c8d8e4" stroke-width="1.5" transform="rotate(-6 316 207)"/>`,
 u_kitchen:()=>`<rect x="6" y="186" width="126" height="78" rx="6" fill="#fff4e0" stroke="#d8b48a" stroke-width="3"/><rect x="14" y="198" width="50" height="58" rx="4" fill="#ffe2b8" stroke="#d8b48a" stroke-width="2"/><rect x="72" y="198" width="52" height="58" rx="4" fill="#ffe2b8" stroke="#d8b48a" stroke-width="2"/><circle cx="56" cy="226" r="3" fill="#c99a6c"/><circle cx="80" cy="226" r="3" fill="#c99a6c"/><rect x="2" y="178" width="134" height="12" rx="4" fill="#e9c89d" stroke="#c99a6c" stroke-width="2.5"/><rect x="20" y="158" width="38" height="20" rx="5" fill="#8fc8ff" stroke="#5a96d8" stroke-width="2.5"/><path d="M17 158 h44" stroke="#5a96d8" stroke-width="4" stroke-linecap="round"/><circle cx="39" cy="153" r="3" fill="#5a96d8"/><path d="M30 148 q-5 -6 0 -12 q5 -6 0 -12 M44 148 q-5 -6 0 -12 q5 -6 0 -12" fill="none" stroke="#d6e4ee" stroke-width="2.5" stroke-linecap="round"/><path d="M104 178 v-18 h14" fill="none" stroke="#9cb0c0" stroke-width="4" stroke-linecap="round"/>`,
 u_table:()=>`<rect x="236" y="234" width="9" height="62" rx="3" fill="#c99a6c"/><rect x="236" y="262" width="22" height="7" rx="3" fill="#c99a6c"/><rect x="323" y="234" width="9" height="62" rx="3" fill="#c99a6c"/><rect x="310" y="262" width="22" height="7" rx="3" fill="#c99a6c"/><rect x="258" y="266" width="6" height="30" fill="#c99a6c"/><rect x="304" y="266" width="6" height="30" fill="#c99a6c"/><path d="M248 250 h72 l-6 20 h-60 z" fill="#ffd6e2" stroke="#f08aa8" stroke-width="2"/><g fill="#fff" stroke="#f08aa8" stroke-width="1.2">${[256,268,280,292,304].map(x=>`<circle cx="${x}" cy="266" r="2.5"/>`).join('')}</g><ellipse cx="270" cy="248" rx="11" ry="3.5" fill="#fff" stroke="#c8c8c8" stroke-width="1.5"/><rect x="292" y="236" width="12" height="12" rx="2" fill="#8fc8ff" stroke="#5a96d8" stroke-width="1.5"/><path d="M304 240 q5 0 4 4 q-1 3 -4 2" fill="none" stroke="#5a96d8" stroke-width="1.5"/>`,
 u_bathtub:()=>`<g fill="#fff" stroke="#cde8ff" stroke-width="2">${[[24,214,9],[40,204,12],[60,212,8],[78,200,13],[98,210,9],[116,204,11],[52,196,7],[96,192,6]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><path d="M6 232 h134 l-10 50 q-4 10 -16 10 h-82 q-12 0 -16 -10 z" fill="#fff" stroke="#8fc8ff" stroke-width="3"/><path d="M14 248 h118" stroke="#cde8ff" stroke-width="3"/><rect x="2" y="226" width="142" height="10" rx="5" fill="#e6f4ff" stroke="#8fc8ff" stroke-width="2.5"/><circle cx="26" cy="294" r="5" fill="#ffd34f"/><circle cx="120" cy="294" r="5" fill="#ffd34f"/><path d="M14 226 v-20 h12" fill="none" stroke="#c0c8d0" stroke-width="5" stroke-linecap="round"/>`,
 u_sink:()=>`<ellipse cx="306" cy="96" rx="28" ry="34" fill="#dff2ff" stroke="#ffd34f" stroke-width="5"/><path d="M292 82 l12 -12 M296 94 l8 -8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="298" y="194" width="16" height="68" rx="5" fill="#fff" stroke="#9cc4dc" stroke-width="3"/><path d="M272 170 h68 q-4 28 -34 28 q-30 0 -34 -28z" fill="#fff" stroke="#9cc4dc" stroke-width="3"/><path d="M306 170 v-12 h-9" fill="none" stroke="#c0c8d0" stroke-width="4" stroke-linecap="round"/><rect x="324" y="150" width="11" height="18" rx="2" fill="#ff9ec0" stroke="#e0688f" stroke-width="1.5"/><path d="M328 150 v-10 M332 150 v-8" stroke="#8fc8ff" stroke-width="2.5" stroke-linecap="round"/>`,
 u_duck:()=>`<ellipse cx="168" cy="288" rx="16" ry="10" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/><circle cx="178" cy="274" r="9" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/><path d="M186 273 l9 2 -9 4z" fill="#ff8a3a" stroke="#e06a20" stroke-width="1"/><circle cx="180" cy="271" r="1.8" fill="#4a3a3a"/><path d="M157 284 q6 6 12 0" fill="none" stroke="#e5a91c" stroke-width="2"/>`,
 u_telescope:()=>`<path d="M292 214 L266 268 M292 214 L318 268 M292 214 L292 270" stroke="#8a6a4a" stroke-width="5" stroke-linecap="round"/><g transform="rotate(-35 292 206)"><rect x="262" y="196" width="76" height="20" rx="6" fill="#5a78c8" stroke="#3a58a8" stroke-width="3"/><rect x="330" y="191" width="14" height="30" rx="4" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/><rect x="250" y="200" width="14" height="12" rx="3" fill="#3a58a8"/></g><circle cx="292" cy="210" r="6" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><polygon points="${star(346,142,8,3)}" fill="#fff6a8"/>`,
 u_starwin:()=>`<circle cx="296" cy="62" r="40" fill="#1d2550" stroke="#fff" stroke-width="7"/><polygon points="${star(282,50,9,4)}" fill="#fff6a8"/><polygon points="${star(312,82,6,2.6)}" fill="#fff6a8"/><polygon points="${star(310,44,4,1.8)}" fill="#fff6a8"/><circle cx="282" cy="82" r="8" fill="#fff3b0"/><circle cx="286" cy="79" r="7" fill="#1d2550"/><line x1="258" y1="62" x2="334" y2="62" stroke="#fff" stroke-width="3"/><line x1="296" y1="24" x2="296" y2="100" stroke="#fff" stroke-width="3"/><circle cx="296" cy="62" r="40" fill="none" stroke="#ffd34f" stroke-width="2"/>`,
 u_throne:()=>`<path d="M142 252 V98 Q142 68 180 62 Q218 68 218 98 V252 Z" fill="#e5546a" stroke="#b83a52" stroke-width="3"/><path d="M153 240 V104 Q153 80 180 76 Q207 80 207 104 V240Z" fill="#ff8fa8"/><path d="M142 98 Q142 68 180 62 Q218 68 218 98" fill="none" stroke="#ffd34f" stroke-width="4"/><polygon points="160,66 166,44 174,58 180,36 186,58 194,44 200,66" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="180" cy="52" r="3" fill="#ff7ea6"/><rect x="136" y="228" width="88" height="22" rx="6" fill="#e5546a" stroke="#b83a52" stroke-width="3"/><rect x="124" y="196" width="28" height="14" rx="6" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/><rect x="208" y="196" width="28" height="14" rx="6" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/><rect x="140" y="248" width="10" height="20" rx="2" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><rect x="210" y="248" width="10" height="20" rx="2" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/>`,
 u_pillar:()=>[4,332].map(x=>`<rect x="${x}" y="14" width="24" height="236" fill="#fffaf0" stroke="#d8c8a8" stroke-width="2.5"/>${[0,1,2].map(i=>`<line x1="${x+6+i*6}" y1="22" x2="${x+6+i*6}" y2="244" stroke="#eee0c8" stroke-width="2"/>`).join('')}<rect x="${x-4}" y="4" width="32" height="12" rx="3" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><rect x="${x-4}" y="248" width="32" height="14" rx="3" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/>`).join(''),
});
const WALLX={
 w_tile:()=>{let s=`<rect width="360" height="200" fill="#f4fcff"/>`;for(let x=0;x<=360;x+=30)s+=`<line x1="${x}" y1="0" x2="${x}" y2="200" stroke="#d6ecf6" stroke-width="2"/>`;for(let y=0;y<=200;y+=30)s+=`<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#d6ecf6" stroke-width="2"/>`;for(let x=0,k=0;x<360;x+=30,k++)s+=`<rect x="${x+1}" y="121" width="28" height="28" fill="${k%2?'#ffd6e2':'#c8ecf8'}"/>`;return s},
 w_stone:()=>{let s=`<rect width="360" height="200" fill="#e8e3dc"/>`;for(let y=0,k=0;y<200;y+=25,k++){s+=`<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#c8c0b4" stroke-width="2.5"/>`;for(let x=k%2?24:0;x<360;x+=48)s+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+25}" stroke="#c8c0b4" stroke-width="2.5"/>`}
  [160,220].forEach(x=>{s+=`<path d="M${x} 8 h30 v84 l-15 -13 l-15 13 z" fill="#8a5ad0" stroke="#6a3ab0" stroke-width="2"/><polygon points="${star(x+15,40,9,4)}" fill="#ffd34f"/>`});return s},
 w_milky:()=>{let s=`<rect width="360" height="200" fill="#1f2a5e"/><path d="M0 170 Q120 60 360 30 L360 80 Q140 110 0 200Z" fill="#3a4a8a" opacity=".7"/>`;for(let i=0;i<70;i++){const t=i/70,x=t*360,y=185-t*150+((i*37)%30-15);s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(i%3?1.2:2)}" fill="#fff" opacity=".85"/>`}return s+NIGHT_STARS.map(([x,y],i)=>`<polygon points="${star(x,y,i%2?3:4.5,i%2?1.3:2)}" fill="#fff6a8"/>`).join('')},
 w_castle:()=>{let s=`<rect width="360" height="200" fill="#f8e6f1"/>`;for(let y=0,k=0;y<200;y+=24,k++){s+=`<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#ecd0e1" stroke-width="2"/>`;for(let x=k%2?0:30;x<360;x+=60)s+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+24}" stroke="#ecd0e1" stroke-width="2"/>`}
  s+=`<path d="M250 160 L250 78 Q290 30 330 78 L330 160 Z" fill="#cfe9ff" stroke="#fff" stroke-width="7"/><line x1="290" y1="50" x2="290" y2="160" stroke="#fff" stroke-width="4"/><line x1="250" y1="110" x2="330" y2="110" stroke="#fff" stroke-width="4"/>`;
  [150,206].forEach(x=>{s+=`<path d="M${x} 0 h26 v62 l-13 -11 l-13 11 z" fill="#ff8fb8" stroke="#e0608f" stroke-width="2"/><polygon points="${x+6},26 ${x+6},16 ${x+10},21 ${x+13},13 ${x+16},21 ${x+20},16 ${x+20},26" fill="#ffd34f"/>`});
  return s+`<rect y="176" width="360" height="24" fill="#f0d3e4"/><line x1="0" y1="176" x2="360" y2="176" stroke="#ffd34f" stroke-width="3"/>`},
 w_heart:()=>{let s=`<rect width="360" height="200" fill="#fff0f5"/>`;for(let y=18,k=0;y<200;y+=36,k++)for(let x=k%2?36:18;x<360;x+=36)s+=`<path d="M${x} ${y+6} C${x-9} ${y} ${x-7} ${y-7} ${x} ${y-2} C${x+7} ${y-7} ${x+9} ${y} ${x} ${y+6}Z" fill="#ffc9da"/>`;return s},
 w_check:()=>{let s=`<rect width="360" height="200" fill="#f2fff8"/>`;for(let x=0;x<360;x+=40)s+=`<rect x="${x}" width="20" height="200" fill="#bfeedd" opacity=".55"/>`;for(let y=0;y<200;y+=40)s+=`<rect y="${y}" width="360" height="20" fill="#bfeedd" opacity=".55"/>`;return s},
 w_leaf:()=>{let s=`<rect width="360" height="200" fill="#fbfbea"/>`;[[150,30,20],[200,90,-30],[260,40,40],[320,120,-10],[180,160,60],[300,180,20],[340,40,-40],[230,140,10],[140,110,-60]].forEach(([x,y,a])=>{s+=`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 -14 Q11 0 0 14 Q-11 0 0 -14Z" fill="#a8dc9a"/><line x1="0" y1="-12" x2="0" y2="12" stroke="#7fbf70" stroke-width="1.5"/></g>`});return s},
};
const FLOORX={
 f_numtile:()=>{let s='';const c=['#ffe3ea','#fff3c2','#dff2ff','#e6f7e0'];for(let y=200,j=0;y<300;y+=25,j++)for(let x=0,i=0;x<360;x+=30,i++){s+=`<rect x="${x}" y="${y}" width="30" height="25" fill="${c[(i+j)%4]}" stroke="#fff" stroke-width="1.5"/><text x="${x+15}" y="${y+18}" font-size="13" font-weight="800" text-anchor="middle" fill="#d8b8b8">${(i+j*3)%9+1}</text>`}return s},
 f_bathtile:()=>{let s='';for(let y=200,j=0;y<300;y+=25,j++)for(let x=0,i=0;x<360;x+=30,i++)s+=`<rect x="${x}" y="${y}" width="30" height="25" fill="${(i+j)%2?'#c8ecf8':'#f4fcff'}"/>`;return s},
 f_redcarpet:()=>{let s=`<rect y="200" width="360" height="100" fill="#e9c89d"/>`;for(let y=220;y<300;y+=20)s+=`<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#d6ae7f" stroke-width="2"/>`;return s+`<rect x="24" y="212" width="312" height="84" rx="6" fill="#d8404e" stroke="#ffd34f" stroke-width="5"/><rect x="40" y="224" width="280" height="60" rx="4" fill="none" stroke="#ffd34f" stroke-width="2" stroke-dasharray="6 5"/>`},
 f_royal:()=>{let s='';for(let y=200,j=0;y<300;y+=25,j++)for(let x=0,i=0;x<360;x+=30,i++)s+=`<rect x="${x}" y="${y}" width="30" height="25" fill="${(i+j)%2?'#f7e9f2':'#fffafd'}"/>`;
  return s+`<path d="M150 200 L210 200 L252 300 L108 300 Z" fill="#e5546a"/><path d="M150 200 L108 300 M210 200 L252 300" stroke="#ffd34f" stroke-width="4"/>`},
 f_blue:()=>{let s=`<rect y="200" width="360" height="100" fill="#c4d8f5"/>`;for(let y=214;y<300;y+=24)for(let x=(y%48?16:32);x<360;x+=32)s+=`<circle cx="${x}" cy="${y}" r="3" fill="#a5c0ea"/>`;return s},
 f_stripe:()=>{let s='';for(let y=200,k=0;y<300;y+=14,k++)s+=`<rect y="${y}" width="360" height="14" fill="${k%2?'#ffe7a8':'#fff4cf'}"/>`;return s},
};
Object.assign(FURN,{
 u_castle:()=>`<rect x="252" y="150" width="88" height="64" fill="#fff0f6" stroke="#f0a8c4" stroke-width="3"/>
  ${[254,268,282,310,324].map(x=>`<rect x="${x}" y="140" width="9" height="11" fill="#fff0f6" stroke="#f0a8c4" stroke-width="2.5"/>`).join('')}
  <rect x="238" y="128" width="26" height="86" fill="#fff0f6" stroke="#f0a8c4" stroke-width="3"/><polygon points="233,130 251,94 269,130" fill="#ff8fb8" stroke="#e0608f" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="328" y="128" width="26" height="86" fill="#fff0f6" stroke="#f0a8c4" stroke-width="3"/><polygon points="323,130 341,94 359,130" fill="#ff8fb8" stroke="#e0608f" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="280" y="116" width="32" height="36" fill="#fff0f6" stroke="#f0a8c4" stroke-width="3"/><polygon points="275,118 296,86 317,118" fill="#c3a8ff" stroke="#9b7fe0" stroke-width="2.5" stroke-linejoin="round"/>
  <line x1="296" y1="86" x2="296" y2="70" stroke="#c99a6c" stroke-width="2"/><polygon points="296,70 312,75 296,80" fill="#ffd34f"/>
  <path d="M284 214 V192 Q296 178 308 192 V214 Z" fill="#c98fb0"/><circle cx="304" cy="200" r="1.8" fill="#ffd34f"/>
  <path d="M245 160 v-8 a6 6 0 0 1 12 0 v8z M335 160 v-8 a6 6 0 0 1 12 0 v8z" fill="#9ad6ff"/>
  <path d="M296 140 C288 133 290 126 296 130 C302 126 304 133 296 140 Z" fill="#ff7ea6"/>`,
 u_carriage:()=>`<g stroke="#e5a91c" stroke-width="2.5" fill="#fff"><circle cx="22" cy="276" r="14"/><circle cx="84" cy="276" r="14"/></g><g stroke="#e5a91c" stroke-width="2">${[[22,276],[84,276]].map(([x,y])=>`<line x1="${x-10}" y1="${y}" x2="${x+10}" y2="${y}"/><line x1="${x}" y1="${y-10}" x2="${x}" y2="${y+10}"/>`).join('')}</g>
  <ellipse cx="53" cy="242" rx="46" ry="34" fill="#ffb15c" stroke="#e58a2e" stroke-width="3"/>
  <g fill="none" stroke="#e58a2e" stroke-width="2.5"><ellipse cx="53" cy="242" rx="28" ry="34"/><ellipse cx="53" cy="242" rx="10" ry="34"/></g>
  <rect x="38" y="226" width="30" height="24" rx="10" fill="#fff6d6" stroke="#e5a91c" stroke-width="2.5"/><path d="M42 238 h22 M53 228 v20" stroke="#ffd0a0" stroke-width="2"/>
  <polygon points="41,210 41,196 47,203 53,192 59,203 65,196 65,210" fill="#ffd34f" stroke="#e5a91c" stroke-width="2" stroke-linejoin="round"/>
  <path d="M84 216 q12 -10 10 -22" stroke="#7fbf70" stroke-width="3" fill="none" stroke-linecap="round"/>`,
 u_musicbox:()=>`<ellipse cx="171" cy="294" rx="24" ry="5" fill="#000" opacity=".08"/><rect x="150" y="272" width="42" height="22" rx="5" fill="#ffc2d6" stroke="#e0688f" stroke-width="2.5"/>
  <g stroke="#ffd34f" stroke-width="3">${[158,171,184].map(x=>`<line x1="${x}" y1="250" x2="${x}" y2="272"/>`).join('')}</g>
  ${[[158,262,'#fff'],[184,258,'#e3d4ff']].map(([x,y,c])=>`<ellipse cx="${x}" cy="${y}" rx="7" ry="4.5" fill="${c}" stroke="#c9a5d9" stroke-width="1.5"/><circle cx="${x+6}" cy="${y-4}" r="3.5" fill="${c}" stroke="#c9a5d9" stroke-width="1.5"/>`).join('')}
  <polygon points="144,252 171,230 198,252" fill="#ff9ec0" stroke="#e0688f" stroke-width="2.5" stroke-linejoin="round"/><path d="M146 252 q6 6 12.5 0 q6 6 12.5 0 q6 6 12.5 0 q6 6 12.5 0" fill="#fff" stroke="#e0688f" stroke-width="1.5"/>
  <polygon points="${star(171,229,6,2.6)}" fill="#ffd34f"/><circle cx="160" cy="283" r="2.5" fill="#fff"/><circle cx="171" cy="283" r="2.5" fill="#fff"/><circle cx="182" cy="283" r="2.5" fill="#fff"/>`,
 u_unipl:()=>`<ellipse cx="217" cy="297" rx="18" ry="4" fill="#000" opacity=".08"/>${['#ffb3cf','#d6c2ff','#b3dcff'].map((c,i)=>`<circle cx="${205+i*2}" cy="${252+i*8}" r="7" fill="${c}"/>`).join('')}
  <ellipse cx="218" cy="283" rx="17" ry="14" fill="#fffafd" stroke="#d9c3e6" stroke-width="2.5"/><circle cx="218" cy="260" r="14" fill="#fffafd" stroke="#d9c3e6" stroke-width="2.5"/>
  <polygon points="214,248 218,232 222,248" fill="#ffe27a" stroke="#e5a91c" stroke-width="1.5" stroke-linejoin="round"/><path d="M208 250 l-3 -9 l8 5z M228 250 l3 -9 l-8 5z" fill="#fffafd" stroke="#d9c3e6" stroke-width="1.5"/>
  <path d="M211 261 q3 -3 6 0 M220 261 q3 -3 6 0" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="210" cy="266" r="2.5" fill="#ffc2da"/><circle cx="227" cy="266" r="2.5" fill="#ffc2da"/>`,
 u_cushion:()=>`<path d="M22 299 C1 285 3 264 15 266 Q22 268 22 276 Q22 268 29 266 C41 264 43 285 22 299Z" fill="#ff9ec0" stroke="#e0688f" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 276 q2 -5 6 -5" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
 u_clock:()=>`<circle cx="136" cy="62" r="14" fill="#fff" stroke="#c99a6c" stroke-width="3.5"/><g stroke="${INK}" stroke-width="2" stroke-linecap="round"><line x1="136" y1="62" x2="136" y2="53"/><line x1="136" y1="62" x2="142" y2="65"/></g><circle cx="136" cy="62" r="1.8" fill="#ff7ea6"/>${[0,90,180,270].map(a=>`<circle cx="${(136+10*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(62+10*Math.sin(a*Math.PI/180)).toFixed(1)}" r="1.3" fill="#c99a6c"/>`).join('')}`,
 u_cactus:()=>`<ellipse cx="138" cy="184" rx="8" ry="17" fill="#8ed08a" stroke="#5fae5b" stroke-width="2.5"/><path d="M131 186 q-8 0 -8 -10" stroke="#5fae5b" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M131 186 q-8 0 -8 -10" stroke="#8ed08a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="138" cy="166" r="4" fill="#ff8fb1"/>
  <path d="M126 198 L150 198 L146 214 L130 214 Z" fill="#8fc8ff" stroke="#5a96d8" stroke-width="2.5" stroke-linejoin="round"/>`,
 u_cake:()=>`<ellipse cx="340" cy="296" rx="19" ry="4" fill="#fff" stroke="#e8dada" stroke-width="2"/><rect x="326" y="274" width="28" height="20" rx="3" fill="#fff8ee" stroke="#ebd6c0" stroke-width="2"/><rect x="326" y="282" width="28" height="4" fill="#ff9ec0"/>
  <path d="M325 276 q3.5 5 7 0 q3.5 5 7 0 q3.5 5 7 0 q3.5 5 7 0" fill="#fff" stroke="#ebd6c0" stroke-width="1.5"/><path d="M340 264 q-6 2 -5 8 q5 4 10 0 q1 -6 -5 -8z" fill="#ff5a6e"/><path d="M337 263 l3 3 l3 -3" stroke="#6fc27a" stroke-width="2" fill="none"/>`,
 u_flowerbox:()=>`${[38,51,64,77,90,103].map((x,i)=>`<path d="M${x} 118 v-8" stroke="#6fc27a" stroke-width="2.5"/><g fill="${['#ff8fb1','#ffd34f','#fff','#c3a8ff','#ff9e7a','#8fc8ff'][i]}">${[0,72,144,216,288].map(a=>`<circle cx="${(x+4*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(106+4*Math.sin(a*Math.PI/180)).toFixed(1)}" r="3.2"/>`).join('')}</g><circle cx="${x}" cy="106" r="2" fill="#ff9e3d"/>`).join('')}
  <rect x="28" y="116" width="90" height="16" rx="3" fill="#c99a6c" stroke="#a87a4c" stroke-width="2"/>`,
});

/* ---------- 📖 こくご テストの ごほうびの え ---------- */
const sakura=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${[0,72,144,216,288].map(a=>`<ellipse cx="0" cy="-6" rx="4.2" ry="6.5" fill="#ffc2d6" stroke="#f08aa8" stroke-width="1" transform="rotate(${a})"/>`).join('')}<circle r="2.4" fill="#ffd34f"/></g>`;
Object.assign(OUTFIT,{
 o_hakama:`<path d="M72 160 Q100 152 128 160 L130 192 L70 192 Z" fill="#ffd6e2" stroke="#f08aa8" stroke-width="3" stroke-linejoin="round"/>
  <path d="M86 158 L100 182 L114 158" fill="none" stroke="#fff" stroke-width="4"/>
  <path d="M68 186 L132 186 L146 224 Q100 232 54 224 Z" fill="#8e5bb5" stroke="#6c3f92" stroke-width="3" stroke-linejoin="round"/>
  <g stroke="#6c3f92" stroke-width="2"><line x1="86" y1="190" x2="80" y2="226"/><line x1="100" y1="190" x2="100" y2="228"/><line x1="114" y1="190" x2="120" y2="226"/></g>
  <path d="M100 188 l-11 -7 v14z M100 188 l11 -7 v14z" fill="#ff8fb1"/><circle cx="100" cy="188" r="3.5" fill="#ff6f9a"/>`,
 o_yukata:`<path d="M70 160 Q100 152 130 160 L140 220 Q100 228 60 220 Z" fill="#7fb0e6" stroke="#4f86c6" stroke-width="3" stroke-linejoin="round"/>
  <path d="M86 158 L100 180 L114 158" fill="none" stroke="#fff" stroke-width="4"/>
  <rect x="66" y="184" width="68" height="13" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><path d="M128 190 l14 -8 v18z" fill="#ff8fb1" stroke="#e0688f" stroke-width="1.5"/>
  ${[[78,208],[120,212],[100,172],[86,170]].map(([x,y])=>sakura(x,y,.8).replace(/#ffc2d6/g,'#fff').replace(/#f08aa8/g,'#cfe3ff')).join('')}`,
 o_sweater:`<path d="M68 160 Q100 152 132 160 L136 206 Q100 214 64 206 Z" fill="#ff9e7a" stroke="#e07a56" stroke-width="3" stroke-linejoin="round"/>
  <path d="M65 200 Q100 208 135 200 L136 208 Q100 216 64 208 Z" fill="#ffb89a" stroke="#e07a56" stroke-width="2"/>
  <path d="M100 176 Q90 170 80 174 V194 Q90 190 100 196 Q110 190 120 194 V174 Q110 170 100 176 Z" fill="#fff" stroke="#e07a56" stroke-width="2" stroke-linejoin="round"/><line x1="100" y1="176" x2="100" y2="196" stroke="#e07a56" stroke-width="2"/>
  <path d="M84 180 h10 M84 185 h10 M106 180 h10 M106 185 h10" stroke="#ffb89a" stroke-width="1.5"/>`,
});
Object.assign(HAT,{
 h_sakura:`${sakura(128,62,1.1)}${sakura(142,74,.85)}${sakura(116,52,.75)}`,
 h_grad:`<path d="M70 48 V64 Q100 74 130 64 V48" fill="#3d3a55" stroke="#2a2840" stroke-width="2.5"/><path d="M100 22 L156 40 L100 58 L44 40 Z" fill="#4a4766" stroke="#2a2840" stroke-width="2.5" stroke-linejoin="round"/><path d="M100 40 L146 52 V72" stroke="#ffd34f" stroke-width="2.5" fill="none"/><path d="M142 72 h8 l-2 10 h-4z" fill="#ffd34f"/><circle cx="100" cy="40" r="3" fill="#ffd34f"/>`,
 h_headphone:`<path d="M46 108 Q46 40 100 40 Q154 40 154 108" fill="none" stroke="#ff8fb1" stroke-width="7" stroke-linecap="round"/><g fill="#ff8fb1" stroke="#e0688f" stroke-width="2.5"><rect x="34" y="92" width="20" height="32" rx="9"/><rect x="146" y="92" width="20" height="32" rx="9"/></g><path d="M44 102 v12 M156 102 v12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
});
Object.assign(ACC,{
 a_pencil:`<g transform="translate(44 164) rotate(-30)"><rect x="-6" y="-30" width="12" height="46" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><line x1="0" y1="-30" x2="0" y2="16" stroke="#f0c03c" stroke-width="2"/><polygon points="-6,-30 6,-30 0,-44" fill="#f5d6a8" stroke="#d9b07a" stroke-width="2" stroke-linejoin="round"/><polygon points="-2,-38 2,-38 0,-44" fill="${INK}"/><rect x="-6" y="16" width="12" height="5" fill="#c9c9d4"/><rect x="-6" y="21" width="12" height="8" rx="3" fill="#ff9ec0"/></g>`,
 a_brush:`<g transform="translate(154 178) rotate(28)"><rect x="-3.5" y="-34" width="7" height="44" rx="3" fill="#c99a6c" stroke="#a87a4c" stroke-width="1.5"/><path d="M-4 10 Q-6 20 0 30 Q6 20 4 10 Z" fill="#3d3a44"/><rect x="-4.5" y="6" width="9" height="5" fill="#e5a91c"/></g>`,
 a_fan:`<g transform="translate(154 178)"><path d="M0 12 L-24 -14 A34 34 0 0 1 24 -14 Z" fill="#ff9ec0" stroke="#e0688f" stroke-width="2.5" stroke-linejoin="round"/>${[-18,-9,0,9,18].map(x=>`<line x1="0" y1="12" x2="${x}" y2="${-20+Math.abs(x)*.3}" stroke="#fff" stroke-width="1.5"/>`).join('')}${sakura(-6,-12,.6)}${sakura(10,-6,.5)}<circle cx="0" cy="12" r="3" fill="#e5a91c"/></g>`,
 a_scroll:`<g transform="translate(152 196) rotate(-8)"><rect x="-18" y="-11" width="36" height="22" fill="#fff6dc" stroke="#d9b07a" stroke-width="2"/><rect x="-22" y="-14" width="6" height="28" rx="3" fill="#c9503f"/><rect x="16" y="-14" width="6" height="28" rx="3" fill="#c9503f"/><path d="M-10 -5 h20 M-10 0 h16 M-10 5 h18" stroke="#8a7a6a" stroke-width="2" stroke-linecap="round"/></g>`,
 a_mic:`<g transform="translate(46 168) rotate(-25)"><rect x="-4" y="-6" width="8" height="34" rx="4" fill="#8f8fa0" stroke="#6d6d80" stroke-width="1.5"/><circle cx="0" cy="-14" r="11" fill="#d8d8e4" stroke="#8f8fa0" stroke-width="2.5"/><path d="M-7 -18 h14 M-8 -13 h16 M-7 -8 h14" stroke="#b0b0c0" stroke-width="1.5"/><rect x="-6" y="-4" width="12" height="5" fill="#ff8fb1"/></g>`,
 a_kioku:`<g stroke-linejoin="round" stroke-linecap="round"><path d="M62 105 L45 97 M138 105 L155 97" stroke="#c8901a" stroke-width="4.5" fill="none"/><path d="M95 106 Q100 100 105 106" stroke="#c8901a" stroke-width="4.5" fill="none"/><g fill="#bfe9ff" fill-opacity=".3" stroke="#f2b51d" stroke-width="5"><circle cx="78" cy="110" r="17"/><circle cx="122" cy="110" r="17"/></g><g fill="none" stroke="#fff" stroke-width="3" opacity=".9"><path d="M67 106 Q70 98 77 97"/><path d="M111 106 Q114 98 121 97"/></g><polygon points="${star(144,92,8,3.4)}" fill="#ff8fb1" stroke="#d85a86" stroke-width="1.5"/></g>`,
 a_glasses:`<g fill="#fff" fill-opacity=".18" stroke="#7a5a48" stroke-width="3.5"><circle cx="79" cy="110" r="15"/><circle cx="121" cy="110" r="15"/></g><path d="M94 108 Q100 102 106 108 M64 106 L48 100 M136 106 L152 100" fill="none" stroke="#7a5a48" stroke-width="3.5" stroke-linecap="round"/>`,
});
Object.assign(WALLX,{
 w_washi:()=>{let s=`<rect width="360" height="200" fill="#fff4f2"/>`;[[150,30],[210,80],[290,30],[330,120],[170,150],[250,170],[230,30],[310,80]].forEach(([x,y],i)=>{s+=sakura(x,y,i%2?.9:1.2)});
  [[180,60],[270,110],[200,120],[320,170],[150,95]].forEach(([x,y])=>{s+=`<circle cx="${x}" cy="${y}" r="2.5" fill="#f3cf6a"/>`});return s},
 w_board:()=>`<rect width="360" height="200" fill="#fff1dc"/><rect y="150" width="360" height="50" fill="#ffe6c4"/><line x1="0" y1="150" x2="360" y2="150" stroke="#f3cf9f" stroke-width="3"/>
  <rect x="146" y="20" width="196" height="108" rx="6" fill="#3e7d5c" stroke="#b5875a" stroke-width="7"/><rect x="170" y="126" width="148" height="6" rx="2" fill="#b5875a"/>
  <text x="190" y="66" font-size="30" font-weight="800" fill="#fff" opacity=".9">あいう</text><polygon points="${star(306,56,14,6)}" fill="none" stroke="#ffe27a" stroke-width="3"/>
  <path d="M190 96 q20 -14 40 0 t40 0" fill="none" stroke="#ffc2d6" stroke-width="3" stroke-linecap="round"/><rect x="290" y="120" width="14" height="5" rx="2" fill="#fff"/>`,
});
Object.assign(FLOORX,{
 f_tatami:()=>{let s='';for(let x=0;x<360;x+=120)for(let y=200;y<300;y+=50)s+=`<rect x="${x}" y="${y}" width="120" height="50" fill="#d9e3a5" stroke="#6d8a4a" stroke-width="3"/>${[1,2,3,4,5,6,7,8,9,10].map(k=>`<line x1="${x+k*11}" y1="${y+3}" x2="${x+k*11}" y2="${y+47}" stroke="#c6d38e" stroke-width="1.2"/>`).join('')}`;return s},
});
Object.assign(FURN,{
 u_globe:()=>`<ellipse cx="240" cy="212" rx="14" ry="4" fill="#c99a6c"/><rect x="238" y="196" width="4" height="16" fill="#c99a6c"/><path d="M220 178 A20 20 0 0 0 252 196" fill="none" stroke="#e5a91c" stroke-width="3"/>
  <circle cx="238" cy="176" r="16" fill="#8fc8ff" stroke="#5a96d8" stroke-width="2.5"/><path d="M228 168 q6 -4 10 2 q-2 6 -8 6 q-4 -2 -2 -8z M242 176 q8 -2 8 6 q-4 6 -10 2z M236 186 q4 -2 6 2 q-3 2 -6 -2z" fill="#9fdc8f"/>`,
 u_lantern:()=>`<line x1="343" y1="0" x2="343" y2="16" stroke="#8a6a4a" stroke-width="2"/><rect x="335" y="15" width="16" height="5" rx="2" fill="#3d3a44"/><ellipse cx="343" cy="38" rx="13" ry="19" fill="#ff6f5a" stroke="#d9473a" stroke-width="2"/>
  <path d="M331 32 h24 M331 44 h24" stroke="#d9473a" stroke-width="1.5"/><rect x="335" y="56" width="16" height="5" rx="2" fill="#3d3a44"/><path d="M343 61 v8" stroke="#ffd34f" stroke-width="3"/>
  <text x="343" y="43" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">ぶん</text>`,
 u_books:()=>`<rect x="152" y="288" width="40" height="10" rx="2" fill="#8fc8ff" stroke="#5a96d8" stroke-width="2"/><rect x="156" y="279" width="34" height="9" rx="2" fill="#ff9ec0" stroke="#e0688f" stroke-width="2"/><rect x="153" y="270" width="36" height="9" rx="2" fill="#b6ec9c" stroke="#7fbf70" stroke-width="2"/>
  <path d="M190 291 h-6 M188 282 h-5" stroke="#fff" stroke-width="1.5"/><circle cx="171" cy="262" r="7" fill="#ff6f6f"/><path d="M171 255 q2 -4 5 -4" stroke="#6fc27a" stroke-width="2" fill="none"/>`,
});

/* ---------- 🔤 えいご テストの ごほうびの え ---------- */
const abcTxt=(x,y,t,sz,col,stroke)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="M PLUS Rounded 1c, sans-serif" font-weight="800" font-size="${sz}" fill="${col}"${stroke?` stroke="${stroke}" stroke-width="1.5" paint-order="stroke"`:''}>${t}</text>`;
Object.assign(ACC,{
 a_abcballoon:`<g stroke="#b9a5a5" stroke-width="2" fill="none"><path d="M146 184 Q160 120 168 60"/><path d="M146 184 Q176 130 186 84"/><path d="M146 184 Q156 110 150 34"/></g>
  ${[[168,46,'#ff8fb1','A'],[186,72,'#8fc8ff','B'],[150,20,'#ffd34f','C']].map(([x,y,c,t])=>`<ellipse cx="${x}" cy="${y}" rx="15" ry="18" fill="${c}" stroke="#fff" stroke-width="2"/>${abcTxt(x,y+6,t,16,'#fff')}`).join('')}`,
 a_dict:`<g transform="translate(150 196) rotate(-10)"><rect x="-17" y="-16" width="34" height="30" rx="3" fill="#4a6fb5" stroke="#365a9c" stroke-width="2.5"/><rect x="-14" y="-13" width="4" height="24" fill="#ffd34f"/>${abcTxt(4,4,'ABC',11,'#fff')}</g>`,
 a_teacup:`<g transform="translate(150 198)"><path d="M-14 -8 h26 l-3 14 q-10 6 -20 0 z" fill="#fff" stroke="#9ec3e0" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 -5 q9 0 7 7 q-2 5 -9 3" fill="none" stroke="#9ec3e0" stroke-width="2.5"/><ellipse cx="0" cy="-8" rx="13" ry="3" fill="#c98f55"/><circle cx="-6" cy="0" r="2" fill="#ff8fb1"/><circle cx="2" cy="2" r="2" fill="#ff8fb1"/><ellipse cx="0" cy="10" rx="18" ry="3.5" fill="#fff" stroke="#9ec3e0" stroke-width="2"/></g>`,
 a_cookie:`<g transform="translate(40 176)"><circle r="15" fill="#e8b46a" stroke="#c98f3a" stroke-width="2.5"/>${[[-6,-5],[5,-7],[2,4],[-7,6],[8,3]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4" fill="#6a4020"/>`).join('')}</g>`,
});
Object.assign(HAT,{
 h_abccap:`<path d="M58 72 Q58 32 100 32 Q142 32 142 72 Z" fill="#4f8fff" stroke="#2a5fd9" stroke-width="3" stroke-linejoin="round"/><path d="M120 68 Q152 62 172 72 Q152 80 120 74 Z" fill="#4f8fff" stroke="#2a5fd9" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="32" r="4.5" fill="#2a5fd9"/>${abcTxt(98,62,'ABC',17,'#fff')}`,
 h_tophat:`<ellipse cx="100" cy="58" rx="50" ry="10" fill="#3a3550" stroke="#252238" stroke-width="3"/><rect x="72" y="14" width="56" height="44" rx="4" fill="#3a3550" stroke="#252238" stroke-width="3"/><rect x="72" y="44" width="56" height="9" fill="#e5546a"/><polygon points="${star(116,30,5,2.2)}" fill="#ffd34f"/>`,
});
Object.assign(OUTFIT,{
 o_abcshirt:`<path d="M70 160 Q100 152 130 160 L136 206 Q100 214 64 206 Z" fill="#fff6d6" stroke="#e5b82c" stroke-width="3" stroke-linejoin="round"/><path d="M88 158 Q100 166 112 158" fill="none" stroke="#e5b82c" stroke-width="3"/>${abcTxt(84,194,'A',16,'#ff6f8a')}${abcTxt(100,194,'B',16,'#4f8fff')}${abcTxt(116,194,'C',16,'#3cb371')}`,
 o_tartan:`<path d="M72 160 Q100 152 128 160 L148 216 Q100 230 52 216 Z" fill="#d94c4c" stroke="#a83232" stroke-width="3" stroke-linejoin="round"/>
  <g stroke="#2a3a6a" stroke-width="3" opacity=".55">${[78,94,110,126].map(x=>`<line x1="${x}" y1="158" x2="${x+(x-100)*0.4}" y2="222"/>`).join('')}${[176,192,208].map(y=>`<line x1="${70-(y-160)*0.3}" y1="${y}" x2="${130+(y-160)*0.3}" y2="${y}"/>`).join('')}</g>
  <g stroke="#ffd34f" stroke-width="1.2" opacity=".8">${[86,118].map(x=>`<line x1="${x}" y1="158" x2="${x+(x-100)*0.4}" y2="222"/>`).join('')}</g><path d="M88 158 Q100 168 112 158" fill="#fff" stroke="#a83232" stroke-width="2"/>`,
});
Object.assign(WALLX,{
 w_abc:()=>{let s=`<rect width="360" height="200" fill="#fffbea"/>`;const L='ABCDEFGHIJKLMNOPQRSTUVWXYZ',c=['#ff8fb1','#8fc8ff','#ffd34f','#8fe0a8','#c3a8ff','#ff9e6a'];
  for(let i=0;i<20;i++){const x=152+(i%5)*44+((i*13)%9-4),y=30+Math.floor(i/5)*42+((i*7)%11-5),t=L[(i*7)%26];s+=`<text x="${x}" y="${y}" text-anchor="middle" font-family="M PLUS Rounded 1c, sans-serif" font-weight="800" font-size="${18+(i%3)*6}" fill="${c[i%6]}" transform="rotate(${(i%5-2)*8} ${x} ${y})">${t}</text>`}return s},
});
Object.assign(FLOORX,{
 f_abcrug:()=>{let s=`<rect y="200" width="360" height="100" fill="#e9c89d"/><rect x="40" y="212" width="280" height="80" rx="12" fill="#ffe3ec" stroke="#ff8fb1" stroke-width="4"/>`;const L='ABCDEFGH',c=['#ff6f8a','#4f8fff','#3cb371','#ffb020'];
  for(let i=0;i<8;i++){const x=72+i*31,y=258+(i%2?10:-8);s+=`<text x="${x}" y="${y}" text-anchor="middle" font-family="M PLUS Rounded 1c, sans-serif" font-weight="800" font-size="24" fill="${c[i%4]}">${L[i]}</text>`}return s},
});
Object.assign(FURN,{
 u_abcblocks:()=>`<ellipse cx="254" cy="252" rx="26" ry="4" fill="#000" opacity=".08"/>${[[232,226,'#ff8fb1','A'],[256,226,'#8fc8ff','B'],[244,204,'#ffd34f','C']].map(([x,y,c,t])=>`<rect x="${x}" y="${y}" width="22" height="22" rx="3" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${x+11}" y="${y+17}" text-anchor="middle" font-family="M PLUS Rounded 1c, sans-serif" font-weight="800" font-size="16" fill="#fff">${t}</text>`).join('')}`,
 u_tower:()=>`<ellipse cx="142" cy="216" rx="16" ry="3" fill="#000" opacity=".08"/><rect x="132" y="160" width="20" height="56" fill="#e3c08a" stroke="#b8946a" stroke-width="2"/><rect x="130" y="152" width="24" height="10" fill="#d9b070" stroke="#b8946a" stroke-width="2"/><polygon points="130,152 142,136 154,152" fill="#8a6a9a" stroke="#6a4a7a" stroke-width="2" stroke-linejoin="round"/>
  <circle cx="142" cy="172" r="7" fill="#fff" stroke="#b8946a" stroke-width="1.5"/><line x1="142" y1="172" x2="142" y2="167" stroke="#4b3a3a" stroke-width="1.5"/><line x1="142" y1="172" x2="146" y2="173" stroke="#4b3a3a" stroke-width="1.5"/>
  ${[188,202].map(y=>`<rect x="137" y="${y}" width="4" height="8" fill="#9ad6ff"/><rect x="143" y="${y}" width="4" height="8" fill="#9ad6ff"/>`).join('')}`,
});

/* ---------- 🌈 ゆめの ごほうび・🔒 ひみつの なかま の え（オリジナル） ---------- */
// ハート（まんなか x,y・おおきさ r）
const heartP=(x,y,r)=>`M${x} ${y+r} C${x-r*1.7} ${y-r*.1} ${x-r*.75} ${y-r*1.35} ${x} ${y-r*.35} C${x+r*.75} ${y-r*1.35} ${x+r*1.7} ${y-r*.1} ${x} ${y+r}Z`;
const sparkle=(x,y,r,c='#fff6a8')=>`<path d="M${x} ${y-r} Q${x} ${y} ${x+r} ${y} Q${x} ${y} ${x} ${y+r} Q${x} ${y} ${x-r} ${y} Q${x} ${y} ${x} ${y-r}Z" fill="${c}"/>`;
// あたまの まわりの もこもこ（ひつじ）
const ring=(n,a0,a1,R,f)=>{let s='';for(let i=0;i<n;i++){const a=(a0+(a1-a0)*i/(n-1))*Math.PI/180;s+=f(100+R*Math.cos(a),108+R*Math.sin(a),a)}return s};
const fr=(v)=>v.toFixed(1);
// へんしんドレスの かたち（いろ ちがい）
const magicDress=(c)=>`<path d="M78 158 Q100 150 122 158 L120 190 L80 190 Z" fill="${c.top}" stroke="${c.line}" stroke-width="3"/>
 <path d="M80 186 Q100 194 120 186 L154 220 Q100 238 46 220 Z" fill="${c.skirt}" stroke="${c.line}" stroke-width="3"/>
 <path d="M86 189 Q100 196 114 189 L130 214 Q100 224 70 214 Z" fill="${c.inner}" opacity=".9"/>
 <path d="M48 219 q8.5 8 17 0 q8.5 8 17 0 q8.5 8 17 0 q8.5 8 17 0 q8.5 8 17 0 q8.5 8 17 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
 <path d="M100 166 C86 152 70 156 74 168 C76 176 90 174 100 166 C110 174 124 176 126 168 C130 156 114 152 100 166Z" fill="${c.bow}" stroke="${c.line}" stroke-width="2.5" stroke-linejoin="round"/>
 <path d="M96 168 L86 190 L93 188 L96 194 Z M104 168 L114 190 L107 188 L104 194 Z" fill="${c.bow}" stroke="${c.line}" stroke-width="2" stroke-linejoin="round"/>
 ${c.gem}${sparkle(66,206,6)}${sparkle(134,204,6)}${sparkle(100,222,4.5)}`;
Object.assign(OUTFIT,{
 o_heartdress:magicDress({top:'#ff8fc0',skirt:'#ffc2dc',inner:'#fff',line:'#e8659f',bow:'#ff5c9a',
  gem:`<path d="${heartP(100,167,7)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><circle cx="98" cy="164" r="1.8" fill="#fff"/>`}),
 o_moondress:magicDress({top:'#a993f5',skirt:'#d9ccff',inner:'#eef0ff',line:'#7f68d6',bow:'#7fb2ff',
  gem:`<circle cx="100" cy="167" r="8" fill="#ffe27a" stroke="#e5a91c" stroke-width="2"/><circle cx="104" cy="164" r="7" fill="#7fb2ff"/>`})
  +`<g fill="#fff6a8">${[[62,198],[138,196],[84,212],[118,212]].map(([x,y])=>`<polygon points="${star(x,y,4.5,2)}"/>`).join('')}</g>`,
 o_idol:`<path d="M78 158 Q100 150 122 158 L120 188 L80 188 Z" fill="#6fd6c8" stroke="#3fae9f" stroke-width="3"/>
  <path d="M82 186 Q100 192 118 186 L146 212 Q100 226 54 212 Z" fill="#ff9ec7" stroke="#e8659f" stroke-width="3"/>
  <path d="M74 200 Q100 208 126 200 L150 222 Q100 236 50 222 Z" fill="#9be6dc" stroke="#3fae9f" stroke-width="3"/>
  <rect x="80" y="182" width="40" height="8" rx="3" fill="#fff"/><path d="M100 186 l-10 -7 v14z M100 186 l10 -7 v14z" fill="#ff5c9a"/>
  <polygon points="${star(100,166,8,3.5)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2" stroke-linejoin="round"/>
  ${sparkle(62,212,5)}${sparkle(138,212,5)}${sparkle(100,230,4)}`,
 o_queen:`<path d="M78 156 Q100 148 122 156 L119 190 L81 190 Z" fill="#fff4d6" stroke="#e5b95a" stroke-width="3"/>
  ${RB.map((c,i)=>`<path d="M${80-i*6} ${186+i*7} Q100 ${194+i*7} ${120+i*6} ${186+i*7} L${124+i*6+(i===5?30:0)} ${193+i*7+(i===5?16:0)} Q100 ${203+i*7+(i===5?14:0)} ${76-i*6-(i===5?30:0)} ${193+i*7+(i===5?16:0)} Z" fill="${c}"/>`).join('')}
  <path d="M80 186 Q100 194 120 186 L158 226 Q100 242 42 226 Z" fill="none" stroke="#e5b95a" stroke-width="3"/>
  <path d="M84 156 L100 174 L116 156" fill="none" stroke="#e5b95a" stroke-width="3"/>
  <circle cx="100" cy="170" r="6" fill="#ff7ea6" stroke="#e5a91c" stroke-width="2"/>
  <g fill="#fff">${[[64,214],[100,226],[136,214],[82,200],[118,200]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>
  ${sparkle(50,204,6)}${sparkle(150,202,6)}`
});
Object.assign(HAT,{
 h_heartbow:`<g transform="translate(130 58) rotate(14)"><path d="M0 0 C-14 -26 -40 -22 -36 -2 C-34 12 -12 10 0 0 C12 10 34 12 36 -2 C40 -22 14 -26 0 0Z" fill="#ff6fa8" stroke="#e0487f" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M-4 4 L-14 24 L-8 22 L-6 28 Z M4 4 L14 24 L8 22 L6 28 Z" fill="#ff6fa8" stroke="#e0487f" stroke-width="2" stroke-linejoin="round"/>
  <path d="${heartP(0,0,8)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><circle cx="-2" cy="-3" r="2" fill="#fff"/>
  <path d="M-36 -10 q-10 -8 -6 4 q-8 2 4 6z M36 -10 q10 -8 6 4 q8 2 -4 6z" fill="#fff" stroke="#f0a8c4" stroke-width="1.5"/></g>${sparkle(160,40,6)}${sparkle(98,46,4)}`,
 h_startiara:`<path d="M70 62 Q100 44 130 62 L126 52 Q100 38 74 52 Z" fill="#e3ecf5" stroke="#a9b7c9" stroke-width="2.5" stroke-linejoin="round"/>
  <polygon points="${star(100,34,15,6.5)}" fill="#fff3a0" stroke="#e5b95a" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="81" cy="50" r="4" fill="#9ad6ff" stroke="#fff" stroke-width="1.5"/><circle cx="119" cy="50" r="4" fill="#ffb1d6" stroke="#fff" stroke-width="1.5"/>
  <circle cx="100" cy="33" r="3" fill="#ff7ea6"/>${sparkle(72,30,6)}${sparkle(130,26,5)}${sparkle(140,48,3.5,'#fff')}`
});
Object.assign(ACC,{
 a_compact:`<g transform="translate(156 168) rotate(-12)"><path d="${heartP(0,0,16)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="3"/><path d="${heartP(0,-1,11)}" fill="#ff8fc0"/><circle cx="-4" cy="-6" r="3" fill="#fff"/><polygon points="${star(0,0,5,2.2)}" fill="#fff"/></g>
  ${sparkle(176,140,7)}${sparkle(138,148,5)}${sparkle(184,176,4)}`,
 a_dreamrod:`<line x1="56" y1="188" x2="30" y2="118" stroke="#ffb1d6" stroke-width="6" stroke-linecap="round"/><line x1="56" y1="188" x2="30" y2="118" stroke="#fff" stroke-width="2" stroke-dasharray="4 6" stroke-linecap="round"/>
  <path d="M28 110 q-20 -16 -24 4 q-10 6 6 10 z M32 110 q20 -16 24 4 q10 6 -6 10 z" fill="#fff" stroke="#b9d8f5" stroke-width="2"/>
  <path d="${heartP(30,104,13)}" fill="#ff6fa8" stroke="#e0487f" stroke-width="2.5"/><circle cx="26" cy="99" r="3" fill="#fff"/>
  <polygon points="${star(30,84,8,3.5)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2" stroke-linejoin="round"/>
  ${sparkle(8,86,6)}${sparkle(54,96,5)}${sparkle(14,136,4)}`
});
Object.assign(CH,{
 c_sheep:{body:'#fffaf2',line:'#cdb79c',
  back:`${ring(11,-168,-12,60,(x,y)=>`<circle cx="${fr(x)}" cy="${fr(y)}" r="15" fill="#fffaf2" stroke="#cdb79c" stroke-width="3"/>`)}
   <g fill="#fffaf2" stroke="#cdb79c" stroke-width="3"><circle cx="134" cy="214" r="9"/></g>`,
  belly:`<g fill="#fff" opacity=".9">${[[86,176],[114,176],[100,196],[80,198],[120,198]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g>`,
  front:`<g fill="#ffd6e6" stroke="#e48fb4" stroke-width="3"><circle cx="40" cy="104" r="13"/><circle cx="160" cy="104" r="13"/></g><g fill="none" stroke="#e48fb4" stroke-width="3" stroke-linecap="round"><path d="M40 98 a6 6 0 1 1 -5 8"/><path d="M160 98 a6 6 0 1 0 5 8"/></g>
   <g fill="#e9defa" stroke="#c9b6ee" stroke-width="2.5"><circle cx="86" cy="56" r="12"/><circle cx="114" cy="56" r="12"/><circle cx="100" cy="50" r="14"/></g>${sparkle(100,50,5,'#fff')}`,
  blush:'#ffb3d1',cheek:12,bigEyes:true,nose:'#f2a0b8'},
 c_poodle:{body:'#b07a55',line:'#7e5135',
  back:`<circle cx="148" cy="210" r="11" fill="#b07a55" stroke="#7e5135" stroke-width="3"/>`,
  belly:`<ellipse cx="100" cy="196" rx="24" ry="22" fill="#d8a985"/>`,
  front:`<g fill="#b07a55" stroke="#7e5135" stroke-width="3">${[[46,104],[40,124],[48,144],[154,104],[160,124],[152,144],[86,54],[114,54],[100,46]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i>5?(i===8?17:14):15}"/>`).join('')}</g>
   <ellipse cx="100" cy="132" rx="24" ry="16" fill="#d8a985"/>
   <g transform="translate(100 34)"><path d="M0 0 L-16 -10 L-16 10 Z M0 0 L16 -10 L16 10 Z" fill="#ff7ea6" stroke="#e05a86" stroke-width="2.5" stroke-linejoin="round"/><circle r="5" fill="#ff9ec0" stroke="#e05a86" stroke-width="2"/></g>`,
  nose:'#4a2c1e',blush:'#ff9fb0',bigEyes:true},
 c_lily:{body:'#ffeadf',line:'#ebb7a0',
  back:`<circle cx="100" cy="106" r="62" fill="#ffb3d9" stroke="#e98bbd" stroke-width="3"/>
   ${[1,-1].map(d=>`<g ${d<0?'transform="translate(200 0) scale(-1 1)"':''}><path d="M60 62 C24 54 2 96 12 138 C18 162 6 184 18 206 C30 228 62 218 54 196 C48 180 62 166 56 144 C50 120 58 96 74 80 Z" fill="#ffb3d9" stroke="#e98bbd" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 108 C18 128 22 148 32 160 M30 186 C26 196 30 206 38 210" fill="none" stroke="#ffd9ec" stroke-width="4" stroke-linecap="round"/></g>`).join('')}`,
  belly:`<path d="M78 160 Q100 152 122 160 L120 190 L80 190 Z" fill="#ffc2dc" stroke="#ec8fbf" stroke-width="3"/>
   <path d="M80 186 Q100 194 120 186 L156 222 Q100 238 44 222 Z" fill="#e6d9ff" stroke="#a98be8" stroke-width="3"/>
   <path d="M86 190 Q100 197 114 190 L136 218 Q100 230 64 218 Z" fill="#ffd6ea"/>
   <path d="M46 221 q9 8 18 0 q9 8 18 0 q9 8 18 0 q9 8 18 0 q9 8 18 0 q9 8 18 0" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
   <path d="${heartP(100,170,7)}" fill="#ff6fae" stroke="#e0487f" stroke-width="2"/><circle cx="98" cy="167" r="1.8" fill="#fff"/>
   <g fill="#fff">${[[70,206],[100,214],[130,206],[86,224],[114,224]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.4"/>`).join('')}</g>${sparkle(60,200,5)}${sparkle(140,198,5)}`,
  front:`<path d="M40 106 C38 60 68 40 100 40 C132 40 162 60 160 106 C152 90 142 80 130 76 C126 90 114 94 104 80 C96 94 84 94 76 78 C64 82 50 92 40 106 Z" fill="#ffb3d9" stroke="#e98bbd" stroke-width="3" stroke-linejoin="round"/>
   <path d="M70 58 Q84 48 98 50" fill="none" stroke="#ffd9ec" stroke-width="4" stroke-linecap="round"/>
   <path d="M74 50 L74 30 L86 40 L100 18 L114 40 L126 30 L126 50 Q100 42 74 50 Z" fill="#ffe27a" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/>
   <path d="${heartP(100,36,7)}" fill="#ff6fae" stroke="#e0487f" stroke-width="1.5"/><circle cx="74" cy="30" r="3" fill="#9ad6ff"/><circle cx="126" cy="30" r="3" fill="#9ad6ff"/><circle cx="100" cy="17" r="3" fill="#fff"/>
   ${[1,-1].map(d=>`<g transform="${d<0?'translate(200 0) scale(-1 1) ':''}translate(50 66) rotate(-28)"><path d="M0 0 L-15 -11 L-15 11 Z M0 0 L15 -11 L15 11 Z" fill="#c7a8ff" stroke="#9a78e6" stroke-width="2.5" stroke-linejoin="round"/><circle r="5" fill="#e2d2ff" stroke="#9a78e6" stroke-width="2"/></g>`).join('')}
   ${sparkle(146,26,6)}${sparkle(54,32,4)}`,
  blush:'#ffa9c9',cheek:11,bigEyes:true},
 c_starfox:{body:'#d9cbff',line:'#a08ad6',
  back:`<path d="M134 208 Q190 206 178 150 Q170 128 150 150 Q160 176 132 192 Z" fill="#d9cbff" stroke="#a08ad6" stroke-width="3" stroke-linejoin="round"/><path d="M178 150 Q170 128 150 150 Q162 150 170 160 Z" fill="#fff"/>
   <g fill="#fff6a8">${[[166,176],[152,192]].map(([x,y])=>`<polygon points="${star(x,y,5,2)}"/>`).join('')}</g>`,
  belly:`<ellipse cx="100" cy="196" rx="24" ry="22" fill="#fff"/>`,
  front:`<g stroke="#a08ad6" stroke-width="3" fill="#d9cbff" stroke-linejoin="round"><path d="M50 84 L54 30 L92 58 Z"/><path d="M150 84 L146 30 L108 58 Z"/></g>
   <g fill="#ffc4e1"><path d="M58 72 L60 42 L82 58 Z"/><path d="M142 72 L140 42 L118 58 Z"/></g>
   <path d="M62 122 Q74 148 100 146 Q126 148 138 122 Q120 134 100 130 Q80 134 62 122 Z" fill="#f6f1ff"/>
   <polygon points="${star(100,76,9,4)}" fill="#ffe27a" stroke="#e5b95a" stroke-width="2" stroke-linejoin="round"/>`,
  nose:'#6b5a9a',blush:'#ffb1d6',bigEyes:true},
 c_angelbear:{body:'#f3cf94',line:'#cf9f55',
  back:`${wingPath(-1,'#fff','#b9d8f5',1)}${wingPath(1,'#fff','#b9d8f5',1)}<g fill="#f3cf94" stroke="#cf9f55" stroke-width="3"><circle cx="58" cy="62" r="17"/><circle cx="142" cy="62" r="17"/></g><g fill="#ffd9c2"><circle cx="58" cy="62" r="9"/><circle cx="142" cy="62" r="9"/></g>`,
  belly:`<ellipse cx="100" cy="196" rx="25" ry="23" fill="#fff3dc"/><path d="${heartP(100,194,8)}" fill="#ffb1c8"/>`,
  front:`<ellipse cx="100" cy="130" rx="22" ry="15" fill="#fff3dc"/><ellipse cx="100" cy="34" rx="28" ry="8" fill="none" stroke="#ffd34f" stroke-width="6"/><ellipse cx="100" cy="34" rx="28" ry="8" fill="none" stroke="#fff6c2" stroke-width="2"/>${sparkle(136,30,5)}`,
  nose:'#8a5a2b',blush:'#ffb1c0'}
});
/* ---------- あたらしい なかま 10にん（コードで かく オリジナル）---------- */
const mirror=f=>[1,-1].map(d=>`<g ${d<0?'transform="translate(200 0) scale(-1 1)"':''}>${f()}</g>`).join('');
Object.assign(CH,{
 c_squirrel:{body:'#e3a56a',line:'#b8763c',
  back:`<path d="M138 214 C196 214 200 150 176 118 C160 96 128 104 140 128 C150 148 172 150 160 176 C152 194 132 192 136 206 Z" fill="#e3a56a" stroke="#b8763c" stroke-width="3" stroke-linejoin="round"/><path d="M168 126 C182 146 182 176 166 196" fill="none" stroke="#f6d2a8" stroke-width="8" stroke-linecap="round"/>
   ${mirror(()=>`<path d="M58 70 L56 30 L88 56 Z" fill="#e3a56a" stroke="#b8763c" stroke-width="3" stroke-linejoin="round"/><path d="M56 30 l-4 -8 M56 30 l5 -8" stroke="#b8763c" stroke-width="3" stroke-linecap="round"/>`)}`,
  belly:`<ellipse cx="100" cy="196" rx="25" ry="23" fill="#fff1dc"/>`,
  front:`<ellipse cx="100" cy="130" rx="30" ry="18" fill="#fff1dc"/><g transform="translate(150 66) rotate(18)"><ellipse rx="9" ry="11" fill="#c98a4a" stroke="#8a5a2b" stroke-width="2"/><path d="M-10 -6 Q0 -16 10 -6 Z" fill="#8a5a2b"/><path d="M0 -14 v-5" stroke="#8a5a2b" stroke-width="2.5" stroke-linecap="round"/></g>`,
  nose:'#8a5a2b',blush:'#ffb3a8',cheek:12},
 c_mermaid:{body:'#ffe9dc',line:'#e8b49e',feet:'#5ac8c8',footLine:'#2a9a9a',
  back:`<path d="M44 108 C38 50 72 36 100 36 C128 36 162 50 156 108 C164 150 176 196 156 216 C146 222 136 214 134 200 L66 200 C64 214 54 222 44 216 C24 196 36 150 44 108 Z" fill="#6ad4cc" stroke="#2fa8a0" stroke-width="3" stroke-linejoin="round"/>
   <path d="M52 150 q-6 18 0 34 M148 150 q6 18 0 34" fill="none" stroke="#a8eee6" stroke-width="4" stroke-linecap="round"/>
   <path d="M100 216 C84 228 70 240 76 246 C88 246 96 236 100 230 C104 236 112 246 124 246 C130 240 116 228 100 216 Z" fill="#5ac8c8" stroke="#2a9a9a" stroke-width="3" stroke-linejoin="round"/>`,
  belly:`<path d="M66 200 Q100 186 134 200 L138 226 Q100 236 62 226 Z" fill="#5ac8c8" stroke="#2a9a9a" stroke-width="3"/><g fill="none" stroke="#a8eee6" stroke-width="2">${[0,1,2].map(k=>`<path d="M${74+k*18} 214 q9 -7 18 0"/>`).join('')}</g><g transform="translate(100 172)"><path d="M-14 0 Q-14 -12 0 -12 Q14 -12 14 0 Z" fill="#ffc2d6" stroke="#f08aa8" stroke-width="2"/><path d="M-7 0 v-9 M0 0 v-11 M7 0 v-9" stroke="#f08aa8" stroke-width="1.5"/></g>`,
  front:`<path d="M44 104 C44 62 70 46 100 46 C130 46 156 62 156 104 C148 86 132 74 118 72 C112 84 100 88 90 76 C80 88 66 90 58 80 C52 86 48 94 44 104 Z" fill="#6ad4cc" stroke="#2fa8a0" stroke-width="3" stroke-linejoin="round"/>
   <path d="M66 62 Q80 52 96 54" fill="none" stroke="#a8eee6" stroke-width="4" stroke-linecap="round"/>
   <g transform="translate(140 72) rotate(15)"><path d="M0 -12 Q12 -12 12 0 L0 10 L-12 0 Q-12 -12 0 -12Z" fill="#ffd6e2" stroke="#f08aa8" stroke-width="2"/><path d="M0 -12 v20 M-6 -10 l3 16 M6 -10 l-3 16" stroke="#f08aa8" stroke-width="1.3"/></g><polygon points="${star(62,66,8,3.5)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="1.5" stroke-linejoin="round"/>`,
  blush:'#ffb3c4',bigEyes:true},
 c_polar:{body:'#f8fbff',line:'#aebfd2',
  back:`<g fill="#f8fbff" stroke="#aebfd2" stroke-width="3"><circle cx="60" cy="62" r="17"/><circle cx="140" cy="62" r="17"/></g><g fill="#dceaf8"><circle cx="60" cy="62" r="8"/><circle cx="140" cy="62" r="8"/></g>`,
  belly:`<ellipse cx="100" cy="196" rx="25" ry="23" fill="#e8f2fc"/>`,
  front:`<ellipse cx="100" cy="130" rx="24" ry="16" fill="#e8f2fc"/><g transform="translate(144 76)" stroke="#8fc8ff" stroke-width="2.5" stroke-linecap="round">${[0,60,120].map(a=>`<line x1="0" y1="-9" x2="0" y2="9" transform="rotate(${a})"/>`).join('')}<circle r="2.5" fill="#fff" stroke="none"/></g>`,
  nose:'#4a4a5a',blush:'#ffc2d0'},
 c_koala:{body:'#bfc4cc',line:'#8a909c',
  back:`${mirror(()=>`<circle cx="46" cy="84" r="28" fill="#bfc4cc" stroke="#8a909c" stroke-width="3"/><circle cx="48" cy="86" r="16" fill="#f4e8ee"/><path d="M30 72 q6 -6 12 -2 M28 92 q4 6 10 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`)}`,
  belly:`<ellipse cx="100" cy="196" rx="25" ry="23" fill="#eceef2"/><g transform="translate(100 186)"><path d="M0 -14 C-10 -8 -10 6 0 12 C10 6 10 -8 0 -14Z" fill="#8ed08a" stroke="#5fae5b" stroke-width="2"/><path d="M0 -12 v22" stroke="#5fae5b" stroke-width="1.5"/></g>`,
  front:`<ellipse cx="100" cy="120" rx="11" ry="13" fill="#4a4549"/><ellipse cx="96" cy="114" rx="3.5" ry="4" fill="#7a7579"/>`,
  blush:'#ffb8c8'},
 c_lion:{body:'#ffd27a',line:'#d8a040',
  back:`<g fill="#e88a2a" stroke="#c06a18" stroke-width="3" stroke-linejoin="round">${[...Array(14)].map((_,k)=>{const a=k/14*Math.PI*2,x=100+Math.cos(a)*64,y=108+Math.sin(a)*62;return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20"/>`}).join('')}</g><circle cx="100" cy="108" r="66" fill="#e88a2a"/>
   <path d="M136 214 Q178 218 174 176" fill="none" stroke="#d8a040" stroke-width="9" stroke-linecap="round"/><path d="M136 214 Q178 218 174 176" fill="none" stroke="#ffd27a" stroke-width="5" stroke-linecap="round"/><circle cx="174" cy="170" r="9" fill="#e88a2a" stroke="#c06a18" stroke-width="2.5"/>
   <g fill="#ffd27a" stroke="#d8a040" stroke-width="3"><circle cx="62" cy="58" r="13"/><circle cx="138" cy="58" r="13"/></g>`,
  belly:`<ellipse cx="100" cy="196" rx="25" ry="23" fill="#fff1cc"/>`,
  front:`<ellipse cx="100" cy="130" rx="26" ry="17" fill="#fff1cc"/><path d="M78 50 L80 32 L90 42 L100 26 L110 42 L120 32 L122 50 Q100 44 78 50 Z" fill="#ffe27a" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="40" r="3.5" fill="#ff6f8a"/><circle cx="82" cy="40" r="2.5" fill="#8fc8ff"/><circle cx="118" cy="40" r="2.5" fill="#8fc8ff"/>`,
  nose:'#8a4a2b',blush:'#ffb08a'},
 c_fawn:{body:'#d9a273',line:'#ad7748',
  back:`${mirror(()=>`<path d="M58 80 C30 70 18 48 26 40 C40 38 60 54 70 70 Z" fill="#d9a273" stroke="#ad7748" stroke-width="3" stroke-linejoin="round"/><path d="M56 72 C40 64 32 52 34 48 C44 48 56 58 62 66 Z" fill="#ffd6cc"/>`)}`,
  belly:`<ellipse cx="100" cy="196" rx="25" ry="23" fill="#fff3e4"/><g fill="#fff3e4">${[[70,170],[132,172],[64,196],[138,198]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>`,
  front:`<ellipse cx="100" cy="132" rx="26" ry="16" fill="#fff3e4"/><g fill="#fff3e4">${[[78,64],[92,58],[110,58],[124,64]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5"/>`).join('')}</g><g transform="translate(136 70)"><path d="M0 0 C-6 -10 -16 -6 -12 2 C-8 8 0 4 0 0 C0 4 8 8 12 2 C16 -6 6 -10 0 0Z" fill="#ff8fb1" stroke="#e0688f" stroke-width="1.5"/></g>`,
  nose:'#5a3a2a',blush:'#ffb3a8',bigEyes:true},
 c_owl:{body:'#b08b5e',line:'#7a5a34',feet:'#ffb347',footLine:'#e08f1f',
  back:`${mirror(()=>`<path d="M54 70 L48 36 L78 56 Z" fill="#b08b5e" stroke="#7a5a34" stroke-width="3" stroke-linejoin="round"/>`)}`,
  belly:`<ellipse cx="100" cy="196" rx="27" ry="25" fill="#f2e2c4"/><g fill="none" stroke="#c8a878" stroke-width="2">${[[86,186],[100,186],[114,186],[93,198],[107,198],[100,210]].map(([x,y])=>`<path d="M${x-6} ${y} q6 6 12 0"/>`).join('')}</g>`,
  front:`<g fill="#f2e2c4"><circle cx="80" cy="110" r="20"/><circle cx="120" cy="110" r="20"/></g><g fill="none" stroke="#6a4a2a" stroke-width="3"><circle cx="80" cy="110" r="15"/><circle cx="120" cy="110" r="15"/><path d="M95 108 Q100 104 105 108"/></g>
   <g transform="translate(100 52)"><path d="M-30 0 L0 -12 L30 0 L0 12 Z" fill="#3a3a5a" stroke="#22223a" stroke-width="2" stroke-linejoin="round"/><rect x="-14" y="2" width="28" height="10" fill="#3a3a5a"/><path d="M22 2 v14" stroke="#ffd34f" stroke-width="2.5"/><circle cx="22" cy="18" r="3" fill="#ffd34f"/></g>`,
  beak:true,blush:'#ffb3a8'},
 c_dragon:{body:'#9ad88a',line:'#5aa84a',
  back:`${wingPath(-1,'#c8b0ff','#8a6ad8',1)}${wingPath(1,'#c8b0ff','#8a6ad8',1)}<path d="M136 210 Q186 214 186 170" fill="none" stroke="#5aa84a" stroke-width="16" stroke-linecap="round"/><path d="M136 210 Q186 214 186 170" fill="none" stroke="#9ad88a" stroke-width="10" stroke-linecap="round"/><path d="M180 172 L186 152 L194 170 Z" fill="#ffb3c4" stroke="#e0688f" stroke-width="2" stroke-linejoin="round"/>
   ${mirror(()=>`<path d="M70 62 L62 28 L84 54 Z" fill="#ffe27a" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/>`)}`,
  belly:`<ellipse cx="100" cy="196" rx="24" ry="24" fill="#fff0a8"/><g stroke="#e5c84a" stroke-width="2">${[182,194,206].map(y=>`<line x1="${82}" y1="${y}" x2="${118}" y2="${y}"/>`).join('')}</g>`,
  front:`<ellipse cx="100" cy="130" rx="26" ry="16" fill="#c8f0bc"/><g fill="#ffb3c4" stroke="#e0688f" stroke-width="2" stroke-linejoin="round">${[86,100,114].map(x=>`<path d="M${x-5} 52 L${x} 42 L${x+5} 52 Z"/>`).join('')}</g><g fill="#5aa84a"><circle cx="94" cy="124" r="1.8"/><circle cx="106" cy="124" r="1.8"/></g>`,
  blush:'#ffb3c4',bigEyes:true},
 // ひかりの まほうつかい（オリジナル）：しろ と きん・ほし と カードの マント・ほしの ステッキ
 c_lulucana:{body:'#fff0e6',line:'#e8bca0',
  back:`<path d="M60 146 Q100 136 140 146 L184 232 Q100 250 16 232 Z" fill="#fffdf6" stroke="#e5c060" stroke-width="3" stroke-linejoin="round"/><path d="M22 224 Q100 242 178 224" stroke="#ffd34f" stroke-width="5" fill="none"/>
   ${[[40,206,-14],[160,206,14]].map(([x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-9" y="-13" width="18" height="26" rx="3" fill="#fff6d6" stroke="#e5c060" stroke-width="2"/><polygon points="${star(0,0,6,2.6)}" fill="#ffd34f"/></g>`).join('')}${sparkle(30,180,6,'#ffe27a')}${sparkle(172,176,6,'#ffe27a')}
   <path d="M44 108 C38 54 70 38 100 38 C130 38 162 54 156 108 C162 140 166 164 158 180 C150 186 142 180 140 172 L60 172 C58 180 50 186 42 180 C34 164 38 140 44 108 Z" fill="#fff3c2" stroke="#e5c060" stroke-width="3" stroke-linejoin="round"/>
   ${mirror(()=>`<path d="M44 96 C22 104 16 140 26 166 C32 180 46 178 46 166 C40 146 44 124 52 106 Z" fill="#fff3c2" stroke="#e5c060" stroke-width="3" stroke-linejoin="round"/><polygon points="${star(44,98,8,3.4)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="1.5" stroke-linejoin="round"/>`)}`,
  belly:`<path d="M70 162 Q100 152 130 162 L140 214 Q100 226 60 214 Z" fill="#ffffff" stroke="#e5c060" stroke-width="3"/><path d="M62 212 Q100 224 138 212" stroke="#ffd34f" stroke-width="4" fill="none"/><polygon points="${star(100,176,8,3.4)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="1.5" stroke-linejoin="round"/><g transform="translate(150 186) rotate(20)"><line x1="0" y1="0" x2="0" y2="-40" stroke="#e5c060" stroke-width="4" stroke-linecap="round"/><polygon points="${star(0,-46,11,4.6)}" fill="#ffe27a" stroke="#e5a91c" stroke-width="2" stroke-linejoin="round"/>${sparkle(10,-58,4)}</g>`,
  front:`<path d="M44 102 C44 62 70 46 100 46 C130 46 156 62 156 102 C146 90 138 80 128 78 C122 88 110 90 104 80 C96 92 82 90 76 80 C64 82 52 90 44 102 Z" fill="#fff3c2" stroke="#e5c060" stroke-width="3" stroke-linejoin="round"/>
   <path d="M70 60 Q84 50 98 52" fill="none" stroke="#fffbe8" stroke-width="4" stroke-linecap="round"/><path d="M78 48 Q100 36 122 48" fill="none" stroke="#e5c060" stroke-width="3"/><polygon points="${star(100,38,10,4.2)}" fill="#ffe27a" stroke="#e5a91c" stroke-width="2" stroke-linejoin="round"/><circle cx="100" cy="38" r="2.5" fill="#ff9ec0"/>${sparkle(140,40,5)}`,
  blush:'#ffb8cc',bigEyes:true},
 // かげの まほうつかい（オリジナル）：むらさき と こん・つきの かざり・よぞらの マント・つきの ステッキ
 c_lulucanadark:{body:'#f6e8ee',line:'#c8a0b8',
  back:`<path d="M60 146 Q100 136 140 146 L184 232 Q100 250 16 232 Z" fill="#2e2a5e" stroke="#1c1840" stroke-width="3" stroke-linejoin="round"/><path d="M22 224 Q100 242 178 224" stroke="#b89cff" stroke-width="4" fill="none"/>
   ${[[34,200],[60,222],[150,214],[170,196],[120,226]].map(([x,y],i)=>`<polygon points="${star(x,y,i%2?3:4.5,i%2?1.3:2)}" fill="#fff6a8"/>`).join('')}<g transform="translate(160 214)"><circle r="8" fill="#fff3b0"/><circle cx="4" cy="-3" r="7" fill="#2e2a5e"/></g>
   <path d="M44 108 C38 52 70 36 100 36 C130 36 162 52 156 108 L166 206 C150 214 136 204 136 192 L64 192 C64 204 50 214 34 206 Z" fill="#4a3a7a" stroke="#2e2052" stroke-width="3" stroke-linejoin="round"/>
   <path d="M48 140 Q44 170 46 196 M152 140 Q156 170 154 196" fill="none" stroke="#7a68b8" stroke-width="4" stroke-linecap="round"/>`,
  belly:`<path d="M70 162 Q100 152 130 162 L140 214 Q100 226 60 214 Z" fill="#5a4a9a" stroke="#2e2052" stroke-width="3"/><path d="M62 212 Q100 224 138 212" stroke="#b89cff" stroke-width="4" fill="none"/><g transform="translate(100 178)"><circle r="8" fill="#fff3b0"/><circle cx="4" cy="-3" r="7" fill="#5a4a9a"/></g><g transform="translate(50 186) rotate(-20)"><line x1="0" y1="0" x2="0" y2="-40" stroke="#8a78c8" stroke-width="4" stroke-linecap="round"/><circle cy="-48" r="10" fill="#fff3b0" stroke="#e5c060" stroke-width="2"/><circle cx="5" cy="-52" r="9" fill="#2e2a5e"/>${sparkle(-12,-56,4,'#d8c8ff')}</g>`,
  front:`<path d="M44 102 C44 60 70 44 100 44 C130 44 156 60 156 102 C150 84 140 74 130 70 C122 86 112 88 104 76 C96 90 80 88 72 74 C60 78 50 88 44 102 Z" fill="#4a3a7a" stroke="#2e2052" stroke-width="3" stroke-linejoin="round"/>
   <path d="M70 58 Q84 48 98 50" fill="none" stroke="#7a68b8" stroke-width="4" stroke-linecap="round"/><g transform="translate(134 62)"><circle r="10" fill="#fff3b0" stroke="#e5c060" stroke-width="1.5"/><circle cx="5" cy="-4" r="9" fill="#4a3a7a"/></g><polygon points="${star(66,62,6,2.6)}" fill="#d8c8ff"/>${sparkle(150,36,5,'#d8c8ff')}`,
  blush:'#e8b0d0',bigEyes:true},
});
Object.assign(WALLX,{
 w_dream:()=>{let s=`<rect width="360" height="200" fill="#ffe8f4"/>`;['#ffe8f4','#fbe6fb','#f1e6ff','#e8ecff'].forEach((c,i)=>{s+=`<rect y="${i*50}" width="360" height="50" fill="${c}"/>`});
  [[160,40],[300,30],[240,110],[340,150],[180,160]].forEach(([x,y],i)=>{s+=`<g fill="#fff" opacity=".95"><ellipse cx="${x}" cy="${y}" rx="26" ry="10"/><circle cx="${x-10}" cy="${y-6}" r="11"/><circle cx="${x+8}" cy="${y-9}" r="13"/></g>`});
  [[210,60],[330,90],[150,110],[270,170],[200,20]].forEach(([x,y],i)=>{s+=i%2?`<path d="${heartP(x,y,7)}" fill="#ffb1d6"/>`:sparkle(x,y,7,'#ffe27a')});
  ['#ffb3c7','#ffd59a','#fff09a','#bdf0c0','#b3dcff','#d6c2ff'].forEach((c,i)=>{const R=46-i*5;s+=`<path d="M${280-R} 92 A${R} ${R} 0 0 1 ${280+R} 92" fill="none" stroke="${c}" stroke-width="5"/>`});
  return s}
});
Object.assign(FLOORX,{
 f_dream:()=>{let s=`<rect y="200" width="360" height="100" fill="#efe4ff"/>`;let k=0;
  for(let y=216;y<300;y+=24)for(let x=(y%48?18:36);x<360;x+=36){s+=k++%3===2?sparkle(x,y,5,'#fff'):`<path d="${heartP(x,y,6)}" fill="${k%2?'#ffc2dc':'#d6c2ff'}"/>`}
  return s}
});
FURN.u_sweets=()=>`<rect x="258" y="196" width="88" height="62" rx="4" fill="#ffc2dc" stroke="#e8659f" stroke-width="3"/>
 <g stroke="#f7a7c8" stroke-width="2">${[0,1,2,3].map(i=>`<line x1="258" y1="${208+i*13}" x2="346" y2="${208+i*13}"/>`).join('')}</g>
 <path d="M250 200 L302 158 L354 200 Z" fill="#9a6440" stroke="#744628" stroke-width="3" stroke-linejoin="round"/>
 <path d="M256 196 L302 160 L348 196 q-6 10 -11 0 q-6 12 -12 0 q-6 10 -11 0 q-6 12 -12 0 q-6 10 -11 0 q-6 12 -12 0 q-6 10 -11 0 Z" fill="#fff" />
 <g>${[[280,182,'#ff7ea6'],[302,172,'#7fd0f2'],[324,184,'#ffd34f'],[292,190,'#b6ec9c'],[314,190,'#d6c2ff']].map(([x,y,c])=>`<circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`).join('')}</g>
 <rect x="290" y="224" width="24" height="34" rx="11" fill="#8a5a3a" stroke="#5f3b22" stroke-width="2.5"/><circle cx="308" cy="242" r="2.5" fill="#ffd34f"/>
 <rect x="266" y="210" width="18" height="16" rx="3" fill="#fff6c2" stroke="#e8659f" stroke-width="2"/><rect x="322" y="210" width="18" height="16" rx="3" fill="#fff6c2" stroke="#e8659f" stroke-width="2"/>
 <line x1="252" y1="262" x2="252" y2="226" stroke="#fff" stroke-width="4"/><line x1="252" y1="262" x2="252" y2="226" stroke="#f0c8d8" stroke-width="1.5"/><circle cx="252" cy="218" r="10" fill="#ff9ec7" stroke="#e8659f" stroke-width="2"/><path d="M246 218 a6 6 0 0 1 12 0 a3 3 0 0 1 -6 0" fill="none" stroke="#fff" stroke-width="2"/>`;

/* ---------- くく・とけい の テストの ごほうび ---------- */
Object.assign(ACC,{
 a_dango:`<g transform="translate(150 176) rotate(-20)"><line x1="0" y1="24" x2="0" y2="-34" stroke="#c99a6c" stroke-width="3" stroke-linecap="round"/>${[['#ff9ec0',-22],['#fffaf0',-8],['#8ed08a',6]].map(([c,y])=>`<circle cy="${y}" r="8" fill="${c}" stroke="#c9a67a" stroke-width="2"/>`).join('')}</g>`,
 a_pmflag:`<g transform="translate(150 176) rotate(-12)"><line x1="0" y1="22" x2="0" y2="-40" stroke="#c99a6c" stroke-width="3" stroke-linecap="round"/><path d="M1 -40 h30 v12 h-30z" fill="#ff8fb1" stroke="#e0719a" stroke-width="1.5"/><path d="M1 -28 h30 v12 h-30z" fill="#8fc8ff" stroke="#4a8fe0" stroke-width="1.5"/><path d="M16 -38 v8 M12 -34 h8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M12 -22 h8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g>`,
 a_abacus:`<g transform="translate(150 176) rotate(-14)"><rect x="-20" y="-16" width="40" height="32" rx="3" fill="#c98f55" stroke="#8f5e33" stroke-width="2.5"/><rect x="-16" y="-12" width="32" height="24" fill="#fff6e6"/><line x1="-16" y1="-4" x2="16" y2="-4" stroke="#8f5e33" stroke-width="2"/>${[-11,-4,3,10].map(x=>`<line x1="${x}" y1="-12" x2="${x}" y2="12" stroke="#c9a67a" stroke-width="1"/><ellipse cx="${x}" cy="-8" rx="3.2" ry="2.2" fill="#e8605a"/><ellipse cx="${x}" cy="3" rx="3.2" ry="2.2" fill="#5a8fe0"/><ellipse cx="${x}" cy="8" rx="3.2" ry="2.2" fill="#5a8fe0"/>`).join('')}</g>`,
 a_medal:`<path d="M84 160 L100 186 L116 160" fill="none" stroke="#5a8fe0" stroke-width="6"/><circle cx="100" cy="194" r="13" fill="#ffd34f" stroke="#e5a91c" stroke-width="3"/><polygon points="${star(100,194,7,3)}" fill="#fff6a8"/>`,
 a_watch:`<rect x="134" y="176" width="16" height="10" rx="3" fill="#ff8fb1" transform="rotate(-25 142 181)"/><circle cx="142" cy="181" r="8" fill="#fff" stroke="#e0719a" stroke-width="2.5"/><path d="M142 181 v-4 M142 181 h3" stroke="#5a4646" stroke-width="1.6" stroke-linecap="round"/>`,
 a_hourglass:`<g transform="translate(156 168) rotate(10)"><rect x="-13" y="-22" width="26" height="5" rx="2" fill="#c98f55"/><rect x="-13" y="17" width="26" height="5" rx="2" fill="#c98f55"/><path d="M-10 -17 L10 -17 L2 0 L10 17 L-10 17 L-2 0 Z" fill="#e3f4ff" stroke="#9ec3e0" stroke-width="2"/><path d="M-6 -12 L6 -12 L1 -3 L-1 -3 Z" fill="#ffd34f"/><path d="M-7 15 L7 15 L0 7 Z" fill="#ffd34f"/></g>${sparkle(176,146,5)}`
});
Object.assign(HAT,{
 h_threestar:`${[[122,52,8],[138,62,6.5],[108,46,5.5]].map(([x,y,R])=>`<polygon points="${star(x,y,R,R*.45)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="1.8" stroke-linejoin="round"/>`).join('')}`,
 h_pmpin:`<g><circle cx="60" cy="74" r="9" fill="#ff8fb1" stroke="#e0719a" stroke-width="2"/><path d="M60 69 v10 M55 74 h10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="74" cy="62" r="9" fill="#8fc8ff" stroke="#4a8fe0" stroke-width="2"/><path d="M69 62 h10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>`,
 h_hachimaki:`<path d="M44 92 Q100 70 156 92 L154 104 Q100 82 46 104 Z" fill="#fff" stroke="#e0719a" stroke-width="2.5"/><circle cx="100" cy="88" r="8" fill="#ff5c6c"/><path d="M152 96 q18 -6 26 4 M154 102 q16 4 20 16" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M152 96 q18 -6 26 4 M154 102 q16 4 20 16" stroke="#e0719a" stroke-width="2" fill="none"/>`,
 h_sunclip:`<g transform="translate(136 62)"><g stroke="#ffb73a" stroke-width="4" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(d=>{const a=d*Math.PI/180;return `<line x1="${(Math.cos(a)*13).toFixed(1)}" y1="${(Math.sin(a)*13).toFixed(1)}" x2="${(Math.cos(a)*19).toFixed(1)}" y2="${(Math.sin(a)*19).toFixed(1)}"/>`}).join('')}</g><circle r="11" fill="#ffd34f" stroke="#ffb73a" stroke-width="2.5"/><circle cx="-4" cy="-2" r="1.6" fill="#5a4646"/><circle cx="4" cy="-2" r="1.6" fill="#5a4646"/><path d="M-4 3 Q0 7 4 3" stroke="#5a4646" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`
});
Object.assign(OUTFIT,{
 o_kukushirt:`<path d="M66 162 Q100 152 134 162 L142 220 Q100 228 58 220 Z" fill="#8fd4ff" stroke="#5aa8d6" stroke-width="3"/><text x="100" y="200" font-size="22" font-weight="800" text-anchor="middle" fill="#fff" stroke="#5aa8d6" stroke-width="1">9×9</text>`,
 o_vest:`<path d="M66 162 Q100 152 134 162 L142 220 Q100 228 58 220 Z" fill="#fff" stroke="#c9bcbc" stroke-width="3"/><path d="M72 164 L100 214 L128 164 L136 220 Q100 228 64 220 Z" fill="#5a6bb8" stroke="#3f4f94" stroke-width="2.5"/><path d="M100 172 l-12 -7 v14z M100 172 l12 -7 v14z" fill="#e8605a" stroke="#b8403e" stroke-width="1.5"/><circle cx="100" cy="172" r="3" fill="#b8403e"/><g fill="#ffd34f"><circle cx="100" cy="192" r="2.5"/><circle cx="100" cy="204" r="2.5"/></g>`
});
Object.assign(WALLX,{
 w_numbers:()=>{let s=`<rect width="360" height="200" fill="#f2f8ff"/>`;const cs=['#ff8fb1','#8fc8ff','#ffd34f','#8fd46d','#c3a8ff'];let k=0;for(let y=24;y<200;y+=40)for(let x=(y/40|0)%2?150:170;x<360;x+=46){s+=`<text x="${x}" y="${y}" font-size="24" font-weight="800" fill="${cs[k%5]}" opacity=".75" transform="rotate(${(k%3-1)*10} ${x} ${y})">${(k*7)%10}</text>`;k++}return s}
});
Object.assign(FLOORX,{
 f_clockrug:()=>`<rect y="200" width="360" height="100" fill="#e9c89d"/><ellipse cx="180" cy="256" rx="150" ry="38" fill="#fff6e6" stroke="#ff8fb1" stroke-width="5"/>${[...Array(12)].map((_,i)=>{const a=(i*30-90)*Math.PI/180;return `<text x="${(180+Math.cos(a)*126).toFixed(1)}" y="${(260+Math.sin(a)*28).toFixed(1)}" font-size="12" font-weight="800" text-anchor="middle" fill="#c8577f">${i||12}</text>`}).join('')}<line x1="180" y1="256" x2="180" y2="234" stroke="#5a4646" stroke-width="4" stroke-linecap="round"/><line x1="180" y1="256" x2="252" y2="256" stroke="#4a8fe0" stroke-width="3" stroke-linecap="round"/>`
});
Object.assign(FURN,{
 u_kukuchart:()=>`<rect x="226" y="116" width="62" height="50" rx="4" fill="#fffbe8" stroke="#8fc8ff" stroke-width="3"/><text x="257" y="130" font-size="9" font-weight="800" text-anchor="middle" fill="#4a8fe0">くくの ひょう</text>${[0,1,2].map(j=>[0,1,2,3].map(i=>`<rect x="${232+i*13}" y="${135+j*9}" width="11" height="7" rx="1.5" fill="${['#ffd6e2','#d6ecff','#fff3c4'][j]}"/>`).join('')).join('')}`,
 u_alarm:()=>`<ellipse cx="325" cy="294" rx="24" ry="5" fill="rgba(0,0,0,.08)"/><g stroke="#e0719a" stroke-width="3" stroke-linecap="round"><line x1="308" y1="288" x2="302" y2="296"/><line x1="342" y1="288" x2="348" y2="296"/></g><circle cx="308" cy="244" r="8" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><circle cx="342" cy="244" r="8" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><circle cx="325" cy="266" r="24" fill="#ff8fb1" stroke="#e0719a" stroke-width="3"/><circle cx="325" cy="266" r="18" fill="#fff"/><path d="M325 266 v-11 M325 266 h8" stroke="#5a4646" stroke-width="2.5" stroke-linecap="round"/>`
});
/* ---------- ちずの テストの ごほうび ---------- */
Object.assign(ACC,{
 a_compass:`<g transform="translate(152 176) rotate(-10) scale(1.45)"><circle r="17" fill="#ffd34f" stroke="#c98f2a" stroke-width="3"/><circle r="12.5" fill="#fffdf2" stroke="#e5c27a" stroke-width="1.5"/><path d="M0 -10 L4 0 L0 10 L-4 0 Z" fill="#ff6b7d"/><path d="M0 0 L4 0 L0 10 L-4 0 Z" fill="#8fa8c8"/><circle r="2" fill="#5a4646"/><text y="-13.5" font-size="5" font-weight="800" text-anchor="middle" fill="#c96a3a">N</text><circle cy="-19" r="3.2" fill="none" stroke="#c98f2a" stroke-width="2"/></g>`,
 a_ekiben:`<g transform="translate(150 178) rotate(-8) scale(1.35)"><rect x="-22" y="-14" width="44" height="28" rx="4" fill="#c9744a" stroke="#8f4f2e" stroke-width="2.5"/><rect x="-19" y="-11" width="38" height="22" rx="2" fill="#fff8ec"/><line x1="0" y1="-11" x2="0" y2="11" stroke="#d9b48a" stroke-width="1.5"/><ellipse cx="-11" cy="-2" rx="5" ry="4" fill="#fff" stroke="#e0d6c8"/><rect x="-13" y="1" width="5" height="5" fill="#3a5a3a"/><circle cx="-4" cy="4" r="2.4" fill="#ff5c6c"/><path d="M4 -6 h11 v5 h-11z" fill="#ffcf5a"/><path d="M4 2 q5 -4 11 0 q-5 5 -11 0z" fill="#ff9f7a"/><path d="M-24 -4 h48" stroke="#e0719a" stroke-width="3"/><path d="M-3 -10 l3 6 l3 -6" fill="none" stroke="#e0719a" stroke-width="2.5" stroke-linecap="round"/></g>`,
});
Object.assign(HAT,{
 h_mappin:`<g transform="translate(136 58) rotate(18)"><path d="M0 22 L-9 2 A11 11 0 1 1 9 2 Z" fill="#ff5c6c" stroke="#d63a4a" stroke-width="2.5" stroke-linejoin="round"/><circle cy="-4" r="4.5" fill="#fff"/></g><g transform="translate(62 70) rotate(-20) scale(.7)"><path d="M0 22 L-9 2 A11 11 0 1 1 9 2 Z" fill="#5aa8e8" stroke="#3a7fc0" stroke-width="2.5" stroke-linejoin="round"/><circle cy="-4" r="4.5" fill="#fff"/></g>`,
});
Object.assign(OUTFIT,{
 o_happi:`<path d="M62 162 Q100 152 138 162 L146 222 Q100 230 54 222 Z" fill="#3a5fb0" stroke="#27407a" stroke-width="3"/><path d="M86 158 L100 222 L114 158" fill="none" stroke="#fff" stroke-width="8"/><path d="M86 158 L100 222 L114 158" fill="none" stroke="#e0503a" stroke-width="2"/><path d="M56 212 Q100 220 144 212" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="8 6"/><g fill="none" stroke="#9fc0ff" stroke-width="2">${[[70,180],[128,180],[72,200],[128,200]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g>`,
});
Object.assign(FURN,{
 u_jpmap:()=>`<g transform="translate(244 22) scale(.82) translate(-12 -22)"><rect x="12" y="22" width="96" height="80" rx="5" fill="#fff" stroke="#c99a6c" stroke-width="4"/><rect x="18" y="28" width="84" height="68" fill="#bfe0fa"/>
  <g fill="#9fd88f" stroke="#5aa860" stroke-width="1.5" stroke-linejoin="round">
  <path d="M74 32 q10 -2 14 4 q2 6 -4 9 q-6 3 -10 -1 q-5 -1 -4 -6 q0 -4 4 -6z"/>
  <path d="M76 48 q4 2 2 8 q-2 8 -6 14 q-4 6 -10 8 q-8 3 -14 4 q-6 1 -8 -2 q0 -3 5 -4 q8 -2 13 -6 q6 -5 9 -12 q3 -6 4 -9 q2 -2 5 -1z"/>
  <path d="M46 84 q6 -1 9 1 q-1 3 -6 3 q-4 0 -3 -4z"/>
  <path d="M32 84 q5 -3 9 0 q2 5 -2 9 q-5 2 -7 -2 q-2 -4 0 -7z"/>
  </g><circle cx="24" cy="92" r="1.6" fill="#9fd88f" stroke="#5aa860"/><circle cx="21" cy="95" r="1.2" fill="#9fd88f" stroke="#5aa860"/>
  <path d="M62 66 L60 61 A3 3 0 1 1 64 61 Z" fill="#ff5c6c"/><text x="60" y="40" font-size="9" font-weight="800" fill="#5a7fa8" text-anchor="middle">にほん</text></g>`,
});
Object.assign(WALLX,{
 w_meibutsu:()=>{let s=`<rect width="360" height="200" fill="#fff7ea"/>`;const ic=[
  (x,y)=>`<circle cx="${x}" cy="${y}" r="8" fill="#ff6b6b"/><path d="M${x} ${y-8} q2 -5 6 -5" stroke="#6a8f3a" stroke-width="2" fill="none"/>`,
  (x,y)=>`<path d="M${x-9} ${y+7} L${x} ${y-9} L${x+9} ${y+7} Z" fill="#fff" stroke="#d8d0c4" stroke-width="1.5" stroke-linejoin="round"/><rect x="${x-5}" y="${y+1}" width="10" height="6" fill="#2f4f2f"/>`,
  (x,y)=>`<ellipse cx="${x}" cy="${y}" rx="11" ry="5" fill="#8fc8ff"/><path d="M${x+10} ${y} l6 -5 v10z" fill="#8fc8ff"/><circle cx="${x-6}" cy="${y-1}" r="1.3" fill="#33475b"/>`,
  (x,y)=>[[0,-6],[-4,-1],[4,-1],[-2,4],[2,4],[0,9]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="3.4" fill="#9a6ad8"/>`).join(''),
  (x,y)=>`<ellipse cx="${x}" cy="${y}" rx="8" ry="10" fill="#ffb347"/><path d="M${x} ${y-10} v-4" stroke="#6a8f3a" stroke-width="2"/>`];
  let k=0;for(let y=22;y<200;y+=38)for(let x=(k%2?40:20)+(y/38|0)%2*18;x<360;x+=56){s+=`<g opacity=".8">${ic[k%ic.length](x,y)}</g>`;k++}return s},
});
/* ---------- せかいの テストの ごほうび ---------- */
Object.assign(ACC,{
 a_passport:`<g transform="translate(152 180) rotate(-10) scale(1.3)"><rect x="-13" y="-17" width="26" height="34" rx="3" fill="#2f4f8f" stroke="#1f3566" stroke-width="2"/><circle cy="-3" r="7" fill="none" stroke="#ffd34f" stroke-width="1.8"/><path d="M-7 -3 h14 M0 -10 q-4 7 0 14 q4 -7 0 -14" fill="none" stroke="#ffd34f" stroke-width="1.2"/><rect x="-8" y="8" width="16" height="2.4" rx="1" fill="#ffd34f"/></g>`,
 a_handflag:`<g transform="translate(150 182)"><line x1="0" y1="18" x2="0" y2="-50" stroke="#b07a4a" stroke-width="4" stroke-linecap="round"/><circle cy="-52" r="4" fill="#ffd34f" stroke="#c98f2a" stroke-width="1.5"/><path d="M2 -48 q18 -7 36 0 v26 q-18 -7 -36 0z" fill="#fff" stroke="#e0607a" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 -42 l2.6 5.4 l5.9 .8 l-4.3 4.1 l1 5.9 l-5.2 -2.8 l-5.2 2.8 l1 -5.9 l-4.3 -4.1 l5.9 -.8z" fill="#ffb03a"/></g>`,
 a_suitcase:`<g transform="translate(152 186) scale(1.25)"><path d="M-8 -14 v-6 h16 v6" fill="none" stroke="#8f4f2e" stroke-width="3" stroke-linejoin="round"/><rect x="-20" y="-14" width="40" height="30" rx="5" fill="#ff9f5a" stroke="#c96a2a" stroke-width="2.5"/><rect x="-20" y="-3" width="40" height="5" fill="#ffd34f"/><circle cx="-10" cy="9" r="3.6" fill="#8fc8ff"/><rect x="3" y="5" width="10" height="7" rx="1.5" fill="#9fd88f"/><path d="M-14 -10 l4 3 l-4 3" fill="none" stroke="#fff" stroke-width="1.5"/></g>`,
});
Object.assign(HAT,{
 h_pilot:`<path d="M44 90 Q100 74 156 90 L150 100 Q100 88 50 100 Z" fill="#1f3566" stroke="#142449" stroke-width="2.5" stroke-linejoin="round"/><path d="M52 90 Q50 48 100 46 Q150 48 148 90 Q100 80 52 90 Z" fill="#3a5fb0" stroke="#27407a" stroke-width="3" stroke-linejoin="round"/><path d="M54 84 Q100 74 146 84" fill="none" stroke="#fff" stroke-width="5"/><path d="M100 64 l-22 -5 l5 8 z M100 64 l22 -5 l-5 8 z" fill="#ffd34f" stroke="#c98f2a" stroke-width="1.5" stroke-linejoin="round"/><circle cx="100" cy="64" r="6" fill="#ffd34f" stroke="#c98f2a" stroke-width="2"/>`,
});
Object.assign(OUTFIT,{
 o_flagcape:(()=>{const c=['#ff6b7d','#5aa8e8','#ffd34f','#6ac88a','#b88af0','#ff9f5a'];let g='';for(let r=0;r<3;r++)for(let i=0;i<4;i++){const x=62+i*20+(r%2)*6,y=172+r*17;g+=`<rect x="${x}" y="${y}" width="14" height="10" rx="1.5" fill="${c[(i+r*2)%6]}"/>${(i+r)%2?`<circle cx="${x+7}" cy="${y+5}" r="2.6" fill="#fff"/>`:`<rect x="${x+5}" y="${y}" width="4" height="10" fill="#fff"/>`}`}
  return `<path d="M60 160 Q100 150 140 160 L154 228 Q100 238 46 228 Z" fill="#fffdf6" stroke="#d6c7b8" stroke-width="3" stroke-linejoin="round"/>${g}<path d="M84 158 q16 10 32 0" fill="none" stroke="#e0607a" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="164" r="5" fill="#ffd34f" stroke="#c98f2a" stroke-width="2"/>`})(),
 o_travel:`<path d="M66 160 Q100 152 134 160 L144 222 Q100 230 56 222 Z" fill="#5ac0b0" stroke="#3a9a8a" stroke-width="3" stroke-linejoin="round"/><path d="M88 158 L100 176 L112 158" fill="#fff" stroke="#3a9a8a" stroke-width="2" stroke-linejoin="round"/><line x1="100" y1="176" x2="100" y2="224" stroke="#3a9a8a" stroke-width="2"/>
  <g opacity=".9"><path d="M70 186 l6 -12 l6 12z" fill="#fff"/><rect x="73" y="186" width="6" height="4" fill="#fff"/><circle cx="124" cy="186" r="6" fill="#ffd34f"/><path d="M118 186 h12 M124 180 v12" stroke="#ff9f5a" stroke-width="1.5"/><path d="M68 206 q6 -8 12 0 q-6 6 -12 0z" fill="#fff"/><path d="M118 210 l4 -10 l4 10 l4 -10 l4 10" fill="none" stroke="#fff" stroke-width="2"/></g>`,
});
Object.assign(FURN,{
 u_flagline:()=>{const c=['#ff6b7d','#5aa8e8','#ffd34f','#6ac88a','#b88af0','#ff9f5a','#fff'];const yy=x=>{const t=x/360;return (1-t)*(1-t)*6+2*(1-t)*t*34+t*t*6};let s=`<path d="M0 6 Q180 34 360 6" fill="none" stroke="#a88f8f" stroke-width="2"/>`;
  for(let i=0;i<13;i++){const x=14+i*26.5,y=yy(x+9),k=c[i%7],m=c[(i+3)%7];s+=`<g transform="translate(${x} ${y.toFixed(1)}) rotate(${((x-180)/18).toFixed(1)})"><rect width="20" height="14" rx="1.5" fill="${k}" stroke="#0002"/>${i%3===0?`<circle cx="10" cy="7" r="3.6" fill="${m}"/>`:i%3===1?`<rect y="5" width="20" height="4" fill="${m}"/>`:`<rect x="7" width="6" height="14" fill="${m}"/>`}</g>`}return s},
});
Object.assign(WALLX,{
 w_worldmap:()=>`<rect width="360" height="200" fill="#dff1ff"/><g fill="#c4e8b4" stroke="#9ccf8c" stroke-width="2" stroke-linejoin="round">
  <path d="M30 40 q40 -24 86 -4 q10 26 -18 44 q-18 14 -26 34 q-22 -18 -30 -46 q-14 -14 -12 -28z"/><path d="M92 122 q22 -2 28 20 q-4 30 -20 52 q-12 -30 -8 -72z"/>
  <path d="M166 38 q30 -12 50 4 q-8 16 -30 16 q-16 0 -20 -20z"/><path d="M170 72 q36 -6 46 20 q-4 40 -26 62 q-18 -40 -20 -82z"/>
  <path d="M222 28 q72 -18 124 14 q2 30 -40 46 q-44 12 -84 -16 q-8 -22 0 -44z"/><path d="M288 128 q32 -6 42 16 q-16 16 -42 6z"/></g>
  <g fill="none" stroke="#ff8fb1" stroke-width="2" stroke-dasharray="5 5"><path d="M300 70 Q240 20 190 60"/><path d="M190 60 Q130 30 80 60"/><path d="M300 70 Q330 110 306 136"/></g>
  <g transform="translate(140 40) rotate(-12)"><path d="M-10 0 h20 l6 -2 v4 l-6 -2 M-2 0 l-6 -9 h4 l8 9 l-8 9 h-4z" fill="#fff" stroke="#5a7fa8" stroke-width="1.5" stroke-linejoin="round"/></g>
  ${[[300,70],[190,60],[80,60],[306,136]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" fill="#ff5c6c" stroke="#fff" stroke-width="1.5"/>`).join('')}`,
});
Object.assign(FLOORX,{
 f_worldtile:()=>{let s='';const c=['#fff3d6','#e3f3ff'];const ic=[(x,y)=>`<path d="M${x-5} ${y+6} L${x} ${y-7} L${x+5} ${y+6} M${x-3} ${y} h6" fill="none" stroke="#b89a6a" stroke-width="1.6"/>`,(x,y)=>`<circle cx="${x}" cy="${y}" r="6" fill="#8fc8ff"/><path d="M${x-6} ${y} h12 M${x} ${y-6} q-4 6 0 12 q4 -6 0 -12" fill="none" stroke="#fff" stroke-width="1.2"/>`,(x,y)=>`<path d="M${x-6} ${y+5} h12 l-2 -8 h-8z M${x-1} ${y-3} v-5 h2 v5" fill="#c9a0e8"/>`,(x,y)=>`<path d="M${x} ${y-6} l1.8 3.8 l4.1 .6 l-3 2.9 l.7 4.1 l-3.6 -1.9 l-3.6 1.9 l.7 -4.1 l-3 -2.9 l4.1 -.6z" fill="#ffd34f"/>`];
  for(let y=200,j=0;y<300;y+=25,j++)for(let x=0,i=0;x<360;x+=30,i++){s+=`<rect x="${x}" y="${y}" width="30" height="25" fill="${c[(i+j)%2]}" stroke="#fff" stroke-width="1.5"/>`;if((i+j)%2===0)s+=ic[(i+j*3)%4](x+15,y+12.5)}return s},
});
/* ---------- プログラミングの テストの ごほうび ---------- */
Object.assign(ACC,{
 a_wrench:`<g transform="translate(152 180) rotate(-30) scale(1.3)"><rect x="-3.5" y="-6" width="7" height="30" rx="3" fill="#a8b8c8" stroke="#6f8496" stroke-width="2"/><path d="M-10 -14 a11 11 0 1 0 20 0 l-5 4 h-10 z" fill="#c8d6e2" stroke="#6f8496" stroke-width="2" stroke-linejoin="round"/><rect x="-3.5" y="12" width="7" height="12" rx="3" fill="#ff8fb1"/></g>`,
});
Object.assign(HAT,{
 h_antenna:`<g><line x1="100" y1="46" x2="100" y2="16" stroke="#7aa9c0" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="13" r="9" fill="#ff8fb1" stroke="#e0688f" stroke-width="2.5"/><circle cx="97" cy="10" r="3" fill="#fff" opacity=".8"/><path d="M78 52 Q100 38 122 52 L118 58 Q100 48 82 58 Z" fill="#7fd0f2" stroke="#3c98c2" stroke-width="3" stroke-linejoin="round"/></g>`,
});
Object.assign(OUTFIT,{
 o_robosuit:`<path d="M64 160 Q100 152 136 160 L144 222 Q100 230 56 222 Z" fill="#7fd0f2" stroke="#3c98c2" stroke-width="3" stroke-linejoin="round"/><rect x="80" y="172" width="40" height="28" rx="8" fill="#fff" stroke="#3c98c2" stroke-width="2.5"/><circle cx="92" cy="186" r="4" fill="#ff8fb1"/><circle cx="108" cy="186" r="4" fill="#ffd34f"/><path d="M86 194 h28" stroke="#5bbbe6" stroke-width="2.5" stroke-linecap="round"/><g fill="#3c98c2">${[[66,176],[134,176],[64,208],[136,208]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g><path d="M60 214 Q100 222 140 214" fill="none" stroke="#5bbbe6" stroke-width="4"/>`,
});
/* ---------- かたかな・ぶんの しくみ の ごほうび ---------- */
Object.assign(ACC,{
 a_crayon:`<g transform="translate(152 172) rotate(-12)"><rect x="-18" y="-12" width="36" height="24" rx="3" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/>${['#ff6b7d','#5a8fe0','#5bb36a','#b48cff'].map((c,i)=>`<rect x="${-14+i*8}" y="-22" width="6" height="14" rx="1.5" fill="${c}"/><path d="M${-14+i*8} -22 l3 -5 l3 5z" fill="${c}"/>`).join('')}</g>`,
 a_notebook:`<g transform="translate(150 174) rotate(-10)"><rect x="-16" y="-20" width="32" height="40" rx="3" fill="#8fc8ff" stroke="#5a96d8" stroke-width="2.5"/><rect x="-11" y="-14" width="22" height="9" rx="2" fill="#fff"/><text x="0" y="-7" font-size="7" font-weight="800" text-anchor="middle" fill="#5a96d8">こくご</text><line x1="-16" y1="8" x2="16" y2="8" stroke="#5a96d8" stroke-width="1.5"/></g>`
});
Object.assign(HAT,{
 h_pencilclip:`<g transform="translate(134 60) rotate(30)"><rect x="-4" y="-18" width="8" height="30" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><path d="M-4 12 L0 22 L4 12 Z" fill="#f6dcb4" stroke="#c9a67a" stroke-width="1.5"/><path d="M-1.2 18 L0 22 L1.2 18Z" fill="#5a4646"/><rect x="-4" y="-24" width="8" height="6" rx="2" fill="#ff9fb8"/></g>`
});
Object.assign(OUTFIT,{
 o_parka:`<path d="M64 162 Q100 150 136 162 L144 220 Q100 230 56 220 Z" fill="#ffd34f" stroke="#e5a91c" stroke-width="3"/><path d="M78 160 Q100 178 122 160" fill="#ffe680" stroke="#e5a91c" stroke-width="2.5"/><line x1="100" y1="170" x2="100" y2="220" stroke="#e5a91c" stroke-width="2"/><g stroke="#fff" stroke-width="2.5" stroke-linecap="round"><line x1="92" y1="168" x2="90" y2="184"/><line x1="108" y1="168" x2="110" y2="184"/></g><rect x="74" y="196" width="52" height="14" rx="5" fill="#ffe680" stroke="#e5a91c" stroke-width="2"/>`
});
Object.assign(WALLX,{
 w_letters:()=>{let s=`<rect width="360" height="200" fill="#fff8ee"/>`;const ch='あいうえおかきくけこさしすせそたちつてとなにぬねの',cs=['#ff8fb1','#8fc8ff','#ffd34f','#8fd46d','#c3a8ff'];let k=0;for(let y=30;y<200;y+=38)for(let x=(y/38|0)%2?150:168;x<360;x+=40){s+=`<text x="${x}" y="${y}" font-size="22" font-weight="800" fill="${cs[k%5]}" opacity=".7">${ch[(k*7)%ch.length]}</text>`;k++}return s}
});
FURN.u_easel=()=>`<g stroke="#a06a3e" stroke-width="5" stroke-linecap="round"><line x1="32" y1="262" x2="48" y2="170"/><line x1="72" y1="262" x2="56" y2="170"/><line x1="52" y1="250" x2="52" y2="170"/></g><rect x="20" y="164" width="64" height="54" rx="3" fill="#fff" stroke="#c98f55" stroke-width="3"/><circle cx="40" cy="186" r="9" fill="#ffd34f"/><path d="M24 214 Q44 192 60 206 Q70 196 80 214 Z" fill="#8fd46d"/><path d="M60 180 q6 -6 12 0" stroke="#5a8fe0" stroke-width="2.5" fill="none"/><rect x="22" y="216" width="60" height="6" rx="2" fill="#c98f55"/>`;
/* ---------- ワールド3・はじめの おと の ごほうび ---------- */
Object.assign(ACC,{
 a_hellobubble:`<g transform="translate(160 150)"><path d="M-22 -18 H22 Q30 -18 30 -10 V8 Q30 16 22 16 H-2 L-12 26 L-10 16 H-22 Q-30 16 -30 8 V-10 Q-30 -18 -22 -18 Z" fill="#fff" stroke="#8fc8ff" stroke-width="2.5"/><text x="0" y="5" font-size="15" font-weight="800" text-anchor="middle" fill="#3f7fc9">Hi!</text></g>`,
 a_paintbrush:`<g transform="translate(150 178) rotate(-30)"><rect x="-3" y="-4" width="6" height="34" rx="3" fill="#c98f55"/><rect x="-5" y="-12" width="10" height="9" fill="#c9c9d6"/><path d="M-5 -12 Q0 -34 5 -12 Z" fill="#ff5a5f"/><path d="M-3 -16 Q0 -28 3 -16 Z" fill="#ffd23f"/></g>`,
 a_wordcards:`<g transform="translate(152 174) rotate(-10)"><rect x="-18" y="-14" width="36" height="24" rx="3" fill="#ffd6e2" stroke="#e0719a" stroke-width="2"/><rect x="-14" y="-20" width="36" height="24" rx="3" fill="#fff" stroke="#8fc8ff" stroke-width="2"/><text x="4" y="-4" font-size="9" font-weight="800" text-anchor="middle" fill="#3f7fc9">I like</text></g>`,
 a_handbell:`<g transform="translate(152 168) rotate(-15)"><rect x="-3" y="10" width="6" height="16" rx="3" fill="#c98f55"/><path d="M-14 10 Q-14 -14 0 -14 Q14 -14 14 10 Z" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/><circle cx="0" cy="12" r="3" fill="#e5a91c"/><path d="M18 -10 q6 4 6 12 M22 -16 q10 8 9 20" fill="none" stroke="#8fc8ff" stroke-width="2.5" stroke-linecap="round"/></g>`,
});
Object.assign(HAT,{
 h_smilepin:`<g transform="translate(136 64)"><circle r="11" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5"/><circle cx="-4" cy="-2" r="1.6" fill="#5a4646"/><circle cx="4" cy="-2" r="1.6" fill="#5a4646"/><path d="M-5 3 Q0 8 5 3" fill="none" stroke="#5a4646" stroke-width="1.8" stroke-linecap="round"/></g>`,
 h_shapeband:`<path d="M46 86 Q100 56 154 86" fill="none" stroke="#c3a8ff" stroke-width="7" stroke-linecap="round"/><polygon points="${star(78,66,9,4)}" fill="#ffd23f" stroke="#e5a91c" stroke-width="1.5"/><circle cx="100" cy="60" r="7" fill="#4f8fff"/><path d="M116 66 C112 58 120 56 122 62 C124 56 132 58 128 66 L122 72 Z" fill="#ff5a5f"/>`,
 h_headphones:`<path d="M50 98 Q50 40 100 40 Q150 40 150 98" fill="none" stroke="#5a6bb8" stroke-width="7" stroke-linecap="round"/><rect x="38" y="88" width="20" height="28" rx="9" fill="#ff8fb1" stroke="#e0719a" stroke-width="2.5"/><rect x="142" y="88" width="20" height="28" rx="9" fill="#ff8fb1" stroke="#e0719a" stroke-width="2.5"/>`,
});
Object.assign(OUTFIT,{
 o_hellotee:`<path d="M66 162 Q100 152 134 162 L142 220 Q100 228 58 220 Z" fill="#fff6c8" stroke="#e5c84a" stroke-width="3"/><text x="100" y="198" font-size="17" font-weight="800" text-anchor="middle" fill="#e0719a">Hello</text>`,
 o_abcdress:`<path d="M72 160 Q100 152 128 160 L148 216 Q100 230 52 216 Z" fill="#8fc8ff" stroke="#5a96d8" stroke-width="3" stroke-linejoin="round"/>${[['A',78,198,'#ff5a5f'],['B',100,210,'#ffd23f'],['C',122,198,'#4fbf5f']].map(([t,x,y,c])=>`<text x="${x}" y="${y}" font-size="15" font-weight="800" text-anchor="middle" fill="${c}" stroke="#fff" stroke-width="1">${t}</text>`).join('')}`,
});
Object.assign(WALLX,{
 w_wordsky:()=>{let s=`<rect width="360" height="200" fill="#dff1ff"/>`;const ws=['Hello','I like','Thank you','one two','I can','a red star'],cs=['#ff8fb1','#4f8fff','#e5a91c','#4fbf5f','#c3a8ff','#ff5a5f'];ws.forEach((w,i)=>{const x=40+(i%3)*120,y=46+Math.floor(i/3)*80;s+=`<ellipse cx="${x+10}" cy="${y-6}" rx="52" ry="22" fill="#fff"/><text x="${x+10}" y="${y}" font-size="16" font-weight="800" text-anchor="middle" fill="${cs[i]}">${w}</text>`});return s},
 w_soundwave:()=>{let s=`<rect width="360" height="200" fill="#fff4fb"/>`;const cs=['#ff8fb1','#8fc8ff','#ffd34f','#8fd46d'];for(let k=0;k<4;k++){let d=`M0 ${40+k*42}`;for(let x=0;x<=360;x+=30)d+=` Q${x+15} ${40+k*42+(x/30%2?-14:14)} ${x+30} ${40+k*42}`;s+=`<path d="${d}" fill="none" stroke="${cs[k]}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`}'abcdefg'.split('').forEach((c,i)=>{s+=`<text x="${24+i*50}" y="${30+(i%2)*120}" font-size="20" font-weight="800" fill="#c3a8ff">${c}</text>`});return s},
});
Object.assign(FLOORX,{
 f_shapesrug:()=>{let s=`<rect y="200" width="360" height="100" fill="#e9c89d"/><rect x="36" y="212" width="288" height="78" rx="14" fill="#fffaf0" stroke="#c3a8ff" stroke-width="4"/>`;const cs=['#ff5a5f','#4f8fff','#ffd23f','#4fbf5f','#ff8fc8'];for(let i=0;i<5;i++){const x=72+i*54,y=251,c=cs[i];s+=i%3===0?`<polygon points="${star(x,y,14,6)}" fill="${c}"/>`:i%3===1?`<circle cx="${x}" cy="${y}" r="12" fill="${c}"/>`:`<rect x="${x-11}" y="${y-11}" width="22" height="22" fill="${c}"/>`}return s},
});
/* ---------- ワールド4「おとの しま」の ごほうび（えいごの へや e4read・e4end）---------- */
const TXT=(x,y,s,t,col='#fff')=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="M PLUS Rounded 1c, sans-serif" font-weight="800" font-size="${s}" fill="${col}">${t}</text>`;
Object.assign(ACC,{
 a_cvcbook:`<g transform="translate(152 172) rotate(-8)"><rect x="-20" y="-15" width="40" height="28" rx="3" fill="#8fc8ff" stroke="#5a96d8" stroke-width="2.5"/><line x1="0" y1="-15" x2="0" y2="13" stroke="#5a96d8" stroke-width="2"/>${TXT(-10,3,10,'cat')}${TXT(10,3,10,'dog')}</g>`,
 a_echoshell:`<g transform="translate(154 170) rotate(-10)"><path d="M0 14 L-16 -8 Q0 -22 16 -8 Z" fill="#ffd0e0" stroke="#e08aa8" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 14 L-8 -12 M0 14 L0 -16 M0 14 L8 -12" stroke="#e08aa8" stroke-width="1.8"/><path d="M20 -14 q6 4 6 12 M25 -20 q10 8 9 20" fill="none" stroke="#8fc8ff" stroke-width="2.5" stroke-linecap="round"/></g>`,
});
Object.assign(HAT,{
 h_letterband:`<path d="M46 86 Q100 54 154 86" fill="none" stroke="#ff8fb1" stroke-width="7" stroke-linecap="round"/>${[['c',72,70,'#8fc8ff'],['a',100,62,'#ffd34f'],['t',128,70,'#8fd46d']].map(([t,x,y,col])=>`<circle cx="${x}" cy="${y}" r="11" fill="${col}" stroke="#fff" stroke-width="2.5"/>${TXT(x,y+5,14,t)}`).join('')}`,
 h_soundbow:`<g transform="translate(132 60)"><path d="M0 0 L-18 -12 L-18 12 Z M0 0 L18 -12 L18 12 Z" fill="#c3a8ff" stroke="#8a6ae0" stroke-width="2.5" stroke-linejoin="round"/><circle r="5" fill="#8a6ae0"/><path d="M24 -18 v14 a4 4 0 1 1 -3 -4" fill="none" stroke="#5a6bb8" stroke-width="2.5" stroke-linecap="round"/></g>`,
});
FURN.u_milk=()=>`<ellipse cx="206" cy="292" rx="16" ry="3.5" fill="#000" opacity=".08"/><path d="M198 236 h16 v8 q8 6 8 16 v28 q0 4 -4 4 h-24 q-4 0 -4 -4 v-28 q0 -10 8 -16z" fill="#fff" stroke="#9ab8d8" stroke-width="2.5" stroke-linejoin="round"/><rect x="196" y="230" width="20" height="8" rx="2" fill="#5a9fe0"/><rect x="192" y="262" width="28" height="16" rx="3" fill="#8fc8ff"/><text x="206" y="274" text-anchor="middle" font-size="9" font-weight="900" fill="#fff" font-family="sans-serif">milk</text><path d="M200 246 q-2 8 -2 12" stroke="#e8f2ff" stroke-width="3" fill="none" stroke-linecap="round"/>`;
FURN.u_sheepcush=()=>`<ellipse cx="290" cy="298" rx="34" ry="4" fill="#000" opacity=".08"/>${[[264,280],[276,266],[292,262],[308,266],[318,280],[306,292],[290,294],[274,292]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="12" fill="#fffaf0" stroke="#e0d4c0" stroke-width="2"/>`).join('')}<ellipse cx="290" cy="280" rx="26" ry="14" fill="#fffaf0"/><ellipse cx="290" cy="276" rx="12" ry="10" fill="#f0d8c0"/><ellipse cx="276" cy="272" rx="6" ry="3" fill="#f0d8c0"/><ellipse cx="304" cy="272" rx="6" ry="3" fill="#f0d8c0"/><circle cx="286" cy="275" r="1.8" fill="${INK}"/><circle cx="294" cy="275" r="1.8" fill="${INK}"/><path d="M287 281 q3 2 6 0" stroke="${INK}" stroke-width="1.5" fill="none"/>`;
FURN.u_egglamp=()=>`<circle cx="76" cy="58" r="26" fill="#fff3b0" opacity=".45"/><line x1="76" y1="0" x2="76" y2="30" stroke="#c99a6c" stroke-width="2.5"/><path d="M76 30 C90 30 94 56 92 64 C90 76 84 80 76 80 C68 80 62 76 60 64 C58 56 62 30 76 30Z" fill="#fff6d8" stroke="#f0bf3c" stroke-width="2.5"/><path d="M62 58 q7 -6 14 0 q7 6 14 0" stroke="#ffb070" stroke-width="3" fill="none"/><ellipse cx="70" cy="44" rx="3" ry="6" fill="#fff" opacity=".8"/>`;
FURN.u_wordtiles=()=>`<ellipse cx="256" cy="252" rx="40" ry="4" fill="#000" opacity=".08"/>${[[220,226,'#ff8fb1','c'],[244,226,'#ffd34f','a'],[268,226,'#8fd46d','t'],[232,204,'#8fc8ff','d'],[256,204,'#c3a8ff','o']].map(([x,y,c,t])=>`<rect x="${x}" y="${y}" width="22" height="22" rx="3" fill="${c}" stroke="#fff" stroke-width="2"/>${TXT(x+11,y+17,16,t)}`).join('')}`;
Object.assign(WALLX,{
 w_phonicswall:()=>{let s=`<rect width="360" height="200" fill="#f3fbff"/>`;const ws=['cat','dog','sun','pig','hen','bus','fox','cup'],cs=['#ff8fb1','#8fc8ff','#ffd34f','#8fd46d'];ws.forEach((w,i)=>{const x=46+(i%4)*90,y=60+Math.floor(i/4)*80;s+=`<rect x="${x-34}" y="${y-26}" width="68" height="40" rx="10" fill="${cs[i%4]}" opacity=".35"/>${TXT(x,y+2,24,w,'#5a6bb8')}`});return s},
});
/* ---------- れんぞくの ごほうび ---------- */
HAT.h_gambaricrown=flowerCrown()+`<polygon points="${star(100,42,13,5.5)}" fill="#ffd34f" stroke="#e5a91c" stroke-width="2.5" stroke-linejoin="round"/><path d="M150 82 q16 4 18 22 M150 82 q10 10 4 26" stroke="#ff8fb1" stroke-width="5" fill="none" stroke-linecap="round"/>`;
FURN.u_bigtrophy=()=>`<ellipse cx="272" cy="276" rx="30" ry="6" fill="rgba(0,0,0,.1)"/><rect x="250" y="254" width="44" height="20" rx="3" fill="#a06a3e"/><rect x="262" y="236" width="20" height="20" fill="#ffd34f" stroke="#e5a91c" stroke-width="2"/><path d="M248 176 h48 v12 q0 36 -24 46 q-24 -10 -24 -46 z" fill="#ffd34f" stroke="#e5a91c" stroke-width="3"/><path d="M248 186 q-16 0 -14 14 q2 12 18 14 M296 186 q16 0 14 14 q-2 12 -18 14" fill="none" stroke="#e5a91c" stroke-width="4"/><polygon points="${star(272,200,10,4.5)}" fill="#fff6a8"/><text x="272" y="268" font-size="10" font-weight="800" text-anchor="middle" fill="#fff">30にち</text>`;
function thumb(it){
 if(['char','outfit','hat','acc'].includes(it.cat)){const eq=it.cat==='char'?{...S.equip,...(S.looks[it.id]||{}),char:it.id}:{...S.equip,[it.cat]:it.id};return charSVG(eq,it.cat==='char'?'happy':'normal')}
 if(it.cat==='wall') return `<svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice">${wallSVG(it.id)}</svg>`;
 if(it.cat==='floor') return `<svg viewBox="0 200 360 100" preserveAspectRatio="xMidYMid slice">${floorSVG(it.id)}</svg>`;
 return `<svg viewBox="${it.box}">${FURN[it.id]()}</svg>`}
const tabs=(list,cur,act)=>`<div class="tabs">${list.map(([k,l])=>`<button class="${k===cur?'on':''}" data-act="${act}" data-arg="${k}">${l}</button>`).join('')}</div>`;
// タブを えらぶと がめんを かきなおすので、よこに スクロールした タブが ひだりはしに もどっていた（まちの おみせ など）。
// タブの ならび（さいしょの ボタンの data-act ごと）の スクロール いちを おぼえて もどし、えらんだ タブが かくれる ときは みえる ところへ
const TABX={},tabKeyOf=t=>{const b=t.querySelector('[data-act]');return b?b.dataset.act:''};
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('tabs')){const k=tabKeyOf(t);if(k)TABX[k]=t.scrollLeft}},true);
function fixTabs(t){
 const k=tabKeyOf(t);if(!k||t.scrollWidth<=t.clientWidth+1)return;
 if(TABX[k]!=null)t.scrollLeft=TABX[k];
 const b=t.querySelector('button.on');if(!b)return;
 const l=b.getBoundingClientRect().left-t.getBoundingClientRect().left+t.scrollLeft,r=l+b.offsetWidth;
 if(l<t.scrollLeft||r>t.scrollLeft+t.clientWidth)t.scrollLeft=Math.max(0,l-(t.clientWidth-b.offsetWidth)/2);
 TABX[k]=t.scrollLeft;
}
if(typeof MutationObserver!=='undefined')new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.classList.contains('tabs'))fixTabs(n);n.querySelectorAll&&n.querySelectorAll('.tabs').forEach(fixTabs)}}).observe(document.documentElement,{childList:true,subtree:true});

/* ---------- さんすうの テスト（ていぎ）---------- */
const TBASE={jplace:8,jgoods:8,wplace:8,wflag:6,wgoods:7,add1:4,add21:7,add22:12,sub1:4.5,add3:8,mix3:9,sub21:8,sub22:14,mul1:4,mul2:4.5,clock1:7,clock2:10,k1yomi:5,k1kaki:5,k2yomi:6,k2kaki:6,kotoba:8,yomi:15,kata:6,bun:10,ealisten:5,eaname:5,ewlisten:6,ewpic:6,e3talk:7,e3count:7,e3sent:12,ephon:7,e4read:9,e4end:7}; // 1もん あたりの きほん びょうすう
const TLV=[{n:10,need:9,mul:1,medal:'🥉',name:'テスト1'},{n:15,need:14,mul:.8,medal:'🥈',name:'テスト2'},{n:20,need:20,mul:.65,medal:'🥇',name:'テスト3'}];
const testLimit=(tid,lv)=>Math.round(TLV[lv].n*TBASE[tid]*TLV[lv].mul*S.settings.testScale);
const testItem=key=>ITEMS.find(i=>i.test===key);
// 🔒 ひみつの なかま：テストに ごうかく した かず（しゅるい×だんかい。れんしゅうは ふくまない）
const passCount=(st=S)=>Object.values(st.tests||{}).filter(t=>t&&t.pass).length;
const SECRETS=ITEMS.filter(i=>i.secret||i.unlock||((i.streak||i.days)&&i.cat==='char')).sort((a,b)=>(a.secret||(a.streak||a.days?900:999))-(b.secret||(b.streak||b.days?900:999))); // ひみつの なかま（テスト・ほかの へや・がんばり カレンダー）
// あたらしく あえる ひみつの なかま（まだ もっていない もの）
// ほかの へやの がんばり で あえる なかま（よむ だけ。docs/house-rooms-spec.md §2）
const lsJSON=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const UNLOCKS={
 chizuPass:{t:'ちずの へやで せかいの パスポートの スタンプを ぜんぶ あつめた',ok:()=>{const c=lsJSON(PKEY('moko-chizu-v1'));return !!(c&&Array.isArray(c.stamps)&&['s0','s1','s2','s3','s4','s5','s6'].every(id=>c.stamps.includes(id)))}},
 treasure50:{t:'たからさがしダンジョンで カードを 50まい あつめた',ok:()=>{const d=lsJSON(PKEY('moko-dungeon-v1')),c=d&&d.treasure&&d.treasure.cards;return !!c&&Object.keys(c).length>=50}},
};
const secretOk=(i,n)=>i.secret?n>=i.secret&&(!i.after||S.owned.includes(i.after)):i.unlock?!!(UNLOCKS[i.unlock]&&UNLOCKS[i.unlock].ok()):false;
const newSecrets=()=>{const n=passCount();return ITEMS.filter(i=>(i.secret||i.unlock)&&!S.owned.includes(i.id)&&secretOk(i,n)).sort((a,b)=>(a.secret||999)-(b.secret||999))};
// つぎに あえる ひみつの なかま（テストの かいすう。おみせ で うすく みせる）
const nextSecret=cat=>{const n=passCount();return ITEMS.filter(i=>i.secret&&(!cat||i.cat===cat)&&!S.owned.includes(i.id)&&!secretOk(i,n)).sort((a,b)=>a.secret-b.secret)[0]||null};
// まだの ひみつの なかまの もらいかた（おみせ の シルエット）
const lockHint=i=>i.unlock?(UNLOCKS[i.unlock]||{}).t+'ら':i.days?`📅 あわせて ${i.days}にち`:i.streak?`📅 ${i.streak}にち れんぞく`:`🏆 ${i.secret}かい ごうかく`;
const parseKey=key=>{const [tid,l]=key.split('-');return{tid,lv:Number(l)-1}};
const testUnlocked=key=>{const {tid,lv}=parseKey(key);return lv===0||ADMIN()||!!(S.tests[tid+'-'+lv]||{}).pass};
const passRule=L=>L.need===L.n?'ぜんもん せいかい':`${L.need}もん いじょう せいかい`;

/* ---------- ポップアップと ボタン ---------- */
function showPop(html){const o=$('#ov');o.innerHTML=`<div class="pop">${html}</div>`;o.classList.remove('hide')}
function closePop(){$('#ov').classList.add('hide');$('#ov').innerHTML=''}
const ACT={};
/* ---------- もんだい・テストを なかまごとの タブで わける（ながい スクロールを へらす）---------- */
// えらんだ タブは へやごとに おぼえる（moko-cattab-へや。みための べんり だけ・こどもの データでは ない）
const QCATS={
 sansu:[['add','➕たしざん',['add1','add21','add22','add3']],['sub','➖ひきざん',['sub1','sub21','sub22','mix3']],['mul','✖️くく',['mul1','mul2']],['clock','🕐とけい',['clock1','clock2']]],
 kokugo:[['kanji','かんじ',['k1yomi','k1kaki','k2yomi','k2kaki']],['kotoba','ことば',['kotoba','bun','kata']],['yomi','よみとり',['yomi']]],
 eigo:[['abc','もじ',['ealisten','eaname']],['word','ことば',['ewlisten','ewpic']],['w3','あいさつ・ぶん',['e3talk','e3count','e3sent']],['oto','おと',['ephon','e4read','e4end']]],
};
const catKey=room=>'moko-cattab-'+room;
function catGet(room){try{return localStorage.getItem(catKey(room))||''}catch(e){return ''}}
function catSet(room,k){try{localStorage.setItem(catKey(room),k)}catch(e){}}
// しゅくだい（HW）で きた ときは その もんだいの タブに する
function catFor(room,id){const c=(QCATS[room]||[]).find(c=>c[2].includes(id));if(c)catSet(room,c[0])}
// ids の なかから いまの タブの ぶん だけ。タブが 1つ しか ない ときは バーを ださない
function catPick(room,ids,ready){   // ready：いま できる もの（えいご：まだ ひらいていない もんだいの タブを さいしょに ださない）
 if(window.__allTabs)return{bar:'',ids,cur:''};   // じどうテスト よう（ぜんぶ ならべる）
 const cs=(QCATS[room]||[]).map(([k,l,list])=>({k,l,ids:list.filter(x=>ids.includes(x))})).filter(c=>c.ids.length);
 const known=new Set(cs.flatMap(c=>c.ids)),rest=ids.filter(x=>!known.has(x));if(rest.length)cs.push({k:'etc',l:'そのほか',ids:rest});
 if(cs.length<=1)return{bar:'',ids,cur:cs[0]?cs[0].k:''};
 const c=cs.find(c=>c.k===catGet(room))||(ready&&cs.find(c=>c.ids.some(x=>ready.includes(x))))||cs[0];
 return{bar:tabs(cs.map(c=>[c.k,c.l]),c.k,'ctab').replace('class="tabs"','class="tabs ctabs"'),ids:c.ids,cur:c.k};
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const f=ACT[b.dataset.act];if(f)f(b.dataset.arg,b)});
/* ---------- おなじ テストばかり つづけない（2026-12：かんたんな テストを なんども やって ⭐を ためていた）---------- */
// おなじ しゅるいの テスト（れんしゅうも）を 1じかんに なんども → 4・5かいめは ⭐ はんぶん、6かいめ からは 1/4。はじめての ごうかくの アイテムは そのまま
// S.trep＝{ しゅるい: [はじめた じこく…] }（1じかんより まえの ものは けす）
const REP_WIN=60*60*1000;
const repList=tid=>((S.trep||{})[tid]||[]).filter(x=>Date.now()-x<REP_WIN);
const repCount=tid=>repList(tid).length;
function repMark(tid){if(!S.trep)S.trep={};const now=Date.now();for(const k in S.trep){S.trep[k]=S.trep[k].filter(x=>now-x<REP_WIN);if(!S.trep[k].length)delete S.trep[k]}S.trep[tid]=[...(S.trep[tid]||[]),now];return S.trep[tid].length}
const repPts=(p,n)=>!n||n<=3?p:n<=5?Math.ceil(p/2):Math.floor(p/4);
const repLabel=n=>n<=3?'':n<=5?'⭐ はんぶん':'⭐ 1/4';
// ほかの テストを すすめる ボタン（まだ やっていない もの から）
function repOthers(tid,types){return types.filter(x=>x.id!==tid).map(x=>({x,n:repCount(x.id),r:Math.random()})).sort((a,b)=>a.n-b.n||a.r-b.r).slice(0,2).map(o=>o.x)}
function repNoteHTML(tid,n,types){
 if(n<3)return'';
 const os=repOthers(tid,types);
 return `<div class="repnote"><b>🔁 おなじ テストを 1じかんで ${n}かい やったよ</b><div>${n===3?'つぎから ⭐が へっちゃうよ。':n<=5?'いまは ⭐が はんぶんに なっているよ。':'いまは ⭐が すこし しか もらえないよ。'}ほかの テストにも ちょうせん しよう！</div>${os.length?`<div class="repbtns">${os.map(o=>`<button data-act="tsug" data-arg="${o.id}">${o.name}</button>`).join('')}</div>`:''}</div>`}
const popAdd=h=>{const p=document.querySelector('#ov .pop');if(!p||!h)return;const b=p.querySelectorAll('.btns');b.length?b[0].insertAdjacentHTML('beforebegin',h):p.insertAdjacentHTML('beforeend',h)};
// テストの まえ：つぎが 4かいめ いじょう なら しらせる
function repWarn(tid){const n=repCount(tid)+1;if(n<4)return;popAdd(`<div class="repnote"><b>🔁 おなじ テストが つづいているよ</b><div>この テストは 1じかんに ${n}かいめ。${n<=5?'⭐が はんぶんに なるよ':'⭐が 1/4 に なるよ'}。ほかの テストも やってみよう！</div></div>`)}
/* ---------- あたらしい へや（ちず・プログラミング）の 🏆テスト（さんすう・こくご・えいご と おなじ ルール）---------- */
// CZTYPES：テストの しゅるい（pts＝れんしゅうで 1もん せいかいの ⭐ の もと。TBASE で じかん、ITEMS の test:'しゅるい-だんかい' で ごほうび）
const CZTYPES=[
 {id:'jplace',name:'にほんの ばしょ',ex:'ひかった けんは どこ？',pts:2,room:'chizu',world:'jp'},
 {id:'jgoods',name:'にほんの めいぶつ',ex:'りんご → あおもりけん',pts:2,room:'chizu',world:'jp'},
 {id:'wplace',name:'せかいの くにの ばしょ',ex:'ひかった くには どこ？',pts:2,room:'chizu',world:'w'},
 {id:'wflag',name:'こっき',ex:'この はたの くには？',pts:2,room:'chizu',world:'w'},
 {id:'wgoods',name:'せかいの めいぶつ',ex:'おすし → にほん',pts:2,room:'chizu',world:'w'},
 {id:'prog',name:'プログラミング',ex:'3もんの パズル',pts:4,room:'program'},   // テストは program/index.html の なかで（core.js を よまない へや）
];
const CZTYPE=Object.fromEntries(CZTYPES.map(t=>[t.id,t]));
const ctPracPts=tid=>(CZTYPE[tid]?CZTYPE[tid].pts:1)*S.settings.practiceMul;
// テストの まえの おしらせ（o.limit：びょう。null なら じかん せいげん なし。o.act：スタートの data-act）
function ctReadyPop(key,prac,o={}){
 const {tid,lv}=parseKey(key),L=TLV[lv],it=testItem(key),T=CZTYPE[tid]||{name:tid},lim=o.limit===undefined?testLimit(tid,lv):o.limit,n=o.n||L.n,need=o.need||L.need;
 showPop(`<div class="medal">${prac?'✏️':L.medal}</div><h3>${T.name}<br>${L.name}${prac?' の れんしゅう':''}</h3>
 <div style="text-align:left;line-height:1.8;margin:8px 0">・もんだい：${n}もん<br>${lim?`・じかん：<b>${lim}びょう</b><br>`:'・じかんは きにしなくて いいよ<br>'}${o.rule||'・まちがえても やりなおしは できないよ'}<br>${prac?`・せいかい 1もんで <b>⭐${ctPracPts(tid)}</b>（ふだんの ${S.settings.practiceMul}ばい！）<br>・${need===n?'ぜんもん せいかい':need+'もん いじょう せいかい'}で ボーナス ⭐${S.settings.practiceBonus}`:`・${need===n?'ぜんもん せいかい':need+'もん いじょう せいかい'}で ごうかく`}</div>
 ${prac?'':it?`<div style="width:90px;margin:0 auto">${thumb(it)}</div><div>ごほうび：<b>${it.name}</b></div>`:''}
 <div class="btns"><button class="big gray" data-act="close">やめる</button><button class="big ${prac?'sub':''}" data-act="${o.act||'ctstart'}" data-arg="${key}${prac?'|p':''}">スタート！</button></div>`);
 repWarn(tid)}
// テストの いちらん（1しゅるいぶん）
function ctListCard(t,o={}){
 return `<div class="card"><b>${t.name}</b><small style="display:block;color:#a88f8f">${t.ex||''}</small>${TLV.map((L,lv)=>{const key=t.id+'-'+(lv+1),st=S.tests[key]||{},it=testItem(key),open=testUnlocked(key),n=o.n||L.n,need=o.need||L.need,lim=o.noLimit?null:testLimit(t.id,lv);
  return `<div class="trow ${st.pass?'pass':''}"><div class="tth">${it?thumb(it):''}</div><div class="lbl"><b>${L.medal} ${L.name}${it?`　<span style="color:#e0719a">${it.name}</span>`:''}</b><small>${n}もん${lim?` ／ ⏱${lim}びょう`:''} ／ ${need===n?'ぜんもん せいかい':need+'もん いじょう せいかい'}で ごうかく</small><small>${st.pass?'✔ ごうかく ずみ！':open?(st.best!=null?'さいこう：'+st.best+'もん':'ちょうせん できるよ！'):'🔒 まえの テストに ごうかく すると ひらくよ'}</small>
   <div class="tbtns"><button class="prac" data-act="${o.ready||'ctready'}" data-arg="${key}|p">✏️ れんしゅう <span>⭐×${S.settings.practiceMul}</span></button><button class="${open?'':'off'}" data-act="${open?(o.ready||'ctready'):'tlock'}" data-arg="${key}">🏆 テスト</button></div></div></div>`}).join('')}</div>`}
// テストの おわり：⭐・アイテム・きょうの もくひょう・けっかの ポップアップ
// t：{key,tid,lv,prac,ok,n,need,i,earned,rep}、o：{goal(), types:[{id,name}], ready, act, timeout}
function ctFinish(t,o={}){
 const L=TLV[t.lv],it=testItem(t.key),act=o.act||'ctstart',ready=o.ready||'ctready',types=o.types||[],timeout=!!o.timeout;
 const note=()=>popAdd(repNoteHTML(t.tid,t.rep,types));
 if(t.prac){
  const okLine=t.ok>=t.need,bonus=okLine?repPts(S.settings.practiceBonus,t.rep):0;
  if((S.settings.pracGoal||(typeof HW!=='undefined'&&HW&&t.key===HW.key))&&o.goal)o.goal(); // ともだちの しゅくだい も もくひょうに かぞえる
  if(bonus)S.points+=bonus;save();
  okLine?sBuy():sNg();
  showPop(`${charSVG(S.equip,okLine?'happy':'oops',okLine?'hop':'')}<h3>${timeout?'じかん ぎれ！':'れんしゅう おわり！'}</h3><div>${timeout?`${t.n}もん ちゅう ${t.i}もん まで こたえて ${t.ok}もん せいかい`:`${t.n}もん ちゅう ${t.ok}もん せいかい`}</div>
  <div class="stars" style="margin:8px 0">⭐＋${t.earned+bonus}${bonus?` <small style="font-size:15px">（ボーナス＋${bonus}）</small>`:''}</div>
  <div class="muted">${okLine?'テストなら ごうかく できる ちょうし！🏆':`テストの ごうかくまで あと ${t.need-t.ok}もん！`}</div>
  <div class="btns"><button class="big sub" data-act="${act}" data-arg="${t.key}|p">もういちど</button>${testUnlocked(t.key)?`<button class="big" data-act="${ready}" data-arg="${t.key}">テストへ 🏆</button>`:''}</div>
  <div class="btns"><button class="big gray" data-act="close">とじる</button></div>`);
  note();return}
 const pass=t.ok>=t.need,st=S.tests[t.key]||{},first=pass&&!st.pass;
 if(o.goal)o.goal();
 S.tests[t.key]={pass:!!(st.pass||pass),best:Math.max(st.best||0,t.ok)};
 const agBase=pass&&!first?t.ok*ctPracPts(t.tid)+(S.settings.practiceBonus||0):0,agTb=pass&&!first?(S.settings.retestPts||0):0,agPf=pass&&!first&&t.ok===t.n?(S.settings.perfect||0):0,again=repPts(agBase+agTb+agPf,t.rep);
 if(first&&it)grantItem(it.id);if(again)S.points+=again;
 const failPts=pass?0:repPts(t.ok*Math.max(1,Math.round(ctPracPts(t.tid)/(S.settings.practiceMul||1))),t.rep);if(failPts)S.points+=failPts;
 save();
 if(pass){sBuy();const room=it&&(it.cat==='furn'||it.cat==='wall'||it.cat==='floor');
  showPop(`<div class="medal">${L.medal}</div><h3>ごうかく！</h3><div>${t.n}もん ちゅう ${t.ok}もん せいかい</div>
  ${first&&it?`<div style="width:110px;margin:8px auto">${room?thumb(it):charSVG({...S.equip,[it.cat]:it.id},'happy','hop')}</div><div><b>${it.name}</b> を ゲット！</div>
  <div class="btns"><button class="big gray" data-act="close">あとで</button><button class="big" data-act="ctwear" data-arg="${it.id}">${room?'おへやを みる':'つけてみる'}</button></div>`
  :`${again?`<div class="stars" style="margin:8px 0">⭐＋${again}</div><div class="muted">${t.ok===t.n?'ぜんもん せいかい！':'また ごうかく できたね！'}${t.rep>3?'<br>（おなじ テストが つづいたので '+repLabel(t.rep)+'）':''}</div>`:''}<div class="btns"><button class="big" data-act="close">OK</button></div>`}`)}
 else{sNg();
  showPop(`${charSVG(S.equip,'oops')}<h3>${timeout?'じかん ぎれ！':'ざんねん！'}</h3><div>${timeout?`${t.n}もん ちゅう ${t.i}もん まで こたえて `:''}${t.ok}もん せいかい（ごうかくは ${t.need}もん）</div>${failPts?`<div class="stars" style="margin:8px 0">⭐＋${failPts}</div><div class="muted">せいかい した ぶんの ⭐だよ</div>`:''}<div class="muted">れんしゅう して また ちょうせん しよう！</div>
  <div class="btns"><button class="big gray" data-act="close">とじる</button><button class="big" data-act="${act}" data-arg="${t.key}">もういちど</button></div>`)}
 note()}
ACT.ctwear=a=>{closePop();const it=ITEM[a];if(!it)return;if(it.cat!=='furn')equipItem(a);save();location.href=it.cat==='furn'?'../index.html':['outfit','hat','acc'].includes(it.cat)?'../index.html#dress':'../index.html#dress-room'};
if(!ACT.tlock)ACT.tlock=()=>{sNg();showPop(`<h3>🔒</h3><div>まえの テストに ごうかく すると ちょうせん できるよ！</div><div class="btns"><button class="big" data-act="close">OK</button></div>`)};
/* ---------- まちの じゅうにんの「しゅくだい」（machi/ から #hw=だれ|テスト で くる）---------- */
// れんしゅうを さいごまで やると S.hw[だれ]＝じこく。まちに もどると おれいを してくれる
const HW=(()=>{const m=/[#&]hw=([a-z_]+)\|([\w-]+)/.exec(location.hash);return m?{mob:m[1],key:m[2]}:null})();
function hwDone(){if(!HW)return false;S.hw[HW.mob]=Date.now();save();return true}
const hwBack=()=>HW?`<div class="hwdone">📒 しゅくだい できたね！<a class="big" href="../machi/index.html" style="text-decoration:none;text-align:center;display:block;margin-top:6px">🏘️ まちに もどって おしえる</a></div>`:'';
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register(document.querySelector('meta[name=sw]').content).catch(()=>{});
