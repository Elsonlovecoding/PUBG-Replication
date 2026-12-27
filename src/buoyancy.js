import {spectrum} from './waves.js'
import {TAU,abs,cos,sin,range,sqrt,max} from './math.js'

// Use the shader's rounded phase constants. Even small phase errors matter
// several kilometres away from the origin and late in a flight.
const harmonic=spectrum.map(([length,amp,angle,phase])=>{
 const k=TAU/length
 return [k*cos(angle),k*sin(angle),sqrt(9.81*k),amp,phase].map(x=>+x.toFixed(6))
})
const sinc=a=>abs(a)<.0001?1-a*a/6:sin(a)/a

// Average each sinusoid over a rectangular waterplane, not a single point.
// A short, crosswise wave tilts a launch but hardly lifts its entire keel.
// The encounter rate attenuates chop a fast-moving hull cannot follow.
export function floatHull(v,t,x,z,depth){
 const target=v.swell??={rise:0,pitch:0,roll:0}
 const d=v.spec,c=sin(v.yaw),s=-cos(v.yaw),time=t%16000
 const offshore=range(.07,4.7,depth)*(.69+.31*range(3,14,depth))
 const halfL=d.length*.406,halfW=d.width*.392
 const cutoff=5.22+4.93/d.length
 let rise=0,pitch=0,roll=0
 for(const [kx,kz,w,a,b] of harmonic){
  const along=kx*c+kz*s,across=kz*c-kx*s
  const relative=(w-along*v.speed)/cutoff
  const response=1/sqrt(1+relative**4)
  const wave=a*sinc(along*halfL)*sinc(across*halfW)*response*offshore
  const phase=x*kx+z*kz-time*w+b,slope=wave*cos(phase)
  rise+=wave*sin(phase)
  pitch+=slope*along
  roll-=slope*across
 }
 if(depth<2.73){
  // At a berth the shorter swash replaces the deep-water wave train.
  const surf=(1-range(.45,2.73,depth))*range(-.12,.94,depth)
  const surfNoise=sin(.132*x+.054*z+.5*sin(z*.302))
  const a=time*1.247+depth*3.39+x*.081-z*.108+1.62*surfNoise
  const b=time*1.864+depth*4.89-.178*x-.044*z+.7*surfNoise
  rise+=surf*(.119*sin(a)+.049*sin(b)+.032*sin(2*a+.473)+.042)
 }
 // During amphibious transitions, wheels continue to support the craft.
 const wet=d.amphibious?range(.04,.916,max(0,depth)):1
 target.rise=rise*wet;target.pitch=pitch*wet;target.roll=roll*wet
 return target
}
