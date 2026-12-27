import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {GAME_TITLE} from '../src/title.js'
import {MapView} from '../src/chart.js'
import {travelPanel} from '../src/destination.js'
import {Input} from '../src/input.js'
import {Input as MediaInput, ALL_FORMATS, FilePathSource} from 'mediabunny'

const read=path=>readFileSync(path,'utf8')

test('the landing page and both game editions use one title and the full build is in docs',()=>{
 assert.equal(GAME_TITLE,'PUBG Replication')
 const page=read('docs/index.html'),game=read('docs/game.html'),small=read('dist/pubg-replication.html')
 for(const text of [game,page]){
  assert.ok(text.includes('<title>'+GAME_TITLE+'</title>'))
  assert.doesNotMatch(text,/Erangel Explorer|__GAME_TITLE__/i)
 }
 for(const text of [game,small]){
  assert.ok(text.includes('aria-label="'+GAME_TITLE+'"'))
  assert.ok(text.includes('<span>'+GAME_TITLE+'</span>'))
 }
 assert.equal(read('dist/'+GAME_TITLE+'.html'),game)
 assert.match(page,/<a class="start" href="game\.html">/)
 for(const [,path] of page.matchAll(/(?:src|href)="([^"]+)"/g)){
  if(/^(https:|#|data:)/.test(path))continue
  assert.ok(!path.startsWith('/')&&!path.includes('..')&&statSync('docs/'+path).isFile(),path)
 }
 assert.doesNotMatch(page,/<video[^>]*\bautoplay/i)
})
test('the web trailer has stereo sound, 1,800 frames, 30 s duration and fast start',async()=>{
 const path='docs/trailer.mp4'
 const media=new MediaInput({source:new FilePathSource(path),formats:ALL_FORMATS})
 try{
  const v=await media.getPrimaryVideoTrack(),a=await media.getPrimaryAudioTrack()
  assert.equal(await v.getCodec(),'avc')
  assert.equal(await a.getCodec(),'aac')
  assert.equal(await a.getNumberOfChannels(),2)
  assert.equal(await a.getSampleRate(),48000)
  assert.equal(await v.getDisplayWidth(),1920)
  assert.equal(await v.getDisplayHeight(),1080)
  assert.equal(await v.computeDuration(),30)
  assert.equal((await v.computePacketStats()).packetCount,1800)
  assert.equal(await media.computeDuration(),30)
  const b=readFileSync(path)
  assert.ok(b.indexOf('moov')>0&&b.indexOf('moov')<b.indexOf('mdat'))
  assert.ok(b.length<25*1024*1024)
 }finally{media.dispose()}
})
test('a focused map selection returns after interruption and tracks changing zoom',()=>{
 const labels={},mark={},card={hidden:true,style:{},offsetHeight:95,
  classList:{toggle(){}},querySelector:()=>mark,querySelectorAll:()=>[]}
 const root={querySelector:k=>k==='#destination'?card:(labels[k]={})}
 const api={},input={map:true,frozen:false}
 const map=Object.assign(Object.create(MapView.prototype),{s:{waypoint:[0,0]},side:330,scale:1,x:166,y:179,cx:0,cz:0})
 const show=travelPanel(root,map,api,input)
 const p=map.choice={requested:[11,0],x:11,y:4,z:0,offset:0,where:'Field'}
 map.s.x=map.s.z=0
 api.choice(p);show(390,460)
 assert.equal(card.hidden,false)
 assert.equal(mark.textContent,'Unmark')
 input.frozen=true;show(390,460);assert.equal(card.hidden,true)
 input.frozen=false;show(390,460);assert.equal(card.hidden,false)
 map.scale=2;show(390,460);assert.equal(mark.textContent,'Mark')
 map.api=api;map.choose('mark')
 assert.deepEqual(map.s.waypoint,[11,0]);assert.ok(card.hidden)
})
test('the mute shortcut as first input avoids starting sound',()=>{
 let gestures=0,mutes=0
 const i=Object.assign(Object.create(Input.prototype),{api:{gesture(){gestures++},mute(){mutes++}}})
 i.key({code:'KeyU',target:{},preventDefault(){}})
 assert.equal(mutes,1)
 assert.equal(gestures,0)
 assert.equal(i.focused,true)
})
