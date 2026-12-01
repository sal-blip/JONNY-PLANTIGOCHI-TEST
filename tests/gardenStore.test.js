import assert from 'node:assert/strict';
import test from 'node:test';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {gardenStore} from '../src/gardenStore.js';
import {KEY,newPlant} from '../src/game.js';
import {framePhoto} from '../src/gardenEconomy.js';
import {readGardenBackup} from '../src/gardenBackup.js';
import {retireAlerts,alertKey} from '../src/alertCleanup.js';

function installation(t){
  const indexedDB=new IDBFactory();
  const previous=globalThis.indexedDB;
  globalThis.indexedDB=indexedDB;
  t.after(()=>{if(previous===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=previous;});
  const values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
  return {indexedDB,storage,store:()=>gardenStore(()=>storage,()=>true)};
}

async function writeRows(indexedDB,rows){
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('plantigochi.pocket.garden',1);
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
  try{
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('garden','readwrite'),records=tx.objectStore('garden');
      for(const [key,value] of Object.entries(rows))records.put(value,key);
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}

test('restore rotates the epoch and rejects pending old restores, resets and same-ID edits',async t=>{
  const {store}=installation(t),first=store(),second=store(),seed=newPlant();
  const original=await first.replace(await first.read(),seed);
  const waiting=await second.read();
  const restored=await first.replace(original,{...seed,name:'Ivy'});
  assert.notEqual(restored.epoch,original.epoch);
  await assert.rejects(second.update(waiting,p=>({...p,name:'Stale'})),/changed/);
  await assert.rejects(second.replace(waiting,newPlant()),/changed/);
  await assert.rejects(second.reset(waiting),/changed/);
  assert.equal((await second.read()).plant.name,'Ivy');
});

test('pending destructive confirmations detect ordinary edits while merging independent care updates',async t=>{
  const {store}=installation(t),a=store(),b=store();
  const snapshot=await a.replace(await a.read(),newPlant());
  await b.update(snapshot,p=>({...p,name:'Fern'}));
  await a.update(snapshot,p=>({...p,sound:false}));
  await assert.rejects(a.replace(snapshot,newPlant()),/changed/);
  await assert.rejects(a.reset(snapshot),/changed/);
  const saved=await a.read();
  assert.equal(saved.plant.name,'Fern');assert.equal(saved.plant.sound,false);
});

test('an older window can change an unversioned save or recreate an existing revision',async t=>{
  const {store,indexedDB}=installation(t),garden=store(),seed=newPlant();
  await garden.read();
  const setup={epoch:null,phase:'game'};
  await writeRows(indexedDB,{current:JSON.stringify(seed),setup});
  const reviewed=await garden.read();
  assert.equal(reviewed.revision,0);
  await writeRows(indexedDB,{current:JSON.stringify({...seed,name:'Old Fern'}),setup});
  await assert.rejects(garden.replace(reviewed,newPlant()),/changed/);
  await assert.rejects(garden.reset(reviewed),/changed/);
  const one=await garden.update(await garden.read(),p=>({...p,sound:false}));
  await writeRows(indexedDB,{current:JSON.stringify(seed),setup});
  const again=await garden.update(await garden.read(),p=>({...p,name:'Old Ivy'}));
  assert.equal(one.revision,again.revision);
  await assert.rejects(garden.reset(one),/changed/);
  assert.equal((await garden.replace(again,newPlant())).phase,'game');
});

test('a pending restore distinguishes an older window changing only setup from an unchanged empty installation',async t=>{
  const {store,indexedDB}=installation(t),garden=store();
  const fresh=await garden.read();
  await writeRows(indexedDB,{setup:{phase:'name',draft:'A',epoch:null}});
  await assert.rejects(garden.replace(fresh,newPlant()),/changed/);
  const naming=await garden.read();
  await writeRows(indexedDB,{setup:{phase:'name',draft:'AB',epoch:null}});
  await assert.rejects(garden.replace(naming,newPlant()),/changed/);
  // A read of an unversioned row must not itself invalidate a confirmation.
  const unchanged=await garden.read();await garden.read();
  assert.equal((await garden.replace(unchanged,newPlant())).phase,'game');
});

test('corrupt legacy saves can be exported, recovered or reset only with the reviewed bytes',async t=>{
  const {store,storage}=installation(t),garden=store();
  storage.setItem(KEY,'unreadable first copy');
  const failed=await garden.read().catch(e=>e);
  assert.equal(failed.recovery.raw,'unreadable first copy');
  assert.equal(await garden.exportRaw(),failed.raw);
  storage.setItem(KEY,'unreadable changed copy');
  await assert.rejects(garden.reset(failed.recovery),/changed/);
  await assert.rejects(garden.replace(failed.recovery,newPlant()),/changed/);
  const changed=await garden.read().catch(e=>e);
  const pending=await garden.reset(changed.recovery);
  assert(pending.resetCleanup);
  assert.equal((await garden.finishReset(retireAlerts)).phase,'tour');
  assert.equal(storage.getItem(KEY),null);
});

test('recovering a future-format IndexedDB record preserves its original bytes until the replacement commits',async t=>{
  const {store,indexedDB}=installation(t),garden=store();
  await garden.read();
  const raw='{"version":999,"future":"keep these bytes"}';
  await writeRows(indexedDB,{current:raw});
  const failed=await garden.read().catch(error=>error);
  assert.equal(await garden.exportRaw(),raw);
  await assert.rejects(garden.replace(failed.recovery,{version:999}),/recovery/);
  assert.equal(await garden.exportRaw(),raw);
  const restored=await garden.replace(failed.recovery,newPlant());
  assert.equal(restored.phase,'game');assert.notEqual(restored.epoch,failed.recovery.epoch);
});

test('an interrupted erase keeps all old preferences until commit, then resumes cleanup exactly once',async t=>{
  const {store,storage}=installation(t),garden=store(),seed=newPlant();
  const original=await garden.replace(await garden.read(),seed);
  storage.setItem(KEY,JSON.stringify(seed));storage.setItem('plantigochi.tilt','off');storage.setItem(alertKey,JSON.stringify({token:'retired-device'}));
  const clear=IDBObjectStore.prototype.clear;
  const abort=t.mock.method(IDBObjectStore.prototype,'clear',function(){
    const request=clear.call(this);this.transaction.abort();return request;
  });
  await assert.rejects(garden.reset(original));abort.mock.restore();
  assert.equal((await garden.read()).plant.id,seed.id);
  assert.equal(storage.getItem('plantigochi.tilt'),'off');
  assert(storage.getItem(alertKey));assert(storage.getItem(KEY));
  const pending=await garden.reset(original);
  const reopened=store();
  assert.equal((await reopened.read()).resetCleanup,true);
  assert.equal(await reopened.mayChangeAlerts(pending.epoch,null),false);
  await assert.rejects(reopened.finishReset(()=>{throw new Error('storage interrupted');}),/interrupted/);
  assert.equal((await reopened.read()).resetCleanup,true);assert(storage.getItem(alertKey));
  const fresh=await reopened.finishReset(retireAlerts);
  assert.equal(fresh.phase,'tour');assert.equal(fresh.plant,null);
  assert.equal(storage.getItem(alertKey),null);
  assert.deepEqual(JSON.parse(storage.getItem('plantigochi.retired-alerts')),['retired-device']);
  storage.setItem('plantigochi.tilt','new preference');
  await reopened.finishReset(retireAlerts);
  assert.equal(storage.getItem('plantigochi.tilt'),'new preference');
});

test('old valid exports above the normal size budget can be imported and saved',async t=>{
  const {store}=installation(t),garden=store();
  const seed=newPlant();
  const src='data:image/jpeg;base64,/9j/'+'A'.repeat(520000);
  const photo={src,width:400,height:400,x:50,y:50};
  seed.gardenLife={balance:1,day:'',waters:0,wins:[],plants:[],notes:[],events:[],
    items:Array.from({length:11},(_,index)=>({id:'frame-'+index,sku:'oak',slot:null,photo}))};
  const file=new Blob([JSON.stringify(seed)]);
  assert(file.size>5*1024*1024);
  const imported=await readGardenBackup(file);
  const saved=await garden.replace(await garden.read(),imported);
  assert.equal(saved.plant.gardenLife.items.length,11);
  await assert.rejects(readGardenBackup(new Blob(['bad JSON'])),/damaged/);
  await assert.rejects(readGardenBackup({text:async()=>{throw new Error();}}),/could not be read/);
});

const tinyPng=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64');
const framePreview={src:'data:image/jpeg;base64,/9j/AA==',width:1,height:1,x:50,y:50};
function framedSeed(){
  const plant=newPlant();
  plant.gardenLife={balance:0,day:'',waters:0,wins:[],plants:[],notes:[],events:[],
    items:[{id:'desk-frame',sku:'oak',slot:null}]};
  return plant;
}
function setOriginal(p,id,expected){
  return framePhoto(p,'desk-frame',id?{...framePreview,originalId:id}:null,expected);
}
const bytes=async blob=>Buffer.from(await blob.arrayBuffer());

test('an original and its preview commit together, with guarded replacements and removals',async t=>{
  const {store}=installation(t),garden=store(),other=store();
  let view=await garden.replace(await garden.read(),framedSeed());
  const first=crypto.randomUUID(),second=crypto.randomUUID(),unused=crypto.randomUUID();
  const source=new Blob([tinyPng],{type:'application/octet-stream'});
  const withFirst=await garden.update(view,p=>setOriginal(p,first),{frameOriginal:{id:first,blob:source}});
  const firstFile=await other.readFrameOriginal(first);
  assert.equal(firstFile.type,'image/png');
  assert.deepEqual(await bytes(firstFile),tinyPng);
  assert.equal((await other.read()).plant.gardenLife.items[0].photo.originalId,first);
  view=await other.update(withFirst,p=>setOriginal(p,second,first),{frameOriginal:{id:second,blob:source}});
  assert.equal(await garden.readFrameOriginal(first),null);
  await garden.update(withFirst,p=>setOriginal(p,unused,first),{frameOriginal:{id:unused,blob:source}});
  assert.equal(await garden.readFrameOriginal(unused),null);
  await assert.rejects(garden.update(view,p=>setOriginal(p,unused,second)),/required/);
  const abort=t.mock.method(IDBObjectStore.prototype,'add',function(){throw new Error('Simulated quota failure');});
  await assert.rejects(garden.update(view,p=>setOriginal(p,unused,second),{frameOriginal:{id:unused,blob:source}}),/quota/);
  abort.mock.restore();
  assert.deepEqual(await bytes(await garden.readFrameOriginal(second)),tinyPng);
  assert.equal((await garden.read()).plant.gardenLife.items[0].photo.originalId,second);
  await garden.update(view,p=>setOriginal(p,null,second));
  assert.equal(await other.readFrameOriginal(second),null);
});

test('binary backups round-trip original bytes across a clean installation with fresh asset IDs',async t=>{
  const {store}=installation(t),garden=store();
  const first=crypto.randomUUID(),blob=new Blob([tinyPng,Buffer.alloc(6*1024*1024,0x2c)],{type:'image/png'});
  const seed=await garden.replace(await garden.read(),framedSeed());
  const saved=await garden.update(seed,p=>setOriginal(p,first),{frameOriginal:{id:first,blob}});
  const portable=await garden.exportBackup();
  assert.equal(portable.extension,'plantigochi');assert.equal(portable.missingOriginals,0);
  assert((await garden.exportRaw()).length<4096);
  assert(portable.blob.size<blob.size+4096);
  const decoded=await readGardenBackup(portable.blob);
  assert.deepEqual(await bytes(decoded.originals.get(first)),await bytes(blob));
  const fresh=await garden.reset(saved);assert(fresh.resetCleanup);
  await garden.finishReset(retireAlerts);assert.equal(await garden.readFrameOriginal(first),null);
  const restored=await garden.replace(await garden.read(),decoded);
  const restoredId=restored.plant.gardenLife.items[0].photo.originalId;
  assert.notEqual(restoredId,first);assert.deepEqual(await bytes(await garden.readFrameOriginal(restoredId)),await bytes(blob));
  assert.deepEqual(restored.plant.gardenLife.items[0].photo.src,framePreview.src);
  const legacy=await readGardenBackup(new Blob([JSON.stringify(saved.plant)]));
  const previewOnly=await garden.replace(restored,legacy);
  assert.equal(previewOnly.plant.gardenLife.items[0].photo.originalId,undefined);
  assert.equal(await garden.readFrameOriginal(first),null);
  assert.equal(await garden.readFrameOriginal(restoredId),null);
  assert.equal((await garden.exportBackup()).extension,'json');
});

test('a truncated or mislabeled binary archive cannot replace an existing photo',async t=>{
  const {store}=installation(t),garden=store(),id=crypto.randomUUID();
  const seed=await garden.replace(await garden.read(),framedSeed());
  const photo=await garden.update(seed,p=>setOriginal(p,id),{frameOriginal:{id,blob:new Blob([tinyPng])}});
  const portable=(await garden.exportBackup()).blob;
  await assert.rejects(readGardenBackup(portable.slice(0,-3)),/damaged/);
  const prefix=portable.slice(0,portable.size-tinyPng.length);
  const mismatch=new Blob([prefix,Buffer.alloc(tinyPng.length,65)]);
  await assert.rejects(readGardenBackup(mismatch),/damaged/);
  const decoded=await readGardenBackup(portable);
  const abort=t.mock.method(IDBObjectStore.prototype,'add',function(){throw new Error('Interrupted restore');});
  await assert.rejects(garden.replace(photo,decoded),/Interrupted/);
  abort.mock.restore();
  assert.deepEqual(await bytes(await garden.readFrameOriginal(id)),tinyPng);
  assert.equal((await garden.read()).plant.gardenLife.items[0].photo.originalId,id);
});

test('orphaned or missing originals preserve the recoverable garden and its previews',async t=>{
  const {store,indexedDB}=installation(t),garden=store(),id=crypto.randomUUID();
  const seed=await garden.replace(await garden.read(),framedSeed());
  const view=await garden.update(seed,p=>setOriginal(p,id),{frameOriginal:{id,blob:new Blob([tinyPng])}});
  const missing=crypto.randomUUID();
  const withMissing={...view.plant,gardenLife:{...view.plant.gardenLife,items:[...view.plant.gardenLife.items,
    {id:'other-frame',sku:'oak',slot:null,photo:{...framePreview,originalId:missing}}]}};
  await writeRows(indexedDB,{current:JSON.stringify(withMissing)});
  const mixed=await garden.exportBackup();
  assert.equal(mixed.missingOriginals,1);assert.equal(mixed.extension,'plantigochi');
  const restored=await garden.replace(await garden.read(),await readGardenBackup(mixed.blob));
  assert(restored.plant.gardenLife.items[0].photo.originalId);
  assert.deepEqual(restored.plant.gardenLife.items[1].photo,framePreview);
  await writeRows(indexedDB,{current:'damaged raw bytes'});
  await assert.rejects(garden.exportBackup('record from a previous visit'),/changed/);
  const recovery=await garden.exportBackup('damaged raw bytes');
  assert.equal(recovery.extension,'plantigochi');
  const saved=await bytes(recovery.blob);
  assert(saved.includes(Buffer.from('damaged raw bytes')));assert(saved.includes(tinyPng));
  // An older app removing the frame can leave a file behind. A new valid
  // session sweeps it; unsuccessful reads of damaged saves preserve it.
  const oldId=restored.plant.gardenLife.items[0].photo.originalId;
  await assert.rejects(store().read(),/recovery/);
  assert(await garden.readFrameOriginal(oldId));
  await writeRows(indexedDB,{current:JSON.stringify(framedSeed())});
  await store().read();
  assert.equal(await garden.readFrameOriginal(oldId),null);
});

test('first drink receipt survives restart and sprout welcome is acknowledged once',async t=>{
  const {store}=installation(t),garden=store();
  const fresh=await garden.read();
  const naming=await garden.setup(fresh,'name','Ivy');
  const water=await garden.setup(naming,'water','Ivy');
  assert.equal(water.firstDay.visitCoins,10);
  const {care,HOUR,wake}=await import('../src/game.js');
  const drink=await garden.update(water,p=>care(p,'water',p.plantedAt));
  const resumed=await store().read();
  assert.equal(resumed.phase,'watered');
  assert.deepEqual(resumed.firstDay,drink.firstDay);
  assert.equal(resumed.firstDay.drinkCoins,2);
  assert.equal(resumed.plant.gardenLife.balance,12);
  await garden.setup(resumed,'garden-guide');
  const room=await store().read();
  assert.equal(room.phase,'garden-guide');
  await garden.setup(room,'phone-guide');
  const phone=await store().read();
  assert.equal(phone.phase,'phone-guide');
  assert.deepEqual(phone.firstDay,drink.firstDay);
  const playing=await garden.setup(phone,'game');
  assert.equal(playing.plant.gardenLife.balance,12);
  const sprout=await garden.update(playing,p=>wake(p,p.plantedAt+HOUR));
  assert.equal(sprout.firstDay.id,sprout.plant.id);
  assert.equal((await garden.setup(sprout,'game')).firstDay,null);
  assert.equal((await store().read()).firstDay,null);
});

test('first visit saves every debit once across days and concurrent windows',async t=>{
  const {store}=installation(t),db=store();
  const {buyGrowth,care,DAY,wake}=await import('../src/game.js');
  const {checkIn,destinationKey,placeItem}=await import('../src/gardenEconomy.js');
  const {grantSproutCoins}=await import('../src/firstVisit.js');
  const {reminderSchedule}=await import('../src/reminderSchedule.js');
  let save=await db.setup(await db.setup(await db.read(),'name'),'first-water','Aki');
  const later=save.plant.plantedAt+2*DAY;
  assert.equal(save.plant.gardenLife.balance,10);
  save=await db.update(save,p=>care(checkIn(p,later),'water',later));
  assert.equal(save.plant.gardenLife.balance,12);
  assert.equal(wake(save.plant,later+DAY).stage,'seed');
  assert.equal(reminderSchedule(save.plant,false),null);
  save=await db.setup(await db.setup(save,'garden-guide'),'phone-guide');
  save=await db.update(save,p=>placeItem(p,{buy:true,sku:'terra',slot:0,id:'pot',expected:destinationKey(p,0)},later));
  assert.equal(save.plant.gardenLife.balance,0);
  assert.equal(save.plant.tutorial.step,'return');
  await Promise.all([db.update(save,grantSproutCoins),store().update(save,grantSproutCoins)]);
  for(let count=0;count<4;count++){
    save=await store().read();
    assert.equal(save.plant.gardenLife.balance,200-count*50);
    const press=p=>buyGrowth(p,{stage:'seed',count},later+1);
    await Promise.all([db.update(save,press),store().update(save,press)]);
  }
  save=await store().read();
  assert.equal(save.plant.stage,'sprout');
  assert.equal(save.plant.gardenLife.balance,0);
  assert.equal(save.plant.sproutDebut,save.plant.id);
  assert.equal(save.plant.lastDrink,later+1);
  assert.ok(reminderSchedule(save.plant,false));
  assert.equal(save.phase,'game');
  assert.equal(save.plant.tutorial,undefined);
  assert.equal(save.firstDay,null);
  assert.equal(save.plant.gardenLife.balance,0);
  assert.equal((await db.setup(save,'game')).plant.sproutDebut,undefined);
});

test('old app, boost and toy lessons reopen with the earned pot and correct balance',async t=>{
  const {store,indexedDB}=installation(t),db=store();
  const {buyGrowth,care,HOUR}=await import('../src/game.js');
  const {destinationKey,placeItem}=await import('../src/gardenEconomy.js');
  const {grantSproutCoins}=await import('../src/firstVisit.js');
  let save=await db.setup(await db.setup(await db.read(),'name'),'first-water','Fern');
  const start=save.plant.plantedAt;
  save=await db.update(save,p=>care(p,'water',start));
  save=await db.setup(await db.setup(save,'garden-guide'),'phone-guide');
  save=await db.update(save,p=>placeItem(p,{buy:true,sku:'terra',slot:0,id:'pot',expected:destinationKey(p,0)},start));
  const oldApps={...save.plant,tutorial:{...save.plant.tutorial,step:'apps',visited:['journal']}};
  await writeRows(indexedDB,{current:JSON.stringify(oldApps)});
  save=await db.read();
  assert.equal(save.plant.tutorial.step,'return');
  assert.deepEqual(save.plant.seenHints,['journal']);
  assert.equal(save.plant.gardenLife.items[0].slot,0);
  save=await db.update(save,grantSproutCoins);
  for(let count=0;count<4;count++){
    if(count===2){
      save=await store().read();
      assert.equal(save.plant.tutorial.blocks,2);
      assert.equal(save.plant.gardenLife.balance,100);
    }
    save=await db.update(save,p=>buyGrowth(p,{stage:'seed',count},start));
  }
  const oldTour={...save.plant,tutorial:{step:'tour',blocks:4,visited:['journal'],menu:3}};
  delete oldTour.sproutDebut;
  await writeRows(indexedDB,{current:JSON.stringify(oldTour),setup:{phase:'phone-guide',epoch:save.epoch}});
  save=await db.read();
  assert.equal(save.phase,'game');
  assert.equal(save.plant.tutorial,undefined);
  assert.equal(save.plant.sproutDebut,save.plant.id);
  assert.equal(save.plant.gardenLife.balance,0);
  assert.equal(save.plant.gardenLife.items[0].id,'pot');
  const lastDrink=save.plant.lastDrink;
  assert.ok(lastDrink>=start && save.plant.outbreakDue>=lastDrink+36*HOUR);
  assert.equal((await db.read()).plant.lastDrink,lastDrink);
  assert.equal((await db.setup(save,'game')).plant.lastDrink,lastDrink);
});

test('an interrupted windowsill purchase preserves the 12 coins and can be retried once',async t=>{
  const {store}=installation(t),db=store();
  const {care}=await import('../src/game.js');
  const {destinationKey,placeItem}=await import('../src/gardenEconomy.js');
  let save=await db.setup(await db.setup(await db.read(),'name'),'first-water','Fern');
  const now=save.plant.plantedAt;
  save=await db.update(save,p=>care(p,'water',now));
  save=await db.setup(await db.setup(save,'garden-guide'),'phone-guide');
  const slot='0/window-left';
  const purchase={buy:true,id:'first-pot',sku:'terra',slot,expected:destinationKey(save.plant,slot)};
  const interrupted=new AbortController();
  await assert.rejects(db.update(save,p=>{
    queueMicrotask(()=>interrupted.abort());
    return placeItem(p,purchase,now);
  },{signal:interrupted.signal}));
  save=await store().read();
  assert.equal(save.plant.gardenLife.balance,12);
  assert.equal(save.plant.gardenLife.items.length,0);
  assert.equal(save.plant.tutorial.step,'pot');
  const buy=p=>placeItem(p,purchase,now);
  await Promise.all([db.update(save,buy),store().update(save,buy)]);
  save=await db.read();
  assert.equal(save.plant.tutorial.step,'return');
  assert.equal(save.plant.gardenLife.balance,0);
  assert.deepEqual(save.plant.gardenLife.items.map(i=>i.slot),[slot]);
});

test('a committed starter pot with a missing completion event recovers the latest durable checkpoint', {timeout:4000},async t=>{
  const {store}=installation(t),db=store(),other=store();
  const {care}=await import('../src/game.js');
  const {destinationKey,placeItem}=await import('../src/gardenEconomy.js');
  let save=await db.setup(await db.setup(await db.read(),'name'),'first-water','Fern');
  save=await db.update(save,p=>care(p,'water',p.plantedAt));
  save=await db.setup(await db.setup(save,'garden-guide'),'phone-guide');
  const slot='0/window-middle';
  const receipt={buy:true,id:'center-pot',sku:'terra',slot,expected:destinationKey(save.plant,slot)};
  const buy=p=>placeItem(p,receipt,p.plantedAt);
  const put=IDBObjectStore.prototype.put;
  let didCommit;
  const committed=new Promise(resolve=>{didCommit=resolve;});
  const intercepted=t.mock.method(IDBObjectStore.prototype,'put',function(value,key){
    const request=put.call(this,value,key);
    if(key==='current' && JSON.parse(value).gardenLife?.items.some(i=>i.id===receipt.id)){
      this.transaction.oncomplete=didCommit;
      intercepted.mock.restore();
    }
    return request;
  });
  const recovering=db.update(save,buy,{purchaseReceipt:receipt});
  await committed;
  const newer=await other.update(save,p=>({...p,sound:!p.sound}));
  const confirmed=await recovering;
  assert.equal(confirmed.revision,newer.revision);
  assert.equal(confirmed.plant.sound,newer.plant.sound);
  assert.equal(confirmed.plant.tutorial.step,'return');
  assert.equal(confirmed.plant.gardenLife.balance,0);
  assert.deepEqual(confirmed.plant.gardenLife.items.map(i=>[i.id,i.slot]),[[receipt.id,slot]]);
  const repeated=await db.update(save,buy,{purchaseReceipt:receipt});
  assert.equal(repeated.revision,confirmed.revision);
});

test('a delayed first garden visit aborts before moving or deferring alerts and can be retried',async t=>{
  const {store,indexedDB}=installation(t),garden=store();
  const {care}=await import('../src/game.js');
  let save=await garden.setup(await garden.setup(await garden.read(),'name'),'water','Fern');
  save=await garden.update(save,p=>care(p,'water',p.plantedAt));
  save=await garden.alertVisit(save,'old-install-visit','open');
  assert.equal(save.phase,'watered');
  assert.equal(save.invite.round,1);
  const connection=await new Promise((resolve,reject)=>{
    const request=indexedDB.open('plantigochi.pocket.garden');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  t.after(()=>connection.close());
  const blocker=connection.transaction('garden','readwrite');
  const records=blocker.objectStore('garden');
  let hold=true;
  function keepOpen(){if(hold)records.get('setup').onsuccess=keepOpen;}
  keepOpen();
  const controller=new AbortController();
  const answerInvite={visit:'old-install-visit',defer:true};
  const waiting=garden.setup(save,'garden-guide',undefined,{signal:controller.signal,answerInvite});
  await new Promise(resolve=>setTimeout(resolve,10));
  controller.abort();
  // The rejected write must free the caller while the competing tab still holds its lock.
  try{await assert.rejects(waiting);}finally{hold=false;}
  save=await garden.read();
  assert.equal(save.phase,'watered');
  assert.equal(save.invite.closed,undefined);
  const retry=await garden.setup(save,'garden-guide',undefined,{answerInvite});
  assert.equal(retry.phase,'garden-guide');
  assert.equal(retry.invite.closed,true);
  assert.equal(retry.plant.gardenLife.balance,save.plant.gardenLife.balance);
});

test('sprout choice, resumed round, and good-luck gift share durable once-only transactions',async t=>{
  const {store,indexedDB}=installation(t),db=store();
  const {care,wake,HOUR}=await import('../src/game.js');
  const {checkIn}=await import('../src/gardenEconomy.js');
  const {checkpointDewLesson,claimDewGift}=await import('../src/firstVisit.js');
  const {savePlayedRound}=await import('../src/pocketPlay.js');
  const now=Date.now(),seed=newPlant(now-HOUR);
  const sprout=wake(care(checkIn(seed,now-HOUR),'water',now-HOUR),now);
  const fresh={...sprout,sproutDebut:sprout.id,gardenLife:{...sprout.gardenLife,balance:0}};
  await db.read();
  for(const play of [true,false]){
    await writeRows(indexedDB,{current:JSON.stringify(fresh),setup:{phase:'game',epoch:null}});
    const invite=await db.read();
    await db.setup(invite,'game',undefined,{startDewLesson:play});
    const chosen=await store().read();
    assert.equal(chosen.plant.gardenLife.balance,0);
    assert.equal(chosen.plant.sproutDebut,undefined);
    assert.equal(chosen.plant.dewLesson.status,play?'round':'skipped');
    await assert.rejects(db.setup(invite,'game',undefined,{startDewLesson:play}));
    if(play){
      await db.update(chosen,p=>checkpointDewLesson(p,{count:1,chances:2,startedAt:now}));
      const resumed=await store().read();
      assert.deepEqual(resumed.plant.dewLesson,{status:'round',caught:1,chances:2,startedAt:now});
      await db.update(resumed,p=>savePlayedRound(p,'dew','won',1,'tutorial-win',now,now,true));
    }
    const one=await db.read(),two=await store().read();
    assert.equal(one.plant.gardenLife.balance,play?3:0);
    await Promise.all([db.update(one,claimDewGift),store().update(two,claimDewGift)]);
    const final=await store().read();
    assert.equal(final.plant.gardenLife.balance,play?23:20);
    assert.equal(final.plant.dewLesson,undefined);
    await assert.rejects(db.setup(final,'game',undefined,{startDewLesson:false}));
  }
});

test('mixer settings migrate on disk, merge across tabs and survive backup, restore and reset',async t=>{
  const {audioLevels,setAudioLevel}=await import('../src/audioLevels.js');
  const {store,storage}=installation(t),a=store(),b=store();
  const legacy={...newPlant(),sound:true,ambience:false};
  for(const key of ['musicVolume','fxVolume','ambienceVolume'])delete legacy[key];
  storage.setItem(KEY,JSON.stringify(legacy));
  const saved=await a.read();
  assert.deepEqual(audioLevels(saved.plant),{musicVolume:0,fxVolume:1});
  assert.equal(JSON.parse(await a.exportRaw()).musicVolume,0);
  await Promise.all([
    a.update(saved,p=>setAudioLevel(p,'musicVolume',.35)),
    b.update(saved,p=>setAudioLevel(p,'fxVolume',.7)),
  ]);
  const mixed={musicVolume:.35,fxVolume:.7};
  const reopened=await store().read();
  assert.deepEqual(audioLevels(reopened.plant),mixed);
  const backup=await readGardenBackup((await a.exportBackup()).blob);
  await a.reset(reopened);
  const clean=await a.finishReset(async()=>{});
  await assert.rejects(b.update(reopened,p=>setAudioLevel(p,'musicVolume',1)),/another window/);
  let fresh=await a.setup(clean,'welcome');
  fresh=await a.setup(fresh,'name');
  fresh=await a.setup(fresh,'first-water','Juniper');
  assert.deepEqual(audioLevels(fresh.plant),{musicVolume:.4,fxVolume:.4});
  const imported=await a.replace(fresh,backup);
  assert.deepEqual(audioLevels(imported.plant),mixed);
  assert.deepEqual(audioLevels((await store().read()).plant),mixed);
});

test('two windows can claim and spin concurrently without duplicating either reward',async t=>{
  const {store,storage}=installation(t);
  const {localDay,openDailyVisit,claimDaily,settleDailySpin}=await import('../src/gardenEconomy.js');
  const now=Date.now(),date=localDay(now);
  storage.setItem(KEY,JSON.stringify(openDailyVisit(newPlant(now),now)));
  const db=store(),save=await db.read();
  const claim=p=>claimDaily(p,now,date);
  const spin=p=>settleDailySpin(p,now,date,{id:'pot',sku:'terra'});
  await Promise.all([db.update(save,spin),store().update(save,claim),store().update(save,spin),db.update(save,claim)]);
  const fresh=await store().read();
  assert.equal(fresh.plant.gardenLife.balance,10);
  assert.equal(fresh.plant.gardenLife.items.length,1);
  assert.equal(fresh.plant.gardenLife.visit.spin.sku,'terra');
});

test('concurrent token purchases and redemptions have one debit and one prize',async t=>{
  const {store,storage}=installation(t);
  const {openDailyVisit,localDay,buySpinToken,settleDailySpin,tokenBalance}=await import('../src/gardenEconomy.js');
  const now=Date.now(),date=localDay(now);
  const plant=openDailyVisit(newPlant(now),now);
  plant.gardenLife.balance=200;
  storage.setItem(KEY,JSON.stringify(plant));
  const db=store(),save=await db.read();
  await Promise.all([db,store()].map(client=>client.update(save,p=>buySpinToken(p,0))));
  await db.update(save,p=>settleDailySpin(p,now,date,{id:'coins10'}));
  await Promise.all([db,store()].map(client=>client.update(save,p=>settleDailySpin(p,now,date,{id:'plant',sku:'snake-plant'},0))));
  const result=(await db.read()).plant;
  assert.equal(result.gardenLife.balance,110);
  assert.equal(tokenBalance(result.gardenLife),0);
  assert.equal(result.waitingPlants.length,1);
});

test('a new quick-start garden saves a free sprout once and keeps the first leaf across reloads',async t=>{
  const {care,DAY,giftFirstSprout,wake}=await import('../src/game.js');
  const db=installation(t).store();
  const title=await db.setup(await db.read(),'name');
  const seed=await db.setup(title,'quick-water','Fern');
  const first=seed.plant.plantedAt;
  assert.equal(giftFirstSprout(seed.plant,first),seed.plant);
  const watered=await db.update(seed,p=>care(p,'water',first));
  const ready=await db.update(watered,p=>giftFirstSprout(p,first));
  assert.equal(ready.phase,'game');
  assert.equal(ready.plant.stage,'sprout');
  assert.equal(ready.plant.gardenLife.balance,12);
  const leaf=wake(ready.plant,first+DAY);
  assert.equal(leaf.firstLeaf,true);
  assert.equal(giftFirstSprout(leaf,first+DAY),leaf);
  assert.equal(wake(leaf,first+DAY),leaf);
  const {readPlant}=await import('../src/game.js');
  assert.deepEqual(readPlant(JSON.stringify(leaf),first+DAY),leaf);
});
