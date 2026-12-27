import {IRON,GLASS,WOOD,CLAD} from './geometry.js'
const charcoal=0x252626,glass=0x334244,alum=0x999d93,oxide=0x824530
// Parked shells are scenery. The wheels, trim, seams and cargo use the
// surrounding sector's draw call.
export function roadside(k,p,near){
 const {y,seed,w,d,h}=p,W=w*.5,D=d*.5
 const box=(x,t,z,a,b,c,color,mat=IRON)=>k.box(x,y+t,z,a,b,c,color,mat,.75)
 if(p.kind==='freight'){
  for(let i of [-1,1])for(let j of [-1,1]){
   const x=i*.571,z=j*.6
   if(i===1&&seed%2===0){
    k.column(x,y,z,.413,1.27,j>0?0x8c432b:0x3f585a,IRON,near?12:6)
    for(let a of [.29,.93,1.235])k.column(x,y+a,z,.434,.056,alum,IRON,9)
   }else{
    box(x,.777,z,1.086,1.555,1.155,j<0?0x887659:0x796744,WOOD)
    if(near)for(let t of [-1,1]){
     box(x+.411*t,.77,z,.053,1.57,1.166,charcoal)
     box(x,.17+.59*(t+1),z,1.13,.083,1.199,0xa38966,WOOD)
    }
   }
  }
  return
 }
 const van=p.kind==='van',rust=seed%5===0
 const color=p.medical?0xe3dfcd:rust?0x714329:[0x89908a,0x857e66,0x365864,0x835045,0xc7b287,0x596548,0x3e4d4d][seed%7]
 const dark=rust?0x402d24:0x343938,r=van?.384:.332
 box(0,.456,0,w-.37,.42,d-.125,dark)
 box(0,.695,0,w,.459,d,color)
 const belt=van?1.188:.912,roof=h-.082
 const rear=van?.517:-1.515,front=van?2.197:1.168
 const rearTop=van?.517:-1.039,frontTop=van?1.775:.515
 const lower=D-.042,upper=D-(van?.08:.162)
 const pane=(a,b,c,d)=>k.quad(a,b,c,d,glass,GLASS,.89)
 const post=(a,b,r,col=color)=>k.beam(a,b,r,col,IRON,6)
 box((frontTop+rearTop)*.5,h-.063,0,frontTop-rearTop+.131,.122,2*upper+.08,color)
 if(van){
  box(-1.014,1.382,0,3.102,1.88,d+.01,color,CLAD)
  box(1.358,1.014,0,1.69,.356,d,color)
  if(p.medical){
   box(1.106,h+.056,0,.233,.139,1.26,0x375e85)
   for(const i of [-1,1]){
    const z=i*(D+.026)
    box(-1.02,1.016,z,3.088,.242,.049,0x993628)
    box(-1.02,1.764,z,.974,.304,.039,0x993628)
    box(-1.02,1.764,z+.005*i,.309,.971,.047,0x993628)
    box(-W-.011,1.914,.477*i,.035,.493,.713,glass,GLASS)
    if(near){
     box(0,.021,2.18*i,w+1.47,.019,.116,0xd9ce9b,1)
     box(-W-.711,.021,1.09*i,.114,.019,2.18,0xd9ce9b,1)
    }
   }
  }
  if(near)box(-W-.008,1.44,0,.032,1.713,.041,dark)
 }
 for(const i of [-1,1]){
  const x0=i>0?front:rear,x1=i>0?frontTop:rearTop
  pane([x0,y+belt,-lower],[x0,y+belt,lower],[x1,y+roof,upper],[x1,y+roof,-upper])
  const lo=x=>[x,y+belt,i*lower],hi=x=>[x,y+roof,i*upper]
  pane(lo(rear),lo(front),hi(frontTop),hi(rearTop))
  post(lo(front),hi(frontTop),.056)
  post(lo(rear),hi(rearTop),van?.059:.087)
  post(lo(rear),lo(front),.039)
  if(!van)post(lo(-.212),hi(-.212),.049,dark)
  for(const j of [-1,1]){
   const x=j*(W-.798),z=i*(D-.101)
   const disk=(a,b,q,col,n)=>k.tube([x,y+r,z+i*a],[x,y+r,z+i*b],q*r,q*r,col,IRON,n)
   disk(-.174,.18,1,charcoal,near?16:8)
   if(near){
    disk(.178,.19,.594,rust?oxide:alum,12)
    disk(.188,.198,.478,dark,12)
    disk(.196,.209,.289,rust?oxide:alum,9)
    for(let t=0;t<6;t++){
     const a=t*Math.PI/3,skirt=rad=>[x+rad*Math.cos(a),y+r+rad*Math.sin(a),i*(D+.007)]
     post(skirt(r*1.07),[x+r*1.07*Math.cos(a+.524),y+r+r*1.07*Math.sin(a+.524),i*(D+.007)],.027,dark)
    }
   }
   box(i*(W+.024),.744,j*(D-.239),.059,.197,.348,i>0?0xe0c991:0xa73725)
   if(near&&(!van||j>0)){
    const u=van?1.311:j<0?-.859:.429,b=van?.734:.624
    for(const q of [-1,1])box(u+q*b,(belt+.5)*.5,i*(D+.004),.012,belt-.5,.011,dark)
    box(u-b+.259,belt-.109,i*(D+.016),.193,.039,.046,alum)
   }
  }
  box(i*W,.407,0,.17,.142,d+.058,alum)
  if(near){
   box(.02,.543,i*(D+.01),w-.14,.042,.033,dark)
   const mx=front-.296
   post(lo(mx),[mx,y+belt+.069,i*(D+.126)],.023,dark)
   box(mx,belt+.118,i*(D+.129),.098,.131,.198,dark)
   box(i*(W+.044),.556,0,.048,.141,.5,0xc5bc96)
  }
 }
 box(W+.012,.735,0,.046,.221,.82,charcoal)
 if(near){
  for(let t of [-.057,0,.057])box(W+.043,.735+t,0,.031,.015,.77,alum)
  if(rust)for(let j=0;j<5;j++)box(1.331+j*.1,.928,(j-2)*.083,.394,.012,.131,oxide)
 }
}
