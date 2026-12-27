import {campusRoom,basin} from './campus-parts.js'
import {min,max} from './math.js'
// One metric layout feeds the permanent collision index and the close rendered shell.
// Building-local +Z faces the entrance. Heights are absolute metres above sea level.
export const balcony=b=>['flats','house','office','shop'].includes(b.kind)
export const fireEscape=b=>['garage','utility'].includes(b.kind)&&b.rise===0&&b.w>8.35
export function opening(b,side,l){
 const big=b.door>2
 if(b.campus&&big&&!l&&side<2)return {x:0,w:b.door,h:2.82}
 if(!l&&(side===0||side===1&&big&&!fireEscape(b)))return {x:0,w:b.door,h:big?min(5.3,b.fh-.43):2.23}
 if(l&&side===0&&balcony(b))return {x:b.w*.5-2.46,w:1.162,h:2.16}
 return null
}
export function structures(b,emit){
 const {w,d,fh,floors,rise,y,door,kind}=b,W=w/2,D=d/2
 const top=y+floors*fh
 const industrial=door>2,ruin=kind==='ruin'
 const doorH=industrial?min(5.3,fh-.43):2.23
 const stairV=-D+1.27,stairW=1.65,run=4.68,landing=run/2
 const tall=floors>1&&rise===0
 const steps=17
 if(b.campus==='pool')basin(b,emit)
 else emit(0,0,w+.16,d+.16,y-1.06,y,'foundation')
 if(!ruin&&!industrial)emit((b.seed%2===0?1:-1)*(door*.5+.077),D+.55,.102,door-.047,y,y+2.134,'leaf')
 for(let i of [-1,1]){
  for(let l=0;l<floors;l++){
   const low=y+l*fh,high=low+fh,o=opening(b,i===1?0:1,l),z=i*(D-.12)
   if(!o)emit(0,z,w,.24,low,ruin?y+1.52:high,'wall')
   else{
    const left=o.x-o.w*.5,right=o.x+o.w*.5
    emit((left-W)*.5,z,W+left,.24,low,high,'wall')
    emit((W+right)*.5,z,W-right,.24,low,high,'wall')
    if(!ruin)emit(o.x,z,o.w,.24,low+o.h,high,'wall')
   }
  }
  if(ruin&&i<0)emit(-W+.12,-D*.58,.24,D*.73,y,y+1.81,'wall')
  else emit(i*(W-.12),0,.24,d-.48,y,top,'wall')
 }
 if(ruin){
  emit(W-.49,.5,.87,1.64,y,y+.74,'rubble')
  emit(-W+.5,-D+.83,.93,1.35,y,y+.71,'rubble')
  return
 }
 for(let l=0;l<floors;l++){
  const a=y+l*fh,v=a+fh
  if(l<floors-1||tall){
   for(let i=0;i<steps;i++){
    const t=(i+.5)/steps,high=a+(i+1)*fh/steps
    emit(-landing+run*t,stairV,run/steps+.003,stairW-.09,high-fh/steps-.014,high,'step')
   }
   const wall=stairV+stairW/2
   emit(0,wall,run,.112,a,a+.93,'guard')
   emit(0,(D+wall)*.5,w,D-wall,v-.204,v,'floor')
   emit(0,(-D+stairV-stairW/2)*.5,w,D+stairV-stairW/2,v-.204,v,'floor')
   for(let i of [-1,1])emit(i*(W+landing)*.5,stairV,W-landing,stairW,v-.204,v,'floor')
  }else emit(0,0,w,d,v-.2,v,'floor')
  if(b.clinic||b.campus&&b.campus!=='lodge')campusRoom(b,a,v,emit)
  else if(!industrial&&w>8.52&&d>7.8){
   const x=-min(2.1,W*.42),start=-D*.183+.68,end=D-1.96
   emit(x,D-1.08,.15,1.76,a,v-.18,'partition')
   emit(x,-D*.183,.15,1.36,a,v-.18,'partition')
   emit(x,(start+end)*.5,.15,end-start,a+2.21,v-.18,'partition')
   emit((-W+x)/2,-D*.183-.68,W+x,.15,a,v-.18,'partition')
   if(w>15){
    for(let i of [-1,1]){
     emit(i*W*.61,-.47,.18,d*.45,a,v-.18,'partition')
     emit(i*(W-1.35),D*.43,1.42,.66,a,a+1.94,'locker')
    }
   }
   const tx=l>0&&balcony(b)?(W>8?W*.41:.23):W-1.32
   emit(tx,D-1.64,1.83,.85,a,a+.805,'table')
   emit(W-1.17,.38,1.11,.67,a,a+.56,'bench')
   emit(-W+1.14,D-1.21,1.13,.61,a,a+1.88,'locker')
  }else if(industrial){
   for(let side of [-1,1])for(let j=0;j<(w>15?4:2);j++){
    emit(side*(W-1.39),(-D+2.23)+j*2.1,1.57,1.46,a,a+(j%2?2.52:1.25),'crate')
   }
  }
 }
 if(rise>0)emit(0,0,w+.65,d+.65,top+.004,top+.16,'roof',rise)
 else if(tall){
  emit(0,stairV+stairW/2,run,.12,top,top+.864,'guard')
  for(let i of [-1,1]){
   const height=kind==='watch'?.958:.387
   emit(i*(W-.11),0,.22,d,top,top+height,'rim')
   emit(0,i*(D-.11),w-.44,.22,top,top+height,'rim')
  }
  if(kind==='watch'){
   emit(0,0,w+.82,d+.82,top+2.99,top+3.25,'canopyRoof')
   for(let i of [-1,1])for(let j of [-1,1])emit(i*(W-.27),j*(D-.27),.129,.129,top,top+3.12,'post')
  }
 }
 if(fireEscape(b)){
  // A footing bridges the last uneven patch of ground below the
  // first tread. It is part of both the visible stair and its collider.
  emit(-landing-.664,-D-.872,1.332,1.55,y-.48,y-.065,'outerStep')
  for(let i=0;i<steps;i++){
   const high=y+(i+1)*fh/steps
   emit(-landing+run*(i+.5)/steps,-D-.872,run/steps+.004,1.55,high-.145,high,'outerStep')
  }
  emit(landing+.696,-D-.872,1.397,1.566,top-.168,top,'outerLanding')
  emit(landing+1.32,-D-.872,.1,1.57,top,top+.891,'crossrail')
  for(let i=0;i<steps;i++){
   const high=y+(i+1)*fh/steps
   emit(-landing+run*(i+.5)/steps,-D-1.654,run/steps+.004,.09,high-.18,high+.892,'outerGuard')
  }
  emit(landing+.69,-D-1.654,1.38,.09,top-.18,top+.892,'outerGuard')
 }
 if(!rise&&kind!=='watch'){
  emit(W-1.63,D-1.43,1.57,1.36,top,top+1.16,'unit')
 }else if(rise&&!industrial&&b.seed%3!==2){
  emit(-W+.99,.65,.568,.593,top+.06,top+rise+1.161,'chimney')
 }
 if(balcony(b)){
  for(let l=1;l<floors;l++){
   const xp=W-2.46,yp=y+l*fh
   emit(xp,D+.59,3.83,1.18,yp-.18,yp,'balcony')
   emit(xp,D+1.13,3.83,.073,yp,yp+.916,'rail')
   for(let i of [-1,1])emit(xp+i*1.865,D+.57,.061,1.133,yp,yp+.916,'crossrail')
  }
 }
}
