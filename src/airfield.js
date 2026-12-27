import {boxPixels,orient,height,abs,max} from './math.js'
import {runway,N} from './plan.js'

// The service area, taxi shoulders, grass exclusion and chart share ground coordinates.
// Entries are center, width and depth in metres. Keep the runway clear for full-span aircraft.
export const taxiZ=2421.5
export const links=[-74,164,405,765]
export const taxi=[
 [345.5,taxiZ,855,14],
 ...links.map(x=>[x,2431,16,26]),
 [345,2483,237,12],[234,2478,15,22],[456,2478,15,22],
 [322,2353,10,42]
]
export const aprons=[[63,2396.5,192,63],[398,2396.5,222,63],[405,2492,36,32]]
export const tower=[304,2382]
export function finishAirport(w){
 const pads=[...taxi,...aprons]
 // Preserve the deterministic settlement and plant distribution outside the airport.
 const clear=(x,z,r)=>z>2342&&z<2527&&x>-100&&x<804&&
   pads.some(([a,b,d,h])=>abs(x-a)<d/2+r&&abs(z-b)<h/2+r)
 const t=w.trees
 let count=0
 for(let i=0;i<t.length;i+=6){
  if(clear(t[i],t[i+2],max(4.2,t[i+3]*.65)))continue
  if(i!==count)t.copyWithin(count,i,i+6)
  count+=6
 }
 w.trees=t.slice(0,count)
 w.props=w.props.filter(p=>p.kind!=='rock'||!clear(p.x,p.z,p.w+1.7))
 for(const [x,z,width,depth] of pads){
  boxPixels(x,z,width*.5+6,depth*.5+6,(k,a,b)=>{
   const gap=max(abs(a)-width*.5,abs(b)-depth*.5)
   if(gap>4.3)return
   w.clear[k>>3]|=1<<(k&7)
   if(gap<0)w.masks[k*4+2]=240
   if(k%N%2||Math.floor(k/N)%2)return
   const q=(Math.floor(k/N*.5)*1025+(k%N>>1))*4
   w.tint.fill(0,q,q+4)
   w.cover[q+2]=max(w.cover[q+2],gap<0?255:133)
   w.cover[q+3]=max(w.cover[q+3],gap<0?190:45)
  })
 }
 function service(kind,x,z,wid,h){
  w.props.push({...orient(x,z),kind,w:wid,d:wid,h,solid:true,y:height(w.grid,x,z),
   paint:0x676f71,seed:x*7,number:2,name:kind==='control'?'Sosnovka Control Tower':'Aviation fuel'})
 }
 service('control',...tower,11.7,31.92)
 for(const x of [470,492])service('tank',x,2381,15,9.6)
}

// Compile the small layout directly into the terrain pass without another texture lookup.
export function pavementSource(){
 const boxes=(group,id)=>group.map(([x,z,w,d])=>
  '    '+id+'=min('+id+',airPad(x-vec2('+x.toFixed(1)+','+z.toFixed(1)+'),vec2('+(w/2).toFixed(2)+','+(d/2).toFixed(2)+')));'
 ).join('\n')
 return `
  float runwayMask=0.,apronMix=0.,skid=0.;
  if(abs(x.x-${runway[0]}.0)<515.&&abs(x.y-${runway[1]}.0)<139.){
   float apronEdge=100.,taxiEdge=100.;
${boxes(aprons,'apronEdge')}
${boxes(taxi,'taxiEdge')}
   vec2 here=abs(x-vec2(${runway[0]}.0,${runway[1]}.0));
   float strip=max(here.x-${runway[2]/2}.0,here.y-${runway[3]/2}.0);
   float aa=clamp(d*.00068,.11,1.87);
   float edge=min(strip,min(apronEdge,taxiEdge));
   runwayMask=1.-smoothstep(-aa,.417+aa,edge+jitter*.468);
   apronMix=1.-smoothstep(-aa,aa,apronEdge);
   // Wheel deposits accumulate in pairs at the ends of the landing zone.
   if(here.y<9.&&here.x<381.){
    float sweep=texture2D(noiseTex,x*vec2(.0127,.391)).r;
    float offset=abs(here.y-3.02+.43*(sweep-.5));
    skid=smoothstep(93.,264.,here.x)*(1.-smoothstep(286.,369.,here.x));
    skid*=.12+.32*(1.-smoothstep(.8,3.21,offset))+.21*sweep*(1.-smoothstep(3.6,8.,here.y));
    skid*=1.-smoothstep(7.,8.6,here.y);
   }
  }`
}
