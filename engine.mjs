export const VERSION = '0.6.1';
export const SAVE_VERSION = 7;
export const TILE_SETS={classic:{name:'Classic Ivory'},violet:{name:'Violet Porcelain',requires:'amethyst-owl'},bibliophile:{name:'Gilded Library',requires:'collected-poems'},owl:{name:'Owl Cabinet',requires:'owl-clock'}};
export function hasTileSet(state,id){return !!TILE_SETS[id]&&(!TILE_SETS[id].requires||state.owned.includes(TILE_SETS[id].requires));}
export function selectTileSet(state,id){if(!hasTileSet(state,id))return null;return {...state,tileSet:id};}
export const TREASURES={
  'amethyst-owl':{name:'Amethyst Owl',art:'amethyst-owl.webp',description:'Violet glass, a little guardian for your home.',source:'Treasure Hunt'},
  'violet-teapot':{name:'Violet Tea Service',art:'violet-teapot.webp',description:'A porcelain teapot, painted with violets and edged in gold.',source:'Treasure Hunt'},
  'collected-poems':{name:'Collected Poems',art:'collected-poems.webp',description:'A shelf of well-loved volumes with gilt lettering.',source:'Treasure Hunt'},
  'twilight-lamp':{name:'Twilight Lamp',art:'twilight-lamp.webp',description:'Amethyst stained glass and a warm antique brass base.',source:'Curiosity Market',price:40},
  'owl-clock':{name:'Owl Mantel Clock',art:'owl-clock.webp',description:'A beautifully engraved antique brass timepiece.',source:'Treasure Hunt'},
  'violet-journal':{name:'Pressed Violet Journal',art:'violet-journal.webp',description:'A book of keepsakes, earned through seven daily puzzle clears.',source:'Daily Puzzles'},
  'magnifier':{name:'Antiquarian’s Lens',art:'magnifier.webp',description:'A brass magnifying glass for studying little treasures.',source:'Curiosity Market',price:55},
  'owl-bookend':{name:'Owl Bookend',art:'owl-bookend.webp',description:'A carved walnut owl, ever watchful over your books.',source:'Treasure Hunt'},
  'violet-brooch':{name:'Amethyst Brooch',art:'violet-brooch.webp',description:'An heirloom violet stone nestled in antique gold filigree.',source:'Treasure Hunt'},
  'owl-teacup':{name:'Owl Teacup',art:'owl-teacup.webp',description:'A tiny painted owl peers over gilded porcelain.',source:'Curiosity Market',price:35},
  'antique-globe':{name:'Antiquarian’s Globe',art:'antique-globe.webp',description:'A miniature brass globe for dreams of distant lands.',source:'Curiosity Market',price:65},
  'moonlit-inkwell':{name:'Moonlit Inkwell',art:'moonlit-inkwell.webp',description:'Violet glass fit for a writer’s desk, discovered in a Treasure Hunt.',source:'Treasure Hunt'}
};
export function nextTreasure(state){return Object.keys(TREASURES).find(id=>!state.owned.includes(id)&&TREASURES[id].source==='Treasure Hunt')||null;}
export function purchase(state,id,date=null){const t=TREASURES[id],price=marketPrice(id,date);if(!t?.price||state.owned.includes(id)||state.bookmarks<price)return null;return {...state,bookmarks:state.bookmarks-price,owned:[...state.owned,id],wishlist:state.wishlist.filter(x=>x!==id)};}
export const COLLECTIONS=[
  {id:'violet-heirlooms',name:'Violet Heirlooms',items:['amethyst-owl','violet-teapot','owl-clock'],reward:20},
  {id:'bookish-finds',name:'The Booklover’s Cabinet',items:['collected-poems','twilight-lamp','violet-journal','magnifier','owl-bookend'],reward:35},
  {id:'antiquarian-curios',name:'The Antiquarian’s Curios',items:['violet-brooch','owl-teacup','antique-globe','moonlit-inkwell'],reward:50}
];
export const SLOTS={
  'parlour-table':{name:'Parlour side table',room:'parlour',art:'walnut-table',furniture:'Walnut Pedestal'},
  'parlour-mantel':{name:'Mantel position',room:'parlour',art:'walnut-mantel',furniture:'Marble-topped Console'},
  'parlour-curio':{name:'Curio cabinet nook',room:'parlour',art:'walnut-cabinet',furniture:'Walnut Curio Cabinet'},
  'parlour-shelf':{name:'Display shelf position',room:'parlour',art:'cream-console',furniture:'Gilt Display Console'},
  'parlour-occasional':{name:'Occasional table',room:'parlour',art:'edwardian-table',furniture:'Edwardian Occasional Table'},
  'library-table':{name:'Library side table',room:'library',art:'walnut-table',furniture:'Reading Room Pedestal'},
  'library-shelf':{name:'Library shelf position',room:'library',art:'walnut-cabinet',furniture:'Library Display Cabinet'},
  'library-desk':{name:'Writing desk',room:'library',art:'walnut-desk',furniture:'Antiquarian Writing Desk'}
};
export function libraryUnlocked(s){return s.owned.includes('collected-poems');}
export function slotUnlocked(s,id){
  if(!Object.hasOwn(SLOTS,id))return false;
  if(id==='parlour-table')return true;
  if(id==='parlour-mantel')return s.owned.length>=3;
  if(id==='parlour-curio')return s.totalClears>=10;
  if(id==='parlour-shelf')return COLLECTIONS[0].items.every(t=>s.owned.includes(t));
  if(id==='parlour-occasional')return s.owned.length>=8;
  if(!libraryUnlocked(s))return false;
  return id==='library-table'||s.legacySlots?.includes(id)||(id==='library-shelf'&&s.totalClears>=6)||(id==='library-desk'&&s.owned.includes('twilight-lamp'));
}
export function slotRequirement(id,s){
  if(slotUnlocked(s,id))return '';
  if(id==='parlour-mantel')return 'Discover 3 treasures ('+s.owned.length+'/3)';
  if(id==='parlour-curio')return 'Clear 10 puzzles ('+s.totalClears+'/10)';
  if(id==='parlour-shelf')return 'Complete Violet Heirlooms ('+COLLECTIONS[0].items.filter(t=>s.owned.includes(t)).length+'/3)';
  if(id==='parlour-occasional')return 'Discover 8 treasures ('+s.owned.length+'/8)';
  if(!libraryUnlocked(s))return 'Discover Collected Poems';
  return id==='library-shelf'?'Clear 6 puzzles ('+Math.min(6,s.totalClears)+'/6)':id==='library-desk'?'Collect the Twilight Lamp (40 Bookmarks)':'';
}
export function emptyRooms(display=null){return Object.fromEntries(Object.keys(SLOTS).map(id=>[id,id==='parlour-table'?display||null:null]));}
// Each position awards one distinct starter piece; alternate pieces are collected once.
export const FURNITURE=Object.fromEntries(Object.entries(SLOTS).map(([id,t])=>['f-'+id,{name:t.furniture,art:'furniture-'+t.art+'.webp',slot:id}]));
Object.assign(FURNITURE,{
  'f-violet-rococo':{name:'Violet Rococo Table',art:'furniture-violet-table.webp',clears:4},
  'f-amethyst-curio':{name:'Amethyst Glass Cabinet',art:'furniture-violet-cabinet.webp',collection:'violet-heirlooms'},
  'f-violet-desk':{name:'Lavender Writing Desk',art:'furniture-violet-desk.webp',clears:12},
  'f-edwardian':{name:'Edwardian Elegance',art:'furniture-edwardian-table.webp',price:35},
  'f-cream-gilt':{name:'Ivory & Gilt Console',art:'furniture-cream-console.webp',price:50}
});
export function furnitureOwned(s,id){
  const f=FURNITURE[id];if(!Object.hasOwn(FURNITURE,id))return false;
  if(f.slot)return slotUnlocked(s,f.slot);
  if(f.clears)return s.totalClears>=f.clears;
  if(f.collection)return COLLECTIONS.find(c=>c.id===f.collection).items.every(t=>s.owned.includes(t));
  return s.furniturePurchases.includes(id);
}
export function furnitureRequirement(s,id){const f=FURNITURE[id];if(!f||furnitureOwned(s,id))return '';return f.slot?slotRequirement(f.slot,s):f.price?'Curiosity Market · '+f.price+' Bookmarks':f.collection?'Complete Violet Heirlooms':'Clear '+f.clears+' puzzles ('+s.totalClears+'/'+f.clears+')';}
export function furnitureAt(s,slot){if(!slotUnlocked(s,slot))return null;return Object.hasOwn(s.furniture,slot)?s.furniture[slot]:'f-'+slot;}
export function furnitureLocation(s,id){return Object.keys(SLOTS).find(k=>furnitureAt(s,k)===id)||null;}
// All items are scaled to the room's compatible display stations. Swap an occupied destination, or store its furniture.
export function moveFurniture(s,id,slot){
  if(!slotUnlocked(s,slot)||!furnitureOwned(s,id))return null;
  const from=furnitureLocation(s,id),old=furnitureAt(s,slot);if(from===slot)return null;
  const furniture={...s.furniture,[slot]:id},rooms={...s.rooms};
  if(from){furniture[from]=old;if(!old)rooms[from]=null;}
  return {...s,furniture,rooms,display:rooms['parlour-table']};
}
export function storeFurniture(s,slot){
  if(!furnitureAt(s,slot))return null;
  const rooms={...s.rooms,[slot]:null};
  return {...s,furniture:{...s.furniture,[slot]:null},rooms,display:rooms['parlour-table']};
}
export const MARKET_ITEMS=[...Object.keys(TREASURES).filter(k=>TREASURES[k].price),...Object.keys(FURNITURE).filter(k=>FURNITURE[k].price)];
export function marketSpec(date){
  if(!dateValid(date))throw Error('Invalid market date');
  const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000),week=Math.floor((day-2)/7);
  const offset=((week%MARKET_ITEMS.length)+MARKET_ITEMS.length)%MARKET_ITEMS.length;
  const order=MARKET_ITEMS.map((_,i)=>MARKET_ITEMS[(offset+i)%MARKET_ITEMS.length]);
  return {week,bargain:order[0],featured:order.slice(0,3),order};
}
export function marketPrice(id,date=null){const item=TREASURES[id]||FURNITURE[id];if(!item?.price)return null;return date&&marketSpec(date).bargain===id?Math.ceil(item.price*.8):item.price;}
export function purchaseFurniture(s,id,date=null){const f=FURNITURE[id],price=marketPrice(id,date);if(!f?.price||furnitureOwned(s,id)||s.bookmarks<price)return null;return {...s,bookmarks:s.bookmarks-price,furniturePurchases:[...s.furniturePurchases,id],wishlist:s.wishlist.filter(x=>x!==id)};}
export function toggleWishlist(s,id){if(!MARKET_ITEMS.includes(id)||s.owned.includes(id)||(Object.hasOwn(FURNITURE,id)&&furnitureOwned(s,id)))return null;return {...s,wishlist:s.wishlist.includes(id)?s.wishlist.filter(x=>x!==id):[...s.wishlist,id]};}
export function claimCollection(s,id){const c=COLLECTIONS.find(c=>c.id===id);if(!c||s.claimed.includes(id)||!c.items.every(t=>s.owned.includes(t)))return null;return {...s,bookmarks:s.bookmarks+c.reward,claimed:[...s.claimed,id]};}
const EPS = 1e-6;
export const FACES = {};
for (let n = 1; n <= 9; n++) for (const [code, suit] of [['d','Dots'],['b','Bamboo'],['c','Characters']]) {
  const id = code+n; FACES[id] = {id, group:id, suit:code, n, label:suit+' '+n};
}
for (const [id,symbol,label] of [['e','東','East Wind'],['s','南','South Wind'],['w','西','West Wind'],['n','北','North Wind'],['r','中','Red Dragon'],['g','發','Green Dragon'],['q','白','White Dragon']]) FACES[id]={id,group:id,suit:'honor',symbol,label};
for (let i=1;i<=4;i++) {
  FACES['f'+i]={id:'f'+i,group:'flower',suit:'flower',n:i,label:['Plum','Orchid','Chrysanthemum','Bamboo Flower'][i-1]};
  FACES['t'+i]={id:'t'+i,group:'season',suit:'season',n:i,label:['Spring','Summer','Autumn','Winter'][i-1]};
}
function stack(id,name,rects) {
  const pos=[]; let j=0;
  for (const [z,[x,y,w,h]] of rects.entries())
    for(let r=0;r<h;r++) for(let c=0;c<w;c++) pos.push({id:j++,x:x+c,y:y+r,z});
  return {id,name,pos};
}
function shaped(id,name,layers,clears,description){
 const pos=[];let j=0;
 for(const [z,layer] of layers.entries())for(const [row,spans] of layer.entries())for(const [start,n] of spans)for(let x=0;x<n;x++)pos.push({id:j++,x:start+x,y:row+(z?1:0),z});
 const minX=Math.min(...pos.map(t=>t.x));for(const t of pos)t.x-=minX;return {id,name,pos,clears,description};
}
const centered=widths=>widths.map(n=>n?[[6-n/2,n]]:[]);
export const LAYOUTS={
  petite:stack('petite','The Little Nook',[[0,0,8,4],[2,.5,4,3],[3,1,2,2]]),
  library:stack('library','The Library Steps',[[0,0,10,5],[2,1,6,3],[4,1.5,2,2]]),
  grand:stack('grand','Grand Cabinet',[[0,0,12,8],[2,2,8,4],[4,2.5,4,3],[5,3,2,2]]),
  owl:shaped('owl','The Watchful Owl',[centered([8,10,10,8,6,4]),centered([6,4,4]),centered([2,2])],1,'A broad owl silhouette with layered plumage.'),
  pyramid:shaped('pyramid','The Pyramid',[centered([2,4,6,8,10,12]),centered([2,4,6,8]),centered([2,2])],3,'A stepped triangular arrangement.'),
  hourglass:shaped('hourglass','The Hourglass',[centered([10,8,6,4,6,8,10]),centered([6,4,2,4,6])],5,'Two broad fans joined by a narrow centre.'),
  butterfly:shaped('butterfly','The Butterfly',[[[[0,4],[8,4]],[[1,5],[6,5]],[[2,8]],[[2,8]],[[1,5],[6,5]],[[0,4],[8,4]]],centered([8,6,6,8])],8,'Winged symmetry with a raised central body.'),
  diamond:shaped('diamond','The Diamond',[centered([2,4,6,8,10,12,10,8,6,4,2]),centered([4,6,8,6,4]),centered([2,4,2])],12,'A sprawling faceted shape, three layers deep.'),
  crown:shaped('crown','The Amethyst Crown',[[[[0,2],[5,2],[10,2]],[[0,2],[5,2],[10,2]],[[0,12]],[[0,12]],[[1,10]],[[1,10]],[[2,8]]],centered([2,10,10,10,8]),centered([2,8,6])],20,'The regal, multi-layered crown of the Parliament.')
};
export function layoutUnlocked(s,id){return Object.hasOwn(LAYOUTS,id)&&s.totalClears>=(LAYOUTS[id].clears||0);}
export function rng(seed) {let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a; t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function shuffled(arr,random){const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const overlap=(a,b)=>Math.min(a+1,b+1)-Math.max(a,b)>EPS;
export function isFree(t,tiles){
  if(!t) return false;
  let left=false,right=false;
  for(const p of tiles){
    if(p.id===t.id)continue;
    if(p.z>t.z&&overlap(t.x,p.x)&&overlap(t.y,p.y))return false;
    if(p.z===t.z&&overlap(t.y,p.y)){
      if(Math.abs((p.x+1)-t.x)<EPS)left=true;
      if(Math.abs((t.x+1)-p.x)<EPS)right=true;
    }
  }
  return !(left&&right);
}
export function legalPair(a,b,tiles){return !!(a&&b&&a.id!==b.id&&FACES[a.face]?.group===FACES[b.face]?.group&&isFree(a,tiles)&&isFree(b,tiles));}
export function legalMatches(tiles){const free=tiles.filter(t=>isFree(t,tiles));const out=[];for(let i=0;i<free.length;i++)for(let j=i+1;j<free.length;j++)if(FACES[free[i].face].group===FACES[free[j].face].group)out.push([free[i].id,free[j].id]);return out;}
function removalSequence(pos,random) {
  let remaining=[...pos]; const seq=[];
  while(remaining.length){
    const free=shuffled(remaining.filter(t=>isFree(t,remaining)),random);
    if(free.length<2)return null;
    const [a,b]=free;seq.push([a.id,b.id]);remaining=remaining.filter(t=>t.id!==a.id&&t.id!==b.id);
  }return seq;
}
function pairGroups(faces,random){
  const groups={};for(const id of faces){const g=FACES[id]?.group;if(!g)throw Error('Unknown face');(groups[g]??=[]).push(id);}
  const pairs=[];for(const v of Object.values(groups)){if(v.length%2)throw Error('Odd matching group');const list=shuffled(v,random);for(let i=0;i<list.length;i+=2)pairs.push(list.slice(i,i+2));}
  return shuffled(pairs,random);
}
function makeFaces(layout,random){
  const regular=Object.values(FACES).filter(f=>f.group===f.id).map(f=>f.id);
  if(layout==='grand')return [...regular.flatMap(id=>[id,id,id,id]),'f1','f2','f3','f4','t1','t2','t3','t4'];
  if(layout==='library')return [...regular.flatMap(id=>[id,id]),'f1','f2','t1','t2'];
  if(layout!=='petite'){const pairs=LAYOUTS[layout].pos.length/2,first=shuffled(regular,random),second=shuffled(regular,random);return [...first,...second,...shuffled(regular,random)].slice(0,pairs).flatMap(id=>[id,id]);}
  // 24 distinct regular matching groups; 48 physical tiles.
  return shuffled(regular,random).slice(0,24).flatMap(id=>[id,id]);
}
export function verifySolution(tiles,solution){
  let remaining=[...tiles];
  for(const [i,j] of solution){
    const a=remaining.find(t=>t.id===i),b=remaining.find(t=>t.id===j);
    if(!legalPair(a,b,remaining))return false;
    remaining=remaining.filter(t=>t.id!==i&&t.id!==j);
  }return remaining.length===0;
}
export function assignSolvable(positions,faces,seed) {
  if(positions.length!==faces.length||positions.length%2) return null;
  const random=rng(seed);
  for(let attempt=0;attempt<60;attempt++){
    const sequence=removalSequence(positions,random);
    if(!sequence)continue;
    const pairs=pairGroups(faces,random);
    const byId=new Map();
    sequence.forEach(([a,b],i)=>{byId.set(a,pairs[i][0]);byId.set(b,pairs[i][1]);});
    const tiles=positions.map(t=>({id:t.id,x:t.x,y:t.y,z:t.z,face:byId.get(t.id)}));
    if(verifySolution(tiles,sequence))return {tiles,solution:sequence};
  }return null;
}
export function generate(layout,seed){
  if(!LAYOUTS[layout])throw Error('Unknown layout');
  const result=assignSolvable(LAYOUTS[layout].pos,makeFaces(layout,rng((seed^0x9e3779b9)>>>0)),seed);
  if(!result)throw Error('Could not construct a verified board');
  return result;
}
export function newGame(layout,seed,id,hunt=false){
  const {tiles}=generate(layout,seed);
  return {id,layout,seed,hunt,treasure:hunt?'amethyst-owl':null,original:tiles,tiles,history:[],moves:0,hints:0,shuffles:0,completed:false};
}
export function freshState(seed,id){return {schema:SAVE_VERSION,bookmarks:0,totalClears:0,owned:[],display:null,motion:true,showFree:true,tileSet:'classic',rooms:emptyRooms(),legacySlots:[],furniture:{},furniturePurchases:[],wishlist:[],layoutClears:{},claimed:[],daily:freshDaily(),league:freshLeague(),game:newGame('petite',seed,id,true)};}
function copy(s){return structuredClone(s);}
export function match(state,a,b){
  const g=state.game;
  if(g.completed||!legalPair(g.tiles.find(t=>t.id===a),g.tiles.find(t=>t.id===b),g.tiles))return null;
  const next=copy(state),ng=next.game;
  ng.history.push({tiles:ng.tiles,moves:ng.moves});
  ng.tiles=ng.tiles.filter(t=>t.id!==a&&t.id!==b);ng.moves++;
  if(!ng.tiles.length){
    ng.completed=true;next.totalClears++;next.layoutClears={...next.layoutClears,[ng.layout]:(next.layoutClears?.[ng.layout]||0)+1};next.bookmarks+=rewardFor(ng.layout);
    if(ng.hunt&&ng.treasure&&!next.owned.includes(ng.treasure))next.owned.push(ng.treasure);
  }
  return next;
}
export function undo(state){
  if(state.game.completed||!state.game.history.length)return null;
  const next=copy(state),prev=next.game.history.pop();
  next.game.tiles=prev.tiles;next.game.moves=prev.moves;return next;
}
export function reshuffle(state,seed){
  if(state.game.completed)return null;
  const g=state.game,result=assignSolvable(g.tiles,g.tiles.map(t=>t.face),seed);
  if(!result)return null;
  const next=copy(state);next.game.history.push({tiles:next.game.tiles,moves:next.game.moves});
  next.game.tiles=result.tiles;next.game.shuffles++;return next;
}
export function restart(state){if(state.game.completed)return null;const next=copy(state);Object.assign(next.game,{tiles:copy(next.game.original),history:[],moves:0,hints:0,shuffles:0});return next;}
export function chooseLayout(state,layout,seed,id,hunt){if(!layoutUnlocked(state,layout))return null;const next=copy(state);next.game=newGame(layout,seed,id,hunt);next.game.treasure=hunt?nextTreasure(state):null;return next;}
export function rewardFor(layout){const n=LAYOUTS[layout]?.pos.length||48;return n>=120?15:n>=72?10:5;}
export function place(state,id='amethyst-owl',slot='parlour-table'){
  if(!state.owned.includes(id)||!furnitureAt(state,slot))return null;
  const rooms={...state.rooms},same=rooms[slot]===id;
  for(const key of Object.keys(rooms))if(rooms[key]===id)rooms[key]=null;
  if(!same)rooms[slot]=id;
  return {...state,rooms,display:rooms['parlour-table']};
}
export function removeFromSlot(state,slot){if(!slotUnlocked(state,slot)||!state.rooms[slot])return null;const rooms={...state.rooms,[slot]:null};return {...state,rooms,display:rooms['parlour-table']};}
export function freshDaily(){return {active:null,completed:{}};}
export function dateValid(date){return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>='2020-01-01'&&date<='2099-12-31'&&Number.isFinite(Date.parse(date+'T00:00:00Z'))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date;}
export function dailySpec(date){
  if(!dateValid(date))throw Error('Invalid puzzle date');
  const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
  const layout=['petite','library','petite','library','petite','grand','library'][day%7];
  return {layout,seed:Math.imul(day^0x9dcf571f,0x85ebca6b)>>>0};
}
export function startDaily(s,date,today){if(!dateValid(date)||!dateValid(today)||date>today||Object.hasOwn(s.daily.completed,date))return null;
  if(s.daily.active?.date===date)return s;
  const spec=dailySpec(date);return {...s,daily:{...s.daily,active:{date,game:newGame(spec.layout,spec.seed,'daily-'+date,false)}}};
}
export function updateDaily(s,action,...args){
  const d=s.daily.active;if(!d)return null;
  let changed;const proxy={...s,game:d.game};
  if(action==='match')changed=match(proxy,...args);
  else if(action==='undo')changed=undo(proxy);
  else if(action==='shuffle')changed=reshuffle(proxy,...args);
  else if(action==='restart')changed=restart(proxy);
  else if(action==='hint'&&legalMatches(d.game.tiles).length)changed={...proxy,game:{...d.game,hints:d.game.hints+1}};
  if(!changed)return null;
  if(!changed.game.completed)return {...s,daily:{...s.daily,active:{date:d.date,game:changed.game}}};
  if(Object.hasOwn(s.daily.completed,d.date))return null;
  const count=Object.keys(s.daily.completed).length+1,bonus=count%7===0?10:0,reward=15+bonus,owned=[...s.owned];
  if(count>=7&&!owned.includes('violet-journal'))owned.push('violet-journal');
  return {...s,owned,totalClears:s.totalClears+1,layoutClears:{...s.layoutClears,[d.game.layout]:(s.layoutClears[d.game.layout]||0)+1},bookmarks:s.bookmarks+reward,daily:{active:null,completed:{...s.daily.completed,[d.date]:{hints:changed.game.hints,shuffles:changed.game.shuffles,reward}}}};
}

export const RIVALS=[
  {id:'montague',name:'Lord Montague',art:'montague.webp',description:'An old-fashioned gentleman with an alarming competitive streak.',seconds:9.5,cap:105},
  {id:'beatrix',name:'Beatrix',art:'beatrix.webp',description:'A meticulous bookworm. Never underestimates a good endgame.',seconds:7.5,cap:195},
  {id:'isadora',name:'Lady Isadora',art:'isadora.webp',description:'An icy champion with an immaculate winning record.',seconds:6.0,cap:Infinity}
];
export const RANKS=[{name:'Copper',min:0},{name:'Silver',min:45},{name:'Gold',min:105},{name:'Amethyst',min:195},{name:'Grand Parliament',min:320}];
export function rankAt(points){return RANKS.findLast(r=>points>=r.min)||RANKS[0];}
export function freshLeague(){return {points:0,best:0,wins:0,losses:0,draws:0,battle:null,last:null};}
export function startBattle(state,rivalId,seed,id){
  if(state.league.battle)return null;const rival=RIVALS.find(r=>r.id===rivalId);if(!rival)return null;
  const game=newGame('petite',seed,id,false),random=rng(seed^0xa7c11fe3);let elapsed=0;
  // Scripted virtual opponent following a verified solution, with a seeded pace per pair.
  const schedule=Array.from({length:24},()=>Math.round(elapsed+=(rival.seconds*(.72+random()*.56))*1000));
  return {...state,league:{...state.league,battle:{rivalId,game,schedule,elapsed:0}}};
}
export function opponentPairs(battle){return battle.schedule.filter(t=>t<=battle.elapsed+battle.game.hints*10000).length;}
export function finishBattle(state,concede=false){
  const b=state.league.battle;if(!b||(!concede&&!b.game.completed))return null;
  const next=copy(state),l=next.league,adjusted=b.elapsed+b.game.hints*10000,opTime=b.schedule.at(-1),result=concede?'loss':adjusted<opTime?'win':adjusted===opTime?'draw':'loss';
  const change=result==='win'?15:result==='draw'?5:-5,old=l.points;
  const cap=RIVALS.find(r=>r.id===b.rivalId).cap;l.points=Math.max(0,l.points+(change>0?Math.max(0,Math.min(change,cap-l.points)):change));l.best=Math.max(l.best,l.points);l[result==='win'?'wins':result==='draw'?'draws':'losses']++;
  const earned=concede?0:result==='win'?10:5;
  next.bookmarks+=earned;if(!concede){next.totalClears++;next.layoutClears={...next.layoutClears,petite:(next.layoutClears?.petite||0)+1};}
  l.last={rivalId:b.rivalId,result,elapsed:b.elapsed,adjusted,opTime,change:l.points-old,earned,concede};l.battle=null;return next;
}
export function battleMatch(state,a,b,elapsed){
  const battle=state.league.battle;if(!battle)return null;
  const changed=match({...state,game:battle.game},a,b);if(!changed)return null;
  const next={...state,league:{...state.league,battle:{...battle,game:changed.game,elapsed:Math.max(battle.elapsed,Math.round(elapsed))}}};
  // Normal rewards are deliberately discarded — the League awards exactly once.
  return changed.game.completed?finishBattle(next):next;
}
export function battleHint(state,elapsed){
  const b=state.league.battle;if(!b||!legalMatches(b.game.tiles).length)return null;
  return {...state,league:{...state.league,battle:{...b,elapsed:Math.max(b.elapsed,Math.round(elapsed)),game:{...b.game,hints:b.game.hints+1}}}};
}
export function migrate(raw){let s=copy(raw);if(s.schema===1){s.showFree=true;s.schema=2;}if(s.schema===2){s.tileSet='classic';s.schema=3;}if(s.schema===3){s.league=freshLeague();s.game.treasure=s.game.hunt&&!s.owned.includes('amethyst-owl')?'amethyst-owl':null;s.schema=4;}if(s.schema===4){s.rooms=emptyRooms(s.display);s.display=s.rooms['parlour-table'];s.claimed=[];s.daily=freshDaily();s.schema=5;}if(s.schema===5){s.legacySlots=Array.isArray(s.owned)&&s.owned.includes('collected-poems')?['library-shelf','library-desk']:[];s.schema=6;}if(s.schema===6){if(!s.rooms||!['parlour-table','library-table','library-shelf','library-desk'].every(k=>Object.hasOwn(s.rooms,k)))throw Error('Missing legacy room display');s.rooms={...emptyRooms(),...s.rooms};s.furniture={};s.furniturePurchases=[];s.wishlist=[];s.layoutClears={};s.schema=7;}return s;}
export function validateSave(raw){
  if(!raw||typeof raw!=='object')throw Error('Not a save file');
  const s=migrate(raw);
  const count=(x)=>Number.isSafeInteger(x)&&x>=0;
  if(s.schema!==SAVE_VERSION||!count(s.bookmarks)||!count(s.totalClears)||!Array.isArray(s.owned)||s.owned.some(x=>!Object.hasOwn(TREASURES,x))||new Set(s.owned).size!==s.owned.length||
    (s.display!==null&&s.display!==''&&!s.owned.includes(s.display))||typeof s.motion!=='boolean'||typeof s.showFree!=='boolean'||!hasTileSet(s,s.tileSet))throw Error('Invalid save fields');
  const checkGame=(g)=>{
  const L=LAYOUTS[g?.layout];
  if(!L||!Number.isInteger(g.seed)||g.seed<0||g.seed>0xffffffff||typeof g.id!=='string'||g.id.length>100||typeof g.hunt!=='boolean'||(g.treasure!==null&&(!g.hunt||!Object.hasOwn(TREASURES,g.treasure)||TREASURES[g.treasure].source!=='Treasure Hunt'))||typeof g.completed!=='boolean'||!count(g.moves)||!count(g.hints)||!count(g.shuffles)||!Array.isArray(g.history)||g.history.length>1000)throw Error('Invalid puzzle');
  const positions=new Map(L.pos.map(t=>[t.id,t]));
  const check=(tiles,full=false)=>{
    if(!Array.isArray(tiles)||tiles.length>L.pos.length||tiles.length%2||(full&&tiles.length!==L.pos.length))throw Error('Invalid tile count');
    const ids=new Set(),groups={};
    for(const t of tiles){const p=positions.get(t.id);if(!p||ids.has(t.id)||p.x!==t.x||p.y!==t.y||p.z!==t.z||!FACES[t.face])throw Error('Invalid tile');ids.add(t.id);const key=FACES[t.face].group;groups[key]=(groups[key]||0)+1;}
    if(Object.values(groups).some(n=>n%2))throw Error('Unpaired tile group');
    return tiles.map(t=>({id:t.id,x:t.x,y:t.y,z:t.z,face:t.face}));
  };
  const original=check(g.original,true),tiles=check(g.tiles);
  // Original board is reproducible and verified by generator, not trusted from imported text.
  const expected=generate(g.layout,g.seed).tiles;
  if(original.some((t,i)=>t.face!==expected[i]?.face||t.id!==expected[i]?.id))throw Error('Original puzzle differs from seed');
  if(g.completed!== (tiles.length===0))throw Error('Inconsistent completion state');
  const originalFaces={};for(const t of original)originalFaces[t.face]=(originalFaces[t.face]||0)+1;
  const withinOriginal=(list)=>{const counts={};for(const t of list){counts[t.face]=(counts[t.face]||0)+1;if(counts[t.face]>originalFaces[t.face])throw Error('Invalid tile inventory');}return list;};
  withinOriginal(tiles);
  const history=g.history.map(h=>{if(!count(h?.moves))throw Error('Invalid history');return {tiles:withinOriginal(check(h.tiles)),moves:h.moves};});
  return {id:g.id,layout:g.layout,seed:g.seed,hunt:g.hunt,treasure:g.treasure,original,tiles,history,moves:g.moves,hints:g.hints,shuffles:g.shuffles,completed:g.completed};
  };
  const game=checkGame(s.game),l=s.league;
  if(!l||!['points','best','wins','losses','draws'].every(k=>count(l[k]))||l.best<l.points)throw Error('Invalid league');
  let battle=null,last=null;
  if(l.battle!==null){
    const b=l.battle,g=checkGame(b.game),r=RIVALS.find(r=>r.id===b.rivalId);
    if(!r||g.layout!=='petite'||g.hunt||g.completed||g.treasure!==null||!count(b.elapsed)||b.elapsed>864000000||!Array.isArray(b.schedule)||g.shuffles!==0)throw Error('Invalid league battle');
    const expected=startBattle({league:freshLeague()},r.id,g.seed,g.id).league.battle.schedule;
    if(expected.length!==b.schedule.length||expected.some((t,i)=>t!==b.schedule[i]))throw Error('Invalid rival schedule');
    battle={rivalId:r.id,game:g,schedule:expected,elapsed:b.elapsed};
  }
  if(l.last!==null){const a=l.last;if(!a||!RIVALS.some(r=>r.id===a.rivalId)||!['win','loss','draw'].includes(a.result)||!['elapsed','adjusted','opTime','earned'].every(k=>count(a[k]))||!Number.isInteger(a.change)||a.change < -5||a.change>15||typeof a.concede!=='boolean')throw Error('Invalid league result');
    last={rivalId:a.rivalId,result:a.result,elapsed:a.elapsed,adjusted:a.adjusted,opTime:a.opTime,change:a.change,earned:a.earned,concede:a.concede};
  }
  if(!Array.isArray(s.legacySlots)||new Set(s.legacySlots).size!==s.legacySlots.length||s.legacySlots.some(id=>!['library-shelf','library-desk'].includes(id))||(s.legacySlots.length&&!libraryUnlocked(s)))throw Error('Invalid legacy display unlocks');
  if(!Array.isArray(s.furniturePurchases)||new Set(s.furniturePurchases).size!==s.furniturePurchases.length||s.furniturePurchases.some(id=>!Object.hasOwn(FURNITURE,id)||!FURNITURE[id].price))throw Error('Invalid furniture purchases');
  if(!s.furniture||typeof s.furniture!=='object'||Array.isArray(s.furniture)||Object.entries(s.furniture).some(([k,v])=>!slotUnlocked(s,k)||(v!==null&&!furnitureOwned(s,v))))throw Error('Invalid furniture placements');
  const placed=Object.keys(SLOTS).map(k=>furnitureAt(s,k)).filter(Boolean);
  if(new Set(placed).size!==placed.length)throw Error('Duplicate furniture');
  if(!Array.isArray(s.wishlist)||new Set(s.wishlist).size!==s.wishlist.length||s.wishlist.some(id=>!MARKET_ITEMS.includes(id)||s.owned.includes(id)||(Object.hasOwn(FURNITURE,id)&&furnitureOwned(s,id))))throw Error('Invalid wishlist');
  if(!s.layoutClears||typeof s.layoutClears!=='object'||Array.isArray(s.layoutClears)||Object.entries(s.layoutClears).some(([k,v])=>!Object.hasOwn(LAYOUTS,k)||!count(v))||Object.values(s.layoutClears).reduce((a,b)=>a+b,0)>s.totalClears)throw Error('Invalid layout records');
  const rooms=s.rooms,roomItems=[];
  if(!rooms||Object.keys(rooms).length!==Object.keys(SLOTS).length||Object.keys(SLOTS).some(k=>!Object.hasOwn(rooms,k)||(rooms[k]!==null&&(!s.owned.includes(rooms[k])||!furnitureAt(s,k)))))throw Error('Invalid room display');
  for(const id of Object.values(rooms))if(id!==null)roomItems.push(id);
  if(new Set(roomItems).size!==roomItems.length||rooms['parlour-table']!==s.display)throw Error('Inconsistent display');
  if(!Array.isArray(s.claimed)||new Set(s.claimed).size!==s.claimed.length||s.claimed.some(id=>!COLLECTIONS.find(c=>c.id===id&&c.items.every(t=>s.owned.includes(t)))))throw Error('Invalid collection rewards');
  const d=s.daily;if(!d||!d.completed||typeof d.completed!=='object'||Array.isArray(d.completed))throw Error('Invalid daily records');
  const completed={};
  for(const [date,r] of Object.entries(d.completed)){
    if(!dateValid(date)||!r||!count(r.hints)||!count(r.shuffles)||![15,25].includes(r.reward))throw Error('Invalid daily record');
    completed[date]={hints:r.hints,shuffles:r.shuffles,reward:r.reward};
  }
  let active=null;if(d.active!==null){const a=d.active;if(!a||!dateValid(a.date)||Object.hasOwn(completed,a.date))throw Error('Invalid active daily');
    const spec=dailySpec(a.date),g=checkGame(a.game);if(g.layout!==spec.layout||g.seed!==spec.seed||g.id!=='daily-'+a.date||g.hunt||g.completed)throw Error('Daily board differs from date');
    active={date:a.date,game:g};}
  return {schema:SAVE_VERSION,bookmarks:s.bookmarks,totalClears:s.totalClears,owned:[...s.owned],display:s.display,rooms:{...rooms},legacySlots:[...s.legacySlots],furniture:{...s.furniture},furniturePurchases:[...s.furniturePurchases],wishlist:[...s.wishlist],layoutClears:{...s.layoutClears},claimed:[...s.claimed],daily:{active,completed},motion:s.motion,showFree:s.showFree,tileSet:s.tileSet,league:{points:l.points,best:l.best,wins:l.wins,losses:l.losses,draws:l.draws,battle,last},game};
}
