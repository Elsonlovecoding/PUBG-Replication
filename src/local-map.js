import {taxi,aprons,links,taxiZ} from './airfield.js'
import {SIZE,HALF,N,unit,origin,runway} from './plan.js'
import {max,min,abs,rand,range,clamp,hypot} from './math.js'

// The unaltered chart is used at island scale. Street scale has two separate,
// bounded caches to keep meter-scale detail sharp while moving and zooming.
function terrain(w){
 const n=N-1,c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=c.height=n
 const pixels=g.createImageData(n,n),rgb=pixels.data,t=w.grid,m=w.masks,jitter=rand(5477)
 const fields=[[0,0,0],[106,88,60],[86,81,52],[77,66,57],[63,72,51],[94,83,63],[85,87,55]]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*N+i,h=t[k],p=(j*n+i)*4
  let r,v,b,a=(jitter()-.5)*14
  if(h>0){
   const slope=clamp((t[k+1]+t[k+N]-2*h)*.128,-.65,.62)
   const wet=m[k*4]/255,forest=m[k*4+1]/255,field=m[k*4+2]>>5
   const sand=range(5,0,h)
   a+=57*slope+57*sand-forest*15
   if(field&&field<7){[r,v,b]=fields[field]}
   else {
    const alt=range(80,205,h)
    r=83-wet*22+alt*29;v=87-wet*9+alt*13;b=65-wet*4+alt*28
   }
   const q=((j>>1)*1025+(i>>1))*4
   const lot=w.cover[q+2]/255,slab=w.cover[q+3]/255
   r+=lot*19+slab*3;v+=lot*8+slab*7;b+=lot*6+slab*24
   if(h%25<max(.17,abs(slope)*2.2))a-=13
  }else{
   const depth=range(-35,0,h)
   r=5+depth*7;v=27+depth*77;b=42+depth*68
   a*=.55
   if(h>-1.8)a+=16
  }
  rgb[p]=r+a;rgb[p+1]=v+a;rgb[p+2]=b+a;rgb[p+3]=255
 }
 g.putImageData(pixels,0,0)
 return c
}
const roofs=['#e1c594','#cd986d','#d8b38c','#bd8261','#cac3ab','#de9973','#e6c49b']
const props={chapel:'#cdbd9e',planter:'#5a6641',freight:'#816c55',vault:'#828363',jetty:'#aa9377',court:'#598477',range:'#908264',conveyor:'#b39678',wire:'#464a4b',pale:'#baac88',ancient:'#8d7b62',transformer:'#94876b',walk:'#817e70',entry:'#918b7a',quay:'#908e7e',crane:'#ffc36c',container:'#b27452',barrier:'#504a42',fence:'#4c4134',yard:'#665d51',tank:'#c1b498',stack:'#e1baa1',radar:'#ddd7c6',beacon:'#e9e2d1',control:'#e7d9b8',tower:'#ccb473',cooling:'#cbc4a9',arrayTower:'#b6926f',waterTower:'#b7997a',radio:'#b1ab95',rock:'#817a6c',wall:'#72675c'}
const circles=new Set(['cooling','tank','stack','radar','beacon','control','radio','waterTower','rock'])
function building(g,b,fine){
 const {w,d}=b
 g.save();g.translate(b.x,b.z);g.rotate(b.a)
 const x=-w*.5,z=-d*.5
 g.fillStyle='#251f1eba';g.fillRect(x+.14,z+.2,w+b.floors*1.11,d+b.floors*1.33)
 g.fillStyle=b.kind==='ruin'?'#8a7e70':b.door>2?'#c5c2ac':b.rise?roofs[b.seed%7]:'#ded6b9'
 g.fillRect(x,z,w,d);g.lineWidth=fine?.5:.89;g.strokeStyle='#37382f';g.strokeRect(x,z,w,d)
 if(b.rise){
   g.fillStyle='#68463169';g.fillRect(x,0,w,d*.5)
   g.fillStyle='#ffebcd88';g.fillRect(x,-.22,w,.37)
 }else if(b.kind!=='ruin'&&fine){
   g.fillStyle='#8e8373';g.fillRect(x+1.3,z+1.23,3.6,2.4)
 }
 if(fine){
  g.fillStyle='#fff7e2';g.fillRect(-b.door/2,-z-.475,b.door,1.04)
  g.fillStyle='#463829';g.fillRect(-b.door/2,-z+.55,b.door,.53)
 }
 g.restore()
}
function feature(g,p,fine){
 const tint=props[p.kind]
 if(!tint||!fine&&p.w<2.35)return
 g.save();g.translate(p.x,p.z);g.rotate(p.a);g.fillStyle=tint
 if(circles.has(p.kind)){
  const r=p.w*.5
  g.beginPath();g.arc(0,0,r,0,6.284);g.fill()
  if(r>3){
   g.lineWidth=.84;g.strokeStyle='#2d3027';g.stroke()
   g.beginPath();g.arc(0,0,r*.64,0,6.284)
   g.fillStyle=p.kind==='cooling'?'#27231f':'#847962';g.fill()
  }
 }else{
  const x=-p.w*.5,y=-p.d*.5
  g.fillRect(x,y,p.w,p.d)
  if(p.kind==='container'||p.kind==='quay'){g.lineWidth=.43;g.strokeStyle='#403a32';g.strokeRect(x,y,p.w,p.d)}
 }
 g.restore()
}
export class Atlas{
 constructor(w,chunks){
  this.w=w;this.chunks=chunks
  this.source=new Image()
  this.source.src=__CHART__
  this.ready=this.source.decode()
  this.base=terrain(w)
  this.paths=w.roads.map(({width,path,bridge})=>{
   const line=new Path2D()
   for(const [x,z] of path)line.lineTo(x,z)
   return {width,line,bridge}
  })
  this.tiles=[{},{},{}];this.streets=false
 }
 paint(g,x,z,side,scale,cx,cz,mode){
  const alpha=mode===2||this.streets?1:0
  if(alpha<1){
   const n=this.source.naturalWidth
   g.drawImage(this.source,x-((origin+.5)*unit+cx)*scale,z-((origin+.5)*unit+cz)*scale,n*unit*scale,n*unit*scale)
  }
  if(!alpha)return 0
  const tile=this.tiles[mode],span=side/scale
  if(!tile.canvas||span>tile.span||span<tile.span*.46||max(abs(cx-tile.x),abs(cz-tile.z))>(tile.span-span)*.5)
   this.render(tile,cx,cz,span*1.46,mode===1?min(1860,Math.ceil(side*2.42)):min(694,Math.ceil(side*3.3)))
  const size=tile.span*scale
  g.save();g.globalAlpha*=alpha
  g.drawImage(tile.canvas,x+(tile.x-cx)*scale-size*.5,z+(tile.z-cz)*scale-size*.5,size,size)
  g.restore()
  return alpha
 }
 render(tile,x,z,span,n){
  const canvas=tile.canvas??=document.createElement('canvas')
  if(canvas.width!==n)canvas.width=canvas.height=n
  Object.assign(tile,{x,z,span})
  const scale=n/span,g=canvas.getContext('2d'),fine=scale>1.38
  g.setTransform(scale,0,0,scale,n*.5-x*scale,n*.5-z*scale)
  g.fillStyle='#051724';g.fillRect(x-span,z-span,span*2,span*2)
  g.drawImage(this.base,-HALF,-HALF,SIZE,SIZE)
  const visible=this.chunks.filter(t=>abs(t.x-x)<span*.5+292&&abs(t.z-z)<span*.5+292)
  const t=this.w.trees
  for(const block of visible)for(const k of block.trees){
    const u=t[k],v=t[k+2],r=t[k+3]*(t[k+4]>1?.23:.31)
    if(abs(u-x)>span*.5+9||abs(v-z)>span*.5+9||r<1&&!fine)continue
    g.fillStyle='#121f1b90'
    if(scale<.51){g.fillRect(u-r,v-r,2*r,2*r);continue}
    g.beginPath();g.arc(u+r*.45,v+r*.45,r*1.14,0,6.284);g.fill()
    g.fillStyle=t[k+4]<2?(t[k+5]<.46?'#414d32':'#4e5c38'):'#2a422e'
    g.beginPath();g.arc(u,v,r,0,6.284);g.fill()
    if(fine){g.fillStyle='#97a3646a';g.beginPath();g.arc(u-r*.23,v-r*.32,r*.56,0,6.284);g.fill()}
  }
  g.lineJoin='round';g.lineCap='round'
  for(let pass=0;pass<2;pass++)for(const {line,width,bridge} of this.paths){
    g.strokeStyle=pass?bridge?'#ada69c':width>7?'#e0dbcb':width>4?'#b3ab9c':'#968670':'rgba(31,29,21,.86)'
    g.lineWidth=width+(pass?0:1.33)
    g.stroke(line)
  }
  if(fine){
   g.setLineDash([3,6]);g.lineWidth=.28;g.strokeStyle='#7e776b'
   for(const p of this.paths)if(p.width>7)g.stroke(p.line)
   g.setLineDash([])
  }
  g.fillStyle='#87877b'
  for(const [x,z,w,d] of taxi)g.fillRect(x-w/2,z-d/2,w,d)
  g.fillStyle='#b8b3a5'
  for(const [x,z,w,d] of aprons)g.fillRect(x-w/2,z-d/2,w,d)
  if(fine){
   g.fillStyle='#eec364'
   g.fillRect(links[0],taxiZ-.45,links.at(-1)-links[0],.9)
   for(const t of links)g.fillRect(t-.45,taxiZ,.9,18)
  }
  const [a,b,w,d]=runway
  g.fillStyle='#999584';g.fillRect(a-w/2,b-d/2,w,d)
  g.fillStyle='#e5e3d5'
  for(let k=-11;k<=11;k++)g.fillRect(a+k*36-9,b-.61,18,1.22)
  for(const block of visible){
   for(const p of block.props)feature(g,p,fine)
   for(const b of block.buildings)building(g,b,fine)
  }
 }
}
