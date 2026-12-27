import {min,max,PI,TAU,round,floor,cos,sin,hypot,atan2,wrap,clamp} from './math.js'
import {steering} from './vehicles.js'
import {nameOfState,travel,bearing} from './sim.js'
import {travelPanel} from './destination.js'
import {gridName} from './plan.js'
import {GAME_TITLE} from './title.js'
import {MapView,dot,font,white,ink,gold,marker,formatDistance,shadow,iconPlane} from './chart.js'
const dim='#cbcfc9'
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function text(g,label,x,y,size=13,weight=600,color=white,align='left'){
 font(g,size,weight);g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;g.fillText(label,x,y)
}
function gameTitle(g,x,y,width,size){
 font(g,size,800)
 text(g,GAME_TITLE,x,y,size*min(1,width/g.measureText(GAME_TITLE).width),800)
}
function line(g,x,y,a,b,c=white,size=1){
 g.strokeStyle=c;g.lineWidth=size;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
}
function diamond(g,x,y,r){
 g.save();g.translate(x,y);g.rotate(PI/4);rect(g,-r/2,-r/2,r,r,gold);g.restore()
}
const directions=['N','NE','E','SE','S','SW','W','NW']
function compass(g,cx,top,w,angle,way){
 const deg=(angle*180/PI+360)%360,scale=clamp(w/147,2.6,4.66),width=min(w*.85,624)
 g.save()
 const c=round(deg/5)*5
 for(let i=c-105;i<=c+105;i+=5){
  const idx=(i+360)%360
  const x=cx+(i-deg)*scale,d=Math.abs(x-cx)
  if(d>width*.5)continue
  g.globalAlpha=clamp((width*.5-d)/(width*.129))
  shadow(g)
  let card=idx%45===0
  if(idx%15===0&&d>34){
   const label=card?directions[idx/45]:String(idx)
   text(g,label,x,top+7,card?16:11.7,card?800:600,white,'center')
  }
  let h=card?11:idx%15===0?8:4
  line(g,round(x),top+31-h,round(x),top+31,white,card?2:1.12)
 }
 g.globalAlpha=1;shadow(g,0)
 rect(g,cx-19.5,top-3,39,21,'rgba(18,24,23,.71)')
 text(g,String(round(deg)%360).padStart(3,'0'),cx,top+8,14,750,white,'center')
 g.fillStyle=gold;g.beginPath();g.moveTo(cx-4.5,top+18);g.lineTo(cx+4.5,top+18);g.lineTo(cx,top+24);g.fill()
 if(way!=null){
  const diff=wrap(way-angle)*180/PI
  let x=clamp(diff*scale,-width*.49,width*.49)
  shadow(g);diamond(g,cx+x,top+38,9)
 }
 g.restore()
}
function key(g,label,x,y,scale,fill=false){
 g.save()
 let h=20*scale,w=h*max(1,.56*label.length+.26)
 g.beginPath();g.roundRect(x,y-h*.5,w,h,2.6*scale)
 g.fillStyle=fill?white:'rgba(19,26,28,.41)';g.fill()
 if(!fill){g.strokeStyle='rgba(255,255,251,.884)';g.lineWidth=1.1;g.stroke()}
 shadow(g,0)
 text(g,label,x+w*.5,y+.36,12.5*scale,700,fill?ink:white,'center')
 g.restore()
 return w
}
function stats(g,s,x,y,h,small){
 const v=round(-s.vy*3.6),a=round(s.agl),speed=round(s.speed*3.6)
 const maxA=max(250,Math.ceil((a+34)/250)*250)
 const bottom=y+h
 g.save();shadow(g)
 line(g,x,y,x,bottom,'rgba(252,252,244,.6)',1.18)
 for(let i=0;i<=24;i++)line(g,x,y+i*h/24,x+(i%4===0?8:4),y+i*h/24,'rgba(254,254,246,.81)',1.02)
 const height=h*a/maxA
 line(g,x,bottom-height,x,bottom,white,3.6)
 line(g,x-5,bottom-height,x+12,bottom-height,gold,2)
 text(g,'AGL',x+16,y+2,10.5,600)
 const num=small?20:25
 text(g,String(a),x+15,y+24,num,700)
 text(g,'m',x+20+g.measureText(String(a)).width,y+28,13)
 text(g,'DESCENT',x+16,bottom-30,10.5,600)
 text(g,String(max(0,v)),x+15,bottom-7,num,700)
 text(g,'km/h',x+20+g.measureText(String(max(0,v))).width,bottom-4,11,500)
 if(!small)text(g,'→  '+speed+' km/h',x+15,bottom+18,11.5,600)
 g.restore()
}
function speedometer(g,s,x,y,narrow){
 const v=s.vehicle,d=v.spec
 const speed=round(Math.abs(v.speed)*3.6)
 const gear=v.speed<-.2?'R':v.swimming?'SEA':d.air?(v.airborne?'AIR':'TAXI'):v.braking?'BRAKE':v.lights?'BEAM':'D'
 g.save();g.translate(x,y);if(narrow)g.scale(.834,.834)
 const grad=g.createLinearGradient(-15,0,179,0)
 grad.addColorStop(0,'rgba(4,12,18,.58)');grad.addColorStop(1,'rgba(8,11,12,0)')
 rect(g,-15,-48,195,75,grad)
 shadow(g);text(g,d.name.toUpperCase(),0,-34,10.6,700)
 text(g,String(speed),-1,-7,33,800)
 const left=g.measureText(String(speed)).width+6
 text(g,'km/h',left,-1,12,550)
 text(g,gear,left+39,-2,11.4,750,v.braking?'#ff9766':gold)
 for(let k=0;k<22;k++){
  const fill=k/22<=v.rpm
  rect(g,k*5.69,14,4.4,k>17?6:4,fill?k>17?gold:white:'rgba(250,255,255,.28)')
 }
 if(d.air){
  const delta=round(s.vy)
  text(g,round(s.agl)+' m AGL',0,-61,13,700)
  text(g,(delta>0?'+':'')+delta+' m/s',86,-61,11.7,700,gold)
 }
 g.restore()
}
const controls=[
 ['F','Exit / deploy'],['W A S D','Move / steer'],['SHIFT','Sprint / boost'],['S','Brake / reverse'],['SPACE','Jump / climb'],['C','Crouch / land'],['Q','Walk slowly'],['ALT','Free look'],['V / O','View / overhead'],['M','Map / teleport'],['B','Vehicle menu'],['T','Change light'],
 ['E','Board / pilot'],['L','Lights'],['DRAG','Look around'],['WHEEL','Zoom'],['[  ]','Sensitivity'],['G','Graphics'],['U','Sound'],['X','Fullscreen'],['R','New flight'],['H','Controls'],['I','Hide HUD'],['ESC','Pause / resume']
]
export class Hud{
 constructor(root,sim,input,api,world,chunks){
  this.root=root;this.canvas=root.querySelector('#display');this.g=this.canvas.getContext('2d')
  this.sim=sim;this.input=input;this.api=api;this.hits=[];this.touch=matchMedia('(pointer: coarse)').matches
  this.map=new MapView(root,world,sim,chunks);this.map.bind(api)
  this.destination=travelPanel(root,this.map,api,input)
  this.noticeTime=0;api.notice=label=>{this.notice=label;this.noticeTime=performance.now()+1900}
  api.tap=e=>{
   const [x,y]=this.map.coordEvent(e)
   if(input.locked)return false
   for(let a of this.hits){
    if(input.map!==a.map)continue
    if(x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h){a.click(e);return true}
   }
   return false
  }
  this.amount=0
 }
 resize(w,h){
  this.width=w;this.height=h;let r=min(2,window.devicePixelRatio||1)
  this.canvas.width=round(w*r);this.canvas.height=round(h*r)
  this.g.setTransform(r,0,0,r,0,0);this.map.dimensions(w,h)
 }
 button(x,y,w,h,click){
  this.hits.push({x,y,w,h,click,map:this.input.map})
 }
 badge(x,y,keyName,label,click,large=false){
  const g=this.g,scale=large?1.35:this.width<610?.85:1
  g.save();shadow(g)
  const sw=key(g,keyName,x,y,scale,large)
  font(g,large?17:this.width<610?11:12.5,large?800:600)
  let end=x+sw+8+g.measureText(label).width
  g.textAlign='left';g.textBaseline='middle';g.fillStyle=white
  g.fillText(label,x+sw+8,y+.62)
  this.button(x-7,y-22,end-x+16,44,click)
  g.restore()
  return end+21
 }
 panel(label,sub,buttons){
  const g=this.g,w=this.width,h=this.height,x=w/2,y=h/2
  rect(g,0,0,w,h,'rgba(10,16,18,.675)')
  text(g,label,x,y-39,min(28,w*.068),800,white,'center')
  text(g,sub,x,y-5,min(14,w*.035),500,'#e5e6dc','center')
  let step=min(w*.399,148)
  buttons.forEach(([name,click],i)=>{
   let cx=x+step*(i-(buttons.length-1)/2)
   rect(g,cx-step/2+4,y+24,step-8,39,i?white:gold)
   text(g,name,cx,y+44,13,700,ink,'center')
   this.button(cx-step/2,y+21,step,46,click)
  })
 }
 drawHelp(){
  let w=this.width,h=this.height,g=this.g,x=w*.5,y=h*.5
  const width=min(w-19,502),height=min(h-12,468)
  const left=x-width*.5,top=y-height*.5,step=(height-104)/(this.touch?11:12)
  rect(g,0,0,w,h,'rgba(9,14,13,.32)');rect(g,left,top,width,height,'rgba(12,19,22,.915)')
  const small=w<487
  text(g,'CONTROLS',left+17,top+23,16,800)
  text(g,'H   ×',left+width-16,top+23,13,700,gold,'right')
  const toggle=(this.touch?'':'T   ')+this.api.skyName()+'  ›'
  const sw=small?111:142
  rect(g,x-sw*.5,top+9,sw,27,'rgba(201,212,219,.129)')
  text(g,toggle,x,top+22,small?10:12,700,gold,'center')
  this.button(x-sw*.5,top+2,sw,41,()=>this.api.sky())
  line(g,left+15,top+43,left+width-15,top+43,'rgba(255,255,242,.29)')
  if(this.touch){
   const gestures=[
    ['Drag','Look around'],['Arrows','Walk, swim or steer'],['Jump','Exit the plane or jump on foot'],
    ['Deploy','Open parachute'],['Hold ▼','Brake under canopy'],['Low','Toggle crouch'],
    ['View / Top','Switch view or look down'],['Map','Tap minimap to open'],['Tap map','Teleport or set a waypoint'],['Fleet','Choose a vehicle'],['In flight','Hold Rise or Land']
   ]
   gestures.forEach(([name,label],i)=>{
    let b=top+(i+.5)*step+44
    text(g,name,left+17,b,12,700,gold);text(g,label,left+(small?95:140),b,small?12:13,500)
   })
  }else controls.forEach(([name,label],i)=>{
   let a=left+(i>=12?width/2:0)+(small?7:18),b=top+(i%12+.5)*step+44
   text(g,name,a,b,small?9.2:11,700,gold);text(g,label,a+(small?44:72),b,small?10.5:13,500)
  })
  const buttons=[[this.api.mode?.()||'Auto',()=>this.api.quality()],[this.api.muted()?'Unmute':'Mute',()=>this.api.mute()],['Restart',()=>this.input.askRestart()],['Resume',()=>this.input.resume()]]
  const weights=[0,.32,.53,.75,1]
  buttons.forEach(([label,action],i)=>{
    let a=left+7+(width-14)*weights[i],b=left+7+(width-14)*weights[i+1]
    rect(g,a+2,top+height-47,b-a-4,36,i===3?gold:'rgba(216,231,232,.123)')
    text(g,label,(a+b)*.5,top+height-29,small?10.3:12,600,i===3?ink:white,'center')
    this.button(a,top+height-51,b-a,44,action)
  })
  this.button(0,0,w,h,()=>this.input.toggleHelp())
 }
 drawMap(){
  const g=this.g,w=this.width,h=this.height,map=this.map,s=this.sim
  map.full(g,w,h)
  const side=map.side,left=map.x-side/2,top=map.y-side/2,close=()=>this.input.toggleMap()
  const wide=left>=184
  if(wide){
   const x=clamp((left-220)/2,16,86)
   gameTitle(g,x,48,left-2*x,clamp(left*.112,21,30))
   text(g,'8 × 8 KM',x,76,12,750,gold)
   line(g,x,99,left-x,99,'#526164')
   text(g,'CURRENT GRID',x,124,11,700,dim)
   text(g,gridName(s.x,s.z),x,151,24,800)
   text(g,nameOfState[s.state],x,177,14,500)
   if(h>418){
    text(g,'WAYPOINT',x,226,11,700,dim)
    text(g,s.waypoint?gridName(...s.waypoint):'—',x,252,20,700,gold)
    if(s.waypoint)text(g,formatDistance(hypot(s.x-s.waypoint[0],s.z-s.waypoint[1])),x,276,13,600)
   }
   if(!map.choice){
    const bx=w-left+x,by=h*.5-110,edge=w-x
    text(g,'MAP CONTROLS',bx,by,11.5,750,dim)
    const items=this.touch?[['Tap','Teleport'],['Drag','Move map'],['Pinch','Zoom']]:[['Click','Teleport'],['Right click','Waypoint'],['Drag','Move map'],['Scroll','Zoom'],['Space','Center'],['Delete','Clear']]
    items.forEach(([key,action],i)=>{
     const y=by+31+i*32
     text(g,action,bx,y,13,700,i===0?gold:white)
     text(g,key,edge,y,12,550,dim,'right')
    })
   }
   this.badge(x,h-42,'M','Close map',close)
  }else{
   if(top>92){
    gameTitle(g,18,28,w-106,20)
    text(g,'8 × 8 KM',w-19,28,11,700,gold,'right')
   }
   if(!map.choice&&top>69)text(g,this.touch?'Tap to teleport or mark':'Click to teleport   ·   Right click to mark',w/2,map.y+side/2+22,12,650,white,'center')
  }
  const bottom=top>86?min(h-25,map.y+side/2+68):h-23
  const a=['−','+','Center',map.atlas.streets?'Original':'Streets','Clear','Close']
  const cmds=[()=>map.changeZoom(.66),()=>map.changeZoom(1.5),()=>this.api.mapKey('Space'),()=>this.api.mapKey('KeyI'),()=>this.api.mapKey('Delete'),close]
  const step=min(w/a.length,74)
  a.forEach((label,i)=>{
   const x=w/2+(i-2.5)*step
   text(g,label,x,bottom,i<2?20:step<57?12:13,700,i===5?gold:white,'center')
   this.button(x-step/2,bottom-22,step,44,cmds[i])
  })
  if(!wide&&top<=69&&!map.choice){
   g.save();shadow(g)
   text(g,(this.touch?'Tap':'Click')+' to teleport',w/2,map.y+side/2-20,12,700,gold,'center')
   g.restore()
  }
 }
  draw(debug,dt){
  const g=this.g,w=this.width,h=this.height,s=this.sim,i=this.input
  g.clearRect(0,0,w,h);this.hits.length=0
  let small=w<690||h<463,pad=small?14:26,cy=h/2,cx=w/2
  const compact=this.touch&&h<476
  const side=round(clamp(min(h*.263,w*.201),small?92:128,223))
  const mapTop=__EMBED__||w<1010?51:19
  const top=small?9:20
  const wp=s.waypoint,way=wp?atan2(wp[0]-s.x,s.z-wp[1]):null
  this.amount=clamp(this.amount+(i.map?1:-1)*dt*10)
  if(i.clean&&!i.map&&!i.frozen&&this.amount===0){
   if(performance.now()<this.noticeTime){g.save();shadow(g);text(g,this.notice,cx,top+34,13,650,white,'center');g.restore()}
   return
  }
  if(this.amount<1){
   g.save()
   const shade=g.createLinearGradient(0,0,0,h)
   shade.addColorStop(0,'rgba(7,17,20,.223)');shade.addColorStop(.15,'rgba(7,15,15,0)')
   shade.addColorStop(.79,'rgba(7,15,15,0)');shade.addColorStop(1,'rgba(7,12,13,.267)')
   rect(g,0,0,w,h,shade)
   compass(g,cx,top,w,s.yaw,way)
   if(wp){
    const diff=wrap(way-s.yaw)
    let px=clamp(cx+diff/(PI*.44)*cx,32,w-pad-side-35)
    const distance=hypot(wp[0]-s.x,wp[1]-s.z)
    g.save();shadow(g)
    marker(g,px,top+69,.76)
    text(g,formatDistance(distance),px,top+77,11.5,700,gold,'center');g.restore()
   }
   if(s.vehicle){
    const upper=this.touch||small
    speedometer(g,s,pad,upper?(s.vehicle.spec.air?119:98):h-pad-76,upper)
   }else if(!s.cabin&&!s.onFoot){
    if(compact){
     g.save();shadow(g)
     const by=wp?107:79
     text(g,round(s.agl)+' m AGL',pad,by,13,700)
     text(g,'↓  '+round(max(0,-s.vy*3.6))+' km/h',pad,by+19,12,600)
     g.restore()
    }else stats(g,s,pad+5,cy-min(114,h*.158),min(226,h*.316),small)
   }
   if(s.cabin||s.state==='FREEFALL'){
    const label=s.cabin?'JUMP':'DEPLOY'
    const dock=compact&&!s.cabin&&w<552
    const y=dock?h-139:h*(w<560?.652:.733)
    font(g,17,800)
    const sw=35+g.measureText(label).width
    const x=dock?w-pad-sw:cx-sw/2
    let grad=g.createLinearGradient(x-34,0,x+sw+34,0)
    grad.addColorStop(0,'rgba(11,19,22,0)');grad.addColorStop(.27,'rgba(11,19,22,.54)');grad.addColorStop(.72,'rgba(11,19,22,.54)');grad.addColorStop(1,'rgba(11,19,22,0)')
    rect(g,x-34,y-18,sw+68,36,grad)
    this.badge(x,y,'F',label,()=>s.action(),true)
   }else if(s.state==='PARACHUTE_OPENING'){
    g.save();shadow(g);text(g,'OPENING',cx,h*(compact?.47:.708),12,700,white,'center');g.restore()
   }
   const nearby=s.onFoot&&s.fleet?.beside()
   if(nearby){
    const v=nearby
    const prompt=v.spec.boat?'Board':v.spec.air?'Pilot':'Drive'
    const narrow=w<527
    this.badge(pad,this.touch?h-176:h-(small?113:84),'F',prompt+(narrow?'':'  '+v.spec.name),()=>s.action())
   }
   this.map.mini(g,w-pad-side*.5,mapTop+side*.5,side)
   this.button(w-pad-side-3,mapTop-3,side+6,side+6,()=>i.toggleMap())
   if(!this.touch){
    let y=h-pad-9
    if(s.cabin&&!small&&w>709){
     g.save();shadow(g);iconPlane(g,pad+10,y-40,.42,.7)
     text(g,'IN FLIGHT',pad+31,y-46,11.5,700)
     text(g,'1,500 m   ·   324 km/h',pad+31,y-29,11.2,500,white)
     g.restore()
    }
    const terse=w<631
    let end=this.badge(pad,y,'V',terse?'View':s.first?'Third person':'First person',()=>{s.first=!s.first})
    end=this.badge(end,y,'M','Map',()=>i.toggleMap())
    end=this.badge(end,y,'B',terse?'Fleet':'Vehicles',()=>this.api.openFleet?.())
    let next=pad
    if(w-pad-end>(terse?55:92))end=this.badge(end,y,'H',terse?'Help':'Controls',()=>i.toggleHelp())
    else next=this.badge(next,y-44,'H','Help',()=>i.toggleHelp())
    if(s.cabin||s.vehicle){
     const topLabel=i.boom.overhead?'Follow':terse?'Top':'Overhead'
     if(w-pad-end>(terse?72:106))end=this.badge(end,y,'O',topLabel,()=>i.boom.toggleOverhead(s))
     else next=this.badge(next,y-44,'O',topLabel,()=>i.boom.toggleOverhead(s))
     const action=s.cabin?'Pilot':s.vehicle.airborne?'Bail out':'Exit'
     const command=()=>s.fleet.interact(true)
     if(w-pad-end>80)end=this.badge(end,y,'E',action,command)
     else this.badge(next,y-44,'E',action,command)
    }
    let hint=''
    if(!i.focused)hint='Click to focus  ·  Drag to look'
    else if(s.vehicle&&s.age<11)hint=steering(s.vehicle.spec)
    else if(s.cabin&&s.time<4&&!i.locked)hint='Drag to look around'
    else if(s.diving&&s.airtime<6)hint='WASD  Steer    Shift  Dive'
    else if(s.chute&&s.age<6)hint='A / D  Turn    S  Brake'
    else if(s.onFoot&&s.age<8)hint=s.swimMode?'WASD  Swim':'WASD  Move    Shift  Sprint'
    if(hint){
     g.save();shadow(g);font(g,12,500)
     let half=g.measureText(hint).width/2
     let x=clamp(cx,end+half,w-pad-8-half)
     if(x>=end+half&&w>=585)text(g,hint,x,y,12,500,white,'center')
     else if(!i.focused&&s.cabin&&w>=399)text(g,'Click to focus  ·  Drag to look',w-pad,h-pad-51,11.5,600,white,'right')
     else if(s.vehicle&&w>632)text(g,hint,w-pad,h-pad-51,11.5,600,white,'right')
     g.restore()
    }
   }else this.mobile()
   if(s.onFoot&&s.crouch){shadow(g);text(g,'CROUCHED',pad,this.touch?top+56:h-pad-(small?92:45),11,700,gold)}
   if(performance.now()<this.noticeTime){g.save();shadow(g);const length=small?min(12,w/(this.notice.length*.63)):13;text(g,this.notice,cx,small?cy:top+96,length,600,white,'center');g.restore()}
   g.restore()
  }
  if(this.amount>0){
   g.save();g.globalAlpha=this.amount
   if(i.map){this.hits.length=0;this.drawMap()}
   else {const keep=this.hits.length;this.drawMap();this.hits.length=keep}
   g.restore()
  }
  this.destination(w,h)
  if(i.debug&&!i.map)this.diagnostics(debug)
  if(i.help&&!i.map){this.hits.length=0;this.drawHelp()}
  if(i.paused||i.confirm){
   this.hits.length=0
   if(i.confirm)this.panel('Restart flight?','Return to the aircraft at the start of the route.',[['Restart',()=>i.restart()],['Cancel',()=>{i.confirm=false}]])
   else{
    this.panel('Paused',GAME_TITLE+'   /   '+gridName(s.x,s.z),[['Resume',()=>i.resume()],['Controls',()=>i.toggleHelp()]])
    this.button(0,0,w,h,()=>i.resume())
   }
  }
 }
 mobile(){
  const w=this.width,h=this.height,s=this.sim,g=this.g
  let button=(label,x,y,fn)=>{
   dot(g,x,y,20,'rgba(10,18,21,.55)','rgba(255,255,255,.5)')
   text(g,label,x,y,11,700,white,'center')
   this.button(x-22,y-22,44,44,fn)
  }
  button('View',w-30,h-31,()=>{s.first=!s.first})
  button('Ⅱ',w-30,h-79,()=>this.input.pause())
  button('Fleet',w-78,h-31,()=>this.api.openFleet?.())
  if(s.cabin)button('Pilot',79,h-31,()=>s.fleet.interact(true))
  if(s.cabin)button(this.input.boom.overhead?'Back':'Top',31,h-31,()=>this.input.boom.toggleOverhead(s))
  const hold=k=>e=>{
   this.input.hold(e,k)
  }
  if(!s.cabin){
   for(let [key,label,dx,dy] of [['W','▲',0,-1],['S','▼',0,1],['A','◀',-1,0],['D','▶',1,0]])button(label,72+dx*45,h-76+dy*45,hold('Key'+key))
   if(s.vehicle){
    const air=s.vehicle.spec.air
    button('Exit',w-78,h-79,()=>s.fleet.interact(true))
    button(this.input.boom.overhead?'Back':'Top',w-30,h-127,()=>this.input.boom.toggleOverhead(s))
    button(air?'Rise':'Brake',166,h-77,hold('Space'))
    button(air?'Land':'Lights',166,h-123,air?hold('KeyC'):()=>{s.vehicle.lights=!s.vehicle.lights;s.vehicle.overrideLights=true})
   }
   if(!s.chute)button(s.vehicle?'Boost':s.onFoot?'Run':'Dive',166,h-31,hold('ShiftLeft'))
   if(s.onFoot){button('Jump',166,h-77,()=>s.jump());button('Low',166,h-123,()=>s.duck())}
  }
 }
 diagnostics(data){
  if(!data)return
  const g=this.g,small=this.height<530,w=small?212:257,h=small?min(12,(this.height-80)/18):15
  const rows=data.split('\n')
  g.save();rect(g,8,48,w,rows.length*h+18,'rgba(8,16,18,.848)')
  g.textAlign='left';g.textBaseline='middle';g.font=(small?9.6:11.5)+'px ui-monospace,Menlo,monospace'
  rows.forEach((a,i)=>{g.fillStyle=i===0||i===6?gold:white;g.fillText(a,17,63+i*h)})
  g.restore()
 }
}
