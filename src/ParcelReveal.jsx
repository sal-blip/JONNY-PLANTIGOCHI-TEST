import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {catalog} from './gardenEconomy.js';
import SpecimenPortrait from './SpecimenPortrait.jsx';
import './parcelReveal.css';

const puffTime=1950;
// Direction, width (% of stage), start and lifetime (ms). Smaller wisps escape last.
const puffs=[
  [-.9,-.55,37,20,1490],[.85,.5,39,0,1580],[0,-.85,35,80,1550],
  [-.95,.55,34,130,1490],[1,-.6,33,90,1620],[0,.78,34,165,1560],
  [-1.7,-.3,15,280,980],[1.5,-1,17,330,1180],[-1.4,1.3,13,390,1050],
  [.7,-1.8,12,450,1000],[1.75,.8,11,505,1150],[-.4,1.6,17,310,1170],
];
export default function ParcelReveal({parcel,origin,playSample,collect,waiting,canPlace,place,close}){
  const dialog=useRef(null),box=useRef(null),busy=useRef(false),title=useRef(null);
  const [phase,setPhase]=useState('sealed'),[error,setError]=useState('');
  const sealed=phase==='sealed',revealed=phase==='revealed';
  useLayoutEffect(()=>{
    const node=dialog.current;
    node.showModal();
    box.current.focus({preventScroll:true});
    const end=box.current.getBoundingClientRect();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches && origin && end.width){
      const dx=origin.left+origin.width/2-end.left-end.width/2;
      const dy=origin.top+origin.height/2-end.top-end.height/2;
      box.current.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+origin.width/end.width+')'},
        {transform:'none'}],{duration:520,easing:'cubic-bezier(.18,.72,.25,1)'});
    }
    return ()=>node.close();
  },[origin]);
  useEffect(()=>{
    if(phase!=='burst')return;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const finish=()=>setPhase('revealed');
    if(motion.matches){finish();return;}
    const timer=setTimeout(finish,puffTime);
    const reduce=()=>{if(motion.matches)finish();};
    motion.addEventListener('change',reduce);
    return ()=>{clearTimeout(timer);motion.removeEventListener('change',reduce);};
  },[phase]);
  useEffect(()=>{
    if(phase!=='burst')return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduced){playSample('parcel-reveal');return;}
    const timer=setTimeout(()=>playSample('parcel-reveal'),Math.round(puffTime*.49));
    return ()=>clearTimeout(timer);
  },[phase,playSample]);
  useLayoutEffect(()=>{if(revealed)title.current.focus({preventScroll:true});},[revealed]);
  async function openBox(){
    if(!sealed || busy.current)return;
    busy.current=true;setError('');setPhase('saving');
    try{
      if(await collect(parcel.id)){setPhase('burst');return;}
      setError('Could not unwrap this parcel. Check Inventory or try again.');
    }catch{
      setError('Could not save the opened parcel. Please try again.');
    }finally{busy.current=false;}
    setPhase('sealed');
  }
  return <dialog className="parcel-reveal" ref={dialog} data-phase={phase} aria-labelledby="parcel-title"
    onCancel={e=>{e.preventDefault();if(sealed || revealed)close();}}>
    <div className="parcel-scene">
      <h2 id="parcel-title" ref={title} tabIndex="-1">{revealed?catalog[parcel.sku].name:'JonnyPonicsAir delivery'}</h2>
      <div className="parcel-stage" style={{'--puff-time':puffTime+'ms'}}>
        <div className="sprout-rays" aria-hidden="true"/>
        {!revealed && <button ref={box} className="parcel-box" type="button" disabled={!sealed}
          aria-label="Tap to open parcel" onClick={openBox}>
          <img src="/art/deliveries/jonnyponics-air.png" alt="Stamped parcel with a green leaf logo"/>
        </button>}
        {(phase==='burst' || revealed) && <SpecimenPortrait sku={parcel.sku} zoom={3} className="parcel-plant"/>}
        {phase==='burst' && <div className="parcel-clouds" aria-hidden="true">{puffs.map(([x,y,width,delay,life])=>
          <i key={x+','+y} style={{'--x':x,'--y':y,'--size':width+'%','--delay':delay+'ms','--life':life+'ms'}}/>)}</div>}
      </div>
      <div className="parcel-actions">
        {sealed && <><button onClick={openBox}>Tap to open</button><button className="parcel-secondary" onClick={close}>Leave at door</button></>}
        {phase==='saving' && <p role="status">Opening parcel…</p>}
        {error && <p role="status">{error}</p>}
        {revealed && <><button disabled={!waiting || !canPlace} onClick={place}>Place in garden</button>
          <button className="parcel-secondary" onClick={close}>Keep in inventory</button>
          {!canPlace && <p>Free a garden spot to place this item.</p>}</>}
      </div>
    </div>
  </dialog>;
}
