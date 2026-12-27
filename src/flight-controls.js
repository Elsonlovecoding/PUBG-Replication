import * as T from 'three'
import {Kit} from './geometry.js'
import {clamp,cos,sin,range} from './math.js'

// Hinge axes are in aircraft space. Each real panel rotates rigidly around
// its own swept hinge, including the rivets and inked seams on that panel.
export class FlightControls{
 constructor(){this.joints=[]}
 hinge(channel,side,a,b){
  const kit=new Kit(),origin=new T.Vector3(...a)
  const axis=new T.Vector3(...b).sub(origin).normalize().multiplyScalar(side||1)
  this.joints.push({kit,origin,axis,channel,side})
  return kit
 }
 build(group,material){
  for(const p of this.joints){
   const mesh=p.kit.mesh(material)
   mesh.geometry.translate(-p.origin.x,-p.origin.y,-p.origin.z)
   mesh.position.copy(p.origin)
   mesh.name=p.channel
   group.add(mesh);p.mesh=mesh;delete p.kit
  }
 }
 pose(time,v){
  const down=v?1-(v.retraction||0):0
  const steer=v?v.steer:.041*cos(.246*time)
  const flap=down*(.181+.246*range(5,34,v?.speed||0))
  const lift=v?clamp(v.vertical/v.spec.climb,-1,1):.046*sin(time*1.41)
  for(const p of this.joints){
   const a=p.channel==='rudder'?.235*steer:p.channel==='elevator'?-.29*lift-.043*down:
    p.channel==='flap'?flap:-p.side*steer*.258
   p.mesh.quaternion.setFromAxisAngle(p.axis,a)
  }
 }
}

// The nose wheels sweep aft. Both main bogies tuck up into the fairings.
// Keep the oleo and wheel hubs on the same transform throughout the cycle.
export function landingGear(main,nose,fraction){
 const f=range(0,1,fraction)
 main.visible=nose.visible=f<.9997
 main.position.set(-.246*sin(f*Math.PI),2.745*f,0)
 main.scale.z=1-.316*f
 const a=-1.565*f
 nose.rotation.z=a
 nose.position.set(10.671*(1-cos(a))+2.54*sin(a),2.54*(1-cos(a))-10.671*sin(a)+.369*f,0)
}
