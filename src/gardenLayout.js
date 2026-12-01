import {surfaceScale} from './surfaceScale.js';
export {surfaceScale} from './surfaceScale.js';
import {GREENHOUSE,greenhousePlaces} from './greenhouseLayout.js';
export {GREENHOUSE} from './greenhouseLayout.js';
// The original six addresses per room are part of existing saves and backups.
// Additional surfaces have named addresses so extending a room never renumbers a plant.
const ORIGINAL_PLACES=6;
const VIEWS_PER_SUITE=2;

// Each row shares a contact line. Keep legacy slot keys when adding neighbors.
function row(layer,y,clip,entries,front=0){
  return entries.map(([key,name,x])=>[key,name,x,y,layer,clip,front]);
}
export const livingSeatingOffset=10;
const living=[];
const livingRow=(...args)=>living.push(...row(...args));
livingRow('shelf',46,[10,0,99,48],[
  ['bookcase-top-left','Bookcase top, beside the basket',56],['decor-bookcase','Bookcase top',81],
]);
for(const [key,tier,y,top] of [[0,'Upper',96,54],[1,'Middle',141,104],[2,'Lower',186,149]]){
  livingRow('shelf',y,[17,top,88,y+2],[
    [key,tier+' bookcase shelf',36],['shelf-'+key+'-right',tier+' bookcase shelf, right',73],
  ]);
}
livingRow('window',139,[108,41,321,141],[
  ['window-left','Left end of the living room windowsill',125],
  ['window-2','Living room windowsill, second spot',150],
  ['window-3','Living room windowsill, third spot',175],
  ['window-middle','Center of the living room windowsill',200],
  ['window-5','Living room windowsill, fifth spot',225],
  [3,'Living room windowsill',250],['window-7','Living room windowsill, seventh spot',275],
  ['decor-sill','Right windowsill',300],
]);
livingRow('table',245,[122+livingSeatingOffset,0,268+livingSeatingOffset,252],[
  ['table-left','Left end of the coffee table',136],[4,'Coffee table',161],
  ['table-end','Center of the coffee table',186],['table-4','Coffee table, right of center',211],
  ['table-right','Coffee table, beside the teacup',236],
].map(([key,name,x])=>[key,name,x+livingSeatingOffset]));
livingRow('floor',226,null,[['sofa-left','Floor by the left sofa arm',105],['sofa-right','Floor by the right sofa arm',318]]);
livingRow('floor',248,null,[['rug-left','Left edge of the rug',81+livingSeatingOffset],['rug-right','Right edge of the rug',326+livingSeatingOffset]]);
livingRow('floor',268,null,[['bookcase-floor','Floor by the bookcase',59],[5,'Beside the sofa',347]]);
livingRow('floor',287,null,Array.from({length:8},(_,i)=>['floor-row-'+(i+1),'Open floor, spot '+(i+1),25+50*i]),.20);
livingRow('floor',309,null,[
  ['front-left','Front left floor',39],['front-2','Front floor, second spot',103],
  ['front-3','Front floor, third spot',167],['front-4','Front floor, fourth spot',231],
  ['front-right','Front right floor',295],['front-6','Far right front floor',359],
],.42);
const studio=[
  ...row('shelf',80,[17,30,96,82],[[0,'Upper studio shelf',35],['upper-right','Upper studio shelf, right',68]]),
  ...row('shelf',129,[20,91,99,131],[[1,'Lower studio shelf',76],['lower-left','Lower studio shelf, left',43]]),
  ...row('shelf',180,[9,136,94,182],[
    ['decor-cabinet','Left end of studio cabinet',21],[2,'Studio cabinet',51],['cabinet-right','Right end of studio cabinet',81],
  ]),
  ...row('window',143,[108,45,289,145],[
    ['window-left','Left end of the studio windowsill',123],['window-2','Studio windowsill, second spot',148],
    ['window-3','Studio windowsill, third spot',173],['window-middle','Center of the studio windowsill',198],
    ['window-5','Studio windowsill, fifth spot',223],[3,'Studio windowsill',248],['decor-sill','Right studio windowsill',273],
  ]),
  ...row('table',196,[104,0,218,199],[
    ['desk-left','Left end of the drawing desk',120],[4,'Drawing desk',147],['desk-end','Center of the drawing desk',174],
  ]),
  ...row('stool',230,null,[['stool','Studio stool',203]]),
  ...row('floor',248,null,[['cabinet-floor','Floor by the studio cabinet',30],['desk-floor','Floor by the desk leg',102],[5,'Beside the easel',295]]),
];
// Center successive rows on the run of open floor marked in the studio.
for(const [key,name,y,front,xs] of [
  ['rug-edge','Studio rug edge',268,.04,[85,128,171,214,257,300]],
  ['middle-floor','Middle studio floor',279,.14,[96,143,190,237,284,331]],
  ['near-floor','Near studio floor',293,.26,[70,123,176,229,282,335]],
  ['front','Front studio floor',309,.42,[44,106,168,230,292,354]],
]){
  studio.push(...row('floor',y,null,xs.map((x,i)=>{
    if(key==='front' && i===0)return ['front-left','Front left studio floor',x];
    if(key==='front' && i===4)return ['front-right','Front right studio floor',x];
    return [key+'-'+(i+1),name+', spot '+(i+1),x];
  }),front));
}
// Scenery callers index the original six numeric places directly.
const rows=[living,studio].map(room=>room.sort((a,b)=>(typeof a[0]==='number'?a[0]:6)-(typeof b[0]==='number'?b[0]:6)));
const floorSizes=[
  new Map([[226,.90],[248,1.00],[268,1.12],[287,1.27],[309,1.45]]),
  new Map([[248,1.00],[268,1.12],[279,1.21],[293,1.33],[309,1.45]]),
];
const places=rows.map((room,index)=>room.map(([key,name,x,y,layer,clip,front=0])=>{
  const surface=layer==='table'?(index===0?'coffeeTable':'desk'):layer;
  const size=layer==='floor'?floorSizes[index].get(y):surfaceScale[surface];
  return {key,name,x:x/400,y:y/320,baseY:y,size,layer,clip,front,behindTable:index===0 && layer==='floor' && y<238};
}));
export function placesFor(view,extraFloor=0){
  const room=view===GREENHOUSE?greenhousePlaces:places[view%2];
  if(!extraFloor)return room;
  return room.map(spot=>{
    if(!spot.front)return spot;
    const baseY=spot.baseY+spot.front*extraFloor;
    return {...spot,baseY};
  });
}
export const slotFor=(view,spot)=>typeof spot.key==='number'?view*ORIGINAL_PLACES+spot.key:view+'/'+spot.key;
export function viewForSlot(slot){
  if(Number.isSafeInteger(slot) && slot>=0)return Math.floor(slot/ORIGINAL_PLACES);
  if(typeof slot!=='string')return -1;
  if(slot.startsWith(GREENHOUSE+'/'))return greenhousePlaces.some(spot=>slotFor(GREENHOUSE,spot)===slot)?GREENHOUSE:-1;
  const view=Number(slot.split('/')[0]);
  return Number.isSafeInteger(view) && view>=0 && placesFor(view).some(spot=>slotFor(view,spot)===slot)?view:-1;
}
export function gardenViews(graduates){
  const highest=graduates.reduce((last,p)=>{
    const view=viewForSlot(p.slot);
    return view===GREENHOUSE?last:Math.max(last,view);
  },0);
  // Keep the existing room unlock cadence, including sparsely furnished collections.
  return VIEWS_PER_SUITE*Math.max(1+Math.floor(highest/VIEWS_PER_SUITE),
    1+Math.floor(graduates.length/(VIEWS_PER_SUITE*ORIGINAL_PLACES)));
}
export function allGardenViews(graduates){
  const indoor=Array.from({length:gardenViews(graduates)},(_,i)=>i);
  indoor.splice(2,0,GREENHOUSE);
  return indoor;
}
export function isOpenView(view,graduates){
  return view===GREENHOUSE || (Number.isSafeInteger(view) && view>=0 && view<gardenViews(graduates));
}
export function canPlaceAt(graduates,slot){
  const view=viewForSlot(slot);
  return isOpenView(view,graduates) && !graduates.some(p=>p.slot===slot);
}

export function viewName(view) {
  if(view===GREENHOUSE)return 'Greenhouse';
  const title = view % 2 === 0 ? 'Living room' : 'Plant studio';
  return view < 2 ? title : title + ' ' + (Math.floor(view / 2) + 1);
}

export function speciesName(plant) {
  return plant.species.charAt(0).toUpperCase() + plant.species.slice(1).replaceAll('-', ' ');
}
