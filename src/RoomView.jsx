import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeftRight,Droplet} from 'lucide-react';
import {drawRoom,placesFor,ROOM_WIDTH,ROOM_HEIGHT,CAT_SEAT,roomLight,roomCeilingHeight} from './roomArt.js';
import {decorPlaces,framePhotoBounds} from './roomShopArt.js';
import FramePhoto from './FramePhoto.jsx';
import {prepareRoomPhotos} from './framePhotoMedia.js';
import {catalog,canRepotAt,canSetPlant,canSetItem,lifeOf} from './gardenEconomy.js';
import {drawRoomDepth,drawStudioPassage,paintGreenhouseView} from './roomScenery.js';
import {hasTrailingFoliage} from './roomPlant.js';
import {gardenSoil} from './game.js';
import {keepsakeFor} from './roomKeepsakes.js';
import {GREENHOUSE,slotFor,speciesName,viewName} from './gardenLayout.js';
import {shojiTarget,studioPassageWidth} from './greenhouseArt.js';
import './roomTargets.css';

// Targets share the art's 400 × 320 coordinate system, including the extra
// floor depth in portrait. Split intersecting rectangles between their centers
// so a neighbor cannot cover another object as rooms fill up.
function targetBounds(targets){
  const bounds=targets.map(({x,y,w,h})=>({left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2}));
  targets.forEach((a,i)=>{
    for(let j=i+1;j<targets.length;j++){
      const b=targets[j],first=bounds[i],second=bounds[j];
      if(first.right<=second.left || second.right<=first.left || first.bottom<=second.top || second.bottom<=first.top)continue;
      const horizontal=Math.abs(a.x-b.x)/(a.w+b.w)>Math.abs(a.y-b.y)/(a.h+b.h);
      const [axis,size,start,end]=horizontal?['x','w','left','right']:['y','h','top','bottom'];
      const cut=(a[axis]*b[size]+b[axis]*a[size])/(a[size]+b[size]);
      const [near,far]=a[axis]<b[axis]?[first,second]:[second,first];
      near[end]=Math.min(near[end],cut);far[start]=Math.max(far[start],cut);
    }
  });
  return bounds;
}

function windowOffset(scroller,canvas,index,reduced){
  const width=canvas?.closest('.room-frame')?.clientWidth;
  if(!width || !scroller || reduced)return 0;
  const center=(scroller.scrollLeft+scroller.clientWidth/2)/width;
  return Math.round(Math.max(-8,Math.min(8,(center-index-.5)*12)));
}

export default function RoomView({stage,index,frameIndex=index,onDoor,onScreen,running,ambient=false,worldHeight,detailScale=1,crop,plants,hour,now,placing,busy,carry,hoverPlacement,dragging,selected,choose,cat,petCat,
  garden,shopItems=[],playingItemId=null,shopMove,inspectItem,openKeepsake,panelOpen=false,jarProgress=null,leafCount=0}) {
  const canvas=useRef(null),depth=useRef(null),foreground=useRef(null);
  // Changing canvas dimensions clears its pixels. Keep visible rooms at the
  // same resolution while another surface owns input or is sliding past.
  const region=onScreen && crop;
  const rasterScale=region?.scale || (onScreen?detailScale:1);
  const actorWidth=Math.round((region?.w || ROOM_WIDTH)*rasterScale);
  const actorHeight=Math.round((region?.h || worldHeight)*rasterScale);
  const actorStyle=region?{left:100*region.x/ROOM_WIDTH+'%',top:100*region.y/worldHeight+'%',
    width:100*region.w/ROOM_WIDTH+'%',height:100*region.h/worldHeight+'%'}:undefined;
  const above=roomCeilingHeight(worldHeight);
  const scene=useRef(null);
  const annex=useRef(null),woodland=useRef(null);
  useLayoutEffect(()=>{
    if(onScreen && annex.current)drawStudioPassage(annex.current,roomLight(hour),above);
  },[hour,above,worldHeight,onScreen]);
  function paintWoodland(time){
    if(!woodland.current)return;
    const ctx=woodland.current.getContext('2d'),{above,hour}=scene.current;
    ctx.save();ctx.translate(0,above);paintGreenhouseView(ctx,roomLight(hour),above,time);ctx.restore();
  }
  const [focused,setFocused]=useState(null);
  const spots=placesFor(index,worldHeight-above-ROOM_HEIGHT);
  const object=keepsakeFor(index);
  const blocked=busy || panelOpen || !onScreen || !running;
  // Inspection uses the vignette alone. Keep placement and keyboard cues for navigation.
  const active=running && onScreen && !panelOpen?(focused ?? selected ?? carry?.from ?? (cat?'cat':null)):null;
  const decor=decorPlaces(index).filter(spot=>!spot.shared);
  const [sharedPhotos,setSharedPhotos]=useState(null);
  useEffect(()=>{
    if(!onScreen || !shopItems.some(i=>i.photo)){
      setSharedPhotos(null);
      return;
    }
    let active=true;
    prepareRoomPhotos(shopItems,index,true).then(images=>{if(active)setSharedPhotos(images);});
    return ()=>{active=false;};
  },[shopItems,index,onScreen]);
  const photoFrames=[];
  for(const spot of decor){
    const item=shopItems.find(i=>i.slot===spot.slot);
    if(!item?.photo)continue;
    const bounds=framePhotoBounds(item.sku,spot.baseX,spot.baseY,spot.size,rasterScale);
    if(bounds)photoFrames.push({item,bounds});
  }
  const highlighted=active==='cat' || active===object?.id || decor.some(d=>d.slot===active) || shopItems.some(item=>item.id===active)
    ?active:spots.findIndex(spot=>slotFor(index,spot)===active);
  const lifted=running && dragging && carry?spots.findIndex(spot=>slotFor(index,spot)===carry.from):-1;
  const animate=onScreen && (running || ambient);
  const showDestinations=running && placing;
  scene.current={region,hour,plants,photos:sharedPhotos,shopItems,playingItemId,roomIndex:index,awake:Boolean(cat),highlighted,lifted,hoverPlacement,leavePot:carry?.repot,above,worldHeight,separatePlanes:true,placing:showDestinations,jarProgress,leafCount};
  const outsideOffset=useRef(0);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const paint=()=>{if(canvas.current && !document.hidden)drawRoom(canvas.current,{...scene.current,outsideOffset:outsideOffset.current,foregroundCanvas:foreground.current,time:performance.now(),reducedMotion:media.matches});};
    const scroller=stage?.current;
    let timer,frame;
    function scroll(){
      if(frame || media.matches)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const next=windowOffset(scroller,canvas.current,frameIndex,media.matches);
        if(next!==outsideOffset.current){outsideOffset.current=next;paint();}
      });
    }
    function refresh(event){
      clearInterval(timer);
      if(onScreen && !document.hidden){
        // Layout painted this commit. Resume and motion preference changes
        // also arrive between React commits and need their own fresh frame.
        if(event){
          outsideOffset.current=windowOffset(scroller,canvas.current,frameIndex,media.matches);
          if(depth.current)drawRoomDepth(depth.current,index,roomLight(scene.current.hour),scene.current.above);
          paint();
        }
        if(index===GREENHOUSE)paintWoodland(media.matches?0:performance.now());
        if(animate && !media.matches)timer=setInterval(()=>{
          if(index===GREENHOUSE)paintWoodland(performance.now());
          paint();
        },160);
      }
    }
    if(onScreen)scroller?.addEventListener('scroll',scroll,{passive:true});
    if(onScreen)window.addEventListener('pot-art-ready',paint);
    refresh();media.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
    return ()=>{window.removeEventListener('pot-art-ready',paint);cancelAnimationFrame(frame);scroller?.removeEventListener('scroll',scroll);clearInterval(timer);media.removeEventListener('change',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[onScreen,animate,index,frameIndex,stage,worldHeight,rasterScale]);
  useLayoutEffect(()=>{
    if(!onScreen || document.hidden || !canvas.current)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    outsideOffset.current=windowOffset(stage.current,canvas.current,frameIndex,reduced);
    drawRoom(canvas.current,{...scene.current,outsideOffset:outsideOffset.current,foregroundCanvas:foreground.current,time:performance.now(),reducedMotion:reduced});
  },[onScreen,stage,rasterScale,region,plants,hour,index,frameIndex,cat,highlighted,lifted,hoverPlacement,worldHeight,above,showDestinations,jarProgress,leafCount,shopItems,sharedPhotos,playingItemId]);
  useLayoutEffect(()=>{
    if(onScreen && !document.hidden && depth.current){
      drawRoomDepth(depth.current,index,roomLight(hour),above);
      if(index===GREENHOUSE)paintWoodland(matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now());
    }
  },[onScreen,worldHeight,above,hour,index]);
  const targets=[],waterDrops=[];
  const originalItems=shopMove?lifeOf(garden).items:[];
  function destination(slot,name){
    // A preview can put the moving item's artwork at this address. Describe
    // the destination using the saved occupant that would actually be moved.
    const occupant=(carry?.repot?shopItems:originalItems).find(item=>item.slot===slot);
    if(carry?.repot)return {label:'Repot in '+catalog[occupant.sku].name+' at '+name};
    if(!occupant || !['pot','frame','decor'].includes(catalog[shopMove.sku].kind))
      return {label:'Place at '+name};
    const swapping=shopMove.from!=null;
    return {exchange:true,label:(swapping?'Swap with ':'Replace ')+catalog[occupant.sku].name+' at '+name};
  }
  if(object && openKeepsake && !placing){
    targets.push({key:object.id,focus:object.id,x:object.hitX,y:object.hitY,w:object.hitWidth,h:object.hitHeight,
      label:'Open '+object.name,click:()=>openKeepsake(object.id,index),
      attrs:{'aria-haspopup':'dialog','data-keepsake':object.id,className:'room-cat-target room-keepsake-target'}});
  }
  if(!placing && index%2===0)targets.push({key:'cat',focus:'cat',x:CAT_SEAT.x,y:CAT_SEAT.y-11*CAT_SEAT.size,
    w:48,h:34,label:'Say hello to the cat',click:()=>petCat(index),attrs:{'data-audio':'cat','data-cat-room':index,className:'room-cat-target'}});

  for(const place of decor){
    const item=shopItems.find(i=>i.slot===place.slot);
    const open=shopMove && shopMove.from!==place.slot && canSetItem(garden,shopMove.sku,place.slot,shopMove.from);
    if(placing?!open:!item)continue;
    targets.push({key:place.slot,focus:place.slot,x:place.x*ROOM_WIDTH,y:place.y*ROOM_HEIGHT,
      w:open?39:Math.max(32,place.hitWidth),h:open?39:Math.max(32,place.hitHeight),open,
      ...(open?destination(place.slot,place.name):{label:catalog[item.sku].name+' · '+place.name}),
      click:()=>open?choose(place.slot):inspectItem(item,true),
      attrs:{'data-slot':place.slot,'data-item-id':open?undefined:item.id,'aria-haspopup':open?undefined:'dialog',className:'decor-target'}});
  }
  spots.forEach((spot,i)=>{
    const slot=slotFor(index,spot),plant=plants[i],item=shopItems.find(item=>item.slot===slot);
    const pot=item && catalog[item.sku]?.kind==='pot'?item:null;
    const x=spot.x*ROOM_WIDTH,y=spot.baseY,size=spot.size;
    const open=placing && (shopMove?slot!==shopMove.from && canSetItem(garden,shopMove.sku,slot,shopMove.from):carry?.repot?canRepotAt(garden,slot):canSetPlant(garden,slot));
    const isSource=placing && !shopMove && carry?.from===slot;
    if(placing && !open && !isSource)return;
    if(!placing && item && !pot){
      targets.push({key:'item/'+item.id,focus:item.id,x,y:y-14*size,w:40*size,h:34*size,
        label:catalog[item.sku].name+' · '+spot.name,click:()=>inspectItem(item,true),
        attrs:{'data-slot':slot,'data-item-id':item.id,'aria-haspopup':'dialog'}});
      return;
    }
    const plantName=plant && (plant.name || speciesName(plant));
    const needsWater=plant && !blocked && !placing && !garden.tutorial && gardenSoil(plant,now).due;
    const waterHint=needsWater?' · Needs water':'';
    if(needsWater){
      const offset=Math.min(23*size,32);
      waterDrops.push({id:plant.id,x:x+(x+offset>ROOM_WIDTH-7?-offset:offset),y:y-14*size});
    }
    if(!placing && pot){
      const potName=catalog[pot.sku].name;
      targets.push({key:'pot/'+pot.id,focus:pot.id,x:x-(plant?3:0),y:y-(plant?5:9)*size,w:Math.max(32,36*size),h:Math.max(32,30*size),
        label:potName+' · '+spot.name+(plant?' · Holds '+plantName+waterHint:''),click:()=>inspectItem(pot,true),
        attrs:{'data-item-id':pot.id,'data-pot-slot':slot,'aria-haspopup':'dialog'}});
    }
    if(!placing && !plant)return;
    const label=plant?plantName+(plant.source==='shop'?' · Shop plant':' · Gen '+plant.generation)+waterHint:'Empty';
    const split=Boolean(!placing && plant && pot);
    targets.push({key:'spot/'+slot,focus:slot,x:x+(split?3:0),y:open?y:y-(split?41:plant?26:11)*size,
      w:open?39:Math.max(34,46*size),h:open?39:split?Math.max(26,34*size):plant?Math.max(38,55*size):32,
      open,...(open?destination(slot,spot.name):{label:spot.name+' · '+label}),click:()=>choose(slot),
      attrs:{'data-frame-x':plant?x:undefined,'data-frame-top':plant?y-(pot?.sku==='bog-frog-pot'?78:62)*size:undefined,'data-frame-bottom':plant?y+(hasTrailingFoliage(plant.species)?40:4)*size:undefined,
        'data-slot':slot,'data-occupied':plant?'':undefined,'aria-haspopup':plant && !placing?'dialog':undefined,
        'aria-pressed':selected===slot || carry?.from===slot}});
  });
  const bounds=targetBounds(targets);
  return <div className="room-frame" data-room-index={index===GREENHOUSE?0:index} aria-hidden={!onScreen || undefined} inert={!onScreen?'':undefined}
    style={{left:'calc('+frameIndex+' * var(--room-width))'}}>
    {index===GREENHOUSE && <canvas className="room-depth" ref={woodland} width={ROOM_WIDTH} height={above+180}
      style={{height:(100*(above+180)/worldHeight)+'%'}} aria-hidden="true"/>}
    <canvas className="room-depth" ref={depth} width={ROOM_WIDTH} height={worldHeight} aria-hidden="true"/>
    <canvas className="room-actors" ref={canvas} style={actorStyle} width={actorWidth} height={actorHeight} role="img" aria-label={viewName(index)+(index===GREENHOUSE?' with glass walls, woodland views and three tiers of plant benches on every wall':index%2===0?' with a bookcase, a sunlit window and a cat on the sofa':' with an artist’s desk and space for your plants')}/>
    {photoFrames.map(({item,bounds})=><FramePhoto key={item.id} itemId={item.id} photo={item.photo} deferOriginal={typeof IntersectionObserver==='function'} allowOriginal={onScreen} night={1-roomLight(hour).day}
      style={{left:100*bounds.left/ROOM_WIDTH+'%',top:100*(above+bounds.top)/worldHeight+'%',
        width:100*bounds.width/ROOM_WIDTH+'%',height:100*bounds.height/worldHeight+'%'}}/>)}
    {photoFrames.length>0 && <canvas className="room-foreground" ref={foreground} style={actorStyle} width={actorWidth} height={actorHeight} aria-hidden="true"/>}
    <div className="room-interior" hidden={!running} style={{top:(100*above/worldHeight)+'%',height:(100*ROOM_HEIGHT/worldHeight)+'%'}}>
      {waterDrops.map(({id,x,y})=><div className="room-water-drop" key={id} data-water-plant={id}
        aria-hidden="true" style={{left:100*x/ROOM_WIDTH+'%',top:100*y/ROOM_HEIGHT+'%'}}>
        <Droplet size={11}/>
      </div>)}
      {targets.map(({key,focus,label,click,attrs,open,exchange,x,y},i)=>{
        const {left,right,top,bottom}=bounds[i];
        return <button {...attrs} key={key} type="button" className={'place-target scene-target '+(attrs.className || '')+(open?' open-destination':'')}
          data-scene-object="" data-destination={open?'':undefined} data-exchange={exchange?'':undefined} disabled={blocked} aria-label={label} title={label}
          style={{left:left/ROOM_WIDTH*100+'%',top:top/ROOM_HEIGHT*100+'%',width:(right-left)/ROOM_WIDTH*100+'%',height:(bottom-top)/ROOM_HEIGHT*100+'%',
            ...(open && {'--marker-x':(x-left)/(right-left)*100+'%','--marker-y':(y-top)/(bottom-top)*100+'%'})}}
          onFocus={e=>{if(e.currentTarget.matches(':focus-visible:not([data-pointer-navigation] *)'))setFocused(focus);}}
          onBlur={()=>setFocused(null)} onPointerDown={()=>setFocused(null)} onClick={click}>
          {open && <span className="placement-pulse" aria-hidden="true"/>}
          {exchange && <ArrowLeftRight className="room-exchange-mark" aria-hidden="true"/>}
        </button>;
      })}
      {cat && <div className="cat-affection" key={cat.number} style={{left:(CAT_SEAT.x/ROOM_WIDTH*100)+'%',top:((CAT_SEAT.y-23)/ROOM_HEIGHT*100)+'%'}}>
        <span className="sr-only" role="status">The cat purrs.</span>
        <i aria-hidden="true"/><i aria-hidden="true"/><i aria-hidden="true"/>
      </div>}
    </div>
    {index===1 && <div className="studio-passage" style={{width:100*studioPassageWidth/ROOM_WIDTH+'%'}}>
      <canvas ref={annex} width={studioPassageWidth} height={worldHeight} aria-hidden="true"/>
      {running && onDoor && <div className="room-interior" style={{top:100*above/worldHeight+'%',height:100*ROOM_HEIGHT/worldHeight+'%'}}>
        <button className="place-target scene-target" type="button" aria-label="Enter greenhouse" title="Enter greenhouse"
          data-greenhouse-door="" data-scene-object="" disabled={blocked} onClick={onDoor}
          style={{left:100*(shojiTarget.x-shojiTarget.w/2)/studioPassageWidth+'%',width:100*shojiTarget.w/studioPassageWidth+'%',
            top:100*(shojiTarget.y-shojiTarget.h/2)/ROOM_HEIGHT+'%',height:100*shojiTarget.h/ROOM_HEIGHT+'%'}}/>
      </div>}
    </div>}
    </div>;
}
