// All panels are captures from the same offline game. Relocating a camera
// or advancing the fixed-step simulation makes each view easy to repeat.
import {execFileSync} from 'node:child_process'
import {mkdirSync,copyFileSync} from 'node:fs'
import sharp from 'sharp'
mkdirSync('reports',{recursive:true})
mkdirSync('scratch',{recursive:true})
const views={
 transport:'',
 ramp:'s.first=true;s.yaw=-.08;s.pitch=-.21',
 nose:'s.yaw=3.86;boom.zoom=.76;s.pitch=-.19',
 chart:'input.toggleMap();ks.hud.map.select(-454,-42)',
 drop:'s.action();run(14);s.pitch=-.74',
 eye:'s.action();run(11);s.pitch=-1.315;s.first=true',
 wing:'s.action();run(36);s.pitch=-.318',
 approach:'s.action();run(46);input.keys.add("KeyA");s.pitch=-.235',
 city:'place(-476,-48,.04,0,-.077)',
 home:'place(-436.31,-85.11,3.77);boom.zoom=1.18',
 inside:'place(-440.94,-78.74,3.77);s.y=world.buildings.find(b=>b.chartX===447&&b.chartZ===493).y;s.save();s.first=true',
 bridge:'place(1386,1354,0);s.first=true;s.pitch=-.117',
 explorer:'place(-476,-48,3.14);s.yaw+=Math.PI;boom.zoom=.69;s.pitch=-.185;',
 woodland:'place(-300,-2000,1.36)',
 wheat:'place(-860,784,1.14)',
 village:'place(-465,31,-.236,31,-.473);s.first=true',
 harbor:'place(-1972,-1311,.022,0,-.045)',
 beacon:'place(-908,1510,.396);s.pitch=.238',
 shore:'place(-317,1060,3.94)',
 swim:'place(1730,890,0);s.yaw=3.98;s.pitch=-.31;input.keys.add("KeyW")',
 base:'place(485,2023,3.805,90,-.37);s.first=true',
 power:'place(3150,410,-.254,114,-.358);s.first=true',
 airstrip:'place(160,2457,1.54,0,-.09)',
 hills:'place(1635,-2761,.274,0,.06)',
 pier:'place(-1110.2,1570,3.142,0,-.09)',
 spans:'place(-664,1491,2.465,121,-.553);s.first=true',
 shelter:'place(1488.2,-304,Math.PI,0,-.05);s.y=97.42;s.first=true;s.save()',
 quarry:'place(-2150,1179,-.97,85,-.583);s.first=true',
 school:'place(206,-679,-.67,54,-.433);s.first=true',
 street:'place(-370.85,73.79,.34,0,-.13);s.first=true',
 north:'place(1170,-1706,1.58,90,-.429);s.first=true',
 summit:'place(1635,-2761,3.36,67,-.432);s.first=true',
 campus:'place(193,-661,-.45,111,-.66);s.first=true',
 courtyard:'place(120.3,-766,.05,0,.069);s.first=true',
 classroom:'place(136,-806.56,-.29,0,-.057);s.y=32.06;s.first=true;s.save()',
 gym:'place(122,-835,-.96,0,-.109);s.first=true;s.y=32.06;s.save()',
 pool:'place(84,-765,-.536,0,-.195);s.first=true;s.y=32.06;s.save()',
 steps:'place(81,-774,-1.32,0,.251);s.y=30.7;s.save()',
 clinic:'place(-2528,-838,.403,33,-.419);s.first=true',
 beds:'place(-2516.48,-896.83,1.583,0,-.11);s.y=14.7;s.first=true;s.save()',
 ambulances:'place(-2509,-868,-.576,0,.064);s.first=true',
 chapel:'place(-629,-91,.45,17,-.237);s.first=true',
 nave:'place(-606.36,-122.05,0,0,.084);s.first=true',
 streets:'place(112,-780);input.toggleMap();ks.hud.map.atlas.streets=true;ks.hud.map.changeZoom(15);ks.hud.map.cx=110;ks.hud.map.cz=-789'
}
if(!process.argv.includes('--assemble')){
 const args=Object.entries(views).map(([name,code])=>'review-'+name+':input.focused=true;'+code)
 execFileSync(process.execPath,['tools/views.js',...args],{stdio:'inherit',env:{...process.env,W:'1280',H:'720',WAIT:'1140'}})
}
const tileW=768,tileH=432,cols=4,gap=4
const items=await Promise.all(Object.keys(views).map(async(name,i)=>({
 input:await sharp('scratch/review-'+name+'.png').resize(tileW,tileH).png().toBuffer(),
 left:(i%cols)*(tileW+gap),top:Math.floor(i/cols)*(tileH+gap)
})))
await sharp({create:{width:cols*(tileW+gap)-gap,height:Math.ceil(items.length/cols)*(tileH+gap)-gap,channels:3,background:'#121516'}})
 .composite(items).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('reports/review.jpg')
const school=['campus','courtyard','classroom','gym','pool','steps']
await sharp({create:{width:2560+gap,height:3*720+2*gap,channels:3,background:'#141719'}})
 .composite(school.map((name,i)=>({input:'scratch/review-'+name+'.png',left:i%2*(1280+gap),top:Math.floor(i/2)*(720+gap)})))
 .jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile('reports/school.jpg')
copyFileSync('scratch/review-shelter.png','reports/shelter.png')
copyFileSync('scratch/review-chart.png','reports/map.png')
for(const name of ['transport','village','spans','street']){
 await sharp('scratch/review-'+name+'.png').jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile('reports/'+name+'.jpg')
}
