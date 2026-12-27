import * as T from 'three'
import {PI,cos,sin,wrap,clamp,range} from './math.js'
import {stick,stickAngle} from './small-panel.js'
import {orientation,heave} from './rolling-stock.js'

// Articulate the existing skinned character. All targets are specified in
// the driver's local frame so a roll of the aircraft also rolls both hands.
const tip=new T.Vector3(),pole=new T.Vector3(),first=new T.Vector3(),rest=new T.Vector3()
const rotation=new T.Quaternion(),end=new T.Quaternion(),rot=new T.Euler()
const up=new T.Vector3(0,1,0),face=new T.Quaternion().setFromAxisAngle(up,PI/2)
function reach(a,b,c,pitch){
 const parent=a.parent
 parent.worldToLocal(tip)
 tip.sub(a.position)
 parent.getWorldQuaternion(rotation).invert()
 pole.applyQuaternion(rotation)
 const len1=b.position.length(),len2=c.position.length()
 const len=clamp(tip.length(),Math.abs(len1-len2)+.001,len1+len2-.0003)
 tip.setLength(len)
 const proj=(len*len+len1*len1-len2*len2)/(2*len)
 pole.addScaledVector(tip,-pole.dot(tip)/(len*len)).setLength(Math.sqrt(Math.max(0,len1*len1-proj*proj)))
 first.copy(tip).multiplyScalar(proj/len).add(pole)
 a.quaternion.setFromUnitVectors(rest.copy(b.position).normalize(),first.normalize())
 first.multiplyScalar(len1)
 tip.sub(first).applyQuaternion(end.copy(a.quaternion).invert())
 b.quaternion.setFromUnitVectors(rest.copy(c.position).normalize(),tip.normalize())
 c.quaternion.copy(b.quaternion).invert().multiply(end).multiply(pitch.premultiply(rotation))
}
const axis=new T.Vector3(1,0,0),align=new T.Quaternion()
export function drivePose(s,root,b,x,y,z){
 const v=s.vehicle,d=v.spec,id=v.id,cycle=id==='cycle',ski=id==='jetski',bars=!!d.bike||id==='rickshaw'
 const cycleA=v.crank||0
 orientation(v,s.time,rot)
 root.position.fromArray(d.seat)
 root.position.y+=d.boat?.145:.062
 root.position.applyEuler(rot)
 root.position.x+=x;root.position.y+=y+heave(v,s.time);root.position.z+=z
 root.quaternion.setFromEuler(rot).multiply(face)
 // Torso leans from the hips, with a compensating neck rotation. The
 // rider's gaze anticipates the turn while allowing free camera orbit.
 const lean=cycle?.437:bars?.386:ski?.197:.029
 const steer=v.steer,side=wrap(s.face-s.yaw)
 b.Hips.position.set(0,0,0)
 b.Hips.rotation.set(lean*.437,0,0)
 b.Spine.rotation.set(lean*.48+.013*sin(s.time*3.366),-.083*steer,.052*steer)
 b.Chest.rotation.set(lean*.083,0,cycle?.026*cos(cycleA):0)
 b.Neck.rotation.set(-.55*lean,.214*clamp(side,-1,1),0)
 b.Head.rotation.set(-.378*lean-.113*s.pitch+.013*cos(s.time*2.478),-.257*steer+.457*clamp(side,-1,1),v.roll*.217)
 root.updateMatrixWorld(true)
 for(let i of [1,-1]){
  const key=i===1?'L':'R'
  const a=cycleA+(i>0?0:PI)
  if(cycle)tip.set(i*.143,-.551+.155*cos(a),.073+.155*sin(a))
  else if(ski)tip.set(i*.374,-.299,-.047)
  else if(bars)tip.set(i*(id==='quad'?.306:.241),-.426,id==='scooter'?.222:-.051)
  else tip.set(i*.169,-.282,.481)
  pole.set(.26*i,.48,.93)
  tip.applyMatrix4(root.matrixWorld);pole.applyQuaternion(root.quaternion)
  align.setFromAxisAngle(axis,cycle?.149+.174*sin(a):bars?.131:-.213).premultiply(root.quaternion)
  reach(b['Thigh'+key],b['Shin'+key],b['Foot'+key],align)
  if(ski)tip.set(i*.302,.139,.365)
  else if(bars)tip.set(i*.275,cycle?-.044:.086,.447)
  else if(stick(d)){
   const a=steer*.324,b=stickAngle(v)
   if(i<0)tip.set(-.052-.367*sin(a)*cos(b),-.156+.367*cos(a)*cos(b),.335-.367*sin(b))
   else tip.set(.244,.112,.139)
  }
  else if(d.air){
   const angle=.596*steer
   tip.set(i*.146*cos(angle)-.072*sin(angle),(id==='transport'?.208:.155)+.072*cos(angle)+i*.146*sin(angle),.363)
  }
  else{
   const angle=.461+steer*.596*i
   tip.set(i*.16*cos(angle),.285+.16*sin(angle)-(d.boat?.121:.045),d.boat?.379:.387)
  }
  pole.set(.4*i,-1,-.27)
  tip.applyMatrix4(root.matrixWorld);pole.applyQuaternion(root.quaternion)
  align.setFromAxisAngle(axis,-1.363).premultiply(root.quaternion)
  reach(b['Shoulder'+key],b['Elbow'+key],b['Hand'+key],align)
 }
}
