import * as E from './engine.mjs';
const $=id=>document.getElementById(id);
let state,db=null,selected=null,hinted=[],busy=false,saveLocked=false,owlReaction='',reactionTimer=0,activeTab='play',reg=null,resizeFrame=0;
const clone=x=>structuredClone(x);
let runSince=null;
const ranked=()=>activeTab==='league-match';
const dailyMode=()=>activeTab==='daily-play';
const currentGame=()=>ranked()?state?.league.battle?.game:dailyMode()?state?.daily.active?.game:state?.game;
let selectedRoom='parlour',dailyPageDate=null,lastDaily=null;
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
}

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
  if(tileSet==='bibliophile')return renderBook(face);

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
function renderBook(face){
  const f=E.FACES[face],d=document.createElement('div'),x=document.createElement('span'),label=document.createElement('span');
  d.className='face book-face book-'+({d:'dot',b:'bamboo',c:'character'}[f.suit]||'honor');
  x.className='book-symbol';label.className='book-label';
  const honors={e:['☉','E'],s:['♜','S'],w:['☾','W'],n:['✧','N'],r:['♛','RD'],g:['❧','GD'],q:['◇','WD']};
  if(f.n&&['d','b','c'].includes(f.suit)){x.textContent=f.n;label.textContent=({d:'COIN',b:'QUILL',c:'BOOK'})[f.suit];}
  else if(f.suit==='honor'){[x.textContent,label.textContent]=honors[face];}
  else{x.textContent=f.suit==='flower'?'✿':'✦';label.textContent=(f.suit==='flower'?'F':'S')+f.n;}
  d.append(x,label);return d;
}
function previewSets(){
  for(const [id,set] of [['classicPreview','classic'],['violetPreview','violet'],['bibliophilePreview','bibliophile']]){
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
    $('unlockText').hidden=!['amethyst-owl','collected-poems'].includes(g.treasure);$('unlockText').textContent=g.treasure==='amethyst-owl'?'Violet Porcelain is available in the Tile Cabinet.':'Gilded Library is available in the Tile Cabinet.';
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
function renderCollection(){
  if(selectedRoom==='library'&&!E.libraryUnlocked(state))selectedRoom='parlour';
  const library=selectedRoom==='library',open=E.libraryUnlocked(state);
  $('roomName').textContent=library?'The Library':'The Violet Parlour';$('roomHint').textContent=library?'Three independent display surfaces. Tap a location to decorate.':'Tap the table to arrange your treasured finds.';
  $('roomParlour').setAttribute('aria-pressed',String(!library));$('roomLibrary').setAttribute('aria-pressed',String(library));$('roomLibrary').disabled=!open;$('libraryLock').hidden=open;
  $('roomScene').classList.toggle('library',library);$('roomBackdrop').src=library?'./assets/violet-library.webp':'./assets/violet-parlour.webp';$('roomBackdrop').alt=library?'The Library, with walnut shelves, a purple reading chair and three display surfaces':'The Violet Parlour, with a plum settee and antique glass';
  $('roomSlots').replaceChildren();$('roomSlotList').replaceChildren();
  for(const [slot,info] of Object.entries(E.SLOTS)){
    if(info.room!==selectedRoom)continue;const id=state.rooms[slot],btn=document.createElement('button');btn.className='room-slot'+(!id?' empty':'');btn.dataset.slot=slot;btn.setAttribute('aria-label',info.name+(id?': '+E.TREASURES[id].name:': choose treasure'));btn.onclick=()=>decorateSlot(slot);
    if(id){const img=document.createElement('img');img.src=artFor(id);img.alt=E.TREASURES[id].name;btn.append(img);}else{const plus=document.createElement('span');plus.className='slot-plus';plus.textContent='+';plus.setAttribute('aria-hidden','true');btn.append(plus);}
    $('roomSlots').append(btn);const list=document.createElement('button');list.className='secondary';list.textContent=info.name+' · '+(id?E.TREASURES[id].name:'Empty');list.onclick=()=>decorateSlot(slot);$('roomSlotList').append(list);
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
  for(const id of ['treasureCatalog','marketCatalog'])$(id).replaceChildren();
  for(const [id,t] of Object.entries(E.TREASURES)){
    const owns=state.owned.includes(id),market=!!t.price&&!owns,slot=Object.keys(state.rooms).find(s=>state.rooms[s]===id),card=document.createElement('article');card.className='treasure-card'+(!owns?' locked':'')+(slot?' displayed':'');
    const img=document.createElement('img');img.src=artFor(id);img.alt=t.name;const title=document.createElement('h3');title.textContent=t.name;
    const source=document.createElement('p');source.className='treasure-source';source.textContent=owns?(slot?E.SLOTS[slot].name:'Collected'):market?t.price+' Bookmarks':t.source;
    const desc=document.createElement('p');desc.textContent=t.description;const btn=document.createElement('button');btn.className=market?'primary':'secondary';
    btn.textContent=owns?(slot?'Move / remove':'Display'):market?'Buy for '+t.price:'Not discovered';btn.disabled=market?state.bookmarks<t.price:!owns;
    btn.onclick=()=>market?buyTreasure(id):decorateTreasure(id);
    card.append(img,title,source,desc,btn);$(market?'marketCatalog':'treasureCatalog').append(card);
  }
  if(!$('marketCatalog').children.length){const p=document.createElement('p');p.className='muted';p.textContent='All current market treasures collected.';$('marketCatalog').append(p);}
}
function decorOption(label,description,art,click){
  const b=document.createElement('button');b.className='decorate-option';if(art){const img=document.createElement('img');img.src=art;img.alt='';b.append(img);}const span=document.createElement('span');span.textContent=label;if(description){const sub=document.createElement('small');sub.textContent=description;span.append(sub);}b.append(span);b.onclick=click;$('decorateOptions').append(b);
}
function beginDecor(title){$('decorateTitle').textContent=title;$('decorateOptions').replaceChildren();}
async function applyDecor(next){if(!next||busy)return;$('decorateDialog').close();await commit(next,'Your room has been updated.');}
function decorateSlot(slot){
  if(!E.slotUnlocked(state,slot))return;beginDecor(E.SLOTS[slot].name);const current=state.rooms[slot];
  if(current)decorOption('Remove '+E.TREASURES[current].name,'Return to treasure cabinet',artFor(current),()=>applyDecor(E.removeFromSlot(state,slot)));
  for(const id of state.owned){if(current===id)continue;const from=Object.keys(state.rooms).find(s=>state.rooms[s]===id);
    decorOption(E.TREASURES[id].name,from?'Move from '+E.SLOTS[from].name:'Display here',artFor(id),()=>applyDecor(E.place(state,id,slot)));
  }
  if(!state.owned.length){const p=document.createElement('p');p.textContent='Complete a Treasure Hunt to find something to display.';$('decorateOptions').append(p);}
  $('decorateDialog').showModal();
}
function decorateTreasure(id){beginDecor(E.TREASURES[id].name);
  for(const [slot,info] of Object.entries(E.SLOTS)){if(!E.slotUnlocked(state,slot))continue;const current=state.rooms[slot];
    decorOption(current===id?'Remove from '+info.name:info.name,current&&current!==id?'Replace '+E.TREASURES[current].name:current===id?'Return to cabinet':'Empty',null,()=>applyDecor(E.place(state,id,slot)));
  }$('decorateDialog').showModal();
}
$('closeDecorate').onclick=()=>$('decorateDialog').close();
$('roomParlour').onclick=()=>{selectedRoom='parlour';renderCollection();};
$('roomLibrary').onclick=()=>{if(E.libraryUnlocked(state)){selectedRoom='library';renderCollection();}};
async function buyTreasure(id){const next=E.purchase(state,id);if(next)await commit(next,'A lovely addition to your collection.');}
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
  if(activeTab==='house')renderCollection();if(activeTab==='league')renderLeague();if(activeTab==='daily')renderDaily();if(!state.motion)for(const id of ['companionOwl','leagueOwl','dailyOwl','roomOwl'])stopOwl(id);
  const violetAvailable=E.hasTileSet(state,'violet');
  $('selectClassic').disabled=state.tileSet==='classic';$('selectClassic').textContent=state.tileSet==='classic'?'In use':'Use Classic Ivory';
  $('selectViolet').disabled=!violetAvailable||state.tileSet==='violet';$('selectViolet').textContent=!violetAvailable?'Locked':state.tileSet==='violet'?'In use':'Use Violet Porcelain';
  $('violetUnlock').hidden=violetAvailable;const libraryAvailable=E.hasTileSet(state,'bibliophile');$('selectBibliophile').disabled=!libraryAvailable||state.tileSet==='bibliophile';$('selectBibliophile').textContent=!libraryAvailable?'Locked':state.tileSet==='bibliophile'?'In use':'Use Gilded Library';$('bibliophileUnlock').hidden=libraryAvailable;document.querySelectorAll('.set-card').forEach(c=>c.classList.toggle('active-set',c.dataset.set===state.tileSet));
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
    const lines=leagueMode?['Splendid. Keep your talons sharp!','An excellent match.','That rival had better watch out.','Onward, champion.']:['Nicely spotted!','An excellent match.','Oh, clever!','Onward, my friend.'];
    owlReaction=lines[ng.moves%lines.length];if(leagueMode)runSince=null;
    const ok=await commit(next,ng.completed?'Puzzle complete!':E.legalMatches(ng.tiles).length?'':'No available pairs. Undo a move, shuffle or restart.');
    if(leagueMode&&!document.hidden)runSince=performance.now();
    if(ok)react(ng.completed?'win':!E.legalMatches(ng.tiles).length?'stuck':ng.moves%4===0?'flourish':'match');
  }else {selected=id;status('Choose a matching free tile.');renderBoard();}
}
function switchView(tab,renderNow=true){
  const prior=visibleOwl();if(prior)stopOwl(prior);activeTab=tab;document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!==(['league-match','daily-play'].includes(tab)?'play':tab));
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
$('newGame').onclick=()=>{if(!state||busy)return;$('huntTarget').textContent=E.nextTreasure(state)?'Next hunt: '+E.TREASURES[E.nextTreasure(state)].name:'Treasure Hunts now earn Bookmarks.';$('newDialog').showModal();};
$('playAgain').onclick=async()=>{if(busy)return;selected=null;hinted=[];owlReaction='';await commit(E.chooseLayout(state,state.game.layout,rand(),gameId(),state.game.hunt),'');};
$('visitParlour').onclick=()=>switchTab('house');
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
      const cacheNames=await caches.keys();const latest=cacheNames.includes('parliament-v0.4.0')&&await (async()=>{const c=await caches.open('parliament-v0.4.0');const core=['./','./index.html','./style.css','./app.mjs','./engine.mjs','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/bramble-v2.webp','./assets/amethyst-owl.webp','./assets/violet-parlour.webp','./assets/montague.webp','./assets/beatrix.webp','./assets/isadora.webp','./assets/violet-teapot.webp','./assets/collected-poems.webp','./assets/twilight-lamp.webp','./assets/bramble-animation.webp','./assets/violet-library.webp','./assets/owl-clock.webp','./assets/violet-journal.webp','./assets/magnifier.webp','./assets/owl-bookend.webp'];return (await Promise.all(core.map(u=>c.match(new URL(u,location.href).href)))).every(Boolean);})();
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
