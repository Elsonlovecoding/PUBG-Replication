// Primary geometry is shared by the close mesh, the silhouette mesh and
// physics. Positions are local to the parcel. Low and high are above its datum.
// Heights and radii for the stepped drum and curved copper roof.
export const cupola=[[7.84,4.15],[8.14,4.15],[8.15,3.65],[10.11,3.65],[10.23,3.98],[10.53,3.98],[11.61,3.72],[12.6,3.23],[13.47,2.36],[14.04,1.22],[14.3,.24]]
export function siteParts(p,emit){
 const {w,d,h}=p,W=w*.5,D=d*.5
 const slab=0x8c887d,steel=0x474c49,iron=0x665241,amber=0xc9944f
 switch(p.kind){
  case 'chapel':{
   const ochre=0xc8aa80,trim=0xdfcfb0
   const wall=(x,z,w,d,l,h,c=ochre,m=1)=>emit(x,z,w,d,l,h,'wall',c,m)
   emit(0,0,w,d,-1.05,0,'passage',0x9c907d,10)
   // Brickwork in the remains of the aisle. One bay has collapsed.
   for(const i of [-1,1]){
    const x=i*(W-.39)
    for(let j=-3;j<=3;j++){
     const high=j<1?7.42:j===2&&i===1?3.27:5.92
     wall(x,4*j,1.09,.82,0,high)
     wall(x,4*j,1.25,1.14,0,.59,slab,10)
     wall(x,4*j,1.24,1.01,high-.27,high,trim,10)
     if(j===3||i===1&&j===1)continue
     const z=j*4+2,t=j<0?7.34:5.87
     wall(x,z,.72,3.19,0,1.14,j===2?0x93543a:ochre,j===2?7:1)
     wall(x,z,.86,3.23,1.14,1.28,trim,10)
     if(i===1&&j===2)continue
     wall(x,z,.72,3.19,5.184,t)
     for(const m of [-1,1])for(let l=0;l<5;l++){
      const u=(l+.5)*.314
      wall(x,z+m*u,.73,.32,3.61+Math.sqrt(2.47-u*u),5.214,ochre)
     }
    }
    wall(i*(W+1.56)*.5,D-.38,W-1.56,.76,0,5.91)
    wall(i*1.66,D-.38,.42,1.1,0,4.18,trim,10)
    wall(i*3.72,-5.21,.86,9.83,6.93,7.35,trim,10)
    for(const z of [-9.67,-.75]){
     wall(i*3.72,z,1.03,1.03,0,7.29,trim,10)
     for(const t of [0,6.46])wall(i*3.72,z,1.349,1.35,t,t+.63,slab,10)
    }
    for(let j=0;j<4;j++){
     const z=j*2.31+.88
     if(i===1&&j===2)continue
     emit(i*3.17,z,3.36,.644,0,.49,'bench',0x765138,3)
     emit(i*3.17,z+.27,3.36,.108,.49,.95,'bench',0x65452e,3)
    }
   }
   wall(0,-D+.36,w-.5,.72,0,7.42)
   wall(0,D-.38,3.12,.76,4.18,5.91)
   wall(0,D-.38,w+.24,1.12,5.91,6.22,trim,10)
   emit(0,-5.99,w+.34,12.86,7.34,7.84,'roof',slab,10)
   for(let j=0;j<3;j++)emit(0,-D+3-j*.225,5.59,6-j*.45,j*.178,(j+1)*.178,'step',trim,10)
   emit(0,-9.37,2.64,.955,.534,1.61,'altar',0x836449,3)
   break
  }
  case 'vault':
   emit(0,0,w,d,-.77,0,'passage',slab,10)
   emit(0,0,w,d,4.43,4.94,'vault',0x737360,10,h-4.94)
   for(const t of [-1,1]){
    emit(0,t*(D-1.95),w,3.9,-.79,4.55,'wall',0x827f72,10)
    for(let n=-6;n<=6;n++)emit(n*10,t*2.96,.48,.43,0,4.425,'wall',0x514d43,10)
    for(const u of [-1,1]){
     emit(t*(W-.25),u*4.83,1.47,4.35,-.5,4.866,'wall',slab,10)
     emit(t*(W+1.42),u*5.71,2.52,1.08,-.5,2.55,'wall',slab,10)
    }
   }
   for(const x of [-48,-32,-16,0,16,32,48]){
    const z=(x%32===0?1:-1)*2.22
    emit(x,z,2,1.42,0,1.55,'crate',0x776148,3)
   }
   break
  case 'jetty':
   emit(0,0,w,d,-h,0,'jetty',0x978166,3)
   for(let i of [-1,1])for(let j=0,n=Math.ceil(d/11);j<=n;j++){
    const z=(d-1.1)*(j/n-.5)
    emit(i*(W-.287),z,.45,.45,-35,.66,'pier',0x58493b,3)
   }
   break
  case 'court':
   emit(0,0,w,d,-.36,h,'court',0x58716b,6)
   for(const i of [-1,1]){
    emit(i*15.46,0,.178,.178,0,3.66,'pole',steel,4)
    emit(i*13.72,0,.098,1.83,2.955,4.16,'array',0xdcd9bf,4)
   }
   break
  case 'range':
   emit(0,D-4.2,w,3.12,-1,h,'wall',0x796248,3)
   for(let i=-3;i<=3;i++){
    emit(i*8,-D+6,.38,.48,-1,3.29,'pole',iron,3)
    for(let j=0;j<2;j++){
     const z=D-10-j*19-(i%2)*1.52
     emit(i*8,z,1.03,.21,-.07,1.86,'target',0x544c3b,3)
    }
   }
   emit(0,-D+6,53,7.24,3.19,3.47,'roof',0x54534c,12)
   break
  case 'conveyor':
   for(let j=0;j<11;j++){
    const x=-W+(j+.5)*w/11,t=2+j*.66
    emit(x,0,w/11+.01,2.8,t-1.19,t,'conveyor',iron,4)
    if(j%3===0)for(let i of [-1,1])emit(x,1.18*i,.45,.42,-6,t-.44,'leg',amber,4)
   }
   break
 }
}
