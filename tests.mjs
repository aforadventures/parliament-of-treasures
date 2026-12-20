import assert from 'node:assert/strict';
import * as E from './engine.mjs';
let verified=0;
for(const layout of Object.keys(E.LAYOUTS)){
  for(const tile of E.LAYOUTS[layout].pos.filter(t=>t.z>0))assert(E.LAYOUTS[layout].pos.some(p=>p.z===tile.z-1&&Math.abs(p.x-tile.x)<1&&Math.abs(p.y-tile.y)<1),layout+' has unsupported tiles');
  for(let seed=0;seed<250;seed++){
    const a=E.generate(layout,seed);assert.equal(a.tiles.length,E.LAYOUTS[layout].pos.length);assert(E.verifySolution(a.tiles,a.solution));
    assert.deepEqual(a,E.generate(layout,seed));verified++;
  }
}
const a={id:1,x:0,y:0,z:0,face:'d1'},left={id:2,x:-1,y:0,z:0,face:'d1'},right={id:3,x:1,y:0,z:0,face:'d1'},top={id:4,x:.5,y:.5,z:1,face:'d2'};
assert(!E.isFree(a,[a,left,right]));assert(E.isFree(a,[a,left]));assert(!E.isFree(a,[a,top]));assert(E.isFree(top,[a,top]));
let s=E.freshState(123,'test');assert.deepEqual(E.validateSave(s),s);
const sol=E.generate('petite',123).solution;
assert.equal(E.match(s,sol[0][0],sol[0][0]),null);
const first=E.match(s,...sol[0]);assert.equal(first.game.tiles.length,46);
assert.deepEqual(E.undo(first).game.tiles,s.game.tiles);
const shuffle=E.reshuffle(first,233);assert(shuffle);assert.deepEqual(E.undo(shuffle).game.tiles,first.game.tiles);
for(const [x,y] of sol)s=E.match(s,x,y);
assert(s.game.completed);assert.equal(s.bookmarks,5);assert.equal(s.totalClears,1);assert.deepEqual(s.owned,['amethyst-owl']);assert.equal(E.match(s,1,2),null);
s=E.place(s);assert.equal(s.display,'amethyst-owl');assert.deepEqual(E.validateSave(JSON.parse(JSON.stringify(s))),s);
let v1={...s,schema:1};delete v1.showFree;assert.equal(E.validateSave(v1).schema,7);
assert.throws(()=>E.validateSave({...s,bookmarks:-9}));
assert.throws(()=>E.validateSave({...s,owned:['bogus']}));
const before={...s,game:{...s.game,completed:false}};assert.throws(()=>E.validateSave(before));
console.log('PASS: '+verified+' seeded layouts independently verified; deterministic generation, obstruction, match, undo, shuffle, exactly-once completion, decoration, save round-trip, v1 migration, invalid import.');
