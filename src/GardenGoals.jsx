import React from 'react';
import {ArrowRight,CalendarDays,Camera,Check,Heart,Leaf,Trophy} from 'lucide-react';
import {catalog,lifeOf,windowsillShow} from './gardenEconomy.js';
import './gardenGoals.css';

export default function GardenGoals({plant,now,pendingRewards,onRewards,onShop,onShow,onVine}){
  const wallet=lifeOf(plant),show=windowsillShow(now);
  const entered=wallet.events.some(event=>event.id===show.id);
  const raised=new Set(plant.graduates.filter(item=>item.source!=='shop').map(item=>item.species ?? 'monstera')).size;
  const best=wallet.vineBest ?? 0;
  const placedPot=wallet.items.some(item=>catalog[item.sku]?.kind==='pot' && item.slot!==null);
  const ribbons=wallet.events.filter(event=>event.subject==='windowsill-show');
  const wishlist=wallet.wishlist ?? [];

  return <div className="garden-goals">
    <button className="goals-rewards" onClick={onRewards}><CalendarDays size={19} aria-hidden="true"/>
      <span><strong>Daily rewards</strong><small>{pendingRewards?pendingRewards+' ready · Coins and Garden Spin':'Seven-day calendar and Garden Spin'}</small></span>
      <ArrowRight size={18} aria-hidden="true"/>
    </button>
    <h3>Goals</h3>
    <ul className="goals-list">
      {!placedPot && <li><Leaf aria-hidden="true"/><div><strong>Set out a pot</strong><p>Choose a pot in the shop and find its spot in your garden.</p>
        <button onClick={onShop}>Open shop</button></div></li>}
      <li><Camera aria-hidden="true"/><div><strong>Weekly Windowsill Show</strong><p>{show.title} · {entered?'Ribbon earned':show.hint}</p>
        {!entered && <button onClick={()=>onShow(show)}>Open camera</button>}</div>{entered && <Check aria-label="Completed"/>}</li>
      <li><Trophy aria-hidden="true"/><div><strong>Vine Trail</strong>
        <p>{best===157?'Board filled · 157 suns':best?'Best '+best+' suns · Next goal '+(best+1):'Collect 5 suns in one run.'}</p>
        <button disabled={plant.deadAt!==null} onClick={onVine}>Play Vine Trail</button></div></li>
      <li><Heart aria-hidden="true"/><div><strong>Shop wishlist</strong>
        {wishlist.length?<ul className="goal-wishes">{wishlist.map(sku=><li key={sku}>
          {catalog[sku].name} · {wallet.balance>=catalog[sku].price?'Ready to buy':(catalog[sku].price-wallet.balance)+' coins to go'}
        </li>)}</ul>:<p>Save a plant from its shop preview to track the coins you still need.</p>}
        <button onClick={onShop}>Browse plants</button></div></li>
    </ul>
    <h3>Achievements</h3>
    <ul className="goals-achievements">
      <li><strong>First new leaf</strong><small>{plant.firstLeaf || wallet.events.some(event=>event.id.endsWith('/first-leaf'))?'Earned':'Grow your starter Monstera for a day'}</small></li>
      <li><strong>First plant home</strong><small>{raised?'Earned':'Raise a seed and place it in the garden'}</small></li>
      <li><strong>Seed collection</strong><small>{raised} species raised and placed</small></li>
      <li><strong>Vine Trail · Five suns</strong><small>{best>=5?'Earned':'Collect 5 suns in one run'}</small></li>
      <li><strong>Windowsill ribbons</strong><small>{ribbons.length?ribbons.length+' earned':'Enter the Weekly Windowsill Show'}</small></li>
    </ul>
  </div>;
}
