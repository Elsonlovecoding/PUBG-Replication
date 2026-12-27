import * as T from 'three'
import {towns} from './plan.js'
import {rand} from './math.js'
// 64 face plates in a single sheet. Architectural labels use the existing batch.
export function signs(){
 const c=document.createElement('canvas')
 c.width=768;c.height=1536
 const g=c.getContext('2d'),r=rand(7587)
 g.scale(.75,.75)
 const labels=[...towns.map(t=>t[0]),'MARKET','POST','COFFEE','GARAGE','BAKERY','HOTEL','PHARMACY','GROCERY','GP 027 · 6','NV 184 · 3','POOL','GYM','SCHOOL','SCIENCE','HOSPITAL',
  'MILL LANE','HIGH ST','WILLOW RD','EAST ST','LAKE RD','WEST ST','POST LANE','CENTRAL',
  'DEPOT 3','BAY 7','UNIT 4','STORES','KEEP CLEAR','FREIGHT','LOADING','WORKS']
 for(let i=0;i<labels.length;i++){
  g.save();g.translate(i%4*256,(i>>2)*128)
  const rural=i<towns.length||i>=48&&i<56
  const plate=i===towns.length+8||i===towns.length+9
  const bg=plate?'#c6bc99':rural?'#334d54':['#8e422d','#365050','#415e53','#914831'][i%4]
  g.fillStyle=bg;g.fillRect(0,0,256,128)
  g.lineWidth=rural?4:2;g.strokeStyle='#dddec9';g.strokeRect(7,7,242,114)
  g.fillStyle='#f0e9c9';g.textAlign='center';g.textBaseline='middle'
  g.font='700 '+(rural?52:73)+'px Helvetica Neue,Arial,sans-serif'
  if(!plate)g.fillText(labels[i].toUpperCase(),128,68,214)
  else {
   g.fillStyle='#262e31';g.font='900 46px Menlo,monospace';g.fillText(labels[i],128,47,226)
   g.fillRect(12,75,232,5)
   g.font='700 23px Arial,sans-serif';g.fillText(i===towns.length+8?'GEORGOPOL LINES':'NOVO TRANSIT',128,99,216)
  }
  for(let m=0;m<275;m++){
   g.fillStyle=m%2?'rgba(103,72,56,.27)':'rgba(171,164,142,.21)'
   g.fillRect(r()*256,r()*128,.5+r()*2,r()*4.9)
  }
  g.restore()
 }
 const t=new T.CanvasTexture(c);t.needsUpdate=true;t.anisotropy=4
 return t
}
export function letter(k,x,y,z,w,h,index,sign=1){
 const start=k.paint.length
 k.quad([x-w*.5*sign,y-h*.5,z],[x+w*.5*sign,y-h*.5,z],[x+w*.5*sign,y+h*.5,z],[x-w*.5*sign,y+h*.5,z],0,17)
 const offset=index%4,row=15-(index>>2)
 for(let j=0;j<4;j++){
  const x=j===1||j===2?.992:.008,v=j>=2?.987:.013
  k.paint[start+j*4]=(offset+x)*.25
  k.paint[start+j*4+1]=(row+v)/16
 }
}
