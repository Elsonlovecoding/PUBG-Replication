import * as T from 'three'
import {plot} from './plots.js'
import {floor,abs,max,min,clamp,tileKey} from './math.js'

// A quarter-metre contact mask for local detail. The 192 m square stays
// snapped to a fixed texel lattice and is larger than the visible radius,
// so crossing a refresh boundary does not drag shadows across the ground.
const N=768
const small=new Set(['yard','pale','wire','fence','ancient','pole','lamp','sign','bin','bench','barrier','cabinet','planter','freight','control','hay','tank','rock','waterTower','transformer','tower'])
export class Footprints{
 constructor(uniforms){
  this.center=new T.Vector2(-10000,-10000)
  this.pixels=new Uint8Array(N*N*8)
  this.lots=this.pixels.subarray(N*N*4)
  const texture=this.texture=new T.DataTexture(this.pixels,N,N*2,T.RGBAFormat)
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  uniforms.contactMap={value:texture}
  uniforms.contactCenter={value:this.center}
 }
 imprint(x,z,c,s,w,d,r,gain){
  const u=x-this.center.x,v=z-this.center.y,a=abs(c)*w+abs(s)*d+r,b=abs(c)*d+abs(s)*w+r
  if(abs(u)>96+a||abs(v)>96+b)return
  const i0=max(0,floor(384+4*(u-a))),i1=min(N-1,floor(384+4*(u+a)))
  const j0=max(0,floor(384+4*(v-b))),j1=min(N-1,floor(384+4*(v+b)))
  const pixels=this.pixels
  for(let j=j0;j<=j1;j++){
   const y=(j-383.5)*.25-v
   for(let i=i0;i<=i1;i++){
    const x=(i-383.5)*.25-u
    const dx=max(0,abs(x*c+y*s)-w),dz=max(0,abs(y*c-x*s)-d)
    const edge=1-(dx*dx+dz*dz)/(r*r)
    if(edge>0){
     const k=(j*N+i)*4
     pixels[k]=max(pixels[k],gain*edge*edge)
    }
   }
  }
 }
 lawn(x,z){
  const i=floor(384+(x-this.center.x)*4),j=floor(384+(z-this.center.y)*4)
  if(i<0||j<0||i>=N||j>=N)return false
  const k=(j*N+i)*4,l=this.lots
  return l[k]>126&&l[k+1]<14&&l[k+2]<86&&this.pixels[k]<83
 }
 pavement(x,z){
  const i=floor(384+(x-this.center.x)*4),j=floor(384+(z-this.center.y)*4)
  if(i<0||j<0||i>=N||j>=N)return false
  const k=(j*N+i)*4,p=this.pixels
  return p[k]>=144||p[k+1]>77||p[k+2]>84||p[k+3]>79||this.lots[k+1]>15||this.lots[k+2]>136
 }
 update(sim,stream,trees){
  if(sim.agl>96||sim.fleet?.version===this.version&&max(abs(sim.x-this.center.x),abs(sim.z-this.center.y))<16)return
  const x=Math.round(sim.x/16)*16,z=Math.round(sim.z/16)*16
  this.center.set(x,z);this.pixels.fill(0)
  sim.collision?.lanes?.raster(x,z,N,this.pixels)
  const first=tileKey(x-143,z-143),last=tileKey(x+143,z+143)
  for(let j=first>>5;j<=last>>5;j++)for(let i=first%32;i<=last%32;i++){
   const sector=stream.chunks[j*32+i]
   for(const p of sector.buildings){
    plot(this.lots,N,x,z,p)
    this.imprint(p.x,p.z,p.c,p.s,p.w*.5,p.d*.5,2.7,125)
    this.imprint(p.x,p.z,p.c,p.s,p.w*.5,p.d*.5,.82,221)
   }
   for(const p of sector.props){
    if(p.kind==='entry'||p.kind==='walk')this.imprint(p.x,p.z,p.c,p.s,p.w*.5,p.d*.5,.348,143)
    if(p.kind==='chapel'||small.has(p.kind))this.imprint(p.x,p.z,p.c,p.s,p.w*.45,p.d*.457,.91,171)
   }
   for(const k of sector.trees){
    if(trees[k+3]<1.4)continue
    this.imprint(trees[k],trees[k+2],1,0,0,0,clamp(.35+trees[k+3]*.161,.59,2.15),173)
   }
  }
  this.version=sim.fleet?.version
  if(sim.fleet)for(const v of sim.fleet.units){
   if(v===sim.vehicle||v.swimming||v.airborne)continue
   const d=v.spec
   this.imprint(v.x,v.z,Math.sin(v.yaw),-Math.cos(v.yaw),d.length*.416,d.width*.412,d.bike?.39:d.air?1.93:.89,d.air?156:249)
  }
  this.texture.needsUpdate=true
 }
}
