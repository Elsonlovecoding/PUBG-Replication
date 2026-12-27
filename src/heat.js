import * as T from 'three'

// A hot stream originates at each exhaust on the cargo plane. Retain the
// endpoints in eye space for the film pass, including during a bank or jump.
const frame=new T.Matrix4(),eye=new T.Vector3()
export function exhaustUniforms(){
 return {exhaustAxis:{value:new T.Vector4(0,0,0,0)},
  outlet:{value:Array.from({length:4},()=>new T.Vector3())}}
}
export function positionExhaust(uniforms,camera,plane,power){
 const axis=uniforms.exhaustAxis.value
 axis.w=0
 if(!plane||power<.01)return 0
 const group=plane.group
 group.updateWorldMatrix(true,false)
 frame.multiplyMatrices(camera.matrixWorldInverse,group.matrixWorld)
 const dist=eye.setFromMatrixPosition(frame).length()
 if(dist>188)return 0
 eye.set(0,-.035,1).transformDirection(frame)
 axis.set(eye.x,eye.y,eye.z,power*Math.min(1,(188-dist)/86))
 for(let i=0;i<4;i++){
  const p=uniforms.outlet.value[i].copy(plane.props[i].position)
  p.z+=7.622
  p.applyMatrix4(frame)
 }
 return axis.w
}

export const jetRefraction=`
 uniform vec3 outlet[4];
 uniform vec4 exhaustAxis;
 uniform highp sampler3D vaporMap;
 uniform float clock;
 vec2 exhaustUV(float raw){
   if(exhaustAxis.w<.001)return vUv;
   vec3 ray=normalize(vec3((2.*vUv-1.)*extent,-1.));
   vec3 axis=exhaustAxis.xyz;
   float parallel=dot(axis,ray),den=max(.0001,1.-parallel*parallel);
   float weight=0.,front=0.;
   vec3 samplePos=vec3(0.);
   float sceneDepth=meter(raw);
   for(int i=0;i<4;i++){
    // Closest point of the viewing ray to a finite expanding tube.
    vec3 source=outlet[i];
    float u=dot(source,ray);
    float k=clamp((u*parallel-dot(source,axis))/den,0.,23.);
    float len=u+k*parallel;
    float depth=-ray.z*len;
    if(depth>sceneDepth||depth<2.)continue;
    vec3 offset=ray*len-source;
    vec3 d=offset-axis*k;
    float width=.357+.077*k;
    float radius2=dot(d,d)/(width*width);
    if(radius2>1.)continue;
    float intensity=(1.-radius2)*(1.-smoothstep(1.,23.,k))*smoothstep(0.,1.4,k);
    if(intensity>weight){
     weight=intensity;
     samplePos=offset+source*.041;
     front=depth;
    }
   }
   if(weight<.001)return vUv;
   vec3 p=eyeAxes*(samplePos-axis*(clock*4.36));
   vec2 wav=texture(vaporMap,p*.133).rg-.5;
   wav+=.554*(texture(vaporMap,p.yzx*.321+vec3(clock*.122,0.,.351)).gr-.5);
   vec2 delta=wav*.368*exhaustAxis.w*weight/(extent*max(24.,front));
   vec2 to=vUv+delta;
   return meter(depthAt(to))>front?to:vUv;
 }
`
