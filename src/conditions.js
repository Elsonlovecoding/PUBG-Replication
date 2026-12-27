// A lighting change is a scene cut. Keep the sun, its shadow cameras,
// the atmosphere, water, sky and local reflections on the same preset.
export const skies=[
 {name:'Daylight',altitude:.85,key:0xffebcd,lux:3.96,dome:0xc4ddff,soil:0xb79c7f,fill:1.16},
 {name:'Golden hour',altitude:.198,key:0xffb364,lux:4.18,dome:0xaec7f1,soil:0xc39478,fill:.753},
 {name:'After rain',altitude:.569,key:0xffead4,lux:1.803,dome:0xd4e2f5,soil:0xaca498,fill:1.22},
 {name:'Blue hour',altitude:.154,key:0xff9d69,lux:.423,dome:0xa2bfff,soil:0x988396,fill:.463}
]
export function setSky(light,index){
 const mode=skies[index]
 if(!mode)return
 light.sky=index
 const source=light.shared.sun.value.set(-.69,mode.altitude,.43).normalize()
 light.shared.skyMood.value.set(+(index===1),+(index===2),+(index===3))
 light.up.crossVectors(source,light.right).normalize()
 const {sun,ambient,renderer}=light
 sun.color.set(mode.key);sun.intensity=mode.lux
 ambient.color.set(mode.dome);ambient.groundColor.set(mode.soil);ambient.intensity=mode.fill
 renderer.shadowMap.needsUpdate=true
}
export const incident=`
 uniform vec3 skyMood;
 vec3 beamColor(){
   return vec3(1.)+skyMood.x*vec3(.219,-.413,-.72)
                +skyMood.y*vec3(-.711,-.675,-.621)
                +skyMood.z*vec3(-.865,-.94,-.96);
 }
 vec3 domeColor(){
   return vec3(1.)+skyMood.x*vec3(-.362,-.421,-.277)
                +skyMood.y*vec3(.071,.154,.196)
                +skyMood.z*vec3(-.898,-.819,-.657);
 }
 vec3 cloudTint(vec3 lit){
   return lit*(1.-skyMood.y*.037)+vec3(.051,.073,.094)*skyMood.y;
 }
`
