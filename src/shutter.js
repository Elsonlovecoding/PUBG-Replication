import * as T from 'three'
import {transfer} from './daylight.js'
import {incident} from './conditions.js'

// Integrate moving blades over a short shutter exposure. Project one
// texel's angular footprint as well, so the blades soften in the distance
// instead of aliasing into intermittent, apparently stationary spokes.
export function rotorSweep(a,light){
 const span=a.axis===1?.209:a.axis===2?.485:1.124
 const mat=new T.ShaderMaterial({
  uniforms:{skyMood:light.shared.skyMood,interval:{value:2*Math.PI/a.n},shutter:{value:span},sun:light.shared.sun},
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 rotorUV;
   varying vec3 axis;
   void main(){
    rotorUV=position.xy;
    axis=mat3(modelMatrix)*vec3(0.,0.,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:transfer+incident+`
   #include <logdepthbuf_pars_fragment>
   varying vec2 rotorUV;
   varying vec3 axis;
   uniform float interval,shutter;
   uniform vec3 sun;
   void main(){
    #include <logdepthbuf_fragment>
    float r=length(rotorUV);
    float pixel=max(.0001,fwidth(r));
    float angle=abs(mod(atan(rotorUV.y,rotorUV.x+.00001)+interval*.5,interval)-interval*.5);
    float w=min(interval*.394,(.027-.011*pow(r,3.))/max(.023,r));
    float halfTime=min(.491*interval,.5*shutter+.33*pixel/max(.023,r));
    float arc=max(.0,min(halfTime,angle+w)-max(-halfTime,angle-w));
    float coverage=clamp(.522*arc/halfTime,.0,1.);
    float tip=smoothstep(.895-pixel,.895+pixel,r);
    float edge=smoothstep(.941-pixel,.941+pixel,r);
    vec3 paint=mix(vec3(.121,.138,.149),mix(vec3(.949,.902,.767),vec3(.756,.129,.062),edge),tip);
    float alpha=coverage+.041*tip+.024*edge;
    alpha*=1.-smoothstep(.995-pixel,.995+pixel,r);
    if(alpha<.004)discard;
    vec3 lit=.431*domeColor()+beamColor()*max(.04,dot(gl_FrontFacing?axis:-axis,sun));
    gl_FragColor=vec4(record(paint*sqrt(lit)),alpha);
   }`,
  side:T.DoubleSide,depthWrite:false,transparent:true
 })
 mat.forceSinglePass=true
 return mat
}
