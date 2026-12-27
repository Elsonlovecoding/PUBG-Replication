import {route,SIZE,HALF,gridName,bridges,lights} from './plan.js'
import {clamp,min,max,round,TAU,PI,hypot,range,abs} from './math.js'
import {bearing} from './sim.js'
import {Atlas} from './local-map.js'
import {destination} from './travel.js'
export const gold='#ffca58'
export const white='#fffef8'
export const ink='#121b1e'
export function font(ctx,size=13,weight=600){
 ctx.font=weight+' '+size+'px "Arial Narrow","Helvetica Neue",Arial,sans-serif'
}
export function shadow(ctx,strength=1){
 ctx.shadowColor='rgba(8,16,17,'+(.75*strength)+')';ctx.shadowOffsetX=0;ctx.shadowOffsetY=strength*1.05;ctx.shadowBlur=strength*3.1
}
function path(g,x,y,a,b){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
export function dot(g,x,y,r,fill,stroke){
 g.beginPath();g.arc(x,y,r,0,TAU)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.stroke()}
}
export function marker(g,x,y,s=1){
 g.save();g.translate(x,y);g.scale(s,s);g.lineWidth=1.46;g.strokeStyle='#492f11';g.fillStyle=gold
 g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-1.7,-2.9,-8.3,-8.9,-8.3,-14);g.arc(0,-14,8.3,PI,TAU);g.bezierCurveTo(8.3,-8.9,1.6,-2.9,0,0);g.fill();g.stroke()
 dot(g,0,-14,3.4,ink);g.restore()
}
export function iconPlane(g,x,y,rot,scale,col=white){
 g.save();g.translate(x,y);g.rotate(rot);g.scale(scale,scale)
 g.fillStyle=col;g.strokeStyle='#12212c';g.lineWidth=1.33;g.lineJoin='round'
 g.beginPath();for(let side of [1,-1]){
   let pts=[[0,-15],[1.8,-13],[2.17,-5.1],[14,.75],[14,3.33],[2.13,1.19],[1.62,9.06],[6.1,12],[6.1,13.48],[0,12.4]]
   if(side<0)pts.reverse()
   for(let [a,b] of pts)g.lineTo(side*a,b)
 }
 g.closePath();g.stroke();g.fill();g.restore()
}
export function formatDistance(d){return d>=1000?(d/1000).toFixed(2)+' km':Math.round(d)+' m'}
export function target(g,x,y){
 g.save();g.translate(x,y);g.strokeStyle=gold;g.lineWidth=2.3
 shadow(g);dot(g,0,0,10,null,gold);dot(g,0,0,2.5,gold,ink)
 for(let i=0;i<4;i++){g.rotate(PI/2);path(g,0,-18,0,-7)}
 g.restore()
}
export class MapView{
 constructor(root,w,sim,chunks){
  this.root=root;this.w=w;this.s=sim
  this.zoom=1;this.cx=0;this.cz=0;this.moves=0
  this.atlas=new Atlas(w,chunks)
  this.choice=null
 }
 dimensions(width,height){
  this.wd=width;this.ht=height
  this.margin=width<600?19:25
  this.side=min(width-2*this.margin,height-78)
  this.scale=this.side*this.zoom/SIZE
  this.x=width*.5;this.y=height*.5-9
  this.limit()
 }
 limit(){
  let lim=HALF*(1-1/this.zoom)
  this.cx=clamp(this.cx,-lim,lim);this.cz=clamp(this.cz,-lim,lim)
 }
 point(x,z){return [this.x+(x-this.cx)*this.scale,this.y+(z-this.cz)*this.scale]}
 coords(x,y){return [(x-this.x)/this.scale+this.cx,(y-this.y)/this.scale+this.cz]}
 coordEvent(e){const r=this.root.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 inside(x,y){return max(Math.abs(x-this.x),Math.abs(y-this.y))<=this.side/2}
 changeZoom(factor,x=this.x,y=this.y){
  if(!this.inside(x,y)){x=this.x;y=this.y}
  let [east,south]=this.coords(x,y)
  this.zoom=clamp(this.zoom*factor,1,42)
  this.scale=this.side*this.zoom/SIZE
  this.cx=east-(x-this.x)/this.scale
  this.cz=south-(y-this.y)/this.scale;this.limit()
 }
 matchesWaypoint(dst){
  const a=this.s.waypoint
  return !!(a&&dst&&hypot(dst[0]-a[0],dst[1]-a[1])*this.scale<13)
 }
 setPoint(dst){
  this.s.waypoint=this.matchesWaypoint(dst)?null:dst
  this.api.waypoint?.();this.clear()
 }
 clear(){
  this.choice=null;this.api.choice?.(null)
 }
 select(x,z){
  const p=destination(this.s.collision,x,z)
  if(!p){this.clear();this.api.notice?.('Choose a clear spot nearby');return}
  this.choice={...p,requested:[x,z]}
  this.api.choice?.(this.choice)
 }
 choose(action){
  const p=this.choice
  if(!p)return
  if(action==='travel')this.api.teleport(p)
  else if(action==='mark')this.setPoint(p.requested)
  this.clear()
 }
 bind(api){
  this.api=api
  api.openMap=()=>{this.clear();this.zoom=1;this.cx=this.cz=0;this.dimensions(this.root.clientWidth,this.root.clientHeight)}
  api.closeMap=()=>{
   this.clear();this.interest=null
   if(this.restoreStreets!=null){this.atlas.streets=this.restoreStreets;this.restoreStreets=null}
  }
  api.hasDestination=()=>!!this.choice
  api.cancelTrip=()=>{
   if(!this.choice)return false
   this.clear();return true
  }
  api.mapZoom=e=>this.changeZoom(Math.exp(-clamp(e.deltaY,-250,250)*.0022),...this.coordEvent(e))
  api.mapPinch=(scale,x,y,dx,dy)=>{
   if(!this.down)return
   this.moves=99
   if(this.choice)this.clear()
   const rect=this.root.getBoundingClientRect()
   this.changeZoom(scale,x-rect.left,y-rect.top)
   this.cx-=dx/this.scale;this.cz-=dy/this.scale;this.limit()
  }
  api.mapPan=(x,y)=>{
   if(!this.down)return
   this.moves+=abs(x)+abs(y)
   if(this.moves>6){
    if(this.choice)this.clear()
    this.cx-=x/this.scale;this.cz-=y/this.scale;this.limit()
   }
  }
  api.mapDown=e=>{this.moves=0;this.down=this.inside(...this.coordEvent(e))}
  api.mapUp=e=>{
   const [x,y]=this.coordEvent(e)
   if(!this.down||this.moves>6||!this.inside(x,y))return
   const dst=this.coords(x,y)
   if(e.button===2||e.shiftKey)this.setPoint(dst)
   else if(e.button===0)this.select(...dst)
  }
  api.mapKey=k=>{
   if(this.choice){
    if(k==='Enter'||k==='KeyY'){this.choose('travel');return}
    if(k==='KeyN'||k==='Backspace'){this.clear();return}
    if(k==='KeyP'){this.choose('mark');return}
   }
   if(k==='KeyI'){this.restoreStreets=null;this.atlas.streets=!this.atlas.streets}
   if(k==='KeyT'&&this.s.waypoint)this.select(...this.s.waypoint)
   if(k==='Delete'||k==='Backspace')this.setPoint(null)
   if(k==='Space'){this.clear();this.changeZoom(3/this.zoom);this.cx=this.s.x;this.cz=this.s.z;this.limit()}
   if(k==='Equal')this.changeZoom(1.55)
   if(k==='Minus')this.changeZoom(1/1.55)
   if(k==='Enter')this.setPoint([this.cx,this.cz])
   if(k.startsWith('Arrow')){
    this.clear()
    const step=this.side*.1/this.scale
    this.cx+=step*((k==='ArrowRight')-(k==='ArrowLeft'))
    this.cz+=step*((k==='ArrowDown')-(k==='ArrowUp'))
    this.limit()
   }
  }
 }
  paint(g,x,y,side,scale,cx,cz,full=false){
  const s=this.s,left=x-side*.5,top=y-side*.5
  const X=a=>x+(a-cx)*scale,Y=b=>y+(b-cz)*scale
  g.save();shadow(g,0)
  g.fillStyle='#051622';g.fillRect(left,top,side,side)
  g.beginPath();g.rect(left,top,side,side);g.clip()
  const detail=this.atlas.paint(g,x,y,side,scale,cx,cz,full?1:0)
  g.save();g.globalAlpha*=detail
  g.lineWidth=.81
  for(let i=-4;i<=4;i++){
   g.strokeStyle=full?'rgba(240,236,201,.32)':'rgba(240,236,201,.39)'
   path(g,X(i*1000),top,X(i*1000),top+side);path(g,left,Y(i*1000),left+side,Y(i*1000))
  }
  if(scale>.19){
   g.strokeStyle='rgba(230,232,221,.122)'
   for(let i=-40;i<=40;i++){
    path(g,X(i*100),top,X(i*100),top+side)
    path(g,left,Y(i*100),left+side,Y(i*100))
   }
  }
  g.restore()
  if(full||s.cabin){
   let [a,b]=route.a,[u,v]=route.b
   g.setLineDash([9,6]);g.lineWidth=full?3.7:2.75;g.strokeStyle='rgba(16,22,29,.76)'
   path(g,X(a),Y(b),X(u),Y(v))
   g.lineWidth=full?2.02:1.5;g.strokeStyle='rgba(255,255,255,.938)'
   path(g,X(a),Y(b),X(u),Y(v));g.setLineDash([])
   if(full){
    dot(g,X(a),Y(b),3.4,white)
    g.save();g.translate(X(u),Y(v));g.rotate(bearing);g.strokeStyle=white
    path(g,-5,8,0,0);path(g,5,8,0,0);g.restore()
   }
  }
  g.textBaseline='middle';g.textAlign='center'
  g.save()
  if(detail)for(let town of this.w.towns){
   let xx=X(town.x),yy=Y(town.z)-min(23,town.d*scale+5)
   if(Math.abs(xx-x)>side/2+35||Math.abs(yy-y)>side/2+11)continue
   let major=town.type==='city'||town.type==='base'||town.name==='Pochinki'
   if(detail<.25&&['Radio Hills','Container Port','Apartments','South Georgopol','Coastal Works','South Coast','Spawn Island'].includes(town.name))continue
   if((scale>1.32&&full)||(scale>.34&&!full&&side<116))continue
   if(!major&&town.type==='summit'&&scale<.117)continue
   if(full&&side<410&&!major&&town.type!=='port'&&town.type!=='market'&&scale<.069)continue
   const size=full?clamp((side<404?9.8:10.4)+scale*10+(major?2:0),9,17.5):clamp(side*.077,9,13)
   font(g,size,major?800:700)
   g.lineWidth=2.9;g.lineJoin='round';g.strokeStyle='rgba(25,32,27,.71)'
   g.fillStyle=white
   let name=town.name
   if(!full&&(Math.abs(xx-x)+g.measureText(name).width*.5>side*.5-3||Math.abs(yy-y)>side*.5-16))continue
   g.strokeText(name,xx,yy);g.fillText(name,xx,yy)
  }
  g.restore()
  if(detail&&scale>.204){
   for(const [name,a,b] of lights){
    const xx=X(a),yy=Y(b)
    if(Math.abs(xx-x)>side/2-6||Math.abs(yy-y)>side/2-6)continue
    dot(g,xx,yy,3.05,white,ink)
    if(Math.abs(xx-x)>side/2-39||Math.abs(yy-y)>side/2-22)continue
    font(g,11,700);g.strokeStyle=ink;g.lineWidth=2.68;g.fillStyle=white
    g.strokeText(name,xx,yy-15);g.fillText(name,xx,yy-15)
   }
  }
  if(detail&&full&&scale>.246){
   font(g,11);g.fillStyle='#dfded0';g.strokeStyle=ink;g.lineWidth=2.6
   for(let [a,b,c,d,,,title] of bridges){g.strokeText(title,X((a+c)*.5),Y((b+d)*.5)-13);g.fillText(title,X((a+c)*.5),Y((b+d)*.5)-13)}
  }
  // Suppress parking icons on the original overview and when the camera
  // is at altitude. At street scale they refer to the current parking spot.
  if(s.fleet&&(full?scale>.252:scale>.126&&!s.cabin&&s.agl<68)){
   const extent=side*.5
   for(const v of s.fleet.units){
    const u=X(v.x),t=Y(v.z)
    if(v===s.vehicle||abs(u-x)>extent||abs(t-y)>extent)continue
    const d=v.spec,unit=full?clamp(scale*3.63,2.95,5.64):2.535
    if(!full&&Math.hypot(u-x,t-y)<11.5)continue
    if(d.air)iconPlane(g,u,t,v.yaw,unit*.368,gold)
    else{
     g.save();g.translate(u,t);g.rotate(v.yaw)
     g.fillStyle=v.swimming?'#82d5eb':'#ffeab9'
     g.strokeStyle='#0e1a1f';g.lineWidth=1.48
     g.beginPath();g.roundRect(-unit*.67,-unit*1.218,1.34*unit,2.436*unit,d.boat?[unit,unit,1,1]:1.132)
     g.fill();g.stroke()
     g.fillStyle='#2b3638';g.fillRect(-.52*unit,-.56*unit,1.04*unit,.631*unit)
     g.restore()
    }
   }
  }
  let px=X(s.x),py=Y(s.z)
  if(s.waypoint){
   const [a,b]=s.waypoint,xx=X(a),yy=Y(b)
   g.strokeStyle='rgba(255,207,99,.83)';g.lineWidth=1.34;g.setLineDash([3,4]);path(g,px,py,xx,yy);g.setLineDash([])
   if(full||max(Math.abs(xx-x),Math.abs(yy-y))<side/2-11)marker(g,xx,yy,full?1:.77)
   else{
    let r=(side/2-6)/max(Math.abs(xx-x),Math.abs(yy-y))
    dot(g,x+(xx-x)*r,y+(yy-y)*r,4.12,gold,ink)
   }
  }
  g.save();g.translate(px,py);g.rotate(s.yaw)
  const fan=g.createRadialGradient(0,0,0,0,0,full?42:side*.48)
  fan.addColorStop(0,'rgba(231,242,250,.57)');fan.addColorStop(1,'rgba(226,244,255,0)')
  g.fillStyle=fan;g.beginPath();g.moveTo(0,0);g.arc(0,0,full?42:side*.48,-PI/2-.711,-PI/2+.711);g.fill();g.restore()
  if(s.cabin||s.vehicle?.spec.air)iconPlane(g,px,py,s.cabin?bearing:s.face,full?1.034:.777)
  else{
   g.save();g.translate(px,py);g.rotate(s.face);g.fillStyle=white;g.strokeStyle='#1a221f';g.lineWidth=1.62
   g.beginPath();g.moveTo(0,-9.87);g.lineTo(6.69,6.9);g.lineTo(0,4.127);g.lineTo(-6.69,6.9);g.closePath()
   g.stroke();g.fill();g.restore()
  }
  if(full&&this.interest&&!this.choice){
   const ride=this.interest,u=X(ride.x),v=Y(ride.z)
   g.save();shadow(g)
   g.beginPath();g.arc(u,v,14,0,TAU)
   g.strokeStyle=gold;g.lineWidth=2.5;g.stroke()
   font(g,13,700);g.fillStyle=gold;g.strokeStyle=ink;g.lineWidth=3
   g.textAlign='center';g.strokeText(ride.spec.name,u,v-24);g.fillText(ride.spec.name,u,v-24);g.restore()
  }
  if(full&&this.choice){
   const xx=X(this.choice.x),yy=Y(this.choice.z)
   target(g,xx,yy)
  }
  g.restore()
  g.strokeStyle='rgba(245,242,223,.56)';g.lineWidth=1
  g.strokeRect(left+.5,top+.5,side-1,side-1)
 }
 mini(g,x,y,side){
  const s=this.s
  g.save()
  const unit=s.cabin?side/2310:s.onFoot||s.vehicle&&!s.vehicle.spec.air?side/(this.atlas.streets?470:834):side/(820+s.agl*.69)
  let left=x-side*.5,bottom=y+side*.5
  g.fillStyle='rgba(7,13,12,.48)';g.fillRect(left-3,bottom-side-3,side+6,side+6)
  this.paint(g,x,y,side,unit,s.x,s.z)
  font(g,10.6,700);shadow(g);g.fillStyle=white;g.textAlign='left';g.textBaseline='middle'
  g.fillText(gridName(s.x,s.z),left+7,bottom-side+11.5)
  g.textAlign='right';g.fillText('N',left+side-7,bottom-side+11.5)
  g.fillStyle=gold;g.beginPath();g.moveTo(left+side-22,bottom-side+6);g.lineTo(left+side-26,bottom-side+16);g.lineTo(left+side-18,bottom-side+16);g.closePath();g.fill()
  const size=s.onFoot?100:s.cabin?500:200
  g.strokeStyle=white;g.lineWidth=1.5
  const end=left+8+size*unit
  path(g,left+8,bottom-9,end,bottom-9)
  g.textAlign='left';g.fillStyle=white;font(g,10,600)
  g.fillText(size+' m',end+5,bottom-9)
  g.restore()
 }
 full(g,width,height){
  this.dimensions(width,height)
  const side=this.side,scale=this.scale,s=this.s
  const x=this.x,y=this.y,left=x-side/2,top=y-side/2
  g.save();g.fillStyle='rgba(8,14,18,.957)';g.fillRect(0,0,width,height)
  this.paint(g,x,y,side,scale,this.cx,this.cz,true)
  font(g,11,700);g.textAlign='center';g.fillStyle='#cbc9bd';g.textBaseline='middle'
  for(let i=0;i<8;i++){
   let [a,b]=this.point(i*1000-3500,i*1000-3500)
   if(Math.abs(a-x)<side*.5)g.fillText('ABCDEFGH'[i],a,top*.5)
   if(Math.abs(b-y)<side*.5){g.fillText((i+1)+'',left-10,b);g.fillText((i+1)+'',left+side+10,b)}
  }
  g.save();shadow(g)
  const size=[1000,500,250,100,50,25,10,5].find(m=>m*scale<=min(128,side*.28))||5
  const right=x+side/2-12,bottom=y+side/2-12
  g.strokeStyle=white;g.lineWidth=2;path(g,right-size*scale,bottom,right,bottom)
  g.fillStyle=white;g.textAlign='right';g.fillText(size===1000?'1 km':size+' m',right,bottom-11)
  g.textAlign='left'
  if(s.waypoint)g.fillText('◆  '+formatDistance(hypot(s.x-s.waypoint[0],s.z-s.waypoint[1])),left+13,bottom-5)
  g.restore();g.restore()
 }
}
