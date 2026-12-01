import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {entryArtScale,frontDoorTarget,frontEntryWidth,parcelBounds} from './frontEntryArt.js';
import {drawFrontDoor,drawFrontEntry} from './roomScenery.js';
import {ROOM_WIDTH,roomCeilingHeight,roomLight} from './roomArt.js';

export default function FrontEntry({worldHeight,hour,visible,active,open,toggle,hasParcel,pickUp}){
  const room=useRef(null),door=useRef(null);
  const progress=useRef(Number(open));
  const [parcel,setParcel]=useState(null);
  useEffect(()=>{
    if(!hasParcel)return;
    const image=new Image();
    image.onload=()=>setParcel(image);
    image.src='/art/deliveries/jonnyponics-air.png';
    return ()=>{image.onload=null;};
  },[hasParcel]);
  const above=roomCeilingHeight(worldHeight);
  useLayoutEffect(()=>{
    drawFrontEntry(room.current,roomLight(hour),above);
  },[hour,worldHeight,above]);
  useLayoutEffect(()=>{
    const light=roomLight(hour);
    const target=Number(open),from=progress.current;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    const paint=value=>{
      progress.current=value;
      drawFrontDoor(door.current,light,above,value,hasParcel?parcel:null);
    };
    if(reduced.matches || !visible || from===target){paint(target);return;}
    const started=performance.now(),duration=440*Math.abs(target-from);
    function swing(now){
      const t=Math.min(1,Math.max(0,(now-started)/duration));
      paint(reduced.matches?target:from+(target-from)*t*t*(3-2*t));
      if(t<1 && !reduced.matches)frame=requestAnimationFrame(swing);
    }
    paint(from);
    frame=requestAnimationFrame(swing);
    return ()=>cancelAnimationFrame(frame);
  },[open,hour,worldHeight,above,visible,hasParcel,parcel]);
  const {left,top,bottom}=frontDoorTarget;
  const right=open?frontDoorTarget.openRight:frontDoorTarget.right;
  return <div className="front-entry" role="group" aria-label="Front entryway"
    data-front-entry="" inert={!active?'':undefined} aria-hidden={!active || undefined}
    style={{width:'calc(var(--room-width) * '+frontEntryWidth/ROOM_WIDTH+')'}}>
    <canvas ref={room} width={frontEntryWidth*entryArtScale} height={worldHeight*entryArtScale} aria-hidden="true"/>
    <canvas ref={door} className="front-door-art" width={frontEntryWidth*entryArtScale} height={worldHeight*entryArtScale} aria-hidden="true"/>
    <button type="button" className="front-door-target" data-front-door="" data-scene-object=""
      aria-label="Oak front door" aria-expanded={open} title={open?'Close front door':'Open front door'} disabled={!active}
      style={{left:100*left/frontEntryWidth+'%',width:100*(right-left)/frontEntryWidth+'%',
        top:100*(above+top)/worldHeight+'%',height:100*(bottom-top)/worldHeight+'%'}}
      onClick={toggle}/>
    {open && hasParcel && <button type="button" className="parcel-target" data-scene-object="" aria-haspopup="dialog"
      aria-label="Unwrap JonnyPonicsAir parcel" disabled={!active} onClick={pickUp}
      style={{left:100*(parcelBounds.x+parcelBounds.size/2)/frontEntryWidth+'%',
        top:100*(above+parcelBounds.y+parcelBounds.size/2)/worldHeight+'%',
        width:100*parcelBounds.size/frontEntryWidth+'%',height:100*parcelBounds.size/worldHeight+'%'}}/>}
  </div>;
}
