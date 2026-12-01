import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {catalog} from './gardenEconomy.js';
import SpecimenPortrait from './SpecimenPortrait.jsx';
import './parcelReveal.css';

const puffTime=1250;
const puffs=[[-1,-.55],[0,-1],[1,-.55],[-1,.6],[0,.85],[1,.6]];
export default function ParcelReveal({parcel,origin,collect,waiting,canPlace,place,close}){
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
        {phase==='burst' && <div className="parcel-clouds" aria-hidden="true">{puffs.map(([x,y])=>
          <i key={x+','+y} style={{'--x':x,'--y':y}}/>)}</div>}
      </div>
      <div className="parcel-actions">
        {sealed && <><button onClick={openBox}>Tap to open</button><button className="parcel-secondary" onClick={close}>Leave at door</button></>}
        {phase==='saving' && <p role="status">Opening parcel…</p>}
        {error && <p role="status">{error}</p>}
        {revealed && <><button disabled={!waiting || !canPlace} onClick={place}>Place in garden</button>
          <button className="parcel-secondary" onClick={close}>Keep in inventory</button>
          {!canPlace && <p>Free a garden spot to place this plant.</p>}</>}
      </div>
    </div>
  </dialog>;
}
