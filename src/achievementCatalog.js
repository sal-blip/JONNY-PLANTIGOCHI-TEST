import {VINE_COLS,VINE_ROWS,VINE_REWARD_AT,VINE_START_LENGTH} from './vineTrail.js';

export const VINE_FULL_BOARD=VINE_COLS*VINE_ROWS-VINE_START_LENGTH;
export const vineTargets=[VINE_REWARD_AT,...Array.from({length:Math.floor(VINE_FULL_BOARD/10)},(_,i)=>(i+1)*10),VINE_FULL_BOARD];

const firstAchievements=[
  {id:'first-new-leaf',title:'First new leaf',detail:'Grow your starter Monstera for a day.',caption:'My Monstera unfurled its first new leaf.'},
  {id:'first-plant-home',title:'First plant home',detail:'Raise a seed and place it in the garden.',caption:'I raised a plant from seed and gave it a home in my garden.'},
  {id:'seed-collection',title:'Seed collection',detail:'Grow your first species to maturity.',caption:'I grew a plant to maturity and revealed its portrait in the Seed Collection.'},
];
const vineAchievements=vineTargets.map(target=>({
  id:'vine-'+target,title:target===VINE_FULL_BOARD?'Vine Trail · Fill the board':'Vine Trail · '+target+' suns',
  detail:'Collect '+target+' suns in one run.',
  caption:target===VINE_FULL_BOARD?'I filled the entire Vine Trail board with 157 suns.':'I collected '+target+' suns in one Vine Trail run.',
}));
const ribbon={id:'windowsill-ribbons',title:'Windowsill ribbons',detail:'Enter the Weekly Windowsill Show.',caption:'I earned a ribbon in the Weekly Windowsill Show.'};

export const achievementCatalog=Object.fromEntries([...firstAchievements,...vineAchievements,ribbon].map(item=>[item.id,item]));
export const ACHIEVEMENT_IMAGE_WIDTH=1080, ACHIEVEMENT_IMAGE_HEIGHT=1920;
export const achievementPath=id=>'/achievements/'+id;
export const achievementImage=id=>'/social/achievements/'+id+'.png';
