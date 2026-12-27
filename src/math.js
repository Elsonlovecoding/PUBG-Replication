import {N,STEP,HALF,SIDE,CHUNK} from './plan.js'
export const {sin,cos,atan2,hypot,sqrt,min,max,abs,PI,exp,floor,round}=Math;
export const TAU=2*PI;
export const clamp=(n,a=0,b=1)=>min(b,max(a,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>t*t*(3-2*t);
export const range=(a,b,t)=>smooth(clamp((t-a)/(b-a)));
export const damp=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt))
export const wrap=a=>atan2(sin(a),cos(a));
export const turn=(a,b,t)=>a+wrap(b-a)*t;
export function rand(s){
  return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)
}
const rng=rand(54321),lattice=Float32Array.from({length:65536},()=>rng()*2-1)
export function noise(x,y){
 const ix=floor(x),iy=floor(y),tx=smooth(x-ix),ty=smooth(y-iy)
 const l=ix&255,r=(ix+1)&255,t=(iy&255)*256,b=((iy+1)&255)*256
 return mix(mix(lattice[l+t],lattice[r+t],tx),mix(lattice[l+b],lattice[r+b],tx),ty)
}
export function fractal(x,y){
 return noise(x,y)*.56+noise(x*2.04-y*.76,y*2.04+x*.76)*.26+noise(x*3.75+y*2.1,y*3.75-x*2.1)*.13+noise(x*9.1,y*9.1)*.065
}
export const coord=x=>(x+HALF)/STEP;
export const pixel=(x,z)=>clamp(round(coord(z)),0,N-1)*N+clamp(round(coord(x)),0,N-1);
export const tile=x=>clamp(floor((x+HALF)/CHUNK),0,SIDE-1);
export const tileKey=(x,z)=>tile(z)*SIDE+tile(x);
// Matches the NW,SW,NE / NE,SW,SE triangle split of the finest terrain.
export function height(grid,x,z){
 let u=clamp(coord(x),0,N-1.00001),v=clamp(coord(z),0,N-1.00001),i=floor(u),j=floor(v),k=i+j*N
 u-=i;v-=j
 if(u+v<=1)return grid[k]+u*(grid[k+1]-grid[k])+v*(grid[k+N]-grid[k])
 return grid[k+N+1]+(1-u)*(grid[k+N]-grid[k+N+1])+(1-v)*(grid[k+1]-grid[k+N+1])
}
export function curve(points,spacing=5){
 const path=[points[0]]
 for(let i=0;i<points.length-1;i++){
  const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,points.length-1)]
  const count=Math.ceil(hypot(c[0]-b[0],c[1]-b[1])/spacing)
  for(let j=1;j<=count;j++){
   let t=j/count
   path.push(b.map((v,k)=>v+.5*t*((c[k]-a[k])+t*((2*a[k]-5*v+4*c[k]-d[k])+t*(3*(v-c[k])+d[k]-a[k])))))
  }
 }
 return path
}
export function boxPixels(x,z,w,d,fn){
 let x0=max(0,Math.ceil(coord(x-w))),x1=min(N-1,floor(coord(x+w))),z0=max(0,Math.ceil(coord(z-d))),z1=min(N-1,floor(coord(z+d)))
 for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++)fn(j*N+i,i*STEP-HALF-x,j*STEP-HALF-z)
}
export function local(x,z,o){
 let dx=x-o.x,dz=z-o.z
 return [dx*o.c+dz*o.s,dz*o.c-dx*o.s]
}
export const at=(o,u,v)=>[o.x+o.c*u-o.s*v,o.z+o.s*u+o.c*v]
export function orient(x,z,a=0){return {x,z,a,c:cos(a),s:sin(a)}}
export const roadWidth=m=>m>=129?(m-192)*.21:(m-64)*.21

