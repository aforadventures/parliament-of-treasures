import * as E from './engine.mjs';
const $=id=>document.getElementById(id);
let state,db=null,selected=null,hinted=[],busy=false,saveLocked=false,owlReaction='',reactionTimer=0,activeTab='play',reg=null,resizeFrame=0;
const clone=x=>structuredClone(x);
const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const gameId=()=>crypto.randomUUID?.()||'g-'+Date.now()+'-'+rand();
const status=(msg)=>{$('gameMessage').textContent=msg;$('settingsMessage').textContent=msg;};
function openDB(){return new Promise((res,rej)=>{const req=indexedDB.open('parliament-of-treasures',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);req.onblocked=()=>rej(Error('Storage upgrade blocked'));});}
function dbRead(){return new Promise((res,rej)=>{const r=db.transaction('saves','readonly').objectStore('saves').get('current');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function dbWrite(value){return new Promise((res,rej)=>{const t=db.transaction('saves','readwrite');t.objectStore('saves').put(value,'current');t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('Save aborted'));});}
function updateStorageStatus(){Promise.resolve(navigator.storage?.persisted?.()).then(p=>{$('storageStatus').textContent=p?'Persistent storage granted. Keep an external backup as well.':'Local storage only; persistent storage not confirmed. Keep an external backup.';}).catch(()=>{$('storageStatus').textContent='Storage persistence status unavailable.';});}
async function commit(next,message='',restore=false){
  if(!next||busy)return false;
  if(saveLocked&&!restore){status('Your existing save needs recovery. Restore a valid backup before making changes.');return false;}busy=true;const prev=state;
  try{
    if(!db)throw Error('Storage unavailable');
    await dbWrite(next);
    state=next;saveLocked=false;$('saveStatus').textContent='Saved on device';status(message);render();return true;
  }catch(e){state=prev;status('Could not save. Your last saved state is unchanged. Export a backup and check device storage.');$('saveStatus').textContent='Save failed';render();return false;}
  finally{busy=false;}
}
function renderFace(face,tileSet=state?.tileSet||'classic'){
  if(tileSet==='violet')return renderViolet(face);

  const d=document.createElement('div');d.className='face';const f=E.FACES[face];
  if(f.suit==='d'||f.suit==='b'){
    const inner=document.createElement('div'),n=f.n,cols=n===1?1:n<=6?2:3,rows=Math.ceil(n/cols);
    inner.className=f.suit==='d'?'dotface':'bamboo';if(n===1)inner.classList.add('one');
    inner.style.setProperty('--cols',cols);inner.style.setProperty('--rows',rows);
    for(let i=0;i<n;i++){const p=document.createElement('span');p.className=f.suit==='d'?'pip':'stick';if(f.suit==='d')p.style.setProperty('--pip',['#2d5271','#ae4657','#37724e'][n===1?1:(i+n)%3]);else if((i===0&&n%2===1)||n===1)p.classList.add('red');inner.appendChild(p);}d.appendChild(inner);
  }else if(f.suit==='c'){const x=document.createElement('div');x.className='character';x.textContent=CN[f.n]||f.n;const s=document.createElement('small');s.textContent='萬';x.appendChild(s);d.appendChild(x);}
  else if(f.suit==='honor'){const x=document.createElement('div');x.className='honor';x.textContent=f.symbol; x.style.color=face==='r'?'#a63345':face==='g'?'#267047':'#3d3c55';const s=document.createElement('small');s.textContent=face.toUpperCase();x.appendChild(s);d.appendChild(x);}
  else {const x=document.createElement('div');x.className=f.suit;x.textContent=f.suit==='flower'?['✿','❀','✾','❁'][f.n-1]:['✽','☀','❧','❄'][f.n-1];const s=document.createElement('small');s.textContent=(f.suit==='flower'?'F':'S')+f.n;x.appendChild(s);d.appendChild(x);}return d;
}
const CN=['','一','二','三','四','五','六','七','八','九'];
function renderViolet(face){
  const f=E.FACES[face],d=document.createElement('div');d.className='face violet-face';
  if(f.suit==='d'||f.suit==='b'){
    const inner=document.createElement('div'),n=f.n,cols=n===1?1:n<=6?2:3,rows=Math.ceil(n/cols);
    inner.className=f.suit==='d'?'porcelain-blooms':'porcelain-leaves';
    inner.style.setProperty('--cols',cols);inner.style.setProperty('--rows',rows);
    for(let i=0;i<n;i++){const p=document.createElement('span');p.className=f.suit==='d'?'porcelain-bloom':'porcelain-leaf';p.textContent=f.suit==='d'?'✿':'◆';inner.appendChild(p);}
    const numeral=document.createElement('span');numeral.className='tile-numeral';numeral.textContent=n;
    d.append(inner,numeral);
  }else if(f.suit==='c'){
    const x=document.createElement('div');x.className='botanical-character';x.textContent=f.n;const s=document.createElement('small');s.textContent='❧';x.appendChild(s);d.appendChild(x);
  }else{
    const labels={e:['☀','E'],s:['♜','S'],w:['☾','W'],n:['✦','N'],r:['❦','RD'],g:['❧','GD'],q:['◇','WD'],f1:['✿','F1'],f2:['❀','F2'],f3:['✾','F3'],f4:['❁','F4'],t1:['✽','S1'],t2:['☀','S2'],t3:['❧','S3'],t4:['❄','S4']};
    const [sym,label]=labels[face],x=document.createElement('div');x.className='botanical-honor';x.textContent=sym;const tag=document.createElement('small');tag.textContent=label;x.appendChild(tag);d.appendChild(x);
  }
  return d;
}
function previewSets(){
  for(const [id,set] of [['classicPreview','classic'],['violetPreview','violet']]){
    const root=$(id);root.replaceChildren();
    for(const face of ['d3','b4','c6','r','f1']){const tile=document.createElement('div');tile.className='preview-tile '+(set==='violet'?'violet-tile':'');tile.appendChild(renderFace(face,set));root.appendChild(tile);}
  }
}
function react(kind){
  if(!state?.motion)return;
  const image=$('companionOwl');clearTimeout(reactionTimer);image.classList.remove('react-match','react-win','react-hint','react-stuck');
  void image.offsetWidth;image.classList.add('react-'+kind);
  reactionTimer=setTimeout(()=>image.classList.remove('react-'+kind),850);
}
function renderBoard(){
  const g=state?.game;if(!g||activeTab!=='play')return;
  const board=$('board'),shell=$('boardShell'),layout=E.LAYOUTS[g.layout];
  board.className=(g.layout==='grand'?'grand':'petite')+(state.tileSet==='violet'?' violet-board':'');board.replaceChildren();
  const width=shell.clientWidth,land=window.innerWidth>window.innerHeight;
  const w=Math.max(...layout.pos.map(t=>t.x+1)),h=Math.max(...layout.pos.map(t=>t.y+1)),maxZ=Math.max(...layout.pos.map(t=>t.z));
  const maxHeight=land?Math.max(260,window.innerHeight-285):Math.max(300,window.innerHeight-260);
  const unit=Math.max(12,Math.min((width-24)/(w+maxZ*.13), (maxHeight-24)/(h*1.23+maxZ*.27)));
  const tileH=unit*1.23,boardH=h*tileH+maxZ*unit*.20+22,boardW=w*unit+maxZ*unit*.13;
  board.style.height=boardH+'px';board.style.setProperty('--face-size',Math.max(9,unit*.46)+'px');board.style.setProperty('--depth',Math.max(2,unit*.08)+'px');
  if(g.hunt&&!g.completed){const reveal=document.createElement('div');reveal.className='reveal';const image=document.createElement('img');image.src='./assets/amethyst-owl.webp';image.alt='';reveal.appendChild(image);board.appendChild(reveal);}
  const x0=(width-boardW)/2+maxZ*unit*.13,y0=11+maxZ*unit*.20;
  const sorted=[...g.tiles].sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);
  for(const t of sorted){
    const free=E.isFree(t,g.tiles),b=document.createElement('button');
    b.className='tile'+(state.tileSet==='violet'?' violet-tile':'')+(!free&&state.showFree?' blocked':'')+(t.id===selected?' selected':'')+(hinted.includes(t.id)?' hinted':'');
    b.style.cssText+=';left:'+ (x0+t.x*unit-t.z*unit*.13)+'px;top:'+ (y0+t.y*tileH-t.z*unit*.20)+'px;width:'+ (unit-1)+'px;height:'+ (tileH-2)+'px;z-index:'+(10+t.z*1000+Math.floor(t.y*20)+Math.floor(t.x))+';';
    b.dataset.tile=t.id;b.setAttribute('aria-label',E.FACES[t.face].label+(free?', available':', blocked'));
    b.setAttribute('aria-pressed',String(selected===t.id));b.setAttribute('aria-disabled',String(!free));
    b.appendChild(renderFace(t.face));b.addEventListener('click',()=>touch(t.id));board.appendChild(b);
  }
  $('finish').hidden=!g.completed;
  if(g.completed){$('finishText').textContent=(g.hunt?'The Amethyst Owl is safely in your collection. ':'')+'+'+(g.layout==='grand'?15:5)+' Bookmarks.';$('unlockText').hidden=!g.hunt;$('unlockText').textContent=g.hunt?'Violet Porcelain is available in the Tile Cabinet.':'';}
  
}
function render(){
  if(!state)return;const g=state.game;document.body.classList.toggle('no-motion',!state.motion);
  $('balance').textContent=state.bookmarks;$('modeTitle').textContent=g.hunt?'TREASURE HUNT':'CLASSIC MAHJONG';$('layoutTitle').textContent=E.LAYOUTS[g.layout].name;
  const pairs=E.legalMatches(g.tiles).length;$('boardSummary').textContent=g.tiles.length+' tiles remaining · '+pairs+' available '+(pairs===1?'pair':'pairs');
  $('hint').disabled=g.completed||pairs===0;$('undo').disabled=g.completed||!g.history.length;$('shuffle').disabled=g.completed;$('restart').disabled=g.completed;
  $('discoveryText').textContent=g.completed?(g.hunt?'A lovely find! Visit the Parlour.':'A cleared board, beautifully done.'):(g.hunt?'Clear the tiles to discover the treasure beneath.':'Enjoy a classic, uninterrupted puzzle.');
  $('owlText').textContent=g.completed?'A splendid victory!':pairs===0?'Hmm… even a clever owl needs a shuffle.':owlReaction||'I have a good feeling about this puzzle.';
  const owns=state.owned.includes('amethyst-owl');$('ownership').textContent=owns?'Discovered! A violet glass owl for your Parlour.':'Complete a treasure hunt to discover this keepsake.';
  $('placeBtn').disabled=!owns;$('placeBtn').textContent=state.display?'Remove':'Display';$('displayImg').hidden=!state.display;$('emptySlot').hidden=!!state.display;$('displaySlot').disabled=!owns;
  const violetAvailable=E.hasTileSet(state,'violet');
  $('selectClassic').disabled=state.tileSet==='classic';$('selectClassic').textContent=state.tileSet==='classic'?'In use':'Use Classic Ivory';
  $('selectViolet').disabled=!violetAvailable||state.tileSet==='violet';$('selectViolet').textContent=!violetAvailable?'Locked':state.tileSet==='violet'?'In use':'Use Violet Porcelain';
  $('violetUnlock').hidden=violetAvailable;document.querySelectorAll('.set-card').forEach(c=>c.classList.toggle('active-set',c.dataset.set===state.tileSet));
  $('motion').checked=state.motion;$('showFree').checked=state.showFree;renderBoard();
}
async function touch(id){
  if(busy||!state)return;const g=state.game,t=g.tiles.find(t=>t.id===id);if(!t||g.completed)return;
  if(!E.isFree(t,g.tiles)){status('That tile is blocked. Clear the tiles above it or open one side.');return;}
  if(selected===id){selected=null;hinted=[];renderBoard();return;}
  if(selected===null){selected=id;hinted=[];renderBoard();return;}
  const first=selected;selected=null;hinted=[];const next=E.match(state,first,id);
  if(next){const lines=['Nicely spotted!','An excellent match.','Oh, clever!','Onward, my friend.'];owlReaction=lines[next.game.moves%lines.length];const ok=await commit(next,next.game.completed?'Puzzle complete!':E.legalMatches(next.game.tiles).length?'':'No available pairs. Undo a move, shuffle or restart.');if(ok)react(next.game.completed?'win':E.legalMatches(next.game.tiles).length?'match':'stuck');}
  else {selected=id;status('Choose a matching free tile.');renderBoard();}
}
function switchTab(tab){activeTab=tab;document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==tab);document.querySelectorAll('.tab').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});render();}
document.querySelectorAll('.tab').forEach(x=>x.addEventListener('click',()=>switchTab(x.dataset.tab)));
$('newGame').onclick=()=>{if(!state||busy)return;$('newDialog').showModal();};
$('playAgain').onclick=async()=>{if(busy)return;selected=null;hinted=[];owlReaction='';await commit(E.chooseLayout(state,state.game.layout,rand(),gameId(),state.game.hunt),'');};
$('visitParlour').onclick=()=>switchTab('house');
$('newDialog').addEventListener('close',async()=>{if($('newDialog').returnValue!=='start'||!state||busy)return;const data=new FormData($('newDialog').querySelector('form'));selected=null;hinted=[];owlReaction='';try{await commit(E.chooseLayout(state,data.get('layout'),rand(),gameId(),data.get('hunt')==='yes'),'');}catch(e){status('Could not generate a puzzle. Try another layout.')}}); 
$('hint').onclick=async()=>{if(busy)return;const pairs=E.legalMatches(state.game.tiles);if(!pairs.length)return;const next=clone(state);next.game.hints++;hinted=pairs[0];selected=null;owlReaction='I spy a pair…';if(await commit(next,'These two tiles can be matched. A hint shows a legal pair, not a guaranteed winning move.'))react('hint');};
$('undo').onclick=async()=>{selected=null;hinted=[];await commit(E.undo(state),'Last board change undone.');};
$('shuffle').onclick=async()=>{if(busy)return;selected=null;hinted=[];const next=E.reshuffle(state,rand());if(!next){status('This position could not be shuffled into a verified solution. Undo or restart to recover.');return;}await commit(next,'Remaining tiles reshuffled into a verified solvable arrangement.');};
$('restart').onclick=async()=>{if(confirm('Restart this puzzle from its original arrangement?')){selected=null;hinted=[];await commit(E.restart(state),'Puzzle restarted.');}};
async function display(){const next=E.place(state);if(next)await commit(next,next.display?'Your owl is on display.':'Treasure returned to your collection.');}
$('displaySlot').onclick=display;$('placeBtn').onclick=display;
$('selectClassic').onclick=()=>commit(E.selectTileSet(state,'classic'),'Classic Ivory selected.');
$('selectViolet').onclick=()=>commit(E.selectTileSet(state,'violet'),'Violet Porcelain selected.');
previewSets();
for(const key of ['motion','showFree'])$(key).onchange=async e=>{if(!state)return;const next=clone(state);next[key]=e.target.checked;await commit(next,'Preference saved.');};
$('exportSave').onclick=()=>{if(!state)return;const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Parliament-of-Treasures-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);status('Backup file prepared. Keep it somewhere safe in Files.');};
$('importSave').onclick=()=>$('fileInput').click();
$('fileInput').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file||busy)return;try{if(file.size>10_000_000)throw Error('File too large');const next=E.validateSave(JSON.parse(await file.text()));if(confirm('Restore this backup? It replaces your current progress.')){selected=null;hinted=[];await commit(next,'Backup restored successfully.',true);}}catch(err){status('Backup could not be opened: '+err.message+'. Your current progress was not changed.');}};
$('requestPersist').onclick=async()=>{try{await navigator.storage?.persist?.();}catch{}updateStorageStatus();};
function resize(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(renderBoard);}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',resize);if('ResizeObserver' in window)new ResizeObserver(resize).observe($('boardShell'));
async function setupPWA(){
  if(!('serviceWorker' in navigator)){ $('offlineStatus').textContent='Offline support unavailable in this browser. Use HTTPS or localhost.';return;}
  try{
    reg=await navigator.serviceWorker.register('./sw.js');
    const show=async()=>{
      const active=await navigator.serviceWorker.ready;
      const cacheNames=await caches.keys();const latest=cacheNames.includes('parliament-v0.2.0')&&await (async()=>{const c=await caches.open('parliament-v0.2.0');const core=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/bramble-v2.webp','./assets/amethyst-owl.webp','./assets/violet-parlour.webp'];return (await Promise.all(core.map(u=>c.match(new URL(u,location.href).href)))).every(Boolean);})();
      $('offlineStatus').textContent=active.active&&latest&&navigator.serviceWorker.controller?'Offline cache ready for this version. Test by launching in airplane mode.':'Installation in progress; keep the app open while content downloads.';
      $('updateBtn').hidden=!reg.waiting;
    };
    reg.addEventListener('updatefound',()=>reg.installing?.addEventListener('statechange',()=>{if(reg.installing?.state==='installed'||reg.waiting)show().catch(()=>{});}));
    navigator.serviceWorker.addEventListener('controllerchange',()=>show().catch(()=>{}));
    $('updateBtn').onclick=()=>{if(!busy&&reg.waiting){reg.waiting.postMessage('SKIP_WAITING');navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});}};
    await show();
  }catch(e){$('offlineStatus').textContent='Offline setup failed: '+e.message;}
}
async function init(){
  try{db=await openDB();let saved=await dbRead();
    if(saved){state=E.validateSave(saved);if(saved.schema!==state.schema)await dbWrite(state);}
    else{state=E.freshState(rand(),gameId());await dbWrite(state);}
    $('saveStatus').textContent='Saved on device';
  }catch(e){$('saveStatus').textContent='Save problem';status('Local save could not be opened. No progress was overwritten. Restore a backup or reopen the app.');state=state||E.freshState(rand(),gameId());saveLocked=true;}
  render();updateStorageStatus();setupPWA();
}
init();
