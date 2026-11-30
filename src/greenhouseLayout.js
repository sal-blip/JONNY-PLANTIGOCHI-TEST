import {surfaceScale} from './surfaceScale.js';
// The greenhouse is reached through a door, independently of numbered apartment suites.
export const GREENHOUSE='greenhouse';
// Magnification is 1 at the back wall; all receding lines meet at eye level.
export function projectGreenhouse([x,y],depth){
  return [200+(x-200)*depth,122+(y-122)*depth];
}
const frontDepth=1.6;
const benches=[];
// Depth is measured out from the wall. Placement uses each tread's midpoint.
const tierDepths=[{side:10,across:8},{side:28,across:16},{side:48,across:24}];
for(const [tier,label] of ['Upper','Middle','Lower'].entries()){
  const y=146+tier*26;
  const depth=tierDepths[tier];
  const insideEdge=76+depth.side;
  const backY=y-4+depth.across/2;
  benches.push({wall:'Back',tier,label,a:[insideEdge,backY],b:[400-insideEdge,backY],
    halfWidth:depth.across/2,near:1,far:1,count:6});
  for(const wall of ['Left','Right']){
    const x=76+depth.side/2;
    const a=[wall==='Left'?x:400-x,y];
    benches.push({wall,tier,label,a,b:projectGreenhouse(a,frontDepth),halfWidth:depth.side/2,far:1,near:frontDepth,count:3});
  }
}
// Two runs on the entrance wall leave a central opening into the aisle.
for(const [tier,label] of ['Upper','Middle','Lower'].entries()){
  const halfWidth=tierDepths[tier].across/2;
  const y=274+tier*19+4-halfWidth,front=.43+tier*.055;
  for(const [wing,start,end] of [['left',3,128],['right',272,397]]){
    benches.push({wall:'Entrance',wing,tier,label,a:[start,y],b:[end,y],halfWidth,front,far:frontDepth,near:frontDepth,count:2});
  }
}
export const greenhouseBenches=benches;
export const greenhousePlaces=benches.flatMap(({wall,wing,tier,label,a,b,front=0,near,far,count})=>
  Array.from({length:count},(_,i)=>{
    const t=(i+.5)/count, x=Math.round(a[0]+(b[0]-a[0])*t),baseY=Math.round(a[1]+(b[1]-a[1])*t);
    return {key:wall.toLowerCase()+(wing?'-'+wing:'')+'-'+tier+'-'+i,name:label+' '+wall.toLowerCase()+' bench'+(wing?', '+wing:'')+', spot '+(i+1),
      x:x/400,y:baseY/320,baseY,size:surfaceScale.window*(far+(near-far)*t),layer:'bench',front};
  })
);

// Actor indices stay in placement order. Paint distant pots first.
export const greenhousePaintOrder=greenhousePlaces.map((_,i)=>i)
  .sort((a,b)=>greenhousePlaces[a].baseY-greenhousePlaces[b].baseY);
