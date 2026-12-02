import React from 'react';
import {Download, MoreVertical, Plus, PlusSquare, Share} from 'lucide-react';
import {phonePlatform} from './installPrompt.js';
import GameLink,{gameLink} from './GameLink.jsx';

export default function InstallHelp({phone}) {
  const ua=navigator.userAgent;
  const platform=phonePlatform(navigator),ios=platform==='ios',android=platform==='android';
  const embedded=window.self!==window.top || /ChatGPT|FBAN|FBAV|FB_IAB|Instagram|; wv\)/i.test(ua) ||
    (ios && !/Safari|CriOS|FxiOS|EdgiOS/.test(ua));
  const installUrl=new URL(gameLink());
  installUrl.hash='install';
  switch(phone.installState){
    case 'installed': return <p role="status">Plantigochi is installed. Open its Home Screen icon to play.</p>;
    case 'accepted': return <p role="status">Installation accepted. Open the Plantigochi icon when it appears.</p>;
    case 'prompting': return <p role="status">Choose Install in your browser’s prompt.</p>;
    case 'available': return <>
      <button className="primary-btn" onClick={phone.promptInstall}><Download size={16}/> Install Plantigochi</button>
    </>;
  }
  if(embedded){
    return <>
      <p>Open this page in {ios?'Safari':android?'Chrome':'your browser'} to install on your phone.</p>
      {window.self!==window.top?<a className="primary-btn" href={installUrl.href} target="_blank" rel="noopener noreferrer">Open game website</a>:
        <p>Tap the app’s menu and choose <b>Open in browser</b>{ios?' or Open in Safari':''}.</p>}
      <details><summary>Need the link?</summary><GameLink url={installUrl.href}/></details>
    </>;
  }
  const macSafari=/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua);
  return <>
    {ios || android ? <>
      <p>{ios?(/CriOS/.test(ua)?'In Chrome on iPhone or iPad, use the Share button by the address bar.':'In Safari, tap Share. If it’s hidden, open the More menu first.'):'In Chrome, follow these steps.'}</p>
      <ol className="install-steps">
        <li>{ios?<Share/>:<MoreVertical/>}{ios?'Share':'Menu'}</li>
        <li><PlusSquare/>{ios?'Add to Home Screen':'Add to Home screen or Install app'}</li>
        <li><Plus/>{ios?'Add':'Confirm'}</li>
      </ol>
      {ios && <p className="install-note">If offered, turn on <b>Open as Web App</b> before tapping Add.
        {/CriOS/.test(ua) && ' If Add to Home Screen is missing in Chrome, back up your garden and open this link in Safari.'}</p>}
    </> : <p>{macSafari?'On this Mac, choose File → Add to Dock in Safari.':'In Chrome or Edge, look for Install in the address bar or browser menu.'}</p>}
    <GameLink url={installUrl.href}/>
  </>;
}
