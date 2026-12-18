export const VERSION = '0.2.0';
export const SAVE_VERSION = 3;
export const TILE_SETS={classic:{name:'Classic Ivory'},violet:{name:'Violet Porcelain',requires:'amethyst-owl'}};
export function hasTileSet(state,id){return !!TILE_SETS[id]&&(!TILE_SETS[id].requires||state.owned.includes(TILE_SETS[id].requires));}
export function selectTileSet(state,id){if(!hasTileSet(state,id))return null;return {...state,tileSet:id};}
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
export const LAYOUTS={
  petite:stack('petite','The Little Nook',[[0,0,8,4],[2,.5,4,3],[3,1,2,2]]),
  grand:stack('grand','Grand Cabinet',[[0,0,12,8],[2,2,8,4],[4,2.5,4,3],[5,3,2,2]])
};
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
  return {id,layout,seed,hunt,original:tiles,tiles,history:[],moves:0,hints:0,shuffles:0,completed:false};
}
export function freshState(seed,id){return {schema:SAVE_VERSION,bookmarks:0,totalClears:0,owned:[],display:null,motion:true,showFree:true,tileSet:'classic',game:newGame('petite',seed,id,true)};}
function copy(s){return structuredClone(s);}
export function match(state,a,b){
  const g=state.game;
  if(g.completed||!legalPair(g.tiles.find(t=>t.id===a),g.tiles.find(t=>t.id===b),g.tiles))return null;
  const next=copy(state),ng=next.game;
  ng.history.push({tiles:ng.tiles,moves:ng.moves});
  ng.tiles=ng.tiles.filter(t=>t.id!==a&&t.id!==b);ng.moves++;
  if(!ng.tiles.length){
    ng.completed=true;next.totalClears++;next.bookmarks+=ng.layout==='grand'?15:5;
    if(ng.hunt&&!next.owned.includes('amethyst-owl'))next.owned.push('amethyst-owl');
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
export function chooseLayout(state,layout,seed,id,hunt){const next=copy(state);next.game=newGame(layout,seed,id,hunt);return next;}
export function place(state){if(!state.owned.includes('amethyst-owl'))return null;const next=copy(state);next.display=next.display?'': 'amethyst-owl';return next;}
export function migrate(raw){let s=copy(raw);if(s.schema===1){s.showFree=true;s.schema=2;}if(s.schema===2){s.tileSet='classic';s.schema=3;}return s;}
export function validateSave(raw){
  if(!raw||typeof raw!=='object')throw Error('Not a save file');
  const s=migrate(raw);
  const count=(x)=>Number.isSafeInteger(x)&&x>=0;
  if(s.schema!==SAVE_VERSION||!count(s.bookmarks)||!count(s.totalClears)||!Array.isArray(s.owned)||s.owned.some(x=>x!=='amethyst-owl')||new Set(s.owned).size!==s.owned.length||
    ![null,'','amethyst-owl'].includes(s.display)||(s.display&&!s.owned.includes(s.display))||typeof s.motion!=='boolean'||typeof s.showFree!=='boolean'||!hasTileSet(s,s.tileSet))throw Error('Invalid save fields');
  const g=s.game,L=LAYOUTS[g?.layout];
  if(!L||!Number.isInteger(g.seed)||g.seed<0||g.seed>0xffffffff||typeof g.id!=='string'||g.id.length>100||typeof g.hunt!=='boolean'||typeof g.completed!=='boolean'||!count(g.moves)||!count(g.hints)||!count(g.shuffles)||!Array.isArray(g.history)||g.history.length>1000)throw Error('Invalid puzzle');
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
  return {schema:SAVE_VERSION,bookmarks:s.bookmarks,totalClears:s.totalClears,owned:[...s.owned],display:s.display,motion:s.motion,showFree:s.showFree,tileSet:s.tileSet,game:{id:g.id,layout:g.layout,seed:g.seed,hunt:g.hunt,original,tiles,history,moves:g.moves,hints:g.hints,shuffles:g.shuffles,completed:g.completed}};
}
