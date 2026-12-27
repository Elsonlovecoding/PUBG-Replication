import {sin,cos,round,PI,at,orient,noise,height,abs,min,rand,pixel} from './math.js'

// Quantize direction once so the half-resolution aerial material and each
// individual stalk leave the same gap under a tractor's tire.
export function bearingByte(a,skew,crop){
 const angle=a+(crop%2?-Math.atan(skew):PI*.5)
 return round(128+64*(angle-PI*round(angle/PI)))
}
export function tramline(tint,x,z){
 const index=(round(x*.128+512)+1025*round(z*.128+512))*4
 if(!tint[index+3])return 9
 const angle=tint[index+2]/64-2
 const v=z*cos(angle)-x*sin(angle)
 const u=x*cos(angle)+z*sin(angle)+.44*sin(v*.028+angle)
 return abs(abs(u-round(u/24)*24)-1.042)
}

// Fragments of old field boundaries survive along drainage banks. Leave
// access gaps, paths through the woods and a clear approach to every yard.
export function hedgerows(w,road){
 const random=rand(34785),t=w.plants,n=t.length
 for(const [x,z,width,depth,a,skew] of w.fields){
  if(random()>.523)continue
  const o=orient(x,z,a),side=random()<.5?1:-1,other=random()<.41
  const extent=other?width:depth
  const size=1.34+random()*1.37,tone=random()*.71
  for(let u=-extent*.5+7.4;u<extent*.5-6;u+=size*(.489+random()*.376)){
   const across=side*((other?depth:width)*.5+3.17)+.67*noise(u*.122,x)+.98*(random()-.5)
   const v=other?across:u
   const [px,pz]=at(o,(other?u:across)+v*skew,v)
   const k=pixel(px,pz),id=w.masks[k*4+2]
   if(id===240||w.occupied[k]||road[k]>-3.203||w.grid[k]<5||w.grid[k]>92)continue
   const mass=noise(px*.043,pz*.043)+.52*noise(px*.129,pz*.129)
   if(mass<-.366||random()<.076||abs(px)>3970||abs(pz)>3970)continue
   const h=min(3.447,size*(.859+mass*.36+.411*random()))
   t.push(px,height(w.grid,px,pz)-.087,pz,h,4,tone+.285*random())
  }
 }
 w.boundaryShrubs=(t.length-n)/6
}

export const furrows=`
    float rot=floor(fm.b*255.+.5)/64.-2.;
    vec2 axis=vec2(cos(rot),sin(rot));
    float along=dot(x,vec2(-axis.y,axis.x));
    float track=dot(x,axis)+.44*sin(along*.028+rot);
    float across=abs(mod(track+12.,24.)-12.);
    float mark=abs(across-1.042);
    float lineWidth=min(d*.00098,.81);
    float lanes=1.-smoothstep(max(.0,.223-lineWidth),.37+lineWidth,mark+.153*jitter);
    lanes*=1.-smoothstep(249.,984.,d);
    float fold=smoothstep(-.076,.076,sin(track*.261799));
    float row=.5+.5*cos(track*10.472+sin(along*.038)*.77);
    float ripe=smoothstep(.439,.645,fm.r);
    float spring=smoothstep(-.16,.033,fm.g-fm.r);
    float order=.436+.281*sin(fm.r*39.2)+.19*spring+.11*rough;
    order=clamp(order,.36,.887);
    float plough=sin(track*4.189)*.053+.065*(row-.5);
    float strip=(fold-.5)*.079+.049*sin(track*.262)+.027*sin(track*.103);
    strip+=plough*(1.-smoothstep(37.,279.,d));
    strip*=order*(1.-smoothstep(2480.,4260.,d));
    float dry=smoothstep(.183,.774,rough*.68+.37*detail);
    float bands=.046*cos(track*.532+.54*mesa)+.022*cos(track*1.308);
    strip+=bands*order*(1.-smoothstep(366.,1568.,d))+.116*(dry-.48);
    float ditch=smoothstep(.06,.259,field.a)*(1.-smoothstep(.368,.804,field.a));
    vec3 fieldTint=vec3(fm.r,fm.g,.047+fm.g*.335);
    fieldTint*=vec3(1.+.017*ripe-.067*spring,1.015-.054*ripe,1.029)*(.904+.186*mesa+.08*rough+strip);
    float pass=(1.-smoothstep(1.3,2.6,across))*(1.-smoothstep(501.,2038.,d));
    fieldTint=mix(fieldTint,vec3(.425,.351,.242)*(.67+.64*detail),.433*lanes);
    fieldTint*=1.-.156*lanes-.054*pass;
    base=mix(base,fieldTint,crop)*(1.-.184*ditch);
    grainRelief=crop*(.249*plough-.058*lanes);
`
