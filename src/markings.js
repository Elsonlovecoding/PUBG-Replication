import * as T from 'three'
import {rand,PI,sin,cos} from './math.js'
// UV decals conform to the actual curved airframe. The serial and insignia
// are fictional markings, generated once and shared by both sides.
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d')
 draw(g)
 const random=rand(85)
 for(let i=0;i<w*h*.006;i++)g.clearRect(random()*w,random()*h,random()*4,random()*3)
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function stamp(t,point,n=1){
 let g=new T.PlaneGeometry(1,1,n,n),uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)g.attributes.position.setXYZ(i,...point(uv.getX(i),uv.getY(i)))
 const mat=new T.MeshBasicMaterial({map:t,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})
 let mesh=new T.Mesh(g,mat);mesh.renderOrder=3;return mesh
}
function insignia(g,cx,cy,r){
 g.save();g.translate(cx,cy);g.scale(r,r)
 g.fillStyle='#263032';g.beginPath();g.arc(0,0,1,0,PI*2);g.fill()
 g.strokeStyle='#b0ac95';g.lineWidth=.043;g.beginPath();g.arc(0,0,.919,0,PI*2);g.stroke()
 g.fillStyle='#c99b48'
 for(let j of [-1,1]){
  g.beginPath();g.moveTo(.048*j,.482);g.lineTo(.831*j,-.378);g.lineTo(.33*j,-.245)
  g.lineTo(.042*j,.012);g.closePath();g.fill()
 }
 g.fillStyle='#cdc7af';g.beginPath();g.moveTo(0,-.618);g.lineTo(.16,-.303);g.lineTo(0,-.063);g.lineTo(-.16,-.303);g.closePath();g.fill()
 g.restore()
}
const serial=(g,text,x,y,w,em)=>{
 g.font='900 '+em+'px Helvetica,Arial,sans-serif';g.textAlign='center'
 g.fillStyle='#202827';g.fillText(text,x,y,w)
}
export function livery(group,tail,wings){
 const fin=texture(512,512,g=>{
   serial(g,'KS',256,131,260,115)
   serial(g,'27',256,404,438,353)
   g.fillRect(72,433,368,9)
   serial(g,'A I R L I F T',256,501,344,52)
   g.clearRect(152,147,7,275);g.clearRect(353,147,7,275)
 })
 for(let side of [-1,1]){
  const pt=(u,v)=>{
   let h=.135+v*.477,p=tail(side,h,.42)
   return [p[0]+side*.027,p[1],14.13-side*(u-.5)*2.18]
  }
  group.add(stamp(fin,pt))
 }
 const stencil=texture(512,128,g=>{
   g.fillStyle='#252e2c';g.fillRect(0,0,512,128)
   g.fillStyle='#dcc28a';g.fillRect(0,0,512,5);g.fillRect(0,123,512,5)
   g.font='800 70px Helvetica,Arial,sans-serif';g.textAlign='center'
   g.fillText('RAMP   02',256,91,456)
 })
 const stripe=texture(512,256,g=>{
   g.fillStyle='#dad1ad';g.textAlign='center'
   g.font='800 66px Helvetica,Arial,sans-serif';g.fillText('KEEP   CLEAR',256,87,490)
   for(let i=-1;i<=1;i+=2){
    g.beginPath();g.moveTo(256,223);g.lineTo(256+i*232,149);g.lineTo(256+i*232,110);g.lineTo(256,181);g.closePath();g.fill()
   }
 })
 group.add(stamp(stripe,(u,v)=>[(u-.5)*1.142,-1.367,8.756+(.5-v)*.846]))
 for(const side of [-1,1])group.add(stamp(stencil,(u,v)=>[side*1.614+(u-.5)*.466,.245+v*.120,7.416]))
 for(let i=0;i<2;i++){
  const data=texture(768,256,g=>{
   if(i===0){
    serial(g,'KS  027',384,209,718,220)
    for(let j=0;j<6;j++)g.clearRect(102+j*111,0,5,256)
   }else{
    g.fillStyle='#353e38'
    for(let j of [-1,1])for(let l=0;l<3;l++)g.fillRect(384+j*68,78+l*39,j*(246-l*26),29)
    insignia(g,384,128,123)
   }
  })
  const profile=wings[i],side=i===0?-1:1
  group.add(stamp(data,(u,v)=>{
   const fraction=.752+side*(u-.5)*.191
   const chord=.399+(.5-v)*.324
   const h=Math.pow(Math.max(0,sin(Math.pow(chord,.72)*PI)),.64)
   let p=profile(fraction,chord,h)
   p[1]+=.024
   return p
  },14))
 }
}
// Four pitched blades remain visible edge-on. A separate translucent
// shutter sweep integrates part of a revolution without a full-frame blur.
export function blades(){
 const points=[],colors=[],indices=[]
 for(let i=0;i<4;i++){
  const a=i*PI*.5
  let n=0
  for(let [r,u,dx,dz,s] of [[.221,0,.052,.094,.141],[.459,.047,.144,.107,.169],[.869,.06,.178,.086,.14],[1.44,.071,.144,.072,.131],[2.06,.01,.097,.056,.151],[2.116,-.024,.082,.043,.604],[2.231,-.093,.044,.036,.858]]){
    const j=points.length/3
    for(let side of [-1,1]){
     let x=u+dx*side
     points.push(x*cos(a)-r*sin(a),x*sin(a)+r*cos(a),dz*side)
     colors.push(s,s*(r>2.1?.794:1.086),s*(r>2.1?.341:1.051))
    }
    if(n++)indices.push(j-2,j-1,j,j,j-1,j+1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices)
 return [geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.252,depthWrite:false,side:T.DoubleSide})]
}
export function rotor(){
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d');g.translate(256,256)
 for(let j=0;j<4;j++){
  for(let a=0;a<64;a++){
   const phi=a*.0117
   g.strokeStyle='rgba(24,29,29,'+(.07*(1-a/64))+')'
   g.lineWidth=24;g.beginPath();g.moveTo(0,30);g.lineTo(Math.sin(phi)*228,Math.cos(phi)*228);g.stroke()
   g.strokeStyle='rgba(221,176,79,'+(.097*(1-a/64))+')'
   g.lineWidth=19;g.beginPath();g.moveTo(Math.sin(phi)*234,Math.cos(phi)*234);g.lineTo(Math.sin(phi)*249,Math.cos(phi)*249);g.stroke()
  }
  g.rotate(PI*.5)
 }
 g.strokeStyle='rgba(21,28,29,.19)';g.lineWidth=7
 g.beginPath();g.arc(0,0,247,0,PI*2);g.stroke()
 let tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.67,side:T.DoubleSide,depthWrite:false})
}
