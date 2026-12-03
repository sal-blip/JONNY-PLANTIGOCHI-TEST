import test from 'node:test';
import assert from 'node:assert/strict';
import {growthOrder,newPlant,wake,care,company,graduate,chooseSeed,replant,moodOf,earnedAt,readPlant,gardenSoil,waterGardenPlant,relocateGraduate,HOUR as H,DAY,WEEK} from '../src/game.js';
import {gardenRooms,placesFor,slotFor,canPlaceAt} from '../src/gardenLayout.js';
import {loadSnapshot,SaveIssue} from '../src/gardenStore.js';
import {reminderSchedule} from '../src/reminderSchedule.js';
const sprout=()=>wake(care(newPlant(0),'water',0),H);

test('save recovery retains corrupt bytes and rejects a newer version',()=>{
  for(const input of ['{"version":',JSON.stringify({...newPlant(),version:5})]){
    assert.throws(()=>loadSnapshot(input),error=>error instanceof SaveIssue && error.raw===input);
  }
});
test('placed plants dry on their own 24-hour cycle and keep the last drink across moves and saves',()=>{
  const placedAt=10*H;
  const resident={id:'resident',name:'Garden Monstera',species:'monstera',generation:1,
    plantedAt:0,movedAt:placedAt,slot:'0/window-middle'};
  const plant={...newPlant(placedAt),graduates:[resident]};
  assert.deepEqual(gardenSoil(resident,placedAt),{percent:100,due:false});
  assert.deepEqual(gardenSoil(resident,placedAt+12*H),{percent:50,due:false});
  assert.deepEqual(gardenSoil(resident,placedAt+DAY-1),{percent:1,due:false});
  assert.deepEqual(gardenSoil(resident,placedAt+DAY),{percent:0,due:true});
  assert.equal(waterGardenPlant(plant,resident.id,resident.slot,placedAt+12*H),plant);
  const late=placedAt+30*DAY;
  const moved=relocateGraduate(plant,resident.id,resident.slot,'greenhouse/back-0-0');
  assert.equal(resident.movedAt,moved.graduates[0].movedAt);
  assert.equal(waterGardenPlant(moved,resident.id,resident.slot,late),moved);
  const watered=waterGardenPlant(moved,resident.id,'greenhouse/back-0-0',late);
  assert.equal(waterGardenPlant(watered,resident.id,'greenhouse/back-0-0',late),watered);
  assert.equal(watered.lastDrink,plant.lastDrink);
  assert.equal(watered.gardenLife,plant.gardenLife);
  const reopened=loadSnapshot(JSON.stringify(watered),late+12*H);
  assert.deepEqual(gardenSoil(reopened.graduates[0],late+12*H),{percent:50,due:false});
  assert.deepEqual(gardenSoil(reopened.graduates[0],late+DAY),{percent:0,due:true});
});
test('company from words or play is independent of physical care and growth',()=>{
  let p=sprout();const hydrated=p.lastDrink, light=p.litAt, food=p.fedAt;
  assert.equal(moodOf(p,H),'content');assert.equal(moodOf(p,13*H),'quiet');assert.equal(moodOf(p,25*H),'lonely');
  p=care(p,'talk',3*H);assert.equal(moodOf(p,3.5*H-1),'happy');assert.equal(moodOf(p,3.5*H),'content');
  p=company(p,10*H);assert.equal(moodOf(p,10*H),'happy');
  assert.deepEqual([p.lastDrink,p.litAt,p.fedAt],[hydrated,light,food]);
  assert.equal(reminderSchedule(p,true).companyDue,20*H);assert.equal(reminderSchedule(p,false).companyDue,null);
  assert.equal(reminderSchedule(p,true,9*H).companyDue,33*H);
});
test('overdue care pauses earned time offline and resumes from the rescue',()=>{
  let p=sprout();assert.equal(earnedAt(p,40*H),27*H);
  p=care(p,'water',40*H);assert.equal(earnedAt(p,41*H),27*H);
  p=care(p,'sun',41*H);assert.equal(earnedAt(p,42*H),28*H);
  assert.equal(earnedAt(p,54*H),earnedAt(p,51*H));
  p=care(p,'food',54*H);
  assert.equal(earnedAt(p,55*H),earnedAt(p,54*H)+H);
});
test('successive seven-day generations fill a room, graduate once and keep the whole collection in a backup',()=>{
  let p=newPlant(0);let first;
  delete p.species; // An older Monstera save enters the same succession.
  const cycle=growthOrder;
  assert.equal(new Set(cycle).size,32);
  for(let generation=1;generation<=cycle.length;generation++){
    const start=p.plantedAt;
    p=care(p,'water',start);p=wake(p,start+H);
    for(let h=5;h<168;h+=4)for(const action of ['water','sun','food'])p=care(p,action,start+h*H);
    p=wake(p,start+WEEK);assert.equal(p.stage,'grown');
    const slot=slotFor(0,placesFor(0)[generation-1]),old=p.id,balance=p.gardenLife.balance;
    const grownSpecies=cycle[(generation-1)%cycle.length],nextSpecies=cycle[generation%cycle.length];
    assert.equal(graduate(p,old,12,start+WEEK),p);
    p=graduate(p,old,slot,start+WEEK);
    assert.equal(p.stage,'seed');assert.equal(p.generation,generation+1);assert.equal(p.graduates.length,generation);
    assert.ok(p.seedOffers.includes(nextSpecies));
    p=chooseSeed(p,p.id,nextSpecies,start+WEEK);
    assert.equal(p.species,nextSpecies);
    assert.equal(p.graduates.at(-1).species,grownSpecies);
    assert.equal(p.gardenLife.balance,balance);
    if(!first)first=p.graduates[0];
    assert.equal(graduate(p,old,slot,start+WEEK),p);
    assert.deepEqual(loadSnapshot(JSON.stringify(p),start+WEEK),p);
    assert.deepEqual(reminderSchedule(p,true).criticalDue,null);
  }
  assert.deepEqual(p.graduates[0],first);assert.equal(p.graduates.at(-1).slot,slotFor(0,placesFor(0)[cycle.length-1]));
  const again=wake(p,p.plantedAt+300*DAY);assert.equal(again.stage,'seed');
  assert.equal(readPlant(JSON.stringify({...p,graduates:[first,first]})),null);
});

test('a full collection uses only the authored rooms',()=>{
  const slots=gardenRooms.flatMap(view=>placesFor(view).map(spot=>slotFor(view,spot)));
  const graduates=slots.map(slot=>({slot}));
  assert.deepEqual(gardenRooms,[0,1,'greenhouse']);
  assert.equal(new Set(slots).size,134);
  for(const slot of [...slots,12,'2/front-left',999])assert.equal(canPlaceAt(graduates,slot),false);
  assert.deepEqual(placesFor(2),[]);
});

test('old numbered pots and new surfaces share a collection and keep their addresses across a backup',async()=>{
  const {placesFor,slotFor,viewForSlot,canPlaceAt}=await import('../src/gardenLayout.js');
  const {relocateGraduate}=await import('../src/game.js');
  let p=newPlant(0);
  const mature={...p,stage:'grown',earned:WEEK,wateredAt:0,lastDrink:WEEK,litAt:WEEK,fedAt:WEEK,companyAt:WEEK};
  p=graduate(mature,mature.id,6,WEEK);
  const first=p.graduates[0],dest='0/front-left';
  for(const view of [0,1]){
    const ids=placesFor(view).map(spot=>slotFor(view,spot));
    assert.equal(new Set(ids).size,ids.length);
    assert.ok(ids.every(id=>viewForSlot(id)===view));
  }
  assert.equal(canPlaceAt(p.graduates,'2/front-left'),false);
  assert.equal(canPlaceAt(p.graduates,'0/couch'),false);
  assert.equal(canPlaceAt(p.graduates,'01/front-left'),false);
  const moved=relocateGraduate(p,first.id,6,dest);
  assert.equal(canPlaceAt(moved.graduates,dest),false);
  assert.equal(relocateGraduate(moved,first.id,6,0),moved);
  assert.deepEqual(readPlant(JSON.stringify(moved),WEEK).graduates,[{...first,slot:dest}]);
  let second={...mature,id:p.id,generation:2,graduates:moved.graduates};
  second=graduate(second,second.id,'1/desk-end',WEEK);
  assert.equal(second.graduates[1].potStyle,undefined);
  assert.deepEqual(readPlant(JSON.stringify(second),WEEK).graduates,second.graduates);
});

test('retired rooms recover plants and belongings to inventory once, including paired pots and framed photos',async()=>{
  const {checkIn}=await import('../src/gardenEconomy.js');
  const {storeResident}=await import('../src/game.js');
  const seed=checkIn(newPlant(0),0);
  const outlier={id:'old-monstera',name:'Momo',species:'monstera',potStyle:1,generation:1,plantedAt:0,movedAt:1,slot:12};
  const photo={src:'data:image/jpeg;base64,/9j/AA==',width:2,height:2,x:43,y:67};
  const items=[
    {id:'photo',sku:'oak',slot:'2/decor-stand',photo},
    {id:'turntable',sku:'record',slot:'3/decor-stand'},
    {id:'numbered-pot',sku:'wave',slot:18},
    {id:'named-pot',sku:'terra',slot:'2/front-left'},
    {id:'source-pot',sku:'wave',slot:12},
    {id:'target-pot',sku:'terra',slot:0},
    {id:'visible-frame',sku:'lacquer',slot:'1/decor-sill'},
    {id:'visible-pot',sku:'terra',slot:6},
    {id:'bagged',sku:'neko',slot:null},
  ];
  const local={...outlier,id:'local',slot:0};
  const fern={...outlier,id:'named',slot:'5/front-left',soilWateredAt:8};
  const raw=JSON.stringify({...seed,graduates:[outlier,local,fern],gardenLife:{...seed.gardenLife,items}});
  const migrated=loadSnapshot(raw,9);
  assert.deepEqual(migrated.graduates,[local]);
  assert.deepEqual(migrated.waitingPlants.map(g=>g.id),['old-monstera','named']);
  assert.deepEqual(migrated.gardenLife.items,items.map((item,i)=>i<5?{...item,slot:null}:item));
  assert.deepEqual(loadSnapshot(JSON.stringify(migrated),9),migrated);
  const placed=graduate(migrated,'named','greenhouse/back-0-0',10);
  assert.deepEqual(placed.graduates.at(-1),{...fern,slot:'greenhouse/back-0-0'});
  assert.deepEqual(placed.gardenLife,migrated.gardenLife);
  const stored=storeResident(placed,'named','greenhouse/back-0-0');
  assert.deepEqual(loadSnapshot(JSON.stringify(stored),10),stored);
  assert.equal(storeResident(stored,'named','greenhouse/back-0-0'),stored);
  assert.equal(readPlant(raw.replace('5/front-left','5/missing'),9),null);
});

test('full growth queues the flare and earns a plant before picking a garden spot',()=>{
  const p={...sprout(),stage:'split',round:1,earned:WEEK-H,anchor:H,growthFlares:[]};
  const full=wake(p,2*H);
  assert.deepEqual(full.growthFlares,['grown']);
  assert.deepEqual(full.waitingPlants.map(g=>g.id),[p.id]);
  assert.equal(full.graduates.length,0);
  const reload=readPlant(JSON.stringify(full),2*H);
  assert.deepEqual(reload,full);
  const next=graduate(reload,p.id,4,2*H);
  assert.deepEqual(next.waitingPlants,[]);assert.equal(next.graduates[0].id,p.id);
  assert.deepEqual(next.seedOffers,['prayer-plant','monkey-tail-cactus']);
  assert.equal(reminderSchedule(next,true),null);
  const tomorrow=2*H+DAY, restored=readPlant(JSON.stringify(next),tomorrow);
  assert.deepEqual(restored,next);
  assert.equal(care(restored,'water',tomorrow),restored);
  assert.equal(chooseSeed(restored,next.id,'moth-orchid',tomorrow),restored);
  const chosen=chooseSeed(restored,next.id,'monkey-tail-cactus',tomorrow);
  assert.equal(chosen.plantedAt,tomorrow);
  assert.equal(chosen.seedNamePending,chosen.id);
  assert.equal(chooseSeed(chosen,next.id,'prayer-plant',tomorrow),chosen);
  assert.equal(wake(care(chosen,'water',tomorrow),tomorrow).stage,'seed');
  assert.equal(graduate(next,p.id,5,2*H),next);
  assert.deepEqual(readPlant(JSON.stringify(next),2*H),next);
});

test('a grown plant from an earlier build gets a single inventory entry; interrupted homing keeps it',()=>{
  const legacy={...sprout(),stage:'grown',round:1,earned:WEEK};
  delete legacy.growthFlares;
  const current=readPlant(JSON.stringify(legacy),H);
  assert.equal(current.waitingPlants[0].id,current.id);
  assert.equal(wake(current,H),current);
  const death=H+50*H;
  const dead=wake({...current,fungusAt:H,outbreakDue:null},death);
  const next=replant(dead,'seed',death);
  const placed=graduate(next,current.id,0,death);
  assert.equal(placed.id,next.id);assert.equal(placed.graduates[0].id,current.id);
  assert.deepEqual(placed.waitingPlants,[]);
  const invalid={...current,waitingPlants:[...current.waitingPlants,...current.waitingPlants]};
  assert.equal(readPlant(JSON.stringify(invalid),H),null);
});

test('repotting preserves both containers, rejects a changed destination pot',async()=>{
  const {checkIn,canRepotAt,destinationKey}=await import('../src/gardenEconomy.js');
  const {relocateGraduate}=await import('../src/game.js');
  const p=checkIn(newPlant(0),0);
  const resident={id:'momo',name:'Momo',species:'monstera',potStyle:1,generation:1,plantedAt:0,movedAt:1,slot:4};
  const items=[{id:'a',sku:'wave',slot:4},{id:'b',sku:'terra',slot:3}];
  const start={...p,graduates:[resident],gardenLife:{...p.gardenLife,items}};
  const key=destinationKey(start,3);
  assert.ok(!canRepotAt(start,0));
  assert.ok(canRepotAt(start,3));
  assert.equal(relocateGraduate(start,'momo',4,0,destinationKey(start,0)),start);
  assert.ok(!canRepotAt(start,4) && !canRepotAt(start,5));
  const after=relocateGraduate(start,'momo',4,3,key);
  assert.deepEqual(after.graduates,[{...resident,slot:3}]);
  assert.deepEqual(after.gardenLife,start.gardenLife);
  assert.deepEqual(loadSnapshot(JSON.stringify(after),1),after);
  const changed={...start,gardenLife:{...start.gardenLife,items:[items[0],{...items[1],id:'different'}]}};
  assert.equal(relocateGraduate(changed,'momo',4,3,key),changed);

});

test('a pair move rechecks the chosen pot and the destination before displacing any item',async()=>{
  const {destinationKey}=await import('../src/gardenEconomy.js');
  const {relocateGraduate}=await import('../src/game.js');
  const resident={id:'queen',name:'Queen',species:'queen-anthurium',generation:1,plantedAt:0,movedAt:1,slot:4};
  const start={...newPlant(0),graduates:[resident],gardenLife:{items:[{id:'frog',sku:'bog-frog-pot',slot:4},{id:'clay',sku:'terra',slot:3}]}};
  const from=destinationKey(start,4),to=destinationKey(start,3);
  const move=p=>relocateGraduate(p,'queen',4,3,undefined,from,to);
  for(const changedId of ['frog','clay']){
    const edited={...start,gardenLife:{items:start.gardenLife.items.map(i=>i.id===changedId?{...i,id:'replacement'}:i)}};
    assert.equal(move(edited),edited);
  }
  assert.deepEqual(move(start).gardenLife.items.map(i=>[i.id,i.slot]),[['frog',3],['clay',null]]);
});
