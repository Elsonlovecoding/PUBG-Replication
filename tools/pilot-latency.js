// Offline sensitivity check for the keyboard pilot used by precision.js.
// A key can stay down if the controller waits for a screenshot. These stalls
// are deliberately imposed in simulation ticks. They are not measured GPU lag.
import {buildWorld} from '../src/world.js'
import {Collision} from '../src/collision.js'
import {Simulation,DT} from '../src/sim.js'
import {flyToRoof} from './approach.js'
import {rand} from '../src/math.js'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const w=buildWorld(),c=new Collision(w)
const b=w.buildings.find(b=>b.chartX===541&&b.chartZ===406&&b.kind==='flats')
assert.equal(b.floors,5)
const y=b.y+b.floors*b.fh,target=[b.x,y,b.z]
const base=new Simulation(c)
for(let k=0;k<44/DT;k++)base.tick({})
const round=n=>+n.toFixed(3)
function run(seed,period,stall){
 const s=new Simulation(c)
 Object.assign(s,base)
 const random=rand(seed)
 const extraTicks=Math.ceil(random()*5),releaseDelay=Math.ceil(random()*2)
 for(let k=0;k<extraTicks;k++)s.tick({})
 s.action()
 for(let k=0;k<releaseDelay;k++)s.tick({})
 let held=false
 for(let step=0;!s.onFoot&&step<7500;){
  const keys=flyToRoof({...s,target}),key=k=>+keys.includes(k)
  const [min,max]=s.y-y>35?[5,7]:period
  let n=Math.floor(min+random()*(max+1-min))
  if(s.chute&&s.agl<20&&!held){n+=stall;held=true}
  for(let j=0;j<n;j++){
   s.look((key('ArrowRight')-key('ArrowLeft'))*.027,(key('ArrowUp')-key('ArrowDown'))*.018)
   s.tick({forward:key('w')-key('s'),right:key('d')-key('a'),sprint:!!key('Shift')})
   step++
  }
 }
 for(let k=0;k<50;k++)s.tick({})
 assert.equal(s.state,'ON_FOOT')
 return {d:Math.hypot(s.x-b.x,s.z-b.z),roof:s.grounded&&Math.abs(s.y-y)<.012}
}
const attempts=48
const report={target,attemptsPerCase:attempts,cutoffM:3,secondsPerTick:DT,
 note:'Same seeds in each case. The additional hold happens once at less than 20 m above the terrain or building directly below the character.',
 cases:[]}
for(const [period,stall] of [[[2,4],0],[[5,8],0],[[8,15],0],[[5,8],38],[[5,8],90]]){
 const samples=Array.from({length:attempts},(_,i)=>run(50731+i,period,stall))
 const d=samples.map(t=>t.d).sort((a,b)=>a-b)
 const row={terminalUpdateTicks:period,extraHeldTicks:stall,medianM:round((d[attempts/2-1]+d[attempts/2])/2),p95M:round(d[Math.ceil(.95*attempts)-1]),maxM:round(d.at(-1)),
   onRoof:samples.filter(t=>t.roof).length,withinTarget:samples.filter(t=>t.roof&&t.d<3).length}
 if(!stall)assert.equal(row.withinTarget,attempts)
 report.cases.push(row)
}
mkdirSync('reports',{recursive:true})
writeFileSync('reports/pilot-latency.json',JSON.stringify(report,null,2)+'\n')
console.table(report.cases)
