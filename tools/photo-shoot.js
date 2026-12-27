// Regenerate photographs at matched poses. The original captures are kept
// inside the last saved field guide so it can be rebuilt after unpacking.
import {spawnSync} from 'node:child_process'
import {roster} from '../src/vehicles.js'
const compare='flight overhead bank north fields flyover wash pier classroom school village city summit forest beach port shore'.split(' ')
const light='flight mainland beach village route descent summit'.split(' ')
const places='top mainland town northbank toward haze west ferry channel country glide baler shop suburban ground village school stairs classroom field bank gym summit valley hangar gates tower cab service'.split(' ')
const shoot=(set,keys,sky=0,rides=false,clean=true,seconds=0)=>{
 if(process.argv.length>2&&!process.argv.slice(2).includes(set))return
 const env={...process.env,SET:set,SKY:String(sky),W:'1280',H:'720',LEVEL:'3',CLEAN:clean?'1':'',SECONDS_IN:String(seconds)}
 const proc=spawnSync(process.execPath,['tools/'+(rides?'rides':'lookbook')+'.js',...keys],{env,stdio:'inherit'})
 if(proc.status!==0)throw Error('Could not render '+set)
}
shoot('matched',compare,0,false,false)
for(let i=0;i<4;i++)shoot('time'+i,light,i)
shoot('daytrip',places)
shoot('sunset','lowSun toward ferry baler shore pierhead'.split(' '),1)
shoot('streetlights',['control','cab','gates','crossroads'],3)
shoot('autos',roster.map(d=>d.id),0,true)
shoot('leaving',['bus','rickshaw','quad','bike','sidecar','scooter','cycle','truck','carrier','pickup','buggy','coupe'],0,true,true,2.66)
shoot('driving',['coupe-eye','bus-eye','bike-eye','buggy-eye','transport-deck','heli-flight','glider-flight','prop-right','float-bank','transport-aero'],0,true)
shoot('harbor',['jetski-arc','launch-arc','cabin-turn','rib-side','launch-eye','cabin-eye','heli-hover','heli-deck'],1,true,true,3.6)
shoot('raindrops',['sedan-eye','suv-eye','truck-turn','coupe-slide','bike-turn'],2,true,true,3.1)
shoot('cabins',roster.map(d=>d.id+(d.air?'-deck':'-eye')),0,true)
shoot('busline',['bus-back','bus-turn','bus-side','bus-top'],0,true,true,3.63)
