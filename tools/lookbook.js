// Re-render real game scenes under repeatable lighting and fixed camera poses.
// This tool freezes input integration and exposure settles through normal rendering.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const file=process.env.BUILD||'dist/PUBG Replication.html'
const out=process.env.SET||'look'
const width=+(process.env.W||1280),height=+(process.env.H||720)
const quality=+(process.env.LEVEL??3),clock=+(process.env.SUN||17.17)
const shots={
 flight:null,
 top:[0,0,.348,0,-.319,false,'above'],
 ferry:[0,0,-.34,9,-.319,false,'above'],
 mainland:[0,0,-.48,21,-.319,false,'above'],
 town:[0,0,-.05,32,-.319,false,'above'],
 northbank:[0,0,.734,48,-.319,false,'above'],
 overhead:[0,0,.2,0,-1.105,false,'fly'],
 bank:[0,0,.41,6,-.564,false,'fly'],
 north:[0,0,.56,14,-.392,false,'fly'],
 fields:[0,0,-.61,25,-.746,false,'fly'],
 flyover:[0,0,.62,35,-.526,false,'fly'],
 west:[0,0,-1.75,40,-.409,false,'fly'],
 headland:[0,0,.13,57,-.368,false,'fly'],
 atlas:[0,0,-.49,68,-1.104,false,'fly'],
 belly:[0,0,2.519,22,.281,false,'fly'],
 clouds:[0,0,4.19,12,-.714,false,'fly'],
 shore:[-317,1060,3.94,0,-.12],
 beach:[-317,1071,4.03,0,-.208,true],
 wash:[-317,1073,3.47,0,-.57,true],
 harbor:[-1106,1642,2.1,0,-.204,true],
 bridge:[1428,1172,-1.221,0,-.12],
 pier:[-1082,1667,-1.149,0,-.063],
 glide:[-664,1491,2.465,121,-.533,true],
 sea:[0,1022,4.156,0,-.22],
 swim:[1730,890,3.98,0,-.31],
 eye:[1730,890,4.025,0,-.131,true],
 deep:[-3300,2777,4.152,0,-.029,true],
 city:[-476,-48,.04,0,-.077],
 street:[-370.85,73.79,.34,0,-.13,true],
 summit:[1635,-2761,3.36,67,-.432,true],
 baler:[-923,1016.25,1.17,0,-.206,true],
 thresh:[-964,434,1.74,0,-.139,true],
 cereal:[-888,1002,.38,0,-.083,true],
 southfields:[-1105,1100,1.105,143,-.718,true],
 silo:[-803,1247,-.752,307,-.696,true],
 rows:[-580,885,-.394,19,-.181,true],
 channel:[-1247,652,1.276,96,-.721,true],
 farm:[-860,784,1.14,0,-.108],
 forest:[-300,-2000,1.36,0,-.12],
 port:[-1972,-1311,.022,0,-.045],
 school:[120.3,-766,.05,0,.069,true],
 gym:[122,-835,-.96,0,-.109,true,32.06],
 classroom:[136,-806.56,-.29,0,-.057,true,32.06],
 village:[-465,31,-.236,31,-.473,true],
 sun:[-335,1057,4.156,0,.168,true],
 platform:[305.9,2384.9,-.701,0,-.149,true,72.29118],
 entry:[304,2395,0,0,.1,true],
 control:[333,2412,-.763,0,.467,true],
 cab:[304,2385.9,2.51,0,-.236,true,72.29118],
 cabwide:[303,2385.9,-.819,0,-.186,true,72.29118],
 service:[245,2451,1.001,41,-.391,true],
 holding:[143,2418,1.71,0,.015,true],
 tarmac:[298,2254,3.244,364,-1.096,true],
 runway:[-69,2457,1.571,0,-.055,true],
 descent:[-187,2444,1.56,121,-.424,true],
 apron:[80,2431,-.621,0,-.031,true],
 eastend:[681,2464,-1.59,36,-.156,true],
 tower:[121,2530,2.666,113,-.573,true],
 gates:[304,2395,1.57,46,-.381,true],
 base:[485,2023,3.805,90,-.37,true],
 valley:[-300,1023,3.93,98,-.47,true],
 church:[-606.36,-122.05,0,0,.084,true],
 pierhead:[-1110,1657,-2.15,0,-.254],
 river:[-622,-927,-1.7,0,-.11,true],
 stairs:[-440.94,-78.74,3.77,0,-.08,true,'house'],
 face:[-476,-48,0,0,-.185,false,'face'],
 lake:[788,-1800,4,0,-.217],
 dive:[0,0,0,0,0,false,'dive'],
 chute:[0,0,0,0,0,false,'chute'],
 aircraft:[0,0,0,0,0,false,'nose'],
 cabin:[0,0,0,0,0,true,'hold'],
 plane2:[0,0,0,0,0,false,'wing'],
 shoreward:[-317,1085,.15,0,-.086],
 under:[1389.8,1340,.1,0,-.16],
 towers:[3150,410,-.254,114,-.358,true],
 open:[-3180,2740,4.158,5,-.395,true],
 field:[-836,788,4.163,0,-.015,true],
 bend:[-480.77,16.85,-2.504,0,-.106,true],
 route:[-370.85,73.79,-.954,0,-.176,true],
 crossroads:[-372,73,-1.62,28,-.649,true],
 waterfront:[-1141.23,1305.81,-2.31,0,-.079,true],
 country:[345.42,574.78,-1.56,0,-.093,true],
 motorway:[1656.13,486.03,2.633,0,-.191,true],
 freight:[-2010.4,-1578,1.921,0,-.145,true],
 ground:[-465,31,-.236,0,-.073,true],
 alley:[-482,17,.634,0,-.091,true],
 house:[-468.05,44.26,.830,0,.096,true],
 cottage:[-434.64,9.28,-2.32,0,.051,true],
 shop:[-438.64,41.37,.814,0,.113,true],
 brick:[-420.58,-10.76,-2.276,0,.074,true],
 garage:[-514.75,-54.95,-2.382,0,.082,true],
 flats:[256.5,-672.38,.199,0,.216,true],
 office:[252.86,-780.89,.18,0,.127,true],
 wharf:[-1600.69,-1222.8,-.051,0,.18,true],
 foundry:[2541.37,192.24,-.303,0,.171,true],
 barn:[-758.73,-145.07,-1.176,0,.127,true],
 hut:[-256.62,637.59,-.006,0,.04,true],
 barracks:[-202.48,2016.19,-.09,0,.165,true],
 hangar:[3.34,2365.36,-3.024,0,.274,true],
 suburban:[-466,-39,1.156,18,-.291,true],
 westend:[-518.4,-102.7,.37,0,-.064,true],
 haze:[1304,184,4.19,623,-.209,true],
 fall:[-1009,-1315,4.062,471,-.351,true],
 toward:[0,0,4.167,25,-.329,false,'fly'],
 lowSun:[-16,-1239,4.086,297,-.155,true],
 dusk:[-1690,467,4.117,377,-.01,true],
 lowland:[-366,307,4.29,85,-.191,true],
 landing:[-317,1073,4.16,0,.31],
 gutter:[1386,1347,.028,0,.041,true],
 pilings:[1437,1338,-1.13,0,-.064],
 inland:[-322,1070,.12,0,-.193,true],
 surf:[-329,1074,2.354,0,-.341,true],
 across:[-1110,1650,1.18,0,-.073,true],
 quay:[-1968,-1256,1.22,0,-.3,true]
}
const selected=process.argv.slice(2)
const keys=selected.length?selected:Object.keys(shots)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--enable-webgl']})
const folder='scratch/'+out
mkdirSync(folder,{recursive:true})
const errors=[],warnings=[],frames={}
try{
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 await p.context().setOffline(true)
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,2700));console.error(errors.at(-1))}else if(m.type()==='warning')warnings.push(m.text().slice(0,380))})
 const dest=pathToFileURL(file);dest.search='?test'
 const start=Date.now()
 await p.goto(dest.href,{timeout:120000})
 await p.waitForFunction(()=>window.ks?.root.dataset.ready==='true',null,{timeout:150000})
 console.log('Ready',Date.now()-start,'ms')
 await p.evaluate(q=>{
  ks.quality.set(q[0]);for(let k=0;k<q[1];k++)ks.api.sky()
  ks.input.clean=q[2]
  window.integrate=ks.sim.tick.bind(ks.sim)
  ks.sim.tick=()=>{}
 },[quality,+process.env.SKY||0,!!process.env.CLEAN])
 for(let key of keys){
   assert.ok(key in shots,key)
   const pose=shots[key]
   await p.evaluate(([args,now,key])=>{
    const {sim:s,inspect,world,boom,input}=ks
    input.restart();input.debug=false;input.focused=true
    const [x,z,yaw,h,pitch,eye,extra]=args||[]
    if(extra==='fly'||extra==='above'){
      for(let i=0;i<60*h;i++)integrate({})
      s.yaw=yaw;s.pitch=pitch;s.save()
      if(extra==='above'){boom.toggleOverhead(s);boom.crane=1}
    }else if(extra==='dive'||extra==='chute'){
     s.action();for(let i=0;i<60*(extra==='dive'?14:36);i++)integrate({})
     s.pitch=extra==='dive'?-.74:-.318
    }else if(extra==='nose'){s.yaw=3.86;boom.zoom=.76;s.pitch=-.19}
    else if(extra==='hold'){s.first=true;s.yaw=-.08;s.pitch=-.21}
    else if(extra==='wing'){s.yaw=4.54;boom.zoom=.85;s.pitch=-.082}
    else if(args){
     const base=extra==='house'?world.buildings.find(b=>b.chartX===447&&b.chartZ===493).y:typeof extra==='number'?extra:null
     inspect.place(x,z,yaw,h,base)
     s.first=!!eye;s.pitch=pitch
     if(extra==='face'){s.yaw+=Math.PI;boom.zoom=.69}
     if(s.swimMode){
      s.y=-1.25;s.splash=false;s.age=6;s.gait=6.82;s.forward=1
      if(['swim','sea'].includes(key)){s.pace=1.96;s.vx=1.96*Math.sin(yaw);s.vz=-1.96*Math.cos(yaw)}
      s.save()
     }
    }
    s.time=extra==='fly'||extra==='above'?h:now
   },[pose,clock,key])
   if(process.env.CLEAN)await p.evaluate(()=>{ks.input.clean=true;ks.hud.noticeTime=0})
   await p.evaluate(async()=>{
    const next=()=>new Promise(r=>requestAnimationFrame(r))
    const start=performance.now()
    let stable=0
    for(let i=0;i<125&&stable<4;i++){
      await next()
      if(ks.stream.wait.length+ks.stream.busy+ks.stream.done.length+ks.districts.jobs.length===0&&i>14&&performance.now()-start>420)stable++
      else stable=0
    }
   })
   const snap=await p.screenshot({path:folder+'/'+key+'.png',timeout:90000})
   frames[key]=await p.evaluate(()=>{const {sim:s,stream:m,inspect:d,renderer:r,camera:c}=ks
    return {state:s.state,pos:c.position.toArray(),view:c.quaternion.toArray(),calls:r.info.render.calls,tris:r.info.render.triangles,jobs:m.wait.length+m.busy+m.done.length,bulbs:ks.light.shared.bulbCount?.value||0,assets:d.resources().mb,passes:ks.effects?.stats||null}
   })
   if(process.env.SMALL)await sharp(snap).resize(+process.env.SMALL).jpeg({quality:91}).toFile(folder+'/'+key+'.jpg')
   const f=frames[key];console.log(key,f.state,f.pos.map(x=>x.toFixed(1)).join(','),f.calls,f.tris,f.jobs,f.passes?.mirror)
   if(errors.length)break
 }
 assert.deepEqual(errors,[])
}finally{
 writeFileSync(folder+'/frames.json',JSON.stringify({width,height,quality,clock,errors,warnings,frames},null,2))
 await browser.close()
}
