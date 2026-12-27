import * as T from 'three'

// Every luminous panel in an active building or the transport carries
// a center and emitting area. Upload at most eight near the visible room.
const count=8
export class Fixtures{
 constructor(shared){
  shared.bulbs={value:this.bulbs=Array.from({length:count},()=>new T.Vector4())}
  shared.bulbCount={value:0}
  this.count=shared.bulbCount
  this.distance=new Float32Array(count)
  this.temp=new T.Vector3()
 }
 update(scene,eye,airplane){
  let n=0
  const insert=(a,transform)=>{
   const center=this.temp.set(a.x,a.y,a.z)
   if(transform)center.applyMatrix4(transform)
   const dx=center.x-eye.x,dy=center.y-eye.y,dz=center.z-eye.z
   if(dy<-1.86||dy>13.)return
   const distance=dx*dx+dz*dz+dy*dy*1.38
   if(distance>318.||n===count&&distance>=this.distance[n-1])return
   let i=n
   if(n<count)n++
   while(i&&distance<this.distance[i-1]){
    if(i<count){this.bulbs[i].copy(this.bulbs[i-1]);this.distance[i]=this.distance[i-1]}
    i--
   }
   this.distance[i]=distance
   this.bulbs[i].set(center.x,center.y,center.z,a.w)
  }
  if(airplane.visible&&eye.distanceToSquared(airplane.position)<780){
   airplane.updateMatrixWorld()
   for(const obj of airplane.children)if(obj.userData.emitters)for(const a of obj.userData.emitters)insert(a,airplane.matrixWorld)
  }else if(eye.y<605){
   for(const obj of scene.children)if(obj.visible&&obj.userData.emitters)for(const a of obj.userData.emitters)insert(a)
  }
  this.count.value=n
 }
}

export const fixtures=`
 uniform vec4 bulbs[${count}];
 uniform int bulbCount;
 vec3 roomLight(vec3 p,vec3 n,vec3 view,vec3 albedo,float rough){
  vec3 amount=vec3(0.);
  for(int i=0;i<${count};i++){
   if(i>=bulbCount)break;
   vec4 b=bulbs[i];
   vec3 ray=b.xyz-p;
   float r2=dot(ray,ray);
   if(r2>39.||ray.y<-.37||ray.y>3.33)continue;
   float power=b.w*(1.-smoothstep(12.,39.,r2))/(1.24+r2);
   float cut=smoothstep(-.344,.177,ray.y)*(1.-smoothstep(2.958,3.322,ray.y));
   vec3 l=ray*inversesqrt(max(.00002,r2));
   float orientation=max(0.,dot(n,l));
   float footprint=.269+.718*max(.0,l.y);
   float illum=footprint*(orientation+.074);
   float shine=pow(max(.0,dot(reflect(-view,n),l)),mix(99.,4.,rough))*.128*(1.-rough);
   amount+=vec3(1.,.889,.702)*power*cut*(albedo*albedo*illum+shine);
  }
  return amount;
 }
`

