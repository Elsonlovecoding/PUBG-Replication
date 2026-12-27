import {N,HALF,STEP,SIDE} from './plan.js'
import {max,min} from './math.js'
// One interleaved strip per tile, with a four-sided skirt following the sampled boundary.
// Normals always use the 3.90625 m survey, including across tiles with different resolutions.
export const vertexCount=s=>(s+1)*(s+1)+4*(s+1)
export function indices(s){
 const out=new Uint16Array(6*(s*s+4*s)),r=s+1
 let p=0
 const quad=(a,b,c,d)=>{out[p++]=a;out[p++]=c;out[p++]=b;out[p++]=b;out[p++]=c;out[p++]=d}
 for(let j=0;j<s;j++)for(let i=0;i<s;i++){let a=j*r+i;quad(a,a+1,a+r,a+r+1)}
 for(let side=0;side<4;side++){
  let pos=[s,0,s*r,s*r+s][side],delta=[-1,r,1,-r][side],bottom=r*r+r*side
  for(let i=0;i<s;i++){quad(pos,pos+delta,bottom+i,bottom+i+1);pos+=delta}
 }
 return out
}
export function patch(grid,id,s,arr=new Float32Array(vertexCount(s)*6),start=0){
 const ix=id%SIDE*64,iz=(id>>5)*64,inc=64/s,r=s+1
 let p=start
 let low=1e4,high=-1e4
 for(let j=0;j<=s;j++)for(let i=0;i<=s;i++){
  let x=ix+i*inc,z=iz+j*inc,k=z*N+x,y=grid[k]
  low=min(low,y);high=max(high,y)
  arr[p++]=x*STEP-HALF;arr[p++]=y;arr[p++]=z*STEP-HALF
  arr[p++]=grid[k-(x?1:0)]-grid[k+(x<N-1?1:0)];arr[p++]=STEP*2;arr[p++]=grid[k-(z?N:0)]-grid[k+(z<N-1?N:0)]
 }
 for(let side=0;side<4;side++){
  let pos=[s,0,s*r,s*r+s][side],delta=[-1,r,1,-r][side]
  for(let i=0;i<=s;i++){
   let q=start+pos*6
   for(let k=0;k<6;k++)arr[p++]=arr[q+k]-(k===1?max(5,inc*4):0)
   pos+=delta
  }
 }
 return {arr,low,high}
}
export function overview(grid){
 const arr=new Float32Array(1024*vertexCount(8)*6),bounds=new Float32Array(2048)
 for(let id=0;id<1024;id++){
  let info=patch(grid,id,8,arr,id*vertexCount(8)*6)
  // Don't discard a near-shore tile just because its 31 m preview missed a narrow point.
  const x=id%SIDE*64,z=(id>>5)*64
  let lo=info.low,hi=info.high
  for(let j=z;j<=z+64;j++)for(let i=j*N+x,end=i+64;i<=end;i++){
   const h=grid[i];if(h<lo)lo=h;if(h>hi)hi=h
  }
  bounds[id*2]=lo;bounds[id*2+1]=hi
 }
 return {arr,bounds}
}
