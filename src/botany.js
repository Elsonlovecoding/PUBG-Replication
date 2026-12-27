import * as T from 'three'
import {rand,PI,TAU,sin,cos,sqrt,floor,round,min,max,mix,clamp} from './math.js'
const css=(r,g,b)=>'rgb('+Math.round(r)+','+Math.round(g)+','+Math.round(b)+')'
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function brush(c,x,y,u,v,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
export function texture(c){
 let t=new T.CanvasTexture(c);t.anisotropy=2;t.needsUpdate=true;return t
}
// Make reusable leaf sprays with depth, then assemble crowns from branching skeletons.
export function atlas(scans){
 const r=rand(641),w=448,h=544,c=canvas(w*4,h*3),ctx=c.getContext('2d')
 const sprays=[]
 const size=scans.width*.5
 const stamp=(id,x,y,width,height,a)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(a)
  ctx.drawImage(scans,(id%2)*size,Math.floor(id/2)*size,size,size*.843,-width*.5,-height*.54,width,height*.844)
  ctx.restore()
 }
 for(let j=0;j<16;j++){
  const spr=canvas(96,80),g=spr.getContext('2d')
  let b=.49+j/18
  let pine=j>=8
  b=.61+(j%8)*.084
  const leaf=pine?[70,87,48]:[93,109,45]
  for(let k=0;k<19;k++){
   let x=10+r()*75,y=16+r()*45
   brush(g,46,66,x,y,r()+.6,'#443f2c')
   for(let l=0;l<32;l++){
    let a=r()*TAU,d=r()*14,X=x+d*cos(a),Y=y+d*sin(a)
    let lit=(1.37-Y/92)*b*(.56+r()*.88)
    g.fillStyle=css(leaf[0]*lit,leaf[1]*lit,leaf[2]*lit)
    g.beginPath()
    g.ellipse(X,Y,1.2+r()*2,pine?.6:1.1+r(),a,0,TAU)
    g.fill()
   }
  }
  sprays.push(spr)
 }
 for(let id=0;id<8;id++){
  ctx.save();ctx.translate(id%4*w,floor(id/4)*h);ctx.beginPath();ctx.rect(1,1,w-2,h-2);ctx.clip()
  const pine=id===2||id===3||id===6
  const blob=(x,y,scale,level,squeeze=.83)=>{
   const i=clamp(floor(level),0,7)+(pine?8:0)
   ctx.drawImage(sprays[i],x-scale*.5,y-scale*.56,scale,scale*squeeze)
  }
  const twig=(x,y,u,v,t)=>{
   let m=(x+u)*.5+(r()-.5)*14,n=(y+v)*.5+(r()-.5)*10
   brush(ctx,x,y,m,n,t,'#443d2e');brush(ctx,m,n,u,v,t*.67,'#463d2d')
   if(t>3)brush(ctx,x-t*.16,y,m-t*.16,n,t*.24,'#75644c')
  }
  if(id===5||id===7){
   // The main branch sits below the leaves. Side sprays break the planar outline.
   stamp(id===5?0:2,224,286,425,520,0)
   stamp(id===5?0:2,224,307,371,449,PI*.97)
   for(let j=0;j<7;j++){
    const a=j*2.39996,d=82+r()*53,x=224+sin(a)*d,y=239-cos(a)*d
    stamp(id===5?2:1,x,y,135+r()*62,186+r()*88,a*.568-.38)
   }
  }else if(id===6){
   const branch=(x,y,u,v,l,b)=>{
    let n=l>0?18:28
    brush(ctx,x,y,u,v,l?3.8:1.6,'#59462e')
    for(let j=0;j<n;j++){
     const q=(j+1)/n,sg=j%2?1:-1,dx=u-x,dy=v-y
     const X=x+q*dx,Y=y+q*dy
     let a=Math.atan2(dy,dx)+sg*(.47+r()*.83)
     let len=(l?119:32)*(.72+r()*.58)*(1.-q*.51)
     if(l)branch(X,Y,X+cos(a)*len,Y+sin(a)*len,0,b*(.71+.46*q))
     else{
      const value=b*(.68+.63*r())
      brush(ctx,X,Y,X+cos(a)*len,Y+sin(a)*len,1.27+r()*2,css(66*value,89*value,39*value))
     }
    }
   }
   for(let j=-3;j<=3;j++)branch(224,488,224+55*j,37+23*Math.abs(j)+r()*137,1,.74+.29*r())
  }else if(pine){
   const top=20,wide=id===2?1:.72
   for(let n=0;n<17;n++)brush(ctx,224,540-31*n,224,508-31*n,16-n*.89,'#534638')
   for(let y=461;y>top;y-=9+r()*10){
    let radius=(y-1)*.321*wide*(.84+.344*r())+4
    for(let l=-1;l<=1;l++)for(let limb=0;limb<2;limb++){
     let w=(l||r()-.5)*radius*(.77+.49*r()),end=y+r()*46-8
     twig(224,y,224+w,end,2.4)
     for(let j=0;j<9;j++){
      const f=r(),h=mix(y,end,f)-12*sin(f*PI),x=224+w*f
      blob(x,h,(.183+r()*.142)*min(248,y+39),f*2.43+r()*4,.59)
     }
    }
   }
  }else{
   const low=id===4?466:401,rx=id===1?96:id===4?132:120,ry=id===4?148:139
   let X=w/2,Y=h-1
   for(let i=0;i<7;i++){
    let nx=X+r()*9-4,ny=Y-56
    twig(X,Y,nx,ny,18-i*2.1);X=nx;Y=ny
   }
   let ends=[]
   for(let j=0;j<24;j++){
    let ang=(j*2.39+r()*.36),d=sqrt(.06+r()*.94),x=224+rx*d*cos(ang),y=low-ry+ry*d*sin(ang)
    let m=224+(x-224)*.55,n=low+31+(y-low)*.49
    twig(224,mix(low,503,.39*r()),m,n,6.7)
    twig(m,n,x,y,4.2)
    for(let f=0;f<6;f++){
     const a=r()*TAU,l=17+r()*39,tx=x+cos(a)*l,ty=y+sin(a)*l
     twig(mix(m,x,.7),mix(n,y,.7),tx,ty,1.54)
     ends.push([tx,ty,r()*2+(y-ty)*.054])
    }
   }
   for(let [x,y,l] of ends){
    for(let k=0;k<4;k++){
     let t=0
     let xx=x+(r()-.5)*42,yy=y+(r()-.5)*45+t
     blob(xx,yy,44+r()*55,1.14+l+2*r()+(low-yy)*.0125,.93)
    }
   }
  }
  ctx.restore()
 }
 // Additional straight-down projections. Keep the canopy fixed to the
 // terrain when the camera rotates above a stand of trees.
 for(let id=0;id<4;id++){
  ctx.save();ctx.translate((id+.5)*w,h*2.5)
  const pine=id>=2
  for(let i=0;i<155;i++){
   const t=1-i/155,a=i*2.4+r()*.22,rad=Math.sqrt(t)*(146+44*r())
   const x=rad*sin(a),y=rad*cos(a)*(id===1?.76:1)
   const s=(.63+.57*r())*(pine?84:96)
   if(pine){
    brush(ctx,x*.21,y*.21,x,y,1.6,'#554633')
    ctx.save();ctx.translate(x*.826,y*.826);ctx.rotate(-a+PI*.5)
    ctx.drawImage(sprays[9+floor(4.2*(1-t)+2*r())],-s*.92,-s*.316,s*1.62,s*.63);ctx.restore()
   }else ctx.drawImage(sprays[1+floor(3.8*(1-t)+3*r())],x-s*.5,y-s*.5,s,s*.97)
  }
  ctx.restore()
 }
 return texture(c)
}
export function meadow(scans){
 const c=canvas(512,256),ctx=c.getContext('2d'),r=rand(949)
 for(let a=0;a<4;a++){
  const wheat=a===3
  if(!wheat){
   const s=scans.width/4
   ctx.drawImage(scans,0,s*(a%2?3:2),s*2,s,a*128,41,128,211)
  }
  let count=wheat?28:27
  for(let i=0;i<count;i++){
   let x=13+r()*100+a*128,y=256
   let dx=(r()-.5)*(wheat?20:58),h=wheat?192+45*r():41+184*r()
   let c=51+113*r(),shade=ctx.createLinearGradient(x,y,x+dx,y-h)
   shade.addColorStop(0,css(c*.36,c*.39,c*.23))
   shade.addColorStop(.43,css(c*.74,c*.86,c*.61))
   shade.addColorStop(1,css(c*1.57,c*1.61,c*1.17))
   let w=wheat?.48:.6+r()*.91
   ctx.beginPath()
   ctx.moveTo(x-w,y);ctx.quadraticCurveTo(x-w,y-h*.51,x+dx,y-h)
   ctx.quadraticCurveTo(x+w,y-h*.49,x+w,y);ctx.fillStyle=shade;ctx.fill()
   if(wheat||i%13===0){
    for(let l=0;l<6;l++)brush(ctx,x+dx,y-h+3*l,x+dx+(l%2?1:-1)*1.7,y-h+3*l-7,1.15,css(c*1.78,c*1.48,c*.86))
   }
  }
 }
 return texture(c)
}
// Far shadows and canopy occlusion stay attached to the island even when geometry is culled.
export function bakeShade(world){
 const n=2048,pixels=new Uint8Array(n*n).fill(255),screen=new Uint8Array(n*n)
 const dab=(x,z,size,value,tree=0)=>{
  const a=(x+4000)*n/8000,b=(z+4000)*n/8000,w=max(.71,size*n/8000)
  for(let j=floor(b-w);j<=b+w;j++)for(let i=floor(a-w);i<=a+w;i++){
   const d2=((i+.5-a)**2+(j+.5-b)**2)/(w*w)
   if(d2<1){
    let k=j*n+i;pixels[k]=min(pixels[k],255-value*(1-d2))
    if(tree)screen[k]=max(screen[k],tree*3.57*(1.-.82*d2))
   }
  }
 }
 let t=world.trees
 for(let i=0;i<t.length;i+=6){
  const h=t[i+3],x=t[i],z=t[i+2]
  if(h>3){
   dab(x,z,h*.472,118,h)
   dab(x+h*.38,z-h*.236,h*.454,139)
   dab(x+h*.565,z-h*.357,h*.462,154)
   dab(x+h*.707,z-h*.446,h*.363,151)
  }
 }
 for(let b of world.buildings){
  // Sweep the oriented footprint towards the ground projection of the
  // roof. The penumbra extends about half a texel beyond the silhouette.
  const drop=b.fh*b.floors,W=b.w*.5,D=b.d*.5
  const dx=drop*.71,dz=-drop*.46,r=Math.hypot(W,D)+3,step=8000/n
  const u=b.c*dx+b.s*dz,v=-b.s*dx+b.c*dz
  const x0=floor((b.x+4000-r)/step),x1=floor((b.x+4000+dx+r)/step)
  const z0=floor((b.z+4000+dz-r)/step),z1=floor((b.z+4000+r)/step)
  for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
   const x=(i+.5)*step-4000-b.x,z=(j+.5)*step-4000-b.z
   const a=x*b.c+z*b.s,t=-x*b.s+z*b.c
   let dist=1e3
   for(let f=0;f<=1;f+=.25)dist=min(dist,max(Math.abs(a-u*f)-W,Math.abs(t-v*f)-D))
   const k=j*n+i
   if(Math.abs(a)<W&&Math.abs(t)<D)screen[k]=min(255,4*(drop+(b.rise||0)*.77))
   pixels[k]=min(pixels[k],255-122*clamp(.58-dist*.225,0,1))
  }
 }
 // Use the height field at three scales to separate crests from shaded
 // gullies at flight distances. The fine grid stays fixed through LOD swaps.
 const field=world.grid,rg=new Uint8Array(n*n*4),step=n+1
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*step+i,q=(j*n+i)*4,h=field[k]
  rg[q]=pixels[q>>2]
  if(h<3||i<62||j<62||i>=n-62||j>=n-62){rg[q+1]=128;continue}
  const curveA=h*4-field[k-6]-field[k+6]-field[k-6*step]-field[k+6*step]
  const curveB=h*4-field[k-24]-field[k+24]-field[k-24*step]-field[k+24*step]
  const curveC=h*4-field[k-59]-field[k+59]-field[k-59*step]-field[k+59*step]
  const light=(field[k+24-15*step]-field[k-24+15*step])*.47
  const curvature=curveA*1.14+curveB*.487+curveC*.257
  rg[q+1]=clamp(128+curvature+light,13,244)
 }
 // Propagate the occluding horizon along the low sun direction. Two
 // scans distinguish the shadow of a hill (visible even at ground level)
 // from the finer canopy and roof shadows used beyond the local field.
 const ridge=new Float32Array(n+1),tops=new Float32Array(n+1)
 const fall=.198/.69*8000/n,cross=.43/.69
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const k=j*n+i,q=k*4,y=field[j*step+i]
  const horizon=ridge[j]+(ridge[j+1]-ridge[j])*cross-fall
  const ceiling=tops[j]+(tops[j+1]-tops[j])*cross-fall
  rg[q+2]=clamp(255-(ceiling-y+.27)*27,95,255)
  rg[q+3]=clamp(255-(horizon-y-.262)*26,111,255)
  ridge[j]=max(horizon,y)
  tops[j]=max(ceiling,y+screen[k]*.25)
 }
 const tex=new T.DataTexture(rg,n,n,T.RGBAFormat)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
