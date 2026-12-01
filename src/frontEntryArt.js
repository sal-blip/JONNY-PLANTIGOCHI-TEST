export const frontEntryWidth=248;
const corner=121,eye=119;
const hinge=24,outer=72,head=57,sill=209;

function wallPoint(u,y,depth=0){
  const scale=1/(1-(u+depth*.62)/235);
  return [corner+(depth*.87-u)*scale,eye+(y-eye)*scale];
}

function panel(p,point,left,top,right,bottom,color){
  p([...point(left,top),...point(right,top),...point(right,bottom),...point(left,bottom)],color);
}

export const frontDoorTarget={left:8,right:141,top:27,bottom:249};

export function paintEntryWall(ctx,{r,l,p,o},light){
  const board=(...s)=>panel(p,wallPoint,...s);
  board(0,21,95,215,'#d2bea0');
  board(0,21,95,31,'#9b7657');board(0,21,95,23,'#dfb986');board(0,28,95,31,'#bfa17a');
  board(0,168,95,211,'#9ca18c');board(0,168,95,171,'#837f67');
  for(const seam of [5,19,77,88])board(seam,174,seam+1,208,'#8a9181');
  board(0,208,95,215,'#7f684d');board(0,208,95,210,'#b09973');
  board(0,31,1.3,208,'#ae9b7d');
  l(corner,32,corner,206,'#d5c29e');

  // A narrow console sits against the rear wall with an open space beneath it.
  ctx.save();ctx.translate(7,0);
  o(181,216,37,4,'#a47c58');
  p([156,151,162,151,159,211,154,213],'#694c39');
  p([206,149,211,150,213,211,207,212],'#694c39');
  r(159,153,2,55,'#a57953');r(208,153,2,55,'#9d704d');
  r(162,186,44,3,'#855d42');r(162,187,43,1,'#bd8e62');
  p([148,146,157,141,206,141,218,147,212,150,150,150],'#d9ab77');
  r(147,147,72,7,'#805a40');r(148,147,70,2,'#bf8c5d');
  p([152,154,214,154,208,161,158,161],'#a87852');
  l(161,156,204,156,'#bc8a5c');r(181,157,5,2,'#6d5241');
  ctx.restore();

  // The paper ceiling shade keeps a warm highlight at night.
  ctx.save();ctx.translate(18,0);
  const glow=ctx.createRadialGradient(156,50,4,156,50,41);
  glow.addColorStop(0,'rgba(255,219,149,'+(.18+(1-light.day)*.27)+')');
  glow.addColorStop(1,'rgba(255,219,149,0)');
  ctx.fillStyle=glow;ctx.fillRect(115,9,82,82);
  r(151,22,11,4,'#886746');r(155,26,2,12,'#695441');
  p([152,36,160,36,163,39,171,46,170,50,166,53,145,53,141,50,142,46,149,39],'#886746');
  p([152,38,160,38,169,47,164,51,147,51,143,47],'rgb(238,209,148)');
  l(154,39,149,49,'rgb(201,151,91)');l(159,39,163,49,'rgb(201,151,91)');
  r(144,47,24,2,'rgb(252,231,179)');r(150,52,12,2,'#a1764c');
  ctx.restore();
}

export function paintOakDoor(ctx,{r,l,p},opening,woods){
  const board=(...s)=>panel(p,wallPoint,...s);
  board(hinge-3,head-5,outer+3,sill+4,'#6a4d39');
  board(hinge-2,head-5,outer+2,head-3,'#caa477');
  board(hinge-2.5,head-2,hinge-1,sill+1,'#ad815a');
  board(outer+1,head-2,outer+2,sill+1,'#ac7d52');
  const aperture=[wallPoint(hinge,head),wallPoint(outer,head),wallPoint(outer,sill),wallPoint(hinge,sill)];
  if(opening>0){
    ctx.save();
    ctx.beginPath();ctx.moveTo(...aperture[0]);for(const point of aperture.slice(1))ctx.lineTo(...point);
    ctx.closePath();ctx.clip();
    ctx.imageSmoothingEnabled=false;
    if(woods)ctx.drawImage(woods,0,63,220,158,6,21,107,209);
    p([6,180,24,180,41,185,53,182,72,180,108,183,109,249,6,250],'#879c6c');
    p([51,179,61,180,56,187,61,194,78,204,92,249,15,250,25,212,42,198,47,191,45,185],'#b9ac8a');
    for(const [x,y] of [[19,188],[24,199],[32,187],[78,186],[83,193],[92,204],[27,207],[8,195]]){
      l(x,y+3,x+2,y,'#63805a');l(x+2,y+3,x+4,y+2,'#b1b17b');
    }
    p([11,224,106,215,106,245,11,251],'#8c7861');
    p([11,224,106,215,106,223,11,236],'#c2a985');
    l(12,225,104,217,'#ddc4a0',2);l(14,237,104,225,'#987c61');
    for(const x of [29,56,83])l(x,225,x+3,236,'#a48c6d');
    ctx.restore();
  }
  board(hinge-2,sill,outer+2,sill+4,'#b7966e');
  board(hinge-2,sill+2,outer+2,sill+3,'#795c43');

  const angle=opening*1.67;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const face=(u,y)=>{
    const d=u-hinge;
    return wallPoint(hinge+d*cos,y,d*sin);
  };
  const plank=(...s)=>panel(p,face,...s);
  const line=(a,b,c,d,color,n)=>l(...face(a,b),...face(c,d),color,n);
  plank(hinge,head,outer,sill,'#5e402c');
  plank(hinge+1,head+2,outer-1,sill-2,'#b18153');
  plank(hinge+2,head+4,outer-2,sill-4,'#a87649');
  for(let x=hinge+5;x<outer-2;x+=5){
    line(x,head+5,x+.4,sill-7,'#966440');
    line(x+1,head+8+(x%7),x+1,head+30+(x%18),'#bd8a5b');
    line(x+1.5,160+(x%9),x+1.3,193+(x%11),'#be8d5b');
  }
  plank(hinge+4,120,outer-4,157,'#845637');
  plank(hinge+6,122,outer-6,155,'#b88755');
  plank(hinge+7,125,outer-7,152,'#a5754a');
  line(hinge+6,154,outer-6,154,'#d7a774');
  plank(hinge+4,163,outer-4,202,'#855837');
  plank(hinge+6,166,outer-6,200,'#b98855');
  plank(hinge+8,169,outer-8,197,'#a6764b');

  // Leaded leaf-shaped glass, with highlights across its three panes.
  const glass=(points,color)=>p(points.flatMap(([u,y])=>face(u,y)),color);
  glass([[33,110],[33,96],[39,83],[52,71],[62,68],[62,84],[58,98],[47,109],[38,112]],'#614733');
  glass([[35,108],[35,97],[40,85],[51,75],[60,71],[60,84],[56,96],[46,107],[39,109]],'#d9ba78');
  glass([[37,106],[37,98],[42,87],[52,77],[58,74],[58,84],[54,95],[45,105]],'#609485');
  glass([[38,102],[42,88],[52,78],[57,76],[50,91]],'#a9cdb0');
  glass([[44,103],[51,94],[57,87],[53,96],[46,103]],'#8fb4a8');
  line(37,108,54,82,'#496f5c');line(44,99,43,92,'#587f65');line(49,93,55,94,'#586e5c');

  // Set the mail flap in the lower rail where it can take a letter later.
  plank(36,177,60,188,'#715339');
  plank(37,178,59,186,'#c39458');
  plank(39,180,57,184,'#513b2c');
  line(37,179,59,179,'#f0cb84');
  line(38,185,58,185,'#8f6f40');
  plank(outer-6,133,outer-2,148,'#62472d');
  plank(outer-5,135,outer-3,146,'#bd9758');
  line(outer-6,140,outer-10,140,'#e2ba70',2);
  for(const y of [81,183])plank(hinge-.6,y,hinge+2,y+6,'#947248');
}
