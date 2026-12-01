import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

// Render the same leaf poses and Vine Trail sprites the player sees on the toy.
const compiled=await build({
  stdin:{
    resolveDir:fileURLToPath(new URL('..',import.meta.url)),
    loader:'jsx',
    contents:`
      import React from 'react';
      import {renderToStaticMarkup} from 'react-dom/server';
      import PlantPixel from './src/PlantPixel.jsx';
      import {VineArt} from './src/ActivityArt.jsx';
      import {achievementCatalog,vineTargets,VINE_FULL_BOARD} from './src/achievementCatalog.js';
      import {VINE_COLS,VINE_ROWS,VINE_START_LENGTH} from './src/vineTrail.js';

      const specimens=Object.fromEntries([
        ['leaf',{species:'monstera',stage:'sprout',firstLeaf:true}],
        ['monstera',{species:'monstera',stage:'grown'}],
        ['prayer',{species:'prayer-plant',stage:'grown'}],
        ['cactus',{species:'monkey-tail-cactus',stage:'grown'}],
      ].map(([id,props])=>[id,renderToStaticMarkup(<PlantPixel {...props}/>)]));
      // A closed route can start in the middle while still reaching every cell.
      const loop=Array.from({length:VINE_ROWS},(_,row)=>{
        const first=row===0?0:1;
        const columns=Array.from({length:VINE_COLS-first},(_,col)=>col+first);
        return (row%2?columns.reverse():columns).map(col=>row*VINE_COLS+col);
      }).flat();
      for(let row=VINE_ROWS-1;row>0;row--)loop.push(row*VINE_COLS);
      const at=loop.indexOf(4*VINE_COLS+4);
      const path=[...loop.slice(at),...loop.slice(0,at)];
      const boards=Object.fromEntries(vineTargets.map(target=>{
        const length=target+VINE_START_LENGTH;
        const body=path.slice(0,length).reverse();
        const direction={1:0,[-1]:2,[VINE_COLS]:1,[-VINE_COLS]:3}[body[0]-body[1]];
        const won=target===VINE_FULL_BOARD;
        const game={body,direction,sun:won?null:path[length],phase:won?'won':'trail'};
        return ['vine-'+target,renderToStaticMarkup(<VineArt game={game}/>).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')];
      }));
      console.log(JSON.stringify({catalog:achievementCatalog,specimens,boards}));
    `,
  },
  bundle:true,platform:'node',format:'cjs',write:false,loader:{'.css':'empty'},
  define:{'process.env.NODE_ENV':'"production"',
    'import.meta.url':JSON.stringify(new URL('../src/shopSprites/nativeArt.js',import.meta.url).href)},
});
process.stdout.write(execFileSync(process.execPath,['--input-type=commonjs'],{input:compiled.outputFiles[0].text}));
