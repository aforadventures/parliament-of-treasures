import assert from 'node:assert/strict';import fs from 'node:fs';import * as E from './engine.mjs';
const raw=JSON.parse(fs.readFileSync('migration-fixture-v6.json','utf8')),m=E.validateSave(raw);
assert.equal(m.schema,7);
for(const k of Object.keys(raw))if(k!=='schema'&&k!=='rooms')assert.deepEqual(m[k],raw[k],k);
for(const k of Object.keys(raw.rooms))assert.equal(m.rooms[k],raw.rooms[k]);
assert.equal(Object.keys(m.rooms).length,8);assert.equal(E.furnitureAt(m,'library-desk'),'f-library-desk');assert(E.slotUnlocked(m,'parlour-mantel'));
let s=E.freshState(510,'house-test');
assert.equal(E.furnitureAt(s,'parlour-table'),'f-parlour-table');
for(const id of Object.keys(E.SLOTS).filter(k=>k!=='parlour-table')){assert(!E.slotUnlocked(s,id),id);assert(E.slotRequirement(id,s));}
assert(!E.moveFurniture(s,'f-parlour-table','parlour-mantel'));
assert.equal(E.chooseLayout(s,'crown',42,'locked',true),null);
s={...s,owned:['amethyst-owl','violet-teapot','collected-poems'],totalClears:3,bookmarks:100};assert(E.slotUnlocked(s,'parlour-mantel'));assert(!E.slotUnlocked(s,'parlour-curio'));assert(!E.slotUnlocked(s,'parlour-shelf'));assert(!E.slotUnlocked(s,'parlour-occasional'));assert(E.layoutUnlocked(s,'owl'));assert(E.layoutUnlocked(s,'pyramid'));assert(!E.layoutUnlocked(s,'hourglass'));
s=E.place(s,'amethyst-owl','parlour-table');s=E.place(s,'violet-teapot','parlour-mantel');
let swap=E.moveFurniture(s,'f-parlour-table','parlour-mantel');assert.equal(E.furnitureAt(swap,'parlour-mantel'),'f-parlour-table');assert.equal(E.furnitureAt(swap,'parlour-table'),'f-parlour-mantel');assert.deepEqual(swap.rooms,s.rooms);assert.deepEqual(E.validateSave(swap),swap);
let stored=E.storeFurniture(swap,'parlour-mantel');assert.equal(E.furnitureAt(stored,'parlour-mantel'),null);assert.equal(stored.rooms['parlour-mantel'],null);assert(stored.owned.includes('violet-teapot'));assert(E.furnitureOwned(stored,'f-parlour-table'));assert.equal(E.place(stored,'violet-teapot','parlour-mantel'),null);
let moved=E.moveFurniture(stored,'f-parlour-mantel','parlour-mantel');assert.equal(E.furnitureAt(moved,'parlour-table'),null);assert.equal(moved.rooms['parlour-table'],null);assert(moved.owned.includes('amethyst-owl'));assert.equal(moved.display,null);assert.deepEqual(E.validateSave(moved),moved);
moved=E.moveFurniture(moved,'f-parlour-table','library-table');assert.equal(E.furnitureLocation(moved,'f-parlour-table'),'library-table');assert.deepEqual(E.validateSave(moved),moved);
s={...s,owned:[...s.owned,'owl-clock','twilight-lamp','violet-journal','magnifier','owl-bookend'],totalClears:20};
for(const k of Object.keys(E.SLOTS))assert(E.slotUnlocked(s,k),k);
for(const id of Object.keys(E.LAYOUTS)){assert(E.layoutUnlocked(s,id));const next=E.chooseLayout(s,id,179,'arrangement-'+id,true);assert(next);assert.deepEqual(E.validateSave(next),next);assert.equal(next.game.tiles.length,E.LAYOUTS[id].pos.length);}
assert(E.furnitureOwned(s,'f-violet-rococo'));assert(E.furnitureOwned(s,'f-amethyst-curio'));assert(E.furnitureOwned(s,'f-violet-desk'));
const fri=E.marketSpec('2026-12-18'),sat=E.marketSpec('2026-12-19'),sun=E.marketSpec('2026-12-20');assert.notEqual(fri.bargain,sat.bargain);assert.deepEqual(sat,sun);assert.equal(new Set(sat.order).size,E.MARKET_ITEMS.length);
const bargains=new Set();for(let n=0;n<E.MARKET_ITEMS.length;n++){let date=new Date(Date.UTC(2026,11,19+n*7)).toISOString().slice(0,10);bargains.add(E.marketSpec(date).bargain);}assert.equal(bargains.size,E.MARKET_ITEMS.length);
let w=E.toggleWishlist(s,'f-edwardian');assert(w.wishlist.includes('f-edwardian'));let purchased=E.purchaseFurniture(w,'f-edwardian','2026-12-19');assert.equal(purchased.bookmarks,w.bookmarks-E.marketPrice('f-edwardian','2026-12-19'));assert(!purchased.wishlist.includes('f-edwardian'));assert(E.furnitureOwned(purchased,'f-edwardian'));assert.equal(E.purchaseFurniture(purchased,'f-edwardian'),null);assert.deepEqual(E.validateSave(purchased),purchased);
let normal=E.chooseLayout(s,'owl',841,'owl-test',false);for(const pair of E.generate('owl',841).solution)normal=E.match(normal,...pair);assert.equal(normal.layoutClears.owl,1);assert.equal(normal.totalClears,s.totalClears+1);assert.deepEqual(E.validateSave(normal),normal);
assert.throws(()=>E.validateSave({...s,furniture:{'parlour-mantel':'f-parlour-table'}}));assert.throws(()=>E.validateSave({...s,furniturePurchases:['f-parlour-table']}));assert.throws(()=>E.validateSave({...s,layoutClears:{owl:99}}));
const sw=fs.readFileSync('sw.js','utf8');for(const f of Object.values(E.FURNITURE)){assert(fs.existsSync('assets/'+f.art),f.art);assert(sw.includes(f.art),f.art);}
for(const art of ['parlour-room.webp','library-room.webp']){assert(fs.existsSync('assets/'+art));assert(sw.includes(art));}
console.log('PASS: schema 6 migration with all active boards and display items; 8 locations, 13 furniture pieces, unlocks, moves, swaps, storage, irreversible ownership, rotating weekly market, wish list, six layout milestones, layout records and offline assets.');
