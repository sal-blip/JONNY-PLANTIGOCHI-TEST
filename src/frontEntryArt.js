export const frontEntryWidth=248;
export const entryArtScale=2;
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

function hangingLandscape({r,p,l,o}){
  // A matted woodcut of the path outside, hung on two cords above the console.
  l(185,72,198,65,'#8d785d',.5);l(198,65,212,72,'#8d785d',.5);
  o(198,65,1,1,'#8c704e');
  r(173,73,53,39,'rgba(58,45,35,.13)');r(172,72,52,38,'rgba(58,45,35,.20)');
  r(170,70,53,39,'#594b41');r(171,71,51,37,'#a67e55');
  l(171,71,221,71,'#d9b587');l(171,71,171,107,'#cdab81',.5);
  r(173,73,47,33,'#705b48');r(174,74,45,31,'#eee2bd');
  r(177,77,39,25,'#adc6b4');
  o(205,83,3.5,3.5,'#eab176');
  p([177,94,186,88,189,89,196,84,201,88,208,85,216,90,216,102,177,102],'#90a79b');
  p([177,98,187,94,192,94,202,90,206,91,216,87,216,102,177,102],'#648a82');
  p([177,95,184,95,190,97,198,98,206,96,216,98,216,102,177,102],'#d3c49a');
  l(196,100,204,99,'#eee0b4',.5);
  for(const [x,y,h] of [[181,79,18],[185,85,13],[212,88,10]]){
    l(x,y+3,x,y+h,'#45594f');
    for(const fraction of [.34,.56,.79]){
      const v=y+h*fraction,w=h*fraction*.26;
      p([x,v-4,x+w,v+1,x+.5,v,x-w,v+2],'#4d6d5f');
    }
  }
  r(212,103,2,1,'#b17d65');
}

function entryDesk({r,p,l,o}){
  // A narrow writing desk viewed from the front right. Rear feet land on the
  // higher floor line, directly beneath the back corners of the slab.
  p([153,218,221,216,232,219,216,226,144,225,141,223],'rgba(60,44,38,.12)');
  p([154,219,220,217,225,219,213,223,147,224],'rgba(59,43,36,.14)');
  for(const [x,y] of [[157,217],[225,217],[147,225],[215,225]]){
    o(x,y,3.5,1,'rgba(49,37,31,.27)');
  }
  function leg(x,foot,back){
    const top=back?149:156;
    p([x-3.5,top,x+3.5,top,x+2,foot-1,x+.5,foot,x-2,foot],'#664d3c');
    p([x-2.5,top+1,x+1,top+1,x+.5,foot-1,x-1,foot-1],back?'#8b694b':'#b28256');
    l(x-2,top+6,x-1,foot-4,back?'#987656':'#cf9f6d',.5);
    r(x-2,foot-3,4,1,'#806147');
  }
  leg(157,217,true);leg(225,217,true);
  // Open slatted shelf. Its end rails run in the same direction as the slab.
  p([146,204,215,204,225,198,157,198],'#755540');
  for(let n=0;n<10;n++){
    const x=148+n*6.8;
    p([x,203,x+4.5,203,x+14,198.5,x+9.5,198.5],'#b08a61');
    l(x,203,x+9.5,198.5,'#d0aa7c',.5);
  }
  r(145,204,71,2.5,'#896346');l(216,204,225,198,'#78543e',2);
  leg(147,225,false);leg(215,225,false);
  // Side apron and two inset drawers with drop pulls.
  p([216,154,228,146,228,161,216,170],'#76543e');
  p([218,156,226,151,226,159,218,164],'#916748');
  r(144,154,73,16,'#70523e');r(146,156,69,12,'#ac7e54');
  for(const x of [147,181]){
    r(x,157,32,10,'#805d43');r(x+1,158,30,8,'#bf9164');
    l(x+2,158,x+29,158,'#d8ad7c',.5);l(x+3,165,x+28,165,'#a37953',.5);
    o(x+16,161.5,2.5,1.5,'#826747');l(x+14,161,x+14.5,163,'#e1bd78');l(x+15,163,x+17,163,'#d1a45c');r(x+18,161,1,2,'#8d744d');
  }
  p([141,151,153,142,229,142,231,144,218,154,142,154],'#d0a071');
  p([141,151,218,151,231,142.5,231,147,218,156,141,156],'#77533d');
  p([141,151,218,151,218,154,141,154],'#bd8d5f');
  p([142,150.5,153,142,230,142,218,151.5],'#dcaf7b');
  l(143,151,217,151,'#f0c894');
  l(219,151,230,143,'#c99f71',.5);
  for(const [x,y,w] of [[155,144,19],[181,146,25],[163,149,11],[203,144,12]]){
    l(x,y,x+w*.6,y,'#c99a6b',.5);l(x+w*.6,y,x+w,y-.5,'#c99a6b',.5);
  }
}

function deskLamp(ctx,{r,p,l,o},day){
  // Celadon glass and an aged brass base, resting on the left of the desktop.
  const dusk=1-day;
  if(dusk>.01){
    const halo=ctx.createRadialGradient(158,127,2,158,127,25);
    halo.addColorStop(0,'rgba(255,208,128,'+(.26*dusk)+')');halo.addColorStop(1,'rgba(255,208,128,0)');
    ctx.fillStyle=halo;ctx.fillRect(133,102,50,50);
    p([151,129,165,129,179,146,168,149,144,149,149,144],'rgba(251,208,132,'+(.055*dusk)+')');
    o(159,146,10,1.5,'rgba(245,203,122,'+(.22*dusk)+')');
  }
  o(161,147,8,1.5,'rgba(69,44,32,.19)');
  o(158,146.5,6,1.75,'#635543');o(158,145.5,5.5,1.5,'#b1925e');
  o(157.5,145,4.5,1,'#d2b37b');
  p([155,145,156.5,142,157,133,156,131,157,130,160,130,160,133,159,142,161,145],'#897149');
  l(157.5,134,157.5,142,'#e2c388',.5);
  l(160,134,165,131,'#98784f');l(165,131,165,126,'#9e865c');
  l(163,130,163,136,'#a98b53',.5);o(163,137,.8,1,'#c69b5e');
  p([146,126,148,121,152,118.5,164,118.5,168,121,170,126,168,129,148,129],'#485e50');
  p([147,126,149,122,153,120,164,120,167,122,169,126],'#739f81');
  p([149,125,151,122,154,120.5,161,120.5,163,122,154,122,151,125],'#b8d1ae');
  p([149,127,167,127,165,129,151,129],day>.55?'#dbcfa5':'rgb(250,215,150)');
  l(148,126,168,126,'#5b8066',.5);
  if(dusk>.01){
    p([147,125.5,150,121.5,153,120,164,120,167,122,169,125.5],'rgba(154,218,138,'+(.42*dusk)+')');
    l(149,127,166,127,'rgba(255,220,154,'+(.8*dusk)+')',.75);
    l(156.5,135,156.5,142,'rgba(255,220,154,'+(.46*dusk)+')',.5);
  }
}

export function paintEntryWall(ctx,{r,l,p,o},light){
  const board=(...s)=>panel(p,wallPoint,...s);
  board(0,21,95,215,'#d2bea0');
  board(0,21,95,31,'#9b7657');board(0,21,95,23,'#dfb986');board(0,28,95,31,'#bfa17a');
  board(0,168,95,211,'#9ca18c');board(0,168,95,171,'#837f67');
  for(const seam of [5,19,77,88])board(seam,174,seam+1,208,'#8a9181');
  board(0,208,95,215,'#7f684d');board(0,208,95,210,'#b09973');
  board(0,31,1.3,208,'#ae9b7d');
  l(corner,32,corner,206,'#d5c29e');

  const brush={r,l,p,o};
  hangingLandscape(brush);
  entryDesk(brush);
  deskLamp(ctx,brush,light.day);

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
  board(hinge-5,head-3,outer+1,sill+3,'rgba(58,42,33,.13)');
  board(hinge-3,head-5,outer+3,sill+4,'#6a4d39');
  board(hinge-2,head-5,outer+2,head-3,'#caa477');
  board(hinge-2.5,head-2,hinge-1,sill+1,'#ad815a');
  board(outer+1,head-2,outer+2,sill+1,'#ac7d52');
  board(hinge-2,head-3,outer+2,head-1,'#986e4d');
  board(outer+2,head-4,outer+2.7,sill+1,'#dbb888');
  board(hinge-1,head-1,hinge,sill,'#73543d');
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
  if(opening>.01){
    const heel=face(outer,sill);
    // The leaf casts onto the floor from its actual lower edge as it swings.
    const jamb=face(hinge,sill);
    p([...jamb,...heel,heel[0]+4*opening,heel[1]+3*opening,
      jamb[0]+2*opening,jamb[1]+2*opening],'rgba(53,40,32,.19)');
  }
  plank(hinge,head,outer,sill,'#5e402c');
  plank(hinge+1,head+2,outer-1,sill-2,'#b18153');
  plank(hinge+2,head+4,outer-2,sill-4,'#a87649');
  // Quarter-sawn oak: tapered grain ribbons, raised rails and an inset field.
  const veneer=(points,color)=>p(points.flatMap(([u,y])=>face(u,y)),color);
  for(let i=0;i<9;i++){
    const x=hinge+3+i*5, y=head+5+(i*17)%11;
    veneer([[x,y],[x+.5,y+7],[x+.1,y+24],[x+.9,y+36],[x+.5,y+51],[x-.35,y+26]],'#986a46');
    line(x-1,y+11,x-.8,y+24,'#c39261',.5);
  }
  function raisedPanel(top,bottom){
    const a=hinge+5,b=outer-5;
    plank(a,top,b,bottom,'#765239');
    plank(a+1,top+1.5,b-1,bottom-1,'#cb9d69');
    plank(a+2,top+2.5,b-2,bottom-2,'#976841');
    plank(a+3.6,top+4.5,b-3.6,bottom-4,'#ad7d50');
    veneer([[a+3.6,top+4.5],[b-3.6,top+4.5],[b-5,top+6],[a+5,top+6]],'#c59663');
    for(const inset of [6.5,13,22]){
      const x=a+inset;
      if(x+1>=b-4)continue;
      const y=top+6+(inset%4);
      veneer([[x,y],[x+1,y+5],[x+.8,bottom-7],[x+.2,bottom-5],[x+.4,y+8]],'#a3734b');
    }
    const center=(a+b)/2+4, base=(top+bottom)/2;
    for(const [span,dy,color] of [[3,0,'#986b48'],[1.7,.5,'#bc8a58']]){
      veneer([[center-span,base-8],[center-.6,base-2],[center+.5,base+1],
        [center-span+.5,base+10],[center+.9,base+4+dy],[center+1.5,base],[center,base-3]],color);
    }
    line(a+1,bottom-1,b-1,bottom-1,'#d7aa77',.5);
  }
  raisedPanel(119,158);raisedPanel(163,202);

  // Leaded leaf-shaped glass, with highlights across its three panes.
  const glass=(points,color)=>p(points.flatMap(([u,y])=>face(u,y)),color);
  glass([[33,110],[33,96],[39,83],[52,71],[62,68],[62,84],[58,98],[47,109],[38,112]],'#614733');
  glass([[35,108],[35,97],[40,85],[51,75],[60,71],[60,84],[56,96],[46,107],[39,109]],'#d9ba78');
  glass([[37,106],[37,98],[42,87],[52,77],[58,74],[58,84],[54,95],[45,105]],'#609485');
  glass([[38,102],[42,88],[52,78],[57,76],[50,91]],'#a9cdb0');
  glass([[44,103],[51,94],[57,87],[53,96],[46,103]],'#8fb4a8');
  line(37,108,54,82,'#496f5c');line(44,99,43,92,'#587f65');line(49,93,55,94,'#586e5c');

  veneer([[37,102],[39,93],[46,82],[48,81],[43,89]],'#c5dbc0');
  veneer([[47,102],[52,96],[56,93],[53,99]],'#acce9d');
  line(39.5,103,39.5,97,'#759782',.5);line(41,102,46.5,101,'#6b8c79',.5);
  line(53,86,57,82,'#719a81',.5);
  line(37.5,97,41,89,'#d5e5c6',.5);line(52,81,55,78,'#f2e9bb',.5);
  line(47,95,46,89,'#70917c',.6);line(48,94,54,90,'#70917c',.6);
  // Set the mail flap in the lower rail where it can take a letter later.
  plank(36,177,60,188,'#715339');
  plank(37,178,59,186,'#c39458');
  plank(39,180,57,184,'#513b2c');
  line(37,179,59,179,'#f0cb84');
  line(38,185,58,185,'#8f6f40');
  plank(39,181.5,57,184.3,'#a78048');line(39,181.5,57,181.5,'#ead09b',.6);
  for(const x of [37.7,58])for(const y of [179.2,184.8])plank(x,y,x+.65,y+.65,'#71563b');
  plank(outer-6,133,outer-2,148,'#62472d');
  plank(outer-5,135,outer-3,146,'#bd9758');
  line(outer-4,141,outer-9.5,141,'#70563a',2);
  line(outer-4,139.8,outer-9.5,139.8,'#dbb779',1.6);
  line(outer-5,139.6,outer-9.3,139.6,'#f2d59a',.5);
  plank(outer-4.8,143,outer-4,145,'#71583c');
  for(const y of [81,183])plank(hinge-.6,y,hinge+2,y+6,'#947248');
}
