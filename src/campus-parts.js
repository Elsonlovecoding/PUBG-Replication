// The drawing and collision passes consume the same walkable elements.
// The basin is dry and has full-width deck strips, two ladders painted
// separately, a broad stepped exit and a stair to the low diving board.
export function basin(b,emit){
 const {y,w,d}=b,W=w*.5,D=d*.5
 const deck=(x,z,width,depth,h,kind='poolTile')=>emit(x,z,width,depth,y-1.82,y+h,kind)
 deck(0,0,14.4,9.2,-1.36)
 for(const i of [-1,1]){
  deck(0,i*(D+4.6)*.5,w,D-4.6,0)
  deck(i*(W+7.2)*.5,0,W-7.2,9.2,0)
  deck(0,i*(D+1.17),4.52,2.48,-.12,'apron')
  for(let j=0;j<7;j++)deck(0,i*(4.6-.387*(j+.5)),3.34,.39,-1.36*(j+1)/8,'poolStep')
 }
 for(let j=0;j<8;j++)deck(-9.28,4.3-.362*j,1.4,.364,(j+1)*.199,'poolStep')
 deck(-9.28,.886,1.4,1.16,1.592,'poolStep')
 emit(-7.36,.888,4.26,.884,y+1.568,y+1.703,'board')
}
export function campusRoom(b,a,v,emit){
 const {campus:role,w,d}=b,W=w/2,D=d/2
 if(b.clinic){
  for(const i of [-1,1]){
   const x=i*(W+2.25)*.5
   emit(x,-D+3.34,W-2.25,.123,a,v-.2,'partition')
   emit(i*2.25,-1.32,.18,3.3,a,v-.2,'partition')
   emit(i*2.25,(D+2.6)/2,.18,D-2.6,a,v-.2,'partition')
   emit(i*2.25,1.45,.18,2.3,a+2.21,v-.2,'partition')
   for(const n of [0,1]){
    const z=-D+5.04+3.82*n
    emit(i*(W-1.83),z,2.42,1.04,a,a+.74,'ward')
    emit(i*(W-1.016),z+.976,.63,.635,a,a+.855,'cabinet')
   }
   emit(i*3.45,-D+3.87,1.4,.68,a,a+1.93,'locker')
  }
 }else if(role==='gym'){
  for(const side of [-1,1])for(let i=0;i<3;i++)emit(side*5.36,-D+.53+i*.48,7.31,.49,a,a+.865-i*.274,'bleacher')
  for(const i of [-1,1])emit(i*13.24,0,.12,1.91,a+2.86,a+4.05,'backboard')
 }else if(role==='pool'){
  for(let i of [-1,1])for(let j=0;j<5;j++)emit(9.93,i*(1.1+j*.763),.67,.722,a,a+1.89,'locker')
 }else if(role==='class'||role==='hall'){
  // Keep the central corridor and the back stair landing unobstructed.
  const end=-D+3.52
  for(const side of [-1,1]){
   const u=2.08*side,x=side*(W+2.08)*.5
   const wall=(z0,z1,low=a)=>emit(u,(z0+z1)/2,.19,z1-z0,low,v-.19,'partition')
   wall(end,D-4.21);wall(D-2.09,D);wall(D-4.21,D-2.09,a+2.35)
   emit(x,end,W-2.08,.19,a,v-.19,'partition')
   const seats=W>20?6:W<14?2:4
   for(let j=0;j<seats;j++)for(let r=0;r<(D<8?3:4);r++){
    const z=end+3.62+r*1.976
    if(z>D-2.42)continue
    emit(side*(4.64+j*2.44),z,1.37,1.232,a,a+.794,'desk')
   }
   emit(side*(W-1.57),end+1.64,1.8,.8,a,a+.786,'table')
   emit(side*(W-1.23),D-1.05,1.24,.78,a,a+1.95,'locker')
  }
 }
}
