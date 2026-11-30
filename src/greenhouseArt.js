import {greenhouseBenches,projectGreenhouse} from './greenhouseLayout.js';

export function drawShoji(ctx,{r,l,p,o},opening){
  // The easel overlaps the far jamb. The paper light and recessed pull stay visible on its right.
  const x=745,y=52;
  r(x-3,y-3,46,165,'#6a5041');r(x-3,y-4,46,3,'#bc936b');
  r(x,y,39,155,'#9fbbac');
  r(x,y+86,39,69,'#8ba087');
  for(const [dx,h] of [[6,64],[19,72],[31,55]]){
    r(x+dx,y+h,2,122-h,'#6b7965');o(x+dx,y+h,6,12,'#78967d');
  }
  r(x,y+121,39,34,'#a49d84');
  ctx.save();ctx.beginPath();ctx.rect(x,y,39,155);ctx.clip();
  ctx.translate(Math.round(opening*35),0);
  r(x,y,39,154,'#a47b54');r(x+2,y+3,35,149,'#efe2b8');
  for(let col=0;col<3;col++)for(let row=0;row<7;row++){
    const xx=x+3+11*col,yy=y+4+row*17;
    r(xx,yy,10,16,(col+row)%3===0?'#f3e9cc':'#e6debf');
    l(xx,yy,xx+9,yy,'#d9d2b4');l(xx,yy+16,xx+10,yy+16,'#a17d5c');
  }
  for(const xx of [x+2,x+13,x+24,x+35])r(xx,y+3,2,123,'#987454');
  r(x+1,y+125,37,26,'#9f7857');r(x+4,y+128,31,18,'#bd9973');
  for(let j=0;j<4;j++)r(x+5+j*8,y+129,1,16,'#aa815d');
  r(x+32,y+84,4,14,'#654f42');r(x+33,y+85,2,11,'#463f37');
  // A leaf on the brass finger plate marks the passage to the growing house.
  r(x+23,y+67,12,11,'#b39560');r(x+24,y+68,10,9,'#e3cf96');
  p([x+25,y+75,x+27,y+70,x+33,y+69,x+31,y+74], '#607653');
  ctx.restore();
  r(x-3,y+155,46,4,'#d6b387');r(x-2,y+157,45,1,'#846748');
}

function bench({r,l,p},b){
  const [x,y]=b.a,[u,v]=b.b,half=b.halfWidth;
  for(const t of [.09,.50,.92]){
    const fx=Math.round(x+(u-x)*t),fy=Math.round(y+(v-y)*t);
    r(fx,fy+2,3,13,'#4b5650');l(fx+1,fy+11,fx+8,fy+4,'#697566');
    r(fx,fy+3,1,9,'#8e9680');
  }
  p([x,y-half,u,v-half,u,v+half,x,y+half],'#b39465');
  l(x,y-half,u,v-half,'#e2cda0');for(let z=-half+4;z<half;z+=4)l(x,y+z,u,v+z,'#987749');
  l(x,y+half,u,v+half,'#785f43',3);l(x,y+half,u,v+half,'#c3a478');
  for(let i=0;i<7;i++){const t=(i+.5)/7;r(x+(u-x)*t,y+(v-y)*t+half+1,1,1,'#6d604c');}
}

// A tread is one U-shaped surface. Intersect each receding side board with
// the matching horizontal back board, so even its grain turns both corners.
function wrapBench({r,l,p},back,left){
  const backHalf=back.halfWidth,sideHalf=left.halfWidth;
  const height=left.a[1];
  function wrap(fraction){
    const x=left.a[0]-sideHalf+2*sideHalf*fraction;
    const rearY=back.a[1]-backHalf+2*backHalf*fraction;
    const cornerDepth=(rearY-122)/(height-122);
    const tip=projectGreenhouse([x,height],left.near);
    const corner=projectGreenhouse([x,height],cornerDepth);
    return [tip,corner,[400-corner[0],corner[1]],[400-tip[0],tip[1]]];
  }
  function rail(points,color){
    for(let i=1;i<points.length;i++)l(...points[i-1],...points[i],color);
  }
  function fascia(a,b,color){
    p([...a,...b,b[0],b[1]+3,a[0],a[1]+3],color);
  }
  const outside=wrap(0),inside=wrap(1);
  for(const x of [108,164,236,292]){
    const y=inside[1][1];
    r(x,y+2,3,12,'#4b5650');l(x+1,y+10,x+7,y+4,'#697566');
  }
  for(const depth of [1.32,1.53]){
    const wall=projectGreenhouse([left.a[0]-sideHalf,height],depth);
    const rim=projectGreenhouse([left.a[0]+sideHalf,height],depth);
    for(const mirror of [false,true]){
      const x=mirror?400-wall[0]:wall[0],tip=mirror?400-rim[0]:rim[0];
      l(x,wall[1]+1,x,wall[1]+11,'#53655a',2);
      l(x,wall[1]+11,tip,rim[1]+2,'#6e8070',2);
    }
  }
  p([...outside.flat(),...inside.slice().reverse().flat()],'#c7ab7b');
  for(let i=1;i<inside.length;i++)fascia(inside[i-1],inside[i],'#866846');
  fascia(outside[0],inside[0],'#99754e');fascia(inside[3],outside[3],'#99754e');
  rail(outside,'#e3c99d');rail(inside,'#e3c99d');
  const boards=Math.round(2*backHalf/4);
  for(let i=1;i<boards;i++)rail(wrap(i/boards),'#a78a60');
}

export function drawGlasshouse(b,above,below,paintView){
  const {r,p,l,o}=b,top=-above,bottom=320+below;
  paintView();
  const steel='#50665e',light='#bdc8ae',edge='#7a9080';
  function beam(x,y,u,v,n=3){
    l(x+1,y+1,u+1,v+1,steel,n);l(x,y,u,v,edge,n-1);l(x,y,u,v,light);
  }
  // Overhead panes foreshorten into the rectangular rear wall. These rafters
  // continue up to the top edge even in a tall portrait viewport.
  const ridgeY=14,vanish=122;
  // Every rafter and glazing bar shares the same vanishing point. The gables
  // widen towards the viewer, so the roof pitch also reads on a wide screen.
  function project(x,y,f){return projectGreenhouse([x,y],f);}
  const near=Math.max(2,(vanish-top+3)/(vanish-64));
  for(const [x,y] of [[76,64],[138,39],[200,ridgeY],[262,39],[324,64]]){
    beam(x,y,...project(x,y,near),3);
  }
  p([200,ridgeY,...project(200,ridgeY,near),...project(324,64,near),324,64],'rgba(67,109,103,.09)');
  for(let f=1;f<near*1.8;f*=1.47){
    const crown=project(200,ridgeY,f);
    beam(...project(76,64,f),...crown,3);beam(...crown,...project(324,64,f),3);
    for(const [x,y] of [[92,58],[223,24]]){
      const a=project(x,y,f),b=project(x+9,y-4,f*1.2);
      l(...a,...b,'rgba(255,255,228,.32)');l(a[0]+4,a[1],b[0]+4,b[1],'rgba(255,255,228,.18)');
    }
  }
  beam(76,64,324,64,4);
  for(const x of [138,200,262])beam(x,64,x,ridgeY+Math.abs(x-200)*.40,2);
  for(const side of [0,1]){
    const at=x=>side?400-x:x;
    for(const [height,weight] of [[64,4],[108,2]]){
      beam(...project(at(76),height,1.62),at(76),height,weight);
    }
    for(const depth of [1,1.26,1.48]){
      beam(...project(at(76),64,depth),...project(at(76),151,depth),3);
    }
    for(const [x,y] of [[12,74],[54,90],[66,78]]){
      l(at(x),y,at(x+4),y-11,'rgba(244,253,225,.29)');
    }
  }
  for(const x of [76,125,175,225,275,324])beam(x,66,x,154,3);
  beam(76,108,324,108,2);
  for(const x of [99,155,258,301]){
    l(x,83,x+6,72,'rgba(255,255,236,.46)');l(x+3,87,x+9,76,'rgba(255,255,236,.30)');
  }
  // Cast concrete skirt and aggregate floor, with expansion joints in perspective.
  r(0,152,400,bottom-150,'#aea994');
  for(let x=-760;x<=1180;x+=98){
    l(200+(x-200)*.13,216,x,bottom,'#969482');
  }
  let line=225,gap=13;
  while(line<bottom){l(0,line,400,line,'#989785');l(0,line+1,400,line+1,'#bcb8a2');line+=gap;gap*=1.3;}
  for(let i=0;i<Math.ceil(bottom*1.6);i++){
    const x=(i*97+i*i*3)%400,y=217+(i*53+i*i*7)%Math.max(1,bottom-216);
    r(x,y,1+i%3,1,i%4?'#a5a28e':'#bdb9a3');
  }

  // Cool cast shadows from the nearer roof bays on the warm aggregate.
  p([0,238,47,214,57,214,0,247],'rgba(60,79,68,.12)');
  p([0,309,112,215,117,215,0,319],'rgba(60,79,68,.10)');
  p([400,312,312,216,315,216,400,304],'rgba(60,79,68,.09)');
  const sill=bottom-19;
  r(0,sill,400,5,'#8c9484');r(0,sill,400,1,'#c5c8ad');r(0,sill+3,400,1,'#69796b');
  r(76,152,249,64,'#adb2a0');
  for(const side of [0,1]){
    const at=x=>side?400-x:x;
    const cap=project(at(76),151,1.62),foot=project(at(76),215,1.62);
    p([...cap,at(76),151,at(76),215,...foot],side?'#a5aa97':'#959e8f');
    beam(...cap,at(76),151,4);
    l(...foot,at(76),215,'#788375',3);
    for(const depth of [1.2,1.48])l(...project(at(76),151,depth),...project(at(76),215,depth),'#859081');

  }
  beam(76,151,324,151,4);
  for(const x of [115,196,276])l(x,155,x,214,'#97a18f');
  for(const x of [78,121,198,280,318])for(const y of [160,202])o(x,y,1,1,'#899382');
  l(76,214,324,214,'#879080',3);
  // Fixed hose main follows all three visible walls and feeds the central tap.
  for(const [x,y,u,v] of [[...project(76,164,1.62),76,164],[76,164,324,164],[324,164,...project(324,164,1.62)]]){
    l(x,y+2,u,v+2,'#68796b',3);l(x,y,u,v,'#84957b',3);l(x,y,u,v,'#bcc3a2');
  }
  for(const x of [77,109,159,239,289,324]){r(x,162,3,6,'#56685c');r(x+1,162,1,6,'#a6af96');}
  for(const back of greenhouseBenches.filter(shelf=>shelf.wall==='Back')){
    const left=greenhouseBenches.find(shelf=>shelf.wall==='Left' && shelf.tier===back.tier);
    wrapBench(b,back,left);
  }
  // The perimeter main feeds a tap on the apron of the lowest bench. The
  // hose hangs into the aisle, leaving every shelf continuous behind it.
  const lower=greenhouseBenches.find(shelf=>shelf.wall==='Back' && shelf.tier===2);
  const tapY=lower.a[1]+lower.halfWidth+1;
  r(194,tapY-1,10,5,'#766e54');r(196,tapY,10,2,'#d2b077');
  r(203,tapY+1,4,5,'#967b50');r(196,tapY-5,2,5,'#987a52');
  o(197,tapY-5,5,2,'#af684c');r(196,tapY-6,2,2,'#e7b083');
  const hose=[[205,4],[206,12],[212,18],[210,22],[199,25],[184,25],[177,22],[182,19],
    [199,17],[214,19],[218,23],[214,27],[195,30],[181,29]];
  for(let i=1;i<hose.length;i++){
    const [x,y]=hose[i-1],[u,v]=hose[i];
    l(x,tapY+y+1,u,tapY+v+1,'#495d4e',3);l(x,tapY+y,u,tapY+v,'#76896a',2);
  }
  r(178,tapY+28,6,3,'#a38858');
  // Slotted drain at the center of the aisle.
  p([192,251,208,251,211,256,189,256],'#858679');
  for(let i=0;i<5;i++)l(193+i*3,252,192+i*3,254,'#525e55');
  // The near wall is cut away at the open entry. Its solid ends and cedar
  // shelves frame the path and remain reachable above the garden controls.
  const cap=274+below*.43-11,foot=312+below*.54+10;
  for(const left of [0,268]){
    r(left,cap,132,foot-cap,'#a3ab99');
    r(left,cap,132,3,'#c1c6b0');
    r(left,foot-3,132,3,'#7c8778');
    r(left===0?130:left,cap,2,foot-cap,'#838e7d');
    for(let i=0;i<115;i++){
      const x=left+(i*31+i*i*3)%130,y=cap+4+(i*11+i*i*2)%(Math.floor(foot-cap)-9);
      r(x,y,i%3===0?2:1,1,i%4?'#99a28f':'#b8beaa');
    }
    for(const x of [left+11,left+69,left+120]){l(x,cap+3,x,foot-4,'#939d89');r(x+3,cap+5,2,2,'#87927e');}
  }
  for(const shelf of greenhouseBenches.filter(s=>s.wall==='Entrance')){
    const y=shelf.a[1]+below*shelf.front;
    bench(b,{...shelf,a:[shelf.a[0],y],b:[shelf.b[0],y]});
  }
}
