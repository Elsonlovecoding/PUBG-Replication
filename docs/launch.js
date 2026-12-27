const $=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const ui=document.documentElement
for(const group of all('.intro,.stills,#controls')){
  group.addEventListener('focusin',()=>group.classList.add('settled'),{once:true})
}
// A page opened from disk already has the full game beside it. Browsers
// commonly navigate instead of saving a second copy of a file: URL.
if(location.protocol==='file:')$('.get').hidden=true
const mode=$('#mode'),os=matchMedia('(prefers-color-scheme:dark)')
function applyTheme(value){
  ui.dataset.theme=value
  const message='Use '+(value==='light'?'dark':'light')+' mode'
  mode.title=message
  mode.setAttribute('aria-label',message)
}
const initial=ui.dataset.theme
let custom=!!initial
applyTheme(initial||(os.matches?'dark':'light'))
os.addEventListener?.('change',e=>{if(!custom)applyTheme(e.matches?'dark':'light')})
mode.addEventListener('click',()=>{
  custom=true
  applyTheme(ui.dataset.theme==='light'?'dark':'light')
  try{localStorage.setItem('pubg-replication.theme',ui.dataset.theme)}catch{}
})
function choices(selector,select){
  const options=all(selector)
  const choose=i=>{
    options.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
    select(i)
  }
  options.forEach((el,i)=>{
    el.onclick=()=>choose(i)
    el.onkeydown=e=>{
      if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
      e.preventDefault()
      const next=(i+options.length+(e.key==='ArrowRight'?1:-1))%options.length
      choose(next)
      options[next].focus({preventScroll:true})
    }
  })
  return choose
}
const shots=all('.scene img')
choices('.stills button',i=>shots.forEach((el,j)=>el.classList.toggle('selected',i===j)))
const showControls=choices('.selectors button',i=>{
  $('#keys').hidden=i===1
  $('#touch').hidden=i===0
})
if(matchMedia('(pointer:coarse)').matches)showControls(1)

const film=$('#film'),video=$('video'),watch=$('#watch')
if(film.showModal){
  watch.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    if(film.open)return
    film.showModal()
    if(video.ended)video.currentTime=0
    try{
      const saved=localStorage.getItem('pubg-replication.trailer-muted')
      if(saved!==null)video.muted=saved==='1'
      else if(localStorage.getItem('pubg-replication.muted')==='1')video.muted=true
    }catch{}
    video.play().catch(()=>{if(video.error)$('#recovery').hidden=false})
  }
  video.addEventListener('volumechange',()=>{
    try{localStorage.setItem('pubg-replication.trailer-muted',video.muted?'1':'0')}catch{}
  })
  video.addEventListener('error',()=>{$('#recovery').hidden=false})
  $('#close').onclick=()=>film.close()
  film.onclick=e=>{if(e.target===film)film.close()}
  film.addEventListener('close',()=>{video.pause();watch.focus({preventScroll:true})})
  document.addEventListener('visibilitychange',()=>{if(document.hidden) video.pause()})
  window.addEventListener('pagehide',()=>video.pause())
}
if('IntersectionObserver' in window){
  const controls=$('#controls')
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return
    controls.classList.add('reveal')
    observer.disconnect()
  },{threshold:.12})
  observer.observe(controls)
}
