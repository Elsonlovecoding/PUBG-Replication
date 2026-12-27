import sharp from "sharp"
import {readFileSync} from 'node:fs'
const {coast,roads,towns,bridges,houses=[]}=JSON.parse(readFileSync('assets/region.json'))
const args=process.argv.slice(2).map(Number)
const [x=0,y=0,size=1008,out=1008]=args
const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="'+out+'" height="'+out+'" viewBox="'+[x,y,size,size].join(' ')+'">']
svg.push('<rect width="1008" height="1008" fill="#113346"/>')
svg.push('<path fill-rule="evenodd" fill="#657457" d="'+coast.map(a=>'M'+a.map(p=>p.join(' ')).join(' L')+'Z').join(' ')+'"/>')
for(let [width,...pts] of roads)svg.push('<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+(width>7?'white':'#CCC6AC')+'" stroke-width="'+(width/8)+'"/>')
for(let [x,y,a,b] of bridges)svg.push('<path stroke="#ffb535" stroke-width="1.5" d="M'+x+' '+y+' L'+a+' '+b+'"/>')
for(let [x,y,rot,kind] of houses)svg.push('<rect x="-1" y="-.8" width="2" height="1.6" transform="translate('+x+' '+y+') rotate('+rot+')" fill="#fed578" stroke="#302810" stroke-width=".2"/>')
for(let [name,x,y] of towns)svg.push('<text text-anchor="middle" x="'+x+'" y="'+(y-7)+'" fill="white" stroke="#21210f" stroke-width=".5" font-size="9">'+name+'</text>')
svg.push('</svg>')
await sharp(Buffer.from(svg.join(''))).png().toFile('scratch/draft.png')
