import assert from 'node:assert/strict';
import * as E from './engine.mjs';
import fs from 'node:fs';
const legacy=JSON.parse(fs.readFileSync('migration-fixture-v5.json','utf8')),m=E.validateSave(legacy);
assert.equal(m.schema,7);for(const k of Object.keys(legacy))if(k!=='schema'&&k!=='rooms')assert.deepEqual(m[k],legacy[k],k);for(const k of Object.keys(legacy.rooms))assert.equal(m.rooms[k],legacy.rooms[k]);
assert.deepEqual(m.legacySlots,['library-shelf','library-desk']);
assert(E.slotUnlocked(m,'library-shelf'));assert(E.slotUnlocked(m,'library-desk'));
assert.deepEqual(E.validateSave(m),m);
const start=E.freshState(79,'fresh');
assert.deepEqual(start.owned,[]);assert.equal(start.bookmarks,0);assert.equal(start.totalClears,0);assert.equal(start.tileSet,'classic');assert.deepEqual(start.daily,E.freshDaily());assert.deepEqual(start.league,E.freshLeague());
assert.deepEqual(start.rooms,E.emptyRooms());assert.equal(start.game.tiles.length,48);assert.equal(start.game.treasure,'amethyst-owl');
assert(!E.slotUnlocked(start,'library-table'));assert(!E.hasTileSet(start,'owl'));
let s={...start,owned:['amethyst-owl','violet-teapot','collected-poems'],totalClears:3,bookmarks:55};
assert(E.slotUnlocked(s,'library-table'));assert(!E.slotUnlocked(s,'library-shelf'));assert(!E.slotUnlocked(s,'library-desk'));assert.equal(E.place(s,'amethyst-owl','library-desk'),null);
assert.equal(E.slotRequirement('library-shelf',s),'Clear 6 puzzles (3/6)');
s={...s,totalClears:6};assert(E.slotUnlocked(s,'library-shelf'));s=E.purchase(s,'twilight-lamp');assert(E.slotUnlocked(s,'library-desk'));
s={...s,owned:[...s.owned,'owl-clock']};assert(E.hasTileSet(s,'owl'));
for(const id of Object.keys(E.TILE_SETS)){const t=E.selectTileSet(s,id);assert(t);assert.equal(t.tileSet,id);assert.deepEqual(t.game,s.game);assert.deepEqual(E.legalMatches(t.game.tiles),E.legalMatches(s.game.tiles));assert.deepEqual(E.validateSave(t),t);}
assert.throws(()=>E.validateSave({...start,legacySlots:['library-desk']}));
assert.throws(()=>E.validateSave({...start,tileSet:'owl'}));
assert.deepEqual(Object.keys(E.TREASURES).slice(-4),['violet-brooch','owl-teacup','antique-globe','moonlit-inkwell']);
s={...s,owned:Object.keys(E.TREASURES),bookmarks:0};let c=E.claimCollection(s,'antiquarian-curios');assert.equal(c.bookmarks,50);assert.equal(E.claimCollection(c,'antiquarian-curios'),null);
const sw=fs.readFileSync('sw.js','utf8');
for(const set of Object.keys(E.TILE_SETS))for(const suit of ['d','b','c']){const f='assets/motif-'+set+'-'+suit+'.webp';assert(fs.existsSync(f));assert(sw.includes(f));}
for(const t of Object.values(E.TREASURES)){assert(fs.existsSync('assets/'+t.art));assert(sw.includes(t.art));}
assert(sw.includes('parliament-v'+E.VERSION));
console.log('PASS: exact schema 5 migration preserves occupied slots, active normal/daily/ranked boards, preferences and progress; gates, four cosmetic sets, new rewards and local offline assets; fresh state verified.');
