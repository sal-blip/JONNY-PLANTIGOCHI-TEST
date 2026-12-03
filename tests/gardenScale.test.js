import test from 'node:test';
import assert from 'node:assert/strict';
import {placesFor,slotFor,surfaceScale} from '../src/gardenLayout.js';
import {decorPlaces} from '../src/roomShopArt.js';

test('pots, plants and decorations inherit the depth of their furniture in both indoor rooms',()=>{
  for(const view of [0,1]){
    const spots=placesFor(view);
    const decor=decorPlaces(view);
    for(const spot of spots){
      if(spot.layer==='shelf')assert.equal(spot.size,decor[0].size);
      if(spot.layer==='window')assert.equal(spot.size,decor[1].size);
      if(spot.layer==='table')assert.equal(spot.size,view%2?surfaceScale.desk:surfaceScale.coffeeTable);
    }
    assert.ok(decor[1].size<decor[2].size);
  }
});

test('moving forward on the projected floor increases scale in wide and tall rooms',()=>{
  for(const view of [0,1]){
    for(const extra of [0,20,213,475]){
      const projected=placesFor(view,extra);
      assert.deepEqual(projected.map(p=>slotFor(view,p)),placesFor(view).map(p=>slotFor(view,p)));
      const floor=projected.filter(p=>p.layer==='floor').sort((a,b)=>a.baseY-b.baseY);
      for(let i=1;i<floor.length;i++){
        assert.ok(floor[i].size>=floor[i-1].size);
        if(floor[i].baseY>floor[i-1].baseY)assert.ok(floor[i].size>floor[i-1].size);
      }
    }
  }
});

test('greenhouse side benches converge on the glazing horizon and scale pots by depth',()=>{
  const spots=placesFor('greenhouse');
  const spot=key=>spots.find(s=>s.key===key);
  for(let tier=0;tier<3;tier++){
    const back=spot('back-'+tier+'-0');
    assert.equal(back.size,surfaceScale.window);
    assert.equal(spot('entrance-left-'+tier+'-0').size,surfaceScale.window*1.6);
    const farX=[81,90,100][tier];
    for(let i=0;i<3;i++){
      const left=spot('left-'+tier+'-'+i),right=spot('right-'+tier+'-'+i);
      const depth=1+.6*(i+.5)/3;
      assert.ok(Math.abs(left.size-surfaceScale.window*depth)<1e-10);
      assert.equal(left.size,right.size);
      assert.ok(Math.abs((left.x+right.x)*400-400)<=1);
      assert.equal(left.baseY,right.baseY);
      assert.ok(Math.abs(left.x*400-(200+(farX-200)*depth))<=.51);
      assert.ok(Math.abs(left.baseY-(122+(146+tier*26-122)*depth))<=.51);
    }
  }
});
