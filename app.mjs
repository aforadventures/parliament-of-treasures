import * as E from './engine.mjs';
const $=id=>document.getElementById(id);
let state,db=null,selected=null,hinted=[],busy=false,saveLocked=false,owlReaction='',reactionTimer=0,activeTab='play',reg=null,resizeFrame=0;
const clone=x=>structuredClone(x);
let runSince=null,lastRaceLead=null,matchTime=0,matchStreak=0;
const ranked=()=>activeTab==='league-match';
const dailyMode=()=>activeTab==='daily-play';
const currentGame=()=>ranked()?state?.league.battle?.game:dailyMode()?state?.daily.active?.game:state?.game;
let selectedRoom='parlour',homeView='design',dailyPageDate=null,lastDaily=null;
function localDate(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dateBefore(date,n){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-n);return localDate(d);}
const friendlyDate=date=>new Date(date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'});

const elapsed=()=>Math.round((state?.league.battle?.elapsed||0)+(runSince===null?0:Math.max(0,performance.now()-runSince)));
const timeLabel=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');
const rivalFor=id=>E.RIVALS.find(r=>r.id===id);
const artFor=id=>'./assets/'+E.TREASURES[id].art;
function checkpoint(next=state,ms=elapsed()){if(!next.league.battle)return next;return {...next,league:{...next.league,battle:{...next.league.battle,elapsed:ms}}};}
function updateRace(){
  const b=state?.league.battle;if(!ranked()||!b)return;
  const e=elapsed(), adjusted=e+b.game.hints*10000, pairs=b.schedule.filter(t=>t<=adjusted).length, yours=(48-b.game.tiles.length)/2;
  $('raceTime').textContent=timeLabel(adjusted);$('raceTime').setAttribute('aria-label','Adjusted time '+timeLabel(adjusted));
  $('yourMeter').style.width=(yours/24*100)+'%';$('rivalMeter').style.width=(pairs/24*100)+'%';
  $('yourProgress').textContent=yours+' / 24 pairs'+(b.game.hints?' · +'+(b.game.hints*10)+'s':'');
  $('rivalProgress').textContent=pairs===24?'Finished':pairs+' / 24 pairs';
  const lead=yours-pairs,phase=pairs===24?'finished':lead>=2?'ahead':lead<=-2?'behind':'neck';
  if(phase!==lastRaceLead&&(!busy||lastRaceLead===null)){
    lastRaceLead=phase;
    owlReaction=phase==='ahead'?'We have the lead. Magnificent!':phase==='behind'?'Hmph! Come along, we can catch up.':phase==='finished'?'Finish with style. We shall return stronger.':'Neck and neck! Every pair counts.';
    $('owlText').textContent=owlReaction;
    react(phase==='ahead'?'flourish':phase==='behind'?'look':phase==='finished'?'stuck':'blink');
  }
}

const rand=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const gameId=()=>crypto.randomUUID?.()||'g-'+Date.now()+'-'+rand();
const status=(msg)=>{$('gameMessage').textContent=msg;$('settingsMessage').textContent=msg;};
function openDB(){return new Promise((res,rej)=>{const req=indexedDB.open('parliament-of-treasures',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);req.onblocked=()=>rej(Error('Storage upgrade blocked'));});}
function dbRead(){return new Promise((res,rej)=>{const r=db.transaction('saves','readonly').objectStore('saves').get('current');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
function dbWrite(value){return new Promise((res,rej)=>{const t=db.transaction('saves','readwrite');t.objectStore('saves').put(value,'current');t.oncomplete=()=>res();t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('Save aborted'));});}
function updateStorageStatus(){Promise.resolve(navigator.storage?.persisted?.()).then(p=>{$('storageStatus').textContent=p?'Persistent storage granted. Keep an external backup as well.':'Local storage only; persistent storage not confirmed. Keep an external backup.';}).catch(()=>{$('storageStatus').textContent='Storage persistence status unavailable.';});}
async function commit(next,message='',restore=false){
  if(!next||busy||applyingUpdate)return false;
  if(saveLocked&&!restore){status('Your existing save needs recovery. Restore a valid backup before making changes.');return false;}busy=true;const prev=state;
  try{
    if(!db)throw Error('Storage unavailable');
    await dbWrite(next);
    state=next;saveLocked=false;$('saveStatus').textContent='Saved on device';status(message);render();return true;
  }catch(e){state=prev;status('Could not save. Your last saved state is unchanged. Export a backup and check device storage.');$('saveStatus').textContent='Save failed';render();return false;}
  finally{busy=false;}
}
const CN=['','一','二','三','四','五','六','七','八','九'];
const SET_LABELS={classic:{d:'DOT',b:'BAM',c:'CHAR'},violet:{d:'BLOOM',b:'LEAF',c:'SPRAY'},bibliophile:{d:'COIN',b:'QUILL',c:'BOOK'},owl:{d:'OWL',b:'FEATHER',c:'ACORN'}};
const HONORS={e:['東','E','☀'],s:['南','S','♜'],w:['西','W','☾'],n:['北','N','✦'],r:['中','RD','♛'],g:['發','GD','❧'],q:['白','WD','◇']};
function renderFace(face,tileSet=state?.tileSet||'classic'){
  const f=E.FACES[face],d=document.createElement('div');d.className='face crafted-face';
  const number=document.createElement('span'),symbol=document.createElement('span'),label=document.createElement('span');
  number.className='crafted-index';symbol.className='crafted-symbol';label.className='crafted-label';
  if(['d','b','c'].includes(f.suit)){
    number.textContent=f.n;label.textContent=SET_LABELS[tileSet][f.suit];
    if(tileSet==='classic'&&f.suit!=='c'){
      const n=f.n,cols=n===1?1:n<=6?2:3,rows=Math.ceil(n/cols);symbol.className='crafted-symbol classic-pattern';
      symbol.style.setProperty('--cols',cols);symbol.style.setProperty('--rows',rows);
      for(let i=0;i<n;i++){const p=document.createElement('span');p.className='motif motif-classic-'+f.suit;symbol.append(p);}
    }else if(tileSet==='classic'){
      symbol.className='crafted-symbol character-stamp';const cn=document.createElement('span');cn.textContent=CN[f.n]+'萬';symbol.append(cn);
    }else symbol.classList.add('motif','motif-'+tileSet+'-'+f.suit);
  }else if(f.suit==='honor'){
    const [cn,tag,ornament]=HONORS[face];symbol.textContent=tileSet==='classic'?cn:ornament;symbol.classList.add('crafted-honor','honor-'+face);label.textContent=tag;number.textContent=tag;
  }else{
    symbol.textContent=f.suit==='flower'?['✿','❀','✾','❁'][f.n-1]:['✽','☀','❧','❄'][f.n-1];symbol.classList.add('crafted-honor',f.suit==='flower'?'flower-symbol':'season-symbol');number.textContent=f.n;label.textContent=f.suit==='flower'?'FLOWER':'SEASON';
  }
  d.append(number,symbol,label);return d;
}
function previewSets(){
  for(const [id,set] of [['classicPreview','classic'],['violetPreview','violet'],['bibliophilePreview','bibliophile'],['owlPreview','owl']]){
    const root=$(id);root.replaceChildren();
    for(const face of ['d3','b4','c6','r','f1']){const tile=document.createElement('div');tile.className='preview-tile '+(set!=='classic'?set+'-tile':'');tile.appendChild(renderFace(face,set));root.appendChild(tile);}
  }
}
// Six hand-illustrated poses, animated with brief physical gestures.
// Frames share one locally cached atlas (no downloads between animation frames).
const owlTimers=new Map(),reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const motions={
  blink:[[1,135],[0,0]],
  look:[[2,740,'bramble-nod'],[1,110],[0,0]],
  match:[[3,130],[5,390,'bramble-nod'],[0,0]],
  flourish:[[3,140],[4,280,'bramble-hop'],[5,580],[0,0]],
  hint:[[2,1150,'bramble-nod'],[0,0]],
  stuck:[[1,280,'bramble-bow'],[2,440],[0,0]],
  win:[[3,140],[4,270,'bramble-hop'],[3,130],[4,330,'bramble-hop'],[5,1000],[0,0]],
  loss:[[1,560,'bramble-bow'],[0,0]]
};
function stopOwl(id){clearTimeout(owlTimers.get(id));owlTimers.delete(id);const owl=$(id);if(owl){owl.dataset.pose='0';owl.classList.remove('bramble-hop','bramble-nod','bramble-bow');}}
function animateOwl(id,kind){
  if(!state?.motion||reducedMotion.matches||document.hidden)return;
  const owl=$(id),frames=motions[kind];if(!owl||!frames)return;
  stopOwl(id);let i=0;
  function step(){
    if(!state?.motion||reducedMotion.matches||document.hidden){stopOwl(id);return;}
    const [pose,ms,cls]=frames[i++];owl.dataset.pose=String(pose);owl.classList.remove('bramble-hop','bramble-nod','bramble-bow');
    if(cls){void owl.offsetWidth;owl.classList.add(cls);}
    if(i<frames.length)owlTimers.set(id,setTimeout(step,ms));else owlTimers.delete(id);
  }step();
}
function react(kind){animateOwl('companionOwl',kind);}
function visibleOwl(){return ['play','league-match','daily-play'].includes(activeTab)?'companionOwl':activeTab==='league'?'leagueOwl':activeTab==='daily'?'dailyOwl':activeTab==='house'?'roomOwl':null;}
let idleCounter=0;
setInterval(()=>{const id=visibleOwl();if(id&&!owlTimers.has(id))animateOwl(id,++idleCounter%3===0?'look':'blink');},5700);
$('brambleButton').onclick=()=>{if(!state)return;owlReaction='Hello, my dear!';$('owlText').textContent=owlReaction;react('flourish');};
reducedMotion.addEventListener?.('change',()=>{if(reducedMotion.matches)for(const id of ['companionOwl','leagueOwl','dailyOwl','roomOwl'])stopOwl(id);});
function renderBoard(){
  const g=currentGame();if(!g||!['play','league-match','daily-play'].includes(activeTab))return;
  const board=$('board'),shell=$('boardShell'),layout=E.LAYOUTS[g.layout];
  board.className=g.layout+(state.tileSet==='violet'?' violet-board':'');board.replaceChildren();
  const width=shell.clientWidth,land=window.innerWidth>window.innerHeight;
  const w=Math.max(...layout.pos.map(t=>t.x+1)),h=Math.max(...layout.pos.map(t=>t.y+1)),maxZ=Math.max(...layout.pos.map(t=>t.z));
  const maxHeight=land?Math.max(260,window.innerHeight-285):Math.max(300,window.innerHeight-260);
  const unit=Math.max(12,Math.min((width-24)/(w+maxZ*.13), (maxHeight-24-(ranked()?70:0))/(h*1.23+maxZ*.27)));
  const tileH=unit*1.23,boardH=h*tileH+maxZ*unit*.20+22,boardW=w*unit+maxZ*unit*.13;
  board.style.height=boardH+'px';board.style.setProperty('--face-size',Math.max(9,unit*.46)+'px');board.style.setProperty('--depth',Math.max(2,unit*.08)+'px');
  if(g.hunt&&g.treasure&&!g.completed){const reveal=document.createElement('div');reveal.className='reveal';const image=document.createElement('img');image.src=artFor(g.treasure);image.alt='';reveal.appendChild(image);board.appendChild(reveal);}
  const x0=(width-boardW)/2+maxZ*unit*.13,y0=11+maxZ*unit*.20;
  const sorted=[...g.tiles].sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);
  for(const t of sorted){
    const free=E.isFree(t,g.tiles),b=document.createElement('button');
    b.className='tile'+(state.tileSet!=='classic'?' '+state.tileSet+'-tile':'')+(!free&&state.showFree?' blocked':'')+(t.id===selected?' selected':'')+(hinted.includes(t.id)?' hinted':'');
    b.style.cssText+=';left:'+ (x0+t.x*unit-t.z*unit*.13)+'px;top:'+ (y0+t.y*tileH-t.z*unit*.20)+'px;width:'+ (unit-1)+'px;height:'+ (tileH-2)+'px;z-index:'+(10+t.z*1000+Math.floor(t.y*20)+Math.floor(t.x))+';';
    b.dataset.tile=t.id;b.setAttribute('aria-label',E.FACES[t.face].label+(free?', available':', blocked'));
    b.setAttribute('aria-pressed',String(selected===t.id));b.setAttribute('aria-disabled',String(!free));
    b.appendChild(renderFace(t.face));b.addEventListener('click',()=>touch(t.id));board.appendChild(b);
  }
  $('finish').hidden=!g.completed||ranked()||dailyMode();
  if(g.completed&&!ranked()){
    const t=g.treasure&&E.TREASURES[g.treasure];$('finishArt').hidden=!t;if(t)$('finishArt').src=artFor(g.treasure);
    $('finishText').textContent=(t?t.name+' is safely in your collection. ':'')+'+'+E.rewardFor(g.layout)+' Bookmarks.';
    $('unlockText').hidden=!['amethyst-owl','collected-poems','owl-clock'].includes(g.treasure);$('unlockText').textContent=g.treasure==='amethyst-owl'?'Violet Porcelain is available in the Tile Cabinet.':g.treasure==='owl-clock'?'Owl Cabinet is available in the Tile Cabinet.':'Gilded Library and the Library room are available.';
  }
}
function renderDaily(){
  const today=localDate(),d=state.daily,done=Object.keys(d.completed).length,completed=d.completed[today],spec=E.dailySpec(today);
  $('todayLabel').textContent='Today · '+friendlyDate(today);$('todayDetail').textContent=E.LAYOUTS[spec.layout].name+' · '+E.LAYOUTS[spec.layout].pos.length+' tiles';
  $('todayPlay').textContent=completed?'Completed':d.active?.date===today?'Resume today':'Play today';$('todayPlay').disabled=!!completed;
  $('todayStatus').textContent=completed?'Today’s reward collected: '+completed.reward+' Bookmarks.':'First clear earns 15 Bookmarks.';
  $('dailyCount').textContent=done+' daily '+(done===1?'puzzle':'puzzles')+' cleared';
  $('dailyMilestone').textContent=done>=7?'Journal collected · '+(7-done%7)+' more to your next bonus.':(7-done)+' more clears to your Pressed Violet Journal.';
  $('dailyMeter').style.width=((done%7)/7*100)+'%';$('dailyResume').hidden=!d.active;
  if(d.active)$('dailyResumeText').textContent=friendlyDate(d.active.date)+' · '+d.active.game.tiles.length+' tiles remaining';
  $('archiveDate').max=today;if(!$('archiveDate').value)$('archiveDate').value=today;
  const result=$('dailyResult');result.hidden=!lastDaily||!d.completed[lastDaily];result.replaceChildren();
  if(!result.hidden){const h=document.createElement('h3'),p=document.createElement('p');h.textContent='A splendid daily clear!';p.textContent=friendlyDate(lastDaily)+' · +'+d.completed[lastDaily].reward+' Bookmarks'+(done===7?' · Pressed Violet Journal discovered!':'');result.append(h,p);}
  const root=$('dailyArchive');root.replaceChildren();const start=dailyPageDate||today;
  for(let i=0;i<14;i++){const date=dateBefore(start,i);if(!E.dateValid(date)||date>today)continue;const spec=E.dailySpec(date),done=d.completed[date],active=d.active?.date===date;
    const card=document.createElement('article');card.className='daily-card'+(done?' done':active?' active-daily':'');
    const h=document.createElement('h3');h.textContent=date===today?'Today':friendlyDate(date);const p=document.createElement('p');p.textContent=E.LAYOUTS[spec.layout].name+' · '+E.LAYOUTS[spec.layout].pos.length+' tiles';
    const status=document.createElement('p');status.className='daily-status';status.textContent=done?'✓ Cleared · '+done.reward+' Bookmarks':active?'In progress':'15 Bookmarks';
    const btn=document.createElement('button');btn.className='secondary';btn.textContent=done?'Completed':active?'Resume':'Play';btn.disabled=!!done;btn.onclick=()=>beginDaily(date);
    card.append(h,p,status,btn);root.append(card);
  }
}
async function beginDaily(date){
  if(busy||!E.dateValid(date)||date>localDate())return;
  if(state.daily.active&&state.daily.active.date!==date&&!confirm('Start this date instead? Your unfinished daily puzzle will restart if you return to it. Ordinary Mahjong and League progress are not affected.'))return;
  const next=E.startDaily(state,date,localDate());if(!next)return;
  if(next===state||await commit(next,''))switchView('daily-play');
}
$('todayPlay').onclick=()=>beginDaily(localDate());
$('dailyResumeButton').onclick=()=>{if(!busy&&state.daily.active)switchView('daily-play');};
$('leaveDaily').onclick=()=>switchTab('daily');
$('openDate').onclick=()=>{
  const date=$('archiveDate').value;if(!E.dateValid(date)||date>localDate()){$('archiveMessage').textContent='Choose a date today or earlier.';return;}
  dailyPageDate=date;$('archiveMessage').textContent='Showing the two weeks ending '+friendlyDate(date)+'.';renderDaily();
};
function renderLeague(){
  const l=state.league,rank=E.rankAt(l.points),i=E.RANKS.indexOf(rank),next=E.RANKS[i+1];
  $('rankName').textContent=rank.name;$('rankProgress').textContent=l.points+' points'+(next?' · '+(next.min-l.points)+' to '+next.name:' · Highest rank');
  $('rankMeter').style.width=(next?(l.points-rank.min)/(next.min-rank.min)*100:100)+'%';
  $('leagueWins').textContent=l.wins;$('leagueLosses').textContent=l.losses;$('leagueDraws').textContent=l.draws;$('leagueBest').textContent=l.best;
  $('battleResume').hidden=!l.battle;if(l.battle)$('resumeText').textContent='Against '+rivalFor(l.battle.rivalId).name+' · '+(48-l.battle.game.tiles.length)/2+' / 24 pairs cleared.';
  $('leagueGreeting').textContent=l.last?.result==='win'?'Bramble: A magnificent victory. Shall we humble another?':l.last?.result==='loss'?'Bramble: Hmph. We shall have our revenge.':'Bramble: A little friendly rivalry, shall we?';
  const result=$('leagueResult');result.hidden=!l.last;result.replaceChildren();
  if(l.last){const a=l.last;result.className='league-result '+a.result;
    const title=document.createElement('h3'),p=document.createElement('p'),detail=document.createElement('p');title.textContent=a.concede?'Match conceded':a.result==='win'?'Victory!':a.result==='draw'?'A perfect tie':'A worthy rival';
    p.textContent=(a.concede?'You left the match.':('You: '+timeLabel(a.adjusted)+' · '+rivalFor(a.rivalId).name+': '+timeLabel(a.opTime)))+' · '+(a.change>=0?'+':'')+a.change+' rank points · +'+a.earned+' Bookmarks';
    detail.textContent=a.result==='win'?'“I daresay that owl underestimated us.” — Bramble':a.result==='loss'?'“We’ll take the next one.” — Bramble':'“An exceptionally close contest.” — Bramble';result.append(title,p,detail);
  }
  $('rivalCatalog').replaceChildren();
  for(const [i,r] of E.RIVALS.entries()){
    const card=document.createElement('article');card.className='rival-card';
    const img=document.createElement('img');img.src='./assets/'+r.art;img.alt=r.name;
    const h=document.createElement('h3');h.textContent=r.name;const diff=document.createElement('p');diff.className='difficulty';diff.textContent=['Gentle pace · rank points to Gold','Steady pace · rank points to Amethyst','Swift pace · all ranks'][i];
    const desc=document.createElement('p');desc.textContent=r.description;
    const btn=document.createElement('button');btn.className='primary';btn.textContent='Challenge';btn.disabled=!!l.battle;btn.onclick=()=>beginBattle(r.id);
    card.append(img,h,diff,desc,btn);$('rivalCatalog').append(card);
  }
}
const furnitureArt=id=>'./assets/'+E.FURNITURE[id].art;
const roomLabel=id=>E.SLOTS[id].room==='library'?'Library':'Violet Parlour';
function setHomeView(view){homeView=view;document.querySelectorAll('.home-panel').forEach(p=>p.hidden=p.id!=='home-'+view);document.querySelectorAll('[data-home]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.home===view)));if(state)renderCollection();}
document.querySelectorAll('[data-home]').forEach(b=>b.onclick=()=>setHomeView(b.dataset.home));
function renderCollection(){
  if(selectedRoom==='library'&&!E.libraryUnlocked(state))selectedRoom='parlour';
  const library=selectedRoom==='library',open=E.libraryUnlocked(state);
  $('roomName').textContent=homeView==='furniture'?'Furniture Catalogue':homeView==='treasures'?'The Treasure Cabinet':homeView==='market'?'Curiosity Market':library?'The Library':'The Violet Parlour';
  const slots=Object.keys(E.SLOTS).filter(id=>E.SLOTS[id].room===selectedRoom),unlocked=slots.filter(id=>E.slotUnlocked(state,id)).length;
  $('roomHint').textContent=homeView==='design'?unlocked+' of '+slots.length+' locations unlocked · Tap a location to decorate or move furniture.':homeView==='furniture'?'Your furnishings, ready for a new home.':homeView==='treasures'?'Collect, display and complete your sets.':'A little thrifting, with earned Bookmarks.';
  $('roomParlour').setAttribute('aria-pressed',String(!library));$('roomLibrary').setAttribute('aria-pressed',String(library));$('roomLibrary').disabled=!open;$('libraryLock').hidden=open;
  $('roomScene').classList.toggle('library',library);$('roomScene').classList.add('furnished-room');$('roomBackdrop').src=library?'./assets/library-room.webp':'./assets/parlour-room.webp';$('roomBackdrop').alt=library?'Sunlit Victorian library with walnut bookshelves':'Violet wallpaper, purple settee, ornate window and oak floor';
  $('roomSlots').replaceChildren();$('roomSlotList').replaceChildren();
  for(const slot of slots){
    const info=E.SLOTS[slot],id=state.rooms[slot],openSlot=E.slotUnlocked(state,slot),requirement=E.slotRequirement(slot,state),furniture=E.furnitureAt(state,slot);
    const btn=document.createElement('button');btn.className='room-station'+(!openSlot?' station-locked':'')+(!furniture?' station-empty':'');btn.dataset.slot=slot;btn.disabled=!openSlot;
    btn.setAttribute('aria-label',info.name+(!openSlot?': locked — '+requirement:furniture?': '+E.FURNITURE[furniture].name+(id?', displaying '+E.TREASURES[id].name:'')+': decorate':': choose furniture'));
    btn.onclick=()=>decorateSlot(slot);
    if(furniture){
      const img=document.createElement('img');img.src=furnitureArt(furniture);img.alt='';img.className='station-furniture';btn.append(img);
      if(id){const prop=document.createElement('img');prop.src=artFor(id);prop.alt='';prop.className='station-treasure';btn.append(prop);}
      else {const plus=document.createElement('span');plus.className='station-plus';plus.textContent='+';btn.append(plus);}
      const label=document.createElement('span');label.className='station-label';label.textContent=info.name;btn.append(label);
    }else{
      const mark=document.createElement('span');mark.className='station-marker';mark.textContent=openSlot?'+':'🔒';btn.append(mark);
      const label=document.createElement('span');label.className='station-label';label.textContent=info.name;btn.append(label);
    }
    $('roomSlots').append(btn);
    const list=document.createElement('button');list.className='station-list-card'+(!openSlot?' station-list-locked':'');list.disabled=!openSlot;list.onclick=()=>decorateSlot(slot);
    const name=document.createElement('strong'),detail=document.createElement('span');name.textContent=(openSlot?'':'🔒 ')+info.name;
    detail.textContent=!openSlot?requirement:furniture?E.FURNITURE[furniture].name+(id?' · '+E.TREASURES[id].name:' · Empty display'):'Empty furniture position';list.append(name,detail);$('roomSlotList').append(list);
  }
  $('furnitureCatalog').replaceChildren();
  for(const [id,f] of Object.entries(E.FURNITURE)){
    const owned=E.furnitureOwned(state,id),location=E.furnitureLocation(state,id),card=document.createElement('article');card.className='treasure-card furniture-card'+(!owned?' locked':'');
    const img=document.createElement('img');img.src=furnitureArt(id);img.alt=f.name;
    const title=document.createElement('h3');title.textContent=f.name;const desc=document.createElement('p');desc.textContent=owned?(location?'In '+roomLabel(location)+' · '+E.SLOTS[location].name:'Stored in catalogue'):E.furnitureRequirement(state,id);
    const btn=document.createElement('button');btn.className='secondary';btn.disabled=!owned;btn.textContent=owned?'Move / store':'Locked';btn.onclick=()=>decorateFurniture(id);card.append(img,title,desc,btn);$('furnitureCatalog').append(card);
  }
  $('collectionSets').replaceChildren();
  for(const c of E.COLLECTIONS){const n=c.items.filter(x=>state.owned.includes(x)).length,card=document.createElement('article');card.className='collection-set';
    const title=document.createElement('h3');title.textContent=c.name;const p=document.createElement('p');p.textContent=n+' / '+c.items.length+' treasures';
    const tokens=document.createElement('div');tokens.className='collection-token';for(const id of c.items){const img=document.createElement('img');img.src=artFor(id);img.alt=E.TREASURES[id].name+(state.owned.includes(id)?' collected':' missing');if(!state.owned.includes(id))img.className='missing';tokens.append(img);}
    const meter=document.createElement('div'),bar=document.createElement('span');meter.className='meter';bar.style.width=(n/c.items.length*100)+'%';meter.append(bar);
    const btn=document.createElement('button');btn.className='primary';const claimed=state.claimed.includes(c.id);btn.textContent=claimed?'Bonus collected':'Claim '+c.reward+' Bookmarks';btn.disabled=claimed||n<c.items.length;btn.onclick=()=>commit(E.claimCollection(state,c.id),'Collection bonus claimed!');
    card.append(title,p,tokens,meter,btn);$('collectionSets').append(card);
  }
  $('collectionCount').textContent=state.owned.length+' of '+Object.keys(E.TREASURES).length+' treasures discovered';
  $('treasureCatalog').replaceChildren();
  for(const [id,t] of Object.entries(E.TREASURES)){
    const owns=state.owned.includes(id),slot=Object.keys(state.rooms).find(s=>state.rooms[s]===id),card=document.createElement('article');card.className='treasure-card'+(!owns?' locked':'')+(slot?' displayed':'');
    const img=document.createElement('img');img.src=artFor(id);img.alt=t.name;const title=document.createElement('h3');title.textContent=t.name;
    const source=document.createElement('p');source.className='treasure-source';source.textContent=owns?(slot?E.SLOTS[slot].name:'Collected'):t.price?'Curiosity Market':t.source;
    const desc=document.createElement('p');desc.textContent=t.description;const btn=document.createElement('button');btn.className='secondary';
    btn.textContent=owns?(slot?'Move / remove':'Display'):t.price?'At market':'Not discovered';btn.disabled=!owns;btn.onclick=()=>decorateTreasure(id);
    card.append(img,title,source,desc,btn);$('treasureCatalog').append(card);
  }
  renderMarket();
}
function renderMarket(){
  const date=localDate(),week=E.marketSpec(date),root=$('marketCatalog');root.replaceChildren();
  for(const id of week.order){
    const t=E.TREASURES[id]||E.FURNITURE[id],isFurniture=Object.hasOwn(E.FURNITURE,id),owned=isFurniture?E.furnitureOwned(state,id):state.owned.includes(id);
    if(owned)continue;
    const price=E.marketPrice(id,date),card=document.createElement('article');card.className='treasure-card market-card'+(id===week.bargain?' bargain-card':'');
    const img=document.createElement('img');img.src=isFurniture?furnitureArt(id):artFor(id);img.alt=t.name;
    const title=document.createElement('h3');title.textContent=t.name;
    const tag=document.createElement('p');tag.className='treasure-source';tag.textContent=id===week.bargain?'Saturday bargain · 20% off':week.featured.includes(id)?'Featured find':isFurniture?'Furniture':'Treasure';
    const p=document.createElement('p');p.textContent=id===week.bargain?price+' Bookmarks (usually '+t.price+')':price+' Bookmarks';
    const buy=document.createElement('button');buy.className='primary';buy.disabled=state.bookmarks<price;buy.textContent='Buy for '+price;buy.onclick=async()=>{if(localDate()!==date){renderMarket();return;}if(await commit(isFurniture?E.purchaseFurniture(state,id,date):E.purchase(state,id,date),'A splendid market find!'))animateOwl('roomOwl','flourish');};
    const wish=document.createElement('button');wish.className='secondary wish-button';wish.textContent=state.wishlist.includes(id)?'♥ Wishlisted':'♡ Wish list';wish.setAttribute('aria-pressed',String(state.wishlist.includes(id)));wish.onclick=()=>commit(E.toggleWishlist(state,id),'Wish list updated.');
    card.append(img,title,tag,p,buy,wish);root.append(card);
  }
  if(!root.children.length){const p=document.createElement('p');p.className='muted';p.textContent='All current market finds collected.';root.append(p);}
}
function decorOption(label,description,art,click){
  const b=document.createElement('button');b.className='decorate-option';if(art){const img=document.createElement('img');img.src=art;img.alt='';b.append(img);}const span=document.createElement('span');span.textContent=label;if(description){const sub=document.createElement('small');sub.textContent=description;span.append(sub);}b.append(span);b.onclick=click;$('decorateOptions').append(b);
}
function beginDecor(title){$('decorateTitle').textContent=title;$('decorateOptions').replaceChildren();}
async function applyDecor(next){if(!next||busy)return;$('decorateDialog').close();if(await commit(next,'Your room has been updated.'))animateOwl('roomOwl','flourish');}
function decorateSlot(slot){
  if(!E.slotUnlocked(state,slot))return;beginDecor(E.SLOTS[slot].name);
  const current=state.rooms[slot],f=E.furnitureAt(state,slot);
  decorOption(f?'Change furniture':'Place furniture',f?E.FURNITURE[f].name:'Choose from your catalogue',f?furnitureArt(f):null,()=>decorateFurnitureSlot(slot));
  if(f){
    decorOption('Store furniture',current?'Treasure returns safely to your cabinet':'Return this piece to your catalogue',null,()=>applyDecor(E.storeFurniture(state,slot)));
    if(current)decorOption('Remove '+E.TREASURES[current].name,'Return to treasure cabinet',artFor(current),()=>applyDecor(E.removeFromSlot(state,slot)));
    for(const id of state.owned){if(current===id)continue;const from=Object.keys(state.rooms).find(s=>state.rooms[s]===id);
      decorOption(E.TREASURES[id].name,from?'Move from '+E.SLOTS[from].name:'Display here',artFor(id),()=>applyDecor(E.place(state,id,slot)));
    }
    if(!state.owned.length){const p=document.createElement('p');p.textContent='Complete a Treasure Hunt to find something to display.';$('decorateOptions').append(p);}
  }
  if(!$('decorateDialog').open)$('decorateDialog').showModal();
}
function decorateTreasure(id){
  beginDecor(E.TREASURES[id].name);
  let count=0;
  for(const [slot,info] of Object.entries(E.SLOTS)){if(!E.furnitureAt(state,slot))continue;count++;const current=state.rooms[slot];
    decorOption(current===id?'Remove from '+info.name:info.name,current&&current!==id?'Replace '+E.TREASURES[current].name:current===id?'Return to cabinet':roomLabel(slot)+' · Empty',null,()=>applyDecor(E.place(state,id,slot)));
  }
  if(!count){const p=document.createElement('p');p.textContent='Place furniture in an unlocked location first.';$('decorateOptions').append(p);}
  $('decorateDialog').showModal();
}
function decorateFurnitureSlot(slot){
  beginDecor('Furniture · '+E.SLOTS[slot].name);
  const current=E.furnitureAt(state,slot);
  for(const [id,f] of Object.entries(E.FURNITURE)){if(id===current||!E.furnitureOwned(state,id))continue;const from=E.furnitureLocation(state,id);
    decorOption(f.name,from?(current?'Swap with ':'Move from ')+E.SLOTS[from].name:'From your catalogue',furnitureArt(id),()=>applyDecor(E.moveFurniture(state,id,slot)));}
  if(!$('decorateOptions').children.length){const p=document.createElement('p');p.textContent='Earn more furniture by playing, or find new pieces at the market.';$('decorateOptions').append(p);}
  if(!$('decorateDialog').open)$('decorateDialog').showModal();
}
function decorateFurniture(id){
  if(!E.furnitureOwned(state,id))return;beginDecor(E.FURNITURE[id].name);
  const from=E.furnitureLocation(state,id);
  if(from)decorOption('Store this piece',state.rooms[from]?'Its treasure returns safely to the cabinet':'Keep it in your catalogue',furnitureArt(id),()=>applyDecor(E.storeFurniture(state,from)));
  for(const [slot,info] of Object.entries(E.SLOTS)){if(!E.slotUnlocked(state,slot)||from===slot)continue;const current=E.furnitureAt(state,slot);
    decorOption(info.name,roomLabel(slot)+(current?(from?' · Swap with ':' · Replace ')+E.FURNITURE[current].name:' · Empty position'),null,()=>applyDecor(E.moveFurniture(state,id,slot)));}
  $('decorateDialog').showModal();
}
$('closeDecorate').onclick=()=>$('decorateDialog').close();
$('roomParlour').onclick=()=>{selectedRoom='parlour';renderCollection();};
$('roomLibrary').onclick=()=>{if(E.libraryUnlocked(state)){selectedRoom='library';renderCollection();}};
async function buyTreasure(id){const next=E.purchase(state,id);if(next)await commit(next,'A lovely addition to your collection.');}
function layoutMiniature(l){
  const preview=document.createElement('span');preview.className='layout-miniature';preview.setAttribute('aria-hidden','true');
  const w=Math.max(...l.pos.map(t=>t.x+1)),h=Math.max(...l.pos.map(t=>t.y+1)),z=Math.max(...l.pos.map(t=>t.z)),u=Math.min(94/(w+z*.15),80/(h*1.18+z*.23));
  for(const t of l.pos){const cell=document.createElement('i');cell.style.cssText='left:'+(50-(w+z*.15)*u/2+(t.x+z*.15-t.z*.15)*u)+'%;top:'+(50-(h*1.18+z*.23)*u/2+(t.y*1.18+z*.23-t.z*.23)*u)+'%;width:'+u+'%;height:'+(u*1.18)+'%;z-index:'+(1+t.z*1000+t.y*20+t.x);preview.append(cell);}
  return preview;
}
function renderLayoutOptions(target,selection=false){
  const root=$(target);root.replaceChildren();
  for(const [id,l] of Object.entries(E.LAYOUTS)){const unlocked=E.layoutUnlocked(state,id),card=document.createElement(selection?'label':'article');card.className='layout-card'+(!unlocked?' layout-locked':'');
    const title=document.createElement('strong');title.textContent=l.name;
    const detail=document.createElement('span');detail.textContent=l.pos.length+' tiles · '+E.rewardFor(id)+' Bookmarks';
    const progress=document.createElement('small');progress.textContent=unlocked?(selection?'Ready to play':(state.layoutClears[id]||0)+' cleared since update'):'🔒 Clear '+l.clears+(l.clears===1?' puzzle (':' puzzles (')+state.totalClears+'/'+l.clears+')';
    if(selection){const input=document.createElement('input');input.type='radio';input.name='layout';input.value=id;input.disabled=!unlocked;input.checked=id===state.game.layout||(!E.layoutUnlocked(state,state.game.layout)&&id==='petite');card.append(input);}
    card.append(layoutMiniature(l),title,detail,progress);root.append(card);
  }
}
function renderAlmanac(){
  const root=$('almanacStats');root.replaceChildren();
  const stats=[['Puzzles cleared',state.totalClears],['Treasures found',state.owned.length+' / '+Object.keys(E.TREASURES).length],['Furniture owned',Object.keys(E.FURNITURE).filter(id=>E.furnitureOwned(state,id)).length+' / '+Object.keys(E.FURNITURE).length],['Daily clears',Object.keys(state.daily.completed).length],['Ranked victories',state.league.wins],['Highest rank',E.rankAt(state.league.best).name],['Collections completed',E.COLLECTIONS.filter(c=>c.items.every(t=>state.owned.includes(t))).length+' / '+E.COLLECTIONS.length],['Tile set in use',E.TILE_SETS[state.tileSet].name]];
  for(const [label,value] of stats){const card=document.createElement('article'),v=document.createElement('strong'),l=document.createElement('span');v.textContent=value;l.textContent=label;card.append(v,l);root.append(card);}
  const achievements=[['First Glimmer','Discover your first treasure',state.owned.length,1],['Duchess of Bargains','Purchase three market treasures or furnishings',state.owned.filter(id=>E.TREASURES[id].price).length+state.furniturePurchases.length,3],['The Grand Hostess','Unlock all five Parlour locations',Object.keys(E.SLOTS).filter(k=>E.SLOTS[k].room==='parlour'&&E.slotUnlocked(state,k)).length,5],['Relentless Bibliophile','Complete the Booklover’s Cabinet',E.COLLECTIONS[1].items.filter(x=>state.owned.includes(x)).length,5],['Terror of the Owl League','Win 10 ranked matches',state.league.wins,10],['The Grand Parliament','Reach Grand Parliament rank',state.league.best,320],['The Daily Devotee','Complete 14 daily puzzles',Object.keys(state.daily.completed).length,14],['Keeper of Curiosities','Collect all 12 treasures',state.owned.length,12],['Crowned in Amethyst','Unlock every puzzle arrangement',Object.keys(E.LAYOUTS).filter(k=>E.layoutUnlocked(state,k)).length,Object.keys(E.LAYOUTS).length]];
  $('almanacAchievements').replaceChildren();
  for(const [name,description,n,max] of achievements){const card=document.createElement('article');card.className='achievement'+(n>=max?' earned':'');const seal=document.createElement('span');seal.className='achievement-seal';seal.textContent=n>=max?'✦':'◇';const h=document.createElement('h3');h.textContent=name;const p=document.createElement('p');p.textContent=description;const bar=document.createElement('div'),fill=document.createElement('span');bar.className='meter';fill.style.width=Math.min(100,n/max*100)+'%';bar.append(fill);const progress=document.createElement('small');progress.textContent=n>=max?'Achieved':Math.min(n,max)+' / '+max;card.append(seal,h,p,bar,progress);$('almanacAchievements').append(card);}
  renderLayoutOptions('almanacLayouts');
}
function render(){
  if(!state)return;const g=currentGame()||state.game,isRanked=ranked(),isDaily=dailyMode(),b=state.league.battle;document.body.classList.toggle('no-motion',!state.motion);document.body.classList.toggle('race-mode',isRanked);
  $('balance').textContent=state.bookmarks;$('modeTitle').textContent=isRanked?'OWL LEAGUE':isDaily?'DAILY PUZZLE':g.hunt?'TREASURE HUNT':'CLASSIC MAHJONG';$('layoutTitle').textContent=isRanked?'Against '+rivalFor(b.rivalId).name:isDaily?friendlyDate(state.daily.active.date)+' · '+E.LAYOUTS[g.layout].name:E.LAYOUTS[g.layout].name;
  $('raceStrip').hidden=!isRanked;$('pauseBattle').hidden=!isRanked;$('newGame').hidden=isRanked||isDaily;$('leaveDaily').hidden=!isDaily;$('undo').hidden=isRanked;$('shuffle').hidden=isRanked;$('restart').hidden=isRanked;$('concede').hidden=!isRanked;
  if(isRanked){$('raceRivalArt').src='./assets/'+rivalFor(b.rivalId).art;$('raceRival').textContent=rivalFor(b.rivalId).name+' (simulated)';updateRace();}$('hint').textContent=isRanked?'Hint (+10s)':'Hint';
  const pairs=E.legalMatches(g.tiles).length;$('boardSummary').textContent=g.tiles.length+' tiles remaining · '+pairs+' available '+(pairs===1?'pair':'pairs');
  $('hint').disabled=g.completed||pairs===0;$('undo').disabled=g.completed||!g.history.length;$('shuffle').disabled=g.completed;$('restart').disabled=g.completed;
  $('discoveryLabel').textContent=isRanked?'THE RIVALRY':isDaily?'TODAY’S REWARD':'THE DISCOVERY';$('discoveryText').textContent=isRanked?'The first to clear the board wins. Finish even if your rival wins to earn Bookmarks.':isDaily?'Clear the puzzle for 15 Bookmarks. Take as long as you like.':g.completed?(g.treasure?'A lovely find! Visit the Parlour.':'A cleared board, beautifully done.'):(g.treasure?'Uncover '+E.TREASURES[g.treasure].name+'.':g.hunt?'Your collection is growing. Earn Bookmarks for future finds.':'Enjoy a classic, uninterrupted puzzle.');
  $('owlText').textContent=g.completed?'A splendid victory!':pairs===0?'Hmm… even a clever owl needs a shuffle.':owlReaction||(isRanked?'Let us show them how it is done.':'I have a good feeling about this puzzle.');
  // Render only the visible catalogs so each tap remains fast.
  if(activeTab==='house')renderCollection();if(activeTab==='league')renderLeague();if(activeTab==='daily')renderDaily();if(activeTab==='almanac')renderAlmanac();if(!state.motion)for(const id of ['companionOwl','leagueOwl','dailyOwl','roomOwl'])stopOwl(id);
  const violetAvailable=E.hasTileSet(state,'violet');
  $('selectClassic').disabled=state.tileSet==='classic';$('selectClassic').textContent=state.tileSet==='classic'?'In use':'Use Classic Ivory';
  $('selectViolet').disabled=!violetAvailable||state.tileSet==='violet';$('selectViolet').textContent=!violetAvailable?'Locked':state.tileSet==='violet'?'In use':'Use Violet Porcelain';
  $('violetUnlock').hidden=violetAvailable;const libraryAvailable=E.hasTileSet(state,'bibliophile');$('selectBibliophile').disabled=!libraryAvailable||state.tileSet==='bibliophile';$('selectBibliophile').textContent=!libraryAvailable?'Locked':state.tileSet==='bibliophile'?'In use':'Use Gilded Library';$('bibliophileUnlock').hidden=libraryAvailable;const owlAvailable=E.hasTileSet(state,'owl');$('selectOwl').disabled=!owlAvailable||state.tileSet==='owl';$('selectOwl').textContent=!owlAvailable?'Locked':state.tileSet==='owl'?'In use':'Use Owl Cabinet';$('owlUnlock').hidden=owlAvailable;document.querySelectorAll('.set-card').forEach(c=>c.classList.toggle('active-set',c.dataset.set===state.tileSet));
  $('motion').checked=state.motion;$('showFree').checked=state.showFree;renderBoard();
}
async function touch(id){
  if(busy||!state)return;const g=currentGame(),t=g.tiles.find(t=>t.id===id);if(!t||g.completed)return;
  if(!E.isFree(t,g.tiles)){status('That tile is blocked. Clear the tiles above it or open one side.');return;}
  if(selected===id){selected=null;hinted=[];renderBoard();return;}
  if(selected===null){selected=id;hinted=[];renderBoard();return;}
  const first=selected;selected=null;hinted=[];const leagueMode=ranked(),daily=dailyMode(),now=elapsed(),next=leagueMode?E.battleMatch(state,first,id,now):daily?E.updateDaily(state,'match',first,id):E.match(state,first,id);
  if(next){
    if(leagueMode&&!next.league.battle){runSince=null;switchView('league',false);const ok=await commit(next,'Match complete!');if(!ok){switchView('league-match');}else animateOwl('leagueOwl',next.league.last.result==='win'?'win':'loss');return;}
    if(daily&&!next.daily.active){lastDaily=state.daily.active.date;dailyPageDate=null;switchView('daily',false);const ok=await commit(next,'Daily puzzle complete!');if(ok)animateOwl('dailyOwl','win');else switchView('daily-play');return;}
    const ng=leagueMode?next.league.battle.game:daily?next.daily.active.game:next.game;
    const lines=leagueMode?['Splendid. Keep your talons sharp!','An excellent match.','That rival had better watch out.','Onward, champion.','I do hope they are taking notes.','Hah! A pair for the Parliament.','Our rivals look a little ruffled.','We are not here to come second.']:['Nicely spotted!','An excellent match.','Oh, clever!','Onward, my friend.','Quite the eye for a fine pair!','A splendid bit of sleuthing.','A treasure hunt fit for royalty!','One step closer to our next discovery.','What a satisfying pair.','You have a collector’s eye.','If I wore a hat, I would tip it.','Marvelous work, my dear.'];
    const tick=performance.now();matchStreak=tick-matchTime<3500?matchStreak+1:1;matchTime=tick;owlReaction=matchStreak>=3&&matchStreak%3===0?'Three quick pairs! My feathers are positively fluttering.':lines[ng.moves%lines.length];if(leagueMode)runSince=null;
    const ok=await commit(next,ng.completed?'Puzzle complete!':E.legalMatches(ng.tiles).length?'':'No available pairs. Undo a move, shuffle or restart.');
    if(leagueMode&&!document.hidden)runSince=performance.now();
    if(ok)react(ng.completed?'win':!E.legalMatches(ng.tiles).length?'stuck':(ng.moves%4===0||matchStreak>=3&&matchStreak%3===0)?'flourish':'match');
  }else {selected=id;status('Choose a matching free tile.');renderBoard();}
}
function switchView(tab,renderNow=true){
  lastRaceLead=null;matchTime=0;matchStreak=0;const prior=visibleOwl();if(prior)stopOwl(prior);activeTab=tab;document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==(['league-match','daily-play'].includes(tab)?'play':tab));
  document.querySelectorAll('.tab').forEach(b=>{const selected=b.dataset.tab===(tab==='league-match'?'league':tab==='daily-play'?'daily':tab);b.classList.toggle('active',selected);b.setAttribute('aria-current',selected?'page':'false')});
  selected=null;hinted=[];owlReaction='';if(ranked()&&!document.hidden)runSince=performance.now();if(renderNow)render();
}
async function switchTab(tab){
  if(!state||busy)return;
  if(ranked()&&state.league.battle){const next=checkpoint();runSince=null;if(!await commit(next,'')){runSince=performance.now();return;}}
  switchView(tab);
}
async function beginBattle(rival){
  if(busy)return;const next=E.startBattle(state,rival,rand(),gameId());
  if(next&&await commit(next,''))switchView('league-match');
}
async function concedeBattle(){
  if(busy||!state.league.battle||!confirm('Concede this ranked match? You will lose up to 5 rank points. Your ordinary Mahjong puzzle is unaffected.'))return;
  const next=E.finishBattle(checkpoint(),true);runSince=null;const before=activeTab;switchView('league',false);
  if(!await commit(next,'')&&before==='league-match')switchView('league-match');
}
$('pauseBattle').onclick=()=>switchTab('league');
$('resumeBattle').onclick=()=>{if(!busy&&state.league.battle)switchView('league-match');};
$('concede').onclick=concedeBattle;$('lobbyConcede').onclick=concedeBattle;
document.querySelectorAll('.tab').forEach(x=>x.addEventListener('click',()=>switchTab(x.dataset.tab)));
setInterval(()=>{if(ranked()&&state?.league.battle)updateRace();},250);
setInterval(async()=>{if(!ranked()||busy||document.hidden||runSince===null||!state?.league.battle)return;const next=checkpoint();runSince=null;busy=true;try{if(db&&!saveLocked){await dbWrite(next);state=next;}}catch{}finally{busy=false;if(ranked()&&!document.hidden)runSince=performance.now();}},15000);
document.addEventListener('visibilitychange',async()=>{
  if(!ranked()||!state?.league.battle)return;
  if(document.hidden){if(runSince!==null&&!busy){const next=checkpoint();runSince=null;await commit(next,'');}}
  else if(runSince===null&&!busy)runSince=performance.now();
});
$('newGame').onclick=()=>{if(!state||busy)return;$('huntTarget').textContent=E.nextTreasure(state)?'Next hunt: '+E.TREASURES[E.nextTreasure(state)].name:'Treasure Hunts now earn Bookmarks.';renderLayoutOptions('layoutOptions',true);$('newDialog').showModal();};
$('playAgain').onclick=async()=>{if(busy)return;selected=null;hinted=[];owlReaction='';await commit(E.chooseLayout(state,state.game.layout,rand(),gameId(),state.game.hunt),'');};
$('visitParlour').onclick=()=>{homeView='design';setHomeView('design');switchTab('house');};
$('newDialog').addEventListener('close',async()=>{if($('newDialog').returnValue!=='start'||!state||busy)return;const data=new FormData($('newDialog').querySelector('form'));selected=null;hinted=[];owlReaction='';try{await commit(E.chooseLayout(state,data.get('layout'),rand(),gameId(),data.get('hunt')==='yes'),'');}catch(e){status('Could not generate a puzzle. Try another layout.')}}); 
$('hint').onclick=async()=>{if(busy)return;const g=currentGame(),pairs=E.legalMatches(g.tiles);if(!pairs.length)return;
  const mode=ranked(),daily=dailyMode(),next=mode?E.battleHint(state,elapsed()):daily?E.updateDaily(state,'hint'):clone(state);if(!mode&&!daily)next.game.hints++;else if(mode)runSince=null;
  hinted=pairs[0];selected=null;owlReaction=mode?'I spy a pair. We can still catch them!':'I spy a pair…';
  if(await commit(next,mode?'Hint used: 10 seconds added to your ranked time.':'These two tiles can be matched. A hint shows a legal pair, not a guaranteed winning move.'))react('hint');if(mode&&!document.hidden)runSince=performance.now();
};
$('undo').onclick=async()=>{selected=null;hinted=[];await commit(dailyMode()?E.updateDaily(state,'undo'):E.undo(state),'Last board change undone.');};
$('shuffle').onclick=async()=>{if(busy)return;selected=null;hinted=[];const next=dailyMode()?E.updateDaily(state,'shuffle',rand()):E.reshuffle(state,rand());if(!next){status('This position could not be shuffled into a verified solution. Undo or restart to recover.');return;}await commit(next,'Remaining tiles reshuffled into a verified solvable arrangement.');};
$('restart').onclick=async()=>{if(confirm('Restart this puzzle from its original arrangement?')){selected=null;hinted=[];await commit(dailyMode()?E.updateDaily(state,'restart'):E.restart(state),'Puzzle restarted.');}};

$('selectClassic').onclick=()=>commit(E.selectTileSet(state,'classic'),'Classic Ivory selected.');
$('selectViolet').onclick=()=>commit(E.selectTileSet(state,'violet'),'Violet Porcelain selected.');
$('selectBibliophile').onclick=()=>commit(E.selectTileSet(state,'bibliophile'),'Gilded Library selected.');
$('selectOwl').onclick=()=>commit(E.selectTileSet(state,'owl'),'Owl Cabinet selected.');
previewSets();
for(const key of ['motion','showFree'])$(key).onchange=async e=>{if(!state)return;const next=clone(state);next[key]=e.target.checked;await commit(next,'Preference saved.');};
function exportBackup(){
  if(!state||busy)return false;if(saveLocked){status('The existing save needs recovery. Open Caretaker mode to restore a valid backup.');return false;}
  const data=ranked()?checkpoint():state;
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='Parliament-of-Treasures-save-'+localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  status('Backup file prepared. Keep it somewhere safe in Files.');return true;
}
$('exportSave').onclick=exportBackup;
let holdTimer=0,caretakerExported=false;
function clearHold(){clearTimeout(holdTimer);holdTimer=0;}
function resetForm(){
  caretakerExported=false;$('backupConfirmed').checked=false;$('backupConfirmed').disabled=true;$('resetPhrase').value='';$('resetPhrase').disabled=true;$('resetGame').disabled=true;$('caretakerMessage').textContent='';
}
function openCaretaker(){
  if(!state||busy||activeTab!=='settings')return;
  resetForm();$('caretakerBackup').disabled=saveLocked;$('caretakerDialog').showModal();
}
function beginHold(){if(activeTab!=='settings'||holdTimer)return;holdTimer=setTimeout(()=>{holdTimer=0;openCaretaker();},4000);}
const version=$('versionHold');
version.addEventListener('pointerdown',beginHold);
for(const type of ['pointerup','pointercancel','pointerleave','blur'])version.addEventListener(type,clearHold);
version.addEventListener('contextmenu',e=>e.preventDefault());
version.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)beginHold();}});
version.addEventListener('keyup',clearHold);
document.addEventListener('visibilitychange',clearHold);
$('closeCaretaker').onclick=()=>$('caretakerDialog').close();
$('caretakerDialog').addEventListener('close',resetForm);
function refreshReset(){
  const ready=caretakerExported&&$('backupConfirmed').checked&&!saveLocked;
  $('resetPhrase').disabled=!ready;$('resetGame').disabled=!(ready&&$('resetPhrase').value==='RESET PARLIAMENT');
}
$('caretakerBackup').onclick=()=>{if(exportBackup()){caretakerExported=true;$('backupConfirmed').disabled=false;$('caretakerMessage').textContent='Backup prepared. Check that the file has been saved in Files before continuing.';}};
$('backupConfirmed').onchange=refreshReset;$('resetPhrase').oninput=refreshReset;
$('resetGame').onclick=async()=>{
  if(busy||saveLocked||!$('caretakerDialog').open||!caretakerExported||!$('backupConfirmed').checked||$('resetPhrase').value!=='RESET PARLIAMENT')return;
  if(!confirm('Permanently replace all current progress on this device with a fresh game? Only the external backup can restore it.'))return;
  const next=E.freshState(rand(),gameId());
  if(await commit(next,'A fresh start.')){lastDaily=null;dailyPageDate=null;selectedRoom='parlour';setHomeView('design');$('caretakerDialog').close();switchView('play');}
};
$('importSave').onclick=()=>{if($('caretakerDialog').open)$('fileInput').click();};
$('fileInput').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file||busy||!$('caretakerDialog').open)return;try{if(file.size>10_000_000)throw Error('File too large');const next=E.validateSave(JSON.parse(await file.text()));if(confirm('Restore this backup? It replaces your current progress.')){selected=null;hinted=[];if(await commit(next,'Backup restored successfully.',true)){resetForm();$('caretakerBackup').disabled=false;$('caretakerMessage').textContent='Backup restored successfully. Export a new backup before resetting.';}}}catch(err){$('caretakerMessage').textContent='Backup could not be opened: '+err.message+'. Your current progress was not changed.';}};
$('requestPersist').onclick=async()=>{try{await navigator.storage?.persist?.();}catch{}updateStorageStatus();};
function resize(){cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(renderBoard);}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',resize);if('ResizeObserver' in window)new ResizeObserver(resize).observe($('boardShell'));
const updateStatus=message=>{$('updateStatus').textContent=message;};
let checkingUpdate=false,applyingUpdate=false;
function showUpdate(){
  $('updateBtn').hidden=!reg?.waiting;
  if(reg?.waiting)updateStatus('An update is downloaded and ready to apply.');
}
async function verifyOffline(){
  try{
    const core=await caches.open('parliament-v'+E.VERSION);
    const files=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/bramble-v2.webp','./assets/bramble-animation.webp','./assets/violet-parlour.webp','./assets/violet-library.webp','./assets/parlour-room.webp','./assets/library-room.webp',...Object.values(E.FURNITURE).map(f=>'./assets/'+f.art),...Object.values(E.TREASURES).map(t=>'./assets/'+t.art),...E.RIVALS.map(r=>'./assets/'+r.art),...Object.keys(E.TILE_SETS).flatMap(set=>['d','b','c'].map(suit=>'./assets/motif-'+set+'-'+suit+'.webp'))];
    const ready=navigator.serviceWorker.controller&&(await Promise.all(files.map(f=>core.match(new URL(f,location.href).href)))).every(Boolean);
    $('offlineStatus').textContent=ready?'Offline cache ready for this version. Test by launching in airplane mode.':'Installation in progress; keep the app open while content downloads.';
  }catch{$('offlineStatus').textContent='Offline readiness could not be verified.';}
}
function waitForInstall(worker){
  if(!worker||['installed','activated','redundant'].includes(worker.state))return Promise.resolve();
  return new Promise(resolve=>{let timer;const done=()=>{clearTimeout(timer);worker.removeEventListener('statechange',changed);resolve();};const changed=()=>{if(['installed','activated','redundant'].includes(worker.state))done();};worker.addEventListener('statechange',changed);timer=setTimeout(done,25000);changed();});
}
$('checkUpdate').onclick=async()=>{
  if(checkingUpdate||applyingUpdate)return;
  if(!reg){updateStatus('Offline setup is not ready yet. Reopen the app while connected.');return;}
  if(reg.waiting){showUpdate();return;}
  if(!navigator.onLine){updateStatus('Connect to the internet to check for updates.');return;}
  checkingUpdate=true;$('checkUpdate').disabled=true;updateStatus('Checking for updates…');
  try{
    await reg.update();const installing=reg.installing;await waitForInstall(installing);
    if(reg.waiting)showUpdate();
    else if(reg.installing)updateStatus('Update downloading. Keep this app open.');
    else if(installing?.state==='redundant')updateStatus('Download did not finish. Try again when connected.');
    else updateStatus('You are up to date.');
    await verifyOffline();
  }catch{updateStatus('Unable to check for updates. Connect to the internet and try again.');}
  finally{checkingUpdate=false;$('checkUpdate').disabled=false;}
};
async function setupPWA(){
  if(!('serviceWorker' in navigator)){$('offlineStatus').textContent='Offline support unavailable in this browser. Use HTTPS or localhost.';$('checkUpdate').disabled=true;return;}
  try{
    reg=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    const track=()=>{const worker=reg.installing;if(!worker)return;worker.addEventListener('statechange',()=>{showUpdate();if(['installed','activated','redundant'].includes(worker.state))verifyOffline();});};
    reg.addEventListener('updatefound',track);track();
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(applyingUpdate){location.reload();return;}showUpdate();verifyOffline();});
    $('updateBtn').onclick=()=>{if(busy||!reg.waiting||applyingUpdate)return;applyingUpdate=true;$('updateBtn').disabled=true;updateStatus('Applying update… Your saved progress will be preserved.');reg.waiting.postMessage('SKIP_WAITING');setTimeout(()=>{if(applyingUpdate){applyingUpdate=false;$('updateBtn').disabled=false;updateStatus('Update applied or still activating. Close and reopen the app to check your version.');}},15000);};
    await navigator.serviceWorker.ready;await verifyOffline();showUpdate();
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
