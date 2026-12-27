import {abs,max,min,floor,range,at,orient,boxPixels} from './math.js'
import {pit} from './sites.js'
import {N,runway} from './plan.js'

// Packed into the spare channels of the vegetation texture. The B channel
// locates worn ground, A locates hardstanding. Both fade through the margins
// of a lot. Extra detail comes from the finer material textures in the shader.
export function groundUse(w){
 const cover=w.cover=new Uint8Array(1025*1025*4)
 for(let j=0;j<=1024;j++)for(let i=0;i<=1024;i++){
  const k=j*2*N+2*i,q=(j*1025+i)*4
  cover[q]=w.masks[k*4];cover[q+1]=w.masks[k*4+1]
 }
 function wear(o,hw,hd,reach,hard,strength=1){
  const r=abs(o.c)*hw+abs(o.s)*hd+reach*1.415,v=abs(o.s)*hw+abs(o.c)*hd+reach*1.415
  boxPixels(o.x,o.z,r,v,(k,dx,dz)=>{
   const gap=max(abs(dx*o.c+dz*o.s)-hw,abs(dz*o.c-dx*o.s)-hd)
   if(gap>reach||w.grid[k]<.6)return
   const amount=strength*range(reach,0,gap)
   if(amount>.82&&hard>.73)w.occupied[k]=6
   if((k%N)%2||floor(k/N)%2)return
   const q=(floor(k/N*.5)*1025+(k%N>>1))*4
   cover[q+2]=max(cover[q+2],255*amount)
   cover[q+3]=max(cover[q+3],255*amount*hard)
  })
 }
 wear(orient(111,-795,0),50,60,8,.956)
 const civic=new Set(['school','office','flats','barracks','hangar','warehouse','factory'])
 for(const b of w.buildings){
  const hard=civic.has(b.kind),shop=b.kind==='shop',lot=hard?11:6
  const s=hard?.91:shop?.68:.207
  wear(b,b.w*.5+(hard?4.4:1.4),b.d*.5+2.8,lot,s,hard||shop||b.door>2?.98:.718)
  const len=hard?20:shop||b.door>2?11:6
  wear(orient(...at(b,0,(b.d+len)*.5),b.a),b.door*.5+(hard?4.3:1.4),len*.47,6.1,s,.92)
 }
 for(const o of w.props){
  switch(o.kind){
   case 'transformer':case 'court':case 'tank':case 'quay':case 'stack':case 'cooling':case 'arrayTower':case 'radar':
    wear(o,o.w*.5+6,o.d*.5+7,12,1);break
   case 'van':case 'sedan':case 'freight':case 'walk':case 'entry':wear(o,o.w*.5,o.d*.5,5,.56,.8);break
   case 'chapel':case 'vault':case 'conveyor':case 'range':case 'tower':case 'beacon':wear(o,o.w*.5+3,o.d*.5+4,9,.46);break
  }
 }
 boxPixels(pit.x,pit.z,209,164,(k,dx,dz)=>{
  const a=(dx*pit.c+dz*pit.s)/194,b=(dz*pit.c-dx*pit.s)/141
  if(a*a+b*b<1)w.occupied[k]=2
 })
 const [x,z,d,r]=runway
 wear(orient(x,z),d*.5+6,r*.5+6,13,1)
}
