import * as T from 'three'
import {Shell,CHROME,SEAT,RUBBER,LAMP,black,vinyl,alloy,steel,cream,amber,red} from './chassis.js'
import {IRON} from './geometry.js'
import {layout,roadDials} from './dashboard.js'
import {consoleAxis,marinePanel} from './marine-helm.js'
import {avionics} from './avionics.js'
import {transfer} from './daylight.js'
import {sin,cos,abs,round,PI,TAU,clamp} from './math.js'

export function yoke(){
 const k=new Shell()
 for(let i=0;i<3;i++){
  const a=TAU*i/3,p=(r,x=0,d=0)=>[x,-r*cos(a+d),r*sin(a+d)]
  k.bar(p(.036),p(.16),.024,vinyl,RUBBER,7)
  k.bar(p(.041,-.022),p(.147,-.017),.009,steel,CHROME,5)
  if(i!==0)for(let j=0;j<3;j++)k.bar(p(.071+j*.013,-.026,-.115),p(.071+j*.013,-.026,.126),.005,black,SEAT,5)
 }
 k.tube([-.048,0,0],[-.026,0,0],.063,.074,black,RUBBER,20)
 k.tube([-.053,0,0],[-.048,0,0],.018,.018,alloy,CHROME,12)
 k.tube([-.054,0,0],[-.053,0,0],.014,.014,steel,CHROME,12)
 k.bar([-.056,0,-.009],[-.056,0,.009],.003,cream,LAMP)
 return k.geometry()
}
export function controlColumn(){
 const k=new Shell()
 k.tube([.029,0,0],[-.027,0,0],.063,.052,black,SEAT,16)
 k.tube([-.027,0,0],[-.031,0,0],.034,.032,alloy,CHROME,16)
 for(const s of [-1,1]){
  k.bar([0,0,.034*s],[-.045,-.042,.145*s],.026,steel,CHROME,12)
  k.bar([-.045,-.042,.145*s],[-.079,.12,.145*s],.024,vinyl,RUBBER,12)
  for(let i=0;i<4;i++)k.bar([-.059-i*.005,.014+.022*i,.145*s],[-.06-i*.005,.024+.022*i,.145*s],.025,black,RUBBER,12)
  k.box(-.079,.122,.145*s,.053,.043,.052,black,SEAT)
  k.box(-.083,.148,.135*s,.021,.01,.021,s>0?red:cream,LAMP)
  k.box(-.107,.122,.145*s,.008,.017,.031,steel,CHROME)
 }
 return k.geometry()
}

export function pedals(){
 const k=new Shell()
 for(let s of [-1,1]){
  k.bar([0,0,s*.093],[0,.155*s,s*.093],.017,steel,CHROME)
  k.bar([0,.155*s,s*.093],[0,.155*s,s*.179],.018,black,RUBBER)
  k.box(0,.155*s,s*.143,.088,.023,.092,black,IRON)
  k.box(.045,.155*s,s*.143,.012,.017,.056,amber,LAMP)
 }
 return k.geometry()
}
export function flightDeck(d){
 const k=new Shell(),[x,y,z]=d.seat
 k.box(x-.401,y-.491,0,4.336,.15,3.176,vinyl,SEAT)
 const c=x+.384
 k.box(c+.913,y+.023,0,.66,.773,2.615,vinyl,SEAT)
 k.box(c+.841,y+.407,0,.491,.063,2.51,black,RUBBER)
 k.box(x+.16,y-.116,0,2.234,.532,.501,0x292f31,SEAT)
 for(let i=0;i<6;i++){
  const p=i*.054-.135
  k.bar([x+.077,y+.077,p],[x+.265,y+.43,p],.012,alloy,CHROME)
  k.box(x+.257,y+.433,p,.084,.067,.049,black,RUBBER)
 }
 for(let s of [-1,1]){
  k.seat(x,y,z*s,.558)
  if(s===-1)continue
  for(let j=0;j<5;j++){
   const off=(.142+j*.243)*s
   k.box(c+.552,y+.188,off,.053,.397,.208,black,RUBBER)
   for(let n=0;n<3;n++){
    k.box(c+.515,y+.066+n*.092,off,.039,.033,.139,steel,CHROME)
    k.box(c+.491,y+.066+n*.092,off+.03,.012,.017,.039,n===0?0x55ab89:cream,LAMP)
   }
  }
 }
 for(let row=0;row<4;row++){
  const h=y+.047+row*.093
  k.box(c+.509,h,.014,.121,.091,.261,black,RUBBER)
  for(const side of [-1,1])k.tube([c+.473,h,.1*side],[c+.429,h,.1*side],.033,.029,vinyl,RUBBER,12)
  for(let k0=0;k0<6;k0++)k.box(c+.445,h,-.059+k0*.023,.009,.026,.017,k0===row||k0+1===row?0x45936d:steel,k0===row||k0+1===row?LAMP:CHROME)
 }
 k.wheelCenter=[x+.509,y+.277,z]
 k.bar([c+.63,y-.093,z],[x+.542,y+.014,z],.038,vinyl,SEAT,14)
 k.bar([x+.542,y+.014,z],k.wheelCenter,.039,steel,SEAT,14)
 for(let i=0;i<3;i++){
  const u=z-.341+i*.344
  k.box(c+.532,y+.268,u,.058,.353,.342,0x303531,IRON)
  k.box(c+.504,y+.266,u,.042,.304,.321,0x0a1014,SEAT)
  for(const s of [-1,1])for(const side of [-1,1]){
   const v=u+s*.15,h=y+.263+side*.157
   k.tube([c+.495,h,v],[c+.472,h,v],.012,.011,steel,CHROME,7)
   k.bar([c+.47,h-.004,v],[c+.47,h+.004,v],.002,black,RUBBER)
  }
  for(let j=0;j<7;j++){
   const v=u-.121+j*.04
   k.box(c+.49,y+.082,v,.059,.029,.031,black,SEAT)
   k.box(c+.459,y+.085,v,.003,.005,.02,j===3?amber:cream,LAMP)
  }
 }
 for(const side of [-1,1]){
  k.box(c+.697,y+.461,.595*side,.421,.076,1.176,0x293037,SEAT)
  for(let j=0;j<5;j++){
   const u=side*(.119+j*.233)
   k.tube([c+.516,y+.473,u],[c+.442,y+.47,u],.026,.024,black,RUBBER,12)
   k.box(c+.44,y+.477,u,.003,.014,.003,cream,LAMP)
   for(let m=0;m<3;m++)k.box(c+.484,y+.477,u+(.048+m*.034)*side,.008,.014,.024,m===j%3?0x5e9982:steel,m===j%3?LAMP:CHROME)
  }
 }
 return k
}

// Render the live instruments on a dashboard inside the vehicle. The
// canvas is only refreshed when the instruments are visible to the driver.
export class Instruments{
 constructor(){
  const canvas=this.canvas=document.createElement('canvas')
  canvas.width=680;canvas.height=194
  this.g=canvas.getContext('2d')
  const texture=this.texture=new T.CanvasTexture(canvas);texture.anisotropy=4
  this.face=new T.Mesh(new T.PlaneGeometry(.426,.123),new T.ShaderMaterial({
   uniforms:{gauges:{value:texture}},
   vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 tex;
   void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
   fragmentShader:transfer+`
   #include <logdepthbuf_pars_fragment>
   varying vec2 tex;
   uniform sampler2D gauges;
   void main(){
    #include <logdepthbuf_fragment>
    gl_FragColor=vec4(record(texture2D(gauges,tex).rgb*1.149),1.);
   }`}))
  this.face.rotation.set(0,-PI/2,-.359,'ZYX')
 }
 draw(s,parent,hasWheel){
  const v=s.vehicle,d=v.spec
  const bars=d.bike||v.id==='jetski'||v.id==='rickshaw'
  this.face.visible=s.first&&!!(hasWheel||bars)
  if(!this.face.visible)return
  if(parent!==this.face.parent){
   parent.add(this.face)
   const [x,y,z]=d.seat
   const [a,b,r,w]=layout(d)
   this.face.scale.setScalar(w)
   this.face.rotation.z=-r
   this.face.position.set(x+a,y+b,z)
   if(v.id==='jetski')this.face.position.set(x+.491,y+.423,z)
   if(d.boat&&!bars){
    const [u,h,angle]=consoleAxis
    this.face.scale.setScalar(1.254);this.face.rotation.z=-angle
    this.face.position.set(x+u,y+h,z)
   }else if(v.id==='transport'){
    this.face.scale.set(2.427,2.176,1);this.face.position.set(x+.833,y+.266,z);this.face.rotation.z=-.109
   }else if(d.air){
    this.face.scale.set(1.143,1.13,1);this.face.position.set(x+(v.id==='glider'?.552:.60),y+.35,z);this.face.rotation.z=-.123
   }
   this.last=-1
  }
  if(this.last<=s.time&&s.time-this.last<.079)return
  this.last=s.time
  const g=this.g
  const speed=abs(round(v.speed*3.6)),turn=round((v.yaw*180/PI+360)%360)
  g.fillStyle='#091018';g.fillRect(0,0,680,194)
  g.textAlign='center';g.textBaseline='middle'
  if(d.boat){
   marinePanel(g,s,v,turn);this.texture.needsUpdate=true;return
  }
  if(d.air){
   avionics(g,s,v,turn,speed);this.texture.needsUpdate=true;return
  }
  roadDials(g,v,turn)
  this.texture.needsUpdate=true
 }
 dispose(){this.face.removeFromParent();this.texture.dispose();this.face.material.dispose();this.face.geometry.dispose()}
}
