// The greenhouse is reached through a door, independently of numbered apartment suites.
export const GREENHOUSE='greenhouse';
const benches=[];
for(const [tier,label] of ['Upper','Middle','Lower'].entries()){
  const y=146+tier*26;
  benches.push({wall:'Back',tier,label,a:[86,y],b:[314,y],count:6});
  const start=[75+tier*4,146+tier*28],end=[-8+tier*15,197+tier*35];
  benches.push({wall:'Left',tier,label,a:start,b:end,count:3},
    {wall:'Right',tier,label,a:[400-start[0],start[1]],b:[400-end[0],end[1]],count:3});
}
// Two runs on the entrance wall leave a central opening into the aisle.
for(const [tier,label] of ['Upper','Middle','Lower'].entries()){
  const y=274+tier*19,front=.43+tier*.055;
  for(const [wing,start,end] of [['left',3,128],['right',272,397]]){
    benches.push({wall:'Entrance',wing,tier,label,a:[start,y],b:[end,y],front,count:2});
  }
}
export const greenhouseBenches=benches;
export const greenhousePlaces=benches.flatMap(({wall,wing,tier,label,a,b,front=0,count})=>
  Array.from({length:count},(_,i)=>{
    const t=(i+.5)/count, x=Math.round(a[0]+(b[0]-a[0])*t),baseY=Math.round(a[1]+(b[1]-a[1])*t);
    return {key:wall.toLowerCase()+(wing?'-'+wing:'')+'-'+tier+'-'+i,name:label+' '+wall.toLowerCase()+' bench'+(wing?', '+wing:'')+', spot '+(i+1),
      x:x/400,y:baseY/320,baseY,size:wall==='Entrance'?1.05+tier*.05:wall==='Back'?.74:.75+t*.25,layer:'bench',front};
  })
);

// Actor indices stay in placement order. Paint distant pots first.
export const greenhousePaintOrder=greenhousePlaces.map((_,i)=>i)
  .sort((a,b)=>greenhousePlaces[a].baseY-greenhousePlaces[b].baseY);
