import * as T from 'three'

// The entire grid translates with the observer. The displacement, normals,
// bathymetry and wave phase use world coordinates so water does not follow them.
export function waveGrid(){
 const radial=121,around=192
 const xyz=[0,0,0],indices=[]
 let r=0
 for(let i=0;i<radial;i++){
  r+=i<102?.091+r*.053:.2+r*.303
  for(let j=0;j<around;j++){
   const a=Math.PI*2*j/around
   xyz.push(r*Math.cos(a),0,r*Math.sin(a))
   const p=i*around+j+1,n=i*around+(j+1)%around+1
   if(i===0)indices.push(0,n,p)
   else indices.push(p-around,n,p,p-around,n-around,n)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setIndex(indices)
 return geo
}

// Depth in metres from the uploaded island's terrain mesh. Baking a
// square-root encoding keeps the shallow part of the waterline continuous.
export const bathymetry=`
 uniform sampler2D shoal;
 float bedDepth(vec2 x){
   vec2 uv=(x*.256+1024.5)/2049.;
   float z=textureLod(shoal,uv,0.).r*(255./32.);
   return z*z-1.;
 }
`
// Two independently propagating bands. They also write the damp sand
// above the instantaneous swash, so the two surfaces meet on a moving edge.
export const swash=`
 float surge(vec2 x,float level,float broken){
   float a=clock*1.247+level*3.39+dot(x,vec2(.081,-.108))+1.62*broken;
   float b=clock*1.864+level*4.89+dot(x,vec2(-.178,-.044))+.7*broken;
   return .119*sin(a)+.049*sin(b)+.032*sin(2.*a+.473)+.042;
 }
`
// Each component uses deep-water dispersion, omega^2 = g k. Short
// wavelengths leave the mesh before the vertex spacing can undersample them.
export const spectrum=[
 [26,.136,.41,.7],[15.4,.106,.981,2.09],[10.2,.067,-.321,1.42],
 [6.15,.048,1.17,4.29],[3.95,.032,.225,1.084],[2.17,.019,1.959,3.34],
 [1.19,.011,-.65,1.81]
]
export const waveVary=`
 varying vec3 seaSlope;
 varying float waterLevel;
 uniform vec4 bather,wake;
 uniform sampler2D washField;
 uniform vec4 washExtent;
`
export const displacement=bathymetry+swash+waveVary+`
 uniform sampler2D noiseTex;
 void swell(inout vec3 wave,inout vec2 shift,vec2 x,float r,vec2 axis,float omega,float amplitude,float seed,float lengthM){
   float phase=dot(axis,x)-omega*clock+seed;
   float a=amplitude*(1.-smoothstep(2.02,5.15,r/lengthM));
   vec2 dir=axis*lengthM*.159154943;
   float sn=sin(phase),cs=cos(phase);
   // Small trochoidal horizontal displacement sharpens the illuminated crest.
   wave+=vec3(a*cs*axis,a*sn);
   shift+=dir*(.547*a*cs);
 }
 void oceanVertex(){
   float r=length(position.xz);
   vec2 x=cameraPosition.xz+position.xz;
   seaSlope=vec3(0.);
   vec2 shift=vec2(0.);
   float level=bedDepth(x);
   if(r<147.&&cameraPosition.y<350.){
    `+spectrum.map(([L,A,angle,phase])=>{
      const k=2*Math.PI/L
      const tuple=[k*Math.cos(angle),k*Math.sin(angle),Math.sqrt(9.81*k),A,phase,L].map(v=>v.toFixed(6))
      return 'swell(seaSlope,shift,x,r,vec2('+tuple.slice(0,2).join()+'),'+tuple.slice(2).join()+');'
    }).join('\n')+`
   }
   float shoaling=smoothstep(.07,4.7,level);
   float offshore=.69+.31*smoothstep(3.,14.,level);
   float safety=mix(.105,1.,smoothstep(.08,2.58,r+cameraPosition.y*.38));
   if(wake.w>.001)safety*=.26+.74*smoothstep(.25,1.76,length(x-bather.xy));
   seaSlope*=shoaling*offshore*safety;
   float amplitude=seaSlope.z;
   if(level<3.2&&r<142.){
     float rough=sin(dot(x,vec2(.132,.054))+.5*sin(x.y*.302));
     // Foam runs over small hollows in the wet sand. These break up
     // straight survey edges even where consecutive heights coincide.
     vec2 coastWind=clock*vec2(.0242,-.027);
     float ripple=textureLod(noiseTex,x*.065+coastWind*.234,0.).a-.5;
     float eddy=textureLod(noiseTex,x*.024+coastWind*.11,0.).a-.5;
     float shoalDrift=textureLod(noiseTex,x*.076,0.).r-.5;
     float tide=surge(x,level,rough+.652*eddy);
     float runup=1.-smoothstep(.45,2.73,level);
     float uneven=.209*eddy+.167*shoalDrift+.096*ripple*(1.-smoothstep(6.,26.,r));
     seaSlope.z+=(tide+uneven*runup)*runup*mix(.83,1.,safety)*(1.-smoothstep(56.,138.,r));
   }
   x+=shift*shoaling*offshore*safety;
   if(washExtent.w>.5&&r<129.){
    vec2 center=(x-washExtent.xy)*washExtent.z;
    if(max(abs(center.x),abs(center.y))<.49){
     vec4 trough=textureLod(washField,center+.5,0.);
     float lip=.243*trough.g-.092*trough.b;
     seaSlope.z+=lip*shoaling;
     amplitude+=lip;
    }
   }
   waterLevel=amplitude;
   P=vec3(x.x,seaSlope.z,x.y);
   N=normalize(vec3(-seaSlope.x,1.,-seaSlope.y));
 }`
