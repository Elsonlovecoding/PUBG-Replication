import {target,formatDistance} from './chart.js'
import {hypot,min,max,round,clamp,abs} from './math.js'
import {gridName} from './plan.js'

export function travelPanel(root,map,api,input){
 const card=root.querySelector('#destination'),title=root.querySelector('#target-title'),info=root.querySelector('#target-info')
 const pic=root.querySelector('#detail'),mark=card.querySelector('[value=mark]'),s=map.s
 let last=null,prevWidth=0,prevHeight=0
 for(const button of card.querySelectorAll('button')){
  button.addEventListener('click',e=>{
   e.preventDefault()
   if(!input.frozen&&input.map)map.choose(button.value)
   input.helm.focus({preventScroll:true})
  },{signal:input.abort.signal})
 }
 api.choice=p=>{
  last=null
  if(!p){
   card.hidden=true
   return
  }
  title.textContent=gridName(p.x,p.z)+'  ·  '+(p.place||p.where)
 }
 return (width,height)=>{
  const p=map.choice
  if(!p||!input.map||input.frozen){if(!card.hidden)card.hidden=true;return}
  // The hit radius is measured on screen and changes relative to the pin on zoom.
  const label=map.matchesWaypoint(p.requested)?'Unmark':'Mark'
  if(mark.textContent!==label)mark.textContent=label
  const [px,py]=map.point(p.x,p.z)
  const gap=(width-map.side)*.5
  const side=gap>=213&&height>=380
  const w=side?min(266,round(gap-32)):min(326,width-16)
  const display=side||height-map.side>=342&&width>=310
  // A pause or restart prompt hides the controls without changing the pin.
  // Restore them even when we can reuse the cached preview and dimensions.
  if(card.hidden)card.hidden=false
  if(last!==p||width!==prevWidth||height!==prevHeight){
   card.classList.toggle('side',side)
   card.style.width=w+'px'
   pic.hidden=!display
   if(display){
    const size=w-24
    pic.width=size*2;pic.height=250
    const g=pic.getContext('2d')
    g.scale(2,2)
    map.atlas.paint(g,size/2,62.5,max(size,125),1.36,p.x,p.z,2)
    target(g,size/2,62.5)
   }
   prevWidth=width;prevHeight=height;last=p
  }
  const dist=formatDistance(hypot(s.x-p.x,s.z-p.z))
  const elevation=p.swim?'Swim':round(max(0,p.y))+' m ASL'
  const desc=[p.place?p.where:'',elevation,dist+' away',p.offset>=1?'Clear spot '+round(p.offset)+' m from pin':''].filter(Boolean).join('  ·  ')
  if(info.textContent!==desc)info.textContent=desc
  const h=card.offsetHeight
  let left=side?width-(gap+w)*.5:clamp(px-w*.5,8,width-w-8)
  let top=side?(height-h)*.5:py<height*.5?height-h-7:7
  if(!side&&height-map.side>=2*(h+10))top=height-h-7
  card.style.left=round(left)+'px';card.style.top=round(top)+'px'
 }
}
