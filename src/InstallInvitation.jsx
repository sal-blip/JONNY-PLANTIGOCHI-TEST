import React,{useEffect,useState} from 'react';
import {phonePlatform} from './installPrompt.js';
import {localDay} from './gardenEconomy.js';

const key='plantigochi.install-invitation';
function lastAnswer(){try{return localStorage.getItem(key);}catch{return null;}}

export default function InstallInvitation({phone,day,eligible,showInstall}){
  const [answer,setAnswer]=useState(lastAnswer);
  const [visible,setVisible]=useState(false);
  const [foreground,setForeground]=useState(()=>!document.hidden);
  useEffect(()=>{
    function sync(){setAnswer(lastAnswer());}
    function resume(){setForeground(!document.hidden);if(!document.hidden)sync();}
    function changed(event){if(event.key===key || event.key===null)sync();}
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('storage',changed);
    return ()=>{document.removeEventListener('visibilitychange',resume);window.removeEventListener('storage',changed);};
  },[]);
  useEffect(()=>{
    if(phone.installState==='installed'){
      setAnswer('installed');
      try{localStorage.setItem(key,'installed');}catch{}
    }else if(phone.installState==='available' && lastAnswer()==='installed'){
      // Chrome can offer installation again after the user removes the app.
      setAnswer(null);
      try{localStorage.removeItem(key);}catch{}
    }
  },[phone.installState]);
  const due=eligible && foreground && phonePlatform(navigator)!=='desktop' && !phone.standalone &&
    !['accepted','installed','prompting'].includes(phone.installState) && answer!=='installed' && answer!==day;
  useEffect(()=>{
    setVisible(false);
    if(!due)return;
    const timer=setTimeout(()=>setVisible(true),4000);
    return ()=>clearTimeout(timer);
  },[due,day]);
  function later(){
    const today=localDay(Date.now());
    setAnswer(today);
    try{localStorage.setItem(key,today);}catch{}
  }
  if(!due || !visible)return null;
  return <aside className="install-invitation" aria-label="Home Screen invitation">
    <strong>Add Plantigochi to your Home Screen?</strong>
    <p>Your garden is saved here. A Home Screen icon makes it easy to check in.</p>
    <div><button onClick={async()=>{
      later();
      if(phone.installState!=='available' || await phone.promptInstall()==='unavailable')showInstall();
    }}>Install Plantigochi</button>
    <button onClick={later}>Maybe tomorrow</button></div>
  </aside>;
}
