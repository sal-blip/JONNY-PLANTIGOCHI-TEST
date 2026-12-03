import React,{useState} from 'react';
import {ArrowRight,CalendarDays,Camera,Check,Heart,Leaf,Share2,Star,Trophy} from 'lucide-react';
import {catalog,lifeOf,shopWishlist,windowsillShow} from './gardenEconomy.js';
import {growthOrder,raisedSpecies,collectionPlants} from './game.js';
import {achievementCatalog,achievementImage,achievementPath,vineTargets} from './achievementCatalog.js';
import GameLink,{gameLink} from './GameLink.jsx';
import './gardenGoals.css';

function GoalCard({title,detail,icon:Icon,done=false,action,disabled,onAction}){
  return <li className={'goal-card'+(done?' goal-complete':'')}>
    <Icon className="goal-icon" aria-hidden="true"/>
    <div><strong>{title}</strong><p>{detail}</p>
      {action && <button disabled={disabled} onClick={onAction}>{action}</button>}
    </div>
    {done && <Check className="goal-check" role="img" aria-label="Completed"/>}
  </li>;
}

function AchievementShare({achievement}){
  const [message,setMessage]=useState('');
  const link=new URL(achievementPath(achievement.id),gameLink()).href;
  const image=new URL(achievementImage(achievement.id),link).href;
  async function share(){
    setMessage('');
    try{
      await navigator.share({title:achievement.title+' · Plantigochi',
        text:achievement.caption+' Play Plantigochi and grow your own garden.',url:link});
    }catch(error){
      if(error.name!=='AbortError')setMessage('Use Copy achievement link to share this card.');
    }
  }
  return <div className="achievement-share">
    {typeof navigator.share==='function' && <button onClick={share}>Share link</button>}
    <GameLink url={link} label="Achievement link"/>
    <a href={image} download={achievement.id+'.png'}>Save image</a>
    {message && <p role="status">{message}</p>}
  </div>;
}

export default function GardenGoals({plant,now,pendingRewards,onRewards,onShop,onShow,onVine}){
  const [sharing,setSharing]=useState(null);
  const wallet=lifeOf(plant),show=windowsillShow(now);
  const entries=wallet.events.filter(event=>event.subject==='windowsill-show' && event.id.startsWith('windowsill-show/'));
  const latestEntry=entries.reduce((latest,entry)=>!latest || entry.id>latest.id?entry:latest,null);
  const activeShow=!entries.some(entry=>entry.id===show.id);
  const collection=collectionPlants(plant);
  const firstHome=collection.some(item=>item.source!=='shop' && item.movedAt!==undefined);
  const raised=raisedSpecies(plant);
  const count=growthOrder.filter(species=>raised.has(species)).length;
  const best=wallet.vineBest ?? 0;
  const nextTarget=vineTargets.find(target=>target>best);
  const completedTarget=vineTargets.findLast(target=>target<=best);
  const placedPot=wallet.firstPotPlaced || wallet.items.some(item=>catalog[item.sku]?.kind==='pot' && item.slot!==null);
  const wishlist=shopWishlist(plant);
  const owned=new Set(collection.filter(item=>item.source==='shop').map(item=>item.species));
  for(const item of [...wallet.items,...(wallet.deliveries ?? [])])owned.add(item.sku);
  const openWishes=wishlist.filter(sku=>!owned.has(sku));
  const fulfilledWishes=wishlist.filter(sku=>owned.has(sku));
  const hasCompleted=placedPot || latestEntry || completedTarget || fulfilledWishes.length>0;
  const earnedLeaf=Boolean(plant.firstLeaf || wallet.events.some(event=>event.id.endsWith('/first-leaf')));
  const achievements=[
    {id:'first-new-leaf',earned:earnedLeaf},
    {id:'first-plant-home',earned:firstHome},
    {id:'seed-collection',earned:count>0,progress:count+' of '+growthOrder.length+' species grown to maturity'},
    ...vineTargets.filter(target=>target<=best || target===nextTarget).map(target=>({id:'vine-'+target,earned:target<=best})),
    {id:'windowsill-ribbons',earned:entries.length>0,progress:entries.length?entries.length+' earned':null},
  ];

  return <div className="garden-goals">
    <button className="goals-rewards" onClick={onRewards}><CalendarDays size={19} aria-hidden="true"/>
      <span><strong>Daily rewards</strong><small>{pendingRewards?pendingRewards+' ready · Coins and Garden Spin':'Seven-day calendar and Garden Spin'}</small></span>
      <ArrowRight size={18} aria-hidden="true"/>
    </button>
    <section className="goals-section" aria-labelledby="active-goals">
      <h3 id="active-goals">Active goals</h3>
      <ul className="goals-list">
        {!placedPot && <GoalCard title="Set out a pot" detail="Choose a pot in the shop and find its spot in your garden." icon={Leaf} action="Open shop" onAction={onShop}/>}
        {activeShow && <GoalCard title="Weekly Windowsill Show" detail={show.title+' · '+show.hint} icon={Camera} action="Open camera" onAction={()=>onShow(show)}/>}
        {nextTarget!==undefined && <GoalCard title="Vine Trail" icon={Trophy} action="Play Vine Trail" disabled={plant.deadAt!==null} onAction={onVine}
          detail={<>{achievementCatalog['vine-'+nextTarget].detail}{best>0 && <small>Personal best · {best} {best===1?'sun':'suns'}</small>}</>}/>}
        {!wishlist.length && <GoalCard title="Shop wishlist" detail="Tap a heart in the shop to save something you’d like." icon={Heart} action="Browse plants" onAction={onShop}/>}
        {openWishes.map(sku=><GoalCard key={sku} title={catalog[sku].name} icon={Heart} action="Browse plants" onAction={onShop}
          detail={wallet.balance>=catalog[sku].price?'Ready to buy':(catalog[sku].price-wallet.balance)+' coins to go'}/>)}
      </ul>
      {placedPot && !activeShow && nextTarget===undefined && wishlist.length>0 && !openWishes.length && <p>All current goals completed.</p>}
    </section>
    <section className="goals-section achievements-section" aria-labelledby="achievements-title">
      <h3 id="achievements-title">Achievements</h3>
      <ul className="goals-achievements">
        {achievements.map(({id,earned,progress})=>{
          const achievement=achievementCatalog[id];
          return <li key={id} className={earned?'achievement-earned':undefined}>
            <div className="achievement-row">
              <div><strong>{achievement.title}</strong><small>{progress || (earned?'Earned':achievement.detail)}</small></div>
              {earned && <><button className="achievement-share-key" aria-label={'Share '+achievement.title} aria-expanded={sharing===id}
                onClick={()=>setSharing(sharing===id?null:id)}><Share2 aria-hidden="true" size={16}/></button>
                <Star className="achievement-star" role="img" aria-label="Earned" size={19}/></>}
            </div>
            {earned && sharing===id && <AchievementShare achievement={achievement}/>}
          </li>;
        })}
      </ul>
    </section>
    {hasCompleted && <section className="goals-section" aria-labelledby="completed-goals">
      <h3 id="completed-goals">Completed goals</h3>
      <ul className="goals-list">
        {placedPot && <GoalCard title="Set out a pot" detail="Placed your first garden pot." icon={Leaf} done/>}
        {latestEntry && <GoalCard title="Weekly Windowsill Show" detail={latestEntry.text} icon={Camera} done/>}
        {completedTarget && <GoalCard title={achievementCatalog['vine-'+completedTarget].title} detail={'Personal best · '+best+' suns'} icon={Trophy} done/>}
        {fulfilledWishes.map(sku=><GoalCard key={sku} title={catalog[sku].name} detail="Wishlist item acquired." icon={Heart} done/>)}
      </ul>
    </section>}
  </div>;
}
