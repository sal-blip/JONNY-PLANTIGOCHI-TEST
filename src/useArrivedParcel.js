import {useEffect,useRef,useState} from 'react';

// Wall time keeps shipping independent of the accelerated plant-care clock.
export function useArrivedParcel(deliveries,playSample){
  const pending=useRef(new Set());
  const [,refresh]=useState(0);
  useEffect(()=>{
    let timer;
    function check(){
      clearTimeout(timer);
      const now=Date.now();
      const inFlight=(deliveries ?? []).filter(p=>p.arrivesAt>now);
      const arrived=deliveries?.some(p=>pending.current.has(p.id) && p.arrivesAt<=now);
      pending.current=new Set(inFlight.map(p=>p.id));
      if(arrived && !document.hidden)playSample('doorbell');
      refresh(n=>n+1);
      if(inFlight.length)timer=setTimeout(check,Math.min(2147483647,Math.min(...inFlight.map(p=>p.arrivesAt))-now));
    }
    check();
    document.addEventListener('visibilitychange',check);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',check);};
  },[deliveries,playSample]);
  const first=deliveries?.[0];
  return first && (first.arrivesAt ?? 0)<=Date.now()?first:null;
}
