import {roomProps} from './art/roomPropPixels.js';

export const jarColors=roomProps.jar.palette;

// A space is transparent. Columns share an integer ground contact and a centered anchor.
export function visitPropRuns(name,centerX,baseY,paint){
  const {rows,palette}=roomProps[name];
  const left=centerX-Math.floor(rows[0].length/2), top=baseY-rows.length;
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;){
      const start=x,letter=row[x++];
      while(row[x]===letter)x++;
      if(letter===' ')continue;
      const index=letter.charCodeAt(0)-65;
      paint(left+start,top+y,x-start,palette[index],index);
    }
  });
}

export function drawRoomProp(brush,name,centerX,baseY){
  visitPropRuns(name,centerX,baseY,(x,y,w,color)=>brush.r(x,y,w,1,color));
}
